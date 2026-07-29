import { expect } from "chai";
import { ethers } from "hardhat";
import { generateHashChain, chainTip, revealForRequestIndex } from "../scripts/lib/hashChain";

describe("DemoCardGame (reference integration)", function () {
  const FEE = ethers.parseEther("0.000025");

  it("deals a verifiable, duplicate-free hand end-to-end through a real consumer contract", async function () {
    const [, dealer, player] = await ethers.getSigners();

    const CardEntropy = await ethers.getContractFactory("CardEntropy");
    const cardEntropy = await CardEntropy.deploy();

    const chain = generateHashChain(4);
    await cardEntropy.connect(dealer).registerProvider(chainTip(chain), FEE, chain.length - 1);

    const DemoCardGame = await ethers.getContractFactory("DemoCardGame");
    const game = await DemoCardGame.deploy(await cardEntropy.getAddress(), dealer.address);

    const userRandom = ethers.hexlify(ethers.randomBytes(32));
    const tx = await game.connect(player).dealHand(5, userRandom, { value: FEE });
    const receipt = await tx.wait();

    let sequenceNumber: bigint | undefined;
    for (const log of receipt!.logs) {
      try {
        const parsed = game.interface.parseLog(log);
        if (parsed?.name === "HandRequested") {
          sequenceNumber = parsed.args.sequenceNumber as bigint;
        }
      } catch {
        // not a DemoCardGame log
      }
    }
    if (sequenceNumber === undefined) throw new Error("HandRequested event not found");

    await expect(cardEntropy.revealDraw(sequenceNumber, revealForRequestIndex(chain, 0))).to.emit(
      game,
      "HandDealt"
    );

    const hand: bigint[] = await game.getHand(sequenceNumber);
    expect(hand.length).to.equal(5);
    expect(new Set(hand.map((c) => Number(c))).size).to.equal(5);
    expect(await game.playerForSequence(sequenceNumber)).to.equal(player.address);
  });

  it("rejects dealHand calls with the wrong fee", async function () {
    const [, dealer, player] = await ethers.getSigners();
    const CardEntropy = await ethers.getContractFactory("CardEntropy");
    const cardEntropy = await CardEntropy.deploy();
    const chain = generateHashChain(3);
    await cardEntropy.connect(dealer).registerProvider(chainTip(chain), FEE, chain.length - 1);

    const DemoCardGame = await ethers.getContractFactory("DemoCardGame");
    const game = await DemoCardGame.deploy(await cardEntropy.getAddress(), dealer.address);

    const userRandom = ethers.hexlify(ethers.randomBytes(32));
    await expect(
      game.connect(player).dealHand(5, userRandom, { value: FEE - 1n })
    ).to.be.revertedWithCustomError(game, "IncorrectFee");
  });
});
