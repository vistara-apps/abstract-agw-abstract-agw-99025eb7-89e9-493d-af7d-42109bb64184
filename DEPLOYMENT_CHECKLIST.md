# 🚀 Abstract Mainnet Deployment Checklist

## Pre-Deployment Requirements

### 1. ✅ Security Audit Complete
- [ ] All critical issues from SECURITY_AUDIT.md fixed
- [ ] All high-severity issues addressed
- [ ] Contract reviewed by at least 2 developers
- [ ] Consider external professional audit (recommended for mainnet)
- [ ] Bug bounty program considered

### 2. ✅ Testing Complete
- [ ] All unit tests passing (`npm run test`)
- [ ] Test coverage > 90% for critical functions
- [ ] Integration tests on Abstract testnet completed
- [ ] Tested with actual AboreanFi contracts on testnet
- [ ] Manual testing completed (minimum 1 week on testnet)
- [ ] Edge cases tested (first deposit, last withdraw, emergency scenarios)
- [ ] Gas optimization verified
- [ ] Slippage scenarios tested

### 3. ✅ Contract Preparation
- [ ] Contract compiled without errors (`npm run compile`)
- [ ] No linter errors
- [ ] All TODOs and FIXMEs resolved
- [ ] Using AboreanAutoVaultV2 with security fixes
- [ ] Constructor parameters documented
- [ ] All constants validated

### 4. ✅ Contract Addresses Verified
Find these on https://abscan.org

- [ ] WETH address verified on Abstract mainnet
- [ ] PENGU address verified on Abstract mainnet
- [ ] ABX (AboreanFi token) address verified
- [ ] WETH/PENGU LP token address verified
- [ ] AboreanFi Router address verified
- [ ] WETH/PENGU Gauge address verified
- [ ] Voting Escrow address verified
- [ ] Voter contract address verified
- [ ] All addresses have contract code (not EOAs)
- [ ] All addresses match official AboreanFi documentation

### 5. ✅ Environment Setup
- [ ] `.env` file created with all required variables
- [ ] Private key set (from hardware wallet recommended)
- [ ] Deployer wallet has sufficient ETH (minimum 0.2 ETH recommended)
- [ ] RPC endpoint configured for Abstract mainnet
- [ ] Block explorer API key configured (if using verification)

### 6. ✅ Wallet & Treasury Setup
- [ ] Deployer address confirmed
- [ ] Treasury address configured (multisig strongly recommended)
- [ ] Treasury is NOT the deployer address (unless intentional)
- [ ] Multisig signers identified and ready
- [ ] Emergency contact procedures established

### 7. ✅ Parameters Configuration
Review and confirm these deployment parameters:

- [ ] Performance fee: 2% (200/10000) - acceptable?
- [ ] Max slippage: 3% (300/10000) - acceptable?
- [ ] Swap slippage: 2% (200/10000) - acceptable?
- [ ] Min compound interval: 1 hour - acceptable?
- [ ] Min compound rewards: 1 ABX - acceptable?
- [ ] Lock duration: 4 years - acceptable?
- [ ] Lock percentage: 50% - acceptable?

### 8. ✅ Infrastructure Preparation
- [ ] Block explorer (Abscan) access confirmed
- [ ] RPC endpoint stable and reliable
- [ ] Backup RPC endpoints configured
- [ ] Monitoring tools ready (optional but recommended)
- [ ] Analytics dashboard planned
- [ ] Error alerting configured

### 9. ✅ Documentation
- [ ] README.md up to date
- [ ] API documentation complete
- [ ] User guide prepared
- [ ] Integration guide for frontend ready
- [ ] Emergency procedures documented
- [ ] Admin operations documented

### 10. ✅ Team Readiness
- [ ] All team members notified of deployment time
- [ ] Roles and responsibilities clear
- [ ] Emergency contacts available
- [ ] Post-deployment monitoring plan ready
- [ ] Communication plan ready

---

## Deployment Day Checklist

### Phase 1: Final Verification (T-30 minutes)
- [ ] Latest code pulled from main branch
- [ ] All dependencies installed (`npm install`)
- [ ] Compilation successful (`npm run compile`)
- [ ] Tests passing (`npm run test`)
- [ ] Environment variables verified
- [ ] Deployer wallet balance confirmed
- [ ] Network connectivity confirmed
- [ ] Gas price checked (is it reasonable?)

### Phase 2: Deployment (T-0)
- [ ] Run deployment script: `npm run deploy:mainnet`
- [ ] Monitor deployment transaction
- [ ] Save deployment transaction hash
- [ ] Wait for sufficient confirmations (recommended: 10+)
- [ ] Verify contract address received
- [ ] Document contract address immediately

### Phase 3: Immediate Post-Deployment (T+5 minutes)
- [ ] Contract address added to documentation
- [ ] Verify contract on Abscan
- [ ] Check contract initialization state
- [ ] Verify token addresses in contract
- [ ] Verify treasury address in contract
- [ ] Verify owner address in contract
- [ ] Verify fee parameters
- [ ] Take snapshot of initial state

### Phase 4: Functional Testing (T+15 minutes)
- [ ] Test deposit with small amount (0.01 WETH + equivalent PENGU)
- [ ] Verify shares received correctly
- [ ] Verify LP tokens staked in gauge
- [ ] Check vault info function returns correct data
- [ ] Test preview functions
- [ ] Verify events emitted correctly

### Phase 5: Advanced Testing (T+30 minutes)
- [ ] Test depositWETH function (if applicable)
- [ ] Test withdrawal with small amount
- [ ] Verify received tokens match expectations
- [ ] Test compound function (after some rewards accumulated)
- [ ] Verify veNFT created (after first compound)
- [ ] Check voting mechanism works

