import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useUpdatePoll } from '../hooks'
import { isoToLocalInput, localInputToISO } from '../logic'
import type { Poll } from '@/types'

/** Corrige una votación existente: título, descripción, cierre y texto de las opciones (no agrega ni quita opciones, para no perder votos). */
export function EditPollForm({ poll, onDone }: { poll: Poll; onDone: () => void }) {
  const update = useUpdatePoll(poll.id)
  const [title, setTitle] = useState(poll.title)
  const [description, setDescription] = useState(poll.description ?? '')
  const [closes, setCloses] = useState(isoToLocalInput(poll.closes_at))
  const [labels, setLabels] = useState(Object.fromEntries(poll.options.map((o) => [o.id, o.label])))
  const valid = title.trim() && closes && poll.options.every((o) => labels[o.id]?.trim())

  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        update.mutate(
          {
            title: title.trim(),
            description: description.trim() || null,
            closes_at: localInputToISO(closes),
            options: poll.options.map((o) => ({ id: o.id, label: (labels[o.id] ?? o.label).trim(), book_id: o.book_id })),
          },
          { onSuccess: onDone },
        )
      }}
    >
      <h2 className="text-xl">{poll.is_award ? 'Editar premio' : 'Editar votación'}</h2>
      <TextField label={poll.is_award ? 'Nombre del premio' : 'Pregunta'} required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextAreaField label="Descripción (opcional)" rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
      <TextField label="Cierra el" type="datetime-local" required value={closes} onChange={(e) => setCloses(e.target.value)} hint="Hora de Guadalajara. Si lo mueves al futuro, la votación se reabre." />
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Opciones (el texto se puede corregir; los votos se conservan)</legend>
        {poll.options.map((o, i) => (
          <input
            key={o.id}
            aria-label={`Opción ${i + 1}`}
            maxLength={150}
            value={labels[o.id] ?? ''}
            onChange={(e) => setLabels((all) => ({ ...all, [o.id]: e.target.value }))}
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
          />
        ))}
      </fieldset>
      {update.isError && <Alert tone="error">No se pudo guardar. Intenta de nuevo.</Alert>}
      <div className="flex gap-3">
        <Button type="submit" loading={update.isPending} disabled={!valid}>Guardar cambios</Button>
        <Button variant="ghost" onClick={onDone}>Cancelar</Button>
      </div>
    </form>
  )
}
