// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

/**
 * @title StakingContract
 * @dev Staking contract for earning rewards
 */
contract StakingContract is ReentrancyGuard, Ownable {
    using SafeMath for uint256;
    
    struct Staker {
        uint256 stakedAmount;
        uint256 rewardDebt;
        uint256 lastUpdateTime;
        bool isStaking;
    }
    
    struct Pool {
        IERC20 stakingToken;
        IERC20 rewardToken;
        uint256 totalStaked;
        uint256 rewardPerToken;
        uint256 lastUpdateTime;
        uint256 rewardRate;
        uint256 periodFinish;
        bool isActive;
    }
    
    mapping(uint256 => Pool) public pools;
    mapping(uint256 => mapping(address => Staker)) public stakers;
    mapping(address => uint256[]) public userPools;
    
    uint256 public poolCount;
    uint256 public constant REWARD_DURATION = 30 days;
    uint256 public constant MIN_STAKE_AMOUNT = 100 * 10**18; // 100 tokens minimum
    
    event PoolCreated(uint256 indexed poolId, address stakingToken, address rewardToken);
    event Staked(uint256 indexed poolId, address indexed user, uint256 amount);
    event Withdrawn(uint256 indexed poolId, address indexed user, uint256 amount);
    event RewardPaid(uint256 indexed poolId, address indexed user, uint256 reward);
    event PoolUpdated(uint256 indexed poolId, uint256 rewardRate);
    
    /**
     * @dev Create a new staking pool
     */
    function createPool(
        address stakingToken,
        address rewardToken,
        uint256 rewardRate
    ) external onlyOwner returns (uint256) {
        require(stakingToken != address(0), "Invalid staking token");
        require(rewardToken != address(0), "Invalid reward token");
        require(rewardRate > 0, "Reward rate must be greater than 0");
        
        poolCount++;
        uint256 poolId = poolCount;
        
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
     * @dev Stake tokens in a pool
     */
    function stake(uint256 poolId, uint256 amount) external nonReentrant {
        require(pools[poolId].isActive, "Pool is not active");
        require(amount >= MIN_STAKE_AMOUNT, "Amount below minimum stake");
        require(amount > 0, "Cannot stake 0");
        
        Pool storage pool = pools[poolId];
        Staker storage staker = stakers[poolId][msg.sender];
        
        updateReward(poolId, msg.sender);
        
        pool.stakingToken.transferFrom(msg.sender, address(this), amount);
        
        if (staker.isStaking) {
            staker.stakedAmount = staker.stakedAmount.add(amount);
        } else {
            staker.stakedAmount = amount;
            staker.isStaking = true;
            userPools[msg.sender].push(poolId);
        }
        
        pool.totalStaked = pool.totalStaked.add(amount);
        staker.lastUpdateTime = block.timestamp;
        
        emit Staked(poolId, msg.sender, amount);
    }
    
    /**
     * @dev Withdraw staked tokens
     */
    function withdraw(uint256 poolId, uint256 amount) external nonReentrant {
        require(pools[poolId].isActive, "Pool is not active");
        require(amount > 0, "Cannot withdraw 0");
        
        Pool storage pool = pools[poolId];
        Staker storage staker = stakers[poolId][msg.sender];
        
        require(staker.isStaking, "Not staking in this pool");
        require(staker.stakedAmount >= amount, "Insufficient staked amount");
        
        updateReward(poolId, msg.sender);
        
        staker.stakedAmount = staker.stakedAmount.sub(amount);
        pool.totalStaked = pool.totalStaked.sub(amount);
        
        if (staker.stakedAmount == 0) {
            staker.isStaking = false;
        }
        
        pool.stakingToken.transfer(msg.sender, amount);
        
        emit Withdrawn(poolId, msg.sender, amount);
    }
    
    /**
     * @dev Claim rewards
     */
    function claimReward(uint256 poolId) external nonReentrant {
        require(pools[poolId].isActive, "Pool is not active");
        
        updateReward(poolId, msg.sender);
        
        Staker storage staker = stakers[poolId][msg.sender];
        uint256 reward = staker.rewardDebt;
        
        require(reward > 0, "No rewards to claim");
        
        staker.rewardDebt = 0;
        pools[poolId].rewardToken.transfer(msg.sender, reward);
        
        emit RewardPaid(poolId, msg.sender, reward);
    }
    
    /**
     * @dev Update reward for a user
     */
    function updateReward(uint256 poolId, address user) public {
        Pool storage pool = pools[poolId];
        Staker storage staker = stakers[poolId][user];
        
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
        
        if (staker.isStaking) {
            uint256 earned = staker.stakedAmount.mul(pool.rewardPerToken).div(1e18).sub(staker.rewardDebt);
            staker.rewardDebt = staker.rewardDebt.add(earned);
        }
    }
    
    /**
     * @dev Get user's staking info
     */
    function getUserInfo(uint256 poolId, address user) external view returns (
        uint256 stakedAmount,
        uint256 pendingReward,
        bool isStaking
    ) {
        Staker storage staker = stakers[poolId][user];
        Pool storage pool = pools[poolId];
        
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
     * @dev Get pool info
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
     * @dev Get user's pools
     */
    function getUserPools(address user) external view returns (uint256[] memory) {
        return userPools[user];
    }
    
    /**
     * @dev Update pool reward rate (owner only)
     */
    function updatePoolRewardRate(uint256 poolId, uint256 newRewardRate) external onlyOwner {
        require(pools[poolId].isActive, "Pool is not active");
        pools[poolId].rewardRate = newRewardRate;
        emit PoolUpdated(poolId, newRewardRate);
    }
    
    /**
     * @dev Toggle pool status (owner only)
     */
    function togglePool(uint256 poolId) external onlyOwner {
        pools[poolId].isActive = !pools[poolId].isActive;
    }
    
    /**
     * @dev Emergency withdraw (owner only)
     */
    function emergencyWithdraw(uint256 poolId) external onlyOwner {
        Pool storage pool = pools[poolId];
        uint256 balance = pool.stakingToken.balanceOf(address(this));
        if (balance > 0) {
            pool.stakingToken.transfer(owner(), balance);
        }
    }
}
