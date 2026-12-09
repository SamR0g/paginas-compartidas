import { useState } from 'react'
import { KeyRound, Trash2, UserCheck, UserX } from 'lucide-react'
import { useAuth } from '@/app/providers/AuthProvider'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { Spinner } from '@/components/ui/Spinner'
import { ShareLinkDialog } from '@/features/admin/components/ShareLinkDialog'
import { useDeleteMember, useMembers, useRecoveryToken, useSetMemberRole, useSetMemberStatus } from '@/features/admin/hooks'
import { buildRecoveryUrl } from '@/features/invitations/status'
import { useAvatarUrl } from '@/features/profile/hooks'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { ROLE_LABELS, type Profile, type UserRole } from '@/types'
import { formatLongDate } from '@/utils/format'

type Pending =
  | { kind: 'role'; member: Profile; role: UserRole }
  | { kind: 'disable'; member: Profile }
  | { kind: 'delete'; member: Profile }

function MemberRow({
  member,
  isSelf,
  busy,
  onRole,
  onToggleStatus,
  onRecovery,
  onDelete,
}: {
  member: Profile
  isSelf: boolean
  busy: boolean
  onRole: (role: UserRole) => void
  onToggleStatus: () => void
  onRecovery: () => void
  onDelete: () => void
}) {
  const online = useOnlineStatus()
  const avatarUrl = useAvatarUrl(member.avatar_path)
  const disabled = member.status === 'disabled'

  return (
    <li className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <Avatar name={member.full_name} url={avatarUrl} size="md" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            <span className="truncate">{member.full_name}</span>
            {isSelf && <Badge tone="forest">Tú</Badge>}
            {disabled && <Badge tone="danger">Desactivada</Badge>}
            {!member.onboarded_at && !disabled && <Badge>Perfil sin completar</Badge>}
          </p>
          <p className="truncate text-sm text-ink-soft">
            {member.username ? `@${member.username} · ` : ''}desde el {formatLongDate(member.joined_at)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`role-${member.id}`}>
          Rol de {member.full_name}
        </label>
        <select
          id={`role-${member.id}`}
          value={member.role}
          disabled={isSelf || busy || !online}
          onChange={(e) => onRole(e.target.value as UserRole)}
          className="min-h-11 rounded-xl border border-line bg-surface px-3 text-sm disabled:opacity-60"
        >
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>

        {!isSelf && (
          <>
            <Button variant="secondary" size="sm" onClick={onRecovery} disabled={disabled || busy || !online} aria-label={`Enlace de recuperación para ${member.full_name}`}>
              <KeyRound className="size-4" aria-hidden />
              Recuperación
            </Button>
            <Button variant={disabled ? 'secondary' : 'danger'} size="sm" onClick={onToggleStatus} disabled={busy || !online}>
              {disabled ? <UserCheck className="size-4" aria-hidden /> : <UserX className="size-4" aria-hidden />}
              {disabled ? 'Activar' : 'Desactivar'}
            </Button>
            <Button variant="danger" size="sm" onClick={onDelete} disabled={busy || !online} aria-label={`Eliminar a ${member.full_name}`}>
              <Trash2 className="size-4" aria-hidden />
              Eliminar
            </Button>
          </>
        )}
      </div>
    </li>
  )
}

