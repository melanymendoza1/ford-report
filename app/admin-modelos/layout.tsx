'use client'
import { useEffect, useState } from 'react'
import { descartar, fijarEnLinea, hayCambios, publicarBorrador } from './enlinea'

const caja = { fontFamily: 'Inter, system-ui, sans-serif', color: '#081534' }
const btn = (fondo: string) => ({ background: fondo, color: '#fff', border: 'none', borderRadius: 99, padding: '12px 22px', fontSize: 14, fontWeight: 800, cursor: 'pointer' })

export default function Puerta({ children }: { children: React.ReactNode }) {
  const [modo, setModo] = useState<any>(null)
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [pendiente, setPendiente] = useState(false)
  const [aviso, setAviso] = useState('')

  const revisar = () => fetch('/api/entrar', { cache: 'no-store' }).then(r => r.json()).then(m => { fijarEnLinea(m.enLinea); setModo(m) })
  useEffect(() => {
    revisar()
    const ver = () => { setPendiente(hayCambios()); if (hayCambios()) setAviso('') }
    ver()
    window.addEventListener('borrador', ver)
    return () => window.removeEventListener('borrador', ver)
  }, [])

  if (!modo) return <div style={{ ...caja, padding: 40 }}>Cargando…</div>
  if (!modo.lista) return <div style={{ ...caja, padding: 40 }}>Falta configurar ADMIN_CLAVE y GITHUB_TOKEN en Vercel.</div>
  if (!modo.dentro) return <form style={{ ...caja, maxWidth: 320, margin: '80px auto', display: 'flex', flexDirection: 'column', gap: 10 }}
    onSubmit={async e => {
      e.preventDefault(); setError('')
      const r = await fetch('/api/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clave }) })
      if (r.ok) revisar(); else setError('Clave incorrecta')
    }}>
    <b style={{ fontSize: 18 }}>Admin de modelos</b>
    <input type="password" value={clave} onChange={e => setClave(e.target.value)} placeholder="Clave" autoFocus style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14 }} />
    <button style={btn('#081534')}>Entrar</button>
    {error && <span style={{ color: '#B91C1C', fontSize: 13 }}>{error}</span>}
  </form>

  return <>
    {children}
    {modo.enLinea && <div style={{ ...caja, position: 'fixed', right: 24, bottom: 24, zIndex: 30, display: 'flex', gap: 10, alignItems: 'center', background: '#fff', border: '1px solid #CBD5E1', borderRadius: 99, padding: 8, boxShadow: '0 6px 20px rgba(8,21,52,.25)' }}>
      <span style={{ fontSize: 13, paddingLeft: 10 }}>{aviso || (pendiente ? 'Tienes cambios sin publicar' : 'Todo publicado')}</span>
      {pendiente && <button style={btn('#64748B')} onClick={() => { if (confirm('¿Descartar los cambios sin publicar?')) { descartar(); location.reload() } }}>Descartar</button>}
      {pendiente && <button style={btn('#081534')} onClick={async () => {
        if (!confirm('¿Publicar los cambios? Los verán todos.')) return
        setAviso('Publicando…')
        const r = await publicarBorrador().catch(() => ({ ok: false }))
        setAviso(r.ok ? 'Publicado. Se ve en 1 a 3 minutos.' : 'No se pudo publicar. Tus cambios siguen aquí.')
      }}>Publicar</button>}
    </div>}
  </>
}
