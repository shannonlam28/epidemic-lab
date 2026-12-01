import { useEffect, useRef, useState } from 'react'
import { Simulation, STEPS_PER_DAY, type SimulationConfig } from './engine'

const STEP_MS = 1000 / STEPS_PER_DAY

export function useSimulation(initialConfig: SimulationConfig) {
  const [initialEngine] = useState(() => new Simulation(initialConfig))
  const engine = useRef(initialEngine)
  const [snapshot, setSnapshot] = useState(() => initialEngine.snapshot())
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(1)
  const remainder = useRef(0)

  useEffect(() => {
    if (!running) return

    let lastTime: number | undefined
    let frameId: number
    function frame(now: number) {
      if (lastTime !== undefined) {
        // Limit catch-up after a suspended or stalled browser tab.
        remainder.current += Math.min(now - lastTime, 100) * speed
        const steps = Math.floor(remainder.current / STEP_MS)
        if (steps > 0) {
          for (let index = 0; index < steps; index++) engine.current.step()
          remainder.current -= steps * STEP_MS
          setSnapshot(engine.current.snapshot())
        }
      }
      lastTime = now
      frameId = requestAnimationFrame(frame)
    }
    frameId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(frameId)
  }, [running, speed])

  function reset(config: SimulationConfig) {
    setRunning(false)
    remainder.current = 0
    engine.current = new Simulation(config)
    setSnapshot(engine.current.snapshot())
  }

  return { snapshot, running, setRunning, speed, setSpeed, reset }
}
