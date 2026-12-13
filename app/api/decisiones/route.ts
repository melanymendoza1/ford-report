import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import { dentro, enLinea } from '../entrar/sesion'
import { cabeza, leerGithub, publicar } from './github'

// Lo que Mel marca en /admin-modelos.
// En su computador: escribe public/*.json y copia a la carpeta de herramientas.
// En línea (con clave): al dar Publicar hace un commit en GitHub.
const PUBLIC = path.join(process.cwd(), 'public')
const HERRAMIENTAS = '/Users/melanymendoza/Downloads/ford-report-herramientas'

export const dynamic = 'force-dynamic'

async function guardar(nombre: string, datos: unknown) {
  const texto = JSON.stringify(datos, null, 1)
  await fs.writeFile(path.join(PUBLIC, nombre), texto)
  try { await fs.writeFile(path.join(HERRAMIENTAS, nombre), texto) } catch {}
}

async function leer(nombre: string, vacio: any) {
  try { return JSON.parse(await fs.readFile(path.join(PUBLIC, nombre), 'utf8')) } catch { return vacio }
}

// Copia con fecha antes de escribir, para poder volver atrás si algo sale mal
async function respaldar(nombre: string) {
  try {
    const dir = path.join(HERRAMIENTAS, 'respaldos')
    await fs.mkdir(dir, { recursive: true })
    const sello = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
    await fs.copyFile(path.join(PUBLIC, nombre), path.join(dir, `${sello}_${nombre}`))
  } catch {}
}

const clave = (x: any) => `${x.marca}|${x.version}`
// Los precios nunca se pierden: se unen con los que ya están guardados; lo que llega gana
function unirPrecios(previos: any[], nuevos: any[]) {
  const mapa = new Map<string, any>(previos.map(x => [clave(x), x]))
  nuevos.forEach(x => mapa.set(clave(x), x))
  return [...mapa.values()].filter(x => x.precio)
}

// En línea: lo último guardado en GitHub (aunque Vercel todavía esté publicando)
export async function GET(req: Request) {
  if (!enLinea() || !dentro(req)) return NextResponse.json({ ok: false }, { status: 401 })
  try {
    const sha = await cabeza()
    const [decisiones, precios, industria] = await Promise.all(['decisiones.json', 'precios_lista.json', 'industria.json'].map(n => leerGithub(n, sha)))
    return NextResponse.json({ ok: true, decisiones, precios, industria })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 502 })
  }
}

export async function POST(req: Request) {
  if (enLinea()) {
    if (!dentro(req)) return NextResponse.json({ ok: false, error: 'sin permiso' }, { status: 401 })
    const { decisiones, precios, industria } = await req.json()
    try {
      const sha = await cabeza()
      const archivos: Record<string, unknown> = {}
      if (decisiones) archivos['decisiones.json'] = { ...(await leerGithub('decisiones.json', sha)), ...decisiones }
      if (industria) archivos['industria.json'] = { ...(await leerGithub('industria.json', sha)), ...industria }
      if (precios) archivos['precios_lista.json'] = unirPrecios(await leerGithub('precios_lista.json', sha), precios)
      if (Object.keys(archivos).length) await publicar(sha, archivos)
      return NextResponse.json({ ok: true })
    } catch (e: any) {
      return NextResponse.json({ ok: false, error: e.message }, { status: 502 })
    }
  }
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ ok: false, error: 'solo local' }, { status: 403 })
  const { decisiones, precios, industria } = await req.json()
  if (industria) {
    const previa = await leer('industria.json', {})
    await respaldar('industria.json')
    await guardar('industria.json', { ...previa, ...industria })
  }
  if (decisiones) {
    // Una pestaña abierta con datos viejos nunca borra pestañas que no mandó
    const previas = await leer('decisiones.json', {})
    await respaldar('decisiones.json')
    await guardar('decisiones.json', { ...previas, ...decisiones })
  }
  if (precios) {
    const previos = await leer('precios_lista.json', [])
    await respaldar('precios_lista.json')
    await guardar('precios_lista.json', unirPrecios(previos, precios))
  }
  return NextResponse.json({ ok: true })
}
