# Security Audit Report - AboreanAutoVault

**Contract:** AboreanAutoVault.sol  
**Date:** October 20, 2025  
**Auditor:** AI Security Review  
**Version:** v1.0

---

## Executive Summary

The AboreanAutoVault is an auto-compounding yield vault for WETH/PENGU LP tokens on AboreanFi. The contract implements a vault strategy that stakes LP tokens, earns ABX rewards, and compounds them by locking 50% as veABX for governance boost while adding the other 50% back to the LP position.

**Overall Risk Assessment: MEDIUM-HIGH**

### Issues Found
- 🔴 **Critical:** 3 issues
- 🟠 **High:** 4 issues  
- 🟡 **Medium:** 6 issues
- 🔵 **Low/Informational:** 8 issues

---

## 🔴 Critical Issues

### C1. Missing Zero Address Validation in Constructor
**Severity:** Critical  
**Location:** Lines 74-97  
**Status:** ❌ Not Fixed

**Description:**
The constructor does not validate that input addresses are non-zero. If zero addresses are provided, the contract will be permanently broken.

**Code:**
```solidity
constructor(
    address _weth,
    address _pengu,
    // ... no zero checks
) ERC20("Aborean Auto-Vault WETH/PENGU", "avWETH-PENGU") {
    WETH = IERC20(_weth);
    // ...
}
```

**Impact:** Contract becomes unusable if deployed with zero addresses. Funds could be locked.

**Recommendation:**
```solidity
require(_weth != address(0), "Zero address: WETH");
require(_pengu != address(0), "Zero address: PENGU");
// ... add for all addresses
```

---

### C2. No Slippage Protection on Swap Operations
**Severity:** Critical  
**Location:** Lines 377-444  
**Status:** ❌ Not Fixed

**Description:**
All swap functions use `amountOutMin = 0`, which provides zero slippage protection. This exposes users to sandwich attacks and MEV exploitation.

**Code:**
```solidity
function _swapWETHToPENGU(uint256 wethAmount) internal returns (uint256) {
    uint256[] memory amounts = router.swapExactTokensForTokens(
        wethAmount,
        0, // ⚠️ No slippage protection!
        routes,
        address(this),
        block.timestamp + 300
    );
}
```

**Impact:** Loss of funds through MEV attacks, sandwich attacks, and unfavorable price execution.

**Recommendation:**
- Implement price oracle integration (Chainlink, Uniswap TWAP)
- Calculate minimum amounts based on current pool ratios with acceptable slippage
- Add user-configurable slippage parameters

---

### C3. Vote Weight Misconfiguration
**Severity:** Critical  
**Location:** Line 25, Lines 322-330  
**Status:** ❌ Not Fixed

**Description:**
The contract sets `VOTE_PERCENTAGE = 100` and votes with weight 100, but most ve(3,3) systems expect weights to sum to 10,000 (100% in basis points).

**Code:**
```solidity
uint256 public constant VOTE_PERCENTAGE = 100; // Should be 10000!

// Later...
weights[0] = VOTE_PERCENTAGE; // This is only 1% voting power!
voter.vote(veTokenId, pools, weights);
```

**Impact:** Vault will only vote with 1% of its veABX power instead of 100%, severely reducing yield boost effectiveness.

**Recommendation:**
```solidity
uint256 public constant VOTE_PERCENTAGE = 10000; // 100% in basis points
```

---

## 🟠 High Severity Issues

### H1. Unchecked External Call Return Values
**Severity:** High  
**Location:** Multiple locations  
**Status:** ❌ Not Fixed

**Description:**
The contract doesn't validate return values from external calls, particularly token transfers.

**Code:**
```solidity
WETH.transferFrom(msg.sender, address(this), wethAmount); // No return check
ABX.transfer(treasury, fee); // No return check
```

**Impact:** Silent failures could lead to accounting inconsistencies and loss of funds.

**Recommendation:**
Use OpenZeppelin's SafeERC20 library:
```solidity
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
using SafeERC20 for IERC20;

WETH.safeTransferFrom(msg.sender, address(this), wethAmount);
```

---

### H2. Unlimited Token Approvals
**Severity:** High  
**Location:** Lines 120, 121, 139, etc.  
**Status:** ❌ Not Fixed

**Description:**
The contract gives unlimited approvals to external contracts before each operation without clearing them after.

**Code:**
```solidity
WETH.approve(address(router), wethAmount); // Gives exact approval
// But if router is compromised, it could use old approvals
```

