import { Rnnoise } from '@shiguredo/rnnoise-wasm'

const PROCESSOR_NAME = 'rnnoise-processor'

class RNNoiseProcessor extends AudioWorkletProcessor {
  private denoiseState: ReturnType<Awaited<ReturnType<typeof Rnnoise.load>>['createDenoiseState']> | null = null
  private frameSize = 480
  private inputFifo: number[] = []
  private outputFifo: number[] = []
  private ready = false

  constructor() {
    super()
    void Rnnoise.load().then((rnnoise) => {
      this.frameSize = rnnoise.frameSize
      this.denoiseState = rnnoise.createDenoiseState()
      this.ready = true
    })
  }

  process(inputs: Float32Array[][], outputs: Float32Array[][]) {
    const input = inputs[0]?.[0]
    const output = outputs[0]?.[0]
    if (!output) return true

    if (!this.ready || !this.denoiseState || !input) {
      if (input) output.set(input)
      else output.fill(0)
      return true
    }

    for (let i = 0; i < input.length; i++) {
      this.inputFifo.push(input[i])
    }

    while (this.inputFifo.length >= this.frameSize) {
      const frame = new Float32Array(this.frameSize)
      for (let i = 0; i < this.frameSize; i++) {
        frame[i] = this.inputFifo.shift()!
      }
      this.denoiseState.processFrame(frame)
      for (let i = 0; i < this.frameSize; i++) {
        this.outputFifo.push(frame[i])
      }
    }

    for (let i = 0; i < output.length; i++) {
      output[i] = this.outputFifo.length > 0 ? this.outputFifo.shift()! : input[i] ?? 0
    }

    return true
  }
}

registerProcessor(PROCESSOR_NAME, RNNoiseProcessor)
