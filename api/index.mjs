import process from 'node:process'

import { createApp } from '../apps/api/dist/apps/api/src/app.js'
import { database } from '../apps/api/dist/apps/api/src/db-connections/postgres.connection.js'

const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const origin = process.env.APP_ORIGIN || (domain && 'https://' + domain)

if (!origin?.startsWith('https://')) throw new Error('Missing HTTPS application origin')

const app = createApp(database(), origin, process.env.JWT_SECRET)

// The Vercel proxy is the only hop between the public client and this function.
app.set('trust proxy', 1)

export default app