**Impact:** If the router or gauge contracts are compromised or have bugs, they could drain all vault tokens.

**Recommendation:**
- Use exact approvals (already done - good!)
- Consider resetting approvals to 0 after operations for extra safety
- Implement emergency approval revocation function

---

### H3. Missing Input Validation on Admin Functions
**Severity:** High  
**Location:** Lines 525-557  
**Status:** ⚠️ Partially Fixed

**Description:**
Admin functions lack comprehensive validation. For example, `setTreasury` doesn't check for zero address.

**Code:**
```solidity
function setTreasury(address _treasury) external onlyOwner {
    treasury = _treasury; // No zero address check!
    emit TreasuryUpdated(_treasury);
}
```

**Impact:** Could permanently lock performance fees if set to zero address.

**Recommendation:**
```solidity
function setTreasury(address _treasury) external onlyOwner {
    require(_treasury != address(0), "Zero address");
    treasury = _treasury;
    emit TreasuryUpdated(_treasury);
}
```

---

### H4. Flash Loan Attack Vector
**Severity:** High  
**Location:** Lines 99-150 (deposit functions)  
**Status:** ❌ Not Fixed

**Description:**
The vault calculates shares based on current totalLPStaked/totalSupply ratio without any protection against flash loan manipulations.

**Code:**
```solidity
function _calculateShares(uint256 lpAmount) internal view returns (uint256) {
    if (totalShares == 0) return lpAmount;
    return (lpAmount * totalShares) / totalLPStaked; // Can be manipulated
}
```

**Impact:** Attacker could use flash loans to manipulate the share price and profit at the expense of other depositors.

**Recommendation:**
- Implement deposit cooldown period
- Add virtual shares mechanism (EIP-4626 style)
- Consider using time-weighted average calculations
- Add minimum deposit amount

---

## 🟡 Medium Severity Issues

### M1. Inaccurate Preview Functions
**Severity:** Medium  
**Location:** Lines 496-521  
**Status:** ❌ Not Fixed

**Description:**
Preview functions use simplified calculations that don't match actual execution.

**Code:**
```solidity
function previewDeposit(uint256 wethAmount, uint256 penguAmount) 
    external view returns (uint256 shares, uint256 lpAmount) 
{
    lpAmount = wethAmount + penguAmount; // Oversimplified!
    shares = _calculateShares(lpAmount);
}
```

**Impact:** Users get inaccurate estimates leading to unexpected slippage.

**Recommendation:**
- Query actual router quotes using `quoteAddLiquidity`
- Match preview logic exactly with execution logic

---

### M2. No veNFT Lock Extension Mechanism
**Severity:** Medium  
**Location:** Lines 309-331  
**Status:** ❌ Not Fixed

**Description:**
Once the veNFT lock expires, the vault loses all voting power and can't extend the lock.

**Impact:** After 4 years, the vault stops receiving boosted rewards until manual intervention.

**Recommendation:**
Add function to extend lock:
```solidity
function extendVeLock() external onlyOwner {
    require(veTokenId != 0, "No veNFT");
    votingEscrow.increase_unlock_time(veTokenId, LOCK_DURATION);
}
```

---

### M3. Emergency Withdraw Implementation
**Severity:** Medium  
**Location:** Lines 249-264  
**Status:** ⚠️ Needs Improvement

**Description:**
Emergency withdraw gives LP tokens directly to users instead of underlying WETH/PENGU, forcing users to manually unwind positions.

**Impact:** Users may struggle to exit in emergency, especially if DEX is also experiencing issues.

**Recommendation:**
Consider adding option to withdraw underlying tokens even in emergency mode.

---

### M4. Missing Compound Frequency Controls
**Severity:** Medium  
**Location:** Lines 271-304  
**Status:** ❌ Not Fixed

**Description:**
Anyone can call compound() at any time, potentially wasting gas on small amounts.

**Impact:** Inefficient gas usage, potential griefing.

**Recommendation:**
```solidity
uint256 public minCompoundInterval = 1 hours;
uint256 public minCompoundRewards = 1e18;

function compound() external nonReentrant whenNotPaused {
    require(block.timestamp >= lastCompound + minCompoundInterval, "Too soon");
    uint256 rewards = ABX.balanceOf(address(this));
    require(rewards >= minCompoundRewards, "Rewards too small");
    // ...
}
```

---

### M5. Single Point of Failure - Owner Key
**Severity:** Medium  
**Location:** Throughout (Ownable)  
**Status:** ❌ Not Fixed

