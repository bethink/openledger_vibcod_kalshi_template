import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import {
  createOrder,
  getOrders,
  CreateOrderRequest,
  CreateOrderResponse,
  OrdersResponse,
} from '@/lib/kalshi'
import { validateKalshiCredentials } from '@/lib/kalshi-auth'

/**
 * POST /api/kalshi/orders
 * Create a new order
 * Requires authentication
 */
export async function POST(request: NextRequest) {
  try {
    // Check if user is authenticated via NextAuth
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Validate Kalshi API credentials are configured
    const credentialsCheck = validateKalshiCredentials()
    if (!credentialsCheck.valid) {
      console.error('[Orders API] Credentials validation failed:', credentialsCheck.error)
      return NextResponse.json(
        { error: 'Kalshi API not configured', details: credentialsCheck.error },
        { status: 500 }
      )
    }

    // Parse request body
    const body: CreateOrderRequest = await request.json()

    // Validate required fields
    if (!body.ticker || !body.side || !body.action) {
      return NextResponse.json(
        { error: 'Missing required fields: ticker, side, action' },
        { status: 400 }
      )
    }

    // Validate side
    if (body.side !== 'yes' && body.side !== 'no') {
      return NextResponse.json({ error: 'Invalid side. Must be "yes" or "no"' }, { status: 400 })
    }

    // Validate action
    if (body.action !== 'buy' && body.action !== 'sell') {
      return NextResponse.json(
        { error: 'Invalid action. Must be "buy" or "sell"' },
        { status: 400 }
      )
    }

    // Validate type if provided
    if (body.type && body.type !== 'limit' && body.type !== 'market') {
      return NextResponse.json(
        { error: 'Invalid type. Must be "limit" or "market"' },
        { status: 400 }
      )
    }

    // For limit orders, validate price is provided
    if (body.type === 'limit' || !body.type) {
      const hasPrice =
        (body.side === 'yes' && (body.yes_price || body.yes_price_dollars)) ||
        (body.side === 'no' && (body.no_price || body.no_price_dollars))

      if (!hasPrice) {
        return NextResponse.json(
          { error: 'Limit orders require a price (yes_price or no_price)' },
          { status: 400 }
        )
      }
    }

    // Validate count
    if (!body.count && !body.count_fp) {
      return NextResponse.json({ error: 'Order must specify count or count_fp' }, { status: 400 })
    }

    console.log('[Orders API] Creating order:', JSON.stringify(body, null, 2))

    // Create order via Kalshi API
    const response: CreateOrderResponse = await createOrder(body)

    console.log('[Orders API] Order created successfully:', response.order.order_id)

    return NextResponse.json(response)
  } catch (error: any) {
    console.error('[Orders API] Error creating order:', error)

    // Provide helpful error messages
    let errorMessage = error.message || 'Failed to create order'
    let status = 500

    if (errorMessage.includes('INCORRECT_API_KEY_SIGNATURE')) {
      errorMessage =
        'Invalid API credentials. Please check your KALSHI_API_KEY_ID and KALSHI_PRIVATE_KEY in .env.local'
      status = 401
    } else if (errorMessage.includes('authentication_error')) {
      errorMessage =
        'Authentication failed. Verify your Kalshi API credentials are correct and properly formatted.'
      status = 401
    } else if (errorMessage.includes('insufficient_balance')) {
      errorMessage = 'Insufficient balance to place this order'
      status = 400
    }

    return NextResponse.json({ error: 'Failed to create order', message: errorMessage }, { status })
  }
}

/**
 * GET /api/kalshi/orders
 * Fetch order history
 * Requires authentication
 *
 * Query params:
 * - limit: number of orders to fetch (default: 100)
 * - cursor: pagination cursor
 * - ticker: filter by market ticker
 */
export async function GET(request: NextRequest) {
  try {
    // Check if user is authenticated via NextAuth
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Validate Kalshi API credentials are configured
    const credentialsCheck = validateKalshiCredentials()
    if (!credentialsCheck.valid) {
      console.error('[Orders API] Credentials validation failed:', credentialsCheck.error)
      return NextResponse.json(
        { error: 'Kalshi API not configured', details: credentialsCheck.error },
        { status: 500 }
      )
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '100')
    const cursor = searchParams.get('cursor') || undefined
    const ticker = searchParams.get('ticker') || undefined

    // Fetch orders from Kalshi
    const orders: OrdersResponse = await getOrders(limit, cursor, ticker)

    return NextResponse.json(orders)
  } catch (error: any) {
    console.error('[Orders API] Error fetching orders:', error)

    // Provide helpful error messages
    let errorMessage = error.message || 'Failed to fetch orders'
    let status = 500

    if (errorMessage.includes('INCORRECT_API_KEY_SIGNATURE')) {
      errorMessage =
        'Invalid API credentials. Please check your KALSHI_API_KEY_ID and KALSHI_PRIVATE_KEY in .env.local'
      status = 401
    } else if (errorMessage.includes('authentication_error')) {
      errorMessage =
        'Authentication failed. Verify your Kalshi API credentials are correct and properly formatted.'
      status = 401
    }

    return NextResponse.json({ error: 'Failed to fetch orders', message: errorMessage }, { status })
  }
}
