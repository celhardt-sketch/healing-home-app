import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { Check, Copy, UserPlus, Users } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import {
  createInvite,
  fetchHousehold,
  inviteLink,
  leaveHousehold,
  removeCoCaregiver,
  revokeInvite,
  type HouseholdSummary,
  type InviteCreated,
} from '../lib/household'

function formatWhen(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'in 7 days'
  return date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
}

export default function CaregiversPanel() {
  const { checkSubscription } = useAuth()
  const { hash } = useLocation()
  const [summary, setSummary] = useState<HouseholdSummary | null>(null)
  const [loadError, setLoadError] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [created, setCreated] = useState<InviteCreated | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)

  const load = useCallback(async () => {
    try {
      setSummary(await fetchHousehold())
      setLoadError('')
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load caregivers.')
    }
  }, [])

  useEffect(() => {
    if (hash !== '#caregivers') return
    const scroll = () => document.getElementById('caregivers')?.scrollIntoView({ block: 'start' })
    scroll()
    const id = window.setTimeout(scroll, 0)
    return () => window.clearTimeout(id)
  }, [hash])

  useEffect(() => {
    let cancelled = false
    fetchHousehold()
      .then((data) => {
        if (!cancelled) setSummary(data)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not load caregivers.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const link = created ? inviteLink(created.invite_path) : ''

  const copyLink = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopied(false)
      setError('Select the link and copy it.')
    }
  }

  const sendInvite = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    setCopied(false)
    try {
      const result = await createInvite(email.trim())
      setCreated(result)
      setEmail('')
      setMessage(result.email_sent
        ? 'We emailed the invite. Copy the link too, in case the email is delayed.'
        : 'Email is not available from this server right now. Copy the invite link and send it yourself.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the invite.')
    } finally {
      setBusy(false)
    }
  }

  const revoke = async () => {
    setBusy(true)
    setError('')
    try {
      await revokeInvite()
      setCreated(null)
      setMessage('Pending invite revoked. That link will no longer work.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke the invite.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      await removeCoCaregiver()
      setConfirmRemove(false)
      setMessage('Co-caregiver removed. Their access to the shared child plans ended.')
      await load()
      await checkSubscription()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the co-caregiver.')
    } finally {
      setBusy(false)
    }
  }

  const leave = async () => {
    setBusy(true)
    setError('')
    try {
      await leaveHousehold()
      setConfirmLeave(false)
      setMessage('You left the household. Shared child plans are no longer on this login.')
      await load()
      await checkSubscription()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not leave the household.')
    } finally {
      setBusy(false)
    }
  }

  const coCaregiver = summary?.people.find((person) => person.role === 'co_caregiver')

  return (
    <section id="caregivers" aria-labelledby="caregivers-heading" className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-6 scroll-mt-6">
      <h2 id="caregivers-heading" className="text-lg font-bold font-heading text-charcoal flex items-center gap-2 mb-2">
        <Users className="w-5 h-5 text-slate-blue" aria-hidden="true" />
        Caregivers
      </h2>
      <p className="text-sm text-charcoal-80 leading-relaxed mb-4">
        Child regulation plans are shared with one co-caregiver. Your gratitude journal, growth moments, and My Learning Plan stay private to this login. Billing stays with the account holder.
      </p>

      {loadError && <p className="text-sm text-[#B23A32] mb-3" role="alert">{loadError}</p>}

      {summary && (
        <ul className="space-y-2 mb-4">
          {summary.people.map((person) => (
            <li key={`${person.role}-${person.email}`} className="flex flex-wrap items-center justify-between gap-2 border border-hairline rounded-lg px-3 py-3">
              <div>
                <p className="font-medium text-charcoal">{person.name || person.email}</p>
                <p className="text-xs text-charcoal-70">{person.email}</p>
                <p className="text-xs text-slate-blue mt-1">
                  {person.role === 'owner' ? 'Account holder' : 'Co-caregiver'}
                </p>
              </div>
              {summary.role === 'owner' && person.role === 'co_caregiver' && !confirmRemove && (
                <button type="button" onClick={() => { setConfirmRemove(true); setError('') }} className="btn-secondary px-4">
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {confirmRemove && coCaregiver && (
        <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
          <p className="text-sm text-charcoal-80">
            Remove {coCaregiver.name || coCaregiver.email}? They lose access to the shared child plans right away. Their journal and learning plan stay on their own login.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { void remove() }} disabled={busy} className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
              {busy ? 'Removing...' : 'Yes, remove'}
            </button>
            <button type="button" onClick={() => setConfirmRemove(false)} disabled={busy} className="btn-secondary px-4">
              Keep them
            </button>
          </div>
        </div>
      )}

      {summary?.role === 'owner' && summary.pending_invite && (
        <div className="mb-4 p-4 bg-sky-blue-bg border border-sky-blue/30 rounded-lg">
          <p className="text-sm text-charcoal-80">
            Invite pending for <strong>{summary.pending_invite.email}</strong> until {formatWhen(summary.pending_invite.expires_at)}.
          </p>
          <button type="button" onClick={() => { void revoke() }} disabled={busy} className="btn-secondary px-4 mt-3">
            Revoke invite
          </button>
        </div>
      )}

      {summary?.role === 'owner' && summary.can_invite && (
        <form onSubmit={sendInvite} className="space-y-3">
          <label htmlFor="co-caregiver-email" className="block text-sm font-semibold text-charcoal">
            <UserPlus className="w-4 h-4 inline mr-1" aria-hidden="true" />
            Invite one co-caregiver
          </label>
          <p className="text-xs text-charcoal-70">
            They sign up or sign in with their own email and password, then accept the terms. The link works once and expires in 7 days.
          </p>
          <input
            id="co-caregiver-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="their email"
            className="w-full min-h-12 px-3 border border-hairline rounded-lg"
          />
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Creating invite...' : 'Create invite'}
          </button>
        </form>
      )}

      {created && link && (
        <div className="mt-4 space-y-2">
          <label htmlFor="invite-link" className="block text-sm font-semibold text-charcoal">Copy invite link</label>
          <p className="text-xs text-charcoal-70">This link is shown once. If you lose it, revoke the invite and create a new one.</p>
          <input id="invite-link" readOnly value={link} className="w-full min-h-12 px-3 border border-hairline rounded-lg text-sm" />
          <button type="button" onClick={() => { void copyLink() }} className="btn-secondary">
            {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy invite link'}
          </button>
        </div>
      )}

      {summary?.role === 'co_caregiver' && (
        <div className="space-y-3">
          <p className="text-sm text-charcoal-80">
            You can view and edit the shared child plans. Billing stays with the account holder. You can leave whenever you want.
          </p>
          {!confirmLeave ? (
            <button type="button" onClick={() => { setConfirmLeave(true); setError('') }} className="btn-secondary">
              Leave household
            </button>
          ) : (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
              <p className="text-sm text-charcoal-80">
                Leave this household? You lose access to the shared child plans right away. Your journal and learning plan stay on this login.
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { void leave() }} disabled={busy} className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50">
                  {busy ? 'Leaving...' : 'Yes, leave'}
                </button>
                <button type="button" onClick={() => setConfirmLeave(false)} disabled={busy} className="btn-secondary px-4">
                  Stay
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {message && <p className="text-sm text-charcoal-80 mt-3" role="status">{message}</p>}
      {error && <p className="text-sm text-[#B23A32] mt-3" role="alert">{error}</p>}
    </section>
  )
}
