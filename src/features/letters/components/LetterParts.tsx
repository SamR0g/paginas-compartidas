import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { cn } from '@/utils/cn'
import { songLinks } from '../options'

/** Disco con la canción elegida y ligas para escucharla completa. */
export function SongCard({ title, artist, compact = false }: { title: string; artist: string | null; compact?: boolean }) {
  const links = songLinks(title, artist)
  return (
    <div className={cn('flex items-center gap-4 rounded-2xl bg-[#fbeeee]/90 p-3.5 text-[#2a2722] ring-1 ring-black/5', compact && 'p-3')}>
      <div className={cn('xmas-vinyl relative grid shrink-0 place-items-center rounded-full bg-[#1c1c22] shadow-soft', compact ? 'size-14' : 'size-20')}
        style={{ backgroundImage: 'repeating-radial-gradient(circle, #24242c 0 2px, #17171c 2px 4px)' }}>
        <span className={cn('grid place-items-center rounded-full bg-[#c42a3a]', compact ? 'size-5' : 'size-8')}>
          <span className="size-1.5 rounded-full bg-[#1c1c22]" />
        </span>
        <span className="absolute left-2 top-3 h-3 w-6 rotate-[-30deg] rounded-full bg-white/10" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('truncate font-serif font-semibold leading-snug', compact ? 'text-base' : 'text-xl')}>{title}</p>
        {artist && <p className="truncate text-sm text-[#5f5a52]">{artist}</p>}
        <p className="mt-1.5 text-xs text-[#7a746a]">Escúchala completa en</p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm font-medium">
          <a href={links.spotify} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#1db954]">Spotify</a>
          <a href={links.apple} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#fa2d48]">Apple Music</a>
          <a href={links.youtube} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#ff0000]">YouTube</a>
        </p>
      </div>
    </div>
  )
}

const mmss = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00')

/** Reproductor de la nota de voz con forma de onda decorativa. */
export function VoicePlayer({ url, from }: { url: string | undefined; from: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [d, setD] = useState(0)
  useEffect(() => { setPlaying(false); setT(0) }, [url])
  const bars = [6, 12, 18, 10, 22, 14, 8, 20, 26, 12, 16, 9, 21, 15, 7, 18, 24, 11, 14, 8, 19, 13, 6, 16]
  const progress = d ? t / d : 0
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-[#eef3fb]/90 p-3.5 text-[#2a2722] ring-1 ring-black/5">
      <button
        type="button"
        disabled={!url}
        aria-label={playing ? 'Pausar nota de voz' : 'Escuchar nota de voz'}
        onClick={() => { const a = audio.current; if (!a) return; if (a.paused) void a.play(); else a.pause() }}
        className="grid size-12 shrink-0 place-items-center rounded-full bg-[#262a5a] text-white shadow-soft transition hover:brightness-110 disabled:opacity-50"
      >
        {playing ? <Pause className="size-5" aria-hidden /> : <Play className="ml-0.5 size-5" aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Nota de voz de {from}</p>
        <div className="mt-1.5 flex h-7 items-center gap-[3px]" aria-hidden>
          {bars.map((h, i) => (
            <span key={i} className={cn('w-[3px] rounded-full transition-colors', i / bars.length < progress ? 'bg-[#262a5a]' : 'bg-[#262a5a]/25')} style={{ height: h }} />
          ))}
        </div>
        <p className="mt-1 text-xs tabular-nums text-[#7a746a]">{mmss(t)} / {mmss(d)}</p>
      </div>
      {url && (
        <audio
          ref={audio}
          src={url}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); setT(0) }}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setD(e.currentTarget.duration)}
          onDurationChange={(e) => setD(e.currentTarget.duration)}
        />
      )}
    </div>
  )
}

/** Foto tipo Polaroid sujeta con un clip. */
export function Polaroid({ url, className, onOpen }: { url: string | undefined; className?: string; onOpen?: () => void }) {
  return (
    <button type="button" onClick={onOpen} aria-label="Ver foto en grande" className={cn('relative block rotate-[3deg] bg-white p-2.5 pb-7 shadow-lift transition hover:rotate-[1deg]', className)}>
      {url ? <img src={url} alt="Foto de la carta" className="aspect-square w-full object-cover" /> : <span className="block aspect-square w-full animate-pulse bg-sunken" />}
      <svg viewBox="0 0 24 56" className="absolute -top-5 right-8 h-12 w-5 rotate-[18deg]" fill="none" aria-hidden>
        <path d="M8 50 V 10 a 6 6 0 0 1 12 0 V 44 a 9 9 0 0 1 -18 0 V 16" stroke="#9aa3ad" strokeWidth={3} strokeLinecap="round" />
        <path d="M8 50 V 10 a 6 6 0 0 1 12 0 V 44 a 9 9 0 0 1 -18 0 V 16" stroke="#e6eaee" strokeWidth={1} strokeLinecap="round" />
      </svg>
    </button>
  )
}
