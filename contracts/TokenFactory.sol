// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./TockenToken.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TokenFactory
 * @dev Factory contract for deploying new ERC20 tokens.
 * This contract allows users to create their own custom tokens by paying a small fee.
 * All deployed tokens are tracked for easy discovery and management.
 */
contract TokenFactory is Ownable {
    // Structure to hold comprehensive information about each deployed token
    struct TokenInfo {
        address tokenAddress; // The blockchain address of the deployed token contract
        string name;         // Human-readable name of the token
        string symbol;       // Short ticker symbol of the token
        address owner;        // The address that initiated the deployment
        uint256 createdAt;    // Timestamp when the token was created
    }
    
    // Global list of all tokens deployed through this factory
    TokenInfo[] public deployedTokens;
    
    // Mapping from user address to a list of indexes in the deployedTokens array
    mapping(address => uint256[]) public userTokens;
    
    // Mapping to quickly check if a given address was deployed via this factory
    mapping(address => bool) public isDeployedToken;
    
    // Fee required to deploy a new token, adjustable by the owner
    uint256 public deploymentFee = 0.01 ether;
    
    // Total number of tokens successfully deployed
    uint256 public totalDeployments;
    
    // Events to notify external applications of state changes
    event TokenDeployed(
        address indexed tokenAddress,
        string name,
        string symbol,
        address indexed owner,
        uint256 indexed tokenId
    );
    
    event DeploymentFeeUpdated(uint256 oldFee, uint256 newFee);
    
    /**
     * @dev Deploys a new TockenToken contract.
     * @param name The desired name for the new token
     * @param symbol The desired symbol (ticker) for the new token
     * @param initialSupply The amount of tokens to mint immediately to the deployer (in whole tokens)
     * Requirements:
     * - The user must send at least the `deploymentFee`.
     * - Name and symbol must not be empty.
     */
    function deployToken(
        string memory name,
        string memory symbol,
        uint256 initialSupply
    ) external payable returns (address) {
        // Validate deployment requirements
        require(msg.value >= deploymentFee, "Insufficient deployment fee");
        require(bytes(name).length > 0, "Name cannot be empty");
        require(bytes(symbol).length > 0, "Symbol cannot be empty");
        require(initialSupply > 0, "Initial supply must be greater than 0");
        
        // Create a new instance of the TockenToken contract
        TockenToken newToken = new TockenToken(name, symbol, msg.sender);
        address tokenAddress = address(newToken);
        
        // Mint the initial supply directly to the requester
        // The token uses 18 decimals, so we multiply by 10^18
        if (initialSupply > 0) {
            newToken.mint(msg.sender, initialSupply * 10**18);
        }
        
        // Record the new token in the factory's state
        TokenInfo memory tokenInfo = TokenInfo({
            tokenAddress: tokenAddress,
            name: name,
            symbol: symbol,
            owner: msg.sender,
            createdAt: block.timestamp
        });
        
        deployedTokens.push(tokenInfo);
        userTokens[msg.sender].push(deployedTokens.length - 1);
        isDeployedToken[tokenAddress] = true;
        totalDeployments++;
        
        // Emit an event for frontend tracking
        emit TokenDeployed(tokenAddress, name, symbol, msg.sender, deployedTokens.length - 1);
        
        return tokenAddress;
    }
    
    /**
     * @dev Returns an array containing all tokens created through this factory.
     */
    function getAllTokens() external view returns (TokenInfo[] memory) {
        return deployedTokens;
    }
    
    /**
     * @dev Retrieves a list of tokens deployed by a specific wallet address.
     * @param user The address to query
     */
    function getUserTokens(address user) external view returns (TokenInfo[] memory) {
        uint256[] memory tokenIds = userTokens[user];
        TokenInfo[] memory userTokenList = new TokenInfo[](tokenIds.length);
        
        for (uint256 i = 0; i < tokenIds.length; i++) {
            userTokenList[i] = deployedTokens[tokenIds[i]];
        }
        
        return userTokenList;
    }
    
    /**
     * @dev Returns the total number of tokens deployed so far.
     */
    function getTokenCount() external view returns (uint256) {
        return deployedTokens.length;
    }
    
    /**
     * @dev Verifies if a specific address is a token deployed by this factory.
     */
    function isToken(address tokenAddress) external view returns (bool) {
        return isDeployedToken[tokenAddress];
    }
    
    /**
     * @dev Allows the factory owner to update the cost of token deployment.
     * @param newFee The new fee amount in wei
     */
    function setDeploymentFee(uint256 newFee) external onlyOwner {
        uint256 oldFee = deploymentFee;
        deploymentFee = newFee;
        emit DeploymentFeeUpdated(oldFee, newFee);
    }
    
    /**
     * @dev Allows the factory owner to withdraw all collected deployment fees.
     */
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");
        
        // Transfer the entire balance to the owner's address
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdrawal failed");
    }
    
    /**
     * @dev Returns the current fee required to deploy a token.
     */
    function getDeploymentFee() external view returns (uint256) {
        return deploymentFee;
    }
}

