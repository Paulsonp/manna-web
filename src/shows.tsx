import { useEffect, useState } from 'react'
import { YOUTUBE_CHANNEL_URL } from './config'
import { useReveal } from './reveal'
import { formatPublished, type Video } from './youtube'

type Feed = { videos?: Video[] }

async function readFeed(url: string): Promise<Video[]> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(String(response.status))
  const data = (await response.json()) as Feed
  return data.videos ?? []
}

export function PopularShows() {
  const [videos, setVideos] = useState<Video[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'empty'>('loading')
  const [playing, setPlaying] = useState<Video | null>(null)
  const [sectionRef, shown] = useReveal<HTMLElement>()

  useEffect(() => {
    let gone = false
    async function load() {
      let list: Video[] = []
      try {
        list = await readFeed('/api/videos')
      } catch {
        try {
          list = await readFeed('/videos.json')
        } catch {
          list = []
        }
      }
      if (gone) return
      setVideos(list)
      setState(list.length ? 'ready' : 'empty')
    }
    void load()
    return () => {
      gone = true
    }
  }, [])

  return (
    <section ref={sectionRef} className={`wrap block reveal${shown ? ' is-in' : ''}`} id="shows">
      <div className="block-head">
        <h2>Popular Shows</h2>
        <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noreferrer">
          Watch on YouTube
        </a>
      </div>
      {playing ? (
        <div className="stage">
          <iframe
            key={playing.id}
            src={`https://www.youtube-nocookie.com/embed/${playing.id}?rel=0&autoplay=1`}
            title={playing.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      ) : null}
      {state === 'loading' ? (
        <div className="shows" aria-busy="true" aria-label="Loading the latest videos">
          {Array.from({ length: 4 }, (_, index) => (
            <div className="show skeleton" key={index}>
              <span className="thumb" />
              <span className="bone bone-title" />
              <span className="bone bone-date" />
            </div>
          ))}
        </div>
      ) : null}
      {state === 'empty' ? (
        <p className="shows-note">
          <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noreferrer">
            Watch the latest videos on YouTube
          </a>
        </p>
      ) : null}
      {state === 'ready' ? (
        <div className="shows">
          {videos.slice(0, 4).map((video) => (
            <button
              className={playing?.id === video.id ? 'show is-on' : 'show'}
              type="button"
              key={video.id}
              aria-pressed={playing?.id === video.id}
              onClick={() => setPlaying(video)}
            >
              <span className="thumb">
                <img src={video.thumbnail} alt="" />
                <span className="play-mark" aria-hidden="true" />
              </span>
              <h3>{video.title}</h3>
              <p>{formatPublished(video.published)}</p>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}
