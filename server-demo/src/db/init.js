const fs = require('fs')
const path = require('path')
const sql = require('mssql')
const { db, adminPassword, adminPasswordGenerated, demoMode } = require('../config/env')
const { pool, ready, connectionConfig } = require('./index')
const contentService = require('../services/content.service')
const authService = require('../services/auth.service')

/** Connects to the `master` database (always present) to create ours if it doesn't exist yet. */
async function ensureDatabase() {
  const admin = new sql.ConnectionPool(connectionConfig('master'))
  const conn = await admin.connect()
  await conn.request().query(`IF NOT EXISTS (SELECT 1 FROM sys.databases WHERE name = '${db.name}') CREATE DATABASE [${db.name}]`)
  await conn.close()
}
async function createTables() {
  await ready
  const stmt = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
  await pool.request().batch(stmt) // .batch (not .query) so the GO-free multi-statement IF/BEGIN/END blocks run correctly
}
/** Fills missing content keys from seed.json. Existing (edited) content is never overwritten.
    (In demo mode the content service writes to the JSON store instead of SQL — same code path.) */
async function seed() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'))
  for (const [k, v] of Object.entries(data)) await contentService.insertIfMissing(k, v)
  const created = await authService.ensureAdmin(adminPassword)
  if (created && demoMode && adminPasswordGenerated) {
    console.log(`DEMO MODE admin password (generated because ADMIN_PASSWORD is not set): ${adminPassword}`)
  }
}
module.exports = async function initDb() {
  // DEMO_MODE: skip every SQL step (create database, create tables, migrations); only load seed.json into the JSON store.
  if (demoMode) return seed()
  if (db.autoCreate) await ensureDatabase()
  await createTables()
  await seed()
}
