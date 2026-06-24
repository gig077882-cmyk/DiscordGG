import { Router } from 'express'
import { db } from '../lib/db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
router.use(authMiddleware)

router.get('/', (req: AuthRequest, res) => {
  try {
    const rows = db.prepare('SELECT key, value FROM user_settings WHERE user_id = ?').all(req.userId) as {
      key: string
      value: string
    }[]
    const settings: Record<string, string | boolean | number> = {}
    for (const row of rows) {
      try {
        settings[row.key] = JSON.parse(row.value)
      } catch {
        settings[row.key] = row.value
      }
    }
    res.json(settings)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch settings' })
  }
})

router.patch('/', (req: AuthRequest, res) => {
  try {
    const updates = req.body as Record<string, unknown>
    const insert = db.prepare(
      'INSERT INTO user_settings (user_id, key, value, updated_at) VALUES (?, ?, ?, datetime("now")) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = datetime("now")'
    )
    for (const [key, value] of Object.entries(updates)) {
      insert.run(req.userId, key, JSON.stringify(value))
    }
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update settings' })
  }
})

export default router
