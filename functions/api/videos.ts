import { YOUTUBE_CHANNEL_URL, YOUTUBE_FEED } from '../../src/config'
import { parseFeed } from '../../src/youtube'

export async function onRequest() {
  try {
    const response = await fetch(YOUTUBE_FEED, {
      headers: { Accept: 'application/atom+xml', 'User-Agent': 'RadioManna/1.0' },
    })
    if (!response.ok) throw new Error(String(response.status))
    const body = {
      channel: 'Radio Manna',
      url: YOUTUBE_CHANNEL_URL,
      videos: parseFeed(await response.text()).slice(0, 4),
    }
    return Response.json(body, {
      headers: { 'Cache-Control': 'public, max-age=600' },
    })
  } catch {
    return Response.json({ error: 'The YouTube feed is unavailable.' }, { status: 502 })
  }
}
