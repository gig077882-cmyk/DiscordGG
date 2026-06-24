export {}

declare global {
  class AudioWorkletProcessor {
    readonly port: MessagePort
    process(inputs: Float32Array[][], outputs: Float32Array[][], parameters?: Record<string, Float32Array>): boolean
  }

  function registerProcessor(name: string, processorCtor: new () => AudioWorkletProcessor): void
}
