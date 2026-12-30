// RETIRED. This old MySQL server is missing the security fixes (default password, forgeable logins, no bot protection),
// so it refuses to start. The real server is ../server-demo. The settings in server/.env are still read by
// server-demo/dev-real.js, so keep that file.
console.error('The old "server" folder is retired and will not start. Use start-real.bat, or: npm --prefix server-demo run start:real')
process.exit(1)
