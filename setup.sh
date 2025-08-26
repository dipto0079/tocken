#!/bin/bash

# Tocken Web3 Project Setup Script
echo "🚀 Setting up Tocken Web3 Project..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js v16 or higher."
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 16 ]; then
        print_error "Node.js version 16 or higher is required. Current version: $(node -v)"
        exit 1
    fi
    
    print_success "Node.js version $(node -v) detected"
}

# Check if npm is installed
check_npm() {
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm."
        exit 1
    fi
    
    print_success "npm version $(npm -v) detected"
}

# Install backend dependencies
install_backend() {
    print_status "Installing backend dependencies..."
    npm install
    if [ $? -eq 0 ]; then
        print_success "Backend dependencies installed successfully"
    else
        print_error "Failed to install backend dependencies"
        exit 1
    fi
}

# Install frontend dependencies
install_frontend() {
    print_status "Installing frontend dependencies..."
    cd frontend
    npm install
    if [ $? -eq 0 ]; then
        print_success "Frontend dependencies installed successfully"
    else
        print_error "Failed to install frontend dependencies"
        exit 1
    fi
    cd ..
}

# Create environment file
setup_env() {
    print_status "Setting up environment variables..."
    
    if [ ! -f .env ]; then
        cp env.example .env
        print_success "Environment file created from template"
        print_warning "Please edit .env file with your configuration"
    else
        print_warning ".env file already exists"
    fi
}

# Compile contracts
compile_contracts() {
    print_status "Compiling smart contracts..."
    npm run compile
    if [ $? -eq 0 ]; then
        print_success "Smart contracts compiled successfully"
    else
        print_error "Failed to compile smart contracts"
        exit 1
    fi
}

# Run tests
run_tests() {
    print_status "Running tests..."
    npm test
    if [ $? -eq 0 ]; then
        print_success "All tests passed"
    else
        print_warning "Some tests failed. Please check the output above."
    fi
}

# Create necessary directories
create_directories() {
    print_status "Creating necessary directories..."
    mkdir -p deployments
    mkdir -p frontend/src/contracts
    print_success "Directories created"
}

# Copy contract ABIs to frontend
copy_abis() {
    print_status "Copying contract ABIs to frontend..."
    if [ -d "artifacts/contracts" ]; then
        cp artifacts/contracts/TockenToken.sol/TockenToken.json frontend/src/contracts/
        cp artifacts/contracts/TokenFactory.sol/TokenFactory.json frontend/src/contracts/
        cp artifacts/contracts/StakingContract.sol/StakingContract.json frontend/src/contracts/
        print_success "Contract ABIs copied to frontend"
    else
        print_warning "Contract artifacts not found. Run 'npm run compile' first."
    fi
}

# Display next steps
show_next_steps() {
    echo ""
    echo "🎉 Setup completed successfully!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Edit .env file with your configuration:"
    echo "   - Add your private key"
    echo "   - Add RPC URLs for your preferred networks"
    echo "   - Add API keys for contract verification"
    echo ""
    echo "2. Deploy contracts:"
    echo "   npm run node          # Start local blockchain"
    echo "   npm run deploy:local  # Deploy to local network"
    echo ""
    echo "3. Start the frontend:"
    echo "   npm run frontend      # Start React development server"
    echo ""
    echo "4. Access the application:"
    echo "   Frontend: http://localhost:3000"
    echo "   Local Blockchain: http://localhost:8545"
    echo ""
    echo "📚 Documentation: README.md"
    echo "🐛 Issues: Check the GitHub repository"
    echo ""
}

# Main setup function
main() {
    echo "🪙 Tocken Web3 Project Setup"
    echo "=============================="
    echo ""
    
    # Check prerequisites
    check_node
    check_npm
    
    # Create directories
    create_directories
    
    # Install dependencies
    install_backend
    install_frontend
    
    # Setup environment
    setup_env
    
    # Compile contracts
    compile_contracts
    
    # Copy ABIs
    copy_abis
    
    # Run tests
    run_tests
    
    # Show next steps
    show_next_steps
}

# Run main function
main
