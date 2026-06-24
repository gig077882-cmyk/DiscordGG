import { createContext, useContext, useMemo, useState, useCallback, useRef, useEffect, type ReactNode } from 'react'
import { connectSocket } from '@/lib/api'
import { useSettings } from '@/hooks/use-settings'
import { createNoiseSuppressedStream } from '@/lib/noise-suppressor'

export type ScreenShareResolution = '480p' | '720p' | '1080p' | '1440p' | '2160p'
export type ScreenShareFps = 5 | 10 | 15 | 30 | 60

export interface CallParticipant {
  id: string
  username: string
  avatar?: string
}

export interface ActiveCall {
  id: string
  type: 'voice' | 'video'
  participant: CallParticipant
  isOutgoing: boolean
  status: 'ringing' | 'connecting' | 'connected' | 'ended'
}

export interface IncomingCall {
  id: string
  type: 'voice' | 'video'
  caller: CallParticipant
}

interface CallContextValue {
  activeCall: ActiveCall | null
  incomingCall: IncomingCall | null
  isMuted: boolean
  isDeafened: boolean
  isVideoEnabled: boolean
  isScreenSharing: boolean
  screenShareResolution: ScreenShareResolution
  screenShareFps: ScreenShareFps
  localStream: MediaStream | null
  remoteStream: MediaStream | null
  screenShareStream: MediaStream | null
  startCall: (participant: CallParticipant, type: 'voice' | 'video') => void
  acceptCall: () => void
  declineCall: () => void
  endCall: () => void
  toggleMute: () => void
  toggleDeafen: () => void
  toggleVideo: () => void
  startScreenShare: () => Promise<void>
  stopScreenShare: () => void
  setScreenShareResolution: (resolution: ScreenShareResolution) => void
  setScreenShareFps: (fps: ScreenShareFps) => void
}

const CallContext = createContext<CallContextValue | null>(null)

const iceServers: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

const resolutionDimensions: Record<ScreenShareResolution, { width: number; height: number }> = {
  '480p': { width: 854, height: 480 },
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
  '1440p': { width: 2560, height: 1440 },
  '2160p': { width: 3840, height: 2160 },
}

function getScreenShareConstraints(resolution: ScreenShareResolution, fps: ScreenShareFps): MediaTrackConstraints {
  const dims = resolutionDimensions[resolution]
  return {
    width: { ideal: dims.width },
    height: { ideal: dims.height },
    frameRate: { ideal: fps },
  }
}

