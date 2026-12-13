// Local: cada cambio se guarda solo. En línea: queda como borrador en el navegador hasta dar Publicar.
const LLAVE = 'ford_borrador'
let enLinea = false
export const esEnLinea = () => enLinea
export const fijarEnLinea = (v: boolean) => { enLinea = v }

export const borrador = (): any => { try { return JSON.parse(localStorage.getItem(LLAVE) || '{}') } catch { return {} } }
export const hayCambios = () => Object.keys(borrador()).length > 0

function unir(base: any, cambios: any) {
  const r: any = { ...base }
  if (cambios.decisiones) r.decisiones = { ...(base.decisiones || {}), ...cambios.decisiones }
  if (cambios.industria) r.industria = { ...(base.industria || {}), ...cambios.industria }
  if (cambios.precios) {
    const m = new Map<string, any>((base.precios || []).map((x: any) => [`${x.marca}|${x.version}`, x]))
    cambios.precios.forEach((x: any) => m.set(`${x.marca}|${x.version}`, x))
    r.precios = [...m.values()]
  }
  return r
}

export function descartar() { localStorage.removeItem(LLAVE); window.dispatchEvent(new Event('borrador')) }

export async function enviar(cambios: any): Promise<{ ok: boolean }> {
  if (!enLinea) {
    const r = await fetch('/api/decisiones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cambios) })
    return r.json()
  }
  const limpio: any = Object.fromEntries(Object.entries(cambios).filter(([, v]) => v))
  localStorage.setItem(LLAVE, JSON.stringify(unir(borrador(), limpio)))
  window.dispatchEvent(new Event('borrador'))
  return { ok: true }
}

export async function publicarBorrador(): Promise<{ ok: boolean; error?: string }> {
  const r = await fetch('/api/decisiones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(borrador()) })
  const j = await r.json()
  if (j.ok) descartar()
  return j
}

// decisiones | precios | industria, con el borrador encima cuando se está en línea
export async function leerDatos(nombre: 'decisiones' | 'precios' | 'industria') {
  if (!enLinea) {
    const archivo = nombre === 'precios' ? 'precios_lista' : nombre
    return fetch(`/${archivo}.json?v=${Date.now()}`).then(r => r.json())
  }
  const guardado = await fetch('/api/decisiones', { cache: 'no-store' }).then(r => r.json())
  if (!guardado.ok) { alert('No pude leer los datos guardados. Revisa el acceso a GitHub en Vercel.'); throw new Error('sin datos') }
  return unir(guardado, borrador())[nombre]
}
