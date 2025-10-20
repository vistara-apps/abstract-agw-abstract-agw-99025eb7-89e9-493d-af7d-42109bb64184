# 🎯 AboreanFi Auto-Compounding Vault

An automated yield optimization vault for WETH/PENGU LP on AboreanFi (Abstract Network). Built on the proven ve(3,3) model with 50% reward locking for governance power and emissions boosting.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- MetaMask or compatible wallet
- Abstract Network testnet ETH

### Installation

```bash
# Clone and install
git clone <your-repo>
cd aborean-vaults
npm install

# Set up environment
cp .env.example .env
# Add your private key and contract addresses
```

### Smart Contract Deployment

```bash
# Compile contracts
npm run compile

# Deploy to Abstract testnet
npm run deploy:testnet

# Deploy to Abstract mainnet
npm run deploy:mainnet

# Interact with deployed vault
npm run interact:testnet
```

### Frontend Development

```bash
# Start development server
npm run dev

# Build for production
npm run build
npm start
```

## 🏗️ Architecture

### Smart Contract Stack

```
AboreanAutoVault (Main Contract)
├── Deposit: WETH + PENGU → LP → Gauge
├── Compound: ABX → 50% veABX + 50% LP
├── Governance: veABX votes for WETH/PENGU gauge
└── Withdraw: Shares → LP → WETH + PENGU
```

### Strategy Flow

1. **Deposit**: Users provide WETH + PENGU, get vault shares
2. **LP Creation**: Tokens → AboreanFi WETH/PENGU LP 
3. **Gauge Staking**: LP → Gauge for ABX emissions
4. **Auto-Compound**: 
   - 50% ABX → veABX (4-year lock for governance)
   - 50% ABX → swap to WETH/PENGU → add liquidity
5. **Governance**: veABX votes 100% for WETH/PENGU gauge
6. **Boosted Emissions**: Voting power increases gauge rewards

## 🔧 Configuration

### Contract Addresses

Update `.env` with real contract addresses from [abscan.org](https://abscan.org):

```env
# Abstract Network
ABSTRACT_TESTNET_RPC=https://api.testnet.abs.xyz
ABSTRACT_MAINNET_RPC=https://api.mainnet.abs.xyz

# AboreanFi Contracts (find on abscan.org)
WETH_ADDRESS=0x...
PENGU_ADDRESS=0x...
ABX_ADDRESS=0x...
WETH_PENGU_LP_ADDRESS=0x...
ABOREAN_ROUTER_ADDRESS=0x...
WETH_PENGU_GAUGE_ADDRESS=0x...
VOTING_ESCROW_ADDRESS=0x...
VOTER_ADDRESS=0x...
```

### Network Configuration

```javascript
// hardhat.config.js
networks: {
  abstractTestnet: {
    url: "https://api.testnet.abs.xyz",
    chainId: 11124,
  },
  abstractMainnet: {
    url: "https://api.mainnet.abs.xyz", 
    chainId: 2741,
  }
}
```

## 📝 Smart Contract Interface

### Core Functions

```solidity
// Deposit WETH + PENGU
function deposit(uint256 wethAmount, uint256 penguAmount, uint256 minShares) 
    external returns (uint256 shares)

// Deposit WETH only (auto-swap to PENGU)
function depositWETH(uint256 wethAmount, uint256 minShares) 
    external returns (uint256 shares)

// Withdraw to WETH + PENGU
function withdraw(uint256 shares, uint256 minWeth, uint256 minPengu) 
    external returns (uint256 wethAmount, uint256 penguAmount)

// Compound ABX rewards
function compound() external

// Get vault statistics
function getVaultInfo() external view returns (
    uint256 totalValueLocked,
    uint256 totalShares, 
    uint256 sharePrice,
    uint256 lastCompoundTime,
    uint256 veNFTId,
    uint256 pendingRewards
)
```

### Events

```solidity
event Deposited(address indexed user, uint256 wethAmount, uint256 penguAmount, uint256 shares)
event Withdrawn(address indexed user, uint256 shares, uint256 wethAmount, uint256 penguAmount)
event Compounded(uint256 abxAmount, uint256 toLock, uint256 toCompound)
event VeTokenCreated(uint256 tokenId)
event VeTokenVoted(uint256 tokenId, uint256 weight)
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with gas reporting
REPORT_GAS=true npm test

# Run specific test file
npx hardhat test test/AboreanAutoVault.test.js
```

### Test Coverage

- ✅ Deposit (WETH+PENGU, WETH-only)
- ✅ Withdrawal (partial, full, emergency)
- ✅ Compounding (rewards, veABX locking, voting)
- ✅ Admin functions (fees, emergency mode)
- ✅ Edge cases (first deposit, empty vault)

## 🎛️ Frontend Features

### Components

- **VaultInterface**: Main deposit/withdraw UI
- **WalletConnector**: Abstract Global Wallet integration
- **Stats Dashboard**: TVL, APR, pending rewards
- **Transaction Status**: Real-time tx monitoring

### Tech Stack

- **Framework**: Next.js 14 + TypeScript
- **Wallet**: Wagmi + viem + Abstract Global Wallet
- **Styling**: Tailwind CSS
- **State**: TanStack Query

## 🛡️ Security

### Built-in Protections

- **Reentrancy Guard**: All external calls protected
- **Slippage Protection**: User-defined minimums
- **Emergency Pause**: Owner can halt operations
- **Performance Fee Cap**: Maximum 10% fee
- **Access Control**: Admin functions restricted

### Audit Checklist

- [ ] External security audit
- [ ] Testnet stress testing
- [ ] Slippage attack vectors
- [ ] Flash loan resistance
- [ ] Admin key security

## 📊 Performance

### Expected Returns

- **Base APR**: 80-120% (gauge emissions)
- **Boosted APR**: 150-200% (with veABX voting)
- **Compound Frequency**: Daily (gas permitting)
- **Performance Fee**: 2% of rewards

### Gas Optimization

- Batch operations in compound function
- Efficient storage patterns
- Minimal external calls
- Revert early on invalid inputs

## 🚀 Deployment Guide

### Testnet Deployment

1. **Get testnet ETH** from Abstract faucet
2. **Find contract addresses** on Abstract explorer
3. **Update .env** with real addresses
4. **Deploy vault**: `npm run deploy:testnet`
5. **Test functions**: `npm run interact:testnet`

### Mainnet Deployment

1. **Security audit** (recommended)
2. **Update contract addresses** for mainnet
3. **Set production treasury** address
4. **Deploy with timelock** (production)
5. **Verify contracts** on explorer

### Frontend Deployment

```bash
# Build optimized frontend
npm run build

# Deploy to Vercel
vercel deploy

# Update contract addresses in production
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Create Pull Request

## 📚 Resources

- [AboreanFi Documentation](https://docs.aboreanfi.com)
- [Abstract Network Docs](https://docs.abs.xyz)
- [Velodrome V2 Architecture](https://docs.velodrome.finance)
- [ve(3,3) Model Explained](https://andrecronje.medium.com/ve-3-3-44466eaa088b)

## ⚠️ Disclaimer

This is experimental DeFi software. Use at your own risk. Always:

- Start with small amounts
- Understand impermanent loss
- Check contract addresses
- Never share private keys
- Test on testnet first

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

**Ready to earn optimized yields on Abstract Network? 🚀**

Deploy your vault and start compounding with AboreanFi's proven ve(3,3) architecture!
