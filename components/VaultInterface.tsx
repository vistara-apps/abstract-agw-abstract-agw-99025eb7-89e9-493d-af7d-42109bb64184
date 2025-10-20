'use client'

import { useState, useEffect } from 'react'
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { formatEther, parseEther } from 'viem'
import { CONTRACT_ADDRESSES, VAULT_ABI, ERC20_ABI } from '@/lib/config'
import { ArrowUpIcon, ArrowDownIcon, CogIcon, ChartBarIcon } from '@heroicons/react/24/outline'

interface VaultInfo {
  totalValueLocked: bigint
  totalShares: bigint
  sharePrice: bigint
  lastCompoundTime: bigint
  veNFTId: bigint
  pendingRewards: bigint
}

export function VaultInterface() {
  const { address, isConnected, chain } = useAccount()
  const [depositTab, setDepositTab] = useState<'both' | 'weth'>('both')
  const [wethAmount, setWethAmount] = useState('')
  const [penguAmount, setPenguAmount] = useState('')
  const [withdrawShares, setWithdrawShares] = useState('')
  const [slippage, setSlippage] = useState(3)
  
  // Get vault address for current chain
  const vaultAddress = chain?.id ? CONTRACT_ADDRESSES[chain.id as keyof typeof CONTRACT_ADDRESSES]?.vault : undefined
  
  // Contract reads
  const { data: vaultInfo } = useReadContract({
    address: vaultAddress as `0x${string}`,
    abi: VAULT_ABI,
    functionName: 'getVaultInfo',
    query: { refetchInterval: 10000 }, // Refetch every 10 seconds
  })
  
  const { data: userShares } = useReadContract({
    address: vaultAddress as `0x${string}`,
    abi: VAULT_ABI,
    functionName: 'balanceOf',
    args: [address as `0x${string}`],
    query: { enabled: !!address },
  })
  
  const { data: vaultName } = useReadContract({
    address: vaultAddress as `0x${string}`,
    abi: VAULT_ABI,
    functionName: 'name',
  })
  
  // Contract writes
  const { writeContract: deposit, data: depositTxHash } = useWriteContract()
  const { writeContract: withdraw, data: withdrawTxHash } = useWriteContract()
  const { writeContract: compound, data: compoundTxHash } = useWriteContract()
  
  // Transaction status
  const { isLoading: isDepositPending } = useWaitForTransactionReceipt({ hash: depositTxHash })
  const { isLoading: isWithdrawPending } = useWaitForTransactionReceipt({ hash: withdrawTxHash })
  const { isLoading: isCompoundPending } = useWaitForTransactionReceipt({ hash: compoundTxHash })
  
  // Helper functions
  const formatNumber = (value: bigint | undefined, decimals = 18) => {
    if (!value) return '0'
    return parseFloat(formatEther(value)).toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    })
  }
  
  const calculateSharePrice = () => {
    if (!vaultInfo || vaultInfo[1] === 0n) return '1.0000'
    const price = (vaultInfo[0] * parseEther('1')) / vaultInfo[1]
    return parseFloat(formatEther(price)).toFixed(4)
  }
  
  const calculateAPR = () => {
    // This would require historical data - placeholder for now
    return '157.3'
  }
  
  // Handle deposit
  const handleDeposit = () => {
    if (!vaultAddress) return
    
    const minShares = 0n // Could calculate based on slippage
    
    if (depositTab === 'both') {
      if (!wethAmount || !penguAmount) return
      
      deposit({
        address: vaultAddress as `0x${string}`,
        abi: VAULT_ABI,
        functionName: 'deposit',
        args: [parseEther(wethAmount), parseEther(penguAmount), minShares],
      })
    } else {
      if (!wethAmount) return
      
      deposit({
        address: vaultAddress as `0x${string}`,
        abi: VAULT_ABI,
        functionName: 'depositWETH',
        args: [parseEther(wethAmount), minShares],
      })
    }
  }
  
  // Handle withdrawal
  const handleWithdraw = () => {
    if (!vaultAddress || !withdrawShares) return
    
    const shares = parseEther(withdrawShares)
    const minWeth = 0n // Could calculate based on slippage
    const minPengu = 0n
    
    withdraw({
      address: vaultAddress as `0x${string}`,
      abi: VAULT_ABI,
      functionName: 'withdraw',
      args: [shares, minWeth, minPengu],
    })
  }
  
  // Handle compound
  const handleCompound = () => {
    if (!vaultAddress) return
    
    compound({
      address: vaultAddress as `0x${string}`,
      abi: VAULT_ABI,
      functionName: 'compound',
    })
  }
  
  if (!isConnected) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="card text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Connect Your Wallet</h2>
          <p className="text-gray-600 mb-6">
            Connect your wallet to start earning optimized yields on AboreanFi
          </p>
          <button className="btn btn-primary">
            Connect Wallet
          </button>
        </div>
      </div>
    )
  }
  
  if (!vaultAddress) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="card text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Unsupported Network</h2>
          <p className="text-gray-600">
            Please switch to Abstract Network to use the vault
          </p>
        </div>
      </div>
    )
  }
  
  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          {vaultName || 'AboreanFi Auto-Vault'}
        </h1>
        <p className="text-gray-600 text-lg">
          Automated yield optimization for WETH/PENGU with boosted emissions
        </p>
      </div>
      
      {/* Vault Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-600">Total Value Locked</h3>
            <ChartBarIcon className="w-5 h-5 text-primary-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            ${formatNumber(vaultInfo?.[0])}
          </p>
        </div>
        
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-600">Share Price</h3>
            <ArrowUpIcon className="w-5 h-5 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            ${calculateSharePrice()}
          </p>
        </div>
        
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-600">Current APR</h3>
            <CogIcon className="w-5 h-5 text-primary-500" />
          </div>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {calculateAPR()}%
          </p>
        </div>
        
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-600">Pending Rewards</h3>
            <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse" />
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {formatNumber(vaultInfo?.[5])} ABX
          </p>
          {vaultInfo?.[5] && vaultInfo[5] > 0n && (
            <button
              onClick={handleCompound}
              disabled={isCompoundPending}
              className="mt-2 btn btn-primary w-full text-sm"
            >
              {isCompoundPending ? 'Compounding...' : 'Compound'}
            </button>
          )}
        </div>
      </div>
      
      {/* Main Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Deposit Section */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <ArrowUpIcon className="w-5 h-5 mr-2 text-green-600" />
            Deposit
          </h2>
          
          {/* Deposit Tabs */}
          <div className="flex rounded-lg bg-gray-100 p-1 mb-4">
            <button
              onClick={() => setDepositTab('both')}
              className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                depositTab === 'both'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              WETH + PENGU
            </button>
            <button
              onClick={() => setDepositTab('weth')}
              className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                depositTab === 'weth'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              WETH Only
            </button>
          </div>
          
          {/* Deposit Inputs */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                WETH Amount
              </label>
              <input
                type="number"
                value={wethAmount}
                onChange={(e) => setWethAmount(e.target.value)}
                placeholder="0.0"
                className="input"
              />
            </div>
            
            {depositTab === 'both' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  PENGU Amount
                </label>
                <input
                  type="number"
                  value={penguAmount}
                  onChange={(e) => setPenguAmount(e.target.value)}
                  placeholder="0.0"
                  className="input"
                />
              </div>
            )}
            
            <button
              onClick={handleDeposit}
              disabled={isDepositPending || (!wethAmount || (depositTab === 'both' && !penguAmount))}
              className="btn btn-primary w-full"
            >
              {isDepositPending ? 'Depositing...' : 'Deposit'}
            </button>
          </div>
        </div>
        
        {/* Withdraw Section */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <ArrowDownIcon className="w-5 h-5 mr-2 text-red-600" />
            Withdraw
          </h2>
          
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">Your Position</p>
            <p className="text-lg font-semibold text-gray-900">
              {formatNumber(userShares)} shares
            </p>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Shares to Withdraw
              </label>
              <input
                type="number"
                value={withdrawShares}
                onChange={(e) => setWithdrawShares(e.target.value)}
                placeholder="0.0"
                className="input"
              />
              <button
                onClick={() => setWithdrawShares(formatEther(userShares || 0n))}
                className="mt-2 text-sm text-primary-600 hover:text-primary-700"
              >
                Withdraw All
              </button>
            </div>
            
            <button
              onClick={handleWithdraw}
              disabled={isWithdrawPending || !withdrawShares || !userShares || userShares === 0n}
              className="btn btn-outline w-full"
            >
              {isWithdrawPending ? 'Withdrawing...' : 'Withdraw'}
            </button>
          </div>
        </div>
      </div>
      
      {/* Strategy Info */}
      <div className="card">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Strategy Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">📈 Auto-Compounding</h3>
            <p className="text-gray-600">
              Automatically harvests ABX rewards and compounds them back into your position for maximized returns.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">🗳️ Governance Power</h3>
            <p className="text-gray-600">
              50% of rewards are locked as veABX and voted for the WETH/PENGU gauge to boost emissions.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">⚡ Optimized Yield</h3>
            <p className="text-gray-600">
              Combines LP fees, gauge emissions, and voting rewards for industry-leading APRs.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}