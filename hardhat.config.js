import "@nomicfoundation/hardhat-toolbox";
import dotenv from "dotenv";
dotenv.config();

/** @type import('hardhat/config').HardhatUserConfig */
export default {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    abstractTestnet: {
      url: "https://api.testnet.abs.xyz",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      chainId: 11124,
    },
    abstractMainnet: {
      url: "https://api.mainnet.abs.xyz", 
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      chainId: 2741,
    },
  },
  etherscan: {
    apiKey: {
      abstractTestnet: process.env.ABSTRACT_API_KEY || "dummy",
      abstractMainnet: process.env.ABSTRACT_API_KEY || "dummy",
    },
    customChains: [
      {
        network: "abstractTestnet",
        chainId: 11124,
        urls: {
          apiURL: "https://api-testnet.abs.xyz/api",
          browserURL: "https://explorer.testnet.abs.xyz"
        }
      },
      {
        network: "abstractMainnet", 
        chainId: 2741,
        urls: {
          apiURL: "https://api.mainnet.abs.xyz/api",
          browserURL: "https://abscan.org"
        }
      }
    ]
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
  },
};