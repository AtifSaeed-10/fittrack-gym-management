import { TrendingDown, TrendingUp } from 'lucide-react'
import { Card } from './Card'

export default function StatCard({ label, value, icon: Icon, change, changeLabel }) {
  const positive = (change ?? 0) >= 0
  const Trend = positive ? TrendingUp : TrendingDown

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-navy-500">{label}</p>
        <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">{value}</p>
      {changeLabel && (
        <p className="mt-2 flex items-center gap-1.5 text-sm">
          {change !== undefined && change !== null && (
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                positive ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              <Trend className="size-4" />
              {Math.abs(change)}%
            </span>
          )}
          <span className="text-navy-500">{changeLabel}</span>
        </p>
      )}
    </Card>
  )
}
