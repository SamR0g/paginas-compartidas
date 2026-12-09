import { useState } from 'react'
import { CalendarDays, List } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ActivityTabs } from '@/features/club/components/ActivityTabs'
import { MeetingCard } from '@/features/club/components/MeetingCard'
import { NewMeetingForm } from '@/features/club/components/NewMeetingForm'
import { useAttendees, useMeetingPhotos, useMeetings } from '@/features/club/hooks'
import { MeetingsCalendar } from '@/features/club/components/MeetingsCalendar'
import { clubDay, splitMeetings } from '@/features/club/logic'

export function MeetingsPage() {
  const { profile } = useAuth()
  const meetings = useMeetings()
  const ids = (meetings.data ?? []).map((m) => m.id)
  const attendees = useAttendees(ids)
  const photos = useMeetingPhotos(ids)
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [day, setDay] = useState<string | null>(null)
  if (!profile) return null
  const canManage = profile.role === 'admin' || profile.role === 'moderator'
  const { upcoming, past } = splitMeetings(meetings.data ?? [])
  const photosOf = (id: string) => (photos.data ?? []).filter((p) => p.meeting_id === id)
  const dayMeetings = day ? (meetings.data ?? []).filter((m) => clubDay(m.starts_at) === day) : []
  const of = (id: string) => (attendees.data ?? []).filter((a) => a.meeting_id === id)

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Reuniones</h1>
      </header>
      <ActivityTabs />
      <div className="flex gap-1 self-start rounded-full bg-sunken p-1 text-sm" role="group" aria-label="Vista">
        {([['list', 'Lista', List], ['calendar', 'Calendario', CalendarDays]] as const).map(([k, label, Icon]) => (
          <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={`inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-full px-4 font-medium ${view === k ? 'bg-surface shadow-soft' : 'text-ink-soft'}`}>
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
      {canManage && <NewMeetingForm userId={profile.id} />}

      {meetings.isLoading ? (
        <Spinner />
      ) : meetings.isError ? (
        <ErrorState onRetry={() => meetings.refetch()} />
      ) : (
        view === 'calendar' ? (
          <div className="space-y-4">
            <MeetingsCalendar meetings={meetings.data ?? []} selected={day} onSelect={setDay} />
            {day && dayMeetings.map((m) => <MeetingCard key={m.id} meeting={m} attendees={of(m.id)} photos={photosOf(m.id)} userId={profile.id} canManage={canManage} past={new Date(m.starts_at).getTime() < Date.now() - 3 * 3_600_000} />)}
          </div>
        ) : (
        <>
          <section aria-labelledby="proximas" className="space-y-4">
            <h2 id="proximas" className="text-2xl">Próximas</h2>
            {upcoming.length === 0 ? (
              <EmptyState title="No hay reuniones programadas" description={canManage ? 'Programa la primera arriba.' : 'Cuando haya una nueva te avisamos.'} />
            ) : (
              upcoming.map((m) => <MeetingCard key={m.id} meeting={m} attendees={of(m.id)} photos={photosOf(m.id)} userId={profile.id} canManage={canManage} past={false} />)
            )}
          </section>
          {past.length > 0 && (
            <section aria-labelledby="historial" className="space-y-4">
              <h2 id="historial" className="text-2xl">Historial</h2>
              {past.map((m) => <MeetingCard key={m.id} meeting={m} attendees={of(m.id)} photos={photosOf(m.id)} userId={profile.id} canManage={canManage} past />)}
            </section>
          )}
        </>
        )
      )}
    </div>
  )
}
