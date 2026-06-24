import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User, IdCard, Shield, CheckCircle, Bell, Monitor, Accessibility, Globe, Mic, LogOut, X, MoreHorizontal, Camera,
  Moon, Sun, Video, Headphones, Keyboard, Cpu, Volume2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { currentUser } from '@/data/mock'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-context'
import { api, API_URL } from '@/lib/api'
import { useSettings } from '@/hooks/use-settings'
import type { ScreenShareResolution, ScreenShareFps } from '@/context/call-context'

const sidebarGroups = [
  {
    title: 'User Settings',
    items: [
      { id: 'account', label: 'My Account', icon: User },
      { id: 'profiles', label: 'Profiles', icon: IdCard },
      { id: 'privacy', label: 'Privacy & Safety', icon: Shield },
      { id: 'apps', label: 'Authorized Apps', icon: CheckCircle },
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'appearance', label: 'Appearance', icon: Monitor },
      { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
    ],
  },
  {
    title: 'App Settings',
    items: [
      { id: 'language', label: 'Language', icon: Globe },
      { id: 'voice', label: 'Voice & Video', icon: Mic },
      { id: 'keybinds', label: 'Keybinds', icon: Keyboard },
      { id: 'advanced', label: 'Advanced', icon: Cpu },
      { id: 'logout', label: 'Log Out', icon: LogOut },
    ],
  },
]

