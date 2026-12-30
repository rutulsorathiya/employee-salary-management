import type { Page } from 'playwright-core'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

export function record(page: Page) {
  const child = spawn(
    ffmpeg.path,
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      '5',
      '-i',
      '-',
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-movflags',
      'faststart',
      'docs/demo.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const done = once(child, 'close')
  let running = true
  async function capture() {
    while (running) {
      const start = Date.now()
      const frame = await page.screenshot({ type: 'jpeg', quality: 92, timeout: 20000 })
      if (!child.stdin.write(frame)) await once(child.stdin, 'drain')
      await page.waitForTimeout(Math.max(0, 200 + start - Date.now()))
    }
  }
  const frames = capture()
  return async () => {
    running = false
    try {
      await frames
    } finally {
      child.stdin.end()
    }
    if ((await done)[0] !== 0) throw Error('Video encoding failed')
  }
}
