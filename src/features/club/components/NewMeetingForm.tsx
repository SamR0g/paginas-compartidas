import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useCreateMeeting } from '../hooks'
import { localInputToISO } from '../logic'
import { BookSelect } from './BookSelect'

export function NewMeetingForm({ userId }: { userId: string }) {
  const create = useCreateMeeting(userId)
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [bookId, setBookId] = useState('')

  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        create.mutate(
          { title: title.trim(), description: description.trim() || null, starts_at: localInputToISO(when), location: location.trim() || null, book_id: bookId || null },
          { onSuccess: () => { setTitle(''); setWhen(''); setLocation(''); setDescription(''); setBookId('') } },
        )
      }}
    >
      <h2 className="text-xl">Programar una reunión</h2>
      <TextField label="Título" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Café y charla sobre Demian" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Fecha y hora" type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} hint="Hora de Guadalajara" />
        <TextField label="Lugar (opcional)" maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} />
      </div>
      <BookSelect label="Libro relacionado (opcional)" value={bookId} onChange={setBookId} />
      <TextAreaField label="Descripción (opcional)" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
      {create.isError && <Alert tone="error">No se pudo crear la reunión. Intenta de nuevo.</Alert>}
      <Button type="submit" loading={create.isPending} disabled={!title.trim() || !when}>Crear reunión</Button>
    </form>
  )
}
