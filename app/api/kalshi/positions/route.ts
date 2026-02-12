import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getPositions, PositionsResponse } from '@/lib/kalshi'
import { validateKalshiCredentials } from '@/lib/kalshi-auth'

/**
 * GET /api/kalshi/positions
 * Fetch user's market positions
 * Requires authentication
 *
 * Query params:
 * - limit: number of positions to fetch (default: 100)
 * - cursor: pagination cursor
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
      console.error('[Positions API] Credentials validation failed:', credentialsCheck.error)
      return NextResponse.json(
        { error: 'Kalshi API not configured', details: credentialsCheck.error },
        { status: 500 }
      )
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '100')
    const cursor = searchParams.get('cursor') || undefined

    // Fetch positions from Kalshi
    const positions: PositionsResponse = await getPositions(limit, cursor)

    return NextResponse.json(positions)
  } catch (error: any) {
    console.error('[Positions API] Error fetching positions:', error)

    // Provide helpful error messages
    let errorMessage = error.message || 'Failed to fetch positions'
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

    return NextResponse.json(
      { error: 'Failed to fetch positions', message: errorMessage },
      { status }
    )
  }
}
