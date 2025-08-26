import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import detectEthereumProvider from '@metamask/detect-provider';
import toast from 'react-hot-toast';

// Import contract ABIs (you'll need to copy these from the artifacts folder)
import TockenTokenABI from '../contracts/TockenToken.json';
import TokenFactoryABI from '../contracts/TokenFactory.json';
import StakingContractABI from '../contracts/StakingContract.json';

const Web3Context = createContext();

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contracts, setContracts] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [network, setNetwork] = useState(null);

  // Contract addresses (update these after deployment)
  const CONTRACT_ADDRESSES = {
    TockenToken: process.env.REACT_APP_TOKEN_ADDRESS || "0x...",
    TokenFactory: process.env.REACT_APP_FACTORY_ADDRESS || "0x...",
    StakingContract: process.env.REACT_APP_STAKING_ADDRESS || "0x..."
  };

  // Initialize Web3
  const initializeWeb3 = async () => {
    try {
      const ethereumProvider = await detectEthereumProvider();
      
      if (!ethereumProvider) {
        toast.error('Please install MetaMask!');
        return false;
      }

      const provider = new ethers.providers.Web3Provider(ethereumProvider);
      const signer = provider.getSigner();
      
      setProvider(provider);
      setSigner(signer);

      // Get network info
      const network = await provider.getNetwork();
      setNetwork(network);

      return true;
    } catch (error) {
      console.error('Error initializing Web3:', error);
      toast.error('Failed to initialize Web3');
      return false;
    }
  };

  // Initialize contracts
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

  // Connect wallet
  const connectWallet = async () => {
    setIsLoading(true);
    try {
      const ethereumProvider = await detectEthereumProvider();
      
      if (!ethereumProvider) {
        toast.error('Please install MetaMask!');
        return;
      }

      // Request account access
      const accounts = await ethereumProvider.request({
        method: 'eth_requestAccounts'
      });

      if (accounts.length > 0) {
        setAccount(accounts[0]);
        setIsConnected(true);
        toast.success('Wallet connected successfully!');
        
        // Initialize Web3 and contracts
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

  // Disconnect wallet
  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setContracts({});
    setIsConnected(false);
    setNetwork(null);
    toast.success('Wallet disconnected');
  };

  // Switch network
  const switchNetwork = async (chainId) => {
    if (!provider) return;

    try {
      await provider.provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${chainId.toString(16)}` }],
      });
    } catch (error) {
      console.error('Error switching network:', error);
      toast.error('Failed to switch network');
    }
  };

  // Token functions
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

  const transferTokens = async (to, amount) => {
    if (!contracts.token) return false;
    
    try {
      const tx = await contracts.token.transfer(to, ethers.utils.parseEther(amount));
      await tx.wait();
      toast.success('Transfer successful!');
      return true;
    } catch (error) {
      console.error('Error transferring tokens:', error);
      toast.error('Transfer failed');
      return false;
    }
  };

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

  // Factory functions
  const deployNewToken = async (name, symbol, initialSupply) => {
    if (!contracts.factory) return null;
    
    try {
      const fee = await contracts.factory.getDeploymentFee();
      const tx = await contracts.factory.deployToken(name, symbol, initialSupply, {
        value: fee
      });
      const receipt = await tx.wait();
      
      // Find the TokenDeployed event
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

  // Staking functions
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

  const stakeTokens = async (poolId, amount) => {
    if (!contracts.staking || !contracts.token) return false;
    
    try {
      // First approve the staking contract
      const approveTx = await contracts.token.approve(
        contracts.staking.address,
        ethers.utils.parseEther(amount)
      );
      await approveTx.wait();
      
      // Then stake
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

  // Listen for account changes
  useEffect(() => {
    if (typeof window.ethereum !== 'undefined') {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
        } else {
          disconnectWallet();
        }
      });

      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }

    return () => {
      if (typeof window.ethereum !== 'undefined') {
        window.ethereum.removeAllListeners();
      }
    };
  }, []);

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
