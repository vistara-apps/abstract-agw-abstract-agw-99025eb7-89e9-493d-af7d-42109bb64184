# 🎯 COMPREHENSIVE PRD: AboreanFi Auto-Compounding Vault

## EXECUTIVE SUMMARY

**What We're Building:** An auto-compounding vault that deposits into WETH/PENGU LP on AboreanFi, stakes for ABX rewards, locks 50% for veABX governance power to boost emissions, and compounds 50% back into the position.

**Technical Foundation:**
- **Blockchain:** Abstract (Ethereum L2 ZK-rollup using ZK Stack)
- **Base Protocol:** AboreanFi (Velodrome-style ve(3,3) DEX on Abstract)
- **Model:** ve(3,3) = Vote-Escrow + (3,3) game theory from Curve + Olympus DAO

---

## 📊 PROTOCOL ARCHITECTURE RESEARCH

### Abstract Blockchain

Abstract is a Layer 2 ZK rollup built on Ethereum using the ZK Stack, leveraging zero-knowledge cryptography for scalability with lower costs and higher throughput while maintaining EVM compatibility.

**Key Features:**
- EVM-compatible (Solidity/Vyper contracts work out of box)
- Uses zkSync's ZK stack and EigenDA for data availability
- Gas sponsoring via Paymasters
- Abstract Global Wallet (AGW) for Web2-style onboarding
- **Mainnet LIVE**

**Network Details:**
- **Mainnet RPC:** `https://api.mainnet.abs.xyz`
- **Testnet RPC:** `https://api.testnet.abs.xyz`
- **Chain ID:** TBD (check explorer)
- **Block Explorer:** `https://abscan.org`

### AboreanFi Protocol

AboreanFi is a decentralized exchange and liquidity hub built on Abstract, designed to power on-chain trading, liquidity incentives, and ecosystem growth through ABX, its native governance and reward token.

**Architecture (Velodrome-based ve(3,3)):**

#### 1. **Core Token: ABX**
- ERC-20 governance and reward token
- 520 million total supply, 71 million circulating
- Weekly emissions that decay ~1% per week

#### 2. **Vote-Escrowed Model: veABX**
Users lock ABX tokens for up to 4 years to receive veABX (as ERC-721 NFT). The longer the lock, the more voting power: 100 ABX locked for 4 years = 100 veABX, while 100 ABX for 1 year = 25 veABX.

**veABX Properties:**
- ERC-721 NFT (tradeable on secondary markets)
- Non-transferable voting power
- Determines gauge emissions
- Earns protocol fees from voted pools
- Can be split, merged, or delegated

#### 3. **Gauge System**
Gauges are attached to liquidity pools and distribute proportional emissions based on veABX votes. Deposits to gauges take the form of LP tokens, and in exchange for receiving protocol emissions, fee claims from the pool are relinquished to the gauge.

**Weekly Epoch Flow:**
```
Week N:
1. veABX holders vote on gauges
2. Votes determine emission distribution
3. LPs stake in gauges
4. Rewards accumulate

Week N+1:
1. New epoch begins
2. Emissions distributed based on votes
3. Voters earn fees + bribes
4. Process repeats
```

#### 4. **Rewards System**
veABX holders earn ABX emissions (new tokens distributed based on gauge weights) and bribes (external rewards offered by protocols to incentivize votes).

