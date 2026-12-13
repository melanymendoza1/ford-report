import { NextResponse } from 'next/server'
import { COOKIE, dentro, enLinea, firma, igual } from './sesion'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  return NextResponse.json({ enLinea: enLinea(), dentro: dentro(req), lista: !enLinea() || !!(process.env.ADMIN_CLAVE && process.env.GITHUB_TOKEN) })
}

export async function POST(req: Request) {
  const { clave } = await req.json().catch(() => ({ clave: '' }))
  const buena = process.env.ADMIN_CLAVE
  if (!buena || !igual(String(clave || ''), buena)) {
    await new Promise(r => setTimeout(r, 1500)) // frena los intentos al azar
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE, firma(), { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 60 * 60 * 12 })
  return res
}
