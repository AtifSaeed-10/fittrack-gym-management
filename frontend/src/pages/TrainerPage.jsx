import { useEffect, useState } from 'react'
import { Dumbbell, Info } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { fetchResource, getApiError } from '../lib/api'
import { formatShortDate } from '../lib/format'

export default function TrainerPage({ user }) {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchResource('/trainers/me')
      .then((result) => {
        if (active) setProfile(result)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError))
      })
    return () => {
      active = false
    }
  }, [])

  if (error) {
    return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
  }
  if (!profile) {
    return <p className="py-12 text-center text-sm text-navy-500">Loading your trainer profile…</p>
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm font-semibold text-emerald-700">TRAINER SPACE</p>
        <h2 className="mt-1 text-2xl font-bold">Welcome, {user.full_name}</h2>
        <p className="mt-2 text-sm text-navy-500">Your FitTrack trainer profile.</p>
      </div>
      <Card className="p-6 sm:p-8">
        <span className="grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Dumbbell className="size-7" />
        </span>
        <p className="mt-5 text-sm text-navy-500">Specialization</p>
        <h3 className="mt-1 text-xl font-semibold">{profile.specialization || 'Not specified'}</h3>
        <p className="mt-4 text-sm text-navy-500">
          Trainer since {profile.hire_date ? formatShortDate(profile.hire_date) : 'date not listed'}
        </p>
      </Card>
      <div className="flex gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
        <Info className="mt-0.5 size-5 shrink-0" />
        <p>Workout-plan management and member assignment are not exposed by the current API yet.</p>
      </div>
    </div>
  )
}