**Description:**
All admin functions rely on single owner address. If private key is lost, contract becomes unmanageable.

**Impact:** Loss of key means inability to update parameters, pause contract, or handle emergencies.

**Recommendation:**
- Consider using AccessControl with multiple roles
- Implement timelock for critical operations
- Consider multisig ownership (Gnosis Safe)

---

### M6. Lack of Upgradability
**Severity:** Medium  
**Location:** Contract architecture  
**Status:** ❌ Not Fixed

**Description:**
Contract is not upgradeable. Any bugs or improvements require full migration.

**Impact:** Users must migrate to new contract if improvements needed.

**Recommendation:**
Consider using UUPS or Transparent Proxy pattern for future versions (but adds complexity).

---

## 🔵 Low Severity & Informational

### L1. Incomplete Custom Errors
**Location:** Lines 65-71  
Some error messages still use string reverts instead of custom errors.

### L2. Gas Optimization - Storage Reads
**Location:** Multiple  
Functions like `withdraw()` read `totalSupply()` and `totalLPStaked` multiple times.

### L3. Magic Numbers
**Location:** Throughout  
Values like `300` (deadline) are hardcoded. Consider constants.

### L4. Missing Event Emission
**Location:** Lines 309-331  
`_lockAndVote` doesn't emit event when adding to existing lock.

### L5. Approve Race Condition
**Location:** Throughout  
Standard ERC20 approve race condition (mitigated by exact approvals).

### L6. Deadline Not Validated
**Location:** User-facing functions  
Block.timestamp + 300 hardcoded, not validated against user preference.

### L7. No Pause Reason
**Location:** Lines 541-556  
Pause events don't include reason.

### L8. Incomplete Documentation
**Location:** Throughout  
Some functions lack complete NatSpec comments.

---

## Recommendations Priority

### Must Fix Before Mainnet:
1. ✅ Add zero address checks in constructor (C1)
2. ✅ Implement slippage protection on swaps (C2)  
3. ✅ Fix vote percentage to 10000 (C3)
4. ✅ Add SafeERC20 for all token transfers (H1)
5. ✅ Add zero address check in setTreasury (H3)

### Should Fix Before Mainnet:
6. Add flash loan protection mechanisms (H4)
7. Fix preview functions to match execution (M1)
8. Add veNFT lock extension function (M2)
9. Add minimum compound thresholds (M4)
10. Consider multisig ownership (M5)

### Nice to Have:
11. Improve emergency withdraw UX (M3)
12. Gas optimizations (L2)
13. Complete documentation (L8)

---

## Testing Recommendations

### Before Mainnet Deployment:

1. **Unit Tests** (Comprehensive)
   - Test all deposit/withdraw scenarios
   - Test compound with various reward amounts
   - Test slippage protection
   - Test emergency functions
   - Test admin functions
   - Test edge cases (first deposit, last withdraw, etc.)

2. **Integration Tests**
   - Test against actual AboreanFi contracts on testnet
   - Test full lifecycle: deposit → compound → withdraw
   - Test veNFT creation and voting
   - Test with real DEX liquidity

3. **Stress Tests**
   - Test with large deposit amounts
   - Test with multiple users
   - Test sandwich attack scenarios
   - Test flash loan attack scenarios

4. **Manual Testing on Testnet**
   - Deploy to Abstract testnet
   - Perform real deposits and withdrawals
   - Monitor gas costs
   - Verify UI integration
   - Test emergency procedures

---

## Deployment Checklist

- [ ] All critical issues fixed
- [ ] All high severity issues addressed
- [ ] Contract compiled successfully
- [ ] All tests passing (100% coverage target)
- [ ] Testnet deployment completed
- [ ] Testnet testing completed (minimum 1 week)
- [ ] External audit completed (recommended)
- [ ] Emergency procedures documented
- [ ] Multisig setup for ownership
- [ ] Contract verified on block explorer
- [ ] Documentation complete
- [ ] Insurance considered

---

## Conclusion

The AboreanAutoVault contract has a solid foundation with good use of OpenZeppelin libraries and reentrancy protection. However, several critical and high-severity issues must be addressed before mainnet deployment, particularly:

1. Slippage protection on swaps
2. Vote weight configuration
3. Input validation
4. Flash loan protection

With these fixes implemented and thorough testing completed, the contract should be suitable for mainnet deployment.

---

**Disclaimer:** This audit does not guarantee the absence of vulnerabilities. Professional third-party audit is recommended before handling significant funds.