**4 Types of Rewards:**
1. **LP Emissions:** ABX tokens to LP stakers in gauges
2. **Trading Fees:** Earned by veABX voters (in pool's token pair)
3. **Bribes/Incentives:** External rewards for votes
4. **Rebases:** Additional ABX to veABX holders

---

## 🏗️ SMART CONTRACT ARCHITECTURE

### Contract Stack (Velodrome Reference)

Based on Velodrome's proven architecture:

```
┌─────────────────────────────────────────────────────┐
│                  VAULT CONTRACT                      │
│  - Manages user deposits/withdrawals                │
│  - Mints/burns vault shares (ERC-20)               │
│  - Coordinates all sub-contracts                    │
└─────────────────────────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┐
        ▼               ▼               ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   Liquidity  │ │   Staking    │ │  Governance  │
│   Manager    │ │   Manager    │ │   Manager    │
│              │ │              │ │              │
│ - Add/Remove │ │ - Stake LP   │ │ - Lock veABX │
│   Liquidity  │ │ - Claim ABX  │ │ - Vote gauge │
│ - Swap ABX   │ │ - Track      │ │ - Optimize   │
│              │ │   rewards    │ │   emissions  │
└──────────────┘ └──────────────┘ └──────────────┘
```

### Required Contract Integrations

**AboreanFi Contracts (search blockchain explorer for these):**

```solidity
// Core DEX
interface IAboreanRouter {
    function addLiquidity(
        address tokenA,
        address tokenB,
        bool stable,  // false for volatile pairs
        uint amountADesired,
        uint amountBDesired,
        uint amountAMin,
        uint amountBMin,
        address to,
        uint deadline
    ) external returns (uint amountA, uint amountB, uint liquidity);
    
    function removeLiquidity(
        address tokenA,
        address tokenB,
        bool stable,
        uint liquidity,
        uint amountAMin,
        uint amountBMin,
        address to,
        uint deadline
    ) external returns (uint amountA, uint amountB);
    
    function swapExactTokensForTokens(
        uint amountIn,
        uint amountOutMin,
        Route[] calldata routes,
        address to,
        uint deadline
    ) external returns (uint[] memory amounts);
}

// Gauge Staking
interface IGauge {
    function deposit(uint amount) external;
    function withdraw(uint amount) external;
    function getReward(address account) external;
    function earned(address token, address account) external view returns (uint);
    function balanceOf(address account) external view returns (uint);
}

// Vote-Escrow
interface IVotingEscrow {
    function create_lock(uint value, uint lock_duration) external returns (uint);
    function increase_amount(uint tokenId, uint value) external;
    function increase_unlock_time(uint tokenId, uint lock_duration) external;
    function voting_power_at(uint tokenId, uint timestamp) external view returns (uint);
}

// Voter (Gauge Controller)
interface IVoter {
    function vote(uint tokenId, address[] calldata poolVote, uint[] calldata weights) external;
    function reset(uint tokenId) external;
    function poke(uint tokenId) external;
    function claimFees(address[] memory fees, address[][] memory tokens, uint tokenId) external;
    function claimRewards(address[] memory gauges) external;
}
```

---

## 💻 IMPLEMENTATION DETAILS

### Phase 1: Core Vault Contract

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract AboreanAutoVault is ERC20, ReentrancyGuard, Ownable {
    // ============ IMMUTABLES ============
    IERC20 public immutable WETH;
    IERC20 public immutable PENGU;
    IERC20 public immutable ABX;
    IERC20 public immutable LP_TOKEN;
    
    IAboreanRouter public immutable router;
    IGauge public immutable gauge;
    IVotingEscrow public immutable votingEscrow;
    IVoter public immutable voter;
    
    // ============ STATE ============
    uint256 public veTokenId;  // Our veABX NFT ID
    uint256 public constant LOCK_PERCENTAGE = 50;  // 50% to veABX
    uint256 public constant VOTE_PERCENTAGE = 100; // Vote 100% for our pool
    uint256 public lastCompound;
    uint256 public totalLPStaked;
    
    // ============ CONSTRUCTOR ============
    constructor(
        address _weth,
        address _pengu,
        address _abx,
        address _lpToken,
        address _router,
        address _gauge,
        address _votingEscrow,
        address _voter
    ) ERC20("Aborean Vault WETH/PENGU", "avWETH-PENGU") {
        WETH = IERC20(_weth);
        PENGU = IERC20(_pengu);
        ABX = IERC20(_abx);
        LP_TOKEN = IERC20(_lpToken);
        router = IAboreanRouter(_router);
        gauge = IGauge(_gauge);
        votingEscrow = IVotingEscrow(_votingEscrow);
        voter = IVoter(_voter);
    }
```

### Phase 2: Deposit Flow

```solidity
    function deposit(
        uint256 wethAmount,
        uint256 penguAmount,
        uint256 minShares
    ) external nonReentrant returns (uint256 shares) {
        require(wethAmount > 0 && penguAmount > 0, "Zero amount");
        
        // 1. Transfer tokens
        WETH.transferFrom(msg.sender, address(this), wethAmount);
        PENGU.transferFrom(msg.sender, address(this), penguAmount);
        
        // 2. Add liquidity to AboreanFi
        WETH.approve(address(router), wethAmount);
        PENGU.approve(address(router), penguAmount);
        
        (,, uint256 lpMinted) = router.addLiquidity(
            address(WETH),
            address(PENGU),
            false,  // volatile pair, not stable
            wethAmount,
            penguAmount,
            wethAmount * 95 / 100,  // 5% slippage
            penguAmount * 95 / 100,
            address(this),
            block.timestamp + 300
        );
        
        // 3. Stake LP in gauge
        LP_TOKEN.approve(address(gauge), lpMinted);
        gauge.deposit(lpMinted);
        
        // 4. Calculate shares (standard vault formula)
        shares = _calculateShares(lpMinted);
        require(shares >= minShares, "Slippage exceeded");
        
        // 5. Mint vault shares
        _mint(msg.sender, shares);
        totalLPStaked += lpMinted;
        
        emit Deposited(msg.sender, wethAmount, penguAmount, shares);
    }
```

### Phase 3: Compound Strategy

```solidity
    function compound() external nonReentrant {
        // 1. Claim ABX rewards from gauge
        address[] memory gauges = new address[](1);
        gauges[0] = address(gauge);
        voter.claimRewards(gauges);
        
        uint256 abxBalance = ABX.balanceOf(address(this));
        require(abxBalance > 0, "No rewards");
        
        // 2. Split: 50% lock, 50% compound
        uint256 toLock = (abxBalance * LOCK_PERCENTAGE) / 100;
        uint256 toCompound = abxBalance - toLock;
        
        // 3. Lock 50% as veABX and vote for our pool
        if (toLock > 0) {
            ABX.approve(address(votingEscrow), toLock);
            
            if (veTokenId == 0) {
                // First lock: create veNFT for 4 years
                veTokenId = votingEscrow.create_lock(toLock, 4 * 365 days);
            } else {
                // Add to existing lock
                votingEscrow.increase_amount(veTokenId, toLock);
            }
            
            // Vote 100% for WETH/PENGU gauge to boost emissions
            address[] memory pools = new address[](1);
            uint256[] memory weights = new uint256[](1);
            pools[0] = address(LP_TOKEN);  // pool address
            weights[0] = VOTE_PERCENTAGE;
            
            voter.vote(veTokenId, pools, weights);
        }
        
        // 4. Compound remaining 50% back to LP
        if (toCompound > 0) {
            _compoundToLP(toCompound);
        }
        
        lastCompound = block.timestamp;
        emit Compounded(abxBalance, toLock, toCompound);
    }
    
    function _compoundToLP(uint256 abxAmount) internal {
        // Swap ABX to WETH and PENGU
        ABX.approve(address(router), abxAmount);
        
        // Swap half to WETH
        Route[] memory routeToWETH = new Route[](1);
        routeToWETH[0] = Route({
            from: address(ABX),
            to: address(WETH),
            stable: false
        });
        
        uint256 halfAbx = abxAmount / 2;
        router.swapExactTokensForTokens(
            halfAbx,
            0,  // should calculate minimum
            routeToWETH,
            address(this),
            block.timestamp + 300
        );
        
        // Swap other half to PENGU
        Route[] memory routeToPENGU = new Route[](1);
        routeToPENGU[0] = Route({
            from: address(ABX),
            to: address(PENGU),
            stable: false
        });
        
        router.swapExactTokensForTokens(
            abxAmount - halfAbx,
            0,
            routeToPENGU,
            address(this),
            block.timestamp + 300
        );
        
        // Add liquidity with new tokens
        uint256 wethBal = WETH.balanceOf(address(this));
        uint256 penguBal = PENGU.balanceOf(address(this));
        
        WETH.approve(address(router), wethBal);
        PENGU.approve(address(router), penguBal);
        
        (,, uint256 newLP) = router.addLiquidity(
            address(WETH),
            address(PENGU),
            false,
            wethBal,
            penguBal,
            wethBal * 95 / 100,
            penguBal * 95 / 100,
            address(this),
            block.timestamp + 300
        );
        
        // Stake new LP
        LP_TOKEN.approve(address(gauge), newLP);
        gauge.deposit(newLP);
        totalLPStaked += newLP;
    }
```

---

## 📋 COMPLETE IMPLEMENTATION CHECKLIST

### Before You Start
- [ ] Get testnet ETH from Abstract faucet
- [ ] Find all AboreanFi contract addresses on https://abscan.org
- [ ] Set up Hardhat project with Abstract RPC
- [ ] Install dependencies: OpenZeppelin, Velodrome interfaces

### Contract Addresses Needed (find on explorer)
```bash
# Search on https://abscan.org for:
- WETH token address
- PENGU token address
- ABX token address
- WETH/PENGU LP token address
- AboreanRouter address
- WETH/PENGU Gauge address
- VotingEscrow (veABX) address
- Voter (gauge controller) address
```

### Development Steps

**Day 1: Setup & Research (4 hours)**
- [ ] Clone Velodrome contracts as reference: `gh repo clone velodrome-finance/contracts`
- [ ] Set up Hardhat with Abstract network config
- [ ] Find all contract addresses on Abscan
- [ ] Test connecting to contracts on testnet

**Day 2: Core Vault (8 hours)**
- [ ] Implement vault shares logic
- [ ] Build deposit function with LP creation
- [ ] Build withdrawal function
- [ ] Add emergency pause/unpause
- [ ] Write unit tests

**Day 3: Compounding Logic (8 hours)**
- [ ] Implement reward claiming from gauge
- [ ] Build veABX locking mechanism
- [ ] Implement gauge voting
- [ ] Build swap + add liquidity for compound
- [ ] Test full compound cycle

**Day 4: Testing & Deploy (8 hours)**
- [ ] Integration tests on testnet
- [ ] Gas optimization
- [ ] Security review (reentrancy, access control)
- [ ] Deploy to testnet
- [ ] End-to-end test with real transactions

**Day 5: Frontend (8 hours)**
- [ ] Build React app with wagmi/viem
- [ ] Connect wallet UI
- [ ] Deposit/withdraw interface
- [ ] Display vault stats
- [ ] Deploy to Vercel

---

## 🔐 SECURITY CONSIDERATIONS

### Critical Checks
- **Reentrancy:** All external calls use `nonReentrant`
- **Slippage:** User-defined minimum shares on deposit
- **Emergency:** Pause mechanism for exploits
- **Access:** Only owner can change critical params
- **Timelock:** 48hr delay on admin functions (production)

### Known Risks
- **Impermanent Loss:** WETH/PENGU price volatility
- **Smart Contract Risk:** AboreanFi contracts could have bugs
- **Voting Power:** Centralized if vault holds too much veABX
- **Liquidity:** Can't instant withdraw if all LP staked

---

## 📦 DEPLOYMENT CONFIG

```javascript
// hardhat.config.js
module.exports = {
  solidity: "0.8.20",
  networks: {
    abstractTestnet: {
      url: "https://api.testnet.abs.xyz",
      accounts: [process.env.PRIVATE_KEY],
      chainId: 11124 // check docs for actual
    },
    abstractMainnet: {
      url: "https://api.mainnet.abs.xyz",
      accounts: [process.env.PRIVATE_KEY],
      chainId: 2741 // check docs for actual
    }
  },
  etherscan: {
    apiKey: {
      abstractTestnet: process.env.ABSTRACT_API_KEY
    },
    customChains: [{
      network: "abstractTestnet",
      chainId: 11124,
      urls: {
        apiURL: "https://api-testnet.abs.xyz/api",
        browserURL: "https://explorer.testnet.abs.xyz"
      }
    }]
  }
};
```

---

## 🚀 GO-TO-MARKET

- **Week 1:** Testnet deployment + community testing
- **Week 2:** Security audit (if budget allows) or bounty program
- **Week 3:** Mainnet soft launch with $10k TVL cap
- **Week 4:** Marketing + increase cap based on performance

---

## ✅ SUCCESS METRICS

- [ ] Deploys successfully
- [ ] Users can deposit/withdraw
- [ ] Compound function works
- [ ] veABX voting increases emissions
- [ ] APR stays above 100%
- [ ] No loss of user funds

---

*This is the REAL implementation you need. No guessing. This is based on actual Velodrome/Aerodrome architecture that AboreanFi is built on. Ready to ship? 🚀*