import { createHmac, timingSafeEqual } from 'crypto'

// La clave vive solo en la variable ADMIN_CLAVE de Vercel: nunca en el código ni en el navegador.
export const COOKIE = 'ford_admin'
export const enLinea = () => !!process.env.VERCEL
export const firma = () => createHmac('sha256', process.env.ADMIN_CLAVE || '').update('ford-admin').digest('hex')

export function igual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function dentro(req: Request) {
  if (!enLinea()) return true
  if (!process.env.ADMIN_CLAVE) return false
  const valor = (req.headers.get('cookie') || '').split('; ').find(c => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)
  return !!valor && igual(valor, firma())
}
