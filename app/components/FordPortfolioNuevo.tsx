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
const uns = (a, b) => `${a >= b ? '+' : '−'}${num(Math.abs(a - b))} un.`
const varTxt = (a, b) => (b >= 20 ? pct(a, b) : uns(a, b))
const pct = (a, b) => (b ? `${a >= b ? '↑ +' : '↓ '}${dec((a / b - 1) * 100)}%` : a ? 'NUEVO' : '—')
const color = (a, b) => (a > b ? C.up : a < b ? C.dn : C.mut)

// Cada tarjeta cuenta lo mismo que su pestaña: solo las versiones que Mel marcó "entra" en ese segmento
const SUVS = [
  ['New Territory', 'Híbrida, llegó en 2026', '/images/territory.png', v => v.startsWith('TERRITORY') && v.includes('HYBRID'), 'h25'],
  ['Escape gasolina', 'Titanium y demás', '/images/escape15.png', v => v.startsWith('ESCAPE') && !/HYBRID|HEV/.test(v), 'g25'],
  ['Escape híbrida', 'ST Line y demás', '/images/escapestline.png', v => v.startsWith('ESCAPE') && /HYBRID|HEV/.test(v), 'h40'],
  ['Everest', 'Active y Titanium', '/images/everest.png', v => v.startsWith('EVEREST'), 's5070'],
  ['Explorer Active', 'Active', '/images/exploreractive.png', v => v.startsWith('EXPLORER') && !v.includes('PLATINUM'), 's70100'],
  ['Explorer Platinum', 'Platinum', '/images/explorerplatinum.png', v => v.startsWith('EXPLORER') && v.includes('PLATINUM'), 's70100'],
  ['Bronco Badlands', 'Bronco', '/images/bronco.png', v => v.startsWith('BRONCO'), 's100br'],
  ['Expedition Platinum', 'Expedition', '/images/expeditionplatinum.png', v => v.includes('EXPEDITION'), 's100ex'],
]
const PUS = [
  ['Ranger XL', 'Diésel manual', '/images/rangerxl.png', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TM /.test(v + ' '), 'pdtm'],
  ['Ranger XLT', 'Diésel automática', '/images/rangerxlt.png', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TA /.test(v + ' ') && !v.includes('LIMITED'), 'pdta'],
  ['Ranger Limited', 'Diésel automática', '/images/rangerxlt.png', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TA /.test(v + ' ') && v.includes('LIMITED'), 'pdta'],
  ['Ranger Raptor', 'Gasolina', '/images/rangerraptor_verde.png', v => v.startsWith('RANGER RAPTOR'), null],
  ['F-150 XLT', 'Híbrida y gasolina', '/images/f150xlt.png', v => /^F-?150/.test(v) && v.includes('XLT'), 'pfull'],
  ['F-150 Lariat', 'Híbrida', '/images/f150lariat.png', v => /^F-?150/.test(v) && v.includes('LARIAT'), 'pfull'],
  ['F-150 Platinum', 'Híbrida', '/images/f150platinum.png', v => /^F-?150/.test(v) && v.includes('PLATINUM'), 'pfull'],
  ['F-150 Raptor', 'Raptor', '/images/f150raptor.png', v => /^F-?150/.test(v) && v.includes('RAPTOR'), null],
]

const caja = { background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14 }
const th = { textAlign: 'right', fontSize: 11, color: C.mut, padding: '10px 14px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '11px 14px', borderBottom: `1px solid ${C.bg}` }

export default function FordPortfolioNuevo({ respaldo }) {
  const [d, setD] = useState(undefined)
  useEffect(() => {
    const u = n => fetch(`/${n}?v=${Date.now()}`).then(r => { if (!r.ok) throw new Error(n); return r.json() })
    const decisiones = fetch(`/decisiones.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))
    Promise.all([...['industria_mensual.json', 'datos_suv.json', 'datos_pickups.json', 'precios_lista.json'].map(u), decisiones])
      .then(async ([ind, suv, pu, precios, decis]) => {
        // Ventas facturadas por Orgu (opcional): si no está el archivo, la pestaña sale como siempre
        const orgu = await fetch(`/orgu_ventas.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : null)).catch(() => null)
        setD({ ind, suv, pu, precios, decis, orgu })
      }).catch(() => setD(null))
  }, [])
  if (d === undefined) return <div style={{ color: C.mut, fontSize: 13 }}>Cargando…</div>
  return d ? <Hoja {...d} /> : respaldo
}

