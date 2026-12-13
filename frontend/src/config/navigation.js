import {
  BadgeCheck,
  CalendarCheck,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  Repeat,
  UserRound,
  Users,
} from 'lucide-react'

export const adminNavItems = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'Members', path: '/members', icon: Users, resource: 'members' },
  { label: 'Trainers', path: '/trainers', icon: Dumbbell, resource: 'trainers' },
  { label: 'Membership Plans', path: '/plans', icon: BadgeCheck, resource: 'plans' },
  { label: 'Subscriptions', path: '/subscriptions', icon: Repeat, resource: 'subscriptions' },
  { label: 'Payments', path: '/payments', icon: CreditCard, resource: 'payments' },
  { label: 'Attendance', path: '/attendance', icon: CalendarCheck, resource: 'attendance' },
]

export const memberNavItems = [
  { label: 'My dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Trainers', path: '/trainers', icon: Dumbbell },
  { label: 'Membership plans', path: '/plans', icon: BadgeCheck },
  { label: 'My membership', path: '/membership', icon: UserRound },
]

export const trainerNavItems = [
  { label: 'My profile', path: '/', icon: UserRound },
]

export function getNavigationForRole(role) {
  if (role === 'admin') return adminNavItems
  if (role === 'trainer') return trainerNavItems
  return memberNavItems
}
