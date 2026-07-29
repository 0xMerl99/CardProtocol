import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import { generateHashChain, chainTip } from "./lib/hashChain";

// 10,000 revealable requests before this provider needs to re-register with
// a fresh chain. Keep this small on local/dev networks if you want to
// exercise the "OutOfRandomness" path quickly.
const CHAIN_LENGTH = 10_001;
const DEFAULT_FEE = ethers.parseEther("0.000025");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying Card Protocol to "${network.name}" as ${deployer.address}`);

  const CardToken = await ethers.getContractFactory("CardToken");
  const cardToken = await CardToken.deploy(deployer.address);
  await cardToken.waitForDeployment();
  console.log(`CardToken:    ${await cardToken.getAddress()}`);

  const CardEntropy = await ethers.getContractFactory("CardEntropy");
  const cardEntropy = await CardEntropy.deploy();
  await cardEntropy.waitForDeployment();
  console.log(`CardEntropy:  ${await cardEntropy.getAddress()}`);

  const CardStaking = await ethers.getContractFactory("CardStaking");
  const staking = await CardStaking.deploy(await cardToken.getAddress());
  await staking.waitForDeployment();
  console.log(`CardStaking:  ${await staking.getAddress()}`);

  // Register the deployer itself as the default "dealer" provider so the
  // demo site has something to point at out of the box. In a real
  // deployment you'd run the Dealer keeper under its own dedicated,
  // separately-funded wallet instead of the deployer key.
  const chain = generateHashChain(CHAIN_LENGTH);
  const tip = chainTip(chain);
  const numReveals = chain.length - 1;
  const registerTx = await cardEntropy.registerProvider(tip, DEFAULT_FEE, numReveals);
  await registerTx.wait();
  console.log(`Registered dealer provider ${deployer.address} (${numReveals} reveals available)`);

  const DemoCardGame = await ethers.getContractFactory("DemoCardGame");
  const demoGame = await DemoCardGame.deploy(await cardEntropy.getAddress(), deployer.address);
  await demoGame.waitForDeployment();
  console.log(`DemoCardGame: ${await demoGame.getAddress()}`);

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });

  const publicInfo = {
    network: network.name,
    chainId: network.config.chainId,
    deployedAt: new Date().toISOString(),
    contracts: {
      CardToken: await cardToken.getAddress(),
      CardEntropy: await cardEntropy.getAddress(),
      CardStaking: await staking.getAddress(),
      DemoCardGame: await demoGame.getAddress(),
    },
    dealer: {
      address: deployer.address,
      feeInWei: DEFAULT_FEE.toString(),
      numReveals,
    },
  };
  fs.writeFileSync(path.join(outDir, `${network.name}.json`), JSON.stringify(publicInfo, null, 2));

  // SECRET: only the Dealer keeper needs this file. It is gitignored -
  // never commit it, and never reuse a hash chain across environments.
  fs.writeFileSync(
    path.join(outDir, `${network.name}.secret.json`),
    JSON.stringify({ dealer: deployer.address, hashChain: chain }, null, 2)
  );

  console.log(
    `\nWrote deployments/${network.name}.json (public) and deployments/${network.name}.secret.json (keeper-only, gitignored).`
  );
  console.log(
    "Next: copy the contract addresses into apps/web/.env.local and packages/keeper/.env, and point the keeper's DEALER_HASH_CHAIN_FILE at the secret file."
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
