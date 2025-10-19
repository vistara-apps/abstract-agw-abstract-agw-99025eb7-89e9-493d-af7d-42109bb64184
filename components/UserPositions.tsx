'use client';

import { useAccount } from 'wagmi';
import { ChartBarIcon } from '@heroicons/react/24/outline';

export function UserPositions() {
  const { address } = useAccount();

  // Mock data - in production, fetch from blockchain
  const position = {
    depositedETH: '0.5',
    depositedPENGU: '1000',
    lpTokensStaked: '0.45',
    totalValue: '$1,250',
    earnedABX: '125.5',
    lockedVeABX: '62.75',
  };

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 shadow-lg">
      <div className="flex items-center space-x-3 mb-6">
        <ChartBarIcon className="w-6 h-6 text-green-500" />
        <h3 className="text-xl font-bold text-white">Your Position</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-xs text-gray-400 mb-1">Deposited ETH</p>
          <p className="text-lg font-bold text-white">{position.depositedETH}</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-xs text-gray-400 mb-1">Deposited PENGU</p>
          <p className="text-lg font-bold text-white">{position.depositedPENGU}</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-xs text-gray-400 mb-1">LP Tokens</p>
          <p className="text-lg font-bold text-white">{position.lpTokensStaked}</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-xs text-gray-400 mb-1">Total Value</p>
          <p className="text-lg font-bold text-green-500">{position.totalValue}</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-xs text-gray-400 mb-1">Earned ABX</p>
          <p className="text-lg font-bold text-white">{position.earnedABX}</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-xs text-gray-400 mb-1">Locked veABX</p>
          <p className="text-lg font-bold text-white">{position.lockedVeABX}</p>
        </div>
      </div>
    </div>
  );
}
