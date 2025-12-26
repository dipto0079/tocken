import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import detectEthereumProvider from '@metamask/detect-provider';
import toast from 'react-hot-toast';

// Import contract ABIs (Application Binary Interfaces) which define how to interact with the smart contracts
import TockenTokenABI from '../contracts/TockenToken.json';
import TokenFactoryABI from '../contracts/TokenFactory.json';
import StakingContractABI from '../contracts/StakingContract.json';

/**
 * Web3Context allows child components to access blockchain-related data and functions
 * without passing props down manually at every level.
 */
const Web3Context = createContext();

/**
 * custom hook to use the Web3Context easily in functional components.
 */
export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

/**
 * Web3Provider Component
 * Manages the connection to the Ethereum network and initialization of smart contracts.
 */
export const Web3Provider = ({ children }) => {
  // Global State for Web3
  const [account, setAccount] = useState(null);       // Current connected wallet address
  const [provider, setProvider] = useState(null);     // Ethers provider for reading from the blockchain
  const [signer, setSigner] = useState(null);         // Ethers signer for writing (sending transactions) to the blockchain
  const [contracts, setContracts] = useState({});     // Object holding instances of our smart contracts
  const [isConnected, setIsConnected] = useState(false); // Flag for wallet connection status
  const [isLoading, setIsLoading] = useState(false);   // Loading state for async operations
  const [network, setNetwork] = useState(null);       // Information about the current blockchain network

  // Configuration for contract addresses - pulled from environment variables or defaults
  const CONTRACT_ADDRESSES = {
    TockenToken: process.env.REACT_APP_TOKEN_ADDRESS || "0x...",
    TokenFactory: process.env.REACT_APP_FACTORY_ADDRESS || "0x...",
    StakingContract: process.env.REACT_APP_STAKING_ADDRESS || "0x..."
  };

  /**
   * Detects the Ethereum provider (like MetaMask) and sets up ethers.js instances.
   */
  const initializeWeb3 = async () => {
    try {
      const ethereumProvider = await detectEthereumProvider();
      
      if (!ethereumProvider) {
        toast.error('Please install MetaMask!');
        return false;
      }

      // Initialize Ethers.js provider and signer
      const provider = new ethers.providers.Web3Provider(ethereumProvider);
      const signer = provider.getSigner();
      
      setProvider(provider);
      setSigner(signer);

      // Fetch and store current network details (Chain ID, Name)
      const network = await provider.getNetwork();
      setNetwork(network);

      return true;
    } catch (error) {
      console.error('Error initializing Web3:', error);
      toast.error('Failed to initialize Web3');
      return false;
    }
  };

  /**
   * Creates JavaScript instances of our smart contracts using their addresses and ABIs.
   * This allows us to call contract functions like regular JS methods.
   */
  const initializeContracts = async () => {
    if (!signer) return;

    try {
      const tokenContract = new ethers.Contract(
        CONTRACT_ADDRESSES.TockenToken,
        TockenTokenABI.abi,
        signer
      );

      const factoryContract = new ethers.Contract(
        CONTRACT_ADDRESSES.TokenFactory,
        TokenFactoryABI.abi,
        signer
      );

      const stakingContract = new ethers.Contract(
        CONTRACT_ADDRESSES.StakingContract,
        StakingContractABI.abi,
        signer
      );

      setContracts({
        token: tokenContract,
        factory: factoryContract,
        staking: stakingContract
      });
    } catch (error) {
      console.error('Error initializing contracts:', error);
      toast.error('Failed to initialize contracts');
    }
  };

  /**
   * Triggers the MetaMask connection popup and handles successful connection.
   */
  const connectWallet = async () => {
    setIsLoading(true);
    try {
      const ethereumProvider = await detectEthereumProvider();
      
      if (!ethereumProvider) {
        toast.error('Please install MetaMask!');
        return;
      }

      // Request the user's accounts from MetaMask
      const accounts = await ethereumProvider.request({
        method: 'eth_requestAccounts'
      });

      if (accounts.length > 0) {
        setAccount(accounts[0]);
        setIsConnected(true);
        toast.success('Wallet connected successfully!');
        
        // Setup Web3 and Contracts after getting the account
        await initializeWeb3();
        await initializeContracts();
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      toast.error('Failed to connect wallet');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Resets the local state to disconnect the UI from the wallet.
   */
  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setContracts({});
    setIsConnected(false);
    setNetwork(null);
    toast.success('Wallet disconnected');
  };

  /**
   * Requests MetaMask to switch to a specific blockchain network.
   */
  const switchNetwork = async (chainId) => {
    if (!provider) return;

    try {
      await provider.provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${chainId.toString(16)}` }], // Chain ID should be in hex
      });
    } catch (error) {
      console.error('Error switching network:', error);
      toast.error('Failed to switch network');
    }
  };

  /* --- Token Interaction Functions --- */

  /**
   * Fetches the ERC20 token balance for a specific address.
   */
  const getTokenBalance = async (address = account) => {
    if (!contracts.token || !address) return '0';
    
    try {
      const balance = await contracts.token.balanceOf(address);
      return ethers.utils.formatEther(balance);
    } catch (error) {
      console.error('Error getting token balance:', error);
      return '0';
    }
  };

  /**
   * Fetches metadata (Name, Symbol, Supplies) from the TockenToken contract.
   */
  const getTokenInfo = async () => {
    if (!contracts.token) return null;
    
    try {
      const info = await contracts.token.getTokenInfo();
      return {
        name: info.tokenName,
        symbol: info.tokenSymbol,
        totalSupply: ethers.utils.formatEther(info.totalSupply),
        maxSupply: ethers.utils.formatEther(info.maxSupply),
        decimals: info.tokenDecimals
      };
    } catch (error) {
      console.error('Error getting token info:', error);
      return null;
    }
  };

  /**
   * Executes a token transfer transaction.
   */
  const transferTokens = async (to, amount) => {
    if (!contracts.token) return false;
    
    try {
      const tx = await contracts.token.transfer(to, ethers.utils.parseEther(amount));
      await tx.wait(); // Wait for the transaction to be mined
      toast.success('Transfer successful!');
      return true;
    } catch (error) {
      console.error('Error transferring tokens:', error);
      toast.error('Transfer failed');
      return false;
    }
  };

  /**
   * Mints new tokens to a specific address (requires MINTER_ROLE on-chain).
   */
  const mintTokens = async (to, amount) => {
    if (!contracts.token) return false;
    
    try {
      const tx = await contracts.token.mint(to, ethers.utils.parseEther(amount));
      await tx.wait();
      toast.success('Tokens minted successfully!');
      return true;
    } catch (error) {
      console.error('Error minting tokens:', error);
      toast.error('Minting failed');
      return false;
    }
  };

  /* --- Factory Interaction Functions --- */

  /**
   * Deploys a new custom token through the TokenFactory.
   */
  const deployNewToken = async (name, symbol, initialSupply) => {
    if (!contracts.factory) return null;
    
    try {
      // Calculate the required deployment fee
      const fee = await contracts.factory.getDeploymentFee();
      const tx = await contracts.factory.deployToken(name, symbol, initialSupply, {
        value: fee // Send the fee with the transaction
      });
      const receipt = await tx.wait();
      
      // Parse the logs to find the address of the newly deployed token
      const event = receipt.events?.find(e => e.event === 'TokenDeployed');
      const tokenAddress = event?.args?.tokenAddress;
      
      toast.success('Token deployed successfully!');
      return tokenAddress;
    } catch (error) {
      console.error('Error deploying token:', error);
      toast.error('Token deployment failed');
      return null;
    }
  };

  /* --- Staking Interaction Functions --- */

  /**
   * Retrieves staking statistics for the current user in a specific pool.
   */
  const getStakingInfo = async (poolId) => {
    if (!contracts.staking) return null;
    
    try {
      const info = await contracts.staking.getUserInfo(poolId, account);
      return {
        stakedAmount: ethers.utils.formatEther(info.stakedAmount),
        pendingReward: ethers.utils.formatEther(info.pendingReward),
        isStaking: info.isStaking
      };
    } catch (error) {
      console.error('Error getting staking info:', error);
      return null;
    }
  };

  /**
   * Handles the two-step staking process: Approve tokens, then Stake.
   */
  const stakeTokens = async (poolId, amount) => {
    if (!contracts.staking || !contracts.token) return false;
    
    try {
      // Step 1: Approve the staking contract to take tokens on behalf of the user
      const approveTx = await contracts.token.approve(
        contracts.staking.address,
        ethers.utils.parseEther(amount)
      );
      await approveTx.wait();
      
      // Step 2: Execute the stake function on the staking contract
      const stakeTx = await contracts.staking.stake(poolId, ethers.utils.parseEther(amount));
      await stakeTx.wait();
      
      toast.success('Staking successful!');
      return true;
    } catch (error) {
      console.error('Error staking tokens:', error);
      toast.error('Staking failed');
      return false;
    }
  };

  /**
   * Withdraws earned rewards from a staking pool.
   */
  const claimRewards = async (poolId) => {
    if (!contracts.staking) return false;
    
    try {
      const tx = await contracts.staking.claimReward(poolId);
      await tx.wait();
      toast.success('Rewards claimed successfully!');
      return true;
    } catch (error) {
      console.error('Error claiming rewards:', error);
      toast.error('Failed to claim rewards');
      return false;
    }
  };

  /**
   * Set up listeners for wallet-level events like account or network changes.
   */
  useEffect(() => {
    if (typeof window.ethereum !== 'undefined') {
      // Update state when user switches accounts in MetaMask
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
        } else {
          disconnectWallet();
        }
      });

      // Reload page when user switches networks to refresh data
      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }

    // Cleanup listeners on component unmount
    return () => {
      if (typeof window.ethereum !== 'undefined') {
        window.ethereum.removeAllListeners();
      }
    };
  }, []);

  // Provide all values and functions to the rest of the app
  const value = {
    account,
    provider,
    signer,
    contracts,
    isConnected,
    isLoading,
    network,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    getTokenBalance,
    getTokenInfo,
    transferTokens,
    mintTokens,
    deployNewToken,
    getStakingInfo,
    stakeTokens,
    claimRewards
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
};

