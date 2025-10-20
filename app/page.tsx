'use client'

import { VaultInterface } from '@/components/VaultInterface'
import { WalletConnector } from '@/components/WalletConnector'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">A</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">AboreanFi Vault</h1>
              <p className="text-xs text-gray-500">Auto-Compounding WETH/PENGU</p>
            </div>
          </div>
          
          <WalletConnector />
        </div>
      </header>

      {/* Main Content */}
      <main className="py-8">
        <VaultInterface />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">AboreanFi Auto-Vault</h3>
              <p className="text-sm text-gray-600">
                Automated yield optimization on Abstract Network. Built with security and efficiency in mind.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Resources</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><a href="#" className="hover:text-primary-600">Documentation</a></li>
                <li><a href="#" className="hover:text-primary-600">GitHub</a></li>
                <li><a href="#" className="hover:text-primary-600">Audit Report</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Community</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li><a href="#" className="hover:text-primary-600">Discord</a></li>
                <li><a href="#" className="hover:text-primary-600">Twitter</a></li>
                <li><a href="#" className="hover:text-primary-600">Telegram</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">
            <p>© 2024 AboreanFi Auto-Vault. Built for Abstract Network.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
