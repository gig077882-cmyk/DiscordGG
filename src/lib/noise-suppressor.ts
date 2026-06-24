import workletUrl from './rnnoise-worklet.ts?worker&url'

interface SuppressorHandle {
  outputStream: MediaStream
  close: () => void
}

export async function createNoiseSuppressedStream(inputStream: MediaStream): Promise<SuppressorHandle> {
  const audioTracks = inputStream.getAudioTracks()
  if (audioTracks.length === 0) {
    return { outputStream: inputStream, close: () => {} }
  }

  // Prefer AudioWorklet (off main thread). Fall back to ScriptProcessorNode if unavailable.
  try {
    return await createWorkletSuppressedStream(inputStream)
  } catch (err) {
    console.warn('AudioWorklet noise suppression failed, falling back to ScriptProcessorNode', err)
    const { createScriptProcessorSuppressedStream } = await import('./script-processor-fallback')
    return createScriptProcessorSuppressedStream(inputStream)
  }
}

async function createWorkletSuppressedStream(inputStream: MediaStream): Promise<SuppressorHandle> {
  if (!window.AudioContext && !(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) {
    throw new Error('AudioContext not supported')
  }
  if (!('audioWorklet' in AudioContext.prototype)) {
    throw new Error('AudioWorklet not supported')
  }

  const audioContext = new AudioContext({ sampleRate: 48000 })
  await audioContext.audioWorklet.addModule(workletUrl)

  const source = audioContext.createMediaStreamSource(new MediaStream([inputStream.getAudioTracks()[0]]))
  const workletNode = new AudioWorkletNode(audioContext, 'rnnoise-processor', {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
  })
  const destination = audioContext.createMediaStreamDestination()

  source.connect(workletNode)
  workletNode.connect(destination)

  const outputStream = new MediaStream([destination.stream.getAudioTracks()[0], ...inputStream.getVideoTracks()])

  const close = () => {
    try {
      workletNode.disconnect()
      source.disconnect()
      destination.disconnect()
      void audioContext.close()
    } catch {
      // ignore cleanup errors
    }
  }

  return { outputStream, close }
}
