import { database } from '../src/database.ts'
import { setup } from './migrate.ts'
const db = database()
try {
  await setup(db, process.env.DEMO_PASSWORD ?? '')
  console.log('Demo schema and seed applied')
} finally {
  await db.end()
}
