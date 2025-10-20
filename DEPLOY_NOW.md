# 🚀 Quick Deploy to Abstract Mainnet

## ✅ Ready to Deploy!

Your contract has been audited, fixed, and is ready for deployment using Forge (foundry-zksync).

---

## 📋 What We Did

1. ✅ **Security Audit Complete** - See `SECURITY_AUDIT.md`
2. ✅ **Created Enhanced V2 Contract** - Fixed all critical issues
3. ✅ **Compiled Successfully** - Using foundry-zksync  
4. ✅ **Deployment Script Ready** - `deploy-abstract.sh`

---

## 🚦 Before You Deploy

### 1. Set Up Your .env File

Make sure your `.env` has all required addresses:

```bash
# Required
PRIVATE_KEY=your_private_key_here

# Contract Addresses (get from https://abscan.org)
WETH_ADDRESS=0x...
PENGU_ADDRESS=0x...
ABX_ADDRESS=0x...
WETH_PENGU_LP_ADDRESS=0x...
ABOREAN_ROUTER_ADDRESS=0x...
WETH_PENGU_GAUGE_ADDRESS=0x...
VOTING_ESCROW_ADDRESS=0x...
VOTER_ADDRESS=0x...

# Optional (uses deployer if not set)
TREASURY_ADDRESS=0x...
```

### 2. Fund Your Deployer Wallet

Make sure you have at least **0.2 ETH** in your deployer wallet on Abstract mainnet.

- Bridge ETH to Abstract: https://bridge.abstract.xyz
- Or use any supported bridge

### 3. Verify Contract Addresses

Double-check all addresses on https://abscan.org to ensure they're correct!

---

## 🎯 Deploy Commands

### Deploy to Testnet (Recommended First)

```bash
./deploy-abstract.sh testnet
```

Test everything on testnet first:
- Make a small deposit
- Try withdrawing  
- Test compound function
- Verify all parameters

### Deploy to Mainnet

```bash
./deploy-abstract.sh mainnet
```

The script will:
1. ✅ Validate all addresses
2. ✅ Check your balance
3. ✅ Show all parameters
4. ⚠️ Ask for confirmation (mainnet only)
5. 🚀 Deploy with ZKsync compatibility
6. 🔍 Auto-verify on block explorer

---

## 📊 Key Contract Features (V2)

### Security Enhancements
- ✅ SafeERC20 for all transfers
- ✅ Zero address validation
- ✅ Slippage protection on swaps (2%)
- ✅ Flash loan protection  
- ✅ Fixed vote weight (100% = 10000)
- ✅ Compound controls (min 1 hour, 1 ABX)
- ✅ Emergency pause system

### Default Parameters
- Performance Fee: 2% (200/10000)
- Max Slippage: 3% (300/10000)
- Swap Slippage: 2% (200/10000)
- Lock Duration: 4 years
- Lock Percentage: 50% of rewards

---

## 🔍 After Deployment

### Immediate Actions

1. **Save the contract address** - You'll see it in the output
2. **Verify on Explorer** - Check https://abscan.org/address/YOUR_ADDRESS
3. **Test with small amounts** - Deposit 0.01 ETH worth
4. **Monitor closely** - Watch first few transactions

### Optional: Transfer Ownership

For production, transfer ownership to a multisig:

```bash
cast send YOUR_VAULT_ADDRESS \
  "transferOwnership(address)" \
  YOUR_MULTISIG_ADDRESS \
  --rpc-url https://api.mainnet.abs.xyz \
  --private-key $PRIVATE_KEY \
  --zksync
```

---

## 📚 Documentation

- **Security Audit**: `SECURITY_AUDIT.md`
- **Full Deployment Guide**: `DEPLOYMENT_GUIDE.md`
- **Deployment Checklist**: `DEPLOYMENT_CHECKLIST.md`
- **Contract V2**: `contracts/AboreanAutoVaultV2.sol`

---

## ⚠️ Important Reminders

1. **Test on testnet first** - Always!
2. **Verify addresses** - Double and triple check
3. **Start small** - Don't deposit large amounts immediately
4. **Monitor actively** - Watch the first 24-48 hours closely
5. **Have pause ready** - Know how to pause if needed

---

## 🆘 Emergency Procedures

### If Something Goes Wrong

**Pause the contract:**
```bash
cast send YOUR_VAULT_ADDRESS \
  "pause()" \
  --rpc-url https://api.mainnet.abs.xyz \
  --private-key $PRIVATE_KEY \
  --zksync
```

**Enable emergency mode:**
```bash
cast send YOUR_VAULT_ADDRESS \
  "toggleEmergencyMode()" \
  --rpc-url https://api.mainnet.abs.xyz \
  --private-key $PRIVATE_KEY \
  --zksync
```

---

## 🎉 You're Ready!

Everything is set up and ready to go. When you're ready to deploy:

```bash
# First: Test on testnet
./deploy-abstract.sh testnet

# Then: Deploy to mainnet
./deploy-abstract.sh mainnet
```

Good luck! 🚀

---

## 📞 Resources

- **Abstract Docs**: https://docs.abs.xyz
- **Abscan**: https://abscan.org
- **Bridge**: https://bridge.abstract.xyz
- **Foundry Docs**: https://docs.abs.xyz/build-on-abstract/smart-contracts/foundry