export function CallProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null)
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [isDeafened, setIsDeafened] = useState(false)
  const [isVideoEnabled, setIsVideoEnabled] = useState(true)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [screenShareResolution, setScreenShareResolutionState] = useState<ScreenShareResolution>(
    (settings.screenShareResolution as ScreenShareResolution) || '1080p'
  )
  const [screenShareFps, setScreenShareFpsState] = useState<ScreenShareFps>(
    (settings.screenShareFps as ScreenShareFps) || 30
  )

  useEffect(() => {
    setScreenShareResolutionState((settings.screenShareResolution as ScreenShareResolution) || '1080p')
  }, [settings.screenShareResolution])

  useEffect(() => {
    setScreenShareFpsState((settings.screenShareFps as ScreenShareFps) || 30)
  }, [settings.screenShareFps])

  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [screenShareStream, setScreenShareStream] = useState<MediaStream | null>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const callIdRef = useRef<string | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const suppressorCloseRef = useRef<(() => void) | null>(null)
  const screenShareStreamRef = useRef<MediaStream | null>(null)

  const cleanup = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close()
      pcRef.current = null
    }
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    screenShareStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenShareStreamRef.current = null
    suppressorCloseRef.current?.()
    suppressorCloseRef.current = null
    setLocalStream(null)
    setRemoteStream(null)
    setScreenShareStream(null)
    setIsMuted(false)
    setIsDeafened(false)
    setIsVideoEnabled(true)
    setIsScreenSharing(false)
    callIdRef.current = null
  }, [])

  const createPeerConnection = useCallback(
    (socket: ReturnType<typeof connectSocket>, callId: string) => {
      const pc = new RTCPeerConnection({ iceServers })
      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('call:ice_candidate', { callId, candidate: e.candidate.toJSON() })
        }
      }
      pc.ontrack = (e) => {
        setRemoteStream(e.streams[0])
      }
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setActiveCall((prev) => (prev ? { ...prev, status: 'connected' } : prev))
        }
      }
      pcRef.current = pc
      return pc
    },
    []
  )

  const getMedia = useCallback(
    async (type: 'voice' | 'video') => {
      const useAdvancedNs = !!settings.noiseSuppression
      const constraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: !!settings.echoCancellation,
          // Disable browser noise suppression when RNNoise is active to avoid double processing.
          noiseSuppression: !useAdvancedNs,
          autoGainControl: !!settings.autoGainControl,
        },
        video: type === 'video',
      }
      const rawStream = await navigator.mediaDevices.getUserMedia(constraints)

      if (useAdvancedNs && rawStream.getAudioTracks().length > 0) {
        try {
          const { outputStream, close } = await createNoiseSuppressedStream(rawStream)
          suppressorCloseRef.current = close
          localStreamRef.current = outputStream
          setLocalStream(outputStream)
          return outputStream
        } catch (err) {
          console.warn('Advanced noise suppression failed, falling back to browser NS', err)
        }
      }

      localStreamRef.current = rawStream
      setLocalStream(rawStream)
      return rawStream
    },
    [settings.echoCancellation, settings.noiseSuppression, settings.autoGainControl]
  )

  const replaceVideoTrack = useCallback((track: MediaStreamTrack | null) => {
    const pc = pcRef.current
    if (!pc) return
    const sender =
      pc.getSenders().find((s) => s.track?.kind === 'video') ?? pc.getSenders().find((s) => s.track === null)
    if (sender) {
      sender.replaceTrack(track).catch(console.error)
    } else if (track) {
      const stream = screenShareStreamRef.current ?? new MediaStream([track])
      pc.addTrack(track, stream)
    }
  }, [])

  const startCall = useCallback(
    async (participant: CallParticipant, type: 'voice' | 'video') => {
      const callId = `call-${Date.now()}`
      callIdRef.current = callId
      setActiveCall({
        id: callId,
        type,
        participant,
        isOutgoing: true,
        status: 'ringing',
      })
      setIsVideoEnabled(type === 'video')

      const socket = connectSocket()
      socket.emit('call:initiate', { callId, calleeId: participant.id, type })

      try {
        const stream = await getMedia(type)
        const pc = createPeerConnection(socket, callId)
        if (type === 'voice') {
          pc.addTransceiver('video', { direction: 'sendrecv' })
        }
        stream.getTracks().forEach((track) => pc.addTrack(track, stream))
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        socket.emit('call:offer', { callId, offer })
      } catch (err) {
        console.error('Failed to start call', err)
        cleanup()
        setActiveCall(null)
      }
    },
    [cleanup, createPeerConnection, getMedia]
  )

  const acceptCall = useCallback(async () => {
    if (!incomingCall) return
    const callId = incomingCall.id
    callIdRef.current = callId
    setActiveCall({
      id: callId,
      type: incomingCall.type,
      participant: incomingCall.caller,
      isOutgoing: false,
      status: 'connecting',
    })
    setIncomingCall(null)
    setIsVideoEnabled(incomingCall.type === 'video')

    const socket = connectSocket()
    socket.emit('call:accept', { callId })

    try {
      const stream = await getMedia(incomingCall.type)
      const pc = createPeerConnection(socket, callId)
      if (incomingCall.type === 'voice') {
        pc.addTransceiver('video', { direction: 'sendrecv' })
      }
      stream.getTracks().forEach((track) => pc.addTrack(track, stream))
    } catch (err) {
      console.error('Failed to accept call', err)
      cleanup()
      setActiveCall(null)
    }
  }, [incomingCall, cleanup, createPeerConnection, getMedia])

  const declineCall = useCallback(() => {
    if (incomingCall) {
      const socket = connectSocket()
      socket.emit('call:decline', { callId: incomingCall.id })
    }
    setIncomingCall(null)
  }, [incomingCall])

  const endCall = useCallback(() => {
    if (callIdRef.current) {
      const socket = connectSocket()
      socket.emit('call:end', { callId: callIdRef.current })
    }
    setActiveCall((prev) => (prev ? { ...prev, status: 'ended' } : prev))
    cleanup()
    setTimeout(() => setActiveCall(null), 300)
  }, [cleanup])

  const toggleMute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = isMuted
    })
    setIsMuted((prev) => !prev)
  }, [isMuted])

  const toggleDeafen = useCallback(() => {
    setIsDeafened((prev) => {
      const next = !prev
      if (next) {
        setIsMuted(true)
        localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = false))
      } else {
        localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = true))
        setIsMuted(false)
      }
      return next
    })
  }, [])

  const toggleVideo = useCallback(() => {
    if (isScreenSharing) return
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !isVideoEnabled
    })
    setIsVideoEnabled((prev) => !prev)
  }, [isVideoEnabled, isScreenSharing])

  const stopScreenShare = useCallback(() => {
    screenShareStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenShareStreamRef.current = null
    setScreenShareStream(null)
    setIsScreenSharing(false)

    const cameraTrack = localStreamRef.current?.getVideoTracks()[0]
    if (cameraTrack && activeCall?.type === 'video') {
      cameraTrack.enabled = isVideoEnabled
      replaceVideoTrack(cameraTrack)
    } else {
      replaceVideoTrack(null)
    }
  }, [activeCall?.type, isVideoEnabled, replaceVideoTrack])

  const startScreenShare = useCallback(async () => {
    if (!activeCall) return
    try {
      screenShareStreamRef.current?.getTracks().forEach((t) => t.stop())
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: getScreenShareConstraints(screenShareResolution, screenShareFps),
        audio: true,
      })
      screenShareStreamRef.current = stream
      setScreenShareStream(stream)
      setIsScreenSharing(true)

      const screenTrack = stream.getVideoTracks()[0]
      if (screenTrack) {
        screenTrack.onended = () => {
          stopScreenShare()
        }
        replaceVideoTrack(screenTrack)
      }
    } catch (err) {
      console.error('Failed to start screen share', err)
    }
  }, [activeCall, replaceVideoTrack, screenShareResolution, screenShareFps, stopScreenShare])

  const setScreenShareResolution = useCallback(
    (resolution: ScreenShareResolution) => {
      setScreenShareResolutionState(resolution)
      if (isScreenSharing) {
        startScreenShare()
      }
    },
    [isScreenSharing, startScreenShare]
  )

  const setScreenShareFps = useCallback(
    (fps: ScreenShareFps) => {
      setScreenShareFpsState(fps)
      if (isScreenSharing) {
        startScreenShare()
      }
    },
    [isScreenSharing, startScreenShare]
  )


  // Listen for signaling events
  useEffect(() => {
    const socket = connectSocket()

    const onIncoming = (data: { callId: string; callerId: string; type: 'voice' | 'video' }) => {
      setIncomingCall({
        id: data.callId,
        type: data.type,
        caller: { id: data.callerId, username: 'Incoming call' },
      })
    }

    const onAccepted = async (data: { callId: string }) => {
      setActiveCall((prev) => (prev && prev.id === data.callId ? { ...prev, status: 'connecting' } : prev))
    }

    const onOffer = async (data: { callId: string; offer: RTCSessionDescriptionInit }) => {
      if (!pcRef.current || callIdRef.current !== data.callId) return
      await pcRef.current.setRemoteDescription(data.offer)
      const answer = await pcRef.current.createAnswer()
      await pcRef.current.setLocalDescription(answer)
      socket.emit('call:answer', { callId: data.callId, answer })
    }

    const onAnswer = async (data: { callId: string; answer: RTCSessionDescriptionInit }) => {
      if (!pcRef.current || callIdRef.current !== data.callId) return
      await pcRef.current.setRemoteDescription(data.answer)
    }

    const onIceCandidate = async (data: { callId: string; candidate: RTCIceCandidateInit }) => {
      if (!pcRef.current || callIdRef.current !== data.callId) return
      await pcRef.current.addIceCandidate(data.candidate)
    }

    const onEnded = (data: { callId: string }) => {
      if (callIdRef.current !== data.callId) return
      cleanup()
      setActiveCall(null)
      setIncomingCall(null)
    }

    socket.on('call:incoming', onIncoming)
    socket.on('call:accepted', onAccepted)
    socket.on('call:offer', onOffer)
    socket.on('call:answer', onAnswer)
    socket.on('call:ice_candidate', onIceCandidate)
    socket.on('call:ended', onEnded)

    return () => {
      socket.off('call:incoming', onIncoming)
      socket.off('call:accepted', onAccepted)
      socket.off('call:offer', onOffer)
      socket.off('call:answer', onAnswer)
      socket.off('call:ice_candidate', onIceCandidate)
      socket.off('call:ended', onEnded)
    }
  }, [cleanup])

  const value = useMemo(
    () => ({
      activeCall,
      incomingCall,
      isMuted,
      isDeafened,
      isVideoEnabled,
      isScreenSharing,
      screenShareResolution,
      screenShareFps,
      localStream,
      remoteStream,
      screenShareStream,
      startCall,
      acceptCall,
      declineCall,
      endCall,
      toggleMute,
      toggleDeafen,
      toggleVideo,
      startScreenShare,
      stopScreenShare,
      setScreenShareResolution,
      setScreenShareFps,
    }),
    [
      activeCall,
      incomingCall,
      isMuted,
      isDeafened,
      isVideoEnabled,
      isScreenSharing,
      screenShareResolution,
      screenShareFps,
      localStream,
      remoteStream,
      screenShareStream,
      startCall,
      acceptCall,
      declineCall,
      endCall,
      toggleMute,
      toggleDeafen,
      toggleVideo,
      startScreenShare,
      stopScreenShare,
      setScreenShareResolution,
      setScreenShareFps,
    ]
  )

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCall() {
  const context = useContext(CallContext)
  if (!context) {
    throw new Error('useCall must be used within CallProvider')
  }
  return context
}
