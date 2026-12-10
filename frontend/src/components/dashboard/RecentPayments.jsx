import { Link } from 'react-router-dom'
import { Card, CardHeader } from '../ui/Card'
import Avatar from '../ui/Avatar'
import StatusBadge from '../ui/StatusBadge'
import { formatCurrency, formatShortDate } from '../../lib/format'

export default function RecentPayments({ payments }) {
  return (
    <Card>
      <CardHeader
        title="Recent payments"
        subtitle="Latest transactions across all plans"
        action={
          <Link
            to="/payments"
            className="rounded-md text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            View all
          </Link>
        }
      />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-surface text-navy-500">
            <tr>
              <th className="px-5 py-3 font-medium">Member</th>
              <th className="px-5 py-3 font-medium">Plan</th>
              <th className="px-5 py-3 font-medium">Method</th>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 text-right font-medium">Amount</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.member} className="size-8 text-xs" />
                    <span className="font-medium">{p.member}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-navy-700">{p.plan}</td>
                <td className="px-5 py-3.5 text-navy-700">{p.method}</td>
                <td className="px-5 py-3.5 text-navy-700">
                  {p.date ? formatShortDate(p.date) : '—'}
                </td>
                <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                  {formatCurrency(p.amount)}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={p.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
