#!/bin/bash

# AboreanAutoVaultV2 Forge Deployment Script
# Usage: ./deploy-forge.sh [testnet|mainnet]

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo -e "${RED}Error: .env file not found${NC}"
    exit 1
fi

# Parse network argument
NETWORK=${1:-testnet}

if [ "$NETWORK" = "mainnet" ]; then
    RPC_URL="https://api.mainnet.abs.xyz"
    CHAIN_ID=2741
    EXPLORER="https://abscan.org"
elif [ "$NETWORK" = "testnet" ]; then
    RPC_URL="https://api.testnet.abs.xyz"
    CHAIN_ID=11124
    EXPLORER="https://explorer.testnet.abs.xyz"
else
    echo -e "${RED}Invalid network: $NETWORK${NC}"
    echo "Usage: ./deploy-forge.sh [testnet|mainnet]"
    exit 1
fi

echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  AboreanAutoVaultV2 - Forge Deployment${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════${NC}\n"

echo -e "${GREEN}Network:${NC} $NETWORK"
echo -e "${GREEN}RPC:${NC} $RPC_URL"
echo -e "${GREEN}Chain ID:${NC} $CHAIN_ID"
echo ""

# Validate required environment variables
if [ -z "$PRIVATE_KEY" ]; then
    echo -e "${RED}Error: PRIVATE_KEY not set in .env${NC}"
    exit 1
fi

# Contract addresses
WETH=${WETH_ADDRESS}
PENGU=${PENGU_ADDRESS}
ABX=${ABX_ADDRESS}
LP=${WETH_PENGU_LP_ADDRESS}
ROUTER=${ABOREAN_ROUTER_ADDRESS}
GAUGE=${WETH_PENGU_GAUGE_ADDRESS}
VE=${VOTING_ESCROW_ADDRESS}
VOTER=${VOTER_ADDRESS}
TREASURY=${TREASURY_ADDRESS}

# Display addresses
echo -e "${YELLOW}Contract Addresses:${NC}"
echo "WETH:          $WETH"
echo "PENGU:         $PENGU"
echo "ABX:           $ABX"
echo "LP Token:      $LP"
echo "Router:        $ROUTER"
echo "Gauge:         $GAUGE"
echo "Voting Escrow: $VE"
echo "Voter:         $VOTER"
echo "Treasury:      $TREASURY"
echo ""

# Validate addresses
if [ -z "$WETH" ] || [ -z "$PENGU" ] || [ -z "$ABX" ] || [ -z "$LP" ] || [ -z "$ROUTER" ] || [ -z "$GAUGE" ] || [ -z "$VE" ] || [ -z "$VOTER" ]; then
    echo -e "${RED}Error: Missing required contract addresses in .env${NC}"
    exit 1
fi

# Use deployer address as treasury if not set
if [ -z "$TREASURY" ]; then
    DEPLOYER=$(cast wallet address --private-key $PRIVATE_KEY)
    TREASURY=$DEPLOYER
    echo -e "${YELLOW}Warning: Using deployer address as treasury: $TREASURY${NC}"
fi

# Mainnet confirmation
if [ "$NETWORK" = "mainnet" ]; then
    echo -e "${RED}⚠️  WARNING: Deploying to MAINNET!${NC}"
    echo -e "${YELLOW}This will cost real ETH and is IRREVERSIBLE.${NC}"
    echo ""
    read -p "Are you sure you want to continue? (yes/no): " confirm
    if [ "$confirm" != "yes" ]; then
        echo "Deployment cancelled."
        exit 0
    fi
    echo ""
fi

# Compile contract
echo -e "${BLUE}📦 Compiling contracts...${NC}"
forge build --contracts contracts/AboreanAutoVaultV2.sol

if [ $? -ne 0 ]; then
    echo -e "${RED}Compilation failed!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Compilation successful${NC}\n"

# Deploy contract
echo -e "${BLUE}🚀 Deploying AboreanAutoVaultV2...${NC}"

DEPLOY_OUTPUT=$(forge create \
    --rpc-url $RPC_URL \
    --private-key $PRIVATE_KEY \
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
    contracts/AboreanAutoVaultV2.sol:AboreanAutoVaultV2 \
    2>&1)

if [ $? -ne 0 ]; then
    echo -e "${RED}Deployment failed!${NC}"
    echo "$DEPLOY_OUTPUT"
    exit 1
fi

# Extract contract address
CONTRACT_ADDRESS=$(echo "$DEPLOY_OUTPUT" | grep "Deployed to:" | awk '{print $3}')

if [ -z "$CONTRACT_ADDRESS" ]; then
    echo -e "${RED}Could not extract contract address${NC}"
    echo "$DEPLOY_OUTPUT"
    exit 1
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ DEPLOYMENT SUCCESSFUL!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Contract Address:${NC} $CONTRACT_ADDRESS"
echo -e "${GREEN}Network:${NC} $NETWORK"
echo -e "${GREEN}Explorer:${NC} $EXPLORER/address/$CONTRACT_ADDRESS"
echo ""

# Save deployment info
TIMESTAMP=$(date +%s)
DEPLOYMENT_FILE="deployments/${NETWORK}-v2-${TIMESTAMP}.json"
mkdir -p deployments

cat > $DEPLOYMENT_FILE <<EOF
{
  "network": "$NETWORK",
  "chainId": $CHAIN_ID,
  "contractAddress": "$CONTRACT_ADDRESS",
  "contractName": "AboreanAutoVaultV2",
  "deployer": "$(cast wallet address --private-key $PRIVATE_KEY)",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "constructorArgs": {
    "WETH": "$WETH",
    "PENGU": "$PENGU",
    "ABX": "$ABX",
    "LP": "$LP",
    "ROUTER": "$ROUTER",
    "GAUGE": "$GAUGE",
    "VOTING_ESCROW": "$VE",
    "VOTER": "$VOTER",
    "treasury": "$TREASURY"
  }
}
EOF

echo -e "${GREEN}💾 Deployment info saved:${NC} $DEPLOYMENT_FILE"
echo ""

# Verification command
echo -e "${YELLOW}🔍 To verify on block explorer:${NC}"
echo "forge verify-contract \\"
echo "  --chain-id $CHAIN_ID \\"
echo "  --rpc-url $RPC_URL \\"
echo "  --constructor-args \$(cast abi-encode \"constructor(address,address,address,address,address,address,address,address,address)\" \"$WETH\" \"$PENGU\" \"$ABX\" \"$LP\" \"$ROUTER\" \"$GAUGE\" \"$VE\" \"$VOTER\" \"$TREASURY\") \\"
echo "  $CONTRACT_ADDRESS \\"
echo "  contracts/AboreanAutoVaultV2.sol:AboreanAutoVaultV2"
echo ""

echo -e "${GREEN}🎉 Deployment complete!${NC}"

