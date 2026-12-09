import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useCreateChallenge, useUpdateChallenge } from '../hooks'
import type { Challenge } from '@/types'
import { todayISO } from '@/utils/format'

/** Crea un reto, o edita uno existente si se pasa `edit`. */
export function NewChallengeForm({ userId, edit, onDone }: { userId: string; edit?: Challenge; onDone?: () => void }) {
  const create = useCreateChallenge(userId)
  const update = useUpdateChallenge(edit?.id ?? '')
  const save = edit ? update : create
  const today = todayISO()
  const [title, setTitle] = useState(edit?.title ?? '')
  const [description, setDescription] = useState(edit?.description ?? '')
  const [goal, setGoal] = useState(edit ? String(edit.goal_books) : '3')
  const [start, setStart] = useState(edit?.starts_on ?? today)
  const [end, setEnd] = useState(edit?.ends_on ?? '')
  const goalNum = Number.parseInt(goal, 10)
  const valid = title.trim() && goalNum >= 1 && goalNum <= 100 && start && end && end >= start

  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate(
          { title: title.trim(), description: description.trim() || null, goal_books: goalNum, starts_on: start, ends_on: end },
          { onSuccess: () => { if (edit) onDone?.(); else { setTitle(''); setDescription(''); setEnd('') } } },
        )
      }}
    >
      <h2 className="text-xl">{edit ? 'Editar reto' : 'Crear un reto'}</h2>
      <TextField label="Nombre del reto" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Tres libros en el verano" />
      <TextAreaField label="Descripción (opcional)" rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Meta (libros)" inputMode="numeric" value={goal} onChange={(e) => setGoal(e.target.value.replace(/\D/g, ''))} />
        <TextField label="Inicia" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        <TextField label="Termina" type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} error={end && end < start ? 'Debe ser después del inicio' : undefined} />
      </div>
      {save.isError && <Alert tone="error">No se pudo guardar el reto. Intenta de nuevo.</Alert>}
      <div className="flex gap-3">
        <Button type="submit" loading={save.isPending} disabled={!valid}>
          {edit ? 'Guardar cambios' : 'Crear reto'}
        </Button>
        {edit && <Button variant="ghost" onClick={onDone}>Cancelar</Button>}
      </div>
    </form>
  )
}
