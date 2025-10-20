'use client'

import { AbstractWalletProvider } from '@abstract-foundation/agw-react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { config, abstractTestnetChain } from '@/lib/config'
import { type ReactNode, useState } from 'react'

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <WagmiProvider config={config}>
        <AbstractWalletProvider chain={abstractTestnetChain}>
          {children}
        </AbstractWalletProvider>
      </WagmiProvider>
    </QueryClientProvider>
  )
}
