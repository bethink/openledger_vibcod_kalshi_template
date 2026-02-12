'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Loader2, RefreshCw, X, CheckCircle2, Clock, XCircle, Ban } from 'lucide-react'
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'

type OrderStatus = 'pending' | 'open' | 'filled' | 'canceled' | 'expired' | 'rejected'

interface Order {
  order_id: string
  ticker: string
  side: 'yes' | 'no'
  action: 'buy' | 'sell'
  type: 'limit' | 'market'
  status: OrderStatus
  yes_price?: number
  no_price?: number
  yes_price_dollars?: string
  no_price_dollars?: string
  created_time: string
  initial_count: number
  fill_count: number
  remaining_count: number
  taker_fill_cost_dollars: string
  maker_fill_cost_dollars: string
}

export function OrderHistory() {
  const { data: session, status } = useSession()
  const { toast } = useToast()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [cancelingOrderId, setCancelingOrderId] = useState<string | null>(null)
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null)

  const fetchOrders = async () => {
    if (status !== 'authenticated') {
      return
    }

    try {
      const response = await fetch('/api/kalshi/orders?limit=50')

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || errorData.error || 'Failed to fetch orders')
      }

      const data = await response.json()
      setOrders(data.orders || [])
      setError(null)
    } catch (err: any) {
      console.error('[OrderHistory] Error fetching orders:', err)
      setError(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [status])

  const handleRefresh = () => {
    setRefreshing(true)
    fetchOrders()
  }

  const handleCancelClick = (order: Order) => {
    setOrderToCancel(order)
  }

  const handleCancelConfirm = async () => {
    if (!orderToCancel) return

    setCancelingOrderId(orderToCancel.order_id)

    try {
      const response = await fetch(`/api/kalshi/orders/${orderToCancel.order_id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || errorData.error || 'Failed to cancel order')
      }

      toast({
        title: 'Order Cancelled',
        description: `Successfully cancelled order ${orderToCancel.order_id}`,
      })

      // Refresh orders
      fetchOrders()
    } catch (err: any) {
      console.error('[OrderHistory] Error cancelling order:', err)
      toast({
        title: 'Error',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setCancelingOrderId(null)
      setOrderToCancel(null)
    }
  }

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case 'filled':
        return <CheckCircle2 className="h-4 w-4" />
      case 'open':
      case 'pending':
        return <Clock className="h-4 w-4" />
      case 'canceled':
        return <Ban className="h-4 w-4" />
      case 'expired':
      case 'rejected':
        return <XCircle className="h-4 w-4" />
      default:
        return null
    }
  }

  const getStatusVariant = (status: OrderStatus): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (status) {
      case 'filled':
        return 'default'
      case 'open':
      case 'pending':
        return 'secondary'
      case 'canceled':
      case 'expired':
      case 'rejected':
        return 'destructive'
      default:
        return 'outline'
    }
  }

  const canCancelOrder = (order: Order) => {
    return order.status === 'open' || order.status === 'pending'
  }

  // Don't show anything if not authenticated
  if (status !== 'authenticated') {
    return null
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Order History</CardTitle>
              <CardDescription>Your recent orders</CardDescription>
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
          ) : orders.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <p>No orders yet</p>
              <p className="text-sm mt-1">Place your first order to start trading</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const price =
                  order.side === 'yes'
                    ? order.yes_price || 0
                    : order.no_price || 0
                const totalFillCost =
                  parseFloat(order.taker_fill_cost_dollars) +
                  parseFloat(order.maker_fill_cost_dollars)

                return (
                  <div
                    key={order.order_id}
                    className="rounded-lg border p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="font-medium">{order.ticker}</div>
                        <div className="flex items-center gap-2 text-xs">
                          <Badge
                            variant={order.side === 'yes' ? 'default' : 'secondary'}
                            className={
                              order.side === 'yes'
                                ? 'bg-[#4F46E5]'
                                : 'bg-[#9333EA]'
                            }
                          >
                            {order.side.toUpperCase()}
                          </Badge>
                          <Badge variant="outline" className="uppercase">
                            {order.action}
                          </Badge>
                          <Badge variant="outline" className="capitalize">
                            {order.type}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusVariant(order.status)}>
                          {getStatusIcon(order.status)}
                          <span className="ml-1 capitalize">{order.status}</span>
                        </Badge>
                        {canCancelOrder(order) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleCancelClick(order)}
                            disabled={cancelingOrderId === order.order_id}
                          >
                            {cancelingOrderId === order.order_id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <X className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      {order.type === 'limit' && (
                        <div>
                          <div className="text-muted-foreground">Price</div>
                          <div className="font-semibold">{price}¢</div>
                        </div>
                      )}
                      <div>
                        <div className="text-muted-foreground">Quantity</div>
                        <div className="font-semibold">
                          {order.fill_count}/{order.initial_count}
                        </div>
                      </div>
                      {totalFillCost > 0 && (
                        <div>
                          <div className="text-muted-foreground">Fill Cost</div>
                          <div className="font-semibold">
                            ${totalFillCost.toFixed(2)}
                          </div>
                        </div>
                      )}
                      <div>
                        <div className="text-muted-foreground">Created</div>
                        <div className="font-semibold">
                          {new Date(order.created_time).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    {order.remaining_count > 0 && order.status === 'open' && (
                      <div className="text-xs text-muted-foreground">
                        {order.remaining_count} contracts remaining
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={!!orderToCancel} onOpenChange={(open) => !open && setOrderToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this order?
              {orderToCancel && (
                <div className="mt-2 space-y-1 text-sm">
                  <div>
                    <strong>Ticker:</strong> {orderToCancel.ticker}
                  </div>
                  <div>
                    <strong>Side:</strong> {orderToCancel.side.toUpperCase()}
                  </div>
                  <div>
                    <strong>Remaining:</strong> {orderToCancel.remaining_count} contracts
                  </div>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!cancelingOrderId}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              disabled={!!cancelingOrderId}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {cancelingOrderId ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                'Confirm Cancel'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