export default function SettingsPage() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [active, setActive] = useState('account')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6">
      <div className="flex h-[720px] w-full max-w-[1100px] overflow-hidden rounded-[4px] bg-bg-floating shadow-2xl">
        <aside className="w-[220px] shrink-0 overflow-y-auto bg-bg-secondary p-4">
          {sidebarGroups.map((group) => (
            <div key={group.title} className="mb-4">
              <div className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-text-muted">{group.title}</div>
              <nav className="flex flex-col gap-[2px]">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (item.id === 'logout' ? handleLogout() : setActive(item.id))}
                    className={cn(
                      'flex items-center gap-2 rounded-[4px] px-2 py-1.5 text-sm font-medium',
                      active === item.id && 'bg-[#404249] text-white',
                      active !== item.id && 'text-interactive-normal hover:bg-bg-modifier-hover hover:text-interactive-hover'
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>
          ))}

          <div className="mt-6 px-2 text-[10px] leading-tight text-text-muted">
            <div className="font-semibold text-brand">Discord Analog</div>
            <div className="mt-1">Stable 0.0.1</div>
          </div>
        </aside>

        <main className="relative flex-1 overflow-y-auto bg-bg-primary px-10 py-[60px]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full text-interactive-normal hover:bg-bg-modifier-hover hover:text-interactive-hover"
            aria-label="Close settings"
          >
            <X className="h-6 w-6" />
          </button>

          {active === 'account' && <MyAccount />}
          {active === 'profiles' && <Profiles />}
          {active === 'privacy' && <PrivacySafety />}
          {active === 'apps' && <AuthorizedApps />}
          {active === 'notifications' && <Notifications />}
          {active === 'appearance' && <Appearance />}
          {active === 'accessibility' && <AccessibilitySettings />}
          {active === 'language' && <Language />}
          {active === 'voice' && <VoiceVideo />}
          {active === 'keybinds' && <Keybinds />}
          {active === 'advanced' && <Advanced />}
        </main>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[700px]">
      <h2 className="mb-5 text-xl font-semibold text-[#F2F3F5]">{title}</h2>
      {children}
    </div>
  )
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-black/10 py-4 last:border-0">
      <div>
        <div className="text-base font-medium text-text-normal">{label}</div>
        {description && <div className="mt-1 text-sm text-text-muted">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function avatarUrl(avatar?: string | null) {
  if (!avatar) return undefined
  return avatar.startsWith('http') ? avatar : `${API_URL}${avatar}`
}

function MyAccount() {
  const { user, setUser } = useAuth()
  const [avatar, setAvatar] = useState(avatarUrl(user?.avatar ?? currentUser.avatar))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [displayName, setDisplayName] = useState(user?.username ?? currentUser.displayName ?? currentUser.name)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pendingFileRef = useRef<File | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    pendingFileRef.current = file
    setAvatar(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const formData = new FormData()
      if (pendingFileRef.current) {
        formData.append('avatar', pendingFileRef.current)
      }
      if (displayName.trim()) {
        formData.append('username', displayName.trim())
      }
      const updated = await api('/users/me', { method: 'PATCH', body: formData })
      setAvatar(avatarUrl(updated.avatar))
      setUser?.(updated)
      setDialogOpen(false)
      pendingFileRef.current = null
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section title="My Account">
      <div className="mb-6 overflow-hidden rounded-lg bg-bg-floating">
        <div className="h-[100px] bg-gradient-to-r from-brand to-[#EB459E]" />
        <div className="relative px-4 pb-4">
          <div className="absolute -top-[42px] left-4 h-[84px] w-[84px] rounded-full border-[6px] border-bg-floating bg-brand">
            <Avatar className="h-full w-full">
              <AvatarImage src={avatar} alt={currentUser.name} />
              <AvatarFallback className="bg-brand text-xl text-white">{currentUser.name.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="absolute bottom-1 right-1 h-5 w-5 rounded-full border-4 border-bg-floating bg-status-online" />
          </div>

          <div className="flex items-start justify-end gap-2 pt-3">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-[3px] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover">
                  Edit User Profile
                </Button>
              </DialogTrigger>
              <DialogContent className="border-none bg-bg-floating text-text-normal sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-text-normal">Edit User Profile</DialogTitle>
                  <DialogDescription className="text-text-muted">
                    Update your display name and avatar.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative h-20 w-20">
                      <Avatar className="h-full w-full">
                        <AvatarImage src={avatar} alt={displayName} />
                        <AvatarFallback className="bg-brand text-2xl text-white">{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 hover:opacity-100"
                        aria-label="Change avatar"
                      >
                        <Camera className="h-6 w-6" />
                      </button>
                      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                    </div>
                    <span className="text-xs text-text-muted">Click the avatar to upload a new image</span>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="displayName" className="text-text-normal">Display Name</Label>
                    <Input
                      id="displayName"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="bg-bg-tertiary text-text-normal placeholder:text-text-muted"
                    />
                  </div>
                </div>
                <DialogFooter className="border-t border-black/20 bg-transparent">
                  <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="rounded-[3px] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button className="rounded-[3px] bg-[#4E5058] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D6F78]">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-8">
            <div className="text-2xl font-semibold text-white">{user?.username ?? currentUser.displayName}</div>
            <div className="text-sm text-[#B5BAC1]">{user?.email ?? currentUser.name}</div>
          </div>

          <div className="mt-6 space-y-3">
            <InfoField label="Display Name" value={user?.username ?? currentUser.displayName ?? currentUser.name} />
            <InfoField label="Username" value={user?.username ?? currentUser.name} copyable />
            <InfoField label="User ID" value={user?.id ?? currentUser.id} copyable />
            <InfoField label="Email" value={user?.email ?? 'user@example.com'} />
            <InfoField label="Phone Number" value="Not provided" />
          </div>
        </div>
      </div>

      <div className="mb-6 rounded-lg bg-bg-floating p-4">
        <h3 className="mb-4 text-base font-semibold text-white">Password and Authentication</h3>
        <Button className="rounded-[3px] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover">
          Change Password
        </Button>
        <div className="mt-4 text-xs text-text-muted">Two-Factor Authentication is currently disabled.</div>
      </div>

      <div className="rounded-lg bg-bg-floating p-4">
        <h3 className="mb-4 text-base font-semibold text-white">Account Removal</h3>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-white">Delete Account</div>
            <div className="text-xs text-text-muted">This action cannot be undone.</div>
          </div>
          <Button className="rounded-[3px] bg-danger px-4 py-2 text-sm font-medium text-white hover:bg-danger-hover">
            Delete Account
          </Button>
        </div>
      </div>
    </Section>
  )
}

function Profiles() {
  return (
    <Section title="Profiles">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="About Me" description="Brief introduction visible on your profile.">
          <Button variant="secondary" size="sm">Edit</Button>
        </SettingRow>
        <SettingRow label="Profile Banner" description="Upload a custom banner image.">
          <Button variant="secondary" size="sm">Upload</Button>
        </SettingRow>
        <SettingRow label="Avatar Decoration" description="Choose a frame for your avatar.">
          <Button variant="secondary" size="sm">Shop</Button>
        </SettingRow>
      </div>
    </Section>
  )
}

function PrivacySafety() {
  const { settings, setSetting } = useSettings()
  const dmFromServerMembers = !!settings.showDmFromServerMembers
  const showActivityStatus = !!settings.showActivityStatus
  const readReceipts = !!settings.readReceipts
  const friendRequests = settings.friendRequests !== false

  return (
    <Section title="Privacy & Safety">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="Safe Direct Messaging" description="Scan DMs from everyone for explicit content.">
          <Switch defaultChecked />
        </SettingRow>
        <SettingRow label="Friend Requests" description="Allow friend requests from everyone.">
          <Switch checked={friendRequests} onCheckedChange={(v) => setSetting('friendRequests', v)} />
        </SettingRow>
        <SettingRow label="DMs from Server Members" description="Allow server members to message you directly.">
          <Switch checked={dmFromServerMembers} onCheckedChange={(v) => setSetting('showDmFromServerMembers', v)} />
        </SettingRow>
        <SettingRow label="Activity Status" description="Show current activity as a status message.">
          <Switch checked={showActivityStatus} onCheckedChange={(v) => setSetting('showActivityStatus', v)} />
        </SettingRow>
        <SettingRow label="Read Receipts" description="Let others see when you read their messages.">
          <Switch checked={readReceipts} onCheckedChange={(v) => setSetting('readReceipts', v)} />
        </SettingRow>
      </div>
    </Section>
  )
}

function AuthorizedApps() {
  return (
    <Section title="Authorized Apps">
      <div className="rounded-lg bg-bg-floating p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-bg-tertiary">
          <CheckCircle className="h-8 w-8 text-text-muted" />
        </div>
        <h3 className="text-base font-semibold text-white">No authorized apps</h3>
        <p className="mt-1 text-sm text-text-muted">Apps you authorize will appear here.</p>
      </div>
    </Section>
  )
}

function Notifications() {
  const { settings, setSetting } = useSettings()
  const desktopNotifications = !!settings.desktopNotifications
  const messageNotifications = !!settings.messageNotifications
  const friendRequestNotifications = !!settings.friendRequestNotifications
  const callNotifications = !!settings.callNotifications
  const sounds = !!settings.sounds

  return (
    <Section title="Notifications">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="Enable Desktop Notifications" description="Show notifications on your desktop.">
          <Switch checked={desktopNotifications} onCheckedChange={(v) => setSetting('desktopNotifications', v)} />
        </SettingRow>
        <SettingRow label="Message Notifications" description="Notify for all messages in servers.">
          <Switch checked={messageNotifications} onCheckedChange={(v) => setSetting('messageNotifications', v)} />
        </SettingRow>
        <SettingRow label="Friend Request Notifications" description="Notify when you receive a friend request.">
          <Switch checked={friendRequestNotifications} onCheckedChange={(v) => setSetting('friendRequestNotifications', v)} />
        </SettingRow>
        <SettingRow label="Call Notifications" description="Notify when you receive a voice or video call.">
          <Switch checked={callNotifications} onCheckedChange={(v) => setSetting('callNotifications', v)} />
        </SettingRow>
        <SettingRow label="Sounds" description="Play sounds for notifications and calls.">
          <Switch checked={sounds} onCheckedChange={(v) => setSetting('sounds', v)} />
        </SettingRow>
      </div>
    </Section>
  )
}

function Appearance() {
  const { settings, setSetting } = useSettings()
  const theme = (settings.theme as string) || 'dark'
  const messageDisplay = (settings.messageDisplay as string) || 'cozy'
  const emojiReactions = !!settings.emojiReactions
  const compactMode = !!settings.compactMode
  const fontSize = (settings.fontSize as number) || 16

  return (
    <Section title="Appearance">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="Theme" description="Choose between dark and light themes.">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSetting('theme', 'dark')}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded bg-bg-tertiary',
                theme === 'dark' ? 'text-text-normal' : 'text-text-muted'
              )}
            >
              <Moon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSetting('theme', 'light')}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded bg-bg-tertiary',
                theme === 'light' ? 'text-text-normal' : 'text-text-muted'
              )}
            >
              <Sun className="h-4 w-4" />
            </button>
          </div>
        </SettingRow>
        <SettingRow label="Message Display" description="Cozy or compact message density.">
          <Button variant="secondary" size="sm" onClick={() => setSetting('messageDisplay', messageDisplay === 'cozy' ? 'compact' : 'cozy')}>
            {messageDisplay === 'cozy' ? 'Cozy' : 'Compact'}
          </Button>
        </SettingRow>
        <SettingRow label="Compact Mode" description="Reduce padding and spacing throughout the app.">
          <Switch checked={compactMode} onCheckedChange={(v) => setSetting('compactMode', v)} />
        </SettingRow>
        <SettingRow label="Font Size" description={`Base font size: ${fontSize}px`}>
          <div className="flex w-40 items-center gap-3">
            <span className="text-xs text-text-muted">12</span>
            <Slider
              value={[fontSize]}
              min={12}
              max={20}
              step={1}
              onValueChange={([v]) => setSetting('fontSize', v)}
            />
            <span className="text-xs text-text-muted">20</span>
          </div>
        </SettingRow>
        <SettingRow label="Show Emoji Reactions" description="Display emoji reactions on messages.">
          <Switch checked={emojiReactions} onCheckedChange={(v) => setSetting('emojiReactions', v)} />
        </SettingRow>
      </div>
    </Section>
  )
}

