'use client';

import { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';

interface WithdrawModalProps {
  onClose: () => void;
}

export function WithdrawModal({ onClose }: WithdrawModalProps) {
  const [withdrawPercentage, setWithdrawPercentage] = useState('100');
  const { address } = useAccount();
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const handleWithdraw = async () => {
    if (!withdrawPercentage || parseFloat(withdrawPercentage) <= 0) {
      alert('Please enter a valid withdrawal percentage');
      return;
    }

    try {
      // Mock vault contract address - replace with actual deployed contract
      const vaultAddress = '0x0000000000000000000000000000000000000000';
      
      // In production, this would call the actual vault contract
      alert(`Withdrawing ${withdrawPercentage}% from vault`);
      
      // Example of how to call the contract (commented out for demo)
      // writeContract({
      //   address: vaultAddress,
      //   abi: vaultABI,
      //   functionName: 'withdraw',
      //   args: [BigInt(withdrawPercentage)],
      // });
    } catch (error) {
      console.error('Withdrawal error:', error);
      alert('Withdrawal failed. Please try again.');
    }
  };

  const percentageButtons = ['25', '50', '75', '100'];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 border border-gray-700 rounded-lg max-w-md w-full p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">Withdraw from Vault</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-300 mb-2">
            Withdrawal Percentage
          </label>
          <input
            type="number"
            value={withdrawPercentage}
            onChange={(e) => setWithdrawPercentage(e.target.value)}
            placeholder="100"
            min="0"
            max="100"
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-green-500"
          />
          
          <div className="grid grid-cols-4 gap-2 mt-3">
            {percentageButtons.map((percentage) => (
              <button
                key={percentage}
                onClick={() => setWithdrawPercentage(percentage)}
                className="bg-gray-700 text-white px-3 py-2 rounded-lg text-sm hover:bg-gray-600 transition-colors"
              >
                {percentage}%
              </button>
            ))}
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 mb-6">
          <h4 className="text-sm font-semibold text-gray-300 mb-3">You will receive:</h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-400">ETH</span>
              <span className="text-sm text-white font-semibold">
                {(0.5 * parseFloat(withdrawPercentage || '0') / 100).toFixed(4)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-400">PENGU</span>
              <span className="text-sm text-white font-semibold">
                {(1000 * parseFloat(withdrawPercentage || '0') / 100).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-400">Unclaimed ABX</span>
              <span className="text-sm text-green-500 font-semibold">
                {(125.5 * parseFloat(withdrawPercentage || '0') / 100).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-blue-500 bg-opacity-20 border border-blue-500 rounded-lg p-3 mb-6">
          <p className="text-blue-500 text-sm">
            Note: Withdrawing will unstake your LP tokens and return your assets. 
            Your veABX will remain locked according to the lock period.
          </p>
        </div>

        <button
          onClick={handleWithdraw}
          disabled={isPending || isConfirming}
          className="w-full bg-red-500 text-white px-6 py-4 rounded-lg font-semibold hover:bg-red-600 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
        >
          {isPending || isConfirming ? 'Processing...' : 'Withdraw'}
        </button>

        {isSuccess && (
          <div className="mt-4 bg-green-500 bg-opacity-20 border border-green-500 rounded-lg p-3">
            <p className="text-green-500 text-sm text-center">
              Withdrawal successful! View on{' '}
              <a
                href={`https://explorer.testnet.abs.xyz/tx/${hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-green-400"
              >
                Block Explorer
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
