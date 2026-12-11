import { useState } from 'react'
import { Pencil, Pin, Trash2 } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { SingleImagePicker } from '@/components/ui/SingleImagePicker'
import { AnnouncementImage } from '@/features/club/components/AnnouncementImage'
import { useAnnouncementImageUrl, useAnnouncements, useCreateAnnouncement, useDeleteAnnouncement, useUpdateAnnouncement } from '@/features/club/hooks'
import { timeAgo } from '@/utils/format'

function EditAnnouncement({ a, userId, onDone }: { a: { id: string; title: string; body: string | null; pinned: boolean; image_path: string | null }; userId: string; onDone: () => void }) {
  const update = useUpdateAnnouncement(a.id, userId, a.image_path)
  const currentUrl = useAnnouncementImageUrl(a.image_path)
  const [file, setFile] = useState<File | null>(null)
  const [removed, setRemoved] = useState(false)
  const [title, setTitle] = useState(a.title)
  const [body, setBody] = useState(a.body ?? '')
  const [pinned, setPinned] = useState(a.pinned)
  return (
    <form
      className="w-full space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        update.mutate({ title: title.trim(), body: body.trim() || null, pinned, file, removeImage: removed && !file }, { onSuccess: onDone })
      }}
    >
      <TextField label="Título" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextAreaField label="Mensaje (opcional)" rows={3} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} />
      <SingleImagePicker file={file} onChange={setFile} current={removed ? null : currentUrl} onRemoveCurrent={() => setRemoved(true)} />
      <label className="flex min-h-9 items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
        Fijar arriba
      </label>
      {update.isError && <Alert tone="error">No se pudo guardar.</Alert>}
      <div className="flex gap-3">
        <Button type="submit" size="sm" loading={update.isPending} disabled={!title.trim()}>Guardar</Button>
        <Button variant="ghost" size="sm" onClick={onDone}>Cancelar</Button>
      </div>
    </form>
  )
}

export function AnnouncementsPage() {
  const { profile } = useAuth()
  const list = useAnnouncements(50)
  const create = useCreateAnnouncement(profile?.id ?? '')
  const remove = useDeleteAnnouncement()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [pinned, setPinned] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  if (!profile) return null

  return (
    <div className="space-y-8">
      <Card>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate({ title: title.trim(), body: body.trim() || null, pinned, file }, { onSuccess: () => { setTitle(''); setBody(''); setPinned(false); setFile(null) } })
          }}
        >
          <h2 className="text-xl">Publicar un anuncio</h2>
          <p className="text-sm text-ink-soft">Aparece en el inicio de todo el club y les llega como notificación.</p>
          <TextField label="Título" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextAreaField label="Mensaje (opcional)" rows={3} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} />
          <SingleImagePicker file={file} onChange={setFile} />
          <label className="flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Fijar arriba
          </label>
          {create.isError && <Alert tone="error">No se pudo publicar el anuncio.</Alert>}
          <Button type="submit" loading={create.isPending} disabled={!title.trim()}>Publicar anuncio</Button>
        </form>
      </Card>

      {list.isLoading ? (
        <Spinner />
      ) : list.isError ? (
        <ErrorState onRetry={() => list.refetch()} />
      ) : list.data?.length === 0 ? (
        <EmptyState title="Sin anuncios" description="Publica el primero arriba." />
      ) : (
        <ul className="space-y-3">
          {list.data?.map((a) => (
            <li key={a.id} className="flex items-start gap-3 rounded-card border border-line bg-surface p-4">
              {editingId === a.id ? (
                <EditAnnouncement a={a} userId={profile.id} onDone={() => setEditingId(null)} />
              ) : (
              <>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {a.pinned && <Pin className="size-4 text-bronze" aria-label="Fijado" />}
                  {a.title}
                </p>
                {a.body && <p className="mt-1 whitespace-pre-line text-sm">{a.body}</p>}
                <AnnouncementImage path={a.image_path} />
                <p className="mt-1 text-xs text-ink-soft">{timeAgo(a.created_at)}</p>
              </div>
              {a.pinned && <Badge tone="bronze">Fijado</Badge>}
              <button type="button" aria-label="Editar anuncio" onClick={() => setEditingId(a.id)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken">
                <Pencil className="size-4" aria-hidden />
              </button>
              <button type="button" aria-label="Eliminar anuncio" onClick={() => remove.mutate({ id: a.id, image_path: a.image_path })} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
                <Trash2 className="size-4" aria-hidden />
              </button>
              </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
