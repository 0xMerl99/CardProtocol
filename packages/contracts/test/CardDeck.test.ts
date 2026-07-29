import { expect } from "chai";
import { ethers } from "hardhat";

describe("CardDeck", function () {
  async function deployHarness() {
    const Harness = await ethers.getContractFactory("CardDeckHarness");
    return Harness.deploy();
  }

  it("shuffles the full deck as a permutation of 0..51", async function () {
    const harness = await deployHarness();
    const deck: bigint[] = await harness.shuffle(12345n);
    expect(deck.length).to.equal(52);
    const seen = new Set<number>();
    for (const card of deck) {
      const n = Number(card);
      expect(n).to.be.within(0, 51);
      seen.add(n);
    }
    expect(seen.size).to.equal(52);
  });

  it("is deterministic for a given seed", async function () {
    const harness = await deployHarness();
    const deckA = await harness.shuffle(999n);
    const deckB = await harness.shuffle(999n);
    expect(deckA).to.deep.equal(deckB);
  });

  it("produces different shuffles for different seeds", async function () {
    const harness = await deployHarness();
    const deckA = await harness.shuffle(1n);
    const deckB = await harness.shuffle(2n);
    expect(deckA).to.not.deep.equal(deckB);
  });

  it("draws the requested number of unique cards", async function () {
    const harness = await deployHarness();
    const cards: bigint[] = await harness.drawUnique(42n, 5);
    expect(cards.length).to.equal(5);
    expect(new Set(cards.map((c) => Number(c))).size).to.equal(5);
  });

  it("matches the first N entries of a full shuffle with the same seed", async function () {
    const harness = await deployHarness();
    const seed = 777n;
    const full = await harness.shuffle(seed);
    const partial = await harness.drawUnique(seed, 7);
    for (let i = 0; i < 7; i++) {
      expect(partial[i]).to.equal(full[i]);
    }
  });

  it("reverts when count is 0 or over 52", async function () {
    const harness = await deployHarness();
    await expect(harness.drawUnique(1n, 0)).to.be.reverted;
    await expect(harness.drawUnique(1n, 53)).to.be.reverted;
  });
});
