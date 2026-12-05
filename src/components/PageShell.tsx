import { Children, isValidElement, type ReactNode } from 'react'
import SafetyFooter from './SafetyFooter'
import BackToHome from './BackToHome'
import TechHelp from './TechHelp'

function isBlank(node: ReactNode): boolean {
  return typeof node === 'string' && node.trim() === ''
}

function isMain(node: ReactNode): boolean {
  return isValidElement(node) && node.type === 'main'
}

function isFooter(node: ReactNode): boolean {
  return isValidElement(node) && node.type === SafetyFooter
}

/**
 * Shared page frame. Puts Back to Home under the header and Tech help
 * directly above the safety footer, once for every page.
 */
export default function PageShell({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const items = Children.toArray(children)
  const centered = className.split(/\s+/).includes('justify-center')
  const align = centered ? 'center' : 'start'
  const firstIdx = items.findIndex((node) => !isBlank(node))
  const startsInContent = firstIdx >= 0 && (isMain(items[firstIdx]) || isFooter(items[firstIdx]))
  const hasFooter = items.some(isFooter)

  const next: ReactNode[] = []
  let homePlaced = false

  if (startsInContent) {
    next.push(<BackToHome key="thha-back-home" align={align} />)
    homePlaced = true
  }

  items.forEach((node, index) => {
    if (isFooter(node)) {
      next.push(
        <div key="thha-footer-stack" className="mt-auto">
          <TechHelp />
          {node}
        </div>,
      )
      return
    }

    next.push(node)

    if (!homePlaced && index === firstIdx) {
      next.push(<BackToHome key="thha-back-home" align={align} />)
      homePlaced = true
    }
  })

  if (!homePlaced) {
    next.unshift(<BackToHome key="thha-back-home" align={align} />)
  }

  if (!hasFooter) {
    next.push(
      <div key="thha-tech-help" className={centered ? 'w-full' : 'mt-auto w-full'}>
        <TechHelp />
      </div>,
    )
  }

  const shell = ['page-shell', className].filter(Boolean).join(' ')
  return <div className={shell}>{next}</div>
}
