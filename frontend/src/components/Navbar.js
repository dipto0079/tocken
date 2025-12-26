import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { Wallet, Menu, X, Coins, Factory, TrendingUp, Home } from 'lucide-react';

/**
 * Navbar Component
 * Provides top-level navigation and wallet connection status.
 */
const Navbar = () => {
  // Pull Web3 state and functions from our custom hook
  const { account, isConnected, connectWallet, disconnectWallet, network, isLoading } = useWeb3();
  const [isMenuOpen, setIsMenuOpen] = useState(false); // Mobile menu toggle state
  const location = useLocation(); // To track which page is currently active

  // Configuration for the main navigation links
  const navigation = [
    { name: 'Dashboard', href: '/', icon: Home },
    { name: 'Token Management', href: '/token', icon: Coins },
    { name: 'Staking', href: '/staking', icon: TrendingUp },
    { name: 'Token Factory', href: '/factory', icon: Factory },
  ];

  /**
   * Helper function to convert Chain ID numbers into human-readable network names.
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

  /**
   * Helper function to format long blockchain addresses for better UI display (e.g. 0x1234...abcd)
   */
  const shortenAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <nav className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Section: Logo and Navigation Links */}
          <div className="flex items-center">
            {/* Branding / Logo */}
            <div className="flex-shrink-0 flex items-center">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Coins className="w-5 h-5 text-white" />
              </div>
              <span className="ml-2 text-xl font-bold text-gray-900">Tocken</span>
            </div>
            
            {/* Desktop Link List */}
            <div className="hidden md:ml-10 md:flex md:space-x-8">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors duration-200 ${
                      isActive
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Section: Wallet Connection and Network Info */}
          <div className="flex items-center space-x-4">
            {/* Network Display (visible on small screens and above) */}
            {network && (
              <div className="hidden sm:flex items-center px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600">
                <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                {getNetworkName(network.chainId)}
              </div>
            )}

            {/* Connect Wallet Button logic */}
            {!isConnected ? (
              <button
                onClick={connectWallet}
                disabled={isLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                <Wallet className="w-4 h-4 mr-2" />
                {isLoading ? 'Connecting...' : 'Connect Wallet'}
              </button>
            ) : (
              // Display account and Disconnect button if connected
              <div className="flex items-center space-x-3">
                <div className="hidden sm:flex items-center px-3 py-1 bg-green-100 rounded-full text-xs text-green-700">
                  <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                  {shortenAddress(account)}
                </div>
                <button
                  onClick={disconnectWallet}
                  className="inline-flex items-center px-3 py-1 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
                >
                  Disconnect
                </button>
              </div>
            )}

            {/* Mobile menu button (Hamburger icon) */}
            <div className="md:hidden">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
              >
                {isMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation View (visible when isMenuOpen is true) */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t border-gray-200">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-500'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </Link>
              );
            })}
            
            {/* Mobile Network Display */}
            {network && (
              <div className="px-3 py-2 text-sm text-gray-500">
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                  {getNetworkName(network.chainId)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

