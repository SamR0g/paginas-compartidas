import { useAuth } from '@/app/providers/AuthProvider'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ActivityTabs } from '@/features/club/components/ActivityTabs'
import { MeetingCard } from '@/features/club/components/MeetingCard'
import { NewMeetingForm } from '@/features/club/components/NewMeetingForm'
import { useAttendees, useMeetings } from '@/features/club/hooks'
import { splitMeetings } from '@/features/club/logic'

export function MeetingsPage() {
  const { profile } = useAuth()
  const meetings = useMeetings()
  const ids = (meetings.data ?? []).map((m) => m.id)
  const attendees = useAttendees(ids)
  if (!profile) return null
  const canManage = profile.role === 'admin' || profile.role === 'moderator'
  const { upcoming, past } = splitMeetings(meetings.data ?? [])
  const of = (id: string) => (attendees.data ?? []).filter((a) => a.meeting_id === id)

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Reuniones</h1>
      </header>
      <ActivityTabs />
      {canManage && <NewMeetingForm userId={profile.id} />}

      {meetings.isLoading ? (
        <Spinner />
      ) : meetings.isError ? (
        <ErrorState onRetry={() => meetings.refetch()} />
      ) : (
        <>
          <section aria-labelledby="proximas" className="space-y-4">
            <h2 id="proximas" className="text-2xl">Próximas</h2>
            {upcoming.length === 0 ? (
              <EmptyState title="No hay reuniones programadas" description={canManage ? 'Programa la primera arriba.' : 'Cuando haya una nueva te avisamos.'} />
            ) : (
              upcoming.map((m) => <MeetingCard key={m.id} meeting={m} attendees={of(m.id)} userId={profile.id} canManage={canManage} past={false} />)
            )}
          </section>
          {past.length > 0 && (
            <section aria-labelledby="historial" className="space-y-4">
              <h2 id="historial" className="text-2xl">Historial</h2>
              {past.map((m) => <MeetingCard key={m.id} meeting={m} attendees={of(m.id)} userId={profile.id} canManage={canManage} past />)}
            </section>
          )}
        </>
      )}
    </div>
  )
}
