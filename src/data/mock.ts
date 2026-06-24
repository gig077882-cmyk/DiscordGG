export interface Server {
  id: string
  name: string
  icon: string
  color?: string
  unread?: boolean
  active?: boolean
}

export interface Channel {
  id: string
  name: string
  type: 'text' | 'voice'
  category?: string
  unread?: boolean
  active?: boolean
  muted?: boolean
}

export interface User {
  id: string
  name: string
  displayName?: string
  avatar: string
  status: 'online' | 'idle' | 'dnd' | 'offline' | 'streaming'
  activity?: string
  bot?: boolean
  role?: string
}

export interface Message {
  id: string
  author: User
  content: string
  timestamp: string
  edited?: boolean
  attachment?: string
}

export const servers: Server[] = [
  { id: 'home', name: 'Direct Messages', icon: 'home', active: true },
  { id: 's1', name: 'Gaming Hub', icon: 'gamepad-2', color: '#5865F2', unread: true },
  { id: 's2', name: 'Developers', icon: 'code-2', color: '#3BA55D' },
  { id: 's3', name: 'Music', icon: 'music', color: '#EB459E' },
  { id: 's4', name: 'Design', icon: 'palette', color: '#FAA61A' },
]

export const channels: Channel[] = [
  { id: 'c1', category: 'TEXT CHANNELS', name: 'general', type: 'text', active: true },
  { id: 'c2', category: 'TEXT CHANNELS', name: 'random', type: 'text', unread: true },
  { id: 'c3', category: 'TEXT CHANNELS', name: 'announcements', type: 'text' },
  { id: 'c4', category: 'VOICE CHANNELS', name: 'General', type: 'voice' },
  { id: 'c5', category: 'VOICE CHANNELS', name: 'Music Room', type: 'voice' },
]

export const currentUser: User = {
  id: 'u0',
  name: 'kombai_user',
  displayName: 'Kombai User',
  avatar: 'https://i.pravatar.cc/128?u=kombai_user',
  status: 'online',
}

export const members: User[] = [
  { id: 'u1', name: 'alice', displayName: 'Alice', avatar: 'https://i.pravatar.cc/128?u=alice', status: 'online', role: 'ADMIN', activity: 'Playing League of Legends' },
  { id: 'u2', name: 'bob', displayName: 'Bob', avatar: 'https://i.pravatar.cc/128?u=bob', status: 'idle', role: 'MODERATOR' },
  { id: 'u3', name: 'carol', displayName: 'Carol', avatar: 'https://i.pravatar.cc/128?u=carol', status: 'dnd', role: 'MODERATOR', activity: 'In a meeting' },
  { id: 'u4', name: 'dave', displayName: 'Dave', avatar: 'https://i.pravatar.cc/128?u=dave', status: 'online', role: 'MEMBERS' },
  { id: 'u5', name: 'eve', displayName: 'Eve', avatar: 'https://i.pravatar.cc/128?u=eve', status: 'offline', role: 'MEMBERS' },
  { id: 'u6', name: 'frank', displayName: 'Frank', avatar: 'https://i.pravatar.cc/128?u=frank', status: 'streaming', role: 'MEMBERS', activity: 'Streaming VALORANT' },
]

export const messages: Message[] = [
  {
    id: 'm1',
    author: members[0],
    content: 'Hey everyone! Welcome to the server.',
    timestamp: 'Today at 10:23 AM',
  },
  {
    id: 'm2',
    author: members[1],
    content: 'Thanks Alice! Glad to be here.',
    timestamp: 'Today at 10:25 AM',
  },
  {
    id: 'm3',
    author: members[3],
    content: 'Does anyone want to join a voice channel later?',
    timestamp: 'Today at 10:30 AM',
  },
  {
    id: 'm4',
    author: members[0],
    content: 'Sure, I\'ll hop on after work.',
    timestamp: 'Today at 10:32 AM',
  },
  {
    id: 'm5',
    author: members[4],
    content: 'I might be late, but count me in!',
    timestamp: 'Today at 10:35 AM',
    edited: true,
  },
  {
    id: 'm6',
    author: currentUser,
    content: 'Looks like a fun evening.',
    timestamp: 'Today at 10:40 AM',
  },
]
