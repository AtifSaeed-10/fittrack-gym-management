import { CalendarCheck, Repeat, Users, Wallet } from 'lucide-react'
import StatCard from '../components/ui/StatCard'
import RevenueChart from '../components/dashboard/RevenueChart'
import RecentPayments from '../components/dashboard/RecentPayments'
import RecentActivity from '../components/dashboard/RecentActivity'
import { recentActivity, recentPayments, revenueData, stats } from '../data/mockData'
import { formatCurrency, formatNumber } from '../lib/format'

const statIcons = {
  members: Users,
  subscriptions: Repeat,
  revenue: Wallet,
  attendance: CalendarCheck,
}

const today = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

const displayValue = (stat) =>
  stat.key === 'revenue' ? formatCurrency(stat.value) : formatNumber(stat.value)

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Welcome back, Sarah</h2>
        <p className="mt-1 text-sm text-navy-500">{today}. Here is how the gym is doing today.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key figures">
        {stats.map((stat) => (
          <StatCard
            key={stat.key}
            label={stat.label}
            value={displayValue(stat)}
            icon={statIcons[stat.key]}
            change={stat.change}
            changeLabel={stat.changeLabel}
          />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="flex xl:col-span-2 [&>*]:flex-1">
          <RevenueChart data={revenueData} />
        </div>
        <RecentActivity items={recentActivity} />
      </section>

      <RecentPayments payments={recentPayments} />
    </div>
  )
}
