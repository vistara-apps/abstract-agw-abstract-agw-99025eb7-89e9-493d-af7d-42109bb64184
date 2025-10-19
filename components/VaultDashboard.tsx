'use client';

import { useState } from 'react';
import { VaultCard } from './VaultCard';
import { DepositModal } from './DepositModal';
import { WithdrawModal } from './WithdrawModal';
import { UserPositions } from './UserPositions';

export function VaultDashboard() {
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Your Vaults</h2>
          <p className="text-gray-400">Manage your yield optimization strategies</p>
        </div>
      </div>

      <UserPositions />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VaultCard
          name="ETH/PENGU Vault"
          apy="142.5"
          tvl="$2,450,000"
          onDeposit={() => setShowDepositModal(true)}
          onWithdraw={() => setShowWithdrawModal(true)}
        />
      </div>

      {showDepositModal && (
        <DepositModal onClose={() => setShowDepositModal(false)} />
      )}

      {showWithdrawModal && (
        <WithdrawModal onClose={() => setShowWithdrawModal(false)} />
      )}
    </div>
  );
}
