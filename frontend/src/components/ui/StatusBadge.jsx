const styles = {
  Paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  assigned: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  Failed: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  failed: 'bg-rose-50 text-rose-700 ring-rose-600/15',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[status] ?? 'bg-surface text-navy-500 ring-line'
      }`}
    >
      {status}
    </span>
  )
}
