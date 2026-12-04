import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Heart } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import SaveToPlanButton from '../components/SaveToPlanButton'
import { techniques } from '../lib/regulateMeTools'


export default function RegulateMeNow() {
  const [params, setParams] = useSearchParams()
  const selected = params.get('tool')
  const technique = techniques.find((t) => t.id === selected)
  const openTool = (id: string) => setParams({ tool: id })
  const closeTool = () => setParams({})

  return (
    <div className="page-shell">
      <div className="bg-white border-b border-hairline">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/dashboard" aria-label="Back to dashboard" className="text-charcoal hover:text-slate-blue">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <img src="/logo.png" alt="The Healing Home Approach" className="h-14 w-auto shrink-0" />
          <h1 className="text-xl font-bold font-heading text-charcoal flex items-center gap-2">
            <Heart className="w-5 h-5 text-purple-deep" strokeWidth={2} />
            Regulate Me Now
          </h1>
        </div>
      </div>

      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        {!technique ? (
          <>
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold font-heading text-charcoal mb-2">
                Choose a Regulation Tool
              </h2>
              <p className="text-charcoal-80">
                When you need support, self-care, and regulation tools. Pick what feels right for you right now.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {techniques.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-xl p-6 border border-gray-100 hover:shadow-md transition-all text-left"
                >
                  <button
                    type="button"
                    onClick={() => openTool(t.id)}
                    className="w-full min-h-12 text-left"
                  >
                    <div className={`w-10 h-10 ${t.color} rounded-lg flex items-center justify-center mb-3`}>
                      <t.icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-charcoal mb-1">{t.title}</h3>
                    <p className="text-xs text-charcoal-70 mb-2">{t.duration}</p>
                    <p className="text-sm text-charcoal-80">{t.description}</p>
                  </button>
                  <SaveToPlanButton
                    className="btn-primary mt-4 w-full"
                    item={{
                      type: 'regulateMe',
                      id: t.id,
                      title: t.title,
                      route: `/regulate-me?tool=${t.id}`,
                    }}
                  />
                </div>
              ))}
            </div>
          </>
        ) : technique ? (
          <div className="max-w-lg mx-auto">
            <button
              type="button"
              onClick={closeTool}
              className="min-h-11 flex items-center gap-2 text-sm text-charcoal-70 hover:text-slate-blue mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to all techniques
            </button>
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <div className={`w-14 h-14 ${technique.color} rounded-xl flex items-center justify-center mb-4`}>
                <technique.icon className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-bold font-heading text-charcoal mb-2">{technique.title}</h2>
              <p className="text-xs text-charcoal-70 mb-4">{technique.duration}</p>
              <p className="text-charcoal-80 mb-6 leading-relaxed">{technique.description}</p>

              <ol className="space-y-3 mb-6">
                {technique.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-6 h-6 bg-slate-blue text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-charcoal-80">{step}</span>
                  </li>
                ))}
              </ol>

              <div className="bg-sky-blue-bg rounded-xl p-4">
                <p className="text-sm text-slate-blue italic">{technique.tip}</p>
              </div>
              <SaveToPlanButton
                className="btn-primary mt-6 w-full"
                item={{
                  type: 'regulateMe',
                  id: technique.id,
                  title: technique.title,
                  route: `/regulate-me?tool=${technique.id}`,
                }}
              />
            </div>
          </div>
        ) : null}
      </main>

      <SafetyFooter />
    </div>
  )
}
