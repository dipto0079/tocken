// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title TockenToken
 * @dev Advanced ERC20 token with minting, burning, pausing, and role-based access control.
 * These features allow the token to be used in various DeFi and governance scenarios.
 * Compatible with both Ethereum (ERC20) and Binance Smart Chain (BEP20) ecosystems.
 */
contract TockenToken is ERC20, ERC20Burnable, ERC20Pausable, AccessControl, ReentrancyGuard {
    // Define unique identifiers for different roles in the system
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE"); // Role allowed to mint new tokens
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE"); // Role allowed to pause token transfers
    bytes32 public constant BLACKLIST_ROLE = keccak256("BLACKLIST_ROLE"); // Role allowed to blacklist addresses
    
    // Define supply constants
    uint256 public constant INITIAL_SUPPLY = 1000000 * 10**18; // Initial amount: 1 million tokens
    uint256 public constant MAX_SUPPLY = 10000000 * 10**18; // Maximum limit: 10 million tokens
    
    // Mapping to track addresses that are restricted from transacting
    mapping(address => bool) public blacklisted;
    
    // Events to log important state changes on the blockchain
    event Blacklisted(address indexed account, bool status); // Logs when an address's blacklist status changes
    event TokensMinted(address indexed to, uint256 amount); // Logs when new tokens are created
    event TokensBurned(address indexed from, uint256 amount); // Logs when tokens are destroyed
    
    /**
     * @dev Constructor that initializes the token and sets up initial roles.
     * @param name The name of the token
     * @param symbol The symbol of the token
     * @param initialOwner The address that will receive initial supply and administrative roles
     */
    constructor(
        string memory name,
        string memory symbol,
        address initialOwner
    ) ERC20(name, symbol) {
        // Assign all administrative and operational roles to the initial owner
        _grantRole(DEFAULT_ADMIN_ROLE, initialOwner);
        _grantRole(MINTER_ROLE, initialOwner);
        _grantRole(PAUSER_ROLE, initialOwner);
        _grantRole(BLACKLIST_ROLE, initialOwner);
        
        // Mint the initial supply to the specified owner address
        _mint(initialOwner, INITIAL_SUPPLY);
    }
    
    /**
     * @dev Creates `amount` new tokens for `to`.
     * Requirements:
     * - The caller must have the `MINTER_ROLE`.
     * - The total supply after minting must not exceed `MAX_SUPPLY`.
     */
    function mint(address to, uint256 amount) public onlyRole(MINTER_ROLE) {
        // Check if the new total supply would stay within the maximum limit
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        
        _mint(to, amount);
        emit TokensMinted(to, amount);
    }
    
    /**
     * @dev Pauses all token transfers in case of emergency or maintenance.
     * Requirements:
     * - The caller must have the `PAUSER_ROLE`.
     */
    function pause() public onlyRole(PAUSER_ROLE) {
        _pause();
    }
    
    /**
     * @dev Unpauses token transfers, returning the contract to normal operation.
     * Requirements:
     * - The caller must have the `PAUSER_ROLE`.
     */
    function unpause() public onlyRole(PAUSER_ROLE) {
        _unpause();
    }
    
    /**
     * @dev Restricts or restores an address's ability to send or receive tokens.
     * @param account The address to be updated
     * @param status True to blacklist, False to unblacklist
     * Requirements:
     * - The caller must have the `BLACKLIST_ROLE`.
     */
    function setBlacklist(address account, bool status) public onlyRole(BLACKLIST_ROLE) {
        blacklisted[account] = status;
        emit Blacklisted(account, status);
    }
    
    /**
     * @dev Updates blacklist status for multiple addresses in a single transaction.
     * Useful for saving gas when managing large lists of restricted addresses.
     */
    function batchSetBlacklist(address[] memory accounts, bool status) public onlyRole(BLACKLIST_ROLE) {
        for (uint256 i = 0; i < accounts.length; i++) {
            blacklisted[accounts[i]] = status;
            emit Blacklisted(accounts[i], status);
        }
    }
    
    /**
     * @dev Internal hook called before any transfer of tokens.
     * This includes minting and burning.
     * It ensures that neither the sender nor the recipient is blacklisted.
     */
    function _update(address from, address to, uint256 value) internal virtual override(ERC20, ERC20Pausable) {
        // Prevent transactions involving blacklisted addresses
        require(!blacklisted[from], "Sender is blacklisted");
        require(!blacklisted[to], "Recipient is blacklisted");
        
        // Proceed with the standard ERC20 update logic (which also handles pausing)
        super._update(from, to, value);
    }
    
    /**
     * @dev Returns the number of decimals used for token calculations.
     * Standard is 18, matching Ethereum's wei.
     */
    function decimals() public view virtual override returns (uint8) {
        return 18;
    }
    
    /**
     * @dev Convenience function to retrieve essential token details in a single call.
     * Useful for frontend integrations to reduce RPC requests.
     */
    function getTokenInfo() public view returns (
        string memory tokenName,
        string memory tokenSymbol,
        uint256 totalTokenSupply,
        uint256 maxTokenSupply,
        uint8 tokenDecimals
    ) {
        return (
            name(),
            symbol(),
            totalSupply(),
            MAX_SUPPLY,
            decimals()
        );
    }
    
    /**
     * @dev Checks if a given address is currently blacklisted.
     */
    function isBlacklisted(address account) public view returns (bool) {
        return blacklisted[account];
    }
    
    /**
     * @dev Emergency function allowing the admin to recover ERC20 tokens sent to this contract by mistake.
     * Note: This cannot be used to recover the contract's own tokens.
     */
    function emergencyRecover(address token, address to, uint256 amount) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(token != address(this), "Cannot recover own token");
        IERC20(token).transfer(to, amount);
    }
}