function Hoja({ ind, suv, pu, precios, decis, orgu }) {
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
    const lista = defs.map(([nombre, sub, img, es, pestana]) => {
      const l = filas.filter(f => es(f[3]) && (!pestana || !decis?.[pestana] || decis[pestana][`FORD|${f[3]}`] === 'entra') && !(pestana === 'pfull' && /F-?(350|450)/i.test(f[3])))
      const versiones = new Set(l.filter(f => f[6].slice(24, 24 + M).some(x => x)).map(f => f[3]))
      const ps = precios.filter(p => p.marca === 'FORD' && versiones.has(p.version) && p.precio).map(p => p.precio)
      const precio = !ps.length ? 'sin precio' : Math.min(...ps) === Math.max(...ps) ? `$${num(ps[0])}` : `$${num(Math.min(...ps))} – $${num(Math.max(...ps))}`
      // Orgu cuenta las mismas versiones de la tarjeta; solo se excluyen las marcadas "no" o "referencia"
      const o = orgu ? orgu.filas.filter(f => f[0] <= M && es(f[2]) && !['no', 'ref'].includes(decis?.[pestana]?.[`FORD|${f[2]}`]) && !(pestana === 'pfull' && /F-?(350|450)/i.test(f[2]))).reduce((t, f) => t + f[3], 0) : null
      return { nombre, sub, img, precio, o, orden: ps.length ? Math.min(...ps) : Infinity, ...medir(l, 6) }
    }).filter(x => x.a || x.b).sort((x, y) => x.orden - y.orden)
    return { lista, resto }
  }
  const S = tarjetas(suv, SUVS, 'SUV'), P = tarjetas(pu, PUS, 'pick ups')

  const modelos = [...S.lista, ...P.lista]
  const suben = [...modelos].sort((x, y) => (y.a - y.b) - (x.a - x.b)).filter(x => x.a > x.b).slice(0, 3)
  const bajan = [...modelos].sort((x, y) => (x.a - x.b) - (y.a - y.b)).filter(x => x.a < x.b).slice(0, 3)
  const vFord = T.b ? (T.a / T.b - 1) * 100 : 0
  const tope = suben[0]
  const depende = vFord > 0 && tope && tope.a > 0 && T.a - tope.a < T.b
  const titulo = `Ford ${vFord >= 0 ? 'crece' : 'cae'} ${dec(Math.abs(vFord))}%${depende ? `, pero sin ${tope.nombre} (${num(tope.a)}) caería ${dec(Math.abs((T.a - tope.a) / T.b - 1) * 100, 0)}%` : ''}`
  const oTotal = orgu ? orgu.filas.filter(f => f[0] <= M).reduce((t, f) => t + f[3], 0) : null
  const subtitulo = `Ford ${T.a >= T.b ? 'suma' : 'resta'} ${num(Math.abs(T.a - T.b))} unidades: de ${num(T.b)} a ${num(T.a)}. Su participación ${ms >= msAnt ? 'sube' : 'baja'} de ${dec(msAnt, 2)}% a ${dec(ms, 2)}%.`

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
            <span style={{ fontSize: 12, fontWeight: 700, color: color(m.a, m.b) }}>{m.b === 0 ? 'nueva' : varTxt(m.a, m.b)}</span>
          </div>
          {m.o !== null && <div style={{ fontSize: 13, fontWeight: 700, color: '#1D6FD6', marginTop: 4 }}>Orgu: {num(m.o)} de {num(m.a)}{m.a >= 20 ? ` (${num(m.o / m.a * 100)}%)` : ''}</div>}
        </div>
      </div>)}
    </div>
    <div style={{ marginBottom: 20 }} />
  </>

  return <div>
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '24px 30px', marginBottom: 20 }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: 700 }}>Ford Portfolio Ecuador · YTD {MES[M - 1]} 2026 vs 2025 · Nacional</div>
      <h1 style={{ fontSize: 26, color: C.w, margin: '6px 0 6px', lineHeight: 1.3 }}>{titulo}</h1>
      <p style={{ fontSize: 15, color: '#B8D4EE', margin: 0, lineHeight: 1.5 }}>{subtitulo}</p>
      {orgu && <p style={{ fontSize: 15, color: C.w, margin: '8px 0 0', fontWeight: 700 }}>De los {num(T.a)} Ford del país, Orgu facturó {num(oTotal)} ({num(oTotal / T.a * 100)}%).</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 14, marginTop: 18 }}>
        {[['Lo que más suma', 'Modelos que vendieron más unidades que el año pasado', suben, '#4ADE80'], ['Lo que más resta', 'Modelos que vendieron menos unidades que el año pasado', bajan, '#F87171']].filter(x => x[2].length).map(([t, sub, l, c]) => <div key={t} style={{ background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: '14px 18px', borderLeft: `4px solid ${c}` }}>
          <div style={{ fontSize: 13, color: C.w, fontWeight: 700 }}>{t}</div>
          <div style={{ fontSize: 12, color: '#B8D4EE', margin: '2px 0 10px' }}>{sub} (YTD 2026 vs 2025)</div>
          {l.map(x => <div key={x.nombre} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', alignItems: 'baseline', columnGap: 14, fontSize: 14, color: C.w, padding: '4px 0', borderTop: '1px solid rgba(255,255,255,.1)' }}>
            <span>{x.nombre}</span>
            <span style={{ fontSize: 12, color: '#B8D4EE' }}>{num(x.b)} → {num(x.a)}</span>
            <b style={{ color: c, minWidth: 72, textAlign: 'right' }}>{uns(x.a, x.b)}</b>
          </div>)}
        </div>)}
      </div>
    </div>

    {bloque('SUV · ordenado por precio', S)}
    {bloque('Pick ups · ordenado por precio', P)}

    <div style={{ ...caja, padding: 20, overflowX: 'auto' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>Ford por categoría</div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Categoría', `Ene–${MES[M - 1].slice(0, 3)} 2025`, `Ene–${MES[M - 1].slice(0, 3)} 2026`, 'Variación', 'Cierre estimado'].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{categorias.map(x => <tr key={x.c}>
          <td style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{CAT[x.c] || x.c}</td>
          <td style={td}>{num(x.b)}</td><td style={{ ...td, fontWeight: 700, color: C.navy }}>{num(x.a)}</td>
          <td style={{ ...td, color: color(x.a, x.b), fontWeight: 700 }}>{varTxt(x.a, x.b)}</td>
          <td style={td}>{num(x.cierre)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>
}
