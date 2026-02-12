'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'

const categories = [
  'Trending',
  'New',
  'All',
  'Politics',
  'Sports',
  'Culture',
  'Crypto',
  'Climate',
  'Economics',
  'Mentions',
  'Companies',
  'Financials',
  'Tech & Science',
]

export function CategoryNav() {
  const [activeCategory, setActiveCategory] = useState('All')

  return (
    <div className="border-b border-border bg-background sticky top-16 z-40">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`text-sm whitespace-nowrap transition-colors ${
                  activeCategory === category
                    ? 'text-foreground font-medium'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-4">
            <span className="text-sm text-muted-foreground">Alpha</span>
            <Switch />
          </div>
        </div>
      </div>
    </div>
  )
}
