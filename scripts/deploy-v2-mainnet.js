const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

/**
 * Deployment script for AboreanAutoVaultV2 on Abstract Mainnet
 * Enhanced with validation, safety checks, and comprehensive logging
 */

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("🚀 AboreanAutoVaultV2 - Abstract Mainnet Deployment");
  console.log("═══════════════════════════════════════════════════\n");
  
  // Get deployer
  const [deployer] = await ethers.getSigners();
  const deployerBalance = await ethers.provider.getBalance(deployer.address);
  
  console.log("📋 Deployment Configuration");
  console.log("──────────────────────────────────────────────────");
  console.log("Deployer Address:", deployer.address);
  console.log("Deployer Balance:", ethers.formatEther(deployerBalance), "ETH");
  console.log("Network:", hre.network.name);
  console.log("Chain ID:", (await ethers.provider.getNetwork()).chainId);
  console.log("Block Number:", await ethers.provider.getBlockNumber());
  console.log("Gas Price:", ethers.formatUnits(
    (await ethers.provider.getFeeData()).gasPrice || 0, 
    "gwei"
  ), "gwei");
  console.log("");
  
  // Validate minimum balance
  const minBalance = ethers.parseEther("0.1"); // 0.1 ETH minimum
  if (deployerBalance < minBalance) {
    console.error("❌ Insufficient balance for deployment!");
    console.error(`   Minimum required: ${ethers.formatEther(minBalance)} ETH`);
    console.error(`   Current balance: ${ethers.formatEther(deployerBalance)} ETH`);
    process.exit(1);
  }
  
  // Contract addresses for Abstract Mainnet
  // ⚠️ CRITICAL: These must be verified before deployment!
  const contractAddresses = {
    WETH: process.env.WETH_ADDRESS || "",
    PENGU: process.env.PENGU_ADDRESS || "",
    ABX: process.env.ABX_ADDRESS || "",
    WETH_PENGU_LP: process.env.WETH_PENGU_LP_ADDRESS || "",
    ROUTER: process.env.ABOREAN_ROUTER_ADDRESS || "",
    GAUGE: process.env.WETH_PENGU_GAUGE_ADDRESS || "",
    VOTING_ESCROW: process.env.VOTING_ESCROW_ADDRESS || "",
    VOTER: process.env.VOTER_ADDRESS || "",
  };
  
  // Treasury address (multisig recommended for production)
  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  
  console.log("🔧 Contract Addresses");
  console.log("──────────────────────────────────────────────────");
  Object.entries(contractAddresses).forEach(([key, value]) => {
    const status = value && value !== "" && !value.includes("0x000000000000") ? "✅" : "❌";
    console.log(`${status} ${key.padEnd(20)} ${value || "NOT SET"}`);
  });
  console.log(`${treasury !== deployer.address ? "✅" : "⚠️"} Treasury ${" ".repeat(13)} ${treasury}`);
  if (treasury === deployer.address) {
    console.log("   ⚠️  Warning: Using deployer as treasury. Consider using multisig!");
  }
  console.log("");
  
  // Validate all addresses are set
  const missingAddresses = Object.entries(contractAddresses)
    .filter(([key, value]) => !value || value === "" || value.includes("0x000000000000"))
    .map(([key]) => key);
    
  if (missingAddresses.length > 0) {
    console.error("❌ Missing or Invalid Contract Addresses:");
    missingAddresses.forEach(addr => console.error(`   - ${addr}`));
    console.error("\n📚 How to find these addresses:");
    console.error("   1. Visit https://abscan.org");
    console.error("   2. Search for AboreanFi contracts");
    console.error("   3. Add addresses to your .env file");
    console.error("\nExample .env format:");
    console.error("WETH_ADDRESS=0x...");
    console.error("PENGU_ADDRESS=0x...");
    console.error("ABX_ADDRESS=0x...");
    process.exit(1);
  }
  
  // Validate addresses are valid Ethereum addresses
  console.log("🔍 Validating Addresses...");
  for (const [key, addr] of Object.entries({...contractAddresses, treasury})) {
    try {
      if (!ethers.isAddress(addr)) {
        throw new Error(`Invalid address format for ${key}`);
      }
      // Check if address has code (is a contract)
      const code = await ethers.provider.getCode(addr);
      if (code === "0x" && key !== "treasury") {
        console.warn(`⚠️  Warning: ${key} has no contract code at ${addr}`);
      } else {
        console.log(`✅ ${key}: Valid`);
      }
    } catch (error) {
      console.error(`❌ ${key}: ${error.message}`);
      process.exit(1);
    }
  }
  console.log("");
  
  // Final confirmation prompt
  console.log("⚠️  DEPLOYMENT CONFIRMATION");
  console.log("──────────────────────────────────────────────────");
  console.log("You are about to deploy to MAINNET.");
  console.log("This action is IRREVERSIBLE and will cost real ETH.");
  console.log("");
  console.log("Please verify:");
  console.log("✓ All contract addresses are correct");
  console.log("✓ You have tested on testnet");
  console.log("✓ Security audit is complete");
  console.log("✓ Treasury address is a multisig (recommended)");
  console.log("✓ You have sufficient ETH for gas");
  console.log("");
  
  // In production, add a confirmation step
  if (hre.network.name === "abstractMainnet") {
    console.log("⏸️  Waiting 10 seconds before deployment...");
    console.log("   Press Ctrl+C to cancel if anything is incorrect.\n");
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
  
  try {
    // Get contract factory
    console.log("📦 Compiling Contract...");
    const AboreanAutoVaultV2 = await ethers.getContractFactory("AboreanAutoVaultV2");
    
    // Estimate deployment gas
    console.log("⛽ Estimating Gas...");
    const deploymentData = AboreanAutoVaultV2.getDeployTransaction(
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
    
    const estimatedGas = await ethers.provider.estimateGas({
      from: deployer.address,
      data: deploymentData.data
    });
    
    const feeData = await ethers.provider.getFeeData();
    const estimatedCost = estimatedGas * (feeData.gasPrice || feeData.maxFeePerGas || 0n);
    
    console.log("Estimated Gas:", estimatedGas.toString());
    console.log("Estimated Cost:", ethers.formatEther(estimatedCost), "ETH");
    console.log("");
    
    // Deploy
    console.log("🚀 Deploying AboreanAutoVaultV2...");
    const vault = await AboreanAutoVaultV2.deploy(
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
    
    console.log("⏳ Waiting for confirmation...");
    await vault.waitForDeployment();
    
    const vaultAddress = await vault.getAddress();
    const deployTx = vault.deploymentTransaction();
    
    console.log("\n═══════════════════════════════════════════════════");
    console.log("✅ DEPLOYMENT SUCCESSFUL!");
    console.log("═══════════════════════════════════════════════════");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 Transaction Hash:", deployTx?.hash);
    console.log("⛽ Gas Used:", deployTx?.gasLimit?.toString());
    console.log("");
    
    // Verify contract configuration
    console.log("📊 Verifying Vault Configuration...");
    console.log("──────────────────────────────────────────────────");
    try {
      const name = await vault.name();
      const symbol = await vault.symbol();
      const owner = await vault.owner();
      const performanceFee = await vault.performanceFee();
      const maxSlippage = await vault.maxSlippage();
      const swapSlippage = await vault.swapSlippage();
      const minCompoundInterval = await vault.minCompoundInterval();
      const minCompoundRewards = await vault.minCompoundRewards();
      
      console.log("Name:", name);
      console.log("Symbol:", symbol);
      console.log("Owner:", owner);
      console.log("Treasury:", await vault.treasury());
      console.log("Performance Fee:", performanceFee.toString(), "/ 10000", `(${Number(performanceFee) / 100}%)`);
      console.log("Max Slippage:", maxSlippage.toString(), "/ 10000", `(${Number(maxSlippage) / 100}%)`);
      console.log("Swap Slippage:", swapSlippage.toString(), "/ 10000", `(${Number(swapSlippage) / 100}%)`);
      console.log("Min Compound Interval:", minCompoundInterval.toString(), "seconds", `(${Number(minCompoundInterval) / 3600} hours)`);
      console.log("Min Compound Rewards:", ethers.formatEther(minCompoundRewards), "ABX");
      console.log("");
      
      // Verify token addresses
      console.log("🔗 Immutable References:");
      console.log("WETH:", await vault.WETH());
      console.log("PENGU:", await vault.PENGU());
      console.log("ABX:", await vault.ABX());
      console.log("LP Token:", await vault.LP_TOKEN());
      console.log("");
      
    } catch (error) {
      console.error("⚠️  Could not fetch vault info:", error.message);
    }
    
    // Save deployment info
    const deploymentInfo = {
      network: hre.network.name,
      chainId: Number((await ethers.provider.getNetwork()).chainId),
      contractAddress: vaultAddress,
      contractName: "AboreanAutoVaultV2",
      deploymentTx: deployTx?.hash,
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      blockNumber: await ethers.provider.getBlockNumber(),
      gasUsed: deployTx?.gasLimit?.toString(),
      constructorArgs: {
        WETH: contractAddresses.WETH,
        PENGU: contractAddresses.PENGU,
        ABX: contractAddresses.ABX,
        WETH_PENGU_LP: contractAddresses.WETH_PENGU_LP,
        ROUTER: contractAddresses.ROUTER,
        GAUGE: contractAddresses.GAUGE,
        VOTING_ESCROW: contractAddresses.VOTING_ESCROW,
        VOTER: contractAddresses.VOTER,
        treasury: treasury,
      },
    };
    
    // Create deployments directory
    const deploymentsDir = path.join(__dirname, '..', 'deployments');
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }
    
    // Save deployment info
    const deploymentFile = path.join(deploymentsDir, `${hre.network.name}-v2-${Date.now()}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    
    console.log("💾 Deployment Info Saved");
    console.log("──────────────────────────────────────────────────");
    console.log("File:", deploymentFile);
    console.log("");
    
    // Generate verification command
    console.log("🔍 Contract Verification");
    console.log("──────────────────────────────────────────────────");
    console.log("To verify on Abscan, run:\n");
    console.log(`npx hardhat verify --network ${hre.network.name} ${vaultAddress} \\`);
    console.log(`  "${contractAddresses.WETH}" \\`);
    console.log(`  "${contractAddresses.PENGU}" \\`);
    console.log(`  "${contractAddresses.ABX}" \\`);
    console.log(`  "${contractAddresses.WETH_PENGU_LP}" \\`);
    console.log(`  "${contractAddresses.ROUTER}" \\`);
    console.log(`  "${contractAddresses.GAUGE}" \\`);
    console.log(`  "${contractAddresses.VOTING_ESCROW}" \\`);
    console.log(`  "${contractAddresses.VOTER}" \\`);
    console.log(`  "${treasury}"`);
    console.log("");
    
    // Next steps
    console.log("📋 Next Steps");
    console.log("──────────────────────────────────────────────────");
    console.log("1. ✅ Verify contract on Abscan (command above)");
    console.log("2. 🔍 Verify all contract addresses on explorer");
    console.log("3. 🧪 Test deposit with small amount");
    console.log("4. 🔐 Transfer ownership to multisig (if applicable)");
    console.log("5. 🎯 Monitor initial operations closely");
    console.log("6. 📢 Announce to community");
    console.log("7. 📊 Set up monitoring & analytics");
    console.log("");
    
    console.log("═══════════════════════════════════════════════════");
    console.log("🎉 DEPLOYMENT COMPLETE!");
    console.log("═══════════════════════════════════════════════════");
    console.log(`Contract: ${vaultAddress}`);
    console.log(`Explorer: https://abscan.org/address/${vaultAddress}`);
    console.log("");
    
  } catch (error) {
    console.error("\n═══════════════════════════════════════════════════");
    console.error("❌ DEPLOYMENT FAILED");
    console.error("═══════════════════════════════════════════════════");
    console.error("Error:", error.message);
    if (error.data) {
      console.error("Data:", error.data);
    }
    if (error.transaction) {
      console.error("Transaction:", error.transaction);
    }
    console.error("\n Stack Trace:");
    console.error(error.stack);
    process.exit(1);
  }
}

// Error handling
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Script execution failed:");
    console.error(error);
    process.exit(1);
  });

