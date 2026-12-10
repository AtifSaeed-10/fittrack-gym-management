import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarCheck, RefreshCw, Repeat, Users, Wallet } from 'lucide-react'
import StatCard from '../components/ui/StatCard'
import RevenueChart from '../components/dashboard/RevenueChart'
import RecentPayments from '../components/dashboard/RecentPayments'
import RecentActivity from '../components/dashboard/RecentActivity'
import { formatCurrency, formatNumber } from '../lib/format'
import { fetchResource, getApiError } from '../lib/api'

const statIcons = {
  members: Users,
  subscriptions: Repeat,
  revenue: Wallet,
  attendance: CalendarCheck,
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function dateLabel(date) {
  return date.toLocaleDateString('en-US', { month: 'short' })
}

function relativeTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleString()
}

function fetchDashboardData() {
  return Promise.all([
    fetchResource('/members/'),
    fetchResource('/subscriptions/'),
    fetchResource('/payments/'),
    fetchResource('/attendance/'),
  ]).then(([members, subscriptions, payments, attendance]) => ({
    members,
    subscriptions,
    payments,
    attendance,
    asOf: Date.now(),
  }))
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    try {
      setData(await fetchDashboardData())
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshDashboard = useCallback(() => {
    setLoading(true)
    setError('')
    loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    let active = true
    fetchDashboardData()
      .then((result) => {
        if (active) setData(result)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const dashboard = useMemo(() => {
    if (!data) return null

    const now = new Date(data.asOf)
    const currentMonth = monthKey(now)
    const today = now.toDateString()
    const completedPayments = data.payments.filter(
      (payment) => payment.payment_status === 'completed' && payment.paid_at,
    )
    const monthlyRevenue = completedPayments
      .filter((payment) => monthKey(new Date(payment.paid_at)) === currentMonth)
      .reduce((sum, payment) => sum + Number(payment.amount), 0)
    const todayAttendance = data.attendance.filter(
      (entry) => new Date(entry.check_in).toDateString() === today,
    ).length

    const months = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1)
      return {
        key: monthKey(date),
        month: dateLabel(date),
        label: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        revenue: 0,
      }
    })
    const revenueByMonth = new Map(months.map((month) => [month.key, month]))
    completedPayments.forEach((payment) => {
      const month = revenueByMonth.get(monthKey(new Date(payment.paid_at)))
      if (month) month.revenue += Number(payment.amount)
    })

    const activeSubscriptions = data.subscriptions.filter(
      (subscription) => subscription.status === 'active',
    ).length
    const memberById = new Map(data.members.map((member) => [member.member_id, member]))
    const subscriptionById = new Map(
      data.subscriptions.map((subscription) => [subscription.subscription_id, subscription]),
    )

    const recentPayments = [...data.payments]
      .sort((left, right) => new Date(right.paid_at || 0) - new Date(left.paid_at || 0))
      .slice(0, 6)
      .map((payment) => {
        const subscription = subscriptionById.get(payment.subscription_id)
        const member = memberById.get(subscription?.member_id)
        return {
          id: payment.payment_id,
          member: member ? `Member #${member.member_id}` : 'Unknown member',
          plan: subscription ? `Plan #${subscription.plan_id}` : 'Unknown plan',
          method: payment.payment_method,
          amount: Number(payment.amount),
          status: payment.payment_status,
          date: payment.paid_at,
        }
      })

    const activity = [
      ...data.attendance.map((entry) => ({
        id: `attendance-${entry.attendance_id}`,
        type: 'checkin',
        text: `Member #${entry.member_id} checked in`,
        date: entry.check_in,
      })),
      ...completedPayments.map((payment) => ({
        id: `payment-${payment.payment_id}`,
        type: 'payment',
        text: `Payment received for subscription #${payment.subscription_id}`,
        date: payment.paid_at,
      })),
    ]
      .sort((left, right) => new Date(right.date) - new Date(left.date))
      .slice(0, 6)
      .map((item) => ({ ...item, time: relativeTime(item.date) }))

    return {
      stats: [
        { key: 'members', label: 'Total Members', value: data.members.length },
        { key: 'subscriptions', label: 'Active Subscriptions', value: activeSubscriptions },
        { key: 'revenue', label: 'Revenue This Month', value: monthlyRevenue },
        { key: 'attendance', label: "Today's Check-ins", value: todayAttendance },
      ],
      revenueData: months,
      recentPayments,
      activity,
    }
  }, [data])

  const todayLabel = new Date(data?.asOf ?? 0).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  if (loading && !data) {
    return <p className="py-12 text-center text-sm text-navy-500">Loading live dashboard data…</p>
  }

  if (error && !data) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
        <p className="font-semibold">Could not load dashboard data</p>
        <p className="mt-1 text-sm">{error}</p>
        <button
          type="button"
          onClick={refreshDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold"
        >
          <RefreshCw className="size-4" /> Try again
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">FitTrack overview</h2>
          <p className="mt-1 text-sm text-navy-500">{todayLabel}. Live figures from the backend.</p>
        </div>
        <button
          type="button"
          onClick={refreshDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium hover:bg-surface disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key figures">
        {dashboard.stats.map((stat) => (
          <StatCard
            key={stat.key}
            label={stat.label}
            value={stat.key === 'revenue' ? formatCurrency(stat.value) : formatNumber(stat.value)}
            icon={statIcons[stat.key]}
            changeLabel="Live from API"
          />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="flex xl:col-span-2 [&>*]:flex-1">
          <RevenueChart data={dashboard.revenueData} />
        </div>
        <RecentActivity items={dashboard.activity} />
      </section>

      <RecentPayments payments={dashboard.recentPayments} />
    </div>
  )
}
