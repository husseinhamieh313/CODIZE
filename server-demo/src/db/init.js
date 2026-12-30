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
/** Databases created by older versions kept names in VARCHAR columns, which turn Arabic letters into "????".
    Switches those columns to NVARCHAR once. Each column is all-or-nothing, and a failure never stops the site. */
const UNICODE_COLUMNS = [['messages', 'name', 100], ['messages', 'company', 100], ['messages', 'type', 50],
  ['testimonial_submissions', 'name', 100], ['testimonial_submissions', 'position', 100], ['testimonial_submissions', 'company', 100]]
async function upgradeTextColumns() {
  for (const [table, column, size] of UNICODE_COLUMNS) {
    try {
      await pool.request().batch(`
        SET XACT_ABORT ON;
        IF EXISTS (SELECT 1 FROM sys.columns c JOIN sys.types t ON t.user_type_id = c.user_type_id
                   WHERE c.object_id = OBJECT_ID('${table}') AND c.name = '${column}' AND t.name = 'varchar')
        BEGIN
          -- SQL Server can't change a column's type while a DEFAULT is attached, so remove it and add it back.
          DECLARE @d sysname;
          SELECT @d = dc.name FROM sys.default_constraints dc JOIN sys.columns c ON c.object_id = dc.parent_object_id AND c.column_id = dc.parent_column_id
            WHERE dc.parent_object_id = OBJECT_ID('${table}') AND c.name = '${column}';
          BEGIN TRANSACTION;
          IF @d IS NOT NULL EXEC('ALTER TABLE [${table}] DROP CONSTRAINT [' + @d + ']');
          ALTER TABLE [${table}] ALTER COLUMN [${column}] NVARCHAR(${size}) NOT NULL;
          IF @d IS NOT NULL ALTER TABLE [${table}] ADD DEFAULT N'' FOR [${column}];
          COMMIT TRANSACTION;
        END`)
    } catch (err) { console.warn(`Could not switch ${table}.${column} to Unicode (Arabic text there may show as ????): ${err.message}`) }
  }
}
/** Fills missing content keys from seed.json. Existing (edited) content is never overwritten.
    (In demo mode the content service writes to the JSON store instead of SQL — same code path.) */
async function seed() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'))
  for (const [k, v] of Object.entries(data)) await contentService.insertIfMissing(k, v)
  const why = await authService.ensureAdmin(adminPassword)
  if (why === 'replaced') console.warn('SECURITY: the admin account was using a password published on GitHub. It has been replaced and old logins no longer work.')
  if (why === 'reset') console.log('Admin password reset. Old logins no longer work.')
  if (why && adminPasswordGenerated) console.log(`${demoMode ? 'DEMO MODE admin' : 'New admin'} password (generated, save it now): ${adminPassword}`)
}
module.exports = async function initDb() {
  // DEMO_MODE: skip every SQL step (create database, create tables, migrations); only load seed.json into the JSON store.
  if (demoMode) return seed()
  if (db.autoCreate) await ensureDatabase()
  await createTables()
  await upgradeTextColumns()
  await seed()
}
