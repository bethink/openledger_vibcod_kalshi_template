import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getOrder, cancelOrder } from '@/lib/kalshi'
import { validateKalshiCredentials } from '@/lib/kalshi-auth'

/**
 * GET /api/kalshi/orders/[orderId]
 * Fetch a specific order by ID
 * Requires authentication
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    // Check if user is authenticated via NextAuth
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Validate Kalshi API credentials are configured
    const credentialsCheck = validateKalshiCredentials()
    if (!credentialsCheck.valid) {
      console.error('[Order API] Credentials validation failed:', credentialsCheck.error)
      return NextResponse.json(
        { error: 'Kalshi API not configured', details: credentialsCheck.error },
        { status: 500 }
      )
    }

    const { orderId } = params

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 })
    }

    // Fetch order from Kalshi
    const response = await getOrder(orderId)

    return NextResponse.json(response)
  } catch (error: any) {
    console.error('[Order API] Error fetching order:', error)
    return NextResponse.json(
      { error: 'Failed to fetch order', message: error.message },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/kalshi/orders/[orderId]
 * Cancel an order
 * Requires authentication
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    // Check if user is authenticated via NextAuth
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Validate Kalshi API credentials are configured
    const credentialsCheck = validateKalshiCredentials()
    if (!credentialsCheck.valid) {
      console.error('[Order API] Credentials validation failed:', credentialsCheck.error)
      return NextResponse.json(
        { error: 'Kalshi API not configured', details: credentialsCheck.error },
        { status: 500 }
      )
    }

    const { orderId } = params

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 })
    }

    console.log('[Order API] Cancelling order:', orderId)

    // Cancel order via Kalshi API
    const response = await cancelOrder(orderId)

    console.log('[Order API] Order cancelled successfully:', orderId)

    return NextResponse.json(response)
  } catch (error: any) {
    console.error('[Order API] Error cancelling order:', error)
    return NextResponse.json(
      { error: 'Failed to cancel order', message: error.message },
      { status: 500 }
    )
  }
}
