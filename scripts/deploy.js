const { ethers } = require("hardhat");

/**
 * Main deployment script for the Tocken ecosystem contracts.
 * This script deploys:
 * 1. TockenToken (Main ERC20)
 * 2. TokenFactory (Factory for users to create their own tokens)
 * 3. StakingContract (Rewards system for token holders)
 */
async function main() {
  console.log("🚀 Starting deployment...");

  // Get the Ethereum account we are using to deploy (defined in hardhat.config.js)
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", (await deployer.getBalance()).toString());

  /* --- Step 1: Deploy the Main Token --- */
  console.log("\n📦 Deploying TockenToken...");
  const TockenToken = await ethers.getContractFactory("TockenToken");
  const token = await TockenToken.deploy(
    "Tocken Token",
    "TKN",
    deployer.address // Initial owner who gets the initial supply
  );
  await token.deployed();
  console.log("✅ TockenToken deployed to:", token.address);

  /* --- Step 2: Deploy the Token Factory --- */
  console.log("\n🏭 Deploying TokenFactory...");
  const TokenFactory = await ethers.getContractFactory("TokenFactory");
  const factory = await TokenFactory.deploy();
  await factory.deployed();
  console.log("✅ TokenFactory deployed to:", factory.address);

  /* --- Step 3: Deploy the Staking Reward System --- */
  console.log("\n🏦 Deploying StakingContract...");
  const StakingContract = await ethers.getContractFactory("StakingContract");
  const staking = await StakingContract.deploy();
  await staking.deployed();
  console.log("✅ StakingContract deployed to:", staking.address);

  /* --- Step 4: Initial System Configuration --- */
  // We create a default staking pool so the system is ready for immediate use.
  console.log("\n🏊 Creating staking pool...");
  const poolId = await staking.createPool(
    token.address, // staking token (what users deposit)
    token.address, // reward token (what users earn - same as staking token for simplicity)
    ethers.utils.parseEther("100") // reward rate: 100 tokens distributed per second among all stakers
  );
  console.log("✅ Staking pool created with ID:", poolId.toString());

  // Technical requirement: the Factory needs the MINTER_ROLE on the Token contract
  // so it can successfully create (mint) new tokens when users request them.
  console.log("\n🔐 Setting up permissions...");
  const MINTER_ROLE = await token.MINTER_ROLE();
  await token.grantRole(MINTER_ROLE, factory.address);
  console.log("✅ Granted MINTER_ROLE to TokenFactory");

  /* --- Step 5: Verification and Final Summary --- */
  console.log("\n🔍 Verifying deployments...");
  
  // Fetch data directly from the newly deployed contracts to confirm they are working
  const tokenName = await token.name();
  const tokenSymbol = await token.symbol();
  const tokenTotalSupply = await token.totalSupply();
  
  console.log("📊 Token Info:");
  console.log("   Name:", tokenName);
  console.log("   Symbol:", tokenSymbol);
  console.log("   Total Supply:", ethers.utils.formatEther(tokenTotalSupply));
  console.log("   Address:", token.address);

  const factoryFee = await factory.getDeploymentFee();
  console.log("🏭 Factory Info:");
  console.log("   Deployment Fee:", ethers.utils.formatEther(factoryFee), "ETH");
  console.log("   Address:", factory.address);

  const poolInfo = await staking.getPoolInfo(1);
  console.log("🏦 Staking Info:");
  console.log("   Pool 1 - Staking Token:", poolInfo.stakingToken);
  console.log("   Pool 1 - Reward Token:", poolInfo.rewardToken);
  console.log("   Pool 1 - Total Staked:", ethers.utils.formatEther(poolInfo.totalStaked));
  console.log("   Pool 1 - Reward Rate:", ethers.utils.formatEther(poolInfo.rewardRate), "tokens/sec");
  console.log("   Address:", staking.address);

  // Collate all deployment data into a single object
  const deploymentInfo = {
    network: hre.network.name,
    deployer: deployer.address,
    contracts: {
      TockenToken: token.address,
      TokenFactory: factory.address,
      StakingContract: staking.address
    },
    deploymentTime: new Date().toISOString()
  };

  console.log("\n📄 Deployment Summary:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  /* --- Step 6: Persist results to disk --- */
  // Saving the addresses to a JSON file makes it easy for the frontend to find them.
  const fs = require("fs");
  const deploymentPath = `./deployments/${hre.network.name}.json`;
  
  // Create deployments directory if it doesn't exist
  if (!fs.existsSync("./deployments")) {
    fs.mkdirSync("./deployments");
  }
  
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n💾 Deployment info saved to: ${deploymentPath}`);

  console.log("\n🎉 Deployment completed successfully!");
  console.log("\n📋 Next steps:");
  console.log("1. Add contract addresses to your frontend configuration");
  console.log("2. Update your .env file with the deployed addresses");
  console.log("3. Run 'npm run frontend' to start the frontend application");
  console.log("4. Test the contracts using the provided test suite");
}

// Standard Hardhat pattern for running async scripts with error handling.
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });

