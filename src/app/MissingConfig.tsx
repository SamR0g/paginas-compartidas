/** Se muestra si faltan las variables de entorno, en lugar de una pantalla en blanco. */
export function MissingConfig() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6">
      <div className="max-w-lg">
        <p className="eyebrow">Configuración pendiente</p>
        <h1 className="mt-2 text-4xl">Falta conectar Supabase</h1>
        <p className="mt-3 text-ink-soft">
          La aplicación necesita estas variables de entorno (en local, en un archivo <code>.env</code>; en Vercel, en Settings →
          Environment Variables):
        </p>
        <pre className="mt-5 overflow-x-auto rounded-xl border border-line bg-sunken p-4 text-sm">
{`VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=`}
        </pre>
        <p className="mt-4 text-sm text-ink-soft">Los pasos completos están en el README del proyecto.</p>
      </div>
    </div>
  )
}
