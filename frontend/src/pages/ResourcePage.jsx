import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, RefreshCw, Search, X } from 'lucide-react'
import { Card, CardHeader } from '../components/ui/Card'
import { createResource, fetchResource, getApiError, updateResource } from '../lib/api'
import { formatCurrency, formatShortDate } from '../lib/format'

const resourceConfig = {
  members: {
    endpoint: '/members/',
    createEndpoint: '/members/accounts',
    readEndpoint: '/members/',
    idField: 'member_id',
    columns: [
      ['member_id', 'Member ID'],
      ['full_name', 'Name'],
      ['email', 'Email'],
      ['trainer_id', 'Trainer ID'],
      ['trainer_status', 'Trainer status'],
      ['date_of_birth', 'Date of birth', 'date'],
      ['gender', 'Gender'],
      ['emergency_contact', 'Emergency contact'],
    ],
    fields: [
      { name: 'full_name', label: 'Full name', type: 'text', required: true, createOnly: true },
      { name: 'email', label: 'Email', type: 'email', required: true, createOnly: true },
      { name: 'password', label: 'Temporary password (8+ characters)', type: 'password', required: true, createOnly: true },
      { name: 'date_of_birth', label: 'Date of birth', type: 'date' },
      { name: 'gender', label: 'Gender', type: 'text' },
      { name: 'emergency_contact', label: 'Emergency contact', type: 'tel' },
      { name: 'trainer_id', label: 'Trainer ID', type: 'number', editOnly: true },
      { name: 'trainer_status', label: 'Trainer request status', type: 'select', options: ['none', 'pending', 'assigned', 'declined'], editOnly: true },
    ],
    formNote: 'This creates a member login and profile. Share the temporary password securely.',
  },
  trainers: {
    endpoint: '/trainers/',
    createEndpoint: '/trainers/accounts',
    readEndpoint: '/trainers/directory',
    idField: 'trainer_id',
    columns: [
      ['trainer_id', 'Trainer ID'],
      ['full_name', 'Name'],
      ['specialization', 'Specialization'],
      ['hire_date', 'Hire date', 'date'],
    ],
    fields: [
      { name: 'full_name', label: 'Full name', type: 'text', required: true, createOnly: true },
      { name: 'email', label: 'Email', type: 'email', required: true, createOnly: true },
      { name: 'password', label: 'Temporary password (8+ characters)', type: 'password', required: true, createOnly: true },
      { name: 'specialization', label: 'Specialization', type: 'text' },
      { name: 'hire_date', label: 'Hire date', type: 'date' },
    ],
    formNote: 'This creates a trainer login. Share the temporary password with the trainer securely.',
  },
  plans: {
    endpoint: '/membership-plans/',
    idField: 'plan_id',
    columns: [
      ['plan_id', 'Plan ID'],
      ['plan_name', 'Plan'],
      ['price', 'Price', 'currency'],
      ['duration_days', 'Duration (days)'],
      ['description', 'Description'],
    ],
    fields: [
      { name: 'plan_name', label: 'Plan name', type: 'text', required: true },
      { name: 'price', label: 'Price (PKR)', type: 'number', required: true, min: 0.01, step: '0.01' },
      { name: 'duration_days', label: 'Duration in days', type: 'number', required: true, min: 1 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  subscriptions: {
    endpoint: '/subscriptions/',
    idField: 'subscription_id',
    columns: [
      ['subscription_id', 'Subscription ID'],
      ['member_id', 'Member ID'],
      ['plan_id', 'Plan ID'],
      ['start_date', 'Start date', 'date'],
      ['end_date', 'End date', 'date'],
      ['status', 'Status'],
    ],
    fields: [
      { name: 'member_id', label: 'Member ID', type: 'number', required: true, createOnly: true },
      { name: 'plan_id', label: 'Plan ID', type: 'number', required: true },
      { name: 'start_date', label: 'Start date', type: 'date', required: true },
      { name: 'status', label: 'Status', type: 'select', required: true, options: ['active', 'pending', 'expired', 'cancelled'] },
    ],
  },
  payments: {
    endpoint: '/payments/',
    idField: 'payment_id',
    columns: [
      ['payment_id', 'Payment ID'],
      ['subscription_id', 'Subscription ID'],
      ['amount', 'Amount', 'currency'],
      ['payment_method', 'Method'],
      ['payment_status', 'Status'],
      ['paid_at', 'Paid at', 'datetime'],
    ],
    fields: [
      { name: 'subscription_id', label: 'Subscription ID', type: 'number', required: true, createOnly: true },
      { name: 'amount', label: 'Amount (PKR)', type: 'number', required: true, min: 0.01, step: '0.01' },
      { name: 'payment_method', label: 'Payment method', type: 'text', required: true },
      { name: 'payment_status', label: 'Payment status', type: 'select', required: true, options: ['pending', 'completed', 'failed'] },
    ],
  },
  attendance: {
    endpoint: '/attendance/',
    idField: 'attendance_id',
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

function getInitialValues(fields, row) {
  return Object.fromEntries(
    fields.map((field) => [field.name, row?.[field.name] ?? '']),
  )
}

function getFormFields(fields, isEditing) {
  return fields.filter((field) => (
    isEditing ? !field.createOnly : !field.editOnly
  ))
}

export default function ResourcePage({ title, resource }) {
  const config = resourceConfig[resource]
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(Boolean(config))
  const [loadedResource, setLoadedResource] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [values, setValues] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [processingAction, setProcessingAction] = useState(null)

  const loadRows = useCallback(async () => {
    if (!config) return
    setLoading(true)
    try {
      setRows(await fetchResource(config.readEndpoint || config.endpoint))
      setError('')
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setLoading(false)
    }
  }, [config])

  useEffect(() => {
    let active = true
    if (!config) return undefined
    fetchResource(config.readEndpoint || config.endpoint)
      .then((result) => {
        if (active) {
          setRows(result)
          setLoadedResource(resource)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiError(requestError))
          setLoadedResource(resource)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [config, resource])

  const visibleRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return rows
    return rows.filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? '').toLowerCase().includes(normalizedQuery),
      ),
    )
  }, [query, rows])

  if (!config) {
    return (
      <Card className="p-8">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-navy-500">This page is not connected to an API resource.</p>
      </Card>
    )
  }

  function openCreateForm() {
    setEditingRow(null)
    setValues(getInitialValues(getFormFields(config.fields, false), null))
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(row) {
    setEditingRow(row)
    setValues(getInitialValues(getFormFields(config.fields, true), row))
    setFormError('')
    setFormOpen(true)
  }

  async function submitForm(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    const fields = getFormFields(config.fields, Boolean(editingRow))
    const payload = {}
    fields.forEach((field) => {
      const value = values[field.name]
      if (value === '' || value === undefined) return
      payload[field.name] = field.type === 'number' ? Number(value) : value
    })

    try {
      if (editingRow) {
        await updateResource(`${config.endpoint}${editingRow[config.idField]}`, payload)
      } else {
        await createResource(config.createEndpoint || config.endpoint, payload)
      }
      setFormOpen(false)
      setValues({})
      setNotice(`${title.replace(/s$/, '')} ${editingRow ? 'updated' : 'created'} successfully.`)
      await loadRows()
    } catch (requestError) {
      setFormError(getApiError(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function reviewRequest(row, approved) {
    const actionId = `${resource}-${row[config.idField]}`
    setProcessingAction(actionId)
    setError('')
    setNotice('')
    const payload = resource === 'members'
      ? { trainer_status: approved ? 'assigned' : 'declined' }
      : { status: approved ? 'active' : 'cancelled' }

    try {
      await updateResource(`${config.endpoint}${row[config.idField]}`, payload)
      setNotice(approved ? 'Request approved.' : 'Request declined.')
      await loadRows()
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setProcessingAction(null)
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={title}
          subtitle={`${rows.length} records from the FitTrack API`}
          action={
            <div className="flex flex-wrap items-center justify-end gap-2">
              {config.fields && (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  <Plus className="size-4" /> Add
                </button>
              )}
              <button
                type="button"
                onClick={loadRows}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium hover:bg-surface disabled:opacity-50"
              >
                <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          }
        />

        {error && (
          <div role="alert" className="mx-5 mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        {notice && (
          <p role="status" className="mx-5 mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        {formOpen && (
          <form onSubmit={submitForm} className="m-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold">{editingRow ? `Edit ${title.replace(/s$/, '')}` : `Add ${title.replace(/s$/, '')}`}</h3>
                {config.formNote && <p className="mt-1 text-xs text-navy-500">{config.formNote}</p>}
              </div>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Close form">
                <X className="size-5 text-navy-500" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {getFormFields(config.fields, Boolean(editingRow))
                .map((field) => (
                  <label key={field.name} className={`grid gap-1.5 text-sm font-medium ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
                    {field.label}
                    {field.type === 'select' ? (
                      <select
                        required={field.required}
                        value={values[field.name] ?? ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                        className="h-10 rounded-lg border border-line bg-white px-3 font-normal"
                      >
                        <option value="">Select…</option>
                        {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        value={values[field.name] ?? ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                        rows={3}
                        className="rounded-lg border border-line bg-white px-3 py-2 font-normal"
                      />
                    ) : (
                      <input
                        type={field.type}
                        required={field.required}
                        min={field.min}
                        step={field.step}
                        value={values[field.name] ?? ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                        className="h-10 rounded-lg border border-line bg-white px-3 font-normal"
                      />
                    )}
                  </label>
                ))}
            </div>
            {formError && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{formError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {saving ? 'Saving…' : editingRow ? 'Save changes' : 'Create'}
              </button>
            </div>
          </form>
        )}

        <div className="mx-5 mt-5 flex flex-wrap items-center justify-between gap-3">
          <label className="relative w-full sm:max-w-xs">
            <span className="sr-only">Search {title.toLowerCase()}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-navy-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${title.toLowerCase()}…`}
              className="h-10 w-full rounded-lg border border-line pl-9 pr-3 text-sm"
            />
          </label>
          {!config.fields && <p className="text-xs text-navy-500">Attendance records are read-only in the API.</p>}
        </div>

        {loading || loadedResource !== resource ? (
          <p className="p-8 text-center text-sm text-navy-500">Loading {title.toLowerCase()}…</p>
        ) : visibleRows.length === 0 ? (
          <p className="p-8 text-center text-sm text-navy-500">
            {rows.length ? 'No matching records.' : 'No records found.'}
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-surface text-navy-500">
                <tr>
                  {config.columns.map(([, label]) => (
                    <th key={label} className="px-5 py-3 font-medium">{label}</th>
                  ))}
                  {config.fields && <th className="px-5 py-3 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, index) => (
                  <tr key={row[config.idField] ?? index} className="border-t border-line">
                    {config.columns.map(([key, , type]) => (
                      <td key={key} className="px-5 py-3.5 text-navy-700">
                        {displayValue(row[key], type)}
                      </td>
                    ))}
                    {config.fields && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex flex-wrap justify-end gap-3">
                          {resource === 'members' && row.trainer_status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(processingAction)}
                                onClick={() => reviewRequest(row, true)}
                                className="font-semibold text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                              >
                                {processingAction === `members-${row[config.idField]}` ? 'Saving…' : 'Approve trainer'}
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(processingAction)}
                                onClick={() => reviewRequest(row, false)}
                                className="font-semibold text-rose-700 hover:text-rose-900 disabled:opacity-50"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {resource === 'subscriptions' && row.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(processingAction)}
                                onClick={() => reviewRequest(row, true)}
                                className="font-semibold text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                              >
                                {processingAction === `subscriptions-${row[config.idField]}` ? 'Saving…' : 'Approve'}
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(processingAction)}
                                onClick={() => reviewRequest(row, false)}
                                className="font-semibold text-rose-700 hover:text-rose-900 disabled:opacity-50"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditForm(row)}
                            className="font-semibold text-emerald-700 hover:text-emerald-900"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="px-5 pb-5 pt-3 text-xs text-navy-400">
          Create and update actions follow the FitTrack API. Deletion is not exposed by the current backend.
        </p>
      </Card>
    </div>
  )
}
