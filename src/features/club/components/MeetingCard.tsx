import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, BookOpen, MapPin, Pencil, Trash2 } from 'lucide-react'
import { ShareButton } from '@/components/ui/ShareButton'
import { meetingMessage } from '@/utils/share'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useAttendance, useCancelMeeting, useDeleteMeeting } from '../hooks'
import type { Attendee, MeetingPhoto } from '../api'
import { PhotoGallery } from './PhotoGallery'
import { NewMeetingForm } from './NewMeetingForm'
import { formatDateTime } from '@/utils/format'
import type { Meeting } from '@/types'

export function MeetingCard({ meeting, attendees, photos = [], userId, canManage, past }: { meeting: Meeting; attendees: Attendee[]; photos?: MeetingPhoto[]; userId: string; canManage: boolean; past: boolean }) {
  const attend = useAttendance(userId, meeting.id)
  const cancel = useCancelMeeting()
  const remove = useDeleteMeeting()
  const [confirm, setConfirm] = useState(false)
  const [editing, setEditing] = useState(false)
  const going = attendees.filter((a) => a.status === 'going')
  const mine = attendees.find((a) => a.user_id === userId)?.status ?? null
  const cancelled = Boolean(meeting.cancelled_at)

  if (editing) return <NewMeetingForm userId={userId} edit={meeting} onDone={() => setEditing(false)} />

  return (
    <article className={`space-y-4 rounded-card border border-line bg-surface p-5 shadow-soft ${cancelled || past ? 'opacity-80' : ''}`}>
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className={`text-xl ${cancelled ? 'line-through' : ''}`}>{meeting.title}</h3>
          <p className="text-sm text-ink-soft">{formatDateTime(meeting.starts_at)}</p>
        </div>
        {cancelled && <Badge tone="danger">Cancelada</Badge>}
        {canManage && (
          <div className="flex">
            <button type="button" aria-label="Editar reunión" onClick={() => setEditing(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken">
              <Pencil className="size-4" aria-hidden />
            </button>
            {!past && (
              <button
                type="button"
                aria-label={cancelled ? 'Reactivar reunión' : 'Cancelar reunión'}
                onClick={() => cancel.mutate({ id: meeting.id, cancelled: !cancelled })}
                className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken"
              >
                <Ban className="size-4" aria-hidden />
              </button>
            )}
            <button type="button" aria-label="Eliminar reunión" onClick={() => setConfirm(true)} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-danger-soft hover:text-danger">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </header>

      <div className="space-y-1.5 text-sm">
        {meeting.location && (
          <p className="flex items-center gap-2"><MapPin className="size-4 text-bronze" aria-hidden /> {meeting.location}</p>
        )}
        {meeting.book && (
          <p className="flex items-center gap-2">
            <BookOpen className="size-4 text-bronze" aria-hidden />
            <Link to={`/libros/${meeting.book.id}`} className="underline-offset-4 hover:underline">{meeting.book.title}</Link>
          </p>
        )}
      </div>
      {meeting.description && <p className="whitespace-pre-line text-[0.95rem]">{meeting.description}</p>}

      {!past && !cancelled && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Confirmar asistencia">
          <Button size="sm" variant={mine === 'going' ? 'primary' : 'secondary'} aria-pressed={mine === 'going'} disabled={attend.isPending} onClick={() => attend.mutate(mine === 'going' ? null : 'going')}>
            Asistiré
          </Button>
          <Button size="sm" variant={mine === 'not_going' ? 'primary' : 'secondary'} aria-pressed={mine === 'not_going'} disabled={attend.isPending} onClick={() => attend.mutate(mine === 'not_going' ? null : 'not_going')}>
            No podré
          </Button>
        </div>
      )}
      {attend.isError && <Alert tone="error">No se pudo guardar tu respuesta.</Alert>}

      {!past && !cancelled && <ShareButton text={meetingMessage(meeting)} />}

      <p className="text-sm text-ink-soft">
        {going.length === 0 ? 'Nadie ha confirmado todavía.' : `${past ? "Asistieron" : "Asistirán"} (${going.length}): ${going.map((a) => a.profile?.full_name ?? 'Integrante').join(', ')}`}
      </p>

      {(past || photos.length > 0 || new Date(meeting.starts_at).getTime() <= Date.now()) && !cancelled && <PhotoGallery meetingId={meeting.id} userId={userId} canManage={canManage} photos={photos} />}

      <ConfirmDialog
        open={confirm}
        title="¿Eliminar esta reunión?"
        description="Se borra para todo el club junto con las confirmaciones. Si solo cambió de plan, mejor cancélala."
        confirmLabel="Eliminar"
        tone="danger"
        loading={remove.isPending}
        onCancel={() => setConfirm(false)}
        onConfirm={() => remove.mutate(meeting.id, { onSettled: () => setConfirm(false) })}
      />
    </article>
  )
}
