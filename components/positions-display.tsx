'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Loader2, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface Position {
  event_ticker: string
  market_ticker: string
  position: number
  position_fp: string
  total_cost: number
  total_cost_dollars: string
  realized_pnl: number
  realized_pnl_dollars: string
  fees_paid: number
  fees_paid_dollars: string
  resting_order_count: number
}

export function PositionsDisplay() {
  const { data: session, status } = useSession()
  const [positions, setPositions] = useState<Position[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchPositions = async () => {
    if (status !== 'authenticated') {
      return
    }

    try {
      const response = await fetch('/api/kalshi/positions')

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || errorData.error || 'Failed to fetch positions')
      }

      const data = await response.json()
      setPositions(data.market_positions || [])
      setError(null)
    } catch (err: any) {
      console.error('[PositionsDisplay] Error fetching positions:', err)
      setError(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchPositions()
  }, [status])

  const handleRefresh = () => {
    setRefreshing(true)
    fetchPositions()
  }

  // Don't show anything if not authenticated
  if (status !== 'authenticated') {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Your Positions</CardTitle>
            <CardDescription>Active market positions</CardDescription>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : positions.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            <p>No positions yet</p>
            <p className="text-sm mt-1">Place an order to start trading</p>
          </div>
        ) : (
          <div className="space-y-3">
            {positions.map((position) => {
              const pnl = position.realized_pnl
              const pnlPositive = pnl >= 0

              return (
                <div
                  key={position.market_ticker}
                  className="rounded-lg border p-4 space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="font-medium">{position.market_ticker}</div>
                      <div className="text-xs text-muted-foreground">
                        {position.event_ticker}
                      </div>
                    </div>
                    <Badge variant={pnlPositive ? 'default' : 'destructive'}>
                      {pnlPositive ? (
                        <TrendingUp className="h-3 w-3 mr-1" />
                      ) : (
                        <TrendingDown className="h-3 w-3 mr-1" />
                      )}
                      {pnlPositive ? '+' : ''}${position.realized_pnl_dollars}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Position</div>
                      <div className="font-semibold">
                        {position.position} contracts
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Total Cost</div>
                      <div className="font-semibold">${position.total_cost_dollars}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Fees Paid</div>
                      <div className="font-semibold">${position.fees_paid_dollars}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Open Orders</div>
                      <div className="font-semibold">{position.resting_order_count}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
