import { Clock, CreditCard, Dumbbell, LogIn, Tag, UserPlus } from 'lucide-react'
import { Card, CardHeader } from '../ui/Card'

const icons = {
  checkin: LogIn,
  member: UserPlus,
  payment: CreditCard,
  expiry: Clock,
  trainer: Dumbbell,
  plan: Tag,
}

export default function RecentActivity({ items }) {
  return (
    <Card>
      <CardHeader title="Recent activity" subtitle="What's happening at the gym" />
      <ul className="px-5 pb-3 pt-4">
        {items.map((item) => {
          const Icon = icons[item.type] ?? Clock
          return (
            <li key={item.id} className="flex gap-3 border-t border-line py-3 first:border-t-0 first:pt-0">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface text-navy-500">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm text-navy-900">{item.text}</p>
                <p className="mt-0.5 text-xs text-navy-500">{item.time}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
