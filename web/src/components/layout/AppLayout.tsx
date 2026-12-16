import { NavLink, Outlet } from 'react-router'

export default function AppLayout() {
  return (
    <div className="min-h-svh">
      <header className="border-b">
        <nav className="mx-auto flex max-w-5xl gap-4 p-4">
          <NavLink to="/" className="font-semibold">
            TaskFlow
          </NavLink>
        </nav>
      </header>
      <Outlet />
    </div>
  )
}
