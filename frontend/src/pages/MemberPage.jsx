import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CreditCard,
  Dumbbell,
  RefreshCw,
  UserRound,
} from 'lucide-react'
import { Card, CardHeader } from '../components/ui/Card'
import StatusBadge from '../components/ui/StatusBadge'
import { createResource, fetchResource, getApiError } from '../lib/api'
import { formatCurrency, formatShortDate } from '../lib/format'

const sectionContent = {
  home: {
    title: 'Your fitness, all in one place',
    description: 'Keep an eye on your membership and find the support you need.',
  },
  trainers: {
    title: 'Meet your trainers',
    description: 'Browse the coaching team and ask your gym to connect you with a trainer.',
  },
  plans: {
    title: 'Membership plans',
    description: 'Compare available options and send a request to your gym.',
  },
  membership: {
    title: 'Your membership',
    description: 'Review your membership requests, subscriptions, and payment history.',
  },
}

async function loadSection(section) {
  if (section === 'trainers') {
    const [trainers, profile] = await Promise.all([
      fetchResource('/trainers/directory'),
      fetchResource('/members/me'),
    ])
    return { trainers, profile }
  }
  if (section === 'plans') {
    const [plans, subscriptions] = await Promise.all([
      fetchResource('/membership-plans/'),
      fetchResource('/subscriptions/mine'),
    ])
    return { plans, subscriptions }
  }
  if (section === 'membership') {
    const [subscriptions, payments, plans] = await Promise.all([
      fetchResource('/subscriptions/mine'),
      fetchResource('/payments/mine'),
      fetchResource('/membership-plans/'),
    ])
    return { subscriptions, payments, plans }
  }
  const [profile, subscriptions, payments, trainers] = await Promise.all([
    fetchResource('/members/me'),
    fetchResource('/subscriptions/mine'),
    fetchResource('/payments/mine'),
    fetchResource('/trainers/directory'),
  ])
  return { profile, subscriptions, payments, trainers }
}

function PageHeading({ section, onRefresh, loading }) {
  const content = sectionContent[section]
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-emerald-700">MEMBER SPACE</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">{content.title}</h2>
        <p className="mt-2 text-sm text-navy-500">{content.description}</p>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium hover:bg-surface disabled:opacity-50"
      >
        <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
        Refresh
      </button>
    </div>
  )
}

function EmptyState({ children }) {
  return <p className="px-5 py-8 text-center text-sm text-navy-500">{children}</p>
}

