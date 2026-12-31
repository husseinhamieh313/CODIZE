// Starts the server on a normal computer or host. (On Vercel, /api/index.js is used instead.)
const { port, demoMode, mongo } = require('./config/env')
const ensureReady = require('./db/init')
const store = require('./db')
const app = require('./app')

const server = app.listen(port, () => console.log(`Codize server listening on http://localhost:${port}${demoMode ? ' [DEMO MODE — no database]' : ''}`))
ensureReady()
  .then(() => console.log(demoMode ? 'Database ready' : `Database ready (MongoDB, database "${mongo.name}")`))
  .catch(err => {
    console.error('Startup failed:', err.message)
    if (/auth/i.test(err.message)) console.error('Wrong user or password inside MONGODB_URI. Special characters in the password must be URL-encoded (for example @ becomes %40).')
    else if (/ENOTFOUND|timed out|ECONNREFUSED|selection/i.test(err.message)) console.error('Could not reach MongoDB. Check the address in MONGODB_URI, and Network Access in MongoDB Atlas.')
    process.exit(1)
  })

// Graceful shutdown: finish in-flight requests and close the database connection.
const shutdown = signal => {
  console.log(`${signal} received, shutting down...`)
  server.close(() => store.close().finally(() => process.exit(0)))
  setTimeout(() => process.exit(1), 10000).unref() // force-exit if something hangs
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
