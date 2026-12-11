// @ts-nocheck
'use client'
import { useEffect, useState } from 'react'
import { Paso } from './analisis'

/* Pestaña Ford Portfolio. Todo sale de los datos del mes:
   industria_mensual.json  [provincia, categoría, combustible, marca, meses]  → totales y categorías (igual que Industria)
   datos_suv / datos_pickups [provincia, marca, modelo, versión, segmento, franja, meses] → tarjetas por modelo
   precios_lista.json → precios que Mel carga en el admin */

const C = { navy: '#133A7C', night: '#081534', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', bg: '#F0F4F8' }
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const CAT = { SUV: 'SUV', 'PICK UPS': 'Pick Ups', 'AUTOMOV. DE PASAJEROS': 'Automóviles', CAMION: 'Camión', VAN: 'Van', BUS: 'Bus' }
const num = v => (v === null ? '—' : Math.round(v).toLocaleString('de-DE'))
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const pct = (a, b) => (b ? `${a >= b ? '↑ +' : '↓ '}${dec((a / b - 1) * 100)}%` : a ? 'NUEVO' : '—')
const color = (a, b) => (a > b ? C.up : a < b ? C.dn : C.mut)

// Cada tarjeta junta las versiones de un modelo
const SUVS = [
  ['New Territory', 'Híbrida, llegó en 2026', '/images/territory.png', v => v.startsWith('TERRITORY') && v.includes('HYBRID')],
  ['Escape gasolina', 'Titanium y demás', '/images/escape15.png', v => v.startsWith('ESCAPE') && !/HYBRID|HEV/.test(v)],
  ['Escape híbrida', 'ST Line y demás', '/images/escapestline.png', v => v.startsWith('ESCAPE') && /HYBRID|HEV/.test(v)],
  ['Everest', 'Active y Titanium', '/images/everest.png', v => v.startsWith('EVEREST')],
  // Active = las versiones que Mel marcó "entra" en SUV 70-100K (mismo conteo que esa pestaña); sin esa lista, todas menos Platinum
  ['Explorer Active', 'Active', '/images/exploreractive.png', (v, decis) => v.startsWith('EXPLORER') && !v.includes('PLATINUM') && (!decis?.s70100 || decis.s70100[`FORD|${v}`] === 'entra')],
  ['Explorer Platinum', 'Platinum', '/images/explorerplatinum.png', v => v.startsWith('EXPLORER') && v.includes('PLATINUM')],
  ['Bronco', 'Incluye Bronco Sport', '/images/bronco.png', v => v.startsWith('BRONCO')],
  ['Expedition', 'Platinum y Limited', '/images/expeditionplatinum.png', v => v.includes('EXPEDITION')],
]
const PUS = [
  ['Ranger diésel manual', 'XL', '/images/rangerxl.png', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TM /.test(v + ' ')],
  ['Ranger diésel automática', 'XLT y Limited', '/images/rangerxlt.png', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TA /.test(v + ' ')],
  ['Ranger Raptor', 'Gasolina', '/images/rangerxlt.png', v => v.startsWith('RANGER RAPTOR')],
  ['F-150 XLT', 'XLT híbrida y gasolina', '/images/f150xlt.png', v => /^F-?150/.test(v) && v.includes('XLT')],
  ['F-150 Lariat y Platinum', 'Híbridas', '/images/f150lariat.png', v => /^F-?150/.test(v) && /LARIAT|PLATINUM/.test(v)],
  ['F-150 Raptor', 'Raptor', '/images/f150platinum.png', v => /^F-?150/.test(v) && v.includes('RAPTOR')],
]

const caja = { background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14 }
const th = { textAlign: 'right', fontSize: 11, color: C.mut, padding: '10px 14px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '11px 14px', borderBottom: `1px solid ${C.bg}` }

export default function FordPortfolio({ respaldo }) {
  const [d, setD] = useState(undefined)
  useEffect(() => {
    const u = n => fetch(`/${n}?v=${Date.now()}`).then(r => { if (!r.ok) throw new Error(n); return r.json() })
    const decisiones = fetch(`/decisiones.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))
    Promise.all([...['industria_mensual.json', 'datos_suv.json', 'datos_pickups.json', 'precios_lista.json'].map(u), decisiones])
      .then(([ind, suv, pu, precios, decis]) => setD({ ind, suv, pu, precios, decis })).catch(() => setD(null))
  }, [])
  if (d === undefined) return <div style={{ color: C.mut, fontSize: 13 }}>Cargando…</div>
  return d ? <Hoja {...d} /> : respaldo
}

function Hoja({ ind, suv, pu, precios, decis }) {
  const M = ind.mes
  // meses: 12 de 2024, 12 de 2025 y M de 2026
  const suma = (l, i, desde, hasta) => l.reduce((t, f) => t + f[i].slice(desde, hasta).reduce((a, b) => a + b, 0), 0)
  const medir = (l, i) => {
    const a = suma(l, i, 24, 24 + M), b = suma(l, i, 12, 12 + M), fy = suma(l, i, 12, 24)
    return { a, b, cierre: b ? a * (fy / b) : null }
  }
  const ford = ind.filas.filter(f => f[3] === 'FORD')
  const T = medir(ford, 4), mercado = medir(ind.filas, 4)
  const ms = mercado.a ? (T.a / mercado.a) * 100 : 0, msAnt = mercado.b ? (T.b / mercado.b) * 100 : 0
  const categorias = [...new Set(ford.map(f => f[1]))].map(c => ({ c, ...medir(ford.filter(f => f[1] === c), 4) })).filter(x => x.a || x.b).sort((x, y) => y.a - x.a)

  const tarjetas = (datos, defs, resto) => {
    const filas = datos.filas.filter(f => f[1] === 'FORD')
    const usadas = new Set()
    const lista = defs.map(([nombre, sub, img, es]) => {
      const l = filas.filter(f => es(f[3], decis))
      l.forEach(f => usadas.add(f))
      const versiones = new Set(l.filter(f => f[6].slice(24, 24 + M).some(x => x)).map(f => f[3]))
      const ps = precios.filter(p => p.marca === 'FORD' && versiones.has(p.version) && p.precio).map(p => p.precio)
      const precio = !ps.length ? 'sin precio' : Math.min(...ps) === Math.max(...ps) ? `$${num(ps[0])}` : `$${num(Math.min(...ps))} – $${num(Math.max(...ps))}`
      return { nombre, sub, img, precio, orden: ps.length ? Math.min(...ps) : Infinity, ...medir(l, 6) }
    }).filter(x => x.a || x.b).sort((x, y) => x.orden - y.orden)
    const otros = medir(filas.filter(f => !usadas.has(f)), 6)
    return { lista, otros, resto }
  }
  const S = tarjetas(suv, SUVS, 'SUV'), P = tarjetas(pu, PUS, 'pick ups')

  const modelos = [...S.lista, ...P.lista]
  const suben = [...modelos].sort((x, y) => (y.a - y.b) - (x.a - x.b)).filter(x => x.a > x.b).slice(0, 3)
  const bajan = [...modelos].sort((x, y) => (x.a - x.b) - (y.a - y.b)).filter(x => x.a < x.b).slice(0, 3)
  const grupos = [{ items: [
    ['mercado', `Ford vende ${num(T.a)} unidades, ${num(Math.abs(T.a - T.b))} ${T.a >= T.b ? 'más' : 'menos'} que en 2025, y pesa ${dec(ms, 2)}% del mercado (antes ${dec(msAnt, 2)}%).`],
    suben.length && ['bien', `Lo que más suma: ${suben.map(x => `${x.nombre} (+${num(x.a - x.b)})`).join(', ')}.`],
    bajan.length && ['ojo', `Lo que más resta: ${bajan.map(x => `${x.nombre} (${num(x.a - x.b)})`).join(', ')}.`],
  ].filter(Boolean) }]
  const titulo = suben.length ? `${suben[0].nombre} es lo que más empuja a Ford` : 'Ford por modelo'

  const bloque = (rotulo, G) => <>
    <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700, margin: '4px 0 10px' }}>{rotulo}</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(360px,1fr))', gap: 16, marginBottom: 8 }}>
      {G.lista.map(m => <div key={m.nombre} style={{ ...caja, display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src={m.img} alt={m.nombre} style={{ height: 65, width: 100, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.navy }}>{m.nombre}</div>
          <div style={{ fontSize: 11, color: C.sub }}>{m.sub}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.sky }}>{m.precio}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: C.txt }}>{num(m.a)}</span>
            <span style={{ fontSize: 11, color: C.sub }}>un. vs {num(m.b)}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: color(m.a, m.b) }}>{pct(m.a, m.b)}</span>
          </div>
        </div>
      </div>)}
    </div>
    <div style={{ fontSize: 12, color: C.mut, marginBottom: 20 }}>{G.otros.a || G.otros.b ? `Otros ${G.resto} Ford fuera de estas tarjetas: ${num(G.otros.a)} unidades (2025: ${num(G.otros.b)}).` : ''}</div>
  </>

  return <div>
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '28px 32px', marginBottom: 20 }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>Ford Portfolio Ecuador · enero–{MES[M - 1]} 2026 vs 2025 · Nacional</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 24, textAlign: 'center', marginTop: 14 }}>
        {[[num(T.a), 'Unidades en el año', C.w], [pct(T.a, T.b), `vs ${num(T.b)} en 2025`, T.a >= T.b ? '#4ADE80' : '#F87171'], [`${dec(ms, 2)}%`, 'Participación', C.sky], [num(T.cierre), 'Cierre 2026 estimado', '#FBBF24']].map(([v, l, col]) => <div key={l}>
          <div style={{ fontSize: 34, fontWeight: 700, color: col, lineHeight: 1 }}>{v}</div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 6 }}>{l}</div>
        </div>)}
      </div>
    </div>

    <Paso n="1" pregunta="Modelo por modelo" titulo={titulo} grupos={grupos} />
    {bloque('SUV · ordenado por precio', S)}
    {bloque('Pick ups · ordenado por precio', P)}

    <div style={{ ...caja, padding: 20, overflowX: 'auto' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>Ford por categoría</div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Categoría', `Ene–${MES[M - 1].slice(0, 3)} 2025`, `Ene–${MES[M - 1].slice(0, 3)} 2026`, 'Variación', 'Cierre estimado'].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{categorias.map(x => <tr key={x.c}>
          <td style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{CAT[x.c] || x.c}</td>
          <td style={td}>{num(x.b)}</td><td style={{ ...td, fontWeight: 700, color: C.navy }}>{num(x.a)}</td>
          <td style={{ ...td, color: color(x.a, x.b), fontWeight: 700 }}>{pct(x.a, x.b)}</td>
          <td style={td}>{num(x.cierre)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>
}
