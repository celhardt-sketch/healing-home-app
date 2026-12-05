import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Users } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { rememberAuthReturn } from '../lib/authReturn'
import { acceptInvite, previewInvite, type InvitePreview } from '../lib/household'
import PageShell from '../components/PageShell'

export default function AcceptInvite() {
  const { token } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, initializing, user, signOut, checkSubscription } = useAuth()
  const [preview, setPreview] = useState<InvitePreview | null>(token ? null : { state: 'invalid' })
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let cancelled = false
    previewInvite(token)
      .then((data) => {
        if (!cancelled) setPreview(data)
      })
      .catch(() => {
        if (!cancelled) setLoadError('Could not open this invite. Please try the link again.')
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const goToAuth = (register: boolean) => {
    if (token) rememberAuthReturn(`/invite/${token}`)
    navigate('/disclaimer', { state: { register } })
  }

  const accept = async () => {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await acceptInvite(token)
      await checkSubscription()
      navigate('/family-plan')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept this invite.')
      setBusy(false)
    }
  }

  const emailMatches = Boolean(
    user?.email && preview?.invite_email
    && user.email.trim().toLowerCase() === preview.invite_email.trim().toLowerCase(),
  )

  return (
    <PageShell className="items-center justify-center p-4">
      <main id="main-content" tabIndex={-1} className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
        <div className="text-center mb-5">
          <Users className="w-10 h-10 text-slate-blue mx-auto mb-2" aria-hidden="true" />
          <h1 className="text-2xl font-bold font-heading text-slate-blue">Household invite</h1>
        </div>

        {loadError && <p className="text-sm text-[#B23A32]" role="alert">{loadError}</p>}
        {!preview && !loadError && <p className="text-sm text-charcoal-70">Loading invite...</p>}

        {preview?.state === 'pending' && (
          <>
            <p className="text-sm text-charcoal-80 leading-relaxed mb-3">
              <strong>{preview.inviter_name}</strong> invited <strong>{preview.invite_email}</strong> to share child regulation plans.
            </p>
            <p className="text-sm text-charcoal-80 leading-relaxed mb-4">
              You need your own email and password, and you accept the same disclaimer and terms as every caregiver. Billing stays with the account holder. Child plans are shared. Your journal, growth moments, and My Learning Plan stay private to this login.
            </p>
            <p className="text-sm text-charcoal-70 mb-4">
              If this login already has child plans, they stay saved and stay hidden until you leave this household.
            </p>

            {initializing ? (
              <p className="text-sm text-charcoal-70">Loading your account...</p>
            ) : !isAuthenticated ? (
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => goToAuth(true)} className="btn-primary w-full">Create account</button>
                <button type="button" onClick={() => goToAuth(false)} className="btn-secondary w-full">Sign in</button>
              </div>
            ) : emailMatches ? (
              <button type="button" onClick={() => { void accept() }} disabled={busy} className="btn-primary w-full">
                {busy ? 'Joining...' : 'Accept and share child plans'}
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-charcoal-80" role="alert">
                  You are signed in as {user?.email}. This invite was sent to {preview.invite_email}. Sign out and use that email.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (token) rememberAuthReturn(`/invite/${token}`)
                    signOut()
                  }}
                  className="btn-secondary w-full"
                >
                  Sign out
                </button>
              </div>
            )}
            {error && <p className="text-sm text-[#B23A32] mt-3" role="alert">{error}</p>}
          </>
        )}

        {preview && preview.state !== 'pending' && (
          <div className="space-y-3">
            <p className="text-sm text-charcoal-80">
              {preview.state === 'expired' && 'This invite link has expired. Ask the account holder to send a new one.'}
              {preview.state === 'revoked' && 'This invite was revoked. Ask the account holder to send a new one.'}
              {preview.state === 'accepted' && 'This invite has already been used.'}
              {preview.state !== 'expired' && preview.state !== 'revoked' && preview.state !== 'accepted' && 'This invite link is not valid.'}
            </p>
            <Link to="/disclaimer" className="btn-primary w-full">Go to sign in</Link>
          </div>
        )}
      </main>
    </PageShell>
  )
}
