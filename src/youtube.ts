export type Video = {
  id: string
  title: string
  published: string
  thumbnail: string
  url: string
}

function decode(value: string) {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim()
}

export function parseFeed(xml: string): Video[] {
  return xml
    .split('<entry>')
    .slice(1)
    .map((entry) => {
      const id = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? ''
      const title = decode(entry.match(/<media:title>([^<]*)<\/media:title>/)?.[1] ?? entry.match(/<title>([^<]*)<\/title>/)?.[1] ?? '')
      const published = entry.match(/<published>([^<]+)<\/published>/)?.[1] ?? ''
      const thumbnail = entry.match(/<media:thumbnail url="([^"]+)"/)?.[1] ?? (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '')
      return {
        id,
        title,
        published,
        thumbnail,
        url: id ? `https://www.youtube.com/watch?v=${id}` : '',
      }
    })
    .filter((video) => video.id && video.title)
}

export function formatPublished(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
