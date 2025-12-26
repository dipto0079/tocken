require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** 
 * Hardhat Configuration File
 * This file defines how the project is compiled, tested, and deployed to various networks.
 * 
 * @type import('hardhat/config').HardhatUserConfig 
 */
module.exports = {
  // Compiler settings for the smart contracts
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true, // Enables the optimizer to reduce gas costs
        runs: 200      // Number of times the code is expected to run (higher values optimize for production)
      }
    }
  },
  
  // Configuration for different Ethereum-compatible networks
  networks: {
    // Local development network (built-in Hardhat network)
    hardhat: {
      chainId: 1337
    },
    // Standard local node (e.g., running via 'npx hardhat node')
    localhost: {
      url: "http://127.0.0.1:8545"
    },
    // Ethereum Testnet (Sepolia)
    sepolia: {
      url: process.env.SEPOLIA_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      chainId: 11155111
    },
    // Binance Smart Chain Testnet
    bscTestnet: {
      url: "https://data-seed-prebsc-1-s1.binance.org:8545/",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      chainId: 97
    },
    // Binance Smart Chain Mainnet
    bscMainnet: {
      url: "https://bsc-dataseed.binance.org/",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      chainId: 56
    }
  },
  
  // Tool to report gas usage during testing
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD"
  },
  
  // Configuration for contract verification on block explorers (Etherscan, BscScan)
  etherscan: {
    apiKey: {
      sepolia: process.env.ETHERSCAN_API_KEY || "",
      bscTestnet: process.env.BSCSCAN_API_KEY || "",
      bsc: process.env.BSCSCAN_API_KEY || ""
    }
  },
  
  // Custom paths for project organization
  paths: {
    sources: "./contracts",   // Where Solitidy files are located
    tests: "./test",           // Where Javascript/Typescript tests are located
    cache: "./cache",          // Internal Hardhat cache directory
    artifacts: "./artifacts"   // Where compiled contract ABIs and bytecodes are stored
  }
};

