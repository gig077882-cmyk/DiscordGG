import { Router } from 'express'
import { db, uuid } from '../lib/db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()
router.use(authMiddleware)

router.get('/', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        'SELECT s.id, s.name, s.icon FROM servers s JOIN server_members sm ON sm.server_id = s.id WHERE sm.user_id = ?'
      )
      .all(req.userId) as { id: string; name: string; icon: string | null }[]
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch servers' })
  }
})

router.post('/', (req: AuthRequest, res) => {
  try {
    const { name } = req.body
    if (!name) {
      res.status(400).json({ error: 'Server name is required' })
      return
    }

    const serverId = uuid()
    db.prepare('INSERT INTO servers (id, name, owner_id) VALUES (?, ?, ?)').run(serverId, name, req.userId)
    db.prepare('INSERT INTO server_members (id, user_id, server_id, role) VALUES (?, ?, ?, ?)').run(
      uuid(),
      req.userId,
      serverId,
      'owner'
    )
    db.prepare('INSERT INTO channels (id, name, type, server_id) VALUES (?, ?, ?, ?)').run(
      uuid(),
      'general',
      'text',
      serverId
    )

    res.status(201).json({ id: serverId, name })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create server' })
  }
})

router.get('/:serverId/members', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT u.id, u.username as name, u.username as displayName, u.avatar, u.status, sm.role
         FROM server_members sm
         JOIN users u ON u.id = sm.user_id
         WHERE sm.server_id = ?`
      )
      .all(req.params.serverId) as {
      id: string
      name: string
      displayName: string
      avatar: string | null
      status: string
      role: string
    }[]

    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch members' })
  }
})

router.get('/:serverId/channels', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare('SELECT id, name, type FROM channels WHERE server_id = ? ORDER BY created_at ASC')
      .all(req.params.serverId) as { id: string; name: string; type: string }[]
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch channels' })
  }
})

router.post('/:serverId/channels', (req: AuthRequest, res) => {
  try {
    const { name, type = 'text' } = req.body
    if (!name) {
      res.status(400).json({ error: 'Channel name is required' })
      return
    }

    const channelId = uuid()
    db.prepare('INSERT INTO channels (id, name, type, server_id) VALUES (?, ?, ?, ?)').run(
      channelId,
      name,
      type,
      req.params.serverId
    )
    res.status(201).json({ id: channelId, name, type })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create channel' })
  }
})

router.post('/:serverId/invite', (req: AuthRequest, res) => {
  try {
    const server = db.prepare('SELECT owner_id FROM servers WHERE id = ?').get(req.params.serverId) as
      | { owner_id: string }
      | undefined
    if (!server) {
      res.status(404).json({ error: 'Server not found' })
      return
    }

    const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase()
    db.prepare('UPDATE servers SET invite_code = ? WHERE id = ?').run(inviteCode, req.params.serverId)
    res.json({ inviteCode })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create invite' })
  }
})

router.post('/join', (req: AuthRequest, res) => {
  try {
    const { code } = req.body
    if (!code) {
      res.status(400).json({ error: 'Invite code is required' })
      return
    }

    const server = db.prepare('SELECT id FROM servers WHERE invite_code = ?').get(code) as { id: string } | undefined
    if (!server) {
      res.status(404).json({ error: 'Invalid invite code' })
      return
    }

    const existing = db
      .prepare('SELECT id FROM server_members WHERE user_id = ? AND server_id = ?')
      .get(req.userId, server.id) as { id: string } | undefined
    if (existing) {
      res.json({ serverId: server.id })
      return
    }

    db.prepare('INSERT INTO server_members (id, user_id, server_id, role) VALUES (?, ?, ?, ?)').run(
      uuid(),
      req.userId,
      server.id,
      'member'
    )
    res.status(201).json({ serverId: server.id })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to join server' })
  }
})

router.get('/:serverId/messages/:channelId', (req: AuthRequest, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT m.id, m.content, m.created_at, m.attachment, m.author_id, u.username, u.avatar
         FROM messages m
         JOIN users u ON u.id = m.author_id
         WHERE m.channel_id = ?
         ORDER BY m.created_at ASC
         LIMIT 100`
      )
      .all(req.params.channelId) as {
      id: string
      content: string
      created_at: string
      attachment: string | null
      author_id: string
      username: string
      avatar: string | null
    }[]

    res.json(
      rows.map((r) => ({
        id: r.id,
        content: r.content,
        createdAt: r.created_at,
        attachment: r.attachment,
        author: { id: r.author_id, username: r.username, avatar: r.avatar },
      }))
    )
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch messages' })
  }
})

export default router
