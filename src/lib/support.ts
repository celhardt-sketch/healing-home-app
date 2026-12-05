/** Inbox for broken-app reports. Do not put a personal address here. */
export const TECH_HELP_EMAIL = 'admin@elhardtfamilywellness.com'

/**
 * Route to mention in a tech-help note.
 * Drops invite tokens and anything that is not the page path.
 */
export function safePagePath(pathname: string): string {
  const path = pathname.startsWith('/invite/') ? '/invite' : pathname
  let clean = ''
  for (const ch of path) {
    const code = ch.charCodeAt(0)
    if (code >= 32 && code !== 127) clean += ch
  }
  clean = clean.slice(0, 200)
  return clean.startsWith('/') ? clean : '/'
}

/** App version from the PWA cache-bust tag in index.html (SW_VERSION). */
export function appVersion(): string {
  if (typeof document === 'undefined') return ''
  return document.querySelector('meta[name="thha-app-version"]')?.getAttribute('content')?.trim() || ''
}

/**
 * Mailto for a broken-app note.
 * The body asks what happened, which page, and which device, and fills in
 * only the page path and app version. It must not include name, email,
 * journal entries, child information, or anything else saved in the app.
 */
export function techHelpMailto(pathname: string): string {
  const version = appVersion() || 'unknown'
  const subject = 'THHA app tech help'
  const body = [
    'Hi,',
    '',
    'What happened:',
    '',
    '',
    'What page were you on:',
    safePagePath(pathname),
    '',
    'Device (iPhone, iPad, or computer):',
    '',
    '',
    `App version: ${version}`,
  ].join('\n')

  return `mailto:${TECH_HELP_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
