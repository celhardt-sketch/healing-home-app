import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RefreshCw, RotateCcw, CheckCircle } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import CourseLink from '../components/CourseLink'
import SaveToPlanButton from '../components/SaveToPlanButton'
import { DEFAULT_TRY_AGAIN_STEPS, parseTryAgainSections, type TryAgainStep } from '../lib/tryAgainSteps'

const API_URL = import.meta.env.VITE_API_URL || ''

const TRY_AGAIN_ITEM = {
  type: 'tryAgain' as const,
  id: 'try-again',
  title: 'Try Again Reset',
  route: '/try-again',
}

export default function TryAgainTool() {
  const [currentStep, setCurrentStep] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [steps, setSteps] = useState<TryAgainStep[]>(DEFAULT_TRY_AGAIN_STEPS)

  useEffect(() => {
    fetch(`${API_URL}/api/page-content/try_again_steps`)
      .then(r => r.ok ? r.json() : [])
      .then((sections: { section: string; content: string }[]) => {
        if (!Array.isArray(sections) || sections.length === 0) return
        const parsed = parseTryAgainSections(sections)
        if (parsed.length > 0) setSteps(parsed)
      })
      .catch(() => {})
  }, [])

  const step = steps[currentStep]

  const reset = () => {
    setCurrentStep(0)
    setCompleted(false)
  }

  if (completed) {
    return (
      <div className="page-shell">
        <main id="main-content" tabIndex={-1} className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="w-20 h-20 bg-growth-green/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-deep" />
            </div>
            <h2 className="text-2xl font-bold font-heading text-charcoal mb-4">
              You Did It!
            </h2>
            <p className="text-charcoal-80 mb-6 leading-relaxed">
              You showed courage by working through this. Remember: mistakes are not identity.
              Every try-again is proof that you are growing.
            </p>
            <p className="text-healing-purple-ink italic font-heading mb-8">
              "You are more than your hardest moment."
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <SaveToPlanButton item={TRY_AGAIN_ITEM} />
              <button onClick={reset} className="btn-secondary">
                <RotateCcw className="w-4 h-4" /> Do Again
              </button>
              <Link to="/dashboard" className="bg-slate-blue text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-slate-blue-dark transition-colors">
                Back to Dashboard
              </Link>
            </div>
          </div>
        </main>
        <SafetyFooter />
      </div>
    )
  }

  return (
    <div className="page-shell">
      <div className="bg-white border-b border-hairline">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" aria-label="Back to dashboard" className="text-charcoal hover:text-slate-blue">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <img src="/logo.png" alt="The Healing Home Approach" className="h-14 w-auto shrink-0" />
            <h1 className="text-xl font-bold font-heading text-charcoal flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-green-deep" />
              Try Again Tool
            </h1>
          </div>
          <span className="text-sm text-charcoal-70">
            {currentStep + 1} of {steps.length}
          </span>
        </div>
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-growth-green transition-all duration-300"
            style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <main id="main-content" tabIndex={-1} className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-lg w-full">
          <CourseLink course="restorative" note="The Try Again Reset lines up with Restorative Discipline for Trauma™." />
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="w-16 h-16 bg-growth-green/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-2xl font-bold text-green-deep">{currentStep + 1}</span>
            </div>
            <h2 className="text-xl font-bold font-heading text-charcoal mb-4">{step.title}</h2>
            <p className="text-charcoal-80 mb-6 leading-relaxed">{step.instruction}</p>
            {step.prompt && (
              <div className="bg-sky-blue-bg rounded-xl p-4 mb-4">
                <p className="text-sm text-slate-blue font-medium">{step.prompt}</p>
              </div>
            )}
            {step.affirmation && (
              <p className="text-sm text-green-deep italic">{step.affirmation}</p>
            )}
            <SaveToPlanButton className="btn-primary mt-6 w-full" item={TRY_AGAIN_ITEM} />
          </div>

          <div className="flex items-center justify-between mt-6">
            <button
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
              className="flex items-center gap-2 text-charcoal hover:text-slate-blue disabled:opacity-30 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            {currentStep < steps.length - 1 ? (
              <button
                onClick={() => setCurrentStep(currentStep + 1)}
                className="btn-primary"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setCompleted(true)}
                className="btn-primary"
              >
                Finish <CheckCircle className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </main>

      <SafetyFooter />
    </div>
  )
}