function AccessibilitySettings() {
  const { settings, setSetting } = useSettings()
  const reducedMotion = !!settings.reducedMotion
  const stickyKeys = !!settings.stickyKeys
  const highContrast = !!settings.highContrast

  return (
    <Section title="Accessibility">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="Reduced Motion" description="Disable animations throughout the app.">
          <Switch checked={reducedMotion} onCheckedChange={(v) => setSetting('reducedMotion', v)} />
        </SettingRow>
        <SettingRow label="Sticky Keys" description="Enable keyboard shortcut helpers.">
          <Switch checked={stickyKeys} onCheckedChange={(v) => setSetting('stickyKeys', v)} />
        </SettingRow>
        <SettingRow label="High Contrast" description="Increase contrast for better visibility.">
          <Switch checked={highContrast} onCheckedChange={(v) => setSetting('highContrast', v)} />
        </SettingRow>
      </div>
    </Section>
  )
}

function Language() {
  return (
    <Section title="Language">
      <div className="rounded-lg bg-bg-floating p-4">
        <div className="mb-4 text-sm text-text-muted">Select the language for the DiscordGG interface.</div>
        <select className="h-10 rounded-[3px] bg-bg-tertiary px-3 text-sm text-text-normal outline-none">
          <option>English</option>
          <option>Russian</option>
          <option>Spanish</option>
          <option>German</option>
        </select>
      </div>
    </Section>
  )
}

