import { Router } from 'express'
import { db, uuid } from '../lib/db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
router.use(authMiddleware)

router.get('/', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT r.id,
                CASE WHEN r.user1_id = ? THEN r.user2_id ELSE r.user1_id END as partner_id,
                u.username, u.avatar, u.status,
                (SELECT content FROM dm_messages WHERE room_id = r.id ORDER BY created_at DESC LIMIT 1) as last_message,
                (SELECT created_at FROM dm_messages WHERE room_id = r.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
                CASE WHEN r.user1_id = ? THEN r.user1_last_read ELSE r.user2_last_read END as last_read
         FROM dm_rooms r
         JOIN users u ON u.id = CASE WHEN r.user1_id = ? THEN r.user2_id ELSE r.user1_id END
         WHERE r.user1_id = ? OR r.user2_id = ?`
      )
      .all(req.userId, req.userId, req.userId, req.userId, req.userId) as {
      id: string
      partner_id: string
      username: string
      avatar: string | null
      status: string
      last_message: string | null
      last_message_at: string | null
      last_read: string | null
    }[]

    const result = rows.map((r) => {
      const unread = r.last_message_at && (!r.last_read || r.last_message_at > r.last_read) ? 1 : 0
      return { ...r, unread }
    })
    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch DM rooms' })
  }
})

router.post('/', (req: AuthRequest, res) => {
  try {
    const { partnerId } = req.body
    if (!partnerId) {
      res.status(400).json({ error: 'partnerId is required' })
      return
    }

    const existing = db
      .prepare(
        'SELECT id FROM dm_rooms WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?) LIMIT 1'
      )
      .get(req.userId, partnerId, partnerId, req.userId) as { id: string } | undefined

    if (existing) {
      res.json({ id: existing.id })
      return
    }

    const roomId = uuid()
    db.prepare('INSERT INTO dm_rooms (id, user1_id, user2_id) VALUES (?, ?, ?)').run(roomId, req.userId, partnerId)
    res.status(201).json({ id: roomId })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create DM room' })
  }
})

router.get('/:roomId/messages', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT dm.id, dm.content, dm.created_at, dm.author_id, u.username, u.avatar
         FROM dm_messages dm
         JOIN users u ON u.id = dm.author_id
         WHERE dm.room_id = ?
         ORDER BY dm.created_at ASC
         LIMIT 100`
      )
      .all(req.params.roomId) as {
      id: string
      content: string
      created_at: string
      author_id: string
      username: string
      avatar: string | null
    }[]

    res.json(
      rows.map((r) => ({
        id: r.id,
        content: r.content,
        createdAt: r.created_at,
        author: { id: r.author_id, username: r.username, avatar: r.avatar },
      }))
    )
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch DM messages' })
  }
})

export default router
