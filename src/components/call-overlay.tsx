import { useEffect, useRef, useState } from 'react'
import {
  PhoneOff,
  Mic,
  MicOff,
  Headphones,
  HeadphoneOff,
  Video,
  VideoOff,
  Phone,
  MonitorUp,
  MonitorX,
  Copy,
  Check,
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useCall, type ScreenShareResolution, type ScreenShareFps } from '@/context/call-context'
import { API_URL } from '@/lib/api'
import { cn } from '@/lib/utils'

export function CallOverlay() {
  const {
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
    endCall,
    toggleMute,
    toggleDeafen,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    setScreenShareResolution,
    setScreenShareFps,
  } = useCall()

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const screenVideoRef = useRef<HTMLVideoElement>(null)
  const [remoteHasVideo, setRemoteHasVideo] = useState(false)

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
    }
    if (!remoteStream) {
      setRemoteHasVideo(false)
      return
    }
    const update = () => setRemoteHasVideo(remoteStream.getVideoTracks().some((t) => t.readyState !== 'ended'))
    update()
    remoteStream.addEventListener('addtrack', update)
    remoteStream.addEventListener('removetrack', update)
    return () => {
      remoteStream.removeEventListener('addtrack', update)
      remoteStream.removeEventListener('removetrack', update)
    }
  }, [remoteStream])

  useEffect(() => {
    if (screenVideoRef.current && screenShareStream) {
      screenVideoRef.current.srcObject = screenShareStream
    }
  }, [screenShareStream])

  if (incomingCall) {
    return <IncomingCallModal />
  }

  if (!activeCall) return null

  const avatarUrl = activeCall.participant.avatar
    ? activeCall.participant.avatar.startsWith('http')
      ? activeCall.participant.avatar
      : `${API_URL}${activeCall.participant.avatar}`
    : undefined

  const hasLocalVideo = (localStream?.getVideoTracks().length ?? 0) > 0
  const showRemoteVideo = activeCall.type === 'video' || remoteHasVideo || isScreenSharing

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 p-6">
      {showRemoteVideo && (
        <div className="absolute inset-4 overflow-hidden rounded-xl">
          <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-contain" />
          {hasLocalVideo && (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute bottom-4 right-4 h-32 w-24 rounded-lg border-2 border-white/20 object-cover"
            />
          )}
        </div>
      )}

      {isScreenSharing && (
        <div className="pointer-events-none absolute left-4 top-4 z-20 w-64 overflow-hidden rounded-lg border-2 border-white/20 bg-black/60">
          <video ref={screenVideoRef} autoPlay playsInline muted className="h-full w-full object-contain" />
          <div className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">
            You are presenting
          </div>
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center gap-4">
        {activeCall.type === 'voice' && !isScreenSharing && (
          <Avatar className="h-24 w-24">
            <AvatarImage src={avatarUrl} alt={activeCall.participant.username} />
            <AvatarFallback className="bg-brand text-3xl text-white">
              {activeCall.participant.username.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        )}
        <div className="text-center">
          <ParticipantInfo participant={activeCall.participant} />
          <div className="mt-1 text-sm text-text-muted">
            {activeCall.status === 'ringing' && 'Calling...'}
            {activeCall.status === 'connecting' && 'Connecting...'}
            {activeCall.status === 'connected' && 'Connected'}
            {activeCall.status === 'ended' && 'Call ended'}
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-auto flex flex-wrap items-center justify-center gap-4 pb-8">
        <CallControl icon={isMuted ? MicOff : Mic} label={isMuted ? 'Unmute' : 'Mute'} onClick={toggleMute} active={isMuted} />
        <CallControl
          icon={isDeafened ? HeadphoneOff : Headphones}
          label={isDeafened ? 'Undeafen' : 'Deafen'}
          onClick={toggleDeafen}
          active={isDeafened}
        />
        {(activeCall.type === 'video' || isScreenSharing) && (
          <CallControl
            icon={isVideoEnabled ? Video : VideoOff}
            label={isVideoEnabled ? 'Turn off video' : 'Turn on video'}
            onClick={toggleVideo}
            active={!isVideoEnabled}
            disabled={isScreenSharing}
          />
        )}
        <ScreenShareControl
          isScreenSharing={isScreenSharing}
          resolution={screenShareResolution}
          fps={screenShareFps}
          onToggle={isScreenSharing ? stopScreenShare : () => startScreenShare()}
          onResolutionChange={setScreenShareResolution}
          onFpsChange={setScreenShareFps}
        />
        <CallControl icon={PhoneOff} label="End call" onClick={endCall} destructive />
      </div>
    </div>
  )
}

function IncomingCallModal() {
  const { incomingCall, acceptCall, declineCall } = useCall()
  if (!incomingCall) return null

  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/90 p-6">
      <Avatar className="h-24 w-24">
        <AvatarFallback className="bg-brand text-3xl text-white">
          {incomingCall.caller.username.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="mt-4 text-center">
        <ParticipantInfo participant={incomingCall.caller} />
        <div className="mt-1 text-sm text-text-muted">
          Incoming {incomingCall.type === 'video' ? 'video' : 'voice'} call
        </div>
      </div>
      <div className="mt-10 flex items-center gap-4">
        <CallControl icon={PhoneOff} label="Decline" onClick={declineCall} destructive />
        <CallControl icon={Phone} label="Accept" onClick={acceptCall} />
      </div>
    </div>
  )
}

function ParticipantInfo({ participant }: { participant: { id: string; username: string } }) {
  const [copied, setCopied] = useState<'username' | 'id' | null>(null)

  const copy = async (type: 'username' | 'id') => {
    try {
      await navigator.clipboard.writeText(type === 'username' ? participant.username : participant.id)
      setCopied(type)
      setTimeout(() => setCopied(null), 2000)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-2">
        <span className="text-2xl font-semibold text-white">{participant.username}</span>
        <CopyButton
          label="Copy username"
          copied={copied === 'username'}
          onClick={() => copy('username')}
        />
      </div>
      <div className="flex items-center gap-2 text-text-muted">
        <span className="text-xs">ID: {participant.id}</span>
        <CopyButton label="Copy user ID" copied={copied === 'id'} onClick={() => copy('id')} />
      </div>
    </div>
  )
}

function CopyButton({
  label,
  copied,
  onClick,
}: {
  label: string
  copied: boolean
  onClick?: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className="rounded p-1 text-text-muted transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-4 w-4 text-status-online" /> : <Copy className="h-4 w-4" />}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="border-none bg-bg-floating text-text-normal">
        {copied ? 'Copied!' : label}
      </TooltipContent>
    </Tooltip>
  )
}

function ScreenShareControl({
  isScreenSharing,
  resolution,
  fps,
  onToggle,
  onResolutionChange,
  onFpsChange,
}: {
  isScreenSharing: boolean
  resolution: ScreenShareResolution
  fps: ScreenShareFps
  onToggle: () => void
  onResolutionChange: (r: ScreenShareResolution) => void
  onFpsChange: (f: ScreenShareFps) => void
}) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-bg-tertiary p-1">
      <CallControl
        icon={isScreenSharing ? MonitorX : MonitorUp}
        label={isScreenSharing ? 'Stop sharing' : 'Share screen'}
        onClick={onToggle}
        active={isScreenSharing}
      />
      <Select value={resolution} onValueChange={(v) => onResolutionChange(v as ScreenShareResolution)}>
        <SelectTrigger
          aria-label="Screen share resolution"
          className="h-8 w-24 border-0 bg-transparent text-xs text-text-normal hover:bg-white/5 focus:ring-0"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="border-none bg-bg-floating text-text-normal">
          <SelectItem value="480p">480p</SelectItem>
          <SelectItem value="720p">720p</SelectItem>
          <SelectItem value="1080p">1080p</SelectItem>
          <SelectItem value="1440p">1440p</SelectItem>
          <SelectItem value="2160p">4K</SelectItem>
        </SelectContent>
      </Select>
      <Select value={String(fps)} onValueChange={(v) => onFpsChange(Number(v) as ScreenShareFps)}>
        <SelectTrigger
          aria-label="Screen share FPS"
          className="h-8 w-20 border-0 bg-transparent text-xs text-text-normal hover:bg-white/5 focus:ring-0"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="border-none bg-bg-floating text-text-normal">
          <SelectItem value="5">5 FPS</SelectItem>
          <SelectItem value="10">10 FPS</SelectItem>
          <SelectItem value="15">15 FPS</SelectItem>
          <SelectItem value="30">30 FPS</SelectItem>
          <SelectItem value="60">60 FPS</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

function CallControl({
  icon: Icon,
  label,
  onClick,
  active,
  destructive,
  disabled,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick?: () => void
  active?: boolean
  destructive?: boolean
  disabled?: boolean
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className={cn(
            'flex h-14 w-14 items-center justify-center rounded-full transition-colors',
            destructive ? 'bg-danger text-white hover:bg-danger-hover' : '',
            active && !destructive ? 'bg-bg-tertiary text-danger' : '',
            !active && !destructive ? 'bg-bg-tertiary text-text-normal hover:bg-bg-modifier-hover' : '',
            disabled && 'cursor-not-allowed opacity-40'
          )}
        >
          <Icon className="h-6 w-6" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="border-none bg-bg-floating text-text-normal">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
