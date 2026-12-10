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
  { label: 'Members', path: '/members', icon: Users, resource: 'members' },
  { label: 'Trainers', path: '/trainers', icon: Dumbbell, resource: 'trainers' },
  { label: 'Membership Plans', path: '/plans', icon: BadgeCheck, resource: 'plans' },
  { label: 'Subscriptions', path: '/subscriptions', icon: Repeat, resource: 'subscriptions' },
  { label: 'Payments', path: '/payments', icon: CreditCard, resource: 'payments' },
  { label: 'Attendance', path: '/attendance', icon: CalendarCheck, resource: 'attendance' },
]
