import { useCatalog } from '@/features/library/hooks'

export function BookSelect({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const catalog = useCatalog('')
  return (
    <label className="block space-y-1.5 text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-normal focus:border-bronze focus:outline-none focus:ring-2 focus:ring-bronze/30"
      >
        <option value="">Ninguno</option>
        {catalog.data?.map((b) => (
          <option key={b.id} value={b.id}>{b.title}</option>
        ))}
      </select>
    </label>
  )
}
