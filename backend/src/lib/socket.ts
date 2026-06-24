import { Server as SocketServer } from 'socket.io'
import jwt from 'jsonwebtoken'
import { db, uuid } from './db'
import { createNotification } from '../routes/notifications'

interface CallSession {
  id: string
  callerId: string
  calleeId: string
  type: 'voice' | 'video'
}

interface SessionDescription {
  type: 'offer' | 'answer' | 'pranswer' | 'rollback'
  sdp: string
}

interface IceCandidate {
  candidate?: string
  sdpMid?: string | null
  sdpMLineIndex?: number | null
  usernameFragment?: string | null
}

const activeCalls = new Map<string, CallSession>()
let ioInstance: SocketServer | null = null

export function getIo() {
  return ioInstance
}

export function emitToUser(userId: string, event: string, data: unknown) {
  if (!ioInstance) return
  const socket = Array.from(ioInstance.sockets.sockets.values()).find((s) => s.data.userId === userId)
  if (socket) {
    socket.emit(event, data)
  }
}

export function setupSocket(io: SocketServer) {
  ioInstance = io
  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string | undefined
    if (!token) return next(new Error('Unauthorized'))

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }
      socket.data.userId = payload.userId
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string

    db.prepare("UPDATE users SET status = 'online' WHERE id = ?").run(userId)
    io.emit('user_status_changed', { userId, status: 'online' })

    socket.on('join_channel', (channelId: string) => {
      socket.join(channelId)
    })

    socket.on('leave_channel', (channelId: string) => {
      socket.leave(channelId)
    })

    socket.on(
      'send_message',
      async ({ channelId, content, attachment }: { channelId: string; content: string; attachment?: string }) => {
        try {
          const messageId = uuid()
          db.prepare(
            'INSERT INTO messages (id, channel_id, author_id, content, attachment) VALUES (?, ?, ?, ?, ?)'
          ).run(messageId, channelId, userId, content, attachment ?? null)

          const row = db
            .prepare(
              `SELECT m.id, m.content, m.created_at, m.attachment, m.author_id, u.username, u.avatar
               FROM messages m
               JOIN users u ON u.id = m.author_id
               WHERE m.id = ?`
            )
            .get(messageId) as {
            id: string
            content: string
            created_at: string
            attachment: string | null
            edited: number
            author_id: string
            username: string
            avatar: string | null
          }

          const message = {
            id: row.id,
            content: row.content,
            createdAt: row.created_at,
            attachment: row.attachment,
            edited: !!row.edited,
            author: { id: row.author_id, username: row.username, avatar: row.avatar },
          }
          io.to(channelId).emit('new_message', message)

          // Notify server members not currently in the channel
          const members = db
            .prepare(
              `SELECT sm.user_id
               FROM server_members sm
               JOIN channels c ON c.server_id = sm.server_id
               WHERE c.id = ? AND sm.user_id != ?`
            )
            .all(channelId, userId) as { user_id: string }[]

          for (const member of members) {
            const socketIds = Array.from(io.sockets.adapter.rooms.get(channelId) ?? [])
            const isInRoom = socketIds.some((id) => {
              const s = io.sockets.sockets.get(id)
              return s?.data.userId === member.user_id
            })
            if (!isInRoom) {
              const notifId = createNotification(member.user_id, 'channel_message', {
                channelId,
                message,
              })
              const recipientSocket = Array.from(io.sockets.sockets.values()).find(
                (s) => s.data.userId === member.user_id
              )
              if (recipientSocket) {
                recipientSocket.emit('notification', {
                  id: notifId,
                  type: 'channel_message',
                  payload: { channelId, message },
                })
              }
            }
          }
        } catch (err) {
          console.error(err)
          socket.emit('error', { message: 'Failed to send message' })
        }
      }
    )

    socket.on('typing', ({ channelId }: { channelId: string }) => {
      socket.to(channelId).emit('typing', { userId, channelId })
    })

    socket.on('edit_message', async ({ messageId, content }: { messageId: string; content: string }) => {
      try {
        const message = db.prepare('SELECT author_id, channel_id FROM messages WHERE id = ?').get(messageId) as
          | { author_id: string; channel_id: string }
          | undefined
        if (!message || message.author_id !== userId) return

        db.prepare('UPDATE messages SET content = ?, edited = 1, updated_at = datetime("now") WHERE id = ?').run(
          content.trim(),
          messageId
        )
        io.to(message.channel_id).emit('message_edited', { messageId, content: content.trim() })
      } catch (err) {
        console.error(err)
      }
    })

    socket.on('delete_message', async ({ messageId }: { messageId: string }) => {
      try {
        const message = db.prepare('SELECT author_id, channel_id FROM messages WHERE id = ?').get(messageId) as
          | { author_id: string; channel_id: string }
          | undefined
        if (!message || message.author_id !== userId) return

        db.prepare('DELETE FROM messages WHERE id = ?').run(messageId)
        io.to(message.channel_id).emit('message_deleted', { messageId })
      } catch (err) {
        console.error(err)
      }
    })

    socket.on('join_dm', (roomId: string) => {
      socket.join(`dm:${roomId}`)
    })

    socket.on('leave_dm', (roomId: string) => {
      socket.leave(`dm:${roomId}`)
    })

    socket.on('send_dm', async ({ roomId, content }: { roomId: string; content: string }) => {
      try {
        const messageId = uuid()
        db.prepare('INSERT INTO dm_messages (id, room_id, author_id, content) VALUES (?, ?, ?, ?)').run(
          messageId,
          roomId,
          userId,
          content
        )
        const row = db
          .prepare(
            `SELECT dm.id, dm.content, dm.created_at, dm.author_id, u.username, u.avatar
             FROM dm_messages dm
             JOIN users u ON u.id = dm.author_id
             WHERE dm.id = ?`
          )
          .get(messageId) as {
          id: string
          content: string
          created_at: string
          author_id: string
          username: string
          avatar: string | null
        }
        const message = {
          id: row.id,
          content: row.content,
          createdAt: row.created_at,
          author: { id: row.author_id, username: row.username, avatar: row.avatar },
        }
        io.to(`dm:${roomId}`).emit('new_dm_message', message)

        // Notify the other participant if not in the room
        const room = db
          .prepare('SELECT user1_id, user2_id FROM dm_rooms WHERE id = ?')
          .get(roomId) as { user1_id: string; user2_id: string } | undefined
        if (room) {
          const partnerId = room.user1_id === userId ? room.user2_id : room.user1_id
          const notifId = createNotification(partnerId, 'dm_message', { roomId, message })
          const partnerSocket = Array.from(io.sockets.sockets.values()).find(
            (s) => s.data.userId === partnerId && !s.rooms.has(`dm:${roomId}`)
          )
          if (partnerSocket) {
            partnerSocket.emit('notification', {
              id: notifId,
              type: 'dm_message',
              payload: { roomId, message },
            })
            partnerSocket.emit('dm_notification', { roomId, message })
          }
        }
      } catch (err) {
        console.error(err)
        socket.emit('error', { message: 'Failed to send DM' })
      }
    })

    socket.on('mark_dm_read', (roomId: string) => {
      try {
        const room = db
          .prepare('SELECT user1_id, user2_id FROM dm_rooms WHERE id = ?')
          .get(roomId) as { user1_id: string; user2_id: string } | undefined
        if (!room) return
        const column = room.user1_id === userId ? 'user1_last_read' : 'user2_last_read'
        db.prepare(`UPDATE dm_rooms SET ${column} = datetime('now') WHERE id = ?`).run(roomId)
        socket.emit('dm_read', { roomId })
      } catch (err) {
        console.error(err)
      }
    })

    socket.on(
      'call:initiate',
      ({ callId, calleeId, type }: { callId: string; calleeId: string; type: 'voice' | 'video' }) => {
        activeCalls.set(callId, { id: callId, callerId: userId, calleeId, type })
        const calleeSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === calleeId)
        if (calleeSocket) {
          calleeSocket.emit('call:incoming', { callId, callerId: userId, type })
        }
      }
    )

    socket.on('call:accept', ({ callId }: { callId: string }) => {
      const call = activeCalls.get(callId)
      if (!call) return
      const callerSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === call.callerId)
      if (callerSocket) {
        callerSocket.emit('call:accepted', { callId, calleeId: userId })
      }
    })

    socket.on('call:decline', ({ callId }: { callId: string }) => {
      const call = activeCalls.get(callId)
      if (!call) return
      activeCalls.delete(callId)
      const callerSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === call.callerId)
      if (callerSocket) {
        callerSocket.emit('call:ended', { callId, reason: 'declined' })
      }
    })

    socket.on('call:end', ({ callId }: { callId: string }) => {
      const call = activeCalls.get(callId)
      if (!call) return
      activeCalls.delete(callId)
      const otherId = call.callerId === userId ? call.calleeId : call.callerId
      const otherSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === otherId)
      if (otherSocket) {
        otherSocket.emit('call:ended', { callId, reason: 'ended' })
      }
    })

    socket.on(
      'call:offer',
      ({ callId, offer }: { callId: string; offer: SessionDescription }) => {
        const call = activeCalls.get(callId)
        if (!call) return
        const otherId = call.callerId === userId ? call.calleeId : call.callerId
        const otherSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === otherId)
        if (otherSocket) {
          otherSocket.emit('call:offer', { callId, offer })
        }
      }
    )

    socket.on(
      'call:answer',
      ({ callId, answer }: { callId: string; answer: SessionDescription }) => {
        const call = activeCalls.get(callId)
        if (!call) return
        const otherId = call.callerId === userId ? call.calleeId : call.callerId
        const otherSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === otherId)
        if (otherSocket) {
          otherSocket.emit('call:answer', { callId, answer })
        }
      }
    )

    socket.on(
      'call:ice_candidate',
      ({ callId, candidate }: { callId: string; candidate: IceCandidate }) => {
        const call = activeCalls.get(callId)
        if (!call) return
        const otherId = call.callerId === userId ? call.calleeId : call.callerId
        const otherSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === otherId)
        if (otherSocket) {
          otherSocket.emit('call:ice_candidate', { callId, candidate })
        }
      }
    )

    socket.on('disconnect', () => {
      for (const [callId, call] of activeCalls.entries()) {
        if (call.callerId === userId || call.calleeId === userId) {
          activeCalls.delete(callId)
          const otherId = call.callerId === userId ? call.calleeId : call.callerId
          const otherSocket = Array.from(io.sockets.sockets.values()).find((s) => s.data.userId === otherId)
          if (otherSocket) {
            otherSocket.emit('call:ended', { callId, reason: 'disconnected' })
          }
        }
      }
      db.prepare("UPDATE users SET status = 'offline' WHERE id = ?").run(userId)
      io.emit('user_status_changed', { userId, status: 'offline' })
    })
  })
}
