import { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, RotateCcw, Square } from 'lucide-react'
import { Button } from '@/components/ui/Button'

const MAX_SECONDS = 60

function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t))
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Graba una nota de voz de hasta 60 s con el micrófono del celular o la compu. */
export function VoiceRecorder({ value, onChange }: { value: Blob | null; onChange: (b: Blob | null) => void }) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const timer = useRef<number | null>(null)
  const url = useMemo(() => (value ? URL.createObjectURL(value) : null), [value])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  useEffect(() => () => stopAll(), [])

  function stopAll() {
    if (timer.current) window.clearInterval(timer.current)
    timer.current = null
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }

  async function start() {
    setError(null)
    const mime = pickMime()
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Tu navegador no permite grabar audio aquí.')
      return
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('No pudimos usar el micrófono. Revisa el permiso en tu navegador.')
      return
    }
    const chunks: BlobPart[] = []
    const rec = new MediaRecorder(stream.current, mime ? { mimeType: mime, audioBitsPerSecond: 48_000 } : undefined)
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    rec.onstop = () => {
      stopAll()
      setRecording(false)
      const blob = new Blob(chunks, { type: (rec.mimeType || mime || 'audio/webm').split(';')[0] })
      onChange(blob.size ? blob : null)
    }
    recorder.current = rec
    rec.start()
    setSeconds(0)
    setRecording(true)
    const started = Date.now()
    timer.current = window.setInterval(() => {
      const s = (Date.now() - started) / 1000
      setSeconds(s)
      if (s >= MAX_SECONDS) rec.state !== 'inactive' && rec.stop()
    }, 200)
  }

  const stop = () => recorder.current?.state === 'recording' && recorder.current.stop()

  if (value && url && !recording) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <audio src={url} controls className="h-10 min-w-0 flex-1" />
        <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
          <RotateCcw className="size-4" aria-hidden /> Grabar otra
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {recording ? (
        <div className="flex items-center gap-3">
          <span className="relative grid size-11 place-items-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-danger/30" />
            <span className="size-3.5 rounded-full bg-danger" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium tabular-nums">{mmss(seconds)} <span className="text-sm text-ink-soft">/ {mmss(MAX_SECONDS)}</span></p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
              <div className="h-full rounded-full bg-danger transition-[width]" style={{ width: `${Math.min(100, (seconds / MAX_SECONDS) * 100)}%` }} />
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={stop}>
            <Square className="size-4" aria-hidden /> Listo
          </Button>
        </div>
      ) : (
        <Button size="sm" variant="secondary" onClick={() => void start()}>
          <Mic className="size-4" aria-hidden /> Grabar nota de voz
        </Button>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
      {!recording && !error && <p className="text-xs text-ink-soft">Hasta un minuto. Puedes escucharla antes de mandarla.</p>}
    </div>
  )
}
