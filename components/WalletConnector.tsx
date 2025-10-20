'use client'

import { useAccount, useConnect, useDisconnect } from 'wagmi'
import { useAbstractClient } from '@abstract-foundation/agw-react'
import { formatAddress } from '@/utils/format'

export function WalletConnector() {
  const { address, isConnected, chain } = useAccount()
  const { connect, connectors } = useConnect()
  const { disconnect } = useDisconnect()
  const { login, logout } = useAbstractClient()

  const handleConnect = async () => {
    try {
      // Try Abstract Global Wallet first
      await login()
    } catch (error) {
      console.error('AGW connection failed:', error)
      // Fallback to other connectors
      const injectedConnector = connectors.find(connector => connector.name === 'Injected')
      if (injectedConnector) {
        connect({ connector: injectedConnector })
      }
    }
  }

  const handleDisconnect = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('AGW logout failed:', error)
    }
    disconnect()
  }

  if (!isConnected) {
    return (
      <button
        onClick={handleConnect}
        className="btn btn-primary"
      >
        Connect Wallet
      </button>
    )
  }

  return (
    <div className="flex items-center space-x-3">
      {/* Network indicator */}
      <div className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg">
        <div className="w-2 h-2 bg-green-500 rounded-full" />
        <span className="text-sm font-medium text-gray-700">
          {chain?.name || 'Unknown'}
        </span>
      </div>

      {/* Account info */}
      <div className="flex items-center space-x-2 px-3 py-2 bg-primary-50 border border-primary-200 rounded-lg">
        <div className="w-2 h-2 bg-primary-500 rounded-full" />
        <span className="text-sm font-medium text-primary-700">
          {formatAddress(address)}
        </span>
      </div>

      {/* Disconnect button */}
      <button
        onClick={handleDisconnect}
        className="btn btn-secondary text-sm"
      >
        Disconnect
      </button>
    </div>
  )
}