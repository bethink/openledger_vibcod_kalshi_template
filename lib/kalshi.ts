// Kalshi API utility functions
import { authenticatedKalshiRequest } from './kalshi-auth'

// Load category tags from environment variable
// Expected format: JSON object like {"Politics":"Trump,House","Sports":"NBA,NFL"}
const DEFAULT_CATEGORY_TAGS: Record<string, string> = {

}

const getCategoryTags = (): Record<string, string> => {
  try {
    const envTags = process.env.NEXT_PUBLIC_KALSHI_CATEGORY_TAGS
    if (envTags) {
      const parsed = JSON.parse(envTags)
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed as Record<string, string>
      }
    }
  } catch (error) {
    console.warn('[Kalshi] Failed to parse NEXT_PUBLIC_KALSHI_CATEGORY_TAGS, using defaults:', error)
  }
  return DEFAULT_CATEGORY_TAGS
}

const CATEGORY_TAGS = getCategoryTags()
const KALSHI_BASE_URL = "https://api.elections.kalshi.com/trade-api/v2"

interface Series {
  ticker: string
  frequency: string
  title: string
  category: string
  tags: string[]
  settlement_sources: Array<{ name: string; url: string }>
  contract_url: string
  contract_terms_url: string
  fee_type: string
  fee_multiplier: number
  additional_prohibitions: string[]
  product_metadata: Record<string, any>
  volume: number
  volume_fp: string
}

interface Market {
  can_close_early: boolean
  close_time: string
  created_time: string
  early_close_condition: string
  event_ticker: string
  expected_expiration_time: string
  expiration_time: string
  expiration_value: string
  last_price: number
  last_price_dollars: string
  latest_expiration_time: string
  liquidity: number
  liquidity_dollars: string
  market_type: string
  no_ask: number
  no_ask_dollars: string
  no_bid: number
  no_bid_dollars: string
  no_sub_title: string
  notional_value: number
  notional_value_dollars: string
  open_interest: number
  open_interest_fp: string
  open_time: string
  previous_price: number
  previous_price_dollars: string
  previous_yes_ask: number
  previous_yes_ask_dollars: string
  previous_yes_bid: number
  previous_yes_bid_dollars: string
  price_level_structure: string
  price_ranges: Array<{ end: string; start: string; step: string }>
  response_price_units: string
  result: string
  rules_primary: string
  rules_secondary: string
  settlement_timer_seconds: number
  status: string
  subtitle: string
  tick_size: number
  ticker: string
  title: string
  updated_time: string
  volume: number
  volume_24h: number
  volume_24h_fp: string
  volume_fp: string
  yes_ask: number
  yes_ask_dollars: string
  yes_bid: number
  yes_bid_dollars: string
  yes_sub_title: string
  image_url?: string // Added for market images from metadata
}

interface Event {
  available_on_brokers: boolean
  category: string
  collateral_return_type: string
  event_ticker: string
  markets: Market[]
  image_url?: string // Added for event images from metadata
}

// Metadata API interfaces
interface MarketMetadata {
  market_ticker: string
  image_url: string
  color_code: string
}

interface EventMetadata {
  image_url: string
  featured_image_url?: string
  market_details: MarketMetadata[]
  settlement_sources?: Array<{ name?: string; url?: string }>
  competition?: string | null
  competition_scope?: string | null
}

/**
 * Fetch metadata for a specific event including image URLs
 */
async function fetchEventMetadata(eventTicker: string): Promise<EventMetadata | null> {
  try {
    const metadataUrl = `${KALSHI_BASE_URL}/events/${encodeURIComponent(eventTicker)}/metadata`
    const response = await fetch(metadataUrl)

    if (!response.ok) {
      console.log("[v0] Metadata fetch failed for", eventTicker, ":", response.status)
      return null
    }

    const metadata: EventMetadata = await response.json()
    return metadata
  } catch (error) {
    console.log("[v0] Error fetching metadata for", eventTicker, ":", error)
    return null
  }
}