function VoiceVideo() {
  const { settings, setSetting } = useSettings()
  const noiseSuppression = !!settings.noiseSuppression
  const echoCancellation = !!settings.echoCancellation
  const autoGainControl = !!settings.autoGainControl
  const inputMode = (settings.inputMode as string) || 'voice_activity'
  const inputVolume = (settings.inputVolume as number) || 100
  const outputVolume = (settings.outputVolume as number) || 100
  const screenShareResolution = ((settings.screenShareResolution as ScreenShareResolution) || '1080p') as ScreenShareResolution
  const screenShareFps = ((settings.screenShareFps as ScreenShareFps) || 30) as ScreenShareFps
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then(setDevices).catch(console.error)
  }, [previewStream])

  useEffect(() => {
    if (videoRef.current && previewStream) {
      videoRef.current.srcObject = previewStream
    }
  }, [previewStream])

  const startPreview = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      setPreviewStream(stream)
    } catch (err) {
      console.error(err)
    }
  }

  const stopPreview = () => {
    previewStream?.getTracks().forEach((t) => t.stop())
    setPreviewStream(null)
  }

  const audioInputs = devices.filter((d) => d.kind === 'audioinput')
  const audioOutputs = devices.filter((d) => d.kind === 'audiooutput')
  const videoInputs = devices.filter((d) => d.kind === 'videoinput')

  const deviceOptions = (list: MediaDeviceInfo[]) => [
    <SelectItem key="default" value="default">Default</SelectItem>,
    ...list.map((d) => (
      <SelectItem key={d.deviceId} value={d.deviceId}>
        {d.label || `Device ${d.deviceId.slice(0, 8)}`}
      </SelectItem>
    )),
  ]

  return (
    <Section title="Voice & Video">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="Input Device" description="Choose your microphone.">
          <Select value={(settings.inputDevice as string) || 'default'} onValueChange={(v) => setSetting('inputDevice', v)}>
            <SelectTrigger className="h-8 w-52 border-none bg-bg-tertiary text-xs text-text-normal focus:ring-0">
              <Mic className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-none bg-bg-floating text-text-normal">
              {deviceOptions(audioInputs)}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow label="Input Volume" description={`Microphone level: ${inputVolume}%`}>
          <div className="flex w-40 items-center gap-2">
            <Volume2 className="h-4 w-4 text-text-muted" />
            <Slider value={[inputVolume]} onValueChange={([v]) => setSetting('inputVolume', v)} />
          </div>
        </SettingRow>
        <SettingRow label="Output Device" description="Choose your speakers or headphones.">
          <Select value={(settings.outputDevice as string) || 'default'} onValueChange={(v) => setSetting('outputDevice', v)}>
            <SelectTrigger className="h-8 w-52 border-none bg-bg-tertiary text-xs text-text-normal focus:ring-0">
              <Headphones className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-none bg-bg-floating text-text-normal">
              {deviceOptions(audioOutputs)}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow label="Output Volume" description={`Speaker level: ${outputVolume}%`}>
          <div className="flex w-40 items-center gap-2">
            <Volume2 className="h-4 w-4 text-text-muted" />
            <Slider value={[outputVolume]} onValueChange={([v]) => setSetting('outputVolume', v)} />
          </div>
        </SettingRow>
        <SettingRow label="Input Mode" description="Push to Talk or Voice Activity.">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSetting('inputMode', inputMode === 'voice_activity' ? 'push_to_talk' : 'voice_activity')}
          >
            {inputMode === 'voice_activity' ? 'Voice Activity' : 'Push to Talk'}
          </Button>
        </SettingRow>
        <Separator className="my-3 bg-black/10" />
        <SettingRow label="Noise Suppression" description="Krisp-like AI noise suppression. Removes keyboard, fan, and other background noise during calls.">
          <Switch checked={noiseSuppression} onCheckedChange={(v) => setSetting('noiseSuppression', v)} />
        </SettingRow>
        <SettingRow label="Echo Cancellation" description="Prevent audio feedback from your speakers.">
          <Switch checked={echoCancellation} onCheckedChange={(v) => setSetting('echoCancellation', v)} />
        </SettingRow>
        <SettingRow label="Automatic Gain Control" description="Automatically adjust microphone volume.">
          <Switch checked={autoGainControl} onCheckedChange={(v) => setSetting('autoGainControl', v)} />
        </SettingRow>
        <Separator className="my-3 bg-black/10" />
        <SettingRow label="Video Device" description="Choose your camera.">
          <Select value={(settings.videoDevice as string) || 'default'} onValueChange={(v) => setSetting('videoDevice', v)}>
            <SelectTrigger className="h-8 w-52 border-none bg-bg-tertiary text-xs text-text-normal focus:ring-0">
              <Video className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-none bg-bg-floating text-text-normal">
              {deviceOptions(videoInputs)}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow label="Screen Share Resolution" description="Default resolution for screen sharing.">
          <Select value={screenShareResolution} onValueChange={(v) => setSetting('screenShareResolution', v)}>
            <SelectTrigger className="h-8 w-32 border-none bg-bg-tertiary text-xs text-text-normal focus:ring-0">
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
        </SettingRow>
        <SettingRow label="Screen Share FPS" description="Default frame rate for screen sharing.">
          <Select value={String(screenShareFps)} onValueChange={(v) => setSetting('screenShareFps', Number(v))}>
            <SelectTrigger className="h-8 w-28 border-none bg-bg-tertiary text-xs text-text-normal focus:ring-0">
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
        </SettingRow>
        <SettingRow label="Camera Preview" description="Check how you look before a call.">
          {previewStream ? (
            <Button variant="secondary" size="sm" onClick={stopPreview}>
              Stop Preview
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={startPreview}>
              Test Camera
            </Button>
          )}
        </SettingRow>
        {previewStream && (
          <div className="mt-2 overflow-hidden rounded bg-black">
            <video ref={videoRef} autoPlay playsInline muted className="h-48 w-full object-cover" />
          </div>
        )}
      </div>
    </Section>
  )
}

