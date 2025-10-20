import { createConfig, http } from 'wagmi'
import { abstractTestnet } from 'wagmi/chains'

// Abstract Chain Configuration
export const abstractMainnet = {
  id: 2741,
  name: 'Abstract',
  network: 'abstract',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    public: { http: ['https://api.mainnet.abs.xyz'] },
    default: { http: ['https://api.mainnet.abs.xyz'] },
  },
  blockExplorers: {
    default: { name: 'Abscan', url: 'https://abscan.org' },
  },
  testnet: false,
} as const

export const abstractTestnetChain = {
  id: 11124,
  name: 'Abstract Testnet',
  network: 'abstract-testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    public: { http: ['https://api.testnet.abs.xyz'] },
    default: { http: ['https://api.testnet.abs.xyz'] },
  },
  blockExplorers: {
    default: { name: 'Abstract Testnet Explorer', url: 'https://explorer.testnet.abs.xyz' },
  },
  testnet: true,
} as const

// Wagmi Configuration
export const config = createConfig({
  chains: [abstractMainnet, abstractTestnetChain],
  transports: {
    [abstractMainnet.id]: http(),
    [abstractTestnetChain.id]: http(),
  },
})

// Contract addresses - these need to be updated with real addresses
export const CONTRACT_ADDRESSES = {
  [abstractMainnet.id]: {
    vault: '0x0000000000000000000000000000000000000000', // Deploy address here
    weth: '0x0000000000000000000000000000000000000000',
    pengu: '0x0000000000000000000000000000000000000000',
    abx: '0x0000000000000000000000000000000000000000',
  },
  [abstractTestnetChain.id]: {
    vault: '0x0000000000000000000000000000000000000000', // Deploy address here
    weth: '0x0000000000000000000000000000000000000000',
    pengu: '0x0000000000000000000000000000000000000000',
    abx: '0x0000000000000000000000000000000000000000',
  },
} as const

// Vault ABI - simplified for UI interactions
export const VAULT_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function getVaultInfo() view returns (uint256 totalValueLocked, uint256 totalShares, uint256 sharePrice, uint256 lastCompoundTime, uint256 veNFTId, uint256 pendingRewards)',
  'function previewDeposit(uint256 wethAmount, uint256 penguAmount) view returns (uint256 shares, uint256 lpAmount)',
  'function previewWithdraw(uint256 shares) view returns (uint256 wethAmount, uint256 penguAmount)',
  'function deposit(uint256 wethAmount, uint256 penguAmount, uint256 minShares) returns (uint256 shares)',
  'function depositWETH(uint256 wethAmount, uint256 minShares) returns (uint256 shares)',
  'function withdraw(uint256 shares, uint256 minWeth, uint256 minPengu) returns (uint256 wethAmount, uint256 penguAmount)',
  'function compound()',
  'function performanceFee() view returns (uint256)',
  'function maxSlippage() view returns (uint256)',
  'function lastCompound() view returns (uint256)',
  'function totalLPStaked() view returns (uint256)',
  'function veTokenId() view returns (uint256)',
  'event Deposited(address indexed user, uint256 wethAmount, uint256 penguAmount, uint256 shares)',
  'event Withdrawn(address indexed user, uint256 shares, uint256 wethAmount, uint256 penguAmount)',
  'event Compounded(uint256 abxAmount, uint256 toLock, uint256 toCompound)',
] as const

// ERC20 ABI for token interactions
export const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function transferFrom(address from, address to, uint256 amount) returns (bool)',
] as const

// App configuration
export const APP_CONFIG = {
  name: 'AboreanFi Auto-Vault',
  description: 'Automated yield optimization for WETH/PENGU on AboreanFi',
  url: 'https://vault.aboreanfi.com',
  defaultSlippage: 3, // 3%
  maxSlippage: 10, // 10%
  compoundCooldown: 3600, // 1 hour in seconds
} as const