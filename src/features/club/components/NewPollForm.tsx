import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { useCatalog } from '@/features/library/hooks'
import { useCreatePoll } from '../hooks'
import { localInputToISO } from '../logic'

interface Draft { label: string; book_id: string }

export function NewPollForm({ userId, award = false }: { userId: string; award?: boolean }) {
  const create = useCreatePoll(userId)
  const catalog = useCatalog('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [closes, setCloses] = useState('')
  const [options, setOptions] = useState<Draft[]>([{ label: '', book_id: '' }, { label: '', book_id: '' }])
  const filled = options.filter((o) => o.label.trim())

  const setOption = (i: number, patch: Partial<Draft>) => setOptions((all) => all.map((o, idx) => (idx === i ? { ...o, ...patch } : o)))

  return (
    <form
      className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault()
        create.mutate(
          {
            title: title.trim(),
            description: description.trim() || null,
            closes_at: localInputToISO(closes),
            is_award: award,
            options: filled.map((o) => ({ label: o.label.trim(), book_id: o.book_id || null })),
          },
          { onSuccess: () => { setTitle(''); setDescription(''); setCloses(''); setOptions([{ label: '', book_id: '' }, { label: '', book_id: '' }]) } },
        )
      }}
    >
      <h2 className="text-xl">{award ? 'Crear un premio literario' : 'Crear una votación'}</h2>
      <TextField label={award ? 'Nombre del premio' : 'Pregunta'} required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={award ? 'Ej. Libro del año 2026' : 'Ej. ¿Cuál será nuestra próxima lectura?'} />
      <TextAreaField label="Descripción (opcional)" rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
      <TextField label="Cierra el" type="datetime-local" required value={closes} onChange={(e) => setCloses(e.target.value)} hint="Hora de Guadalajara. Se cierra sola a esa hora." />

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Opciones (2 a 8)</legend>
        {options.map((o, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <input
              aria-label={`Opción ${i + 1}`}
              placeholder={`Opción ${i + 1}`}
              maxLength={150}
              value={o.label}
              onChange={(e) => setOption(i, { label: e.target.value })}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
            />
            <select
              aria-label={`Libro de la opción ${i + 1}`}
              value={o.book_id}
              onChange={(e) => {
                const book = catalog.data?.find((b) => b.id === e.target.value)
                setOption(i, { book_id: e.target.value, ...(book && !o.label.trim() ? { label: book.title } : {}) })
              }}
              className="min-h-11 max-w-[11rem] rounded-xl border border-line bg-surface px-2 text-sm"
            >
              <option value="">Sin libro</option>
              {catalog.data?.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
            </select>
            {options.length > 2 && (
              <button type="button" aria-label={`Quitar opción ${i + 1}`} onClick={() => setOptions((all) => all.filter((_, idx) => idx !== i))} className="grid size-10 place-items-center rounded-full hover:bg-sunken">
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>
        ))}
        {options.length < 8 && (
          <Button variant="ghost" size="sm" onClick={() => setOptions((all) => [...all, { label: '', book_id: '' }])}>
            <Plus className="size-4" aria-hidden /> Agregar opción
          </Button>
        )}
      </fieldset>

      {create.isError && <Alert tone="error">No se pudo crear la votación. Revisa que cierre en el futuro.</Alert>}
      <Button type="submit" loading={create.isPending} disabled={!title.trim() || !closes || filled.length < 2}>
        {award ? 'Crear premio' : 'Crear votación'}
      </Button>
    </form>
  )
}
