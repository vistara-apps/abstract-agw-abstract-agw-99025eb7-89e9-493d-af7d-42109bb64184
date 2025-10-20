const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Deploying AboreanAutoVault...");
  
  // Get the contract factory
  const AboreanAutoVault = await ethers.getContractFactory("AboreanAutoVault");
  
  // Contract addresses - REPLACE THESE with actual addresses from abscan.org
  const contractAddresses = {
    // TODO: Find these addresses on https://abscan.org
    WETH: process.env.WETH_ADDRESS || "0x0000000000000000000000000000000000000000", 
    PENGU: process.env.PENGU_ADDRESS || "0x0000000000000000000000000000000000000000",
    ABX: process.env.ABX_ADDRESS || "0x0000000000000000000000000000000000000000",
    WETH_PENGU_LP: process.env.WETH_PENGU_LP_ADDRESS || "0x0000000000000000000000000000000000000000",
    ROUTER: process.env.ABOREAN_ROUTER_ADDRESS || "0x0000000000000000000000000000000000000000",
    GAUGE: process.env.WETH_PENGU_GAUGE_ADDRESS || "0x0000000000000000000000000000000000000000", 
    VOTING_ESCROW: process.env.VOTING_ESCROW_ADDRESS || "0x0000000000000000000000000000000000000000",
    VOTER: process.env.VOTER_ADDRESS || "0x0000000000000000000000000000000000000000"
  };
  
  // Treasury address (deployer by default)
  const [deployer] = await ethers.getSigners();
  const treasury = deployer.address;
  
  console.log("📋 Deployment Configuration:");
  console.log("Deployer:", deployer.address);
  console.log("Treasury:", treasury);
  console.log("Network:", hre.network.name);
  console.log("\n🔧 Contract Addresses:");
  Object.entries(contractAddresses).forEach(([key, value]) => {
    console.log(`${key}: ${value}`);
  });
  
  // Validate addresses
  const zeroAddress = "0x0000000000000000000000000000000000000000";
  const missingAddresses = Object.entries(contractAddresses)
    .filter(([key, value]) => value === zeroAddress)
    .map(([key]) => key);
    
  if (missingAddresses.length > 0) {
    console.log("\n❌ Missing contract addresses:");
    missingAddresses.forEach(addr => console.log(`  - ${addr}`));
    console.log("\n🔍 Please find these addresses on https://abscan.org and update your .env file");
    console.log("Deployment will continue with zero addresses for testing...\n");
  }
  
  try {
    // Deploy the vault
    console.log("⏳ Deploying contract...");
    const vault = await AboreanAutoVault.deploy(
      contractAddresses.WETH,
      contractAddresses.PENGU,
      contractAddresses.ABX,
      contractAddresses.WETH_PENGU_LP,
      contractAddresses.ROUTER,
      contractAddresses.GAUGE,
      contractAddresses.VOTING_ESCROW,
      contractAddresses.VOTER,
      treasury
    );
    
    console.log("⏳ Waiting for deployment...");
    await vault.deployed();
    
    console.log("\n✅ Deployment Successful!");
    console.log("📄 Contract Address:", vault.address);
    console.log("🔗 Transaction Hash:", vault.deployTransaction.hash);
    
    // Verify contract info
    console.log("\n📊 Vault Info:");
    try {
      const name = await vault.name();
      const symbol = await vault.symbol();
      const owner = await vault.owner();
      
      console.log("Name:", name);
      console.log("Symbol:", symbol);
      console.log("Owner:", owner);
      console.log("Performance Fee:", await vault.performanceFee(), "/ 10000 (basis points)");
      console.log("Max Slippage:", await vault.maxSlippage(), "/ 10000 (basis points)");
    } catch (error) {
      console.log("Could not fetch vault info:", error.message);
    }
    
    // Save deployment info
    const deploymentInfo = {
      network: hre.network.name,
      contractAddress: vault.address,
      deploymentTx: vault.deployTransaction.hash,
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      contractAddresses,
      gasUsed: vault.deployTransaction.gasLimit?.toString(),
    };
    
    const fs = require('fs');
    const path = require('path');
    
    // Create deployments directory if it doesn't exist
    const deploymentsDir = path.join(__dirname, '..', 'deployments');
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir);
    }
    
    // Save deployment info
    const deploymentFile = path.join(deploymentsDir, `${hre.network.name}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    
    console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);
    
    // Contract verification instructions
    if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
      console.log("\n🔍 To verify the contract, run:");
      console.log(`npx hardhat verify --network ${hre.network.name} ${vault.address} \\`);
      console.log(`  "${contractAddresses.WETH}" \\`);
      console.log(`  "${contractAddresses.PENGU}" \\`);
      console.log(`  "${contractAddresses.ABX}" \\`);
      console.log(`  "${contractAddresses.WETH_PENGU_LP}" \\`);
      console.log(`  "${contractAddresses.ROUTER}" \\`);
      console.log(`  "${contractAddresses.GAUGE}" \\`);
      console.log(`  "${contractAddresses.VOTING_ESCROW}" \\`);
      console.log(`  "${contractAddresses.VOTER}" \\`);
      console.log(`  "${treasury}"`);
    }
    
    console.log("\n🎉 Deployment Complete!");
    console.log("\nNext Steps:");
    console.log("1. 🔍 Verify contract addresses are correct");
    console.log("2. 🧪 Test deposit/withdraw functions on testnet");
    console.log("3. 💰 Fund the contract with some initial liquidity");
    console.log("4. 🚀 Set up the frontend to interact with the vault");
    
  } catch (error) {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  }
}

// Handle errors
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });