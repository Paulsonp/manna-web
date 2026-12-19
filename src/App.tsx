import { useEffect, useRef, useState } from 'react'
import { PLAY_STORE_URL, PROGRAMS, SUBSCRIBE_EMAIL, YOUTUBE_CHANNEL_URL, istClock, localClock, localSlot, programState, todaysVerse } from './config'
import { statusLine, usePlayer } from './player'
import { useReveal } from './reveal'
import { PopularShows } from './shows'

const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'shows', label: 'Shows' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'about', label: 'About' },
]

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

function IconPlay() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M8.2 5.2v13.6L19.2 12 8.2 5.2z" fill="currentColor" />
    </svg>
  )
}

function IconPause() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M6 5h4.2v14H6V5zm7.8 0H18v14h-4.2V5z" fill="currentColor" />
    </svg>
  )
}

function IconVolume({ muted, low }: { muted: boolean; low: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M4 9.5h3.2L11.2 6v12L7.2 14.5H4v-5z" fill="currentColor" />
      {muted ? (
        <path d="M15.2 9.4l4.6 4.6M19.8 9.4l-4.6 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path
          d={low ? 'M15 9.2a4 4 0 0 1 0 5.6' : 'M15 9.2a4 4 0 0 1 0 5.6M17.6 6.6a7.5 7.5 0 0 1 0 10.8'}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

function IconRefresh() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M19 12a7 7 0 1 1-2-4.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M19 4.5V8h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconMenu({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {open ? (
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  )
}

function Wave({ live }: { live: boolean }) {
  const heights = [8, 14, 22, 12, 28, 16, 34, 18, 26, 12, 30, 20, 14, 24, 10, 18, 32, 14, 22, 8]
  return (
    <div className={live ? 'wave is-live' : 'wave'} aria-hidden="true">
      {heights.map((height, index) => (
        <span key={index} style={{ height, animationDelay: `${(index % 6) * 0.08}s` }} />
      ))}
    </div>
  )
}

const ART: Record<string, string> = {
  dawn: '/good-morning.jpg',
  worship: '/word-of-god.jpg',
  night: '/english-programs.jpg',
  word: '/word-for-the-night.jpg',
  evening: '/evening-news.jpg',
  grace: '/stories-of-grace.jpg',
}

function Art({ tone }: { tone: string }) {
  const src = ART[tone]
  if (src) {
    return (
      <div className="art art-photo" aria-hidden="true">
        <img src={src} alt="" />
      </div>
    )
  }
  return (
    <div className={`art art-${tone}`} aria-hidden="true">
      <span />
      <span />
      <i />
    </div>
  )
}

export function App() {
  const player = usePlayer()
  const setTrack = player.setTrack
  const now = useNow()
  const clock = istClock(now)
  const place = localClock(now)
  const { index, progress } = programState(clock.hour, clock.minute)
  const current = PROGRAMS[index]
  const verse = todaysVerse(now)
  const playing = player.status === 'live' || player.status === 'connecting' || player.status === 'reconnecting'
  const status = statusLine(player.status, {
    connecting: 'Connecting…',
    reconnecting: 'Reconnecting…',
    onAir: 'On air',
    paused: 'Paused',
    error: 'The stream dropped. Press play to join again.',
    tapToPlay: 'Tap to listen live',
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('home')
  const [joined, setJoined] = useState(false)
  const [nowRef, nowIn] = useReveal<HTMLElement>()
  const [dayRef, dayIn] = useReveal<HTMLElement>()
  const [aboutRef, aboutIn] = useReveal<HTMLElement>()
  const [footRef, footIn] = useReveal<HTMLElement>()
  const heroRef = useRef<HTMLElement>(null)
  const [docked, setDocked] = useState(false)
  const quiet = player.muted || player.volume === 0
  const low = !player.muted && player.volume > 0 && player.volume < 0.5

  useEffect(() => {
    document.documentElement.lang = 'en'
    document.title = 'Radio Manna — Live Christian Radio'
  }, [])

  useEffect(() => {
    setTrack({ title: current.title, artist: 'Radio Manna' })
  }, [current.title, setTrack])

  useEffect(() => {
    const hero = heroRef.current
    if (!hero) return
    const observer = new IntersectionObserver(([entry]) => setDocked(!entry.isIntersecting), { threshold: 0.12 })
    observer.observe(hero)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div className="aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <a className="skip" href="#listen">
        Skip to listen
      </a>
      <header className="top">
        <div className="wrap top-bar">
          <a className="brand" href="#home" onClick={() => setActive('home')}>
            <img src="/logo.png" alt="Radio Manna — a day with the Lord" />
          </a>
          <nav className="nav" aria-label="Primary">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={active === item.id ? 'page' : undefined}
                onClick={() => setActive(item.id)}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="top-actions">
            <a className="btn btn-pink" href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
              Download App
            </a>
            <button
              className="menu-btn"
              type="button"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <IconMenu open={menuOpen} />
            </button>
          </div>
        </div>
        {menuOpen ? (
          <nav className="drawer wrap" aria-label="Menu">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => {
                  setActive(item.id)
                  setMenuOpen(false)
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>
        ) : null}
      </header>

      <main>
        <section ref={heroRef} className="hero wrap" id="home">
          <div className="hero-copy" id="listen">
            <h1>
              Live Radio.
              <span>A day with the LORD.</span>
            </h1>
            <p className="lede">Malayalam Christian radio, on air day and night</p>
            <p className="freq">24/7</p>
            <div className="hero-actions">
              <button className="btn btn-pink" type="button" onClick={player.toggle}>
                {playing ? <IconPause /> : <IconPlay />}
                {playing ? 'Pause' : 'Play Live'}
              </button>
              <button className="icon-round" type="button" aria-label="Reconnect stream" onClick={player.restart}>
                <IconRefresh />
              </button>
              <div className="vol">
                <button
                  className="vol-btn"
                  type="button"
                  aria-label={player.muted || player.volume === 0 ? 'Unmute' : 'Mute'}
                  onClick={player.toggleMute}
                >
                  <IconVolume muted={quiet} low={low} />
                </button>
                <label>
                  <span className="sr">Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={player.muted ? 0 : player.volume}
                    onInput={(event) => player.setVolume(Number(event.currentTarget.value))}
                    onChange={(event) => player.setVolume(Number(event.target.value))}
                  />
                </label>
              </div>
            </div>
            <p className={`hint${player.status === 'error' ? ' is-error' : ''}`} role="status">
              {status}
              <span>
                {' '}
                · {place.time} {place.zone}
              </span>
            </p>
          </div>

          <div className="dial-wrap">
            <div className={playing ? 'dial is-on' : 'dial'}>
              <div className="halo" />
              <div className="face">
                <span className="badge">{playing ? 'ON AIR' : '24/7'}</span>
                <img className="face-logo" src="/logo.png" alt="Radio Manna — a day with the Lord" />
                {/* <strong>Live</strong> */}
                <Wave live={player.status === 'live'} />
              </div>
              <button className="dial-play" type="button" onClick={player.toggle} aria-pressed={playing} aria-label={playing ? 'Pause' : 'Play'}>
                {playing ? <IconPause /> : <IconPlay />}
              </button>
            </div>
          </div>
        </section>

        <section ref={nowRef} className={`wrap reveal${nowIn ? ' is-in' : ''}`}>
          <article className="now">
            <p className="eyebrow">On Air Now</p>
            <div className="now-body">
              <Art tone={current.tone} />
              <div className="now-copy">
                <h2>{current.title}</h2>
                <p className="hosts">Radio Manna · Live</p>
                <p className="slot">{localSlot(current.start, PROGRAMS[(index + 1) % PROGRAMS.length].start, now)}</p>
                <p className="detail">{current.detail}</p>
                <p className="verse">
                  {verse.text} <cite>{verse.ref}</cite>
                </p>
                <div className="now-actions">
                  <a className="btn btn-ghost" href="#schedule" onClick={() => setActive('schedule')}>
                    View Schedule
                  </a>
                  <span className="meter" aria-hidden="true">
                    <i style={{ width: `${Math.round(progress * 100)}%` }} />
                  </span>
                </div>
              </div>
            </div>
          </article>
        </section>

        <PopularShows />

        <section ref={dayRef} className={`wrap block reveal${dayIn ? ' is-in' : ''}`} id="schedule">
          <div className="block-head">
            <h2>Today’s Schedule</h2>
            <span>{place.zone}</span>
          </div>
          <ol className="day">
            {PROGRAMS.map((show, showIndex) => (
              <li key={show.id} className={showIndex === index ? 'is-now' : undefined} aria-current={showIndex === index ? 'true' : undefined}>
                <Art tone={show.tone} />
                <div>
                  <h3>{show.title}</h3>
                  <p>{localSlot(show.start, PROGRAMS[(showIndex + 1) % PROGRAMS.length].start, now)}</p>
                </div>
                {showIndex === index ? <b>Now</b> : null}
              </li>
            ))}
          </ol>
        </section>

        <section ref={aboutRef} className={`wrap block reveal${aboutIn ? ' is-in' : ''}`} id="about">
          <div className="connect">
            <div className="about-copy">
              <h2>About Us</h2>
              <p>Warm greeting from Manna Broadcasting Network</p>
              <p>
                To proclaim the written Word (Bible) and the incarnated Word (Christ) 24/7. This has been planned to
                cater the needs of all age groups with the participation of our believers around the world. You will be
                able to watch a variety of spiritual programmes, round the clock!
              </p>
              <p>
                We're dedicated to building the best possible bible based programs and we'd love to hear your thoughts
                on how Radio Manna can be improved. We invite programs of all kind along with your earnest prayer and
                promotion of Radio Manna. You can use our official email id given below to pass along any suggestions
                or comments to the Radio Manna team.
              </p>
              <p className="about-sign">
                Sincerely,
                <br />
                Manna Broadcasting Network
              </p>
            </div>
            <div className="news-col">
            <form
              className="news"
              onSubmit={(event) => {
                event.preventDefault()
                const data = new FormData(event.currentTarget)
                const email = String(data.get('email') ?? '').trim()
                const subject = encodeURIComponent('Subscribe to Radio Manna')
                const body = encodeURIComponent(`Please add me to station news.\n\nSubscriber email: ${email}`)
                window.location.href = `mailto:${SUBSCRIBE_EMAIL}?subject=${subject}&body=${body}`
                setJoined(true)
              }}
            >
              <h2>Subscribe to our newsletter</h2>
              <p>Get updates on shows, the day’s word, and prayer.</p>
              {joined ? (
                <p className="joined">
                  Your email is ready to send to <a href={`mailto:${SUBSCRIBE_EMAIL}`}>{SUBSCRIBE_EMAIL}</a>.
                </p>
              ) : (
                <div className="news-row">
                  <label className="sr" htmlFor="email">
                    Email
                  </label>
                  <input id="email" name="email" type="email" required placeholder="Enter your email" autoComplete="email" />
                  <button className="btn btn-pink" type="submit">
                    Subscribe
                  </button>
                </div>
              )}
            </form>
            <div className="socials">
              <a className="is-x" href="https://x.com/Radiomannalive" aria-label="Radio Manna on X" target="_blank" rel="noreferrer">
                <XIcon />
              </a>
              <a className="is-facebook" href="https://www.facebook.com/radiomannaonline/" aria-label="Radio Manna on Facebook" target="_blank" rel="noreferrer">
                <FacebookIcon />
              </a>
              <a className="is-instagram" href="https://www.instagram.com/radiomannalive/" aria-label="Radio Manna on Instagram" target="_blank" rel="noreferrer">
                <InstagramIcon />
              </a>
              <a className="is-threads" href="https://www.threads.com/@radiomannalive" aria-label="Radio Manna on Threads" target="_blank" rel="noreferrer">
                <ThreadsIcon />
              </a>
              <a className="is-tumblr" href="https://www.tumblr.com/dashboard/following" aria-label="Radio Manna on Tumblr" target="_blank" rel="noreferrer">
                <TumblrIcon />
              </a>
              <a className="is-youtube" href={YOUTUBE_CHANNEL_URL} aria-label="Radio Manna on YouTube" target="_blank" rel="noreferrer">
                <YouTubeIcon />
              </a>
            </div>
            {/* <a className="social-mail" href={`mailto:${SUBSCRIBE_EMAIL}`}>
              {SUBSCRIBE_EMAIL}
            </a> */}
            </div>
          </div>
        </section>
      </main>

      <footer ref={footRef} className={`foot wrap reveal${footIn ? ' is-in' : ''}`}>
        <p>© {now.getFullYear()} Radio Manna</p>
        <p>Live 24 hours · a day with the LORD</p>
      </footer>

      <aside className={`mini${docked ? ' is-in' : ''}${playing ? ' is-live' : ''}`} aria-label="Mini player" inert={!docked}>
        <a className="mini-meta" href="#listen">
          <span className="mini-bars" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="mini-copy">
            <strong>Radio Manna</strong>
            <span>{current.title}</span>
          </span>
        </a>
        <button className="mini-play" type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={player.toggle}>
          {playing ? <IconPause /> : <IconPlay />}
        </button>
        <div className="vol">
          <button className="vol-btn" type="button" aria-label={quiet ? 'Unmute' : 'Mute'} onClick={player.toggleMute}>
            <IconVolume muted={quiet} low={low} />
          </button>
          <label>
            <span className="sr">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={player.muted ? 0 : player.volume}
              onInput={(event) => player.setVolume(Number(event.currentTarget.value))}
              onChange={(event) => player.setVolume(Number(event.target.value))}
            />
          </label>
        </div>
      </aside>
    </>
  )
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M22 12.2s0-3.2-.4-4.6c-.2-.9-.9-1.6-1.8-1.8C18.2 5.4 12 5.4 12 5.4s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 9 2 12.2 2 12.2s0 3.2.4 4.6c.2.9.9 1.6 1.8 1.8 1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.4.4-4.6.4-4.6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M10.2 9.4v5.6L15.4 12l-5.2-2.6z" fill="currentColor" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M4 4l6.7 8.8L4.3 20H6.6l4.7-5.4L15.4 20H20l-7-9.2L19.4 4h-2.3l-4.3 5L8.6 4H4z" fill="currentColor" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M14.2 20v-7.1h2.4l.4-2.8h-2.8V8.4c0-.8.2-1.4 1.4-1.4H17V4.5c-.3 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v2.1H9v2.8h2.4V20h2.8z" fill="currentColor" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.05" fill="currentColor" />
    </svg>
  )
}

function ThreadsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm-1.782-9.06c-.353.286-.55.678-.54 1.078.01.374.188.668.5.83.42.218.96.216 1.48-.005.696-.295 1.156-.88 1.332-1.695-.51-.085-1.056-.12-1.62-.108-.49.012-.9.08-1.152.2Z"
      />
    </svg>
  )
}

function TumblrIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M14.6 20.2c-2.4 0-3.4-1.7-3.4-3.4V11H9V8.4c2.2-.6 2.8-2.6 2.9-3.6h2.4v3.3h2.8V11h-2.8v5.2c0 .8.4 1.2 1.1 1.2.4 0 .8-.1 1.1-.2l.6 2.2c-.6.4-1.5.8-2.5.8z" fill="currentColor" />
    </svg>
  )
}
