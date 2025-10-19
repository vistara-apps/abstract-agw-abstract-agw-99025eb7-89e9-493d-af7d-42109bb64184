'use client';

import { useAccount } from 'wagmi';
import { Header } from '@/components/Header';
import { VaultDashboard } from '@/components/VaultDashboard';
import { HeroSection } from '@/components/HeroSection';

export default function HomePage() {
  const { isConnected } = useAccount();

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="max-w-7xl mx-auto px-6 py-8">
        {!isConnected ? (
          <HeroSection />
        ) : (
          <VaultDashboard />
        )}
      </main>
    </div>
  );
}
