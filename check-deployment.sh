#!/bin/bash

# Check deployment readiness

echo "🔍 Checking deployment setup..."
echo ""

# Load .env
if [ ! -f .env ]; then
    echo "❌ .env file not found"
    exit 1
fi

export $(cat .env | grep -v '^#' | xargs)

# Check private key
if [ -z "$PRIVATE_KEY" ]; then
    echo "❌ PRIVATE_KEY not set"
else
    echo "✅ PRIVATE_KEY is set"
fi

# Check addresses
addresses=(
    "WETH_ADDRESS"
    "PENGU_ADDRESS"
    "ABX_ADDRESS"
    "WETH_PENGU_LP_ADDRESS"
    "ABOREAN_ROUTER_ADDRESS"
    "WETH_PENGU_GAUGE_ADDRESS"
    "VOTING_ESCROW_ADDRESS"
    "VOTER_ADDRESS"
)

missing=0
for addr in "${addresses[@]}"; do
    val="${!addr}"
    if [ -z "$val" ]; then
        echo "❌ $addr not set"
        missing=$((missing + 1))
    else
        echo "✅ $addr set"
    fi
done

if [ $missing -gt 0 ]; then
    echo ""
    echo "⚠️  $missing address(es) missing in .env"
    echo "Please fill in all addresses from https://abscan.org"
    exit 1
fi

# Check balance if private key is set
if [ -n "$PRIVATE_KEY" ]; then
    echo ""
    echo "Checking wallet balance..."
    DEPLOYER=$(cast wallet address --private-key $PRIVATE_KEY 2>/dev/null)
    if [ $? -eq 0 ]; then
        echo "Deployer: $DEPLOYER"
        BALANCE=$(cast balance $DEPLOYER --rpc-url https://api.mainnet.abs.xyz 2>/dev/null)
        if [ $? -eq 0 ]; then
            BALANCE_ETH=$(cast --to-unit $BALANCE ether)
            echo "Balance: $BALANCE_ETH ETH"
            
            if [ "$(echo "$BALANCE_ETH < 0.1" | bc 2>/dev/null || echo "0")" -eq 1 ]; then
                echo "⚠️  Warning: Low balance (need ~0.2 ETH)"
            fi
        fi
    fi
fi

echo ""
echo "✅ Setup check complete!"
echo ""
echo "To deploy:"
echo "  Testnet: ./deploy-abstract.sh testnet"
echo "  Mainnet: ./deploy-abstract.sh mainnet"

