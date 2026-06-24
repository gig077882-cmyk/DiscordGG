import { Rnnoise } from '@shiguredo/rnnoise-wasm'

interface SuppressorHandle {
  outputStream: MediaStream
  close: () => void
}

export async function createScriptProcessorSuppressedStream(inputStream: MediaStream): Promise<SuppressorHandle> {
  const rnnoise = await Rnnoise.load()
  const denoiseState = rnnoise.createDenoiseState()
  const frameSize = rnnoise.frameSize

  const audioContext = new AudioContext({ sampleRate: 48000 })
  const source = audioContext.createMediaStreamSource(new MediaStream([inputStream.getAudioTracks()[0]]))
  const processor = audioContext.createScriptProcessor(4096, 1, 1)
  const destination = audioContext.createMediaStreamDestination()

  const inputFifo: number[] = []
  const outputFifo: number[] = []

  processor.onaudioprocess = (event) => {
    const input = event.inputBuffer.getChannelData(0)
    const output = event.outputBuffer.getChannelData(0)

    for (let i = 0; i < input.length; i++) {
      inputFifo.push(input[i])
    }

    while (inputFifo.length >= frameSize) {
      const frame = new Float32Array(frameSize)
      for (let i = 0; i < frameSize; i++) {
        frame[i] = inputFifo.shift()!
      }
      denoiseState.processFrame(frame)
      for (let i = 0; i < frameSize; i++) {
        outputFifo.push(frame[i])
      }
    }

    for (let i = 0; i < output.length; i++) {
      output[i] = outputFifo.length > 0 ? outputFifo.shift()! : input[i] ?? 0
    }
  }

  source.connect(processor)
  processor.connect(destination)

  const outputStream = new MediaStream([destination.stream.getAudioTracks()[0], ...inputStream.getVideoTracks()])

  const close = () => {
    try {
      processor.disconnect()
      source.disconnect()
      destination.disconnect()
      void audioContext.close()
      denoiseState.destroy()
    } catch {
      // ignore cleanup errors
    }
  }

  return { outputStream, close }
}