export default function MemberPage({ section, user }) {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadedSection, setLoadedSection] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [requestingPlan, setRequestingPlan] = useState(null)
  const [requestingTrainer, setRequestingTrainer] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await loadSection(section))
      setError('')
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setLoading(false)
    }
  }, [section])

  useEffect(() => {
    let active = true
    loadSection(section)
      .then((result) => {
        if (active) {
          setData(result)
          setError('')
          setLoadedSection(section)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiError(requestError))
          setLoadedSection(section)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [section])

  async function requestPlan(planId) {
    setRequestingPlan(planId)
    setError('')
    setNotice('')
    try {
      await createResource('/subscriptions/request', { plan_id: planId })
      setNotice('Your request has been sent to the gym. It will appear as pending until an administrator reviews it.')
      await load()
      navigate('/membership')
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setRequestingPlan(null)
    }
  }

  async function requestTrainer(trainerId) {
    setRequestingTrainer(trainerId)
    setError('')
    setNotice('')
    try {
      await createResource('/members/me/trainer-request', { trainer_id: trainerId })
      setNotice('Your trainer request was sent to the gym for approval.')
      await load()
    } catch (requestError) {
      setError(getApiError(requestError))
    } finally {
      setRequestingTrainer(null)
    }
  }

  const heading = <PageHeading section={section} onRefresh={load} loading={loading} />

  if (loading || loadedSection !== section) {
    return <p className="py-12 text-center text-sm text-navy-500">Loading your FitTrack space…</p>
  }

  return (
    <div className="space-y-6">
      {heading}
      {error && (
        <div role="alert" className="flex items-start justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={load} className="shrink-0 font-semibold underline">
            Try again
          </button>
        </div>
      )}
      {notice && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      {section === 'home' && data && (
        <>
          <Card className="overflow-hidden">
            <div className="grid gap-6 bg-gradient-to-br from-emerald-700 to-emerald-900 p-6 text-white sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
              <div>
                <p className="text-sm text-emerald-100">Welcome back</p>
                <h3 className="mt-1 text-2xl font-bold">{user.full_name}</h3>
                <p className="mt-2 text-sm text-emerald-100">{user.email}</p>
              </div>
              <div className="grid size-16 place-items-center rounded-2xl bg-white/10">
                <Dumbbell className="size-8" />
              </div>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <SummaryCard
              icon={BadgeCheck}
              label="Memberships"
              value={data.subscriptions.length}
            />
            <SummaryCard
              icon={CreditCard}
              label="Payments"
              value={data.payments.length}
            />
            <SummaryCard
              icon={UserRound}
              label="Member ID"
              value={data.profile.member_id}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader
                title="Your latest membership"
                subtitle="Request or check the status of your plan"
              />
              {data.subscriptions.length ? (
                <div className="px-5 pb-5 pt-4">
                  <SubscriptionSummary subscription={data.subscriptions[0]} />
                  <Link to="/membership" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    View membership details <ArrowRight className="size-4" />
                  </Link>
                </div>
              ) : (
                <div className="px-5 pb-5 pt-4">
                  <p className="text-sm text-navy-500">You don’t have a membership yet.</p>
                  <Link to="/plans" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    Explore plans <ArrowRight className="size-4" />
                  </Link>
                </div>
              )}
            </Card>
            <Card>
              <CardHeader
                title="Your trainer"
                subtitle="Trainer requests are reviewed by the gym"
              />
              <div className="px-5 pb-5 pt-4">
                {data.profile.trainer_id ? (
                  <TrainerAssignmentSummary
                    profile={data.profile}
                    trainer={data.trainers.find((item) => item.trainer_id === data.profile.trainer_id)}
                  />
                ) : (
                  <p className="text-sm leading-6 text-navy-500">
                    You don’t have a trainer request or assignment yet.
                  </p>
                )}
                <Link to="/trainers" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  Browse trainers <ArrowRight className="size-4" />
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}

      {section === 'trainers' && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.trainers.map((trainer) => {
              const status = data.profile.trainer_status
              const currentTrainer = data.profile.trainer_id === trainer.trainer_id
              const hasOpenAssignment = ['pending', 'assigned'].includes(status)
              return (
              <Card key={trainer.trainer_id} className="p-5">
                <span className="grid size-12 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Dumbbell className="size-6" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{trainer.full_name}</h3>
                <p className="mt-1 text-sm font-medium text-emerald-700">
                  {trainer.specialization || 'Fitness trainer'}
                </p>
                <p className="mt-3 text-xs text-navy-500">
                  Trainer since {trainer.hire_date ? formatShortDate(trainer.hire_date) : 'date not listed'}
                </p>
                {currentTrainer && <div className="mt-3"><StatusBadge status={status} /></div>}
                <button
                  type="button"
                  disabled={Boolean(requestingTrainer) || hasOpenAssignment}
                  onClick={() => requestTrainer(trainer.trainer_id)}
                  className="mt-5 h-10 w-full rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {requestingTrainer === trainer.trainer_id
                    ? 'Sending request…'
                    : currentTrainer && status === 'assigned'
                      ? 'Your trainer'
                      : currentTrainer && status === 'pending'
                        ? 'Request pending'
                        : 'Request this trainer'}
                </button>
              </Card>
              )
            })}
          </div>
          {data.trainers.length === 0 && (
            <Card><EmptyState>No trainer profiles are available yet. Please check with your gym.</EmptyState></Card>
          )}
          <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            Trainer requests are saved to your member profile and need gym approval. Appointment booking is not available online yet.
          </p>
        </>
      )}

      {section === 'plans' && data && (
        <>
          {data.subscriptions.some((item) => ['active', 'pending'].includes(item.status)) && (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
              You already have an active membership or a request awaiting review.
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.plans.map((plan) => (
              <Card key={plan.plan_id} className="flex flex-col p-5">
                <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <BadgeCheck className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{plan.plan_name}</h3>
                <p className="mt-2 text-3xl font-bold tracking-tight">{formatCurrency(Number(plan.price))}</p>
                <p className="mt-1 text-sm text-navy-500">{plan.duration_days} days</p>
                <p className="mt-4 flex-1 text-sm leading-6 text-navy-500">{plan.description || 'Gym membership plan.'}</p>
                <button
                  type="button"
                  disabled={Boolean(requestingPlan) || data.subscriptions.some((item) => ['active', 'pending'].includes(item.status))}
                  onClick={() => requestPlan(plan.plan_id)}
                  className="mt-5 h-10 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {requestingPlan === plan.plan_id ? 'Sending request…' : 'Request this plan'}
                </button>
              </Card>
            ))}
          </div>
          {data.plans.length === 0 && (
            <Card><EmptyState>No membership plans are available right now.</EmptyState></Card>
          )}
          <p className="text-xs leading-5 text-navy-500">
            A request is not a payment or an active membership. The gym must review it and arrange payment separately.
          </p>
        </>
      )}

      {section === 'membership' && data && (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <CardHeader title="Subscriptions" subtitle="Your current and previous membership records" />
            {data.subscriptions.length ? (
              <div className="space-y-3 p-5">
                {data.subscriptions.map((subscription) => {
                  const plan = data.plans.find((item) => item.plan_id === subscription.plan_id)
                  return (
                    <div key={subscription.subscription_id} className="rounded-lg border border-line p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">{plan?.plan_name || `Plan #${subscription.plan_id}`}</h3>
                          <p className="mt-1 text-sm text-navy-500">
                            {formatShortDate(subscription.start_date)} – {formatShortDate(subscription.end_date)}
                          </p>
                        </div>
                        <StatusBadge status={subscription.status} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState>No memberships yet. <Link className="font-semibold text-emerald-700" to="/plans">Browse plans</Link>.</EmptyState>
            )}
          </Card>
          <Card>
            <CardHeader title="Payment history" subtitle="Payments recorded by your gym" />
            {data.payments.length ? (
              <div className="divide-y divide-line px-5">
                {data.payments.map((payment) => (
                  <div key={payment.payment_id} className="flex items-center justify-between gap-3 py-4">
                    <div>
                      <p className="text-sm font-semibold">{formatCurrency(Number(payment.amount))}</p>
                      <p className="mt-1 text-xs text-navy-500">
                        {payment.payment_method} · {payment.paid_at ? new Date(payment.paid_at).toLocaleDateString() : 'Date unavailable'}
                      </p>
                    </div>
                    <StatusBadge status={payment.payment_status} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState>No payments have been recorded.</EmptyState>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}

function SummaryCard({ icon: Icon, label, value }) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-sm text-navy-500">{label}</p>
        <p className="mt-1 text-xl font-bold">{value}</p>
      </div>
    </Card>
  )
}

function SubscriptionSummary({ subscription }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface p-4">
      <div className="flex items-center gap-3">
        <CalendarDays className="size-5 text-emerald-700" />
        <div>
          <p className="text-sm font-semibold">Plan #{subscription.plan_id}</p>
          <p className="mt-1 text-xs text-navy-500">Ends {formatShortDate(subscription.end_date)}</p>
        </div>
      </div>
      <StatusBadge status={subscription.status} />
    </div>
  )
}

function TrainerAssignmentSummary({ profile, trainer }) {
  return (
    <div className="rounded-lg bg-surface p-4">
      <p className="text-sm font-semibold">
        {trainer?.full_name || `Trainer #${profile.trainer_id}`}
      </p>
      {trainer?.specialization && (
        <p className="mt-1 text-sm text-navy-500">{trainer.specialization}</p>
      )}
      <div className="mt-3">
        <StatusBadge status={profile.trainer_status} />
      </div>
    </div>
  )
}
