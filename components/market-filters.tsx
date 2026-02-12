'use client'

import { ChevronDown, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function MarketFilters() {
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="outline"
        size="sm"
        className="bg-background border-border text-foreground hover:bg-muted"
      >
        Trending <ChevronDown className="ml-2 h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="bg-background border-border text-foreground hover:bg-muted"
      >
        Frequency <ChevronDown className="ml-2 h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="bg-background border-border text-foreground hover:bg-muted"
      >
        Open markets <ChevronDown className="ml-2 h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="bg-background border-border text-foreground hover:bg-muted"
      >
        <ArrowUpDown className="h-4 w-4" />
      </Button>
    </div>
  )
}
