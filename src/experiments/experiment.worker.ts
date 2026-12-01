import { runExperiment, type ExperimentInput } from './runner'

self.onmessage = ({ data }: MessageEvent<ExperimentInput>) => {
  try {
    const result = runExperiment(data, (completed) => self.postMessage({ type: 'progress', completed }))
    self.postMessage({ type: 'complete', result })
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'Experiment failed.' })
  }
}
