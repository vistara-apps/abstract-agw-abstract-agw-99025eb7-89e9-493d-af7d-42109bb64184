const { ethers } = require("hardhat");

async function main() {
  console.log("🔧 AboreanAutoVault Interaction Script");
  
  // Load deployment info
  const fs = require('fs');
  const path = require('path');
  const deploymentFile = path.join(__dirname, '..', 'deployments', `${hre.network.name}.json`);
  
  if (!fs.existsSync(deploymentFile)) {
    console.error(`❌ No deployment found for network: ${hre.network.name}`);
    console.log(`Expected file: ${deploymentFile}`);
    process.exit(1);
  }
  
  const deployment = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
  console.log(`📄 Loading vault at: ${deployment.contractAddress}`);
  
  // Connect to the deployed contract
  const AboreanAutoVault = await ethers.getContractFactory("AboreanAutoVault");
  const vault = AboreanAutoVault.attach(deployment.contractAddress);
  
  const [signer] = await ethers.getSigners();
  console.log(`👤 Using account: ${signer.address}`);
  
  try {
    console.log("\n📊 Fetching Vault Information...");
    
    // Basic vault info
    const name = await vault.name();
    const symbol = await vault.symbol();
    const owner = await vault.owner();
    const totalSupply = await vault.totalSupply();
    const performanceFee = await vault.performanceFee();
    
    console.log("Vault Name:", name);
    console.log("Symbol:", symbol);
    console.log("Owner:", owner);
    console.log("Total Shares:", ethers.utils.formatEther(totalSupply));
    console.log("Performance Fee:", performanceFee.toString(), "basis points");
    
    // Get detailed vault info
    const vaultInfo = await vault.getVaultInfo();
    console.log("\n🏦 Vault Details:");
    console.log("Total Value Locked:", ethers.utils.formatEther(vaultInfo.totalValueLocked));
    console.log("Total Shares:", ethers.utils.formatEther(vaultInfo.totalShares));
    console.log("Share Price:", ethers.utils.formatEther(vaultInfo.sharePrice));
    console.log("Last Compound:", new Date(vaultInfo.lastCompoundTime * 1000).toLocaleString());
    console.log("veNFT ID:", vaultInfo.veNFTId.toString());
    console.log("Pending Rewards:", ethers.utils.formatEther(vaultInfo.pendingRewards));
    
    // Check user balance
    const userShares = await vault.balanceOf(signer.address);
    console.log("\n👤 Your Position:");
    console.log("Vault Shares:", ethers.utils.formatEther(userShares));
    
    if (userShares.gt(0)) {
      // Preview withdrawal
      try {
        const [wethOut, penguOut] = await vault.previewWithdraw(userShares);
        console.log("If you withdraw all:");
        console.log("  WETH:", ethers.utils.formatEther(wethOut));
        console.log("  PENGU:", ethers.utils.formatEther(penguOut));
      } catch (error) {
        console.log("Could not preview withdrawal:", error.message);
      }
    }
    
    // Interactive menu
    console.log("\n🔧 Available Actions:");
    console.log("1. Test deposit (requires WETH and PENGU)");
    console.log("2. Test compound (if rewards available)");
    console.log("3. Test withdrawal (if you have shares)");
    console.log("4. Check token balances");
    console.log("5. Exit");
    
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    rl.question('\nChoose an action (1-5): ', async (answer) => {
      try {
        switch (answer.trim()) {
          case '1':
            await testDeposit(vault, signer);
            break;
          case '2':
            await testCompound(vault);
            break;
          case '3':
            await testWithdrawal(vault, signer);
            break;
          case '4':
            await checkBalances(vault, signer, deployment);
            break;
          case '5':
            console.log("👋 Goodbye!");
            break;
          default:
            console.log("❌ Invalid option");
        }
      } catch (error) {
        console.error("❌ Action failed:", error.message);
      }
      rl.close();
    });
    
  } catch (error) {
    console.error("❌ Failed to interact with vault:", error);
    process.exit(1);
  }
}

