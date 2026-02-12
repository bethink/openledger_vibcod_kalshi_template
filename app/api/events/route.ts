import { NextResponse } from 'next/server'
import { fetchKalshiEvents } from '@/lib/kalshi'

export async function GET() {
  try {
    console.log("[v0] API /api/events called")
    
    // Fetch all events using the utility function
    const events = await fetchKalshiEvents()
    
    console.log("[v0] Returning", events.length, "events")
    
    // Return all events
    return NextResponse.json({ events, count: events.length })
  } catch (error) {
    console.error("[v0] Error in /api/events:", error)
    return NextResponse.json(
      { error: 'Failed to fetch events', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
