import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { generateHashChain, chainTip, revealForRequestIndex } from "../scripts/lib/hashChain";

describe("CardEntropy", function () {
  const FEE = ethers.parseEther("0.000025");

  async function deployFixture() {
    const [deployer, dealer, relayer, other] = await ethers.getSigners();

    const CardEntropy = await ethers.getContractFactory("CardEntropy");
    const cardEntropy = await CardEntropy.deploy();

    const chain = generateHashChain(6); // tip + 5 revealable links
    await cardEntropy.connect(dealer).registerProvider(chainTip(chain), FEE, chain.length - 1);

    const TestCardConsumer = await ethers.getContractFactory("TestCardConsumer");
    const consumer = await TestCardConsumer.deploy(await cardEntropy.getAddress());

    return { deployer, dealer, relayer, other, cardEntropy, consumer, chain };
  }

  async function requestDraw(cardEntropy: any, consumer: any, dealerAddress: string, numCards: number) {
    const userRandom = ethers.hexlify(ethers.randomBytes(32));
    const tx = await consumer.requestDraw(dealerAddress, userRandom, 200_000, numCards, { value: FEE });
    const receipt = await tx.wait();
    for (const log of receipt!.logs) {
      try {
        const parsed = cardEntropy.interface.parseLog(log);
        if (parsed?.name === "RequestedDraw") {
          return parsed.args.sequenceNumber as bigint;
        }
      } catch {
        // log from a different contract/interface - ignore
      }
    }
    throw new Error("RequestedDraw event not found");
  }

  it("registers a provider with the given commitment and fee", async function () {
    const { cardEntropy, dealer, chain } = await deployFixture();
    const info = await cardEntropy.getProvider(dealer.address);
    expect(info.isRegistered).to.equal(true);
    expect(info.currentCommitment).to.equal(chainTip(chain));
    expect(info.feeInWei).to.equal(FEE);
    expect(info.endSequenceNumber).to.equal(BigInt(chain.length - 1));
  });

  it("rejects a second registration from the same provider", async function () {
    const { cardEntropy, dealer, chain } = await deployFixture();
    await expect(
      cardEntropy.connect(dealer).registerProvider(chainTip(chain), FEE, BigInt(chain.length - 1))
    ).to.be.revertedWithCustomError(cardEntropy, "AlreadyRegistered");
  });

  it("rejects requests with an incorrect fee", async function () {
    const { cardEntropy, consumer, dealer } = await deployFixture();
    const userRandom = ethers.hexlify(ethers.randomBytes(32));
    await expect(
      consumer.requestDraw(dealer.address, userRandom, 200_000, 5, { value: FEE - 1n })
    ).to.be.revertedWithCustomError(cardEntropy, "IncorrectPayment");
  });

  it("rejects requests for 0 or more than 52 cards", async function () {
    const { cardEntropy, consumer, dealer } = await deployFixture();
    const userRandom = ethers.hexlify(ethers.randomBytes(32));
    await expect(
      consumer.requestDraw(dealer.address, userRandom, 200_000, 0, { value: FEE })
    ).to.be.revertedWithCustomError(cardEntropy, "InvalidCardCount");
    await expect(
      consumer.requestDraw(dealer.address, userRandom, 200_000, 53, { value: FEE })
    ).to.be.revertedWithCustomError(cardEntropy, "InvalidCardCount");
  });

  it("delivers a verified, unique card draw to the consumer's callback", async function () {
    const { cardEntropy, consumer, dealer, relayer, chain } = await deployFixture();
    const seq = await requestDraw(cardEntropy, consumer, dealer.address, 5);

    const reveal = revealForRequestIndex(chain, 0);
    await expect(cardEntropy.connect(relayer).revealDraw(seq, reveal)).to.emit(cardEntropy, "Revealed");

    expect(await consumer.callbackCount()).to.equal(1n);
    expect(await consumer.lastSequenceNumber()).to.equal(seq);
    const cards: bigint[] = await consumer.getLastCards();
    expect(cards.length).to.equal(5);
    expect(new Set(cards.map((c) => Number(c))).size).to.equal(5);
  });

  it("rejects an incorrect reveal", async function () {
    const { cardEntropy, consumer, dealer } = await deployFixture();
    const seq = await requestDraw(cardEntropy, consumer, dealer.address, 3);
    const wrongReveal = ethers.hexlify(ethers.randomBytes(32));
    await expect(cardEntropy.revealDraw(seq, wrongReveal)).to.be.revertedWithCustomError(
      cardEntropy,
      "IncorrectRevelation"
    );
  });

  it("moves the hash chain forward so each reveal can only be used once", async function () {
    const { cardEntropy, consumer, dealer, chain } = await deployFixture();
    const seq1 = await requestDraw(cardEntropy, consumer, dealer.address, 2);
    const reveal1 = revealForRequestIndex(chain, 0);
    await cardEntropy.revealDraw(seq1, reveal1);

    // Re-using the same reveal for a new request must fail - the
    // provider's commitment already moved past it.
    const seq2 = await requestDraw(cardEntropy, consumer, dealer.address, 2);
    await expect(cardEntropy.revealDraw(seq2, reveal1)).to.be.revertedWithCustomError(
      cardEntropy,
      "IncorrectRevelation"
    );

    const reveal2 = revealForRequestIndex(chain, 1);
    await expect(cardEntropy.revealDraw(seq2, reveal2)).to.emit(cardEntropy, "Revealed");
  });

  it("emits CallbackFailed instead of reverting when the consumer's callback reverts", async function () {
    const { cardEntropy, consumer, dealer, chain } = await deployFixture();
    await consumer.setShouldRevertOnCallback(true);
    const seq = await requestDraw(cardEntropy, consumer, dealer.address, 4);
    const reveal = revealForRequestIndex(chain, 0);
    await expect(cardEntropy.revealDraw(seq, reveal)).to.emit(cardEntropy, "CallbackFailed");

    // The request is still marked fulfilled - the reveal itself succeeded
    // on-chain even though the consumer's own callback logic reverted.
    const req = await cardEntropy.getRequest(seq);
    expect(req.fulfilled).to.equal(true);
  });

  it("reverts once a provider's hash chain is exhausted", async function () {
    const { cardEntropy, consumer } = await deployFixture();
    const [, , , freshDealer] = await ethers.getSigners();
    const shortChain = generateHashChain(2); // exactly 1 reveal available
    await cardEntropy.connect(freshDealer).registerProvider(chainTip(shortChain), FEE, 1);

    const seq = await requestDraw(cardEntropy, consumer, freshDealer.address, 1);
    await cardEntropy.revealDraw(seq, revealForRequestIndex(shortChain, 0));

    const userRandom = ethers.hexlify(ethers.randomBytes(32));
    await expect(
      consumer.requestDraw(freshDealer.address, userRandom, 200_000, 1, { value: FEE })
    ).to.be.revertedWithCustomError(cardEntropy, "OutOfRandomness");
  });

  it("refunds an unrevealed request after the refund delay, but not before", async function () {
    const { cardEntropy, consumer, dealer } = await deployFixture();
    const seq = await requestDraw(cardEntropy, consumer, dealer.address, 3);

    await expect(consumer.refundRequest(seq)).to.be.revertedWithCustomError(cardEntropy, "TooEarlyForRefund");

    await time.increase(91);
    const balanceBefore = await ethers.provider.getBalance(await consumer.getAddress());
    await consumer.refundRequest(seq);
    const balanceAfter = await ethers.provider.getBalance(await consumer.getAddress());
    expect(balanceAfter - balanceBefore).to.equal(FEE);

    // No double-refunding, and a refunded request can no longer be revealed.
    await expect(consumer.refundRequest(seq)).to.be.revertedWithCustomError(cardEntropy, "AlreadyFulfilled");
  });

  it("lets a provider's fee recipient withdraw accrued fees", async function () {
    const { cardEntropy, consumer, dealer, chain } = await deployFixture();
    const seq = await requestDraw(cardEntropy, consumer, dealer.address, 2);
    await cardEntropy.revealDraw(seq, revealForRequestIndex(chain, 0));

    const info = await cardEntropy.getProvider(dealer.address);
    expect(info.accruedFees).to.equal(FEE);

    await expect(cardEntropy.connect(dealer).withdrawFees(dealer.address)).to.changeEtherBalance(dealer, FEE);

    const infoAfter = await cardEntropy.getProvider(dealer.address);
    expect(infoAfter.accruedFees).to.equal(0n);
  });

  it("rejects fee withdrawal from anyone but the fee recipient", async function () {
    const { cardEntropy, consumer, dealer, other, chain } = await deployFixture();
    const seq = await requestDraw(cardEntropy, consumer, dealer.address, 2);
    await cardEntropy.revealDraw(seq, revealForRequestIndex(chain, 0));

    await expect(cardEntropy.connect(other).withdrawFees(dealer.address)).to.be.revertedWithCustomError(
      cardEntropy,
      "NotFeeRecipient"
    );
  });
});
