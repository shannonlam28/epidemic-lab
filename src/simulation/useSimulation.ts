import { useEffect, useRef, useState } from 'react'
import { Simulation, STEPS_PER_DAY, type SimulationConfig, type Snapshot } from './engine'
import { OutbreakTelemetry } from './telemetry'

const STEP_MS = 1000 / STEPS_PER_DAY

function describeRun(snapshot: Snapshot, telemetry: OutbreakTelemetry) {
  return {
    snapshot,
    history: telemetry.history,
    metrics: telemetry.metrics,
    ended: telemetry.ended,
    hasOutbreak: telemetry.hasOutbreak,
  }
}

function createRun(config: SimulationConfig) {
  const engine = new Simulation(config)
  const snapshot = engine.snapshot()
  const telemetry = new OutbreakTelemetry(snapshot)
  return { engine, telemetry, view: describeRun(snapshot, telemetry) }
}

export function useSimulation(initialConfig: SimulationConfig) {
  const [initialRun] = useState(() => createRun(initialConfig))
  const run = useRef(initialRun)
  const [view, setView] = useState(initialRun.view)
  const [generation, setGeneration] = useState(0)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(1)
  const remainder = useRef(0)

  useEffect(() => {
    if (!running) return

    let lastTime: number | undefined
    let frameId: number
    const currentRun = run.current
    const { engine, telemetry } = currentRun

    function frame(now: number) {
      if (run.current !== currentRun) return
      if (lastTime !== undefined) {
        // Limit catch-up after a suspended or stalled browser tab.
        remainder.current += Math.min(now - lastTime, 100) * speed
        const steps = Math.floor(remainder.current / STEP_MS)
        if (steps > 0) {
          let snapshot: Snapshot | undefined
          for (let index = 0; index < steps && !telemetry.ended; index++) {
            engine.step()
            snapshot = engine.snapshot()
            telemetry.record(snapshot)
          }
          remainder.current -= steps * STEP_MS
          if (snapshot) setView(describeRun(snapshot, telemetry))
          if (telemetry.ended) {
            setRunning(false)
            return
          }
        }
      }
      lastTime = now
      frameId = requestAnimationFrame(frame)
    }
    frameId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(frameId)
  }, [running, speed, generation])

  function reset(config: SimulationConfig) {
    setRunning(false)
    remainder.current = 0
    run.current = createRun(config)
    setGeneration((value) => value + 1)
    setView(run.current.view)
  }

  return { ...view, running, setRunning, speed, setSpeed, reset }
}
