import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Card, CardHeader } from '../components/ui/Card'
import { fetchResource, getApiError } from '../lib/api'
import { formatCurrency, formatShortDate } from '../lib/format'

const resourceConfig = {
  members: {
    endpoint: '/members/',
    columns: [
      ['member_id', 'Member ID'],
      ['user_id', 'User ID'],
      ['date_of_birth', 'Date of birth', 'date'],
      ['gender', 'Gender'],
      ['emergency_contact', 'Emergency contact'],
    ],
  },
  trainers: {
    endpoint: '/trainers/',
    columns: [
      ['trainer_id', 'Trainer ID'],
      ['user_id', 'User ID'],
      ['specialization', 'Specialization'],
      ['hire_date', 'Hire date', 'date'],
    ],
  },
  plans: {
    endpoint: '/membership-plans/',
    columns: [
      ['plan_id', 'Plan ID'],
      ['plan_name', 'Plan'],
      ['price', 'Price', 'currency'],
      ['duration_days', 'Duration (days)'],
      ['description', 'Description'],
    ],
  },
  subscriptions: {
    endpoint: '/subscriptions/',
    columns: [
      ['subscription_id', 'Subscription ID'],
      ['member_id', 'Member ID'],
      ['plan_id', 'Plan ID'],
      ['start_date', 'Start date', 'date'],
      ['end_date', 'End date', 'date'],
      ['status', 'Status'],
    ],
  },
  payments: {
    endpoint: '/payments/',
    columns: [
      ['payment_id', 'Payment ID'],
      ['subscription_id', 'Subscription ID'],
      ['amount', 'Amount', 'currency'],
      ['payment_method', 'Method'],
      ['payment_status', 'Status'],
      ['paid_at', 'Paid at', 'datetime'],
    ],
  },
  attendance: {
    endpoint: '/attendance/',
    columns: [
      ['attendance_id', 'Attendance ID'],
      ['member_id', 'Member ID'],
      ['check_in', 'Check in', 'datetime'],
      ['check_out', 'Check out', 'datetime'],
    ],
  },
}

function displayValue(value, type) {
  if (value === null || value === undefined || value === '') return '—'
  if (type === 'currency') return formatCurrency(Number(value))
  if (type === 'date') return formatShortDate(value)
  if (type === 'datetime') return new Date(value).toLocaleString()
  return value
}

export default function ResourcePage({ title, resource }) {
  const config = resourceConfig[resource]
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(Boolean(config))
  const [error, setError] = useState('')

  const loadRows = useCallback(async () => {
    if (!config) return
    try {
      setRows(await fetchResource(config.endpoint))
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setLoading(false)
    }
  }, [config])

  const refreshRows = useCallback(() => {
    setLoading(true)
    setError('')
    loadRows()
  }, [loadRows])

  useEffect(() => {
    if (!config) return undefined
    let active = true
    fetchResource(config.endpoint)
      .then((result) => {
        if (active) setRows(result)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [config])

  if (!config) {
    return (
      <Card className="p-8">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-navy-500">This page is not connected to an API resource.</p>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={`${rows.length} records from the FitTrack API`}
        action={
          <button
            type="button"
            onClick={refreshRows}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium hover:bg-surface disabled:opacity-50"
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      {error && (
        <div role="alert" className="mx-5 mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="p-8 text-center text-sm text-navy-500">Loading {title.toLowerCase()}…</p>
      ) : rows.length === 0 ? (
        <p className="p-8 text-center text-sm text-navy-500">No records found.</p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface text-navy-500">
              <tr>
                {config.columns.map(([, label]) => (
                  <th key={label} className="px-5 py-3 font-medium">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row[config.columns[0][0]] ?? index} className="border-t border-line">
                  {config.columns.map(([key, , type]) => (
                    <td key={key} className="px-5 py-3.5 text-navy-700">
                      {displayValue(row[key], type)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
