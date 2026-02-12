'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Loader2, RefreshCw, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface BalanceData {
  balance: number
  balance_dollars: string
  portfolio_value: number
  portfolio_value_dollars: string
  updated_ts: number
}

export function BalanceDisplay() {
  const { data: session, status } = useSession()
  const [balance, setBalance] = useState<BalanceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchBalance = async () => {
    if (status !== 'authenticated') {
      return
    }

    try {
      const response = await fetch('/api/kalshi/balance')

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || errorData.error || 'Failed to fetch balance')
      }

      const data: BalanceData = await response.json()
      setBalance(data)
      setError(null)
    } catch (err: any) {
      console.error('[BalanceDisplay] Error fetching balance:', err)
      setError(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchBalance()
  }, [status])

  const handleRefresh = () => {
    setRefreshing(true)
    fetchBalance()
  }

  // Don't show anything if not authenticated
  if (status !== 'authenticated') {
    return null
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading balance...</span>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2 text-sm text-destructive">
              <Wallet className="h-4 w-4" />
              <span>Balance unavailable</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">{error}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  // Success state
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-md bg-primary/10 px-3 py-1.5">
              <Wallet className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold">${balance?.balance_dollars || '0.00'}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <div className="space-y-1 text-xs">
            <p>
              <strong>Available:</strong> ${balance?.balance_dollars || '0.00'}
            </p>
            <p>
              <strong>Portfolio Value:</strong> ${balance?.portfolio_value_dollars || '0.00'}
            </p>
            <p className="text-muted-foreground">Click to refresh</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
