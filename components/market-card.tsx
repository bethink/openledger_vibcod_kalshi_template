'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { OrderDialog } from '@/components/order-dialog'

interface Outcome {
  title: string
  percentage: number
  price?: string
  priceRange?: string
  color?: string
}

interface MarketCardProps {
  image: string
  title: string
  outcomes: Outcome[]
  volume: string
  frequency?: string
  ticker: string
  yes_ask?: number
  no_ask?: number
  onOrderPlaced?: () => void
}

export function MarketCard({
  image,
  title,
  outcomes,
  volume,
  frequency,
  ticker,
  yes_ask = 50,
  no_ask = 50,
  onOrderPlaced,
}: MarketCardProps) {
  const [orderDialogOpen, setOrderDialogOpen] = useState(false)
  const [orderSide, setOrderSide] = useState<'yes' | 'no'>('yes')

  const handleYesClick = () => {
    setOrderSide('yes')
    setOrderDialogOpen(true)
  }

  const handleNoClick = () => {
    setOrderSide('no')
    setOrderDialogOpen(true)
  }

  const handleOrderPlaced = () => {
    if (onOrderPlaced) {
      onOrderPlaced()
    }
  }

  return (
    <>
      <Card className="bg-card border-border overflow-hidden hover:border-muted-foreground/50 transition-colors">
        <div className="p-4">
          <div className="flex items-start gap-3 mb-4">
            <img
              src={image || '/placeholder.svg'}
              alt=""
              className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
            />
            <h3 className="text-sm font-medium text-foreground leading-tight flex-1">{title}</h3>
          </div>

          <div className="space-y-2 mb-4">
            {outcomes.map((outcome, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex-1">
                  <span className="text-sm text-muted-foreground">{outcome.title}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-semibold text-foreground">
                    {outcome.percentage}%
                  </span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      className="h-7 px-3 text-xs bg-[#4F46E5] hover:bg-[#4F46E5]/90 text-white"
                      onClick={handleYesClick}
                    >
                      Yes
                    </Button>
                    <Button
                      size="sm"
                      className="h-7 px-3 text-xs bg-[#9333EA] hover:bg-[#9333EA]/90 text-white"
                      onClick={handleNoClick}
                    >
                      No
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

        {outcomes.some((o) => o.price || o.priceRange) && (
          <div className="space-y-2 mb-4">
            {outcomes.map((outcome, index) =>
              outcome.price || outcome.priceRange ? (
                <div
                  key={index}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    outcome.color === 'blue'
                      ? 'bg-[#3B82F6] text-white'
                      : outcome.color === 'green'
                        ? 'bg-[#3FD39D] text-black'
                        : 'bg-muted text-foreground'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{outcome.title}</span>
                    <span className="font-semibold">{outcome.price}</span>
                  </div>
                  {outcome.priceRange && (
                    <div className="text-xs opacity-80 mt-1">{outcome.priceRange}</div>
                  )}
                </div>
              ) : null
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <span className="text-xs text-muted-foreground">
            {volume}
            {frequency && (
              <>
                {' '}
                · <span className="text-muted-foreground">{frequency}</span>
              </>
            )}
          </span>
          <Button size="icon" variant="ghost" className="h-6 w-6 rounded-full hover:bg-muted">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>

    <OrderDialog
      open={orderDialogOpen}
      onOpenChange={setOrderDialogOpen}
      ticker={ticker}
      marketTitle={title}
      side={orderSide}
      currentPrice={orderSide === 'yes' ? yes_ask : no_ask}
      onOrderPlaced={handleOrderPlaced}
    />
  </>
  )
}
