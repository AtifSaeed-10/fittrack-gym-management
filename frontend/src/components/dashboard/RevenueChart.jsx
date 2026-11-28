import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardHeader } from '../ui/Card'
import { formatCurrency } from '../../lib/format'

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { label, revenue } = payload[0].payload
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 shadow-card">
      <p className="text-xs text-navy-500">{label}</p>
      <p className="text-sm font-semibold tabular-nums">{formatCurrency(revenue)}</p>
    </div>
  )
}

export default function RevenueChart({ data }) {
  const total = data.reduce((sum, item) => sum + item.revenue, 0)

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Revenue"
        subtitle="Last 12 months"
        action={
          <div className="text-right">
            <p className="text-lg font-bold tabular-nums">{formatCurrency(total)}</p>
            <p className="text-xs text-navy-500">12-month total</p>
          </div>
        }
      />
      {/* The chart fills whatever height the card gets (min 288px). */}
      <div className="relative min-h-72 flex-1">
        <div className="absolute inset-0 px-2 pb-4 pt-6 sm:px-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#e5e9f0" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#62718a', fontSize: 12 }}
                dy={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={48}
                tick={{ fill: '#62718a', fontSize: 12 }}
                tickFormatter={(v) => `$${v / 1000}k`}
                domain={[30000, 'auto']}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: '#cbd5e1', strokeDasharray: 4 }}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#059669"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5, fill: '#059669', stroke: '#fff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  )
}
