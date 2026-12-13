// Industria de cada pestaña ("De un vistazo"): filtros fijos que Mel elige en /admin-modelos (public/industria.json).
// No depende de lo que se marque. La categoría (SUV o PICK UPS) ya viene del archivo que lee cada pestaña.
'use client'
import { useEffect, useState } from 'react'

export const ARCHIVO: any = {
  g25: 'suv_gasolina.json', h25: 'suv_hibrido.json', h40: 'suv_hibrido.json',
  s5070: 'datos_suv.json', s70100: 'datos_suv.json', s100br: 'datos_suv.json', s100ex: 'datos_suv.json',
  pdtm: 'datos_pickups.json', pdta: 'datos_pickups.json', pfull: 'datos_pickups.json',
}

export function useCatalogo() {
  const [cat, setCat] = useState<any>({})
  useEffect(() => { fetch(`/catalogo_versiones.json?v=${Date.now()}`).then(r => r.json()).then(c => setCat(Object.fromEntries(c.filas.map((f: any) => [f.id, f])))).catch(() => {}) }, [])
  return cat
}

export function useIndustria(cargar?: () => Promise<any>) {
  const [cfgs, setCfgs] = useState<any>(null)
  useEffect(() => { (cargar ? cargar() : fetch(`/industria.json?v=${Date.now()}`).then(r => r.json())).then(setCfgs).catch(() => setCfgs({})) }, [])
  return [cfgs, setCfgs] as const
}

// fila = [provincia, marca, modelo, versión, segmento, franja (piso de factura en miles), meses]. Lista vacía = todos
export function enIndustria(fila: any, cfg: any, cat: any) {
  const v = cat[`${fila[1]}|${fila[3]}`]
  if (!cfg || !v) return false
  const pasa = (lista: any[], x: any) => !lista?.length || lista.includes(x)
  return pasa(cfg.comb, v.comb) && pasa(cfg.trans, v.trans) && pasa(cfg.trac, v.trac) && pasa(cfg.seg, fila[4]) && pasa(cfg.franjas, fila[5])
}

const NOMBRE: any = { GASOLINA: 'gasolina', HIBRIDO: 'híbridos', DIESEL: 'diésel', 'ELECTRICO BEV': 'eléctricos', TA: 'automático', TM: 'manual', 'FULL SIZE PICK UPS': 'Full Size', 'MID SIZE PICK UPS': 'Mid Size', 'COMPACT PICK UPS': 'Compact' }

export function textoIndustria(cfg: any, datos: any) {
  if (!cfg) return ''
  const base = datos?.filas?.[0]?.[4]?.includes('PICK') ? 'Pick ups' : 'SUV'
  const lista = (l: any[]) => l.map(x => NOMBRE[x] || x).join(' y ')
  // Rangos seguidos se juntan: 20-30 + 30-40 = $20K a $40K
  const tramos: number[][] = []
  ;[...(cfg.franjas || [])].sort((a, b) => a - b).forEach(k => {
    const u = tramos[tramos.length - 1]
    if (u && u[1] === k) u[1] = k + 10
    else tramos.push([k, k + 10])
  })
  return [base, cfg.comb?.length ? lista(cfg.comb) : 'todos los combustibles', cfg.trans?.length ? lista(cfg.trans) : '', cfg.trac?.length ? lista(cfg.trac) : '', cfg.seg?.length ? lista(cfg.seg) : '',
    tramos.length ? `factura ${tramos.map(([a, b]) => `de $${a}K a $${b}K`).join(' y ')}` : 'todos los precios'].filter(Boolean).join(' · ')
}
