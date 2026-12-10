import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

export function ScrollableTable({ label, children }: { label: string; children: ReactNode }) {
  const region = useRef<HTMLDivElement>(null)
  const hintId = useId()
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const container = region.current
    const table = container?.firstElementChild
    if (!container || !table) return
    const measure = () => setOverflows(container.scrollWidth > container.clientWidth)
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(table)
    measure()
    return () => observer.disconnect()
  }, [])

  return <>
    {overflows && <p className="table-scroll-hint" id={hintId}>Scroll horizontally to see all columns.</p>}
    <div ref={region} className="comparison-table-scroll" tabIndex={0} role="region" aria-label={label}
      aria-describedby={overflows ? hintId : undefined}>{children}</div>
  </>
}
