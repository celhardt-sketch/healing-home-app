import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { consumeAuthReturn } from '../lib/authReturn'
import { Shield, AlertTriangle, Phone, CheckCircle } from 'lucide-react'
import PageShell from '../components/PageShell'

export default function DisclaimerGate() {
  const { acceptDisclaimer, signIn, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const wantsRegister = Boolean((location.state as { register?: boolean } | null)?.register)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [isRegister, setIsRegister] = useState(wantsRegister)
  // Signup is a two-step flow: 'form' (name/email/password) then 'terms'
  // (agree to the disclaimer) before creating the account and going to payment.
  const [registerStep, setRegisterStep] = useState<'form' | 'terms'>('form')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  // Checked by default. Most caregivers use their own phone, and the app
  // already kept them signed in for a week. The helper line tells them to
  // uncheck on a shared device.
  const [staySignedIn, setStaySignedIn] = useState(true)

  const [checks, setChecks] = useState({
    psychoeducational: false,
    notReplacement: false,
    professionalApproval: false,
    ageConfirm: false,
    hierarchy: false,
    termsAgree: false,
  })

  const allChecked = Object.values(checks).every(Boolean)

  const startRegister = () => {
    setIsRegister(true)
    setRegisterStep('form')
    setError('')
  }

  const startSignIn = () => {
    setIsRegister(false)
    setRegisterStep('form')
    setError('')
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await signIn(email, password, staySignedIn)
    setLoading(false)

    if (result.ok) {
      navigate(consumeAuthReturn())
    } else {
      setError(result.error || 'Login failed')
    }
  }

  // Step 1 of signup: validate details, then advance to the terms step.
  const handleRegisterDetails = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setRegisterStep('terms')
  }

  // Step 2 of signup: require the disclaimer, then create the account and send
  // the new member to payment.
  const handleAcceptTerms = async () => {
    if (!allChecked) return
    setError('')
    setLoading(true)
    acceptDisclaimer()
    const result = await register(firstName.trim(), lastName.trim(), email, password)
    setLoading(false)

    if (result.ok) {
      navigate(consumeAuthReturn())
    } else {
      setError(result.error || 'Registration failed')
      setRegisterStep('form')
    }
  }

  // Everything except the signup terms step renders the auth card (sign in or
  // the signup details form). The terms step falls through to the disclaimer
  // below, which must be accepted before an account is created.
  if (!(isRegister && registerStep === 'terms')) {
    return (
      <PageShell className="items-center justify-center p-4">
        <main id="main-content" tabIndex={-1} className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <div className="text-center mb-6">
            <img src="/logo.png" alt="The Healing Home Approach" className="h-16 w-auto mx-auto mb-4" />
            <h2 className="text-2xl font-bold font-heading text-slate-blue">
              {isRegister ? 'Create Account' : 'Welcome Back'}
            </h2>
            <p className="text-sm text-charcoal-70 mt-1">
              {isRegister ? 'Sign up to save your progress' : 'Sign in to access your tools'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={isRegister ? handleRegisterDetails : handleSignIn} className="space-y-4">
            {isRegister && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="register-first-name" className="block text-sm font-medium text-charcoal mb-1">First name</label>
                  <input
                    id="register-first-name"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    autoComplete="given-name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="register-last-name" className="block text-sm font-medium text-charcoal mb-1">Last name</label>
                  <input
                    id="register-last-name"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    autoComplete="family-name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    required
                  />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="signin-email" className="block text-sm font-medium text-charcoal mb-1">Email</label>
              <input
                id="signin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label htmlFor="signin-password" className="block text-sm font-medium text-charcoal mb-1">Password</label>
              <input
                id="signin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
                minLength={8}
              />
              {isRegister ? (
                <p className="text-xs text-charcoal-70 mt-1">Minimum 8 characters</p>
              ) : (
                <div className="text-right mt-1">
                  <Link to="/forgot-password" className="text-xs text-slate-blue hover:underline">
                    Forgot password?
                  </Link>
                </div>
              )}
            </div>
            {!isRegister && (
              <label htmlFor="stay-signed-in" className="flex items-start gap-3 min-h-11 cursor-pointer">
                <input
                  id="stay-signed-in"
                  type="checkbox"
                  checked={staySignedIn}
                  onChange={(e) => setStaySignedIn(e.target.checked)}
                  className="mt-1 h-6 w-6 shrink-0 rounded border-hairline accent-slate-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-blue"
                />
                <span className="min-h-11">
                  <span className="block text-sm font-medium text-charcoal">Stay signed in on this device</span>
                  <span className="block text-xs text-charcoal-70 mt-0.5">Uncheck on a shared device.</span>
                </span>
              </label>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-blue text-white py-2.5 rounded-lg font-semibold hover:bg-slate-blue-dark transition-colors disabled:opacity-50"
            >
              {loading ? 'Please wait...' : isRegister ? 'Continue' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-sm text-charcoal-70 mt-4">
            {isRegister ? (
              <>
                Already have an account?{' '}
                <button onClick={startSignIn} className="text-slate-blue font-medium hover:underline">
                  Sign In
                </button>
              </>
            ) : (
              <>
                Don't have an account?{' '}
                <button onClick={startRegister} className="text-slate-blue font-medium hover:underline">
                  Create Account
                </button>
              </>
            )}
          </p>

          <div className="mt-4 pt-4 border-t border-gray-100 text-center">
            <Link to="/crisis" className="text-sm text-charcoal-70 hover:text-slate-blue">
              Access free crisis &amp; safety tools &rarr;
            </Link>
          </div>
        </main>
      </PageShell>
    )
  }

  return (
    <PageShell className="items-center justify-center p-4">
      <main id="main-content" tabIndex={-1} className="max-w-3xl w-full bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="text-center p-8 pb-6">
          <img src="/logo.png" alt="The Healing Home Approach" className="h-20 w-auto mx-auto mb-4" />
          <p className="text-sm text-charcoal-70">Elhardt Family Wellness LLC</p>
          <h2 className="text-2xl font-bold font-heading text-slate-blue mt-4">
            Welcome to The Healing Home Approach&#8482;
          </h2>
          <p className="text-charcoal-80 mt-2">
            A trauma-informed psychoeducational support tool for foster and adoptive caregivers
          </p>
        </div>

        <div className="px-8 pb-8 space-y-6">
          <div className="bg-sky-blue-bg rounded-xl p-6">
            <h3 className="font-heading font-bold text-slate-blue flex items-center gap-2 mb-3">
              <Shield className="w-5 h-5" /> Important: Psychoeducation Notice
            </h3>
            <p className="text-sm text-charcoal-80 leading-relaxed mb-4">
              The Healing Home Approach by Elhardt Family Wellness LLC is provided solely for general
              psychoeducational purposes. This content is designed to inform, support, and empower
              individuals by offering evidence-based education on mental health, trauma, parenting
              strategies, and emotional regulation techniques. It does not constitute professional
              advice, diagnosis, or treatment.
            </p>
            <div className="space-y-2">
              <p className="text-sm text-charcoal-80">
                <strong>This App Is NOT:</strong>
              </p>
              <ul className="text-sm text-charcoal-80 space-y-1 ml-4 list-disc">
                <li>A substitute for professional mental health treatment or therapy</li>
                <li>A diagnostic tool or assessment service</li>
                <li>A replacement for crisis intervention or emergency services</li>
                <li>A source of treatment plans or clinical recommendations</li>
              </ul>
            </div>
          </div>

          <div className="bg-caution-bg rounded-xl p-6">
            <h3 className="font-heading font-bold text-caution-ink flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5" /> Who comes first
            </h3>
            <p className="text-sm text-charcoal-80 leading-relaxed mb-3">
              This app is for education only. It never replaces the people and rules below. If anything in the app seems to conflict with them, follow them in this order:
            </p>
            <ol className="text-sm text-charcoal-80 space-y-1 ml-4 list-decimal">
              <li>Emergency help. If anyone is in danger, call 911. For a mental health crisis, call or text 988.</li>
              <li>The law and court orders. This includes any court orders about your child and any legal duty you may have to report suspected abuse or neglect.</li>
              <li>Whoever has legal authority to make decisions for your child. For a child in foster care, this is usually the local Department of Social Services or placing agency. For other families, it may be you, a guardian, or a birth parent, depending on your situation.</li>
              <li>Your child's treatment team and other professionals who know your child, such as their therapist, doctor, or psychiatrist. Talk with them before changing a treatment plan or medication.</li>
              <li>Your judgment as the caregiver who knows your child day to day.</li>
              <li>This app's guidance, which is general education and not advice about your specific child.</li>
            </ol>
            <p className="text-sm text-charcoal-80 leading-relaxed mt-3">
              If you aren't sure who has legal authority for your child, ask your caseworker, agency, or attorney.
            </p>
          </div>

          <div className="bg-[#FBEDEB] rounded-xl p-6">
            <h3 className="font-heading font-bold text-[#B23A32] flex items-center gap-2 mb-3">
              <Phone className="w-5 h-5" /> In Case of Emergency
            </h3>
            <p className="text-sm text-charcoal-80 leading-relaxed">
              If you or your child are in immediate danger, please contact emergency services
              immediately. This app is not a crisis intervention tool.
            </p>
            <p className="text-sm font-semibold text-[#B23A32] mt-2">
              Suicide &amp; Crisis Lifeline: Call or text <a href="tel:988" className="underline">988</a>
              {' '}&bull;{' '}
              Emergency Services: <a href="tel:911" className="underline">911</a>
            </p>
          </div>

          <div className="bg-gray-50 rounded-xl p-6 text-sm text-charcoal-80">
            <p className="font-semibold mb-2">Age Restriction:</p>
            <p>
              This application is intended for use by adults (18 years of age or older) who are
              caregivers, foster parents, adoptive parents, or professionals working with children.
              This app is not designed for use by minors.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-charcoal">Please acknowledge each statement:</p>
            {[
              { key: 'psychoeducational', label: 'I understand that this app provides general psychoeducational content only' },
              { key: 'notReplacement', label: 'I understand that this app is not a replacement for therapy, crisis intervention, or emergency services' },
              { key: 'professionalApproval', label: 'I confirm that, if a child in my care is currently in treatment, their treatment team has approved the use of psychoeducational regulation tools, or that I am a professional using these tools within my role' },
              { key: 'ageConfirm', label: 'I confirm that I am 18 years of age or older' },
              { key: 'hierarchy', label: 'I understand this app is for education only, and that emergency help, the law, the people with legal authority for my child, and my child\'s professionals come before anything the app says.' },
              { key: 'termsAgree', label: 'I have read and agree to the Terms of Service and Privacy Policy' },
            ].map((item) => (
              <label key={item.key} className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checks[item.key as keyof typeof checks]}
                  onChange={(e) => setChecks({ ...checks, [item.key]: e.target.checked })}
                  className="mt-1 w-4 h-4 rounded border-gray-300 text-slate-blue focus:ring-slate-blue"
                />
                <span className="text-sm text-charcoal-80">{item.label}</span>
              </label>
            ))}
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            onClick={handleAcceptTerms}
            disabled={!allChecked || loading}
            className="w-full bg-slate-blue text-white py-3 rounded-lg font-semibold hover:bg-slate-blue-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <CheckCircle className="w-5 h-5" />
            {loading ? 'Creating your account...' : 'I Understand and Accept. Continue to Payment.'}
          </button>

          <button
            onClick={() => { setRegisterStep('form'); setError('') }}
            className="w-full text-sm text-charcoal-70 hover:text-slate-blue"
          >
            &larr; Back
          </button>

          <p className="text-xs text-charcoal-70 text-center">
            Your acceptance will be timestamped and recorded for safety and compliance purposes.
          </p>
        </div>
      </main>
    </PageShell>
  )
}
