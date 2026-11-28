import {
  LayoutDashboard,
  Users,
  Dumbbell,
  BadgeCheck,
  Repeat,
  CreditCard,
  CalendarCheck,
} from 'lucide-react'

export const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Members', path: '/members', icon: Users },
  { label: 'Trainers', path: '/trainers', icon: Dumbbell },
  { label: 'Membership Plans', path: '/plans', icon: BadgeCheck },
  { label: 'Subscriptions', path: '/subscriptions', icon: Repeat },
  { label: 'Payments', path: '/payments', icon: CreditCard },
  { label: 'Attendance', path: '/attendance', icon: CalendarCheck },
]
