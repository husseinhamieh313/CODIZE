// Local demo launcher: no database, port 3000. Values already set in the environment still win.
process.env.DEMO_MODE = process.env.DEMO_MODE || 'true'
process.env.PORT = process.env.PORT || '3000'
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'codize-demo-2026'
require('./src/index.js')