async function testDeposit(vault, signer) {
  console.log("\n💰 Testing Deposit...");
  
  // Check if we have tokens
  const wethBalance = await ethers.provider.getBalance(signer.address);
  console.log("ETH Balance:", ethers.utils.formatEther(wethBalance));
  
  console.log("⚠️  Note: This is a test function. In production you would:");
  console.log("1. Get WETH by wrapping ETH");
  console.log("2. Get PENGU tokens from AboreanFi");
  console.log("3. Approve tokens for the vault");
  console.log("4. Call vault.deposit() or vault.depositWETH()");
  
  // Example of how deposit would work:
  console.log("\n📝 Example deposit code:");
  console.log(`
// 1. Wrap ETH to WETH
const weth = await ethers.getContractAt("IERC20", wethAddress);
await weth.deposit({ value: ethers.utils.parseEther("0.1") });

// 2. Get PENGU tokens (swap on AboreanFi)
// ... implementation depends on available liquidity

// 3. Approve tokens
await weth.approve(vault.address, wethAmount);
await pengu.approve(vault.address, penguAmount);

// 4. Deposit
await vault.deposit(wethAmount, penguAmount, minShares);
  `);
}

async function testCompound(vault) {
  console.log("\n🔄 Testing Compound...");
  
  try {
    // Check if there are rewards to compound
    const vaultInfo = await vault.getVaultInfo();
    
    if (vaultInfo.pendingRewards.eq(0)) {
      console.log("❌ No pending rewards to compound");
      return;
    }
    
    console.log("💰 Pending rewards:", ethers.utils.formatEther(vaultInfo.pendingRewards));
    console.log("⏳ Attempting to compound...");
    
    const tx = await vault.compound();
    console.log("📝 Transaction sent:", tx.hash);
    
    const receipt = await tx.wait();
    console.log("✅ Compound successful!");
    console.log("⛽ Gas used:", receipt.gasUsed.toString());
    
  } catch (error) {
    console.error("❌ Compound failed:", error.message);
  }
}

async function testWithdrawal(vault, signer) {
  console.log("\n💸 Testing Withdrawal...");
  
  const userShares = await vault.balanceOf(signer.address);
  
  if (userShares.eq(0)) {
    console.log("❌ You have no shares to withdraw");
    return;
  }
  
  console.log("Your shares:", ethers.utils.formatEther(userShares));
  
  try {
    // Preview withdrawal
    const [wethOut, penguOut] = await vault.previewWithdraw(userShares);
    console.log("Expected output:");
    console.log("  WETH:", ethers.utils.formatEther(wethOut));
    console.log("  PENGU:", ethers.utils.formatEther(penguOut));
    
    console.log("\n📝 To withdraw, you would call:");
    console.log(`vault.withdraw(${userShares.toString()}, minWeth, minPengu)`);
    
  } catch (error) {
    console.error("❌ Withdrawal preview failed:", error.message);
  }
}

async function checkBalances(vault, signer, deployment) {
  console.log("\n💰 Checking Token Balances...");
  
  const addresses = deployment.contractAddresses;
  
  try {
    // ETH balance
    const ethBalance = await ethers.provider.getBalance(signer.address);
    console.log("ETH:", ethers.utils.formatEther(ethBalance));
    
    // Check token balances if addresses are available
    for (const [token, address] of Object.entries(addresses)) {
      if (address && address !== "0x0000000000000000000000000000000000000000") {
        try {
          const tokenContract = await ethers.getContractAt("IERC20Extended", address);
          const balance = await tokenContract.balanceOf(signer.address);
          const symbol = await tokenContract.symbol();
          console.log(`${symbol}:`, ethers.utils.formatEther(balance));
        } catch (error) {
          console.log(`${token}: Could not fetch balance`);
        }
      }
    }
    
    // Vault shares
    const vaultShares = await vault.balanceOf(signer.address);
    console.log("Vault Shares:", ethers.utils.formatEther(vaultShares));
    
  } catch (error) {
    console.error("❌ Failed to check balances:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });