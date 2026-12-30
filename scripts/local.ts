import { localDatabase } from './local-db.ts'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

import { fileURLToPath } from 'node:url'

// Resolve local credentials and the persistent cluster from the repository root.
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const mode = process.argv[2]
const stop = await localDatabase()
try {
  if (mode === 'verify') {
    for (const script of ['check', 'e2e']) {
      const task = spawn(process.execPath, [process.env.npm_execpath!, 'run', script], {
        stdio: 'inherit',
      })
      const [code] = await once(task, 'exit')
      if (code !== 0) throw Error(script + ' failed')
    }
  } else {
    await import('../apps/api/db/setup.ts')
    console.log('Demo login: hr@example.com (use DEMO_PASSWORD from the initial setup)')
    if (mode === 'serve') {
      const { server } = await import('../apps/api/src/main.ts')
      await once(server, 'close')
    }
  }
} finally {
  await stop()
}
