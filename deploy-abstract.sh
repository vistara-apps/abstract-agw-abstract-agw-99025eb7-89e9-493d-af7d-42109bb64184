#!/bin/bash

# AboreanAutoVaultV2 - Abstract Mainnet Deployment
# Following: https://docs.abs.xyz/build-on-abstract/smart-contracts/foundry/deploying-contracts

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Load environment
if [ ! -f .env ]; then
    echo -e "${RED}❌ Error: .env file not found${NC}"
    exit 1
fi

export $(cat .env | grep -v '^#' | xargs)

# Network selection
NETWORK=${1:-testnet}

if [ "$NETWORK" = "mainnet" ]; then
    RPC_URL="https://api.mainnet.abs.xyz"
    CHAIN_ID=2741
    VERIFIER_URL="https://api.mainnet.abs.xyz/api"
    EXPLORER="https://abscan.org"
elif [ "$NETWORK" = "testnet" ]; then
    RPC_URL="https://api.testnet.abs.xyz"
    CHAIN_ID=11124
    VERIFIER_URL="https://api-sepolia.abscan.org/api"
    EXPLORER="https://explorer.testnet.abs.xyz"
else
    echo -e "${RED}Invalid network. Use: ./deploy-abstract.sh [testnet|mainnet]${NC}"
    exit 1
fi

echo -e "${BLUE}════════════════════════════════════════════${NC}"
echo -e "${BLUE}   AboreanAutoVaultV2 - Abstract Deployment${NC}"
echo -e "${BLUE}════════════════════════════════════════════${NC}\n"
echo -e "${GREEN}Network:${NC} $NETWORK"
echo -e "${GREEN}Chain ID:${NC} $CHAIN_ID"
echo -e "${GREEN}RPC:${NC} $RPC_URL\n"

# Check private key
if [ -z "$PRIVATE_KEY" ]; then
    echo -e "${RED}❌ PRIVATE_KEY not set in .env${NC}"
    exit 1
fi

# Get deployer address
DEPLOYER=$(cast wallet address --private-key $PRIVATE_KEY 2>/dev/null)
echo -e "${GREEN}Deployer:${NC} $DEPLOYER"

# Check balance
BALANCE=$(cast balance $DEPLOYER --rpc-url $RPC_URL)
BALANCE_ETH=$(cast --to-unit $BALANCE ether)
echo -e "${GREEN}Balance:${NC} $BALANCE_ETH ETH"

if [ "$(echo "$BALANCE_ETH < 0.1" | bc)" -eq 1 ]; then
    echo -e "${YELLOW}⚠️  Warning: Low balance (< 0.1 ETH)${NC}"
fi

echo ""

# Contract addresses
WETH=${WETH_ADDRESS:-""}
PENGU=${PENGU_ADDRESS:-""}
ABX=${ABX_ADDRESS:-""}
LP=${WETH_PENGU_LP_ADDRESS:-""}
ROUTER=${ABOREAN_ROUTER_ADDRESS:-""}
GAUGE=${WETH_PENGU_GAUGE_ADDRESS:-""}
VE=${VOTING_ESCROW_ADDRESS:-""}
VOTER=${VOTER_ADDRESS:-""}
TREASURY=${TREASURY_ADDRESS:-$DEPLOYER}

echo -e "${YELLOW}Contract Addresses:${NC}"
echo "WETH:          ${WETH:-'❌ NOT SET'}"
echo "PENGU:         ${PENGU:-'❌ NOT SET'}"
echo "ABX:           ${ABX:-'❌ NOT SET'}"
echo "LP:            ${LP:-'❌ NOT SET'}"
echo "Router:        ${ROUTER:-'❌ NOT SET'}"
echo "Gauge:         ${GAUGE:-'❌ NOT SET'}"
echo "Voting Escrow: ${VE:-'❌ NOT SET'}"
echo "Voter:         ${VOTER:-'❌ NOT SET'}"
echo "Treasury:      $TREASURY"
echo ""

# Validate addresses
if [ -z "$WETH" ] || [ -z "$PENGU" ] || [ -z "$ABX" ] || [ -z "$LP" ] || [ -z "$ROUTER" ] || [ -z "$GAUGE" ] || [ -z "$VE" ] || [ -z "$VOTER" ]; then
    echo -e "${RED}❌ Error: Missing contract addresses in .env${NC}"
    echo -e "${YELLOW}Add these to your .env file:${NC}"
    echo "WETH_ADDRESS=0x..."
    echo "PENGU_ADDRESS=0x..."
    echo "ABX_ADDRESS=0x..."
    echo "WETH_PENGU_LP_ADDRESS=0x..."
    echo "ABOREAN_ROUTER_ADDRESS=0x..."
    echo "WETH_PENGU_GAUGE_ADDRESS=0x..."
    echo "VOTING_ESCROW_ADDRESS=0x..."
    echo "VOTER_ADDRESS=0x..."
    exit 1
fi

# Mainnet confirmation
if [ "$NETWORK" = "mainnet" ]; then
    echo -e "${RED}⚠️  WARNING: Deploying to MAINNET${NC}"
    echo -e "${YELLOW}This is IRREVERSIBLE and will cost real ETH!${NC}"
    echo ""
    read -p "Type 'yes' to continue: " confirm
    if [ "$confirm" != "yes" ]; then
        echo "Deployment cancelled."
        exit 0
    fi
    echo ""
fi

# Deploy
echo -e "${BLUE}🚀 Deploying contract...${NC}\n"

forge create contracts/AboreanAutoVaultV2.sol:AboreanAutoVaultV2 \
    --rpc-url $RPC_URL \
    --private-key $PRIVATE_KEY \
    --chain $CHAIN_ID \
    --zksync \
    --constructor-args \
        "$WETH" \
        "$PENGU" \
        "$ABX" \
        "$LP" \
        "$ROUTER" \
        "$GAUGE" \
        "$VE" \
        "$VOTER" \
        "$TREASURY" \
    --verify \
    --verifier blockscout \
    --verifier-url $VERIFIER_URL

echo ""
echo -e "${GREEN}✅ Deployment complete!${NC}"
echo -e "${BLUE}Explorer:${NC} $EXPLORER"

