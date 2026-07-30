import type { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config();

const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL || "";
const ARC_RPC_URL = process.env.ARC_RPC_URL || "https://rpc.blockdaemon.mainnet.arc.io";
const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY;
const ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY || "";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    hardhat: {},
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: DEPLOYER_PRIVATE_KEY ? [DEPLOYER_PRIVATE_KEY] : [],
      chainId: 11155111,
    },
    // Arc (Circle's L1, chain id 5042) - this is a LIVE production chain,
    // not a testnet. Native gas is USDC (18 decimals at the native/gas
    // level; the separate ERC-20 USDC interface uses 6 - don't mix the
    // two up when reading balances). See the README's "Deploying to Arc"
    // section before pointing DEPLOYER_PRIVATE_KEY at a funded wallet and
    // running `npm run contracts:deploy:arc`.
    arc: {
      url: ARC_RPC_URL,
      accounts: DEPLOYER_PRIVATE_KEY ? [DEPLOYER_PRIVATE_KEY] : [],
      chainId: 5042,
    },
  },
  etherscan: {
    apiKey: {
      sepolia: ETHERSCAN_API_KEY,
      // Blockscout-compatible explorers don't check this value, but
      // hardhat-verify requires a non-empty string for every network.
      arc: "blockscout-does-not-require-a-key",
    },
    customChains: [
      {
        network: "arc",
        chainId: 5042,
        urls: {
          // NOTE: this is Arc's *testnet* explorer API, confirmed working
          // for the Blockscout-compatible verify endpoint. No public
          // mainnet explorer URL is confirmed yet - update both urls here
          // once you have the real mainnet explorer.
          apiURL: "https://testnet.arcscan.app/api",
          browserURL: "https://testnet.arcscan.app",
        },
      },
    ],
  },
};

export default config;
