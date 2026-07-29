import { expect } from "chai";
import { ethers } from "hardhat";

describe("CardStaking", function () {
  async function deployFixture() {
    const [deployer, alice, bob] = await ethers.getSigners();

    const CardToken = await ethers.getContractFactory("CardToken");
    const cardToken = await CardToken.deploy(deployer.address);

    const CardStaking = await ethers.getContractFactory("CardStaking");
    const staking = await CardStaking.deploy(await cardToken.getAddress());

    const amount = ethers.parseEther("1000");
    await cardToken.transfer(alice.address, amount);
    await cardToken.transfer(bob.address, amount);
    await cardToken.connect(alice).approve(await staking.getAddress(), amount);
    await cardToken.connect(bob).approve(await staking.getAddress(), amount);

    return { deployer, alice, bob, cardToken, staking, amount };
  }

  it("lets a user stake and unstake their full balance", async function () {
    const { alice, cardToken, staking } = await deployFixture();
    const stakeAmount = ethers.parseEther("100");

    await staking.connect(alice).stake(stakeAmount);
    expect(await staking.stakedBalance(alice.address)).to.equal(stakeAmount);
    expect(await staking.totalStaked()).to.equal(stakeAmount);

    await staking.connect(alice).unstake(stakeAmount);
    expect(await staking.stakedBalance(alice.address)).to.equal(0n);
    expect(await cardToken.balanceOf(alice.address)).to.equal(ethers.parseEther("1000"));
  });

  it("reverts staking 0 and unstaking more than the caller's balance", async function () {
    const { alice, staking } = await deployFixture();
    await expect(staking.connect(alice).stake(0)).to.be.revertedWith("CardStaking: amount must be > 0");
    await expect(staking.connect(alice).unstake(1)).to.be.revertedWith("CardStaking: invalid amount");
  });

  it("distributes deposited rewards pro-rata to stakers", async function () {
    const { alice, bob, staking } = await deployFixture();

    // Alice stakes 3x what Bob stakes, so she should earn 3x the rewards.
    await staking.connect(alice).stake(ethers.parseEther("300"));
    await staking.connect(bob).stake(ethers.parseEther("100"));

    await staking.depositRewards({ value: ethers.parseEther("4") });

    const aliceEarned = await staking.earned(alice.address);
    const bobEarned = await staking.earned(bob.address);

    expect(aliceEarned).to.equal(ethers.parseEther("3"));
    expect(bobEarned).to.equal(ethers.parseEther("1"));
  });

  it("pays out claimed rewards in ETH and zeroes the claimant's accrued balance", async function () {
    const { alice, staking } = await deployFixture();
    await staking.connect(alice).stake(ethers.parseEther("100"));
    await staking.depositRewards({ value: ethers.parseEther("1") });

    await expect(staking.connect(alice).claimRewards()).to.changeEtherBalance(alice, ethers.parseEther("1"));
    expect(await staking.earned(alice.address)).to.equal(0n);
  });

  it("exit() unstakes everything and claims rewards in one transaction", async function () {
    const { alice, cardToken, staking } = await deployFixture();
    const stakeAmount = ethers.parseEther("100");
    await staking.connect(alice).stake(stakeAmount);
    await staking.depositRewards({ value: ethers.parseEther("1") });

    const tokenBalanceBefore = await cardToken.balanceOf(alice.address);
    await expect(staking.connect(alice).exit()).to.changeEtherBalance(alice, ethers.parseEther("1"));

    expect(await staking.stakedBalance(alice.address)).to.equal(0n);
    expect(await cardToken.balanceOf(alice.address)).to.equal(tokenBalanceBefore + stakeAmount);
  });

  it("rejects depositing rewards when nothing is staked", async function () {
    const { staking } = await deployFixture();
    await expect(staking.depositRewards({ value: ethers.parseEther("1") })).to.be.revertedWith(
      "CardStaking: nothing staked"
    );
  });

  it("rejects plain ETH transfers", async function () {
    const { alice, staking } = await deployFixture();
    await expect(
      alice.sendTransaction({ to: await staking.getAddress(), value: ethers.parseEther("1") })
    ).to.be.revertedWith("CardStaking: use depositRewards()");
  });
});
