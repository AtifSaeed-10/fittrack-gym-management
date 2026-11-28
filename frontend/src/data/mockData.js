// Sample data only. Replace with API calls (axios) once the backend is ready.

export const stats = [
  { key: 'members', label: 'Total Members', value: 1248, change: 4.8, changeLabel: 'vs last month' },
  { key: 'subscriptions', label: 'Active Subscriptions', value: 1016, change: 3.1, changeLabel: 'vs last month' },
  { key: 'revenue', label: 'Monthly Revenue', value: 48920, change: 12.4, changeLabel: 'vs last month' },
  { key: 'attendance', label: "Today's Attendance", value: 214, change: -2.3, changeLabel: 'vs yesterday' },
]

export const revenueData = [
  { month: 'Dec', label: 'December 2025', revenue: 38200 },
  { month: 'Jan', label: 'January 2026', revenue: 44100 },
  { month: 'Feb', label: 'February 2026', revenue: 41300 },
  { month: 'Mar', label: 'March 2026', revenue: 39800 },
  { month: 'Apr', label: 'April 2026', revenue: 40900 },
  { month: 'May', label: 'May 2026', revenue: 42600 },
  { month: 'Jun', label: 'June 2026', revenue: 41200 },
  { month: 'Jul', label: 'July 2026', revenue: 43500 },
  { month: 'Aug', label: 'August 2026', revenue: 44800 },
  { month: 'Sep', label: 'September 2026', revenue: 46700 },
  { month: 'Oct', label: 'October 2026', revenue: 45300 },
  { month: 'Nov', label: 'November 2026', revenue: 48920 },
]

export const recentPayments = [
  { id: 1, member: 'Hannah Brooks', plan: 'Premium Monthly', method: 'Card', amount: 89, status: 'Paid', date: '2026-11-29' },
  { id: 2, member: 'Daniel Okafor', plan: 'Standard Monthly', method: 'Cash', amount: 59, status: 'Paid', date: '2026-11-29' },
  { id: 3, member: 'Priya Nair', plan: 'Premium Annual', method: 'Bank transfer', amount: 890, status: 'Paid', date: '2026-11-28' },
  { id: 4, member: 'Marcus Lee', plan: 'Basic Monthly', method: 'Card', amount: 39, status: 'Pending', date: '2026-11-28' },
  { id: 5, member: 'Sofia Alvarez', plan: 'Student Monthly', method: 'Card', amount: 29, status: 'Failed', date: '2026-11-27' },
  { id: 6, member: 'Tomás Ribeiro', plan: 'Premium Monthly', method: 'Card', amount: 89, status: 'Paid', date: '2026-11-27' },
]

export const recentActivity = [
  { id: 1, type: 'checkin', text: 'Hannah Brooks checked in', time: '12 min ago' },
  { id: 2, type: 'member', text: 'Daniel Okafor joined on the Standard plan', time: '38 min ago' },
  { id: 3, type: 'payment', text: 'Payment of $890 received from Priya Nair', time: '1 hr ago' },
  { id: 4, type: 'expiry', text: "Marcus Lee's subscription expires in 3 days", time: '2 hr ago' },
  { id: 5, type: 'trainer', text: 'Elena Vasquez updated the Morning HIIT schedule', time: '3 hr ago' },
  { id: 6, type: 'plan', text: 'Student Monthly price changed to $29', time: 'Yesterday' },
]
