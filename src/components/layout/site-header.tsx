import { LogOut, Menu, Search } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Logo } from '@/components/brand/logo'
import { Container } from '@/components/common/container'
import { DashboardNav } from '@/components/layout/workspace-nav'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { siteConfig, workspaceHomePath, type NavItem } from '@/config/site'
import { workspaceRoleCopy } from '@/config/workspace'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/auth-provider'
import { useUiStore } from '@/stores/ui-store'

function DesktopNavLink({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.href}
      end={item.href === '/' || item.end}
      className={({ isActive }) =>
        cn(
          'rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
          isActive
            ? 'bg-primary text-primary-foreground shadow-soft'
            : 'text-muted-foreground hover:bg-brand-sky/70 hover:text-brand-ink',
        )
      }
    >
      {item.label}
    </NavLink>
  )
}

export function SiteHeader() {
  const location = useLocation()
  const navigate = useNavigate()
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)
  const { status, isEmailVerified, signOut, role } = useAuth()
  const signedIn = status === 'authenticated'
  const authLoading = status === 'loading'
  const dashboardHref = workspaceHomePath(role)
  const accountHref = isEmailVerified ? dashboardHref : '/verify-email'
  const workspaceRole = signedIn ? role : null
  const workspaceCopy = workspaceRole ? workspaceRoleCopy[workspaceRole] : null
  const navItems: readonly NavItem[] = signedIn || authLoading ? [] : siteConfig.nav
  const desktopNavLabel = 'Primary navigation'
  const workspaceSearch =
    signedIn && role === 'student'
      ? {
          id: 'workspace-tutor-search',
          name: 'tutor-search',
          label: 'Search tutors by name or subject',
          placeholder: 'Search tutors by name or subject',
          href: (query: string) =>
            query ? `/student/find-tutors?q=${encodeURIComponent(query)}` : '/student/find-tutors',
        }
      : signedIn && role === 'tutor'
        ? {
            id: 'workspace-student-search',
            name: 'student-search',
            label: 'Search your students by name',
            placeholder: 'Search your students by name',
            href: (query: string) =>
              query ? `/tutor/students?q=${encodeURIComponent(query)}` : '/tutor/students',
          }
        : signedIn && role === 'admin'
          ? {
              id: 'workspace-user-search',
              name: 'user-search',
              label: 'Search user accounts by name or email',
              placeholder: 'Search users by name or email',
              href: (query: string) =>
                query ? `/admin/users?q=${encodeURIComponent(query)}` : '/admin/users',
            }
          : null

  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname, setMobileNavOpen])

  async function handleSignOut() {
    setMobileNavOpen(false)
    try {
      await signOut()
    } catch {
      toast.error('Could not sign out. Refresh the page and try again.')
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-brand-paper">
      <Container className="max-w-none px-3 sm:px-4">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link
            to={signedIn ? accountHref : '/'}
            aria-label={signedIn ? 'TutorConnect dashboard' : 'TutorConnect home'}
            className="rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <Logo />
          </Link>

          {workspaceSearch ? (
            <form
              className="mx-auto flex max-w-xl min-w-0 flex-1 items-center gap-2"
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                const formData = new FormData(event.currentTarget)
                const query = String(formData.get(workspaceSearch.name) ?? '').trim()
                navigate(workspaceSearch.href(query))
              }}
            >
              <label className="sr-only" htmlFor={workspaceSearch.id}>
                {workspaceSearch.label}
              </label>
              <input
                id={workspaceSearch.id}
                name={workspaceSearch.name}
                type="search"
                placeholder={workspaceSearch.placeholder}
                className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-white px-3 text-sm text-brand-ink transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30"
              />
              <Button
                type="submit"
                variant="default"
                size="icon"
                aria-label={workspaceSearch.label}
              >
                <Search aria-hidden="true" />
              </Button>
            </form>
          ) : (
            <nav className="hidden items-center gap-1 lg:flex" aria-label={desktopNavLabel}>
              {navItems.map((item) => (
                <DesktopNavLink key={item.href} item={item} />
              ))}
            </nav>
          )}

          <div className="hidden items-center gap-2 lg:flex">
            {authLoading ? null : signedIn ? (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to={accountHref}>Dashboard</Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSignOut()}
                >
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild variant="default" size="sm">
                  <Link to="/register">Create account</Link>
                </Button>
              </>
            )}
          </div>

          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>

            <SheetContent
              className="w-[min(88vw,24rem)]"
              onOpenAutoFocus={(event) => {
                event.preventDefault()
                const content = event.currentTarget as HTMLElement
                const firstNavigationLink = content.querySelector<HTMLElement>('nav a')
                const closeButton = content.querySelector<HTMLElement>('button')
                if (firstNavigationLink) firstNavigationLink.focus()
                else closeButton?.focus()
              }}
            >
              <SheetHeader className="pr-14">
                <SheetTitle>{workspaceCopy ? workspaceCopy.label : <Logo />}</SheetTitle>
                <SheetDescription>
                  {workspaceCopy
                    ? workspaceCopy.description
                    : signedIn
                      ? 'Your TutorConnect workspace'
                      : 'Explore TutorConnect'}
                </SheetDescription>
              </SheetHeader>

              {workspaceRole ? (
                <div className="flex-1 overflow-y-auto px-3 pb-2">
                  <DashboardNav
                    role={workspaceRole}
                    onNavigate={() => setMobileNavOpen(false)}
                  />
                </div>
              ) : (
                <nav className="flex flex-col px-4" aria-label="Mobile navigation">
                  {navItems.map((item) => (
                    <NavLink
                      key={item.href}
                      to={item.href}
                      end={item.href === '/' || item.end}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between border-b py-4 font-display text-lg font-semibold tracking-tight transition-colors',
                          isActive
                            ? 'text-brand-aqua border-brand-aqua'
                            : 'text-brand-ink hover:text-brand-ocean border-border/70',
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </nav>
              )}

              <SheetFooter>
                {authLoading ? null : signedIn ? (
                  <>
                    <Button asChild variant="default" size="lg" className="w-full">
                      <Link to={accountHref} onClick={() => setMobileNavOpen(false)}>
                        Dashboard
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      className="w-full"
                      onClick={() => void handleSignOut()}
                    >
                      <LogOut aria-hidden="true" />
                      Log out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="default" size="lg" className="w-full">
                      <Link to="/register" onClick={() => setMobileNavOpen(false)}>
                        Create account
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="lg" className="w-full">
                      <Link to="/login" onClick={() => setMobileNavOpen(false)}>
                        Log in
                      </Link>
                    </Button>
                  </>
                )}
                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                  {isSupabaseConfigured
                    ? 'Secure accounts powered by Supabase Auth.'
                    : 'Authentication backend not configured in this build.'}
                </p>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  )
}
