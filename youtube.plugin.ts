import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Connect, Plugin } from 'vite'
import { YOUTUBE_CHANNEL_URL, YOUTUBE_FEED } from './src/config'
import { parseFeed, type Video } from './src/youtube'

type Payload = { channel: string; url: string; videos: Video[] }

let cache: { at: number; body: Payload } | null = null
const TEN_MINUTES = 10 * 60 * 1000

async function payload(): Promise<Payload> {
  if (cache && Date.now() - cache.at < TEN_MINUTES) return cache.body
  const response = await fetch(YOUTUBE_FEED, {
    headers: { Accept: 'application/atom+xml', 'User-Agent': 'RadioManna/1.0' },
  })
  if (!response.ok) throw new Error(`YouTube feed ${response.status}`)
  const body: Payload = {
    channel: 'Radio Manna',
    url: YOUTUBE_CHANNEL_URL,
    videos: parseFeed(await response.text()).slice(0, 8),
  }
  cache = { at: Date.now(), body }
  return body
}

function attach(middlewares: Connect.Server) {
  middlewares.use(async (req, res, next) => {
    if (req.url?.split('?')[0] !== '/api/videos') return next()
    try {
      const body = await payload()
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.setHeader('Cache-Control', 'public, max-age=600')
      res.end(JSON.stringify(body))
    } catch {
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: 'The YouTube feed is unavailable.' }))
    }
  })
}

export function youtubeFeed(): Plugin {
  return {
    name: 'youtube-feed',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
    async buildStart() {
      try {
        const body = await payload()
        writeFileSync(resolve('public/videos.json'), `${JSON.stringify(body, null, 2)}\n`)
      } catch (error) {
        this.warn(`YouTube feed was not refreshed: ${error instanceof Error ? error.message : error}`)
      }
    },
  }
}
