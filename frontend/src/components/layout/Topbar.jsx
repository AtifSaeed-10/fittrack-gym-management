import { useState } from 'react'
import { Bell, LogOut, Menu, Search } from 'lucide-react'
import Avatar from '../ui/Avatar'

export default function Topbar({ title, user, onLogout, onMenuClick }) {
  const [query, setQuery] = useState('')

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
        <label className="relative hidden sm:block">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-navy-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search members, payments..."
            className="h-10 w-64 rounded-lg border border-line bg-surface pl-9 pr-3 text-sm text-navy-900 placeholder:text-navy-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 lg:w-80"
          />
        </label>

        <button
          type="button"
          className="relative rounded-lg p-2.5 text-navy-500 hover:bg-surface hover:text-navy-900"
          aria-label="Notifications"
        >
          <Bell className="size-5" />
          <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-emerald-600 ring-2 ring-white" />
        </button>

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
