import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useCreateChallenge } from '../hooks'
import { todayISO } from '@/utils/format'

export function NewChallengeForm({ userId }: { userId: string }) {
  const create = useCreateChallenge(userId)
  const today = todayISO()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [goal, setGoal] = useState('3')
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState('')
  const goalNum = Number.parseInt(goal, 10)
  const valid = title.trim() && goalNum >= 1 && goalNum <= 100 && start && end && end >= start

  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        create.mutate(
          { title: title.trim(), description: description.trim() || null, goal_books: goalNum, starts_on: start, ends_on: end },
          { onSuccess: () => { setTitle(''); setDescription(''); setEnd('') } },
        )
      }}
    >
      <h2 className="text-xl">Crear un reto</h2>
      <TextField label="Nombre del reto" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Tres libros en el verano" />
      <TextAreaField label="Descripción (opcional)" rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Meta (libros)" inputMode="numeric" value={goal} onChange={(e) => setGoal(e.target.value.replace(/\D/g, ''))} />
        <TextField label="Inicia" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        <TextField label="Termina" type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} error={end && end < start ? 'Debe ser después del inicio' : undefined} />
      </div>
      {create.isError && <Alert tone="error">No se pudo crear el reto. Intenta de nuevo.</Alert>}
      <Button type="submit" loading={create.isPending} disabled={!valid}>
        Crear reto
      </Button>
    </form>
  )
}
