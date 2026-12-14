export const SUBSCRIBE_EMAIL = 'abdielministry@gmail.com'
export const STREAM_URL = 'https://gains.reviveradio.net/proxy/radiomanna/stream'
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.wisdomstack.manna'
export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@Radiomanna'
export const YOUTUBE_CHANNEL_ID = 'UCS_nKVSeOrbovb4-NCGrDmg'
export const YOUTUBE_FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`

export const PROGRAMS = [
  { id: 'dawn', start: 5, title: 'Good Morning', slot: '5:00 AM – 7:00 AM', detail: 'The day opens with quiet prayer and scripture.', tone: 'dawn' },
  { id: 'morning', start: 7, title: 'The Word of God', slot: '7:00 AM – 9:00 AM', detail: 'The Word of God for the morning.', tone: 'worship' },
  { id: 'bread', start: 9, title: 'Daily Bread', slot: '9:00 AM – 12:00 PM', detail: 'A short, unhurried time in the Word.', tone: 'bread' },
  { id: 'noon', start: 12, title: 'Noon Prayer', slot: '12:00 PM – 3:00 PM', detail: 'A still moment in the middle of the day.', tone: 'noon' },
  { id: 'stories', start: 15, title: 'Stories of Grace', slot: '3:00 PM – 6:00 PM', detail: 'Testimonies of what God has done.', tone: 'grace' },
  { id: 'evening', start: 18, title: 'Evening News', slot: '6:00 PM – 9:00 PM', detail: 'Praise to carry home.', tone: 'evening' },
  { id: 'nightword', start: 21, title: 'Word for the Night', slot: '9:00 PM – 11:00 PM', detail: 'A closing word before rest.', tone: 'word' },
  { id: 'watch', start: 23, title: 'English Programs', slot: '11:00 PM – 5:00 AM', detail: 'Worship continues through the night.', tone: 'night' },
] as const

export type Program = (typeof PROGRAMS)[number]

export const VERSES = [
  { text: 'This is the day that the Lord has made; let us rejoice and be glad in it.', ref: 'Psalm 118:24' },
  { text: 'The Lord is my shepherd; I shall not want.', ref: 'Psalm 23:1' },
  { text: 'Be still, and know that I am God.', ref: 'Psalm 46:10' },
  { text: 'The steadfast love of the Lord never ceases.', ref: 'Lamentations 3:22' },
  { text: 'I can do all things through him who strengthens me.', ref: 'Philippians 4:13' },
  { text: 'Come to me, all who labor and are heavy laden, and I will give you rest.', ref: 'Matthew 11:28' },
  { text: 'The Lord bless you and keep you.', ref: 'Numbers 6:24' },
]

export function programState(hour: number, minute: number) {
  const first = PROGRAMS[0].start
  let index = PROGRAMS.length - 1
  if (hour >= first) {
    PROGRAMS.forEach((slot, slotIndex) => {
      if (hour >= slot.start) index = slotIndex
    })
  }
  const start = PROGRAMS[index].start
  const end = index === PROGRAMS.length - 1 ? first + 24 : PROGRAMS[index + 1].start
  const cursor = (hour < first ? hour + 24 : hour) + minute / 60
  const progress = Math.min(1, Math.max(0, (cursor - start) / (end - start)))
  return { index, next: (index + 1) % PROGRAMS.length, progress }
}

const STATION_ZONE = 'Asia/Kolkata'

export function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || STATION_ZONE
  } catch {
    return STATION_ZONE
  }
}

function zoneParts(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'short',
  }).formatToParts(date)
}

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return parts.find((item) => item.type === type)?.value ?? ''
}

export function istClock(date: Date) {
  const parts = zoneParts(date, STATION_ZONE)
  const hour = Number(part(parts, 'hour') || '0') % 24
  const minute = Number(part(parts, 'minute') || '0')
  const time = new Intl.DateTimeFormat(undefined, {
    timeZone: STATION_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
  return { time, hour, minute }
}

export function localClock(date: Date) {
  const timeZone = localTimeZone()
  const parts = zoneParts(date, timeZone)
  const time = new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
  return { time, zone: part(parts, 'timeZoneName') || timeZone }
}

function stationInstant(hour: number, date: Date) {
  const parts = zoneParts(date, STATION_ZONE)
  const stamp = `${part(parts, 'year')}-${part(parts, 'month')}-${part(parts, 'day')}T${String(hour).padStart(2, '0')}:00:00+05:30`
  return new Date(stamp)
}

export function localSlot(startHour: number, endHour: number, date = new Date()) {
  const timeZone = localTimeZone()
  const start = stationInstant(startHour, date)
  let end = stationInstant(endHour, date)
  if (end.getTime() <= start.getTime()) end = new Date(end.getTime() + 24 * 60 * 60 * 1000)
  const format = new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
  return `${format.format(start)} – ${format.format(end)}`
}

export function todaysVerse(date = new Date()) {
  const iso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
  const [year, month, day] = iso.split('-').map(Number)
  const index = Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000)
  return VERSES[index % VERSES.length]
}
