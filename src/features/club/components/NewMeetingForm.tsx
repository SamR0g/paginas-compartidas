import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useCreateMeeting, useUpdateMeeting } from '../hooks'
import { isoToLocalInput, localInputToISO } from '../logic'
import type { Meeting } from '@/types'
import { BookSelect } from './BookSelect'

/** Crea una reunión, o edita una existente si se pasa `edit`. */
export function NewMeetingForm({ userId, edit, onDone }: { userId: string; edit?: Meeting; onDone?: () => void }) {
  const create = useCreateMeeting(userId)
  const update = useUpdateMeeting(edit?.id ?? '')
  const save = edit ? update : create
  const [title, setTitle] = useState(edit?.title ?? '')
  const [when, setWhen] = useState(edit ? isoToLocalInput(edit.starts_at) : '')
  const [location, setLocation] = useState(edit?.location ?? '')
  const [description, setDescription] = useState(edit?.description ?? '')
  const [bookId, setBookId] = useState(edit?.book_id ?? '')

  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate(
          { title: title.trim(), description: description.trim() || null, starts_at: localInputToISO(when), location: location.trim() || null, book_id: bookId || null },
          { onSuccess: () => { if (edit) onDone?.(); else { setTitle(''); setWhen(''); setLocation(''); setDescription(''); setBookId('') } } },
        )
      }}
    >
      <h2 className="text-xl">{edit ? 'Editar reunión' : 'Programar una reunión'}</h2>
      <TextField label="Título" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Café y charla sobre Demian" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Fecha y hora" type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} hint="Hora de Guadalajara" />
        <TextField label="Lugar (opcional)" maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} />
      </div>
      <BookSelect label="Libro relacionado (opcional)" value={bookId} onChange={setBookId} />
      <TextAreaField label="Descripción (opcional)" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
      {save.isError && <Alert tone="error">No se pudo guardar la reunión. Intenta de nuevo.</Alert>}
      <div className="flex gap-3">
        <Button type="submit" loading={save.isPending} disabled={!title.trim() || !when}>{edit ? 'Guardar cambios' : 'Crear reunión'}</Button>
        {edit && <Button variant="ghost" onClick={onDone}>Cancelar</Button>}
      </div>
    </form>
  )
}
