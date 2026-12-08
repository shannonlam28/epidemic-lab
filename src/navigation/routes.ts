export const pages = [
  ['workspace', 'Simulator'],
  ['compare', 'Compare'],
  ['experiment', 'Experiment Lab'],
  ['learn', 'Guided Lessons'],
  ['model', 'The Science'],
] as const

export type Page = typeof pages[number][0]

export function routeHref(page: Page, detail?: string) {
  return `#/${page}${detail ? '/' + encodeURIComponent(detail) : ''}`
}

export function readRoute(hash: string): { page: Page; detail?: string } {
  const [segment, value] = hash.replace(/^#\/?/, '').split('/')
  if (segment === 'save-run-title') return { page: 'workspace', detail: 'save' }
  const page = pages.find(([id]) => id === segment)?.[0] ?? 'workspace'
  let detail: string | undefined
  if (value && (page === 'learn' || page === 'compare' || (page === 'workspace' && value === 'save'))) {
    try { detail = decodeURIComponent(value) } catch { /* Keep the top-level route for malformed URLs. */ }
  }
  return { page, detail }
}
