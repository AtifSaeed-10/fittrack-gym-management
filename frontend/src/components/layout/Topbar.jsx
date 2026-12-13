import { LogOut, Menu } from 'lucide-react'
import Avatar from '../ui/Avatar'

export default function Topbar({ title, user, onLogout, onMenuClick }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        className="rounded-md p-2 text-navy-700 hover:bg-surface lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>

      <h1 className="truncate text-lg font-semibold">{title}</h1>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2">
          <Avatar name={user.full_name} className="size-9 text-sm" />
          <span className="hidden text-left md:block">
            <span className="block text-sm font-semibold leading-tight">{user.full_name}</span>
            <span className="block text-xs capitalize text-navy-500">{user.role}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-navy-700 hover:bg-surface"
          aria-label="Sign out"
        >
          <LogOut className="size-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  )
}
