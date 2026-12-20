import * as React from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { DesktopSidebar, MobileSidebarDrawer } from './Sidebar'
import { Header } from './Header'
import { cn } from '@/lib/utils'

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const location = useLocation()
  const isFullBleed = location.pathname.startsWith('/live-map')

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-canvas text-ink">
      <DesktopSidebar />
      <MobileSidebarDrawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main
          className={cn(
            'flex-1 min-w-0',
            isFullBleed ? 'flex flex-col p-0' : 'px-4 py-5 lg:px-6'
          )}
        >
          {isFullBleed ? (
            <Outlet />
          ) : (
            <div className="mx-auto w-full max-w-[1440px]">
              <Outlet />
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