function Keybinds() {
  const { settings, setSetting } = useSettings()
  const pttKey = (settings.pttKey as string) || 'Ctrl'

  return (
    <Section title="Keybinds">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="Push to Talk" description="Key used while Push to Talk is enabled.">
          <KeybindInput value={pttKey} onChange={(v) => setSetting('pttKey', v)} />
        </SettingRow>
        <SettingRow label="Toggle Mute" description="Mute or unmute your microphone.">
          <KeybindInput value="Ctrl + Shift + M" readOnly />
        </SettingRow>
        <SettingRow label="Toggle Deafen" description="Deafen or undeafen your audio.">
          <KeybindInput value="Ctrl + Shift + D" readOnly />
        </SettingRow>
        <SettingRow label="Toggle Screen Share" description="Start or stop sharing your screen.">
          <KeybindInput value="Ctrl + Shift + E" readOnly />
        </SettingRow>
      </div>
    </Section>
  )
}

function KeybindInput({ value, onChange, readOnly }: { value: string; onChange?: (v: string) => void; readOnly?: boolean }) {
  const [recording, setRecording] = useState(false)

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!recording || readOnly) return
    e.preventDefault()
    const keys: string[] = []
    if (e.ctrlKey) keys.push('Ctrl')
    if (e.altKey) keys.push('Alt')
    if (e.shiftKey) keys.push('Shift')
    if (e.metaKey) keys.push('Meta')
    if (e.key && !['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) {
      keys.push(e.key.length === 1 ? e.key.toUpperCase() : e.key)
    }
    onChange?.(keys.join(' + '))
    setRecording(false)
  }

  return (
    <input
      readOnly={readOnly}
      value={recording ? 'Press keys...' : value}
      onClick={() => !readOnly && setRecording(true)}
      onKeyDown={handleKeyDown}
      onBlur={() => setRecording(false)}
      className="h-8 w-40 cursor-pointer rounded bg-bg-tertiary px-2 text-center text-sm text-text-normal outline-none focus:ring-1 focus:ring-brand"
    />
  )
}