export async function fetchKalshiEvents() {
  console.log("[v0] Starting Kalshi events fetch")
  const allEvents: Event[] = []

  // Iterate through each category and tags
  for (const [category, tags] of Object.entries(CATEGORY_TAGS)) {
    console.log("[v0] Fetching series for category:", category, "tags:", tags)

    try {
      // Fetch series for this category and tags
      const seriesUrl = `${KALSHI_BASE_URL}/series?category=${encodeURIComponent(
        category
      )}&tags=${encodeURIComponent(tags)}&include_product_metadata=true&include_volume=true`

      const seriesResponse = await fetch(seriesUrl)

      if (!seriesResponse.ok) {
        console.log("[v0] Series fetch failed:", seriesResponse.status)
        continue
      }

      const seriesData = await seriesResponse.json()
      const series: Series[] = seriesData.series || []

      console.log("[v0] Found", series.length, "series for", category)

      // For each series, fetch events
      for (const seriesItem of series) {
        const seriesTicker = seriesItem.ticker
        console.log("[v0] Fetching events for series:", seriesTicker)

        try {
          const eventsUrl = `${KALSHI_BASE_URL}/events?limit=200&series_ticker=${encodeURIComponent(
            seriesTicker
          )}&with_nested_markets=true&with_milestones=true`

          const eventsResponse = await fetch(eventsUrl)

          if (!eventsResponse.ok) {
            console.log("[v0] Events fetch failed for", seriesTicker, ":", eventsResponse.status)
            continue
          }

          const eventsData = await eventsResponse.json()
          const events: Event[] = eventsData.events || []

          console.log("[v0] Found", events.length, "events for series", seriesTicker)

          // Fetch metadata for each event to get image URLs
          for (const event of events) {
            const metadata = await fetchEventMetadata(event.event_ticker)

            if (metadata) {
              // Add event-level image
              event.image_url = metadata.image_url

              // Map market images from metadata to markets
              // Note: Only use market images if they're NOT generic fallback icons
              // Generic fallbacks are at: kalshi-fallback-images.s3.amazonaws.com/structured_icons/
              if (metadata.market_details && event.markets) {
                const imageMap = new Map<string, string>()
                for (const marketDetail of metadata.market_details) {
                  // Only use market image if it's not a generic fallback icon
                  const isGenericFallback = marketDetail.image_url.includes('kalshi-fallback-images')
                  if (!isGenericFallback && marketDetail.image_url) {
                    imageMap.set(marketDetail.market_ticker, marketDetail.image_url)
                  }
                }

                // Enrich markets with their image URLs (only non-generic ones)
                for (const market of event.markets) {
                  const imageUrl = imageMap.get(market.ticker)
                  if (imageUrl) {
                    market.image_url = imageUrl
                  }
                }
              }
            }
          }

          // Add all events to the aggregate array
          allEvents.push(...events)
        } catch (error) {
          console.log("[v0] Error fetching events for series", seriesTicker, ":", error)
        }
      }
    } catch (error) {
      console.log("[v0] Error fetching series for category", category, ":", error)
    }
  }

  console.log("[v0] Total events fetched:", allEvents.length)
  return allEvents
}

// ============================================================================
// AUTHENTICATED API FUNCTIONS (Require Kalshi API Keys)
// ============================================================================

// Balance Types - Raw API Response
interface KalshiBalanceResponse {
  balance: number // Balance in cents
  portfolio_value: number // Portfolio value in cents
  updated_ts: number // Unix timestamp
}

// Balance Types - Our transformed response
export interface BalanceResponse {
  balance: number // Balance in cents
  balance_dollars: string // Balance in dollars (calculated)
  portfolio_value: number // Portfolio value in cents
  portfolio_value_dollars: string // Portfolio value in dollars (calculated)
  updated_ts: number // Unix timestamp
}

// Position Types
export interface Position {
  event_ticker: string
  fees_paid: number
  fees_paid_dollars: string
  market_ticker: string
  position: number // Number of contracts
  position_fp: string // Fixed-point position
  realized_pnl: number
  realized_pnl_dollars: string
  resting_order_count: number
  total_cost: number
  total_cost_dollars: string
}

export interface PositionsResponse {
  cursor: string
  market_positions: Position[]
}

// Order Types
export type OrderType = 'limit' | 'market'
export type OrderSide = 'yes' | 'no'
export type OrderAction = 'buy' | 'sell'
export type TimeInForce = 'fill_or_kill' | 'good_till_canceled' | 'immediate_or_cancel'
export type OrderStatus =
  | 'pending'
  | 'open'
  | 'filled'
  | 'canceled'
  | 'expired'
  | 'rejected'

