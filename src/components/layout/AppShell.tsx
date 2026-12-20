import * as React from 'react'
import { Outlet } from 'react-router-dom'
import { DesktopSidebar, MobileSidebarDrawer } from './Sidebar'
import { Header } from './Header'

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-canvas text-ink">
      <DesktopSidebar />
      <MobileSidebarDrawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 px-4 py-5 lg:px-6">
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