function Advanced() {
  const { settings, setSetting } = useSettings()
  const hardwareAcceleration = !!settings.hardwareAcceleration
  const developerMode = !!settings.developerMode

  return (
    <Section title="Advanced">
      <div className="rounded-lg bg-bg-floating p-4">
        <SettingRow label="Hardware Acceleration" description="Use GPU acceleration for smoother UI animations.">
          <Switch checked={hardwareAcceleration} onCheckedChange={(v) => setSetting('hardwareAcceleration', v)} />
        </SettingRow>
        <SettingRow label="Developer Mode" description="Show additional debug information and tools.">
          <Switch checked={developerMode} onCheckedChange={(v) => setSetting('developerMode', v)} />
        </SettingRow>
      </div>
    </Section>
  )
}

function InfoField({ label, value, copyable }: { label: string; value: string; copyable?: boolean }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="rounded-[4px] bg-bg-tertiary p-3">
      <div className="mb-1 text-xs font-bold uppercase tracking-wide text-text-muted">{label}</div>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-sm text-text-normal">{value}</span>
        {copyable ? (
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 text-xs font-medium text-text-link hover:underline"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        ) : (
          <button type="button" className="text-xs font-medium text-text-link hover:underline">Edit</button>
        )}
      </div>
    </div>
  )
}
