# Codize: MongoDB + Vercel

| Folder | What it is |
|---|---|
| `client` | The website and the admin dashboard (React) |
| `server-demo` | The backend (Express). Talks to MongoDB |
| `api/index.js` | Lets Vercel run the backend |
| `server` | Old MySQL version, retired |

## Settings

Passwords never go to GitHub. On your computer they live in `server-demo/.env.local` (git ignores every `.env` file).
Online they live in Vercel > Project > Settings > Environment Variables.

| Name | Needed | Value |
|---|---|---|
| `MONGODB_URI` | yes | Connection string from MongoDB Atlas (Connect > Drivers), with the `codize_app` password in it |
| `ADMIN_EMAIL` | yes | The email you type at `/admin`. Use a private one that is not shown on the website |
| `ADMIN_PASSWORD` | yes | Your `/admin` password, 12+ characters. Used only the first time the database is filled |
| `SECRET` | yes | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `DB_NAME` | no | `codize` by default |
| `RESEND_API_KEY`, `MAIL_TO` | no | To get an email for each contact message |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | no | The same with a normal mailbox (for example Gmail with an App Password) |

## On your computer

- `start-dev.bat`: demo, no database. The admin password is shown in the server window.
- `start-real.bat`: the real site with MongoDB, using `server-demo/.env.local`.
- Forgot the admin password: `npm run reset-admin` in the main folder. It changes it in the database `MONGODB_URI` points to.
- Tests: `npm test` in `server-demo`.

## On Vercel

1. New Project > import this repository. Leave **Root Directory** empty: `vercel.json` has all the build settings.
2. Add `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `SECRET` before pressing Deploy.
3. Open the site, then `/admin`.

If the site says it is unavailable, open Vercel > Logs: a line starting with `Database not ready` says what is wrong.
