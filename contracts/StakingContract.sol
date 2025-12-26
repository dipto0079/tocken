// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

/**
 * @title StakingContract
 * @dev Highly flexible staking contract that supports multiple pools.
 * Users can stake specific tokens to earn rewards in the same or different tokens.
 * The contract manages rewards based on time elapsed and total amount staked.
 */
contract StakingContract is ReentrancyGuard, Ownable {
    using SafeMath for uint256;
    
    // Detailed information about a user's position in a staking pool
    struct Staker {
        uint256 stakedAmount;   // Total amount of tokens currently staked by the user
        uint256 rewardDebt;     // Rewards already accounted for or paid out
        uint256 lastUpdateTime; // Last time the staker's position was updated
        bool isStaking;         // Flag to track if the user has an active stake
    }
    
    // Configuration and state for an individual staking pool
    struct Pool {
        IERC20 stakingToken;    // Token that users deposit into the pool
        IERC20 rewardToken;     // Token that is distributed as a reward
        uint256 totalStaked;    // Total tokens currently held in this pool
        uint256 rewardPerToken; // Accumulated reward per staked token
        uint256 lastUpdateTime; // Last timestamp when rewards were calculated
        uint256 rewardRate;     // Amount of reward tokens distributed per second
        uint256 periodFinish;   // Timestamp when reward distribution ends
        bool isActive;          // Whether the pool is open for staking
    }
    
    // Mappings to manage data across multiple pools and users
    mapping(uint256 => Pool) public pools; // Mapping from pool ID to Pool details
    mapping(uint256 => mapping(address => Staker)) public stakers; // poolId => userAddress => Staker info
    mapping(address => uint256[]) public userPools; // Tracks which pools a user has participated in
    
    uint256 public poolCount; // Sequential ID counter for pools
    uint256 public constant REWARD_DURATION = 30 days; // Default duration for a reward cycle
    uint256 public constant MIN_STAKE_AMOUNT = 100 * 10**18; // Minimum threshold to prevent dust stakes
    
    // Events to track project activity on-chain
    event PoolCreated(uint256 indexed poolId, address stakingToken, address rewardToken);
    event Staked(uint256 indexed poolId, address indexed user, uint256 amount);
    event Withdrawn(uint256 indexed poolId, address indexed user, uint256 amount);
    event RewardPaid(uint256 indexed poolId, address indexed user, uint256 reward);
    event PoolUpdated(uint256 indexed poolId, uint256 rewardRate);
    
    /**
     * @dev Initialize a new staking pool with specific tokens and reward rate.
     * Only the contract owner can create new pools.
     */
    function createPool(
        address stakingToken,
        address rewardToken,
        uint256 rewardRate
    ) external onlyOwner returns (uint256) {
        // Validate input addresses
        require(stakingToken != address(0), "Invalid staking token");
        require(rewardToken != address(0), "Invalid reward token");
        require(rewardRate > 0, "Reward rate must be greater than 0");
        
        poolCount++;
        uint256 poolId = poolCount;
        
        // Setup initial pool state
        pools[poolId] = Pool({
            stakingToken: IERC20(stakingToken),
            rewardToken: IERC20(rewardToken),
            totalStaked: 0,
            rewardPerToken: 0,
            lastUpdateTime: block.timestamp,
            rewardRate: rewardRate,
            periodFinish: block.timestamp.add(REWARD_DURATION),
            isActive: true
        });
        
        emit PoolCreated(poolId, stakingToken, rewardToken);
        return poolId;
    }
    
    /**
     * @dev Allows users to deposit tokens into a pool to start earning rewards.
     * Users must approve this contract to spend their tokens beforehand.
     */
    function stake(uint256 poolId, uint256 amount) external nonReentrant {
        // Basic validations
        require(pools[poolId].isActive, "Pool is not active");
        require(amount >= MIN_STAKE_AMOUNT, "Amount below minimum stake");
        require(amount > 0, "Cannot stake 0");
        
        Pool storage pool = pools[poolId];
        Staker storage staker = stakers[poolId][msg.sender];
        
        // Calculate and credit any pending rewards before changing the staked balance
        updateReward(poolId, msg.sender);
        
        // Transfer tokens from the user to this contract
        pool.stakingToken.transferFrom(msg.sender, address(this), amount);
        
        // Update user state
        if (staker.isStaking) {
            staker.stakedAmount = staker.stakedAmount.add(amount);
        } else {
            staker.stakedAmount = amount;
            staker.isStaking = true;
            userPools[msg.sender].push(poolId); // Track that user joined this pool
        }
        
        // Update pool total
        pool.totalStaked = pool.totalStaked.add(amount);
        staker.lastUpdateTime = block.timestamp;
        
        emit Staked(poolId, msg.sender, amount);
    }
    
    /**
     * @dev Allows users to withdraw their staked tokens from a pool.
     * Pending rewards are automatically updated during this process.
     */
    function withdraw(uint256 poolId, uint256 amount) external nonReentrant {
        require(amount > 0, "Cannot withdraw 0");
        
        Pool storage pool = pools[poolId];
        Staker storage staker = stakers[poolId][msg.sender];
        
        // Validate withdrawal attempt
        require(staker.isStaking, "Not staking in this pool");
        require(staker.stakedAmount >= amount, "Insufficient staked amount");
        
        // Lock in earned rewards before decreasing stake
        updateReward(poolId, msg.sender);
        
        // Update stats
        staker.stakedAmount = staker.stakedAmount.sub(amount);
        pool.totalStaked = pool.totalStaked.sub(amount);
        
        // If user withdrew everything, mark them as no longer staking
        if (staker.stakedAmount == 0) {
            staker.isStaking = false;
        }
        
        // Send tokens back to the user
        pool.stakingToken.transfer(msg.sender, amount);
        
        emit Withdrawn(poolId, msg.sender, amount);
    }
    
    /**
     * @dev Transfers all accumulated reward tokens for a specific pool to the user.
     */
    function claimReward(uint256 poolId) external nonReentrant {
        // Synchronize reward state
        updateReward(poolId, msg.sender);
        
        Staker storage staker = stakers[poolId][msg.sender];
        uint256 reward = staker.rewardDebt;
        
        require(reward > 0, "No rewards to claim");
        
        // Reset reward debt before transfer to prevent reentrancy attacks (handled by nonReentrant anyway)
        staker.rewardDebt = 0;
        pools[poolId].rewardToken.transfer(msg.sender, reward);
        
        emit RewardPaid(poolId, msg.sender, reward);
    }
    
    /**
     * @dev Calculates and updates the reward state for the pool and a specific user.
     * This logic is the core of the reward distribution algorithm.
     */
    function updateReward(uint256 poolId, address user) public {
        Pool storage pool = pools[poolId];
        Staker storage staker = stakers[poolId][user];
        
        // Update the accumulated reward per token for the entire pool based on time elapsed
        if (block.timestamp > pool.lastUpdateTime) {
            if (pool.totalStaked > 0) {
                uint256 timeElapsed = block.timestamp.sub(pool.lastUpdateTime);
                uint256 reward = timeElapsed.mul(pool.rewardRate);
                pool.rewardPerToken = pool.rewardPerToken.add(
                    reward.mul(1e18).div(pool.totalStaked)
                );
            }
            pool.lastUpdateTime = block.timestamp;
        }
        
        // Calculate user's share of the new rewards and add it to their debt
        if (staker.isStaking) {
            uint256 earned = staker.stakedAmount.mul(pool.rewardPerToken).div(1e18).sub(staker.rewardDebt);
            staker.rewardDebt = staker.rewardDebt.add(earned);
        }
    }
    
    /**
     * @dev View function to check a user's current stake and accrued rewards without sending a transaction.
     */
    function getUserInfo(uint256 poolId, address user) external view returns (
        uint256 stakedAmount,
        uint256 pendingReward,
        bool isStaking
    ) {
        Staker storage staker = stakers[poolId][user];
        Pool storage pool = pools[poolId];
        
        // Simulate reward calculation for the current block time
        uint256 rewardPerToken = pool.rewardPerToken;
        if (block.timestamp > pool.lastUpdateTime && pool.totalStaked > 0) {
            uint256 timeElapsed = block.timestamp.sub(pool.lastUpdateTime);
            uint256 reward = timeElapsed.mul(pool.rewardRate);
            rewardPerToken = rewardPerToken.add(reward.mul(1e18).div(pool.totalStaked));
        }
        
        uint256 earned = 0;
        if (staker.isStaking) {
            earned = staker.stakedAmount.mul(rewardPerToken).div(1e18).sub(staker.rewardDebt);
        }
        
        return (staker.stakedAmount, earned, staker.isStaking);
    }
    
    /**
     * @dev View function to get configuration and current state of a specific pool.
     */
    function getPoolInfo(uint256 poolId) external view returns (
        address stakingToken,
        address rewardToken,
        uint256 totalStaked,
        uint256 rewardRate,
        uint256 periodFinish,
        bool isActive
    ) {
        Pool storage pool = pools[poolId];
        return (
            address(pool.stakingToken),
            address(pool.rewardToken),
            pool.totalStaked,
            pool.rewardRate,
            pool.periodFinish,
            pool.isActive
        );
    }
    
    /**
     * @dev Returns an array of pool IDs that a specific user has participated in.
     */
    function getUserPools(address user) external view returns (uint256[] memory) {
        return userPools[user];
    }
    
    /**
     * @dev Allows the owner to adjust the reward rate of an existing pool.
     */
    function updatePoolRewardRate(uint256 poolId, uint256 newRewardRate) external onlyOwner {
        require(pools[poolId].isActive, "Pool is not active");
        pools[poolId].rewardRate = newRewardRate;
        emit PoolUpdated(poolId, newRewardRate);
    }
    
    /**
     * @dev Enables or disables a pool. Staking is only allowed in active pools.
     */
    function togglePool(uint256 poolId) external onlyOwner {
        pools[poolId].isActive = !pools[poolId].isActive;
    }
    
    /**
     * @dev Emergency function allowing the owner to withdraw leftover staking tokens from a pool.
     * USE WITH CAUTION: This could affect users' ability to withdraw their stakes.
     */
    function emergencyWithdraw(uint256 poolId) external onlyOwner {
        Pool storage pool = pools[poolId];
        uint256 balance = pool.stakingToken.balanceOf(address(this));
        if (balance > 0) {
            pool.stakingToken.transfer(owner(), balance);
        }
    }
}

