import { Router } from 'express'
import { db, uuid } from '../lib/db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
router.use(authMiddleware)

router.get('/', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT id, type, payload, read, created_at
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`
      )
      .all(req.userId) as {
      id: string
      type: string
      payload: string
      read: number
      created_at: string
    }[]

    res.json(
      rows.map((r) => ({
        id: r.id,
        type: r.type,
        payload: JSON.parse(r.payload),
        read: !!r.read,
        createdAt: r.created_at,
      }))
    )
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch notifications' })
  }
})

router.get('/unread-count', (req: AuthRequest, res) => {
  try {
    const row = db
      .prepare("SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND read = 0")
      .get(req.userId) as { count: number }
    res.json({ count: row.count })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch unread count' })
  }
})

router.patch('/:id/read', (req: AuthRequest, res) => {
  try {
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.userId)
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to mark notification as read' })
  }
})

router.patch('/read-all', (req: AuthRequest, res) => {
  try {
    db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.userId)
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to mark all notifications as read' })
  }
})

router.delete('/:id', (req: AuthRequest, res) => {
  try {
    db.prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?').run(req.params.id, req.userId)
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete notification' })
  }
})

export function createNotification(
  userId: string,
  type: string,
  payload: Record<string, unknown>
) {
  const id = uuid()
  db.prepare('INSERT INTO notifications (id, user_id, type, payload) VALUES (?, ?, ?, ?)').run(
    id,
    userId,
    type,
    JSON.stringify(payload)
  )
  return id
}

export default router
