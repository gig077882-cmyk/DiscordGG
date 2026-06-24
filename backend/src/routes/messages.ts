import { Router } from 'express'
import { db } from '../lib/db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
router.use(authMiddleware)

router.patch('/:messageId', (req: AuthRequest, res) => {
  try {
    const { content } = req.body
    if (!content || !content.trim()) {
      res.status(400).json({ error: 'Content is required' })
      return
    }

    const message = db
      .prepare('SELECT author_id FROM messages WHERE id = ?')
      .get(req.params.messageId) as { author_id: string } | undefined

    if (!message) {
      res.status(404).json({ error: 'Message not found' })
      return
    }

    if (message.author_id !== req.userId) {
      res.status(403).json({ error: 'Forbidden' })
      return
    }

    db.prepare('UPDATE messages SET content = ?, edited = 1, updated_at = datetime("now") WHERE id = ?').run(
      content.trim(),
      req.params.messageId
    )

    const row = db
      .prepare(
        `SELECT m.id, m.content, m.created_at, m.attachment, m.edited, m.author_id, u.username, u.avatar
         FROM messages m
         JOIN users u ON u.id = m.author_id
         WHERE m.id = ?`
      )
      .get(req.params.messageId)

    res.json(row)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to edit message' })
  }
})

router.delete('/:messageId', (req: AuthRequest, res) => {
  try {
    const message = db
      .prepare('SELECT author_id FROM messages WHERE id = ?')
      .get(req.params.messageId) as { author_id: string } | undefined

    if (!message) {
      res.status(404).json({ error: 'Message not found' })
      return
    }

    if (message.author_id !== req.userId) {
      res.status(403).json({ error: 'Forbidden' })
      return
    }

    db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.messageId)
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete message' })
  }
})

export default router
