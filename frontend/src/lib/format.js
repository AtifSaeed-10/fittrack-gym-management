const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'PKR',
  maximumFractionDigits: 2,
})

export const formatCurrency = (value) => currency.format(value)

export const formatNumber = (value) => value.toLocaleString('en-US')

export const formatShortDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
