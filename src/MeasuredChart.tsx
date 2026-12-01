import { useEffect, useRef, useState, type ReactElement } from 'react'
import { ResponsiveContainer } from 'recharts'

export function MeasuredChart({ children }: { children: ReactElement }) {
  const host = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const element = host.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((previous) => previous.width === width && previous.height === height ? previous : { width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return <div ref={host} className="h-full w-full">
    {size.width > 0 && size.height > 0 &&
      <ResponsiveContainer width={size.width} height={size.height}>{children}</ResponsiveContainer>}
  </div>
}
