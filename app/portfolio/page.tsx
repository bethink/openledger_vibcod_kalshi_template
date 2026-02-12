'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { KalshiHeader } from '@/components/kalshi-header'
import { PositionsDisplay } from '@/components/positions-display'
import { OrderHistory } from '@/components/order-history'
import { Loader2 } from 'lucide-react'

export default function PortfolioPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  // Redirect to home if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/')
    }
  }, [status, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background">
        <KalshiHeader onSignIn={() => {}} />
        <main className="container mx-auto px-4 py-12">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </main>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <KalshiHeader onSignIn={() => {}} />

      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Your Portfolio</h1>
          <p className="text-muted-foreground mt-1">
            Track your positions and order history
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <PositionsDisplay />
          <OrderHistory />
        </div>
      </main>
    </div>
  )
}
