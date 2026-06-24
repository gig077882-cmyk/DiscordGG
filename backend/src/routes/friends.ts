import { Router } from 'express'
import { db, uuid } from '../lib/db'
import { emitToUser } from '../lib/socket'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
router.use(authMiddleware)

function rowToFriend(row: {
  id: string
  requester_id: string
  addressee_id: string
  status: string
  created_at: string
  updated_at: string
  username: string
  avatar: string | null
  status_user: string
}, currentUserId: string | undefined) {
  const isRequester = row.requester_id === currentUserId
  const partnerId = isRequester ? row.addressee_id : row.requester_id
  return {
    id: row.id,
    partnerId,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    username: row.username,
    avatar: row.avatar,
    userStatus: row.status_user,
  }
}

router.get('/', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT f.id, f.requester_id, f.addressee_id, f.status, f.created_at, f.updated_at,
                u.username, u.avatar, u.status as status_user
         FROM friends f
         JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END
         WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status = 'accepted'`
      )
      .all(req.userId, req.userId, req.userId) as {
      id: string
      requester_id: string
      addressee_id: string
      status: string
      created_at: string
      updated_at: string
      username: string
      avatar: string | null
      status_user: string
    }[]
    res.json(rows.map((r) => rowToFriend(r, req.userId)))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch friends' })
  }
})

router.get('/pending', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT f.id, f.requester_id, f.addressee_id, f.status, f.created_at, f.updated_at,
                u.username, u.avatar, u.status as status_user
         FROM friends f
         JOIN users u ON u.id = f.requester_id
         WHERE f.addressee_id = ? AND f.status = 'pending'`
      )
      .all(req.userId) as {
      id: string
      requester_id: string
      addressee_id: string
      status: string
      created_at: string
      updated_at: string
      username: string
      avatar: string | null
      status_user: string
    }[]
    res.json(rows.map((r) => rowToFriend(r, req.userId)))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch pending requests' })
  }
})

router.get('/blocked', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT f.id, f.requester_id, f.addressee_id, f.status, f.created_at, f.updated_at,
                u.username, u.avatar, u.status as status_user
         FROM friends f
         JOIN users u ON u.id = f.addressee_id
         WHERE f.requester_id = ? AND f.status = 'blocked'`
      )
      .all(req.userId) as {
      id: string
      requester_id: string
      addressee_id: string
      status: string
      created_at: string
      updated_at: string
      username: string
      avatar: string | null
      status_user: string
    }[]
    res.json(rows.map((r) => rowToFriend(r, req.userId)))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch blocked users' })
  }
})

router.post('/', (req: AuthRequest, res) => {
  try {
    const { username } = req.body as { username?: string }
    if (!username?.trim()) {
      res.status(400).json({ error: 'Username is required' })
      return
    }

    const target = db.prepare('SELECT id FROM users WHERE username = ?').get(username.trim()) as
      | { id: string }
      | undefined
    if (!target) {
      res.status(404).json({ error: 'User not found' })
      return
    }
    if (target.id === req.userId) {
      res.status(400).json({ error: 'Cannot add yourself' })
      return
    }

    const existing = db
      .prepare(
        'SELECT id, status FROM friends WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)'
      )
      .get(req.userId, target.id, target.id, req.userId) as { id: string; status: string } | undefined

    if (existing) {
      res.status(409).json({ error: 'Friend request already exists', status: existing.status })
      return
    }

    const id = uuid()
    db.prepare('INSERT INTO friends (id, requester_id, addressee_id, status) VALUES (?, ?, ?, ?)').run(
      id,
      req.userId,
      target.id,
      'pending'
    )

    const row = db
      .prepare(
        `SELECT f.id, f.requester_id, f.addressee_id, f.status, f.created_at, f.updated_at,
                u.username, u.avatar, u.status as status_user
         FROM friends f
         JOIN users u ON u.id = f.requester_id
         WHERE f.id = ?`
      )
      .get(id) as {
      id: string
      requester_id: string
      addressee_id: string
      status: string
      created_at: string
      updated_at: string
      username: string
      avatar: string | null
      status_user: string
    }

    const result = rowToFriend(row, req.userId)
    emitToUser(target.id, 'friend_request', { ...result, isIncoming: true })
    res.status(201).json(result)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to send friend request' })
  }
})

router.patch('/:id/accept', (req: AuthRequest, res) => {
  try {
    const friend = db
      .prepare('SELECT * FROM friends WHERE id = ? AND addressee_id = ? AND status = ?')
      .get(req.params.id, req.userId, 'pending') as { id: string } | undefined
    if (!friend) {
      res.status(404).json({ error: 'Request not found' })
      return
    }
    db.prepare("UPDATE friends SET status = 'accepted', updated_at = datetime('now') WHERE id = ?").run(req.params.id)
    const accepted = db
      .prepare(
        `SELECT f.id, f.requester_id, f.addressee_id, f.status, f.created_at, f.updated_at,
                u.username, u.avatar, u.status as status_user
         FROM friends f
         JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END
         WHERE f.id = ?`
      )
      .get(req.userId, req.params.id) as {
      id: string
      requester_id: string
      addressee_id: string
      status: string
      created_at: string
      updated_at: string
      username: string
      avatar: string | null
      status_user: string
    } | undefined
    if (accepted) {
      emitToUser(accepted.requester_id, 'friend_accepted', rowToFriend(accepted, accepted.requester_id))
    }
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to accept request' })
  }
})

router.patch('/:id/decline', (req: AuthRequest, res) => {
  try {
    const friend = db
      .prepare('SELECT * FROM friends WHERE id = ? AND addressee_id = ? AND status = ?')
      .get(req.params.id, req.userId, 'pending') as { id: string } | undefined
    if (!friend) {
      res.status(404).json({ error: 'Request not found' })
      return
    }
    db.prepare('DELETE FROM friends WHERE id = ?').run(req.params.id)
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to decline request' })
  }
})

router.delete('/:id', (req: AuthRequest, res) => {
  try {
    const friend = db
      .prepare('SELECT * FROM friends WHERE id = ? AND (requester_id = ? OR addressee_id = ?)')
      .get(req.params.id, req.userId, req.userId) as { id: string } | undefined
    if (!friend) {
      res.status(404).json({ error: 'Friend not found' })
      return
    }
    db.prepare('DELETE FROM friends WHERE id = ?').run(req.params.id)
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to remove friend' })
  }
})

router.post('/:id/block', (req: AuthRequest, res) => {
  try {
    const friend = db
      .prepare('SELECT * FROM friends WHERE id = ? AND (requester_id = ? OR addressee_id = ?)')
      .get(req.params.id, req.userId, req.userId) as
      | { id: string; requester_id: string; addressee_id: string }
      | undefined
    if (!friend) {
      res.status(404).json({ error: 'Friend not found' })
      return
    }
    const isRequester = friend.requester_id === req.userId
    if (!isRequester) {
      res.status(403).json({ error: 'Only the requester can update this relationship' })
      return
    }
    db.prepare("UPDATE friends SET status = 'blocked', updated_at = datetime('now') WHERE id = ?").run(req.params.id)
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to block user' })
  }
})

export default router
