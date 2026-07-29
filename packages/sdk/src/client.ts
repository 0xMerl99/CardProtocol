import { bytesToHex, decodeEventLog, type Address, type Hex, type PublicClient, type WalletClient, type Account, type Log } from "viem";
import { cardEntropyAbi } from "./abi";
import { decodeCards, type DecodedCard } from "./deck";

export interface CardProtocolClientConfig {
  cardEntropyAddress: Address;
  publicClient: PublicClient;
  /** Only needed for methods that send transactions (requestDraw, refundRequest). */
  walletClient?: WalletClient;
}

export interface RevealResult {
  sequenceNumber: bigint;
  provider: Address;
  requester: Address;
  cardIds: number[];
  cards: DecodedCard[];
  combinedSeed: Hex;
}

/**
 * Thin, typed wrapper around CardEntropy for consumer-side apps (the demo
 * site, a game backend, a bot). Contract-to-contract requests should call
 * `requestDraw`/`requestShuffle` directly from Solidity instead - see
 * contracts/examples/DemoCardGame.sol for that pattern.
 */
export class CardProtocolClient {
  readonly cardEntropyAddress: Address;
  private readonly publicClient: PublicClient;
  private readonly walletClient?: WalletClient;

  constructor(config: CardProtocolClientConfig) {
    this.cardEntropyAddress = config.cardEntropyAddress;
    this.publicClient = config.publicClient;
    this.walletClient = config.walletClient;
  }

  async getFee(provider: Address): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.cardEntropyAddress,
      abi: cardEntropyAbi,
      functionName: "getFee",
      args: [provider],
    });
  }

  async getProvider(provider: Address) {
    return this.publicClient.readContract({
      address: this.cardEntropyAddress,
      abi: cardEntropyAbi,
      functionName: "getProvider",
      args: [provider],
    });
  }

  async getRequest(sequenceNumber: bigint) {
    return this.publicClient.readContract({
      address: this.cardEntropyAddress,
      abi: cardEntropyAbi,
      functionName: "getRequest",
      args: [sequenceNumber],
    });
  }

  /** Generates a fresh, unpredictable 32-byte value to submit as `userRandom`. */
  randomUserValue(): Hex {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  }

  /** Requests `numCards` unique cards from `provider`; resolves once the tx is mined. */
  async requestDraw(params: {
    provider: Address;
    numCards: number;
    gasLimit?: number;
    userRandom?: Hex;
    account: Account | Address;
  }): Promise<{ hash: Hex; sequenceNumber: bigint }> {
    const walletClient = this.requireWalletClient();
    const fee = await this.getFee(params.provider);
    const userRandom = params.userRandom ?? this.randomUserValue();

    const hash = await walletClient.writeContract({
      address: this.cardEntropyAddress,
      abi: cardEntropyAbi,
      functionName: "requestDraw",
      args: [params.provider, userRandom, params.gasLimit ?? 200_000, params.numCards],
      value: fee,
      account: params.account,
      chain: walletClient.chain,
    } as unknown as Parameters<WalletClient["writeContract"]>[0]);

    const receipt = await this.publicClient.waitForTransactionReceipt({ hash });
    return { hash, sequenceNumber: this.extractSequenceNumber(receipt.logs) };
  }

  /** Sugar for `requestDraw({ ...params, numCards: 52 })` - a full-deck shuffle. */
  async requestShuffle(params: Omit<Parameters<CardProtocolClient["requestDraw"]>[0], "numCards">) {
    return this.requestDraw({ ...params, numCards: 52 });
  }

  async refundRequest(sequenceNumber: bigint, account: Account | Address): Promise<Hex> {
    const walletClient = this.requireWalletClient();
    return walletClient.writeContract({
      address: this.cardEntropyAddress,
      abi: cardEntropyAbi,
      functionName: "refundRequest",
      args: [sequenceNumber],
      account,
      chain: walletClient.chain,
    } as unknown as Parameters<WalletClient["writeContract"]>[0]);
  }

  /** Waits for CardEntropy to emit `Revealed` for `sequenceNumber` and decodes the resulting cards. */
  waitForReveal(
    sequenceNumber: bigint,
    opts: { pollingInterval?: number; timeoutMs?: number } = {}
  ): Promise<RevealResult> {
    const timeoutMs = opts.timeoutMs ?? 60_000;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        unwatch();
        reject(new Error(`waitForReveal: timed out waiting for sequence ${sequenceNumber}`));
      }, timeoutMs);

      const unwatch = this.publicClient.watchContractEvent({
        address: this.cardEntropyAddress,
        abi: cardEntropyAbi,
        eventName: "Revealed",
        pollingInterval: opts.pollingInterval,
        onLogs: (logs) => {
          for (const log of logs) {
            if (log.args.sequenceNumber === sequenceNumber) {
              clearTimeout(timer);
              unwatch();
              const cardIds = [...(log.args.cards ?? [])].map((c) => Number(c));
              resolve({
                sequenceNumber,
                provider: log.args.provider as Address,
                requester: log.args.requester as Address,
                cardIds,
                cards: decodeCards(cardIds),
                combinedSeed: log.args.combinedSeed as Hex,
              });
              return;
            }
          }
        },
      });
    });
  }

  private requireWalletClient(): WalletClient {
    if (!this.walletClient) {
      throw new Error("CardProtocolClient: a walletClient is required to send transactions");
    }
    return this.walletClient;
  }

  private extractSequenceNumber(logs: readonly Log[]): bigint {
    for (const log of logs) {
      try {
        const decoded = decodeEventLog({ abi: cardEntropyAbi, data: log.data, topics: log.topics });
        if (decoded.eventName === "RequestedDraw") {
          return (decoded.args as { sequenceNumber: bigint }).sequenceNumber;
        }
      } catch {
        // log from a different contract/event - ignore
      }
    }
    throw new Error("extractSequenceNumber: RequestedDraw event not found in receipt logs");
  }
}
