import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../contexts/Web3Context';
import { 
  Coins, 
  TrendingUp, 
  Users, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight,
  Copy,
  ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * Dashboard Page
 * Provides the main entry point for users to see their balances and network status.
 */
const Dashboard = () => {
  // Extract necessary Web3 state and functions
  const { 
    account, 
    isConnected, 
    connectWallet, 
    getTokenBalance, 
    getTokenInfo,
    network 
  } = useWeb3();
  
  // Local state for token data that changes based on the connected account
  const [tokenBalance, setTokenBalance] = useState('0');
  const [tokenInfo, setTokenInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Fetches the user's token balance and general token information from the blockchain.
   */
  const loadData = async () => {
    if (!isConnected) return;
    
    setIsLoading(true);
    try {
      const balance = await getTokenBalance();
      const info = await getTokenInfo();
      
      setTokenBalance(balance);
      setTokenInfo(info);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Automatically refresh data whenever the connection status or account changes.
   */
  useEffect(() => {
    loadData();
  }, [isConnected, account]);

  /**
   * Utility to copy sensitive info like wallet addresses to the clipboard.
   */
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  /**
   * Helper to resolve Chain ID numbers to names for display.
   */
  const getNetworkName = (chainId) => {
    switch (chainId) {
      case 1: return 'Ethereum Mainnet';
      case 11155111: return 'Sepolia Testnet';
      case 56: return 'BSC Mainnet';
      case 97: return 'BSC Testnet';
      case 1337: return 'Local Network';
      default: return `Chain ID: ${chainId}`;
    }
  };

  const shortenAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Configuration for the metric cards at the top of the dashboard
  const stats = [
    {
      name: 'Token Balance',
      value: `${parseFloat(tokenBalance).toLocaleString()} TKN`,
      change: '+12.5%',
      changeType: 'positive',
      icon: Coins,
    },
    {
      name: 'Total Supply',
      value: tokenInfo ? `${parseFloat(tokenInfo.totalSupply).toLocaleString()} TKN` : 'Loading...',
      change: 'Fixed',
      changeType: 'neutral',
      icon: DollarSign,
    },
    {
      name: 'Network',
      value: network ? getNetworkName(network.chainId) : 'Not Connected',
      change: 'Active',
      changeType: 'positive',
      icon: TrendingUp,
    },
    {
      name: 'Wallet Status',
      value: isConnected ? 'Connected' : 'Disconnected',
      change: isConnected ? 'Online' : 'Offline',
      changeType: isConnected ? 'positive' : 'negative',
      icon: Users,
    },
  ];

  /* UI Render: Show a "Connect Wallet" screen if the user is not logged in */
  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <Coins className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Welcome to Tocken
          </h1>
          <p className="text-lg text-gray-600 mb-8 max-w-md">
            Connect your wallet to start managing your tokens, staking, and creating new tokens.
          </p>
          <button
            onClick={connectWallet}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
          >
            <Coins className="w-5 h-5 mr-2" />
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  /* UI Render: Main Dashboard Content */
  return (
    <div className="space-y-8">
      {/* Dashboard Welcome Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Welcome back! Here's an overview of your token activities.
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Connected Wallet</p>
            <div className="flex items-center space-x-2">
              <p className="text-sm font-medium text-gray-900">
                {shortenAddress(account)}
              </p>
              <button
                onClick={() => copyToClipboard(account)}
                className="text-gray-400 hover:text-gray-600"
                title="Copy Address"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid displaying summarized metrics (Balance, Supply, etc.) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Icon className="w-8 h-8 text-blue-600" />
                </div>
                <div className="ml-4 flex-1">
                  <p className="text-sm font-medium text-gray-500">{stat.name}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center">
                {stat.changeType === 'positive' ? (
                  <ArrowUpRight className="w-4 h-4 text-green-500" />
                ) : stat.changeType === 'negative' ? (
                  <ArrowDownRight className="w-4 h-4 text-red-500" />
                ) : null}
                <span
                  className={`ml-1 text-sm font-medium ${
                    stat.changeType === 'positive'
                      ? 'text-green-600'
                      : stat.changeType === 'negative'
                      ? 'text-red-600'
                      : 'text-gray-600'
                  }`}
                >
                  {stat.change}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Technical Token Information (visible if contract data found) */}
      {tokenInfo && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Token Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Token Name</p>
              <p className="text-lg font-medium text-gray-900">{tokenInfo.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Token Symbol</p>
              <p className="text-lg font-medium text-gray-900">{tokenInfo.symbol}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Decimals</p>
              <p className="text-lg font-medium text-gray-900">{tokenInfo.decimals}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Max Supply</p>
              <p className="text-lg font-medium text-gray-900">
                {parseFloat(tokenInfo.maxSupply).toLocaleString()} TKN
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Shortcuts to major app features */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200">
            <Coins className="w-5 h-5 mr-2" />
            Transfer Tokens
          </button>
          <button className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200">
            <TrendingUp className="w-5 h-5 mr-2" />
            Stake Tokens
          </button>
          <button className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200">
            <ExternalLink className="w-5 h-5 mr-2" />
            Create New Token
          </button>
        </div>
      </div>

      {/* List showing recent transactions or blockchain logs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {/* Sample Activity: Token Reception */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Tokens Received</p>
                <p className="text-sm text-gray-500">From: 0x1234...5678</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">+1,000 TKN</p>
              <p className="text-sm text-gray-500">2 hours ago</p>
            </div>
          </div>
          
          {/* Sample Activity: Staking Reward */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Staking Rewards</p>
                <p className="text-sm text-gray-500">Pool #1</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">+50 TKN</p>
              <p className="text-sm text-gray-500">1 day ago</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

