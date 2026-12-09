import { useState } from 'react'
import { Lock, MailOpen, Trash2 } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { useCapsules, useCreateCapsule, useDeleteCapsule } from '@/features/club/hooks'
import { localInputToISO, opensIn } from '@/features/club/logic'
import { formatLongDate, todayISO } from '@/utils/format'

/** Cápsula literaria: cartas selladas hasta una fecha; el texto no se puede leer antes. */
export function CapsulesPage() {
  const { profile } = useAuth()
  const capsules = useCapsules()
  const create = useCreateCapsule(profile?.id ?? '')
  const remove = useDeleteCapsule()
  const [body, setBody] = useState('')
  const [date, setDate] = useState('')
  const [forClub, setForClub] = useState(false)
  if (!profile) return null
  const tomorrow = new Date(Date.now() + 86_400_000)
  const minDate = todayISO(tomorrow)

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Cápsula literaria</h1>
        <p className="mt-2 text-ink-soft">Escribe una carta, séllala y ábrela en la fecha que elijas: tus metas de lectura, una reflexión, un mensaje al club.</p>
      </header>

      <form
        className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
        onSubmit={(e) => {
          e.preventDefault()
          create.mutate({ body: body.trim(), open_at: localInputToISO(`${date}T00:00`), for_club: forClub }, { onSuccess: () => { setBody(''); setDate(''); setForClub(false) } })
        }}
      >
        <h2 className="text-xl">Sellar una cápsula</h2>
        <TextAreaField label="Tu carta" rows={5} maxLength={2000} required value={body} onChange={(e) => setBody(e.target.value)} />
        <TextField label="Se abre el" type="date" required min={minDate} value={date} onChange={(e) => setDate(e.target.value)} hint="Una vez sellada, nadie puede leerla antes, ni tú." />
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={forClub} onChange={(e) => setForClub(e.target.checked)} className="size-5 accent-[var(--forest)]" />
          Compartirla con todo el club cuando se abra
        </label>
        {create.isError && <Alert tone="error">No se pudo sellar. Revisa que la fecha sea futura.</Alert>}
        <Button type="submit" loading={create.isPending} disabled={!body.trim() || !date}><Lock className="size-4" aria-hidden /> Sellar cápsula</Button>
      </form>

      {capsules.isLoading ? <Spinner /> : capsules.isError ? <ErrorState onRetry={() => capsules.refetch()} /> : (capsules.data?.length ?? 0) === 0 ? (
        <EmptyState title="Aún no hay cápsulas" description="Sella la primera arriba." />
      ) : (
        <ul className="space-y-4">
          {capsules.data?.map((c) => {
            const mine = c.author_id === profile.id
            return (
              <li key={c.id} className="space-y-2 rounded-card border border-line bg-surface p-5 shadow-soft">
                <div className="flex items-center gap-2">
                  {c.opened ? <MailOpen className="size-5 text-bronze" aria-hidden /> : <Lock className="size-5 text-ink-soft" aria-hidden />}
                  <p className="min-w-0 flex-1 font-medium">{mine ? 'Tu cápsula' : `Cápsula de ${c.author_name}`}</p>
                  {c.for_club && <Badge tone="forest">Para el club</Badge>}
                  {mine && (
                    <button type="button" aria-label="Eliminar cápsula" disabled={remove.isPending} onClick={() => remove.mutate(c.id)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
                {c.opened ? (
                  <p className="whitespace-pre-line text-[0.95rem]">{c.body}</p>
                ) : (
                  <p className="text-sm text-ink-soft">Sellada. Se abre {opensIn(c.open_at)} · {formatLongDate(c.open_at)}.</p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
