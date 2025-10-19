'use client';

import { ArrowTrendingUpIcon, CurrencyDollarIcon } from '@heroicons/react/24/outline';

interface VaultCardProps {
  name: string;
  apy: string;
  tvl: string;
  onDeposit: () => void;
  onWithdraw: () => void;
}

export function VaultCard({ name, apy, tvl, onDeposit, onWithdraw }: VaultCardProps) {
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:border-green-500 transition-colors shadow-lg">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
            <CurrencyDollarIcon className="w-7 h-7 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">{name}</h3>
            <p className="text-sm text-gray-400">Auto-compounding vault</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-900 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <ArrowTrendingUpIcon className="w-5 h-5 text-green-500" />
            <p className="text-sm text-gray-400">APY</p>
          </div>
          <p className="text-2xl font-bold text-green-500">{apy}%</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-sm text-gray-400 mb-2">Total Value Locked</p>
          <p className="text-2xl font-bold text-white">{tvl}</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="bg-gray-900 rounded-lg p-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm text-gray-400">LP Fees</span>
            <span className="text-sm text-white font-semibold">12.3%</span>
          </div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm text-gray-400">ABX Emissions</span>
            <span className="text-sm text-white font-semibold">85.2%</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-400">veABX Boost</span>
            <span className="text-sm text-green-500 font-semibold">+45.0%</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onDeposit}
            className="bg-green-500 text-white px-4 py-3 rounded-lg font-semibold hover:bg-green-600 transition-colors"
          >
            Deposit
          </button>
          <button
            onClick={onWithdraw}
            className="bg-gray-700 text-white px-4 py-3 rounded-lg font-semibold hover:bg-gray-600 transition-colors"
          >
            Withdraw
          </button>
        </div>
      </div>
    </div>
  );
}
