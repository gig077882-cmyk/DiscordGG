import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db, uuid } from '../lib/db'

const router = Router()

router.post('/register', (req, res) => {
  try {
    const { email, username, password } = req.body
    if (!email || !username || !password) {
      res.status(400).json({ error: 'Email, username and password are required' })
      return
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1')
      .get(email, username)
    if (existing) {
      res.status(409).json({ error: 'User already exists' })
      return
    }

    const hash = bcrypt.hashSync(password, 10)
    const userId = uuid()
    db.prepare('INSERT INTO users (id, email, username, password) VALUES (?, ?, ?, ?)').run(
      userId,
      email,
      username,
      hash
    )

    const token = jwt.sign({ userId }, process.env.JWT_SECRET!, { expiresIn: '7d' })
    res.json({ token, user: { id: userId, email, username } })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Registration failed' })
  }
})

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' })
      return
    }

    const user = db
      .prepare('SELECT id, email, username, password FROM users WHERE email = ? LIMIT 1')
      .get(email) as { id: string; email: string; username: string; password: string } | undefined

    if (!user || !bcrypt.compareSync(password, user.password)) {
      res.status(401).json({ error: 'Invalid credentials' })
      return
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' })
    res.json({ token, user: { id: user.id, email: user.email, username: user.username } })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Login failed' })
  }
})

export default router
