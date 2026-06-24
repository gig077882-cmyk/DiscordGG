import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import { db } from '../lib/db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
router.use(authMiddleware)

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(process.cwd(), 'uploads'))
  },
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`
    cb(null, unique)
  },
})

const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 } })

router.get('/me', (req: AuthRequest, res) => {
  try {
    const user = db
      .prepare('SELECT id, email, username, avatar, status FROM users WHERE id = ?')
      .get(req.userId)
    res.json(user)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch user' })
  }
})

router.get('/search', (req: AuthRequest, res) => {
  try {
    const q = (req.query.q as string)?.trim() ?? ''
    if (!q) {
      res.json([])
      return
    }
    const rows = db
      .prepare(
        "SELECT id, username, avatar, status FROM users WHERE username LIKE ? AND id != ? LIMIT 10"
      )
      .all(`%${q}%`, req.userId)
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to search users' })
  }
})

router.get('/online', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        "SELECT id, username, avatar, status FROM users WHERE id != ? AND status = 'online' LIMIT 50"
      )
      .all(req.userId)
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch online users' })
  }
})

router.patch('/me', upload.single('avatar'), (req: AuthRequest, res) => {
  try {
    let avatar: string | undefined
    if (req.file) {
      avatar = `/uploads/${req.file.filename}`
    }

    const username = (req.body.username as string)?.trim()

    if (avatar) {
      db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(avatar, req.userId)
    }

    if (username && username.length >= 2) {
      db.prepare('UPDATE users SET username = ? WHERE id = ?').run(username, req.userId)
    }

    const user = db
      .prepare('SELECT id, email, username, avatar, status FROM users WHERE id = ?')
      .get(req.userId)
    res.json(user)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update user' })
  }
})

export default router
