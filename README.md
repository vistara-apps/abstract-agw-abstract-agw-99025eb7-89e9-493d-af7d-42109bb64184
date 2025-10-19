# AboreanFi Yield Vaults

Automated Yield Optimization for ETH and PENGU on AboreanFi.

## Features

- **One-Click Self-Compounding Vault Deposit**: Users deposit ETH and PENGU into a vault that automatically handles liquidity provision, LP staking, ABX farming, veABX locking for boosted emissions, and re-investing.

- **Automated Boosted Emission Farming**: The vault automatically locks 50% of earned ABX as veABX to boost future ABX emissions, creating a continuous feedback loop for higher yields.

- **Passive Governance Influence**: Users indirectly participate in AboreanFi governance through aggregated veABX holdings.

- **Gasless Transactions via AGW**: All vault interactions are facilitated via Abstract Global Wallet's native account abstraction.

## Tech Stack

- Next.js 15 with App Router
- React 19
- Abstract Global Wallet (AGW)
- Wagmi v2 & Viem v2
- Tailwind CSS
- TypeScript

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Abstract Testnet

- Chain ID: 11124
- RPC: https://api.testnet.abs.xyz
- Explorer: https://explorer.testnet.abs.xyz

## Smart Contract Integration

This dApp is designed to integrate with AboreanFi protocol smart contracts. You'll need to:

1. Deploy or connect to existing AboreanFi contracts (Router, Factory, LP tokens, ABX token, veABX token)
2. Update contract addresses in the components
3. Add contract ABIs to the project
4. Implement the vault smart contract logic

## License

MIT
