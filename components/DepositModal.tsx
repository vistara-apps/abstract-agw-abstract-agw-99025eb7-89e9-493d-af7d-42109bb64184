'use client';

import { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';

interface DepositModalProps {
  onClose: () => void;
}

export function DepositModal({ onClose }: DepositModalProps) {
  const [ethAmount, setEthAmount] = useState('');
  const [penguAmount, setPenguAmount] = useState('');
  const { address } = useAccount();
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const handleDeposit = async () => {
    if (!ethAmount || !penguAmount) {
      alert('Please enter both ETH and PENGU amounts');
      return;
    }

    try {
      // Mock vault contract address - replace with actual deployed contract
      const vaultAddress = '0x0000000000000000000000000000000000000000';
      
      // In production, this would call the actual vault contract
      // For now, we'll show the transaction flow
      alert(`Depositing ${ethAmount} ETH and ${penguAmount} PENGU to vault`);
      
      // Example of how to call the contract (commented out for demo)
      // writeContract({
      //   address: vaultAddress,
      //   abi: vaultABI,
      //   functionName: 'deposit',
      //   args: [parseEther(ethAmount), parseEther(penguAmount)],
      // });
    } catch (error) {
      console.error('Deposit error:', error);
      alert('Deposit failed. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 border border-gray-700 rounded-lg max-w-md w-full p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">Deposit to Vault</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              ETH Amount
            </label>
            <input
              type="number"
              value={ethAmount}
              onChange={(e) => setEthAmount(e.target.value)}
              placeholder="0.0"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">
              PENGU Amount
            </label>
            <input
              type="number"
              value={penguAmount}
              onChange={(e) => setPenguAmount(e.target.value)}
              placeholder="0.0"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-green-500"
            />
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 mb-6">
          <h4 className="text-sm font-semibold text-gray-300 mb-3">What happens next:</h4>
          <ul className="space-y-2 text-sm text-gray-400">
            <li className="flex items-start">
              <span className="text-green-500 mr-2">✓</span>
              <span>Vault adds liquidity to AboreanFi ETH/PENGU pool</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-500 mr-2">✓</span>
              <span>LP tokens automatically staked for ABX rewards</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-500 mr-2">✓</span>
              <span>50% of ABX locked as veABX for boosted emissions</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-500 mr-2">✓</span>
              <span>Remaining ABX reinvested for compound growth</span>
            </li>
          </ul>
        </div>

        <button
          onClick={handleDeposit}
          disabled={isPending || isConfirming}
          className="w-full bg-green-500 text-white px-6 py-4 rounded-lg font-semibold hover:bg-green-600 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
        >
          {isPending || isConfirming ? 'Processing...' : 'Deposit & Optimize'}
        </button>

        {isSuccess && (
          <div className="mt-4 bg-green-500 bg-opacity-20 border border-green-500 rounded-lg p-3">
            <p className="text-green-500 text-sm text-center">
              Deposit successful! View on{' '}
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
