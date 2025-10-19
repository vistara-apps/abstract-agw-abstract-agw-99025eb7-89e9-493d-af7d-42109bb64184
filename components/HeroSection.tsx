'use client';

import { useConnect } from 'wagmi';
import { 
  CurrencyDollarIcon, 
  RocketLaunchIcon, 
  ShieldCheckIcon,
  BoltIcon 
} from '@heroicons/react/24/outline';

export function HeroSection() {
  const { connect, connectors } = useConnect();

  const handleConnect = () => {
    if (connectors.length > 0) {
      connect({ connector: connectors[0] });
    }
  };

  const features = [
    {
      icon: CurrencyDollarIcon,
      title: 'One-Click Deposits',
      description: 'Deposit ETH and PENGU into self-compounding vaults with a single transaction',
    },
    {
      icon: RocketLaunchIcon,
      title: 'Boosted Emissions',
      description: 'Automatically lock 50% of ABX as veABX for boosted yield farming rewards',
    },
    {
      icon: ShieldCheckIcon,
      title: 'Passive Governance',
      description: 'Gain voting power in AboreanFi through aggregated veABX holdings',
    },
    {
      icon: BoltIcon,
      title: 'Gasless Transactions',
      description: 'All interactions powered by Abstract Global Wallet with zero gas fees',
    },
  ];

  return (
    <div className="py-12">
      <div className="text-center mb-16">
        <h1 className="text-5xl font-bold text-white mb-6">
          Maximize Your DeFi Yields
        </h1>
        <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
          Set-and-forget self-compounding liquidity vaults on AboreanFi. Automated ABX farming, 
          veABX boosting, and LP re-investing - all in one transaction.
        </p>
        <button
          onClick={handleConnect}
          className="bg-green-500 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-green-600 transition-colors shadow-xl"
        >
          Get Started Now
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
        {features.map((feature, index) => (
          <div
            key={index}
            className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:border-green-500 transition-colors"
          >
            <feature.icon className="w-12 h-12 text-green-500 mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
            <p className="text-gray-400 text-sm">{feature.description}</p>
          </div>
        ))}
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-lg p-8">
        <h2 className="text-2xl font-bold text-white mb-6">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">1</span>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Deposit Assets</h3>
            <p className="text-gray-400 text-sm">
              Connect your wallet and deposit ETH and PENGU into the vault
            </p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">2</span>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Auto-Compound</h3>
            <p className="text-gray-400 text-sm">
              Vault automatically farms ABX, locks for veABX, and reinvests
            </p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">3</span>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Earn Yields</h3>
            <p className="text-gray-400 text-sm">
              Watch your position grow with boosted emissions and compounding
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
