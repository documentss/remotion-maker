import express from 'express'
import cors from 'cors'
import { bundle } from '@remotion/bundler'
import { renderMedia, selectComposition, ensureBrowser } from '@remotion/renderer'
import { fileURLToPath } from 'url'
import path from 'path'
import os from 'os'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(cors())
app.use(express.json())

let bundleUrl: string | null = null

async function getBundle(): Promise<string> {
  if (!bundleUrl) {
    console.log('Bundling composition...')
    bundleUrl = await bundle({
      entryPoint: path.resolve(__dirname, './entry.tsx'),
    })
    console.log('Bundle ready')
  }
  return bundleUrl
}

app.get('/health', (_req, res) => res.json({ ok: true }))

app.post('/api/render', async (req, res) => {
  try {
    const { items, bgColor, textColor, accentColor, fontFamily, speed } = req.body
    const durationInFrames = Math.ceil((110 + items.length * 25) / speed) + 30
    const inputProps = { items, bgColor, textColor, accentColor, fontFamily, speed }

    const serveUrl = await getBundle()

    const composition = await selectComposition({
      serveUrl,
      id: 'VideoComp',
      inputProps,
    })

    const outputPath = path.join(os.tmpdir(), `video-${Date.now()}.mp4`)

    await renderMedia({
      composition: { ...composition, durationInFrames },
      serveUrl,
      codec: 'h264',
      outputLocation: outputPath,
      inputProps,
    })

    res.download(outputPath, 'video.mp4', () => {
      fs.unlink(outputPath, () => {})
    })
  } catch (err: any) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

const PORT = process.env.PORT ?? 3001

app.listen(Number(PORT), async () => {
  console.log(`Server running on port ${PORT}`)
  await ensureBrowser()
  getBundle().catch(console.error) // 미리 번들링
})
