# 🪙 Tocken - Web3 Token Management Platform

A comprehensive Web3 application for smart contract development, token management, and DeFi functionality. This project includes ERC20/BEP20 token contracts, staking mechanisms, and a modern React frontend with Web3.js integration.

## 🌟 Features

### Smart Contracts
- **TockenToken**: Advanced ERC20/BEP20 token with minting, burning, pausing, and role-based access control
- **TokenFactory**: Factory contract for deploying new tokens with custom parameters
- **StakingContract**: DeFi staking platform with reward distribution

### Frontend Application
- **Modern UI**: Beautiful React interface with Tailwind CSS
- **Wallet Integration**: MetaMask and Web3 wallet support
- **Token Management**: Transfer, mint, and manage tokens
- **Staking Interface**: Stake tokens and claim rewards
- **Token Factory**: Deploy new tokens through the UI

### Key Features
- ✅ Multi-network support (Ethereum, BSC)
- ✅ Role-based access control
- ✅ Token blacklisting functionality
- ✅ Pausable token transfers
- ✅ Comprehensive testing suite
- ✅ Gas optimization
- ✅ Security best practices

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- MetaMask or Web3 wallet
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd tocken
   ```

2. **Install dependencies**
   ```bash
   # Install backend dependencies
   npm install
   
   # Install frontend dependencies
   cd frontend
   npm install
   cd ..
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   SEPOLIA_URL=https://sepolia.infura.io/v3/YOUR_INFURA_PROJECT_ID
   PRIVATE_KEY=your_private_key_here
   ETHERSCAN_API_KEY=your_etherscan_api_key
   ```

4. **Compile contracts**
   ```bash
   npm run compile
   ```

5. **Run tests**
   ```bash
   npm test
   ```

6. **Deploy contracts**
   ```bash
   # Deploy to local network
   npm run node
   npm run deploy:local
   
   # Deploy to testnet
   npm run deploy:testnet
   ```

7. **Start frontend**
   ```bash
   npm run frontend
   ```

## 📁 Project Structure

```
tocken/
├── contracts/                 # Smart contracts
│   ├── TockenToken.sol       # Main ERC20 token contract
│   ├── TokenFactory.sol      # Token factory contract
│   └── StakingContract.sol   # Staking and rewards contract
├── scripts/                  # Deployment scripts
│   └── deploy.js            # Main deployment script
├── test/                    # Test files
│   └── TockenToken.test.js  # Comprehensive test suite
├── frontend/                # React frontend application
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── contexts/        # Web3 context
│   │   ├── pages/          # Page components
│   │   └── contracts/      # Contract ABIs
│   └── public/             # Static assets
├── hardhat.config.js       # Hardhat configuration
├── package.json            # Backend dependencies
└── README.md              # This file
```

## 🔧 Configuration

### Networks Supported
- **Local Development**: Hardhat local network
- **Ethereum Testnet**: Sepolia
- **BSC Testnet**: Binance Smart Chain Testnet
- **BSC Mainnet**: Binance Smart Chain Mainnet

### Contract Addresses
After deployment, update the frontend environment variables:
```env
REACT_APP_TOKEN_ADDRESS=0x...
REACT_APP_FACTORY_ADDRESS=0x...
REACT_APP_STAKING_ADDRESS=0x...
```

## 💡 Usage

### Smart Contract Functions

#### TockenToken
```solidity
// Mint new tokens (owner only)
function mint(address to, uint256 amount) external

// Burn tokens
function burn(uint256 amount) external

// Pause/unpause transfers
function pause() external
function unpause() external

// Blacklist addresses
function setBlacklist(address account, bool status) external

// Get token information
function getTokenInfo() external view returns (...)
```

#### TokenFactory
```solidity
// Deploy new token
function deployToken(string memory name, string memory symbol, uint256 initialSupply) external payable

// Get deployed tokens
function getAllTokens() external view returns (TokenInfo[] memory)
```

#### StakingContract
```solidity
// Stake tokens
function stake(uint256 poolId, uint256 amount) external

// Claim rewards
function claimReward(uint256 poolId) external

// Get staking info
function getUserInfo(uint256 poolId, address user) external view returns (...)
```

### Frontend Features

1. **Dashboard**: Overview of token balance, network status, and recent activity
2. **Token Management**: Transfer tokens, view balance, and token information
3. **Staking**: Stake tokens and claim rewards
4. **Token Factory**: Deploy new tokens with custom parameters

## 🧪 Testing

Run the comprehensive test suite:
```bash
npm test
```

Test coverage includes:
- Token deployment and initialization
- Transfer functionality
- Minting and burning
- Pausing mechanism
- Blacklisting functionality
- Role management
- Emergency functions

## 🔒 Security Features

- **Access Control**: Role-based permissions using OpenZeppelin
- **Reentrancy Protection**: Secure against reentrancy attacks
- **Pausable**: Emergency pause functionality
- **Blacklisting**: Address blacklisting capability
- **Input Validation**: Comprehensive parameter validation
- **Gas Optimization**: Optimized for gas efficiency

## 🌐 Deployment

### Local Development
```bash
# Start local blockchain
npm run node

# Deploy contracts
npm run deploy:local
```

### Testnet Deployment
```bash
# Deploy to Sepolia (Ethereum testnet)
npm run deploy:testnet

# Deploy to BSC testnet
npx hardhat run scripts/deploy.js --network bscTestnet
```

### Mainnet Deployment
```bash
# Deploy to Ethereum mainnet
npx hardhat run scripts/deploy.js --network mainnet

# Deploy to BSC mainnet
npx hardhat run scripts/deploy.js --network bscMainnet
```

## 📊 Gas Optimization

The contracts are optimized for gas efficiency:
- Efficient storage patterns
- Optimized loops and conditions
- Minimal external calls
- Batch operations where possible

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues or have questions:
1. Check the [Issues](https://github.com/dipto0079/token/issues) page
2. Create a new issue with detailed information
3. Join our community discussions

## 🔗 Links

- [Documentation](https://docs.tocken.com)
- [Demo](https://demo.tocken.com)
- [Discord](https://discord.gg/tocken)
- [Twitter](https://twitter.com/tocken)

---

**Built with ❤️ using Hardhat, React, and Web3.js**
