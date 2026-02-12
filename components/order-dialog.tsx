'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Loader2, AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useToast } from '@/hooks/use-toast'

interface OrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  ticker: string
  marketTitle: string
  side: 'yes' | 'no'
  currentPrice: number // Current bid/ask in cents
  onOrderPlaced?: () => void
}

export function OrderDialog({
  open,
  onOpenChange,
  ticker,
  marketTitle,
  side,
  currentPrice,
  onOrderPlaced,
}: OrderDialogProps) {
  const { data: session } = useSession()
  const { toast } = useToast()

  // Form state
  const [orderType, setOrderType] = useState<'limit' | 'market'>('limit')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState(currentPrice.toString())
  const [timeInForce, setTimeInForce] = useState<'good_till_canceled' | 'fill_or_kill' | 'immediate_or_cancel'>('good_till_canceled')

  // UI state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showConfirmation, setShowConfirmation] = useState(false)

  // Balance state
  const [balance, setBalance] = useState<string>('0.00')
  const [loadingBalance, setLoadingBalance] = useState(true)

  // Fetch balance when dialog opens
  useEffect(() => {
    if (open && session) {
      fetchBalance()
    }
  }, [open, session])

  // Reset form when side changes or dialog opens
  useEffect(() => {
    if (open) {
      setPrice(currentPrice.toString())
      setQuantity('')
      setError(null)
      setShowConfirmation(false)
    }
  }, [open, side, currentPrice])

  const fetchBalance = async () => {
    try {
      setLoadingBalance(true)
      const response = await fetch('/api/kalshi/balance')
      if (response.ok) {
        const data = await response.json()
        setBalance(data.balance_dollars)
      }
    } catch (err) {
      console.error('Error fetching balance:', err)
    } finally {
      setLoadingBalance(false)
    }
  }

  // Calculate total cost
  const totalCost = (() => {
    const qty = parseInt(quantity) || 0
    const priceInCents = orderType === 'market' ? currentPrice : parseInt(price) || 0
    return (qty * priceInCents) / 100
  })()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validation
    const qty = parseInt(quantity)
    if (!qty || qty < 1) {
      setError('Quantity must be at least 1')
      return
    }

    if (orderType === 'limit') {
      const priceValue = parseInt(price)
      if (!priceValue || priceValue < 1 || priceValue > 99) {
        setError('Price must be between 1 and 99 cents')
        return
      }
    }

    // Check balance
    const availableBalance = parseFloat(balance)
    if (totalCost > availableBalance) {
      setError(`Insufficient balance. You need $${totalCost.toFixed(2)} but have $${balance}`)
      return
    }

    // Show confirmation
    setShowConfirmation(true)
  }

  const handleConfirm = async () => {
    setLoading(true)
    setError(null)

    try {
      const orderRequest: any = {
        ticker,
        side,
        action: 'buy',
        count: parseInt(quantity),
        type: orderType,
      }

      if (orderType === 'limit') {
        if (side === 'yes') {
          orderRequest.yes_price = parseInt(price)
        } else {
          orderRequest.no_price = parseInt(price)
        }
      }

      // Add time in force for limit orders
      if (orderType === 'limit') {
        orderRequest.time_in_force = timeInForce
      }

      console.log('[OrderDialog] Submitting order:', orderRequest)

      const response = await fetch('/api/kalshi/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderRequest),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || errorData.error || 'Failed to place order')
      }

      const result = await response.json()
      console.log('[OrderDialog] Order placed:', result)

      toast({
        title: 'Order Placed Successfully',
        description: `${side.toUpperCase()} order for ${quantity} contracts`,
      })

      // Reset form and close dialog
      setQuantity('')
      setShowConfirmation(false)
      onOpenChange(false)

      // Notify parent to refresh
      if (onOrderPlaced) {
        onOrderPlaced()
      }
    } catch (err: any) {
      console.error('[OrderDialog] Error placing order:', err)
      setError(err.message)
      setShowConfirmation(false)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setShowConfirmation(false)
    setError(null)
  }

  if (!session) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            Place {side === 'yes' ? 'YES' : 'NO'} Order
          </DialogTitle>
          <DialogDescription className="space-y-1">
            <div className="font-medium text-foreground">{marketTitle}</div>
            <div className="text-xs text-muted-foreground">Ticker: {ticker}</div>
          </DialogDescription>
        </DialogHeader>

        {!showConfirmation ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Balance Display */}
            <div className="rounded-lg bg-muted p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Available Balance:</span>
                <span className="font-semibold">
                  {loadingBalance ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    `$${balance}`
                  )}
                </span>
              </div>
            </div>

            {/* Order Type */}
            <div className="space-y-2">
              <Label htmlFor="order-type">Order Type</Label>
              <Select value={orderType} onValueChange={(value: any) => setOrderType(value)}>
                <SelectTrigger id="order-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="limit">Limit Order</SelectItem>
                  <SelectItem value="market">Market Order</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {orderType === 'limit'
                  ? 'Set your own price. Order may not fill immediately.'
                  : 'Execute at best available price immediately.'}
              </p>
            </div>

            {/* Quantity */}
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity (Contracts)</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter quantity"
                required
              />
            </div>

            {/* Price (only for limit orders) */}
            {orderType === 'limit' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="price">Price (cents per contract)</Label>
                  <Input
                    id="price"
                    type="number"
                    min="1"
                    max="99"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Enter price in cents"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Current market: {currentPrice}¢ (${(currentPrice / 100).toFixed(2)})
                  </p>
                </div>

                {/* Time in Force */}
                <div className="space-y-2">
                  <Label htmlFor="time-in-force">Time in Force</Label>
                  <Select value={timeInForce} onValueChange={(value: any) => setTimeInForce(value)}>
                    <SelectTrigger id="time-in-force">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="good_till_canceled">Good Till Canceled</SelectItem>
                      <SelectItem value="immediate_or_cancel">Immediate or Cancel</SelectItem>
                      <SelectItem value="fill_or_kill">Fill or Kill</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* Total Cost */}
            <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Total Cost:</span>
                <span className="text-lg font-bold">${totalCost.toFixed(2)}</span>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className={side === 'yes' ? 'bg-[#4F46E5]' : 'bg-[#9333EA]'}
                disabled={loading}
              >
                Review Order
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Confirmation Summary */}
            <div className="rounded-lg bg-muted p-4 space-y-3">
              <h3 className="font-semibold text-lg">Confirm Your Order</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Side:</span>
                  <span className="font-semibold uppercase">{side}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type:</span>
                  <span className="font-semibold capitalize">{orderType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantity:</span>
                  <span className="font-semibold">{quantity} contracts</span>
                </div>
                {orderType === 'limit' && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Price:</span>
                    <span className="font-semibold">{price}¢ (${(parseInt(price) / 100).toFixed(2)})</span>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2 mt-2">
                  <span className="text-muted-foreground">Total Cost:</span>
                  <span className="font-bold text-lg">${totalCost.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Warning */}
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                This will place a real order with real money. Make sure all details are correct.
              </AlertDescription>
            </Alert>

            {/* Error Display */}
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCancel} disabled={loading}>
                Back
              </Button>
              <Button
                onClick={handleConfirm}
                className={side === 'yes' ? 'bg-[#4F46E5]' : 'bg-[#9333EA]'}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Placing Order...
                  </>
                ) : (
                  'Confirm & Place Order'
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
