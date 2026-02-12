'use client'

import { useState, useEffect } from 'react'
import { KalshiHeader } from '@/components/kalshi-header'
import { MarketFilters } from '@/components/market-filters'
import { MarketCard } from '@/components/market-card'
import { AuthDialog } from '@/components/auth-dialog'
import { Spinner } from '@/components/ui/spinner'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface Market {
  ticker: string
  title: string
  subtitle: string
  yes_bid: number
  no_bid: number
  yes_ask: number
  no_ask: number
  yes_sub_title?: string
  no_sub_title?: string
  volume: number
  volume_fp: string
  last_price: number
  event_ticker: string
  image_url?: string
}

interface Event {
  event_ticker: string
  category: string
  markets: Market[]
  image_url?: string
}

interface ApiResponse {
  events: Event[]
  count: number
}

export default function HomePage() {
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await fetch('/api/events')
        
        if (!response.ok) {
          throw new Error(`Failed to fetch events: ${response.statusText}`)
        }
        
        const data: ApiResponse = await response.json()
        setEvents(data.events)
      } catch (err) {
        console.error('Error fetching events:', err)
        setError(err instanceof Error ? err.message : 'Failed to load markets')
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  const handleSignIn = () => {
    setAuthMode('signin')
    setAuthOpen(true)
  }

  // Transform API data to match MarketCard props
  const transformedMarkets = events.flatMap((event) =>
    event.markets.map((market) => ({
      image: market.image_url || event.image_url || '/placeholder.svg',
      title: market.title,
      outcomes: [
        {
          title: market.yes_sub_title || 'Yes',
          percentage: Math.round(market.yes_bid),
        },
        {
          title: market.no_sub_title || 'No',
          percentage: Math.round(market.no_bid),
        },
      ],
      volume: `$${Number(market.volume_fp || market.volume).toLocaleString()}`,
      category: event.category,
      ticker: market.ticker,
      yes_ask: market.yes_ask,
      no_ask: market.no_ask,
    }))
  )

  const handleOrderPlaced = () => {
    // Refresh events after order is placed
    const fetchEvents = async () => {
      try {
        const response = await fetch('/api/events')
        if (response.ok) {
          const data: ApiResponse = await response.json()
          setEvents(data.events)
        }
      } catch (err) {
        console.error('Error refreshing events:', err)
      }
    }
    fetchEvents()
  }

  return (
    <div className="min-h-screen bg-background">
      <KalshiHeader onSignIn={handleSignIn} />

      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <MarketFilters />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Spinner className="h-8 w-8 mx-auto mb-4" />
              <p className="text-muted-foreground">Loading markets...</p>
            </div>
          </div>
        ) : error ? (
          <Alert variant="destructive" className="max-w-2xl mx-auto">
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>
        ) : transformedMarkets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No markets found. Check your configuration.</p>
          </div>
) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {transformedMarkets.map((market) => (
              <MarketCard key={market.ticker} {...market} onOrderPlaced={handleOrderPlaced} />
            ))}
          </div>
        )}
      </main>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} mode={authMode} />
    </div>
  )
}
