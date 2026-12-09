import { useState } from 'react'
import { EyeOff, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { BookSelect } from '@/features/club/components/BookSelect'
import { useBlindReads, useCreateBlindRead, useDeleteBlindRead } from '@/features/club/hooks'
import { localInputToISO } from '@/features/club/logic'
import { BookCover } from '@/features/library/components/BookCover'
import { ShareButton } from '@/components/ui/ShareButton'
import { blindReadMessage } from '@/utils/share'
import { formatDateTime } from '@/utils/format'

function NewBlindForm({ userId }: { userId: string }) {
  const create = useCreateBlindRead(userId)
  const [bookId, setBookId] = useState('')
  const [hint, setHint] = useState('')
  const [when, setWhen] = useState('')
  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        create.mutate({ book_id: bookId, hint: hint.trim(), reveal_at: localInputToISO(when) }, { onSuccess: () => { setBookId(''); setHint(''); setWhen('') } })
      }}
    >
      <h2 className="text-xl">Preparar una lectura a ciegas</h2>
      <p className="text-sm text-ink-soft">El libro queda oculto para todos (también para ti, una vez creada) hasta la fecha de revelación.</p>
      <BookSelect label="Libro secreto" value={bookId} onChange={setBookId} />
      <TextField label="Pista" required maxLength={300} value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Ej. Un clásico sobre la soledad y la memoria" />
      <TextField label="Se revela el" type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} hint="Hora de Guadalajara" />
      {create.isError && <Alert tone="error">No se pudo crear. Intenta de nuevo.</Alert>}
      <Button type="submit" loading={create.isPending} disabled={!bookId || !hint.trim() || !when}>Crear</Button>
    </form>
  )
}

export function BlindReadsPage() {
  const { profile } = useAuth()
  const reads = useBlindReads()
  const remove = useDeleteBlindRead()
  if (!profile) return null
  const staff = profile.role === 'admin' || profile.role === 'moderator'

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Lectura a ciegas</h1>
        <p className="mt-2 text-ink-soft">Sin portada, sin título: solo una pista. El libro se revela en su fecha.</p>
      </header>
      {staff && <NewBlindForm userId={profile.id} />}
      {reads.isLoading ? <Spinner /> : reads.isError ? <ErrorState onRetry={() => reads.refetch()} /> : (reads.data?.length ?? 0) === 0 ? (
        <EmptyState title="Aún no hay lecturas a ciegas" description={staff ? 'Prepara la primera arriba.' : 'Cuando haya una, aparecerá aquí.'} />
      ) : (
        <ul className="space-y-4">
          {reads.data?.map((r) => (
            <li key={r.id} className="flex gap-4 rounded-card border border-line bg-surface p-4 shadow-soft">
              {r.revealed ? (
                <BookCover title={r.title ?? ''} url={r.cover_url} className="w-20 shrink-0" />
              ) : (
                <div className="grid aspect-[2/3] w-20 shrink-0 place-items-center rounded-lg bg-forest text-forest-ink" aria-hidden><EyeOff className="size-7" /></div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                {r.revealed ? (
                  <Link to={`/libros/${r.book_id}`} className="block font-serif text-xl underline-offset-4 hover:underline">{r.title}</Link>
                ) : (
                  <p className="font-serif text-xl">Libro sorpresa</p>
                )}
                {r.revealed && r.authors && <p className="text-sm text-ink-soft">{r.authors.join(', ')}</p>}
                <p className="text-sm">«{r.hint}»</p>
                {!r.revealed && <ShareButton text={blindReadMessage(r.hint, r.reveal_at)} label="Compartir" className="mt-2" />}
                <p className="text-xs text-ink-soft">{r.revealed ? 'Revelado' : 'Se revela'} {formatDateTime(r.reveal_at)}</p>
              </div>
              {staff && (
                <button type="button" aria-label="Eliminar" disabled={remove.isPending} onClick={() => remove.mutate(r.id)} className="grid size-9 self-start place-items-center rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