### Phase 6: Security Verification (T+1 hour)
- [ ] Verify contract is pausable by owner
- [ ] Test pause function works
- [ ] Test unpause function works
- [ ] Verify emergency mode toggle works
- [ ] Verify only owner can call admin functions
- [ ] Check for any unexpected events or errors
- [ ] Monitor for unusual transactions

### Phase 7: Admin Setup (T+2 hours)
- [ ] Transfer ownership to multisig (if applicable)
- [ ] Set up monitoring and alerts
- [ ] Configure analytics tracking
- [ ] Set up incident response procedures
- [ ] Brief support team on new contract

---

## Post-Deployment (Week 1)

### Daily Checks
- [ ] Monitor contract interactions
- [ ] Check for any failed transactions
- [ ] Monitor TVL growth
- [ ] Check compound operations
- [ ] Monitor gas usage
- [ ] Check for security issues
- [ ] Respond to community questions

### End of Week 1
- [ ] Review all transactions
- [ ] Analyze user behavior
- [ ] Check vault performance
- [ ] Review any issues encountered
- [ ] Plan improvements if needed
- [ ] Community feedback gathered
- [ ] Consider insurance options

---

## Required Environment Variables

Create a `.env` file with:

```bash
# Deployment
PRIVATE_KEY=your_private_key_here

# Abstract Mainnet RPC (Optional - hardhat.config already has default)
ABSTRACT_MAINNET_RPC=https://api.mainnet.abs.xyz

# Contract Addresses (CRITICAL - Get from https://abscan.org)
WETH_ADDRESS=0x...
PENGU_ADDRESS=0x...
ABX_ADDRESS=0x...
WETH_PENGU_LP_ADDRESS=0x...
ABOREAN_ROUTER_ADDRESS=0x...
WETH_PENGU_GAUGE_ADDRESS=0x...
VOTING_ESCROW_ADDRESS=0x...
VOTER_ADDRESS=0x...

# Treasury (Multisig recommended)
TREASURY_ADDRESS=0x...

# Block Explorer (Optional)
ABSTRACT_API_KEY=your_api_key_here
```

---

## Deployment Commands

### Compile Contract
```bash
npm run compile
```

### Run Tests
```bash
npm run test
```

### Deploy to Testnet (Practice Run)
```bash
npm run deploy:testnet
```

### Deploy to Mainnet (PRODUCTION)
```bash
npm run deploy:mainnet
```

### Verify Contract
```bash
npx hardhat verify --network abstractMainnet <CONTRACT_ADDRESS> \
  "WETH_ADDRESS" \
  "PENGU_ADDRESS" \
  "ABX_ADDRESS" \
  "LP_ADDRESS" \
  "ROUTER_ADDRESS" \
  "GAUGE_ADDRESS" \
  "VOTING_ESCROW_ADDRESS" \
  "VOTER_ADDRESS" \
  "TREASURY_ADDRESS"
```

---

## Emergency Procedures

### If Deployment Fails
1. **DO NOT PANIC**
2. Check error message carefully
3. Verify all addresses are correct
4. Check deployer has sufficient ETH
5. Verify network connectivity
6. Check gas price isn't too low
7. Review transaction on block explorer
8. If needed, adjust and redeploy

### If Bug Found Post-Deployment
1. **Assess severity immediately**
2. If critical: Pause contract (`pause()`)
3. If critical: Enable emergency mode (`toggleEmergencyMode()`)
4. Notify all users immediately
5. Coordinate emergency withdrawal if needed
6. Prepare fix and new deployment
7. Communicate transparently with community

### If Funds at Risk
1. **PAUSE IMMEDIATELY**
2. Enable emergency mode
3. Assess the risk
4. If possible, execute emergency token recovery
5. Notify users via all channels
6. Work with security experts
7. Consider white-hat rescue operations
8. Plan migration if necessary

---

## Key Contacts

Document these before deployment:

- **Deployer:** [Name] - [Contact]
- **Treasury Multisig Signers:**
  - Signer 1: [Name] - [Contact]
  - Signer 2: [Name] - [Contact]  
  - Signer 3: [Name] - [Contact]
- **Security Lead:** [Name] - [Contact]
- **Frontend Team:** [Name] - [Contact]
- **Community Manager:** [Name] - [Contact]

---

## Success Criteria

After 1 week, the deployment is successful if:

- ✅ No critical bugs discovered
- ✅ All user interactions working as expected
- ✅ Compound function working correctly
- ✅ veNFT creation and voting working
- ✅ No security incidents
- ✅ TVL growing steadily
- ✅ Positive community feedback
- ✅ Gas costs reasonable
- ✅ All admin functions working
- ✅ Emergency procedures tested (on testnet)

---

## Additional Resources

- **Abstract Docs:** https://docs.abs.xyz
- **Abscan Explorer:** https://abscan.org
- **AboreanFi Docs:** [Link to AboreanFi documentation]
- **Support Chat:** [Discord/Telegram link]
- **Security Audit Report:** SECURITY_AUDIT.md in this repo

---

## Final Pre-Deployment Sign-Off

Before deploying to mainnet, all team members must sign off:

- [ ] **Technical Lead:** _________________ Date: _______
- [ ] **Security Lead:** _________________ Date: _______
- [ ] **Product Lead:** _________________ Date: _______
- [ ] **Community Lead:** _________________ Date: _______

---

**Remember:** Deploying to mainnet is irreversible. Take your time, triple-check everything, and don't rush. It's better to delay deployment than to deploy with issues.

**Good luck! 🚀**