export function MembersPage() {
  const { profile: me } = useAuth()
  const members = useMembers()
  const setRole = useSetMemberRole()
  const setStatus = useSetMemberStatus()
  const del = useDeleteMember()
  const recovery = useRecoveryToken()

  const [pending, setPending] = useState<Pending | null>(null)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [recoveryFor, setRecoveryFor] = useState<{ name: string; link: string } | null>(null)

  const fail = (err: unknown) => setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'No se pudo completar la acción.' })

  async function confirmPending() {
    if (!pending) return
    setMessage(null)
    try {
      if (pending.kind === 'role') {
        await setRole.mutateAsync({ id: pending.member.id, role: pending.role })
        setMessage({ tone: 'success', text: `Ahora ${pending.member.full_name} tiene el rol de ${ROLE_LABELS[pending.role].toLowerCase()}.` })
      } else if (pending.kind === 'delete') {
        await del.mutateAsync(pending.member.id)
        setMessage({ tone: 'success', text: `La cuenta de ${pending.member.full_name} fue eliminada.` })
      } else {
        await setStatus.mutateAsync({ id: pending.member.id, status: 'disabled' })
        setMessage({ tone: 'success', text: `La cuenta de ${pending.member.full_name} fue desactivada.` })
      }
    } catch (err) {
      fail(err)
    } finally {
      setPending(null)
    }
  }

  async function activate(member: Profile) {
    setMessage(null)
    try {
      await setStatus.mutateAsync({ id: member.id, status: 'active' })
      setMessage({ tone: 'success', text: `La cuenta de ${member.full_name} está activa de nuevo.` })
    } catch (err) {
      fail(err)
    }
  }

  async function createRecovery(member: Profile) {
    setMessage(null)
    try {
      const tokenHash = await recovery.mutateAsync(member.id)
      setRecoveryFor({ name: member.full_name, link: buildRecoveryUrl(window.location.origin, tokenHash) })
    } catch (err) {
      fail(err)
    }
  }

  const busy = setRole.isPending || setStatus.isPending || del.isPending || recovery.isPending

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-3xl">Integrantes</h2>
        <p className="mt-1 text-ink-soft">Gestiona roles y accesos. Para sumar a alguien nuevo, usa Invitaciones.</p>
      </header>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      {members.isLoading && <div className="grid place-items-center py-16"><Spinner className="size-7" /></div>}
      {members.isError && <ErrorState onRetry={() => void members.refetch()} />}
      {members.data && members.data.length === 0 && <EmptyState title="Aún no hay integrantes" />}
      {members.data && members.data.length > 0 && (
        <Card className="p-2 sm:p-4">
          <ul className="divide-y divide-line px-3">
            {members.data.map((member) => (
              <MemberRow
                key={member.id}
                member={member}
                isSelf={member.id === me?.id}
                busy={busy}
                onRole={(role) => role !== member.role && setPending({ kind: 'role', member, role })}
                onToggleStatus={() => (member.status === 'active' ? setPending({ kind: 'disable', member }) : void activate(member))}
                onRecovery={() => void createRecovery(member)}
                onDelete={() => setPending({ kind: 'delete', member })}
              />
            ))}
          </ul>
        </Card>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.kind === 'role' ? 'Cambiar rol' : pending?.kind === 'delete' ? 'Eliminar cuenta' : 'Desactivar cuenta'}
        description={
          pending?.kind === 'role'
            ? `${pending.member.full_name} pasará a ser ${ROLE_LABELS[pending.role].toLowerCase()}.${pending.role === 'admin' ? ' Tendrá control total de la plataforma.' : ''}`
            : pending?.kind === 'delete'
              ? `Se eliminará la cuenta de ${pending.member.full_name} junto con sus publicaciones, comentarios, estante y progreso. No se puede deshacer. Si solo quieres quitarle el acceso, usa Desactivar.`
              : pending
                ? `${pending.member.full_name} dejará de poder entrar y ver el contenido del club. Podrás reactivarla cuando quieras.`
              : ''
        }
        confirmLabel={pending?.kind === 'role' ? 'Cambiar rol' : pending?.kind === 'delete' ? 'Eliminar para siempre' : 'Desactivar'}
        tone={pending?.kind === 'disable' || pending?.kind === 'delete' || pending?.role === 'admin' ? 'danger' : 'primary'}
        loading={setRole.isPending || setStatus.isPending || del.isPending}
        onConfirm={() => void confirmPending()}
        onCancel={() => setPending(null)}
      />

      <ShareLinkDialog
        open={recoveryFor !== null}
        title="Enlace de recuperación"
        description={recoveryFor ? `Compártelo con ${recoveryFor.name} para que elija una contraseña nueva.` : ''}
        link={recoveryFor?.link ?? ''}
        shareText="Aquí está tu enlace para restablecer tu contraseña en Páginas Compartidas:"
        warning="El enlace funciona una sola vez y vence en 1 hora. Quien lo tenga puede cambiar la contraseña: envíalo solo a esa persona."
        onClose={() => setRecoveryFor(null)}
      />
    </div>
  )
}
