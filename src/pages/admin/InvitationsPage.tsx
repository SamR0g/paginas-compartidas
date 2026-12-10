import { useMemo, useState } from 'react'
import { Link2, Ban } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { TextField } from '@/components/ui/Field'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ShareLinkDialog } from '@/features/admin/components/ShareLinkDialog'
import { useMembers } from '@/features/admin/hooks'
import { useCreateInvitation, useInvitations, useRevokeInvitation } from '@/features/invitations/hooks'
import {
  EXPIRATION_OPTIONS,
  USES_OPTIONS,
  STATUS_LABELS,
  buildInvitationUrl,
  invitationStatus,
  type InvitationStatus,
} from '@/features/invitations/status'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { ROLE_LABELS, type InvitationRow, type UserRole } from '@/types'
import { formatDateTime } from '@/utils/format'

const STATUS_TONE: Record<InvitationStatus, 'forest' | 'ok' | 'danger' | 'neutral'> = {
  pending: 'forest',
  accepted: 'ok',
  revoked: 'danger',
  expired: 'neutral',
}

const selectClass = 'min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-ink focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30'

export function InvitationsPage() {
  const online = useOnlineStatus()
  const invitations = useInvitations()
  const members = useMembers()
  const create = useCreateInvitation()
  const revoke = useRevokeInvitation()

  const [role, setRole] = useState<UserRole>('member')
  const [days, setDays] = useState(7)
  const [maxUses, setMaxUses] = useState(1)
  const [note, setNote] = useState('')
  const [created, setCreated] = useState<string | null>(null)
  const [toRevoke, setToRevoke] = useState<InvitationRow | null>(null)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const memberName = useMemo(() => new Map((members.data ?? []).map((m) => [m.id, m.full_name])), [members.data])

  async function onCreate(e: React.FormEvent) {
    e.preventDefault()
    setMessage(null)
    try {
      const result = await create.mutateAsync({ role, expires_in_days: days, max_uses: maxUses, note: note.trim() || undefined })
      setCreated(buildInvitationUrl(window.location.origin, result.token))
      setNote('')
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'No se pudo crear la invitación.' })
    }
  }

  async function onRevoke() {
    if (!toRevoke) return
    setMessage(null)
    try {
      await revoke.mutateAsync(toRevoke.id)
      setMessage({ tone: 'success', text: 'Invitación revocada. El enlace ya no funciona.' })
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'No se pudo revocar.' })
    } finally {
      setToRevoke(null)
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl">Invitaciones</h2>
        <p className="mt-1 text-ink-soft">
          Cada invitación es un enlace que puede usar una persona o todo un grupo (tú eliges cuántas). Compártelo por WhatsApp o como prefieras: no se envía ningún correo.
        </p>
      </header>

      <Card>
        <h3 className="text-xl">Nueva invitación</h3>
        <form onSubmit={onCreate} className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="inv-role" className="block text-sm font-medium">Rol</label>
            <select id="inv-role" value={role} onChange={(e) => setRole(e.target.value as UserRole)} className={selectClass}>
              <option value="member">{ROLE_LABELS.member}</option>
              <option value="moderator">{ROLE_LABELS.moderator}</option>
              <option value="admin">{ROLE_LABELS.admin}</option>
            </select>
            {role === 'admin' && (
              <p className="text-sm text-danger">Quien use este enlace tendrá control total del club. Usa «Una sola persona» y compártelo solo con quien confíes.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="inv-days" className="block text-sm font-medium">Caduca en</label>
            <select id="inv-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className={selectClass}>
              {EXPIRATION_OPTIONS.map((o) => (
                <option key={o.days} value={o.days}>{o.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="inv-uses" className="block text-sm font-medium">¿Quién puede usarlo?</label>
            <select id="inv-uses" value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className={selectClass}>
              {USES_OPTIONS.map((o) => (
                <option key={o.uses} value={o.uses}>{o.label}</option>
              ))}
            </select>
            <p className="text-sm text-ink-soft">Para el grupo de lectura elige «Hasta 25 personas» o más: el mismo enlace sirve para todos hasta agotarse o caducar.</p>
          </div>
          <div className="sm:col-span-2">
            <TextField label="Nota (opcional)" hint="Para recordar a quién se la diste. Solo la ve la administración." maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" loading={create.isPending} disabled={!online}>
              <Link2 className="size-4" aria-hidden />
              Generar enlace
            </Button>
          </div>
        </form>
      </Card>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      <section className="space-y-4">
        <h3 className="text-xl">Historial</h3>
        {invitations.isLoading && <div className="grid place-items-center py-12"><Spinner className="size-7" /></div>}
        {invitations.isError && <ErrorState onRetry={() => void invitations.refetch()} />}
        {invitations.data && invitations.data.length === 0 && (
          <EmptyState title="Todavía no hay invitaciones" description="Genera la primera arriba y compártela con alguien del club." />
        )}
        {invitations.data && invitations.data.length > 0 && (
          <Card className="p-2 sm:p-4">
            <ul className="divide-y divide-line px-3">
              {invitations.data.map((inv) => {
                const status = invitationStatus(inv)
                const usedBy = inv.accepted_by ? memberName.get(inv.accepted_by) : undefined
                return (
                  <li key={inv.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <Badge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Badge>
                        <span className="font-medium">{ROLE_LABELS[inv.role]}</span>
                        {inv.max_uses > 1 && <span className="text-ink-soft">· {inv.uses} de {inv.max_uses} usos</span>}
                        {inv.note && <span className="truncate text-ink-soft">· {inv.note}</span>}
                      </p>
                      <p className="mt-1 text-sm text-ink-soft">
                        Creada {formatDateTime(inv.created_at)}
                        {status === 'pending' && ` · caduca ${formatDateTime(inv.expires_at)}`}
                        {status === 'accepted' && inv.max_uses === 1 && usedBy && ` · usada por ${usedBy}`}
                      </p>
                    </div>
                    {status === 'pending' && (
                      <Button variant="danger" size="sm" onClick={() => setToRevoke(inv)} disabled={!online}>
                        <Ban className="size-4" aria-hidden />
                        Revocar
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>
        )}
      </section>

      <ShareLinkDialog
        open={created !== null}
        title="Invitación lista"
        description="Comparte este enlace con la persona que quieres invitar."
        link={created ?? ''}
        shareText="Te invito a Páginas Compartidas, nuestro club de lectura. Crea tu cuenta aquí:"
        warning="Este enlace solo se muestra ahora: por seguridad no lo guardamos. Si lo pierdes, revoca la invitación y genera otra."
        onClose={() => setCreated(null)}
      />

      <ConfirmDialog
        open={toRevoke !== null}
        title="Revocar invitación"
        description="El enlace dejará de funcionar de inmediato. Esta acción no se puede deshacer."
        confirmLabel="Revocar"
        tone="danger"
        loading={revoke.isPending}
        onConfirm={() => void onRevoke()}
        onCancel={() => setToRevoke(null)}
      />
    </div>
  )
}
