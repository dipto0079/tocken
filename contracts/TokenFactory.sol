// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./TockenToken.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TokenFactory
 * @dev Factory contract for deploying new ERC20 tokens
 */
contract TokenFactory is Ownable {
    struct TokenInfo {
        address tokenAddress;
        string name;
        string symbol;
        address owner;
        uint256 createdAt;
    }
    
    TokenInfo[] public deployedTokens;
    mapping(address => uint256[]) public userTokens;
    mapping(address => bool) public isDeployedToken;
    
    uint256 public deploymentFee = 0.01 ether;
    uint256 public totalDeployments;
    
    event TokenDeployed(
        address indexed tokenAddress,
        string name,
        string symbol,
        address indexed owner,
        uint256 indexed tokenId
    );
    
    event DeploymentFeeUpdated(uint256 oldFee, uint256 newFee);
    
    /**
     * @dev Deploy a new token
     * @param name Token name
     * @param symbol Token symbol
     * @param initialSupply Initial token supply
     */
    function deployToken(
        string memory name,
        string memory symbol,
        uint256 initialSupply
    ) external payable returns (address) {
        require(msg.value >= deploymentFee, "Insufficient deployment fee");
        require(bytes(name).length > 0, "Name cannot be empty");
        require(bytes(symbol).length > 0, "Symbol cannot be empty");
        require(initialSupply > 0, "Initial supply must be greater than 0");
        
        TockenToken newToken = new TockenToken(name, symbol, msg.sender);
        address tokenAddress = address(newToken);
        
        // Mint initial supply to the deployer
        if (initialSupply > 0) {
            newToken.mint(msg.sender, initialSupply * 10**18);
        }
        
        // Store token info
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
        
        emit TokenDeployed(tokenAddress, name, symbol, msg.sender, deployedTokens.length - 1);
        
        return tokenAddress;
    }
    
    /**
     * @dev Get all deployed tokens
     */
    function getAllTokens() external view returns (TokenInfo[] memory) {
        return deployedTokens;
    }
    
    /**
     * @dev Get tokens deployed by a specific user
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
     * @dev Get token count
     */
    function getTokenCount() external view returns (uint256) {
        return deployedTokens.length;
    }
    
    /**
     * @dev Check if address is a deployed token
     */
    function isToken(address tokenAddress) external view returns (bool) {
        return isDeployedToken[tokenAddress];
    }
    
    /**
     * @dev Update deployment fee (owner only)
     */
    function setDeploymentFee(uint256 newFee) external onlyOwner {
        uint256 oldFee = deploymentFee;
        deploymentFee = newFee;
        emit DeploymentFeeUpdated(oldFee, newFee);
    }
    
    /**
     * @dev Withdraw collected fees (owner only)
     */
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdrawal failed");
    }
    
    /**
     * @dev Get deployment fee
     */
    function getDeploymentFee() external view returns (uint256) {
        return deploymentFee;
    }
}
