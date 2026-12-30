import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

export async function startTestWeb(apiOrigin: string) {
  const root = fileURLToPath(new URL('.', import.meta.url))

  const web = await createServer({
    root,
    define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) },
    server: { host: '127.0.0.1', port: 0, strictPort: false },
  })

  await web.listen()

  const origin = web.resolvedUrls?.local[0]

  if (!origin) throw Error('Missing Vite test origin')

  return { origin: new URL(origin).origin, close: () => web.close() }
}
