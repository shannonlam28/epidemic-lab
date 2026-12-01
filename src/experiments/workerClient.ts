import type { ExperimentInput, ExperimentResult } from './runner'

type WorkerReply = { type: 'progress'; completed: number } |
  { type: 'complete'; result: ExperimentResult } | { type: 'error'; message: string }

export function startExperiment(worker: Worker, input: ExperimentInput, callbacks: {
  progress: (completed: number) => void
  complete: (result: ExperimentResult) => void
  error: (message: string) => void
}) {
  let active = true
  function stop() {
    if (!active) return
    active = false
    worker.onmessage = null
    worker.onerror = null
    worker.onmessageerror = null
    worker.terminate()
  }
  function fail(message: string) {
    if (!active) return
    stop()
    callbacks.error(message)
  }

  worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
    if (!active) return
    if (data.type === 'progress') callbacks.progress(data.completed)
    if (data.type === 'complete') {
      stop()
      callbacks.complete(data.result)
    }
    if (data.type === 'error') fail(data.message)
  }
  worker.onerror = () => fail('The experiment worker could not complete the run.')
  worker.onmessageerror = () => fail('The experiment worker returned unreadable results.')
  try {
    worker.postMessage(input)
  } catch {
    fail('The experiment could not start.')
  }
  return active ? stop : null
}
