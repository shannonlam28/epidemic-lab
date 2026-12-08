import { chartTheme } from '../chartTheme'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { FIELD, type Snapshot } from './engine'

export function PopulationCanvas({ snapshot }: { snapshot: Snapshot }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const agents = useRef(snapshot.agents)
  const drawRef = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    agents.current = snapshot.agents
    drawRef.current()
  }, [snapshot])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    function draw() {
      if (!canvas || !context) return
      const { width, height } = canvas.getBoundingClientRect()
      const ratio = window.devicePixelRatio || 1
      const pixelWidth = Math.round(width * ratio)
      const pixelHeight = Math.round(height * ratio)
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, width, height)

      const padding = 12
      const scale = Math.max(0, Math.min((width - padding * 2) / FIELD.width, (height - padding * 2) / FIELD.height))
      const left = (width - FIELD.width * scale) / 2
      const top = (height - FIELD.height * scale) / 2
      context.strokeStyle = '#A8B8B1'
      context.lineWidth = 1
      context.strokeRect(left, top, FIELD.width * scale, FIELD.height * scale)

      const densityScale = Math.min(1, Math.max(0.68, Math.sqrt(250 / agents.current.length) * Math.min(1, width / 420)))
      for (const agent of agents.current) {
        const x = left + agent.x * scale
        const y = top + agent.y * scale
        if (agent.health === 'infectious') {
          context.beginPath()
          context.fillStyle = '#C95D5524'
          context.arc(x, y, 8, 0, Math.PI * 2)
          context.fill()
        }
        context.beginPath()
        context.fillStyle = chartTheme[agent.health]
        context.arc(x, y, (agent.health === 'infectious' ? 3.8 : 2.7) * densityScale, 0, Math.PI * 2)
        context.fill()
        if (agent.isolated) {
          context.strokeStyle = chartTheme.text
          context.lineWidth = 1.25
          context.strokeRect(x - 8, y - 8, 16, 16)
        }
        if (agent.vaccinated) {
          context.beginPath()
          context.strokeStyle = chartTheme.vaccination
          context.lineWidth = 1.5
          context.arc(x, y, 5.8, 0, Math.PI * 2)
          context.stroke()
        }
      }
    }

    drawRef.current = draw
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  return <canvas ref={canvasRef} role="img"
    aria-label="Moving population. Blue is susceptible, red is infectious, and green is recovered. Purple rings indicate vaccination. Dark squares indicate isolation." />
}