export interface Order {
  order_id: string
  client_order_id?: string
  user_id: string
  ticker: string
  side: OrderSide
  action: OrderAction
  type: OrderType
  status: OrderStatus
  yes_price?: number
  no_price?: number
  yes_price_dollars?: string
  no_price_dollars?: string
  created_time: string
  expiration_time?: string
  last_update_time: string
  initial_count: number
  initial_count_fp: string
  fill_count: number
  fill_count_fp: string
  remaining_count: number
  remaining_count_fp: string
  taker_fill_cost: number
  taker_fill_cost_dollars: string
  maker_fill_cost: number
  maker_fill_cost_dollars: string
  taker_fees: number
  taker_fees_dollars: string
  maker_fees: number
  maker_fees_dollars: string
  place_count?: number
  place_count_fp?: string
  decrease_count?: number
  decrease_count_fp?: string
  fcc_cancel_count?: number
  fcc_cancel_count_fp?: string
  time_in_force?: TimeInForce
  post_only?: boolean
  reduce_only?: boolean
  close_cancel_count?: number
  close_cancel_count_fp?: string
}

export interface CreateOrderRequest {
  ticker: string
  side: OrderSide
  action: OrderAction
  client_order_id?: string
  count?: number
  count_fp?: string
  type?: OrderType
  yes_price?: number
  no_price?: number
  yes_price_dollars?: string
  no_price_dollars?: string
  expiration_ts?: number
  time_in_force?: TimeInForce
  buy_max_cost?: number
  post_only?: boolean
  reduce_only?: boolean
  sell_position_floor?: number
  self_trade_prevention_type?: 'taker_at_cross' | 'maker'
  order_group_id?: string
  cancel_order_on_pause?: boolean
  subaccount?: number
}

export interface CreateOrderResponse {
  order: Order
}

export interface OrdersResponse {
  cursor?: string
  orders: Order[]
}

/**
 * Get user's portfolio balance
 * Requires authentication
 * @param subaccount - Subaccount number (0-32), defaults to 0
 */
export async function getBalance(subaccount: number = 0): Promise<BalanceResponse> {
  const path = `/portfolio/balance?subaccount=${subaccount}`
  const response = await authenticatedKalshiRequest<KalshiBalanceResponse>('GET', path)

  // Transform response to include dollar amounts
  return {
    balance: response.balance,
    balance_dollars: (response.balance / 100).toFixed(2),
    portfolio_value: response.portfolio_value,
    portfolio_value_dollars: (response.portfolio_value / 100).toFixed(2),
    updated_ts: response.updated_ts,
  }
}

/**
 * Get user's market positions
 * Requires authentication
 */
export async function getPositions(
  limit: number = 100,
  cursor?: string
): Promise<PositionsResponse> {
  let path = `/portfolio/positions?limit=${limit}`
  if (cursor) {
    path += `&cursor=${cursor}`
  }
  return authenticatedKalshiRequest<PositionsResponse>('GET', path)
}

/**
 * Create a new order
 * Requires authentication
 */
export async function createOrder(
  orderRequest: CreateOrderRequest
): Promise<CreateOrderResponse> {
  return authenticatedKalshiRequest<CreateOrderResponse>(
    'POST',
    '/portfolio/orders',
    orderRequest
  )
}

/**
 * Get order history
 * Requires authentication
 */
export async function getOrders(
  limit: number = 100,
  cursor?: string,
  ticker?: string
): Promise<OrdersResponse> {
  let path = `/portfolio/orders?limit=${limit}`
  if (cursor) {
    path += `&cursor=${cursor}`
  }
  if (ticker) {
    path += `&ticker=${ticker}`
  }
  return authenticatedKalshiRequest<OrdersResponse>('GET', path)
}

/**
 * Get a specific order by ID
 * Requires authentication
 */
export async function getOrder(orderId: string): Promise<{ order: Order }> {
  return authenticatedKalshiRequest<{ order: Order }>('GET', `/portfolio/orders/${orderId}`)
}

/**
 * Cancel an order
 * Requires authentication
 */
export async function cancelOrder(orderId: string): Promise<{ order: Order }> {
  return authenticatedKalshiRequest<{ order: Order }>('DELETE', `/portfolio/orders/${orderId}`)
}
