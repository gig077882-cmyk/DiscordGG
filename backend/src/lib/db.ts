import Database from 'better-sqlite3'
import { randomUUID } from 'crypto'
import path from 'path'

const dbPath = process.env.DATABASE_URL?.replace('sqlite:', '') ?? path.join(process.cwd(), 'discordgg.db')

export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')

export function uuid() {
  return randomUUID()
}
