'use client'

import { Search, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSession, signOut } from 'next-auth/react'
import { BalanceDisplay } from '@/components/balance-display'
import { usePathname } from 'next/navigation'
import Link from 'next/link'

interface KalshiHeaderProps {
  onSignIn: () => void
}

export function KalshiHeader({ onSignIn }: KalshiHeaderProps) {
  const { data: session, status } = useSession()
  const pathname = usePathname()

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/' })
  }

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U'
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const isActive = (path: string) => {
    return pathname === path
  }
  return (
    <header className="border-b border-border bg-background sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/">
              <h1 className="text-2xl font-bold text-[#E84FBE] cursor-pointer hover:opacity-80 transition-opacity">
                OPEN
              </h1>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link
                href="/"
                className={`transition-colors ${isActive('/')
                    ? 'text-foreground font-semibold'
                    : 'text-foreground/70 hover:text-foreground'
                  }`}
              >
                Markets
              </Link>
              <button className="text-foreground/70 hover:text-foreground transition-colors">
                Ideas
              </button>
              <Link
                href="/portfolio"
                className={`transition-colors ${isActive('/portfolio')
                    ? 'text-foreground font-semibold'
                    : 'text-foreground/70 hover:text-foreground'
                  }`}
              >
                Portfolio
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden lg:block w-[400px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search markets or profiles"
                className="pl-10 bg-muted/50 border-border"
              />
            </div>

            <BalanceDisplay />

            {status === 'loading' ? (
              <div className="h-10 w-20 bg-muted animate-pulse rounded" />
            ) : session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={session.user?.image || undefined} alt={session.user?.name || 'User'} />
                      <AvatarFallback>{getInitials(session.user?.name)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{session.user?.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {session.user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="ghost"
                onClick={onSignIn}
                className="text-foreground hover:text-foreground/80"
              >
                Log in
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
