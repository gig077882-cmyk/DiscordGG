#!/usr/bin/env node
import 'dotenv/config'
import express from 'express'
import { createServer } from 'http'
import path from 'path'
import { Server } from 'socket.io'
import cors from 'cors'
import authRoutes from './routes/auth'
import serverRoutes from './routes/servers'
import userRoutes from './routes/users'
import dmRoutes from './routes/dms'
import friendsRoutes from './routes/friends'
import messageRoutes from './routes/messages'
import uploadRoutes from './routes/upload'
import settingsRoutes from './routes/settings'
import notificationRoutes from './routes/notifications'
import { setupSocket } from './lib/socket'
import { initDb } from './lib/init-db'

async function main() {
  await initDb()

  const app = express()
  const httpServer = createServer(app)
  const io = new Server(httpServer, {
    cors:
      process.env.NODE_ENV === 'production'
        ? {}
        : { origin: process.env.CLIENT_URL || 'http://localhost:5173' },
  })

  if (process.env.NODE_ENV !== 'production') {
    app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
  }
  app.use(express.json())
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

  app.use('/api/auth', authRoutes)
  app.use('/api/servers', serverRoutes)
  app.use('/api/users', userRoutes)
  app.use('/api/dms', dmRoutes)
  app.use('/api/friends', friendsRoutes)
  app.use('/api/messages', messageRoutes)
  app.use('/api/upload', uploadRoutes)
  app.use('/api/settings', settingsRoutes)
  app.use('/api/notifications', notificationRoutes)

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, '..', '..', 'dist')
    app.use(express.static(distPath))
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'))
    })
  }

  setupSocket(io)

  const PORT = process.env.PORT || 3000
  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}

main().catch(console.error)
