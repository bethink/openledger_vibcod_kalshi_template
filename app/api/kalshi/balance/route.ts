import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getBalance, BalanceResponse } from '@/lib/kalshi'
import { validateKalshiCredentials } from '@/lib/kalshi-auth'

/**
 * GET /api/kalshi/balance
 * Fetch user's Kalshi portfolio balance
 * Requires authentication
 */
export async function GET() {
  try {
    // Check if user is authenticated via NextAuth
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Validate Kalshi API credentials are configured
    const credentialsCheck = validateKalshiCredentials()
    if (!credentialsCheck.valid) {
      console.error('[Balance API] Credentials validation failed:', credentialsCheck.error)
      return NextResponse.json(
        { error: 'Kalshi API not configured', details: credentialsCheck.error },
        { status: 500 }
      )
    }

    // Fetch balance from Kalshi
    const balance: BalanceResponse = await getBalance()

    // Debug logging
    console.log('[Balance API] SUCCESS - Balance fetched:', JSON.stringify(balance, null, 2))
    console.log('[Balance API] Balance in cents:', balance.balance)
    console.log('[Balance API] Balance in dollars:', balance.balance_dollars)

    return NextResponse.json(balance)
  } catch (error: any) {
    console.error('[Balance API] Error fetching balance:', error)

    // Provide helpful error messages
    let errorMessage = error.message || 'Failed to fetch balance'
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

    return NextResponse.json({ error: 'Failed to fetch balance', message: errorMessage }, { status })
  }
}
