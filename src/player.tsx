import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type PlayerStatus = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'paused' | 'error'

type Track = { title: string; artist: string }

type PlayerApi = {
  status: PlayerStatus
  volume: number
  muted: boolean
  toggle: () => void
  restart: () => void
  setVolume: (value: number) => void
  toggleMute: () => void
  setTrack: (track: Track) => void
  track: Track
}

const VOLUME_KEY = 'radiomanna-volume'
const Ctx = createContext<PlayerApi | null>(null)

function volumeLocked(audio: HTMLAudioElement) {
  const current = audio.volume
  audio.volume = 0.37
  const locked = Math.abs(audio.volume - 0.37) > 0.01
  audio.volume = current
  return locked
}

function readVolume() {
  try {
    const raw = localStorage.getItem(VOLUME_KEY)
    if (!raw) return 0.9
    const value = Number(raw)
    if (!Number.isFinite(value)) return 0.9
    return Math.min(1, Math.max(0, value))
  } catch {
    return 0.9
  }
}

type Engine = {
  start: () => void
  stop: () => void
  sync: () => void
}

export function PlayerProvider({ streamUrl, children }: { streamUrl: string; children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const wantPlay = useRef(false)
  const started = useRef(false)
  const retry = useRef(0)
  const timer = useRef<number | null>(null)
  const streamRef = useRef(streamUrl)
  streamRef.current = streamUrl
  const engine = useRef<Engine>({ start: () => undefined, stop: () => undefined, sync: () => undefined })
  const audioContext = useRef<AudioContext | null>(null)
  const gainNode = useRef<GainNode | null>(null)

  const [status, setStatus] = useState<PlayerStatus>('idle')
  const [muted, setMuted] = useState(false)
  const [volume, setVolumeState] = useState(readVolume)
  const [track, setTrack] = useState<Track>({ title: 'Radio Manna', artist: 'a day with the LORD' })

  const volumeRef = useRef(volume)
  volumeRef.current = volume
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const trackRef = useRef(track)
  trackRef.current = track

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const clearTimer = () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current)
        timer.current = null
      }
    }

    const applyVolume = () => {
      const level = mutedRef.current ? 0 : volumeRef.current
      if (gainNode.current) {
        gainNode.current.gain.value = level
        audio.muted = false
        audio.volume = 1
        return
      }
      audio.volume = level
      audio.muted = level === 0
    }

    const connectGain = async () => {
      if (gainNode.current || !volumeLocked(audio)) return
      const AudioCtx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      try {
        audio.crossOrigin = 'anonymous'
        const context = new AudioCtx()
        const source = context.createMediaElementSource(audio)
        const gain = context.createGain()
        source.connect(gain)
        gain.connect(context.destination)
        audioContext.current = context
        gainNode.current = gain
        applyVolume()
      } catch {
        audio.removeAttribute('crossorigin')
        gainNode.current = null
      }
    }

    const syncSession = (playback: MediaSessionPlaybackState) => {
      if (!('mediaSession' in navigator)) return
      const current = trackRef.current
      navigator.mediaSession.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist,
        album: 'Radio Manna',
        artwork: [{ src: `${location.origin}/logo.png`, sizes: '889x629', type: 'image/png' }],
      })
      navigator.mediaSession.playbackState = playback
    }

    const scheduleRetry = () => {
      if (!wantPlay.current) return
      const attempt = retry.current
      if (attempt >= 6) {
        wantPlay.current = false
        retry.current = 0
        setStatus('error')
        syncSession('paused')
        return
      }
      retry.current = attempt + 1
      setStatus('reconnecting')
      const delay = Math.min(30000, 1200 * 2 ** Math.min(attempt, 5))
      clearTimer()
      timer.current = window.setTimeout(() => {
        void start()
      }, delay)
    }

    const stop = () => {
      wantPlay.current = false
      clearTimer()
      retry.current = 0
      audio.pause()
      audio.removeAttribute('src')
      try {
        audio.load()
      } catch {
        /* ignore */
      }
      setStatus(started.current ? 'paused' : 'idle')
      syncSession('paused')
    }

    const start = async () => {
      wantPlay.current = true
      started.current = true
      setStatus(retry.current > 0 ? 'reconnecting' : 'connecting')
      clearTimer()
      await connectGain()
      if (audioContext.current?.state === 'suspended') {
        try {
          await audioContext.current.resume()
        } catch {
          /* play() still runs */
        }
      }
      audio.src = streamRef.current
      applyVolume()
      syncSession('playing')
      try {
        await audio.play()
      } catch (err) {
        if (!wantPlay.current) return
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          wantPlay.current = false
          setStatus('paused')
          syncSession('paused')
          return
        }
        if (err instanceof DOMException && err.name === 'AbortError') return
        scheduleRetry()
      }
    }

    const onPlaying = () => {
      retry.current = 0
      setStatus('live')
      syncSession('playing')
    }
    const onDrop = () => {
      if (wantPlay.current) scheduleRetry()
    }

    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('error', onDrop)
    audio.addEventListener('ended', onDrop)

    engine.current = {
      start: () => {
        void start()
      },
      stop,
      sync: () => syncSession(wantPlay.current ? 'playing' : 'paused'),
    }

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => {
          void start()
        })
        navigator.mediaSession.setActionHandler('pause', stop)
      } catch {
        /* some browsers reject extra handlers */
      }
    }

    return () => {
      clearTimer()
      wantPlay.current = false
      audio.pause()
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('error', onDrop)
      audio.removeEventListener('ended', onDrop)
      audio.removeAttribute('src')
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const level = muted ? 0 : volume
    if (gainNode.current) {
      gainNode.current.gain.value = level
      audio.muted = false
      audio.volume = 1
    } else {
      audio.volume = level
      audio.muted = level === 0
    }
  }, [muted, volume])

  useEffect(() => {
    engine.current.sync()
  }, [track])

  const toggle = useCallback(() => {
    if (wantPlay.current) engine.current.stop()
    else engine.current.start()
  }, [])

  const restart = useCallback(() => {
    engine.current.stop()
    engine.current.start()
  }, [])

  const setVolume = useCallback((value: number) => {
    const next = Math.min(1, Math.max(0, value))
    setVolumeState(next)
    setMuted(false)
    try {
      localStorage.setItem(VOLUME_KEY, String(next))
    } catch {
      /* ignore */
    }
  }, [])

  const toggleMute = useCallback(() => {
    setMuted((current) => !current)
  }, [])

  const api = useMemo<PlayerApi>(
    () => ({ status, volume, muted, toggle, restart, setVolume, toggleMute, setTrack, track }),
    [status, volume, muted, toggle, restart, setVolume, toggleMute, track],
  )

  return (
    <Ctx.Provider value={api}>
      <audio ref={audioRef} className="ghost-audio" preload="none" />
      {children}
    </Ctx.Provider>
  )
}

export function usePlayer() {
  const value = useContext(Ctx)
  if (!value) throw new Error('Player is missing')
  return value
}

export function Equalizer({ active }: { active: boolean }) {
  return (
    <div className={active ? 'eq' : 'eq is-quiet'} aria-hidden="true">
      {Array.from({ length: 22 }, (_, index) => (
        <span
          key={index}
          style={{
            animationDelay: `${(index % 7) * 0.08}s`,
            animationDuration: `${0.75 + (index % 5) * 0.12}s`,
          }}
        />
      ))}
    </div>
  )
}

export function statusLine(
  status: PlayerStatus,
  labels: { connecting: string; reconnecting: string; onAir: string; paused: string; error: string; tapToPlay: string },
) {
  switch (status) {
    case 'connecting':
      return labels.connecting
    case 'reconnecting':
      return labels.reconnecting
    case 'live':
      return labels.onAir
    case 'paused':
      return labels.paused
    case 'error':
      return labels.error
    default:
      return labels.tapToPlay
  }
}
