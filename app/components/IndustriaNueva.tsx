// @ts-nocheck
'use client'
import { useEffect, useState } from 'react'
import { BarChart, ComposedChart, Bar, Line, LabelList, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

/* Propuesta de la pestaña Industria. La actual (Industria.tsx) sigue intacta hasta que Mel apruebe esta.
   industria_mensual.json [provincia, categoría, combustible, marca, meses desde ene-2024]
   datos_suv / datos_pickups [provincia, marca, modelo, versión, segmento, franja, meses] → New Territory y los modelos que bajan */

const C = { night: '#081534', navy: '#133A7C', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', amb: '#D97706', bg: '#F0F4F8' }
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const NOMBRE = { NAC: 'Nacional', ZONA: 'Zona Orgu', PICHINCHA: 'Pichincha', GUAYAS: 'Guayas', 'MANABÍ': 'Manabí', 'EL ORO': 'El Oro' }

const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const vari = (a, b) => (b ? (a / b - 1) * 100 : null)
const signo = v => (v > 0 ? '+' : v < 0 ? '−' : '')
const pct = (v, d = 1) => (v === null ? '—' : `${signo(v)}${dec(Math.abs(v), d)}%`)
const mas = v => `${signo(v)}${num(Math.abs(v))}`
const col = v => (v > 0 ? C.up : v < 0 ? C.dn : C.mut)
const crece = (v, d = 0) => (v >= 0 ? `crece ${dec(v, d)}%` : `cae ${dec(-v, d)}%`)
const part = (f, t) => (t ? (f / t) * 100 : 0)
const may = t => t.charAt(0).toUpperCase() + t.slice(1)
const juntar = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0] || '')
const enZona = (p, z) => (z === 'NAC' ? true : z === 'ZONA' ? PROVS.includes(p) : p === z)
// Cómo cambió la participación, en palabras
// Foto de cada modelo para las tarjetas de SUV y Pick Ups
const FOTOS = {
  SUV: [['New Territory', 'territory', v => v.startsWith('TERRITORY') && v.includes('HYBRID')], ['Escape', 'escapestline', v => v.startsWith('ESCAPE')], ['Everest', 'everest', v => v.startsWith('EVEREST')],
    ['Explorer', 'exploreractive', v => v.startsWith('EXPLORER')], ['Bronco', 'bronco', v => v.startsWith('BRONCO')], ['Expedition', 'expeditionplatinum', v => v.includes('EXPEDITION')]],
  'Pick Ups': [['Ranger XL', 'rangerxl', v => /^RANGER (CREW CAB )?XL /.test(v)], ['Ranger XLT', 'rangerxlt', v => v.startsWith('RANGER XLT ')],
    ['Ranger Raptor', 'rangerxlt', v => v.startsWith('RANGER RAPTOR')], ['Ranger Limited', 'rangerxlt', v => v.startsWith('RANGER LIMITED')],
    ['F-150 XLT', 'f150xlt', v => /^F-?150/.test(v) && !/RAPTOR|LARIAT|PLATINUM/.test(v)], ['F-150 Lariat y Platinum', 'f150lariat', v => /^F-?150/.test(v) && /LARIAT|PLATINUM/.test(v)], ['F-150 Raptor', 'f150platinum', v => /^F-?150/.test(v) && v.includes('RAPTOR')]],
}
const MODELOS = [['Escape', v => v.startsWith('ESCAPE')], ['Everest', v => v.startsWith('EVEREST')], ['Explorer', v => v.startsWith('EXPLORER')], ['Bronco', v => v.startsWith('BRONCO')],
  ['Expedition', v => v.includes('EXPEDITION')], ['Ranger', v => v.startsWith('RANGER')], ['F-150', v => /^F-?150/.test(v)]]
const CATS = [['SUV', 'SUV'], ['PICK UPS', 'Pick Ups'], ['AUTOMOV. DE PASAJEROS', 'Automóviles'], ['CAMION', 'Camiones'], ['VAN', 'Vans'], ['BUS', 'Buses']]
const share = d => (Math.abs(d) < 0.005 ? 'mantiene participación' : `${d > 0 ? 'gana' : 'pierde'}${Math.abs(d) < 0.05 ? ' ligeramente' : ''} participación`)

const caja = { background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 20 }
const rotulo = { fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }
const th = { textAlign: 'right', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '7px 10px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '7px 10px', borderBottom: `1px solid ${C.brd}`, whiteSpace: 'nowrap' }

const Titulo = ({ n, titulo, sub }) => <div style={{ margin: '28px 0 14px' }}>
  <div style={rotulo}>{n}</div>
  <h2 style={{ fontSize: 21, color: C.txt, margin: '4px 0 0', lineHeight: 1.35 }}>{titulo}</h2>
  {sub && <p style={{ fontSize: 14, color: C.sub, margin: '6px 0 0' }}>{sub}</p>}
</div>

const Tabla = ({ columnas, filas }) => <div style={{ overflowX: 'auto' }}>
  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
    <thead><tr>{columnas.map((c, i) => <th key={i} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
    <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={{ ...td, textAlign: j ? 'right' : 'left', fontWeight: j ? 400 : 600 }}>{c}</td>)}</tr>)}</tbody>
  </table>
</div>

const Comparativo = ({ filas, anios }) => <table style={{ width: '100%', borderCollapse: 'collapse' }}>
  <thead><tr>{['', anios[0], anios[1], 'Cambio'].map((h, i) => <th key={i} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
  <tbody>{filas.map(([l, antes, ahora, cambio, valor]) => <tr key={l}>
    <td style={{ ...td, textAlign: 'left', color: C.sub, whiteSpace: 'normal' }}>{l}</td>
    <td style={{ ...td, color: C.sub }}>{antes}</td>
    <td style={{ ...td, fontWeight: 800 }}>{ahora}</td>
    <td style={{ ...td, fontWeight: 700, color: col(valor) }}>{cambio}</td>
  </tr>)}</tbody>
</table>

const Plegable = ({ titulo, children }) => {
  const [abierto, setAbierto] = useState(false)
  return <div style={{ ...caja, padding: 0, marginBottom: 10 }}>
    <button aria-expanded={abierto} onClick={() => setAbierto(!abierto)} style={{ width: '100%', textAlign: 'left', border: 0, background: 'none', padding: '14px 20px', fontSize: 13, fontWeight: 700, color: C.navy, cursor: 'pointer' }}>{abierto ? '−' : '+'} {titulo}</button>
    {abierto && <div style={{ padding: '0 20px 16px' }}>{children}</div>}
  </div>
}

export default function IndustriaNueva() {
  const [d, setD] = useState(undefined)
  useEffect(() => {
    const u = n => fetch(`/${n}?v=${Date.now()}`).then(r => { if (!r.ok) throw new Error(n); return r.json() })
    Promise.all(['industria_mensual.json', 'datos_suv.json', 'datos_pickups.json'].map(u)).then(([ind, suv, pu]) => setD({ ind, suv, pu })).catch(() => setD(null))
  }, [])
  if (!d) return <div style={{ color: C.mut, fontSize: 13 }}>{d === null ? 'No se pudieron leer los datos.' : 'Cargando…'}</div>
  return <Hoja {...d} />
}

function Hoja({ ind, suv, pu }) {
  const [zona, setZona] = useState('NAC')
  const M = ind.mes
  const ULT = 24 + M - 1, ANT = 12 + M - 1
  const mes = MES[M - 1], mesPrev = MES[(M + 10) % 12]

  const suma = (l, a, b, i = 4) => l.reduce((t, f) => { for (let k = a; k < b; k++) t += f[i][k] || 0; return t }, 0)
  const anual = (l, i = 4) => [suma(l, 12, 12 + M, i), suma(l, 24, 24 + M, i)]
  const delMes = l => [suma(l, ANT, ANT + 1), suma(l, ULT, ULT + 1)]
  const filas = z => ind.filas.filter(f => enZona(f[0], z))
  const esFord = f => f[3] === 'FORD'

  // Ford contra el mercado, para un conjunto de filas
  const medir = l => {
    const fd = l.filter(esFord)
    const [b, a] = anual(fd), [mb, ma] = anual(l), [nb, na] = delMes(fd), [mnb, mna] = delMes(l)
    return { a, b, ma, mb, v: vari(a, b), mv: vari(ma, mb), ms: part(a, ma), msAnt: part(b, mb), na, nb, nv: vari(na, nb), mnv: vari(mna, mnb), nms: part(na, mna), nmsAnt: part(nb, mnb) }
  }
  const territory = z => anual(suv.filas.filter(f => enZona(f[0], z) && f[1] === 'FORD' && f[3].startsWith('TERRITORY') && f[3].includes('HYBRID')), 6)

  // SUV y Pick Ups de un ámbito
  const categorias = z => {
    const base = filas(z)
    const s = medir(base.filter(f => f[1] === 'SUV')), p = medir(base.filter(f => f[1] === 'PICK UPS'))
    const [tb, ta] = territory(z)
    const meta = (p.msAnt / 100) * p.ma // unidades si conservara la participación del año pasado
    return { s, p, sinB: s.b - tb, sinA: s.a - ta, vSin: vari(s.a - ta, s.b - tb), conserva: meta, brecha: meta - p.a }
  }

  const nac = medir(filas('NAC')), zon = medir(filas('ZONA'))
  const catNac = categorias('NAC'), sel = categorias(zona)
  const dms = nac.ms - nac.msAnt

  // ── Encabezado ──
  const titular = nac.v >= 0 && nac.v < nac.mv ? `Ford crece ${dec(nac.v)}%, pero el mercado avanza más rápido`
    : nac.v >= nac.mv ? `Ford ${crece(nac.v, 1)} y avanza más que el mercado` : `Ford cae ${dec(-nac.v)}% mientras el mercado ${crece(nac.mv, 1)}`
  const subtitulo = `Ford ${nac.a >= nac.b ? 'suma' : 'resta'} ${num(Math.abs(nac.a - nac.b))} unidades y llega a ${num(nac.a)}. La participación ${Math.abs(dms) < 0.005 ? 'se mantiene en' : `${dms > 0 ? 'sube' : 'baja'}${Math.abs(dms) < 0.05 ? ' ligeramente' : ''} de ${dec(nac.msAnt, 2)}% a`} ${dec(nac.ms, 2)}%.`
  const cambioNac = (antes, hoy) => `${hoy < antes ? 'bajó' : 'subió'} (de ${num(antes)} a ${num(hoy)})`
  const notaMes = `El mercado vendió ${dec(Math.abs(nac.mnv), 0)}% ${nac.mnv >= 0 ? 'más' : 'menos'} que en ${mes} de 2025. Ford en SUV ${cambioNac(catNac.s.nb, catNac.s.na)} y en Pick Ups ${cambioNac(catNac.p.nb, catNac.p.na)}.`
  const ytd = v => `YTD 2025: ${v}`
  const relativo = (antes, hoy) => (antes ? ` (${pct((hoy / antes - 1) * 100)})` : '')
  const tarjetas = [
    ['Ford · YTD 2026', num(nac.a), pct(nac.v), nac.v, ytd(num(nac.b)), C.sky],
    ['Mercado · YTD 2026', num(nac.ma), pct(nac.mv), nac.mv, ytd(num(nac.mb)), '#10B981'],
    ['Participación Ford', `${dec(nac.ms, 2)}%`, `${signo(dms)}${dec(Math.abs(dms), 2)} pts${relativo(nac.msAnt, nac.ms)}`, dms, ytd(`${dec(nac.msAnt, 2)}%`), '#F59E0B'],
    [`${may(mes)} Ford`, num(nac.na), `${pct(nac.nv, 0)} vs ${mes} 2025`, nac.nv, notaMes, '#94A3B8'],
  ]

  // ── 1. El último mes, del ámbito elegido, contra el año pasado ──
  const baseMes = filas(zona), ahora = medir(baseMes), fordMes = baseMes.filter(esFord)
  const serie = [...Array(12).keys()].map(m => {
    const fila = { mes: may(MES[m].slice(0, 3)) }
    const f25 = suma(fordMes, 12 + m, 13 + m), t25 = suma(baseMes, 12 + m, 13 + m)
    fila.u25 = f25; fila.p25 = +part(f25, t25).toFixed(2)
    if (m < M) { const f = suma(fordMes, 24 + m, 25 + m), t = suma(baseMes, 24 + m, 25 + m); fila.u26 = f; fila.p26 = +part(f, t).toFixed(2) }
    return fila
  }).slice(0, M)
  const enDonde = zona === 'NAC' ? '' : zona === 'ZONA' ? ' en la Zona Orgu' : ` en ${NOMBRE[zona]}`
  const pocas = ahora.na < 20 && ahora.nb < 20
  const tituloMes = pocas ? `${may(mes)}${enDonde}: ${num(ahora.na)} ${ahora.na === 1 ? 'unidad' : 'unidades'}, muy pocas para sacar conclusiones`
    : ahora.nv === null ? `En ${mes}${enDonde} Ford vendió ${num(ahora.na)} unidades`
    : `En ${mes}${enDonde} Ford vendió ${dec(Math.abs(ahora.nv), 0)}% ${ahora.nv < 0 ? 'menos' : 'más'} que hace un año, mientras el mercado vendió ${dec(Math.abs(ahora.mnv), 0)}% ${ahora.mnv >= 0 ? 'más' : 'menos'}`
  const subMes = `Ford: de ${num(ahora.nb)} a ${num(ahora.na)} unidades. De cada 100 vehículos vendidos en ${mes}, ${dec(ahora.nms, 2)} fueron Ford; un año antes eran ${dec(ahora.nmsAnt, 2)}.`
  // Tres meses contra los mismos tres del año pasado: la tendencia, sin el ruido de un solo mes
  const tri = suma(fordMes, ULT - 2, ULT + 1), triAnt = suma(fordMes, ANT - 2, ANT + 1), triPrev = suma(fordMes, ULT - 5, ULT - 2)
  const triMkt = vari(suma(baseMes, ULT - 2, ULT + 1), suma(baseMes, ANT - 2, ANT + 1))
  const mesesArriba = serie.filter(x => x.u26 > x.u25).length
  // Las barras quedan abajo y las líneas arriba, a cualquier escala
  const topeU = Math.max(...serie.flatMap(x => [x.u25, x.u26 || 0]), 1)
  const pasoU = topeU > 100 ? 100 : topeU > 20 ? 20 : 4
  const topeP = Math.ceil(Math.max(...serie.flatMap(x => [x.p25, x.p26 || 0]), 0.5) * 2) / 2
  const corto = i => MES[i % 12].slice(0, 3)
  const ahora3 = `${corto(M - 3)}–${corto(M - 1)}`, antes3 = `${corto(M - 6)}–${corto(M - 4)}`
  const tendencia = [
    ['Mes por mes contra 2025', `${mesesArriba} de ${M}`, mesesArriba > M / 2 ? C.up : C.dn, 'Meses en los que Ford vendió más que en ese mismo mes de 2025.'],
    tri >= 20 && [`${may(ahora3)}: 2025 contra 2026`, `${num(triAnt)} → ${num(tri)}`, col(tri - triAnt), `${pct(vari(tri, triAnt), 0)} que en los mismos tres meses de 2025. El mercado cambió ${pct(triMkt, 0)}.`],
    tri >= 20 && [`${may(antes3)} contra ${ahora3} 2026`, `${num(triPrev)} → ${num(tri)}`, col(tri - triPrev), `${pct(vari(tri, triPrev), 0)}. Frente a los tres meses anteriores, Ford ${tri < triPrev ? 'viene bajando' : tri > triPrev ? 'viene subiendo' : 'se mantiene'}.`],
  ].filter(Boolean)
  const pico = serie.reduce((m, x, i) => (x.u26 > serie[m].u26 ? i : m), 0)
  const hayPico = serie[pico].u26 >= 20

  // ── 2. SUV y Pick Ups ──
  const tSuv = sel.s.a > sel.s.b ? 'SUV impulsa el crecimiento' : 'SUV no crece'
  const tPu = sel.p.ms < sel.p.msAnt - 0.005 ? 'Pick Ups pierde terreno' : sel.p.ms > sel.p.msAnt + 0.005 ? 'Pick Ups gana terreno' : 'Pick Ups se mantiene'
  // Tabla y gráfico por categoría del ámbito elegido
  const base = filas(zona)
  const porCat = [...CATS.map(([k, l]) => ({ l, ...medir(base.filter(f => f[1] === k)) })), { l: 'Total', ...medir(base) }]
  const grafCat = porCat.slice(0, -1).map(x => ({ n: x.l, 'Mercado 2025': x.mb, 'Mercado 2026': x.ma, 'Ford 2026': x.a, v: pct(x.mv) }))
  const puntos = x => `${signo(x.ms - x.msAnt)}${dec(Math.abs(x.ms - x.msAnt), 2)} pts`
  const filasComparar = (x, chicoX) => [
    ['Ventas Ford', num(x.b), num(x.a), chicoX ? `${mas(x.a - x.b)} un.` : pct(x.v), x.a - x.b],
    ['Ventas del mercado', num(x.mb), num(x.ma), pct(x.mv), x.mv],
    ['Participación Ford', `${dec(x.msAnt, 2)}%`, `${dec(x.ms, 2)}%`, `${puntos(x)}${chicoX ? '' : relativo(x.msAnt, x.ms)}`, x.ms - x.msAnt],
    [`Ford en ${mes}`, num(x.nb), num(x.na), chicoX || x.nv === null || x.nb < 20 ? `${mas(x.na - x.nb)} un.` : pct(x.nv, 0), x.na - x.nb],
  ]

  const chico = x => x.b < 100
  const bloques = [
    ['SUV', sel.s, [...filasComparar(sel.s, chico(sel.s)), ['Ford sin New Territory', num(sel.sinB), num(sel.sinA), chico(sel.s) || sel.vSin === null ? `${mas(sel.sinA - sel.sinB)} un.` : pct(sel.vSin, 0), sel.sinA - sel.sinB]],
      sel.vSin < 0 ? `Ford ${sel.s.a > sel.s.b ? 'vende más SUV' : 'se mueve en SUV'} gracias a New Territory. Sin ese modelo vendería ${num(sel.sinB - sel.sinA)} unidades menos que en 2025.` : 'El resto de SUV Ford, sin New Territory, también vende más que en 2025.'],
    ['Pick Ups', sel.p, filasComparar(sel.p, chico(sel.p)),
      sel.brecha >= 1 ? `El mercado de pick ups ${crece(sel.p.mv)} y Ford no creció al mismo ritmo. Con la participación de 2025 habría vendido unas ${num(sel.conserva)} unidades: ${num(sel.brecha)} más que las ${num(sel.p.a)} que vendió.` : 'Ford conserva o mejora su participación en pick ups.'],
  ]

  const modelosDe = tipo => {
    const l = (tipo === 'SUV' ? suv : pu).filas.filter(f => enZona(f[0], zona) && f[1] === 'FORD')
    return FOTOS[tipo].map(([n, img, es]) => { const [b, a] = anual(l.filter(f => es(f[3])), 6); return { n, img, b, a } }).filter(x => x.a || x.b).sort((x, y) => y.a - x.a)
  }

  const ranger23 = anual(pu.filas.filter(f => enZona(f[0], zona) && f[1] === 'FORD' && f[3].startsWith('RANGER AC 2.3')), 6)

  // ── 3. Provincias ──
  const provs = PROVS.map(p => {
    const [tb, ta] = territory(p), x = medir(filas(p))
    return { k: p, l: NOMBRE[p], ...x, sinB: x.b - tb, sinA: x.a - ta, vSin: vari(x.a - ta, x.b - tb) }
  })
  const mayor = [...provs].sort((x, y) => (y.a - y.b) - (x.a - x.b))[0]
  const bajan = p => {
    const l = [...suv.filas, ...pu.filas].filter(f => f[0] === p && f[1] === 'FORD')
    return MODELOS.map(([n, es]) => { const [b, a] = anual(l.filter(f => es(f[3])), 6); return { n, b, a } }).filter(x => x.a < x.b).sort((x, y) => (x.a - x.b) - (y.a - y.b))
  }
  const pastilla = (texto, v, nota) => <div style={{ textAlign: 'center' }}>
    <span style={{ display: 'inline-block', minWidth: 86, padding: '5px 12px', borderRadius: 99, fontSize: 13, fontWeight: 800, color: v > 0 ? '#047857' : v < 0 ? '#B91C1C' : C.sub, background: v > 0 ? '#D1FAE5' : v < 0 ? '#FEE2E2' : C.bg }}>{texto}</span>
    {nota && <div style={{ fontSize: 10, color: C.mut, marginTop: 3 }}>{nota}</div>}
  </div>
  const poca = x => x.b < 100
  const crecimientoFord = zon.a - zon.b
  const aportan = [...provs].sort((x, y) => (y.a - y.b) - (x.a - x.b))
  const [uno, dos] = aportan, chicasP = provs.filter(poca)
  const dosSuman = uno.a - uno.b + (dos.a - dos.b)
  const pierden = provs.filter(x => x.ms - x.msAnt < -0.005)
  const unicaPierde = pierden.length === 1 && pierden[0] === mayor
  const tituloProv = unicaPierde ? `${mayor.l} pone la mayor parte del crecimiento, pero es la única donde Ford pierde participación`
    : `${uno.l} es la que más unidades suma${pierden.length ? `; Ford pierde participación en ${juntar(pierden.map(x => x.l))}` : ' y Ford no pierde participación en ninguna provincia'}`
  const subProv = crecimientoFord > 0 ? `${uno.l} y ${dos.l} aportan ${num(dosSuman)} de las ${num(crecimientoFord)} unidades adicionales de la zona (${dec(part(dosSuman, crecimientoFord), 0)}%).` : ''
  const topeAporte = Math.max(...provs.map(x => x.a - x.b), 1)
  const topeShare = Math.ceil(Math.max(...provs.flatMap(x => [x.ms, x.msAnt])) * 2) / 2 || 1
  // Los modelos que más bajan en el mes, contra el mismo mes del año pasado
  const bajanMes = p => {
    const l = [...suv.filas, ...pu.filas].filter(f => f[0] === p && f[1] === 'FORD')
    return MODELOS.map(([n, es]) => { const m = l.filter(f => es(f[3])); return { n, d: suma(m, ULT, ULT + 1, 6) - suma(m, ANT, ANT + 1, 6) } }).filter(x => x.d < 0).sort((x, y) => x.d - y.d).slice(0, 2)
  }
  const foco = pierden.includes(mayor) ? mayor : pierden[0]
  const lecturaDe = x => {
    const d = x.a - x.b, dif = x.ms - x.msAnt
    if (poca(x)) return { t: 'Avanza con pocas unidades.', c: C.sky, anio: `Vendió ${num(x.a)} unidades, ${num(Math.abs(d))} ${d >= 0 ? 'más' : 'menos'} que en 2025${x.a >= 50 ? '. Todavía es una base pequeña' : '. El volumen es reducido'}.` }
    // Dos periodos en dos líneas, para no mezclar el año con el mes
    const caidas = x.na < x.nb ? bajanMes(x.k).map(m => `${m.n} (${mas(m.d)})`) : []
    const mesTxt = x.nb < 20 ? '' : `vendió ${num(x.na)}, contra ${num(x.nb)} de ${mes} de 2025${caidas.length ? `. Lo que más bajó: ${juntar(caidas)}` : ''}.`
    const venta = `Ford vendió ${num(x.a)} unidades, ${num(Math.abs(d))} ${d >= 0 ? 'más' : 'menos'} que en 2025.`
    if (dif < -0.005) return { t: x === foco ? 'La principal alerta.' : 'Alerta.', c: C.dn, mesTxt,
      anio: `${venta} Pero el mercado creció más rápido (${dec(x.mv, 0)}% contra ${dec(x.v, 0)}% de Ford), así que Ford pesa menos: ${dec(x.ms, 2)}% frente a ${dec(x.msAnt, 2)}%.` }
    return { t: x.vSin < 0 ? 'Crece, pero depende de New Territory.' : 'Crece.', c: x.vSin < 0 ? C.amb : C.up, mesTxt,
      anio: `${venta} Su participación ${Math.abs(dif) < 0.05 ? 'casi no cambia' : dif > 0 ? 'sube' : 'baja'}: ${dec(x.ms, 2)}% frente a ${dec(x.msAnt, 2)}%.${x.vSin < 0 ? ` Sin New Territory vendería ${dec(-x.vSin, 0)}% menos que en 2025.` : ''}` }
  }
  // Qué resta en el año en la provincia que hay que atender
  const restan = !foco ? [] : (() => {
    const modelo = bajan(foco.k)[0]
    const pk = medir(filas(foco.k).filter(f => f[1] === 'PICK UPS'))
    return [modelo && `${modelo.n} (${mas(modelo.a - modelo.b)})`, pk.a < pk.b && `Pick Ups (${mas(pk.a - pk.b)})`].filter(Boolean)
  })()
  const dependiente = aportan.find(x => x !== foco && !poca(x) && x.vSin < 0)
  // ── 4. Fortalezas y alertas ──
  const comb = k => { const l = ind.filas.filter(f => f[2] === k), [b, a] = anual(l.filter(esFord)), [mb, ma] = anual(l); return { a, b, ma, mb, ms: part(a, ma) } }
  const hib = comb('HIBRIDO'), gas = comb('GASOLINA'), ele = comb('ELECTRICO BEV')
  const guayas = provs[1], chicas = provs.filter(x => x.b < 100 && x.a > x.b)
  const flojas = provs.filter(x => x.b >= 100 && x.v < x.mv)
  const u = v => num(v), pc = v => `${dec(v, 2)}%`
  const suma26 = chicas.reduce((t, x) => t + x.a, 0), suma25 = chicas.reduce((t, x) => t + x.b, 0)
  const pich = flojas.map(x => [x.l, x.msAnt, x.ms, pc, `Participación. Ford creció ${dec(x.v, 0)}% y su mercado ${dec(x.mv, 0)}%${x.nv < 0 && x.nb >= 20 ? `; en ${mes} cayó ${dec(-x.nv, 0)}%` : ''}.`])
  const fortalezas = [
    catNac.s.a > catNac.s.b && ['SUV con New Territory', catNac.s.b, catNac.s.a, u, `Ventas de SUV Ford: ${pct(catNac.s.v, 0)}.`],
    hib.a > hib.b && ['Híbridos', hib.b, hib.a, u, `Ya son ${dec(part(hib.a, nac.a), 0)} de cada 100 Ford vendidos.`],
    guayas.ms > guayas.msAnt && ['Guayas', guayas.msAnt, guayas.ms, pc, `Participación. Sube muy poco${guayas.vSin < 0 ? ' y depende de New Territory' : ''}.`],
    chicas.length && [juntar(chicas.map(x => x.l)), suma25, suma26, u, 'Unidades Ford sumadas. Todavía son pocas ventas.'],
  ].filter(Boolean)
  const alertas = [
    catNac.vSin < 0 && ['SUV sin New Territory', catNac.sinB, catNac.sinA, u, `Los demás SUV de Ford venden ${dec(-catNac.vSin, 0)}% menos.`],
    catNac.brecha >= 1 && ['Pick Ups', catNac.p.msAnt, catNac.p.ms, pc, `Participación. Faltan ${num(catNac.brecha)} unidades para conservar la de 2025.`],
    ...pich,
    gas.a < gas.b && ['Gasolina', gas.b, gas.a, u, `Ford vende menos, aunque ese mercado creció ${dec(vari(gas.ma, gas.mb), 0)}%.`],
    !ele.a && ele.ma && ['Eléctricos', anual(ind.filas.filter(f => f[2] === 'ELECTRICO BEV' && esFord(f)))[0], 0, u, `Ford no vende, en un mercado que ya tiene ${num(ele.ma)} unidades.`],
  ].filter(Boolean)
  const resumen = [
    `Ford ${nac.v < nac.mv ? 'crece, pero menos que el mercado' : 'crece más que el mercado'}.`,
    catNac.vSin < 0 && 'New Territory sostiene el resultado.',
    catNac.brecha >= 1 && `Pick Ups${flojas.length ? ` y ${juntar(flojas.map(x => x.l))}` : ''} son las principales alertas.`,
    nac.nv < 0 && `${may(mes)} muestra que la desaceleración continúa.`,
  ].filter(Boolean).join(' ')

  // ── 5. Detalle ──
  const ambitos = Object.keys(NOMBRE)
  const corte = (desdeA, desdeB, n) => ambitos.map(z => {
    const l = filas(z), fd = l.filter(esFord)
    const a = suma(fd, desdeA, desdeA + n), b = suma(fd, desdeB, desdeB + n), ma = suma(l, desdeA, desdeA + n), mb = suma(l, desdeB, desdeB + n)
    const dif = part(a, ma) - part(b, mb)
    return [NOMBRE[z], pct(vari(ma, mb)), num(b), num(a), `${dec(part(a, ma), 2)}%`, <span style={{ color: col(dif) }}>{pct(vari(part(a, ma), part(b, mb)))}</span>]
  })

  const Punta = ({ x, y, width, index }) => (serie[index].u26 === undefined ? null
    : <text x={x + width / 2} y={y - 5} textAnchor="middle" fontSize={11} fontWeight={index === M - 1 || (index === pico && hayPico) ? 800 : 500} fill={index === M - 1 ? C.dn : C.txt}>{index === pico && hayPico ? '★' : ''}{num(serie[index].u26)}</text>)

  return <div>
    <div style={{ fontSize: 12, color: '#92400E', background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: 10, padding: '9px 12px', marginBottom: 14 }}>Propuesta para revisar. La pestaña Industria actual sigue igual.</div>

    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '26px 28px' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase' }}>Industria · Nacional · YTD 2026 vs 2025</div>
      <h1 style={{ fontSize: 26, color: C.w, margin: '6px 0 6px', lineHeight: 1.3 }}>{titular}</h1>
      <p style={{ fontSize: 14, color: '#B8D4EE', margin: '0 0 20px' }}>{subtitulo}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
        {tarjetas.map(([l, v, delta, valor, nota, borde]) => <div key={l} style={{ background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: '16px 20px', borderLeft: `4px solid ${borde}` }}>
          <div style={{ fontSize: 10, color: '#7BA8D4', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{l}</div>
          <div style={{ fontSize: 32, fontWeight: 700, color: C.w, lineHeight: 1.1 }}>{v}</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: valor >= 0 ? '#4ade80' : '#f87171', marginTop: 6 }}>{valor >= 0 ? '↑ ' : '↓ '}{delta}</div>
          <div style={{ fontSize: 12, color: '#B8D4EE', marginTop: 8, lineHeight: 1.45 }}>{nota}</div>
        </div>)}
      </div>
    </div>

    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: C.bg, margin: '14px 0 0', padding: '8px 0', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      {Object.entries(NOMBRE).map(([k, l]) => <button key={k} aria-pressed={zona === k} onClick={() => setZona(k)} style={{ border: `1px solid ${zona === k ? C.navy : C.brd}`, background: zona === k ? C.navy : C.w, color: zona === k ? C.w : C.sub, borderRadius: 99, padding: '7px 15px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{l}</button>)}
    </div>

    <Titulo n={`1 · Último mes · ${NOMBRE[zona]}`} titulo={tituloMes} sub={subMes} />
    <div style={caja}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.txt, marginBottom: 6 }}>Unidades Ford (barras) y participación (líneas), 2025 y 2026</div>
      <ResponsiveContainer width="100%" height={360}>
        <ComposedChart data={serie} margin={{ top: 18, right: 0, left: -8, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke={C.brd} vertical={false} />
          <XAxis dataKey="mes" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis yAxisId="u" domain={[0, Math.ceil((topeU * 1.75) / pasoU) * pasoU]} tick={{ fontSize: 11, fill: C.mut }} tickFormatter={num} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis yAxisId="p" orientation="right" domain={[-1.6 * topeP, 1.1 * topeP]} ticks={[0, 0.5, 1].map(k => +(k * topeP).toFixed(2))} tick={{ fontSize: 11, fill: C.amb }} tickFormatter={v => `${dec(v, 1)}%`} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v, n) => (String(n).startsWith('Particip') ? `${dec(v, 2)}%` : num(v))} />
          <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="u" dataKey="u25" name="Unidades 2025" fill="#CBD5E1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar yAxisId="u" dataKey="u26" name="Unidades 2026" fill={C.navy} radius={[4, 4, 0, 0]} isAnimationActive={false}><LabelList content={Punta} /></Bar>
          <Line yAxisId="p" dataKey="p25" name="Participación 2025" stroke="#D9A441" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 2 }} isAnimationActive={false} />
          <Line yAxisId="p" dataKey="p26" name="Participación 2026" stroke={C.amb} strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12, marginTop: 14 }}>
        {tendencia.map(([t, dato, c, texto]) => <div key={t} style={{ background: C.bg, borderRadius: 12, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.mut, textTransform: 'uppercase' }}>{t}</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: c, margin: '4px 0' }}>{dato}</div>
          <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.5 }}>{texto}</div>
        </div>)}
      </div>
      {hayPico && <div style={{ fontSize: 12, color: C.sub, marginTop: 8 }}>★ {may(MES[pico])} registra el máximo del año{enDonde}: {num(serie[pico].u26)} unidades. La fuente permite identificar el pico, pero no su causa.</div>}
    </div>

    <Titulo n={`2 · Categorías · ${NOMBRE[zona]}`} titulo={`${tSuv}; ${tPu}`} />
    <div style={caja}>
      <div style={{ fontSize: 15, fontWeight: 800, color: C.txt, marginBottom: 10 }}>{NOMBRE[zona]} · industria y Ford, YTD</div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={grafCat} barSize={24} margin={{ top: 22, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.brd} vertical={false} />
          <XAxis dataKey="n" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: C.mut }} tickFormatter={num} axisLine={false} tickLine={false} />
          <Tooltip formatter={v => num(v)} />
          <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Mercado 2025" fill="#CBD5E1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="Mercado 2026" fill="#3B82F6" radius={[6, 6, 0, 0]} isAnimationActive={false}><LabelList dataKey="v" position="top" style={{ fontSize: 11, fontWeight: 700, fill: C.sub }} /></Bar>
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} minPointSize={2} isAnimationActive={false}><LabelList dataKey="Ford 2026" position="top" formatter={v => num(v)} style={{ fontSize: 12, fontWeight: 800, fill: C.navy }} /></Bar>
        </BarChart>
      </ResponsiveContainer>
      <div style={{ marginTop: 36, paddingTop: 22, borderTop: `1px solid ${C.brd}` }}>
        <div style={{ ...rotulo, marginBottom: 10 }}>Detalle por categoría</div>
        <Tabla columnas={['Categoría', 'Mercado 2025', 'Mercado 2026', 'Var.', 'Ford 2025', 'Ford 2026', 'Var.', 'Particip. 2025', 'Particip. 2026', 'Cambio en particip.']}
          filas={porCat.map(x => [x.l, num(x.mb), num(x.ma), pct(x.mv), num(x.b), num(x.a), x.b ? pct(x.v) : '—', `${dec(x.msAnt, 2)}%`, `${dec(x.ms, 2)}%`, <span style={{ color: col(x.ms - x.msAnt) }}>{x.msAnt ? pct(vari(x.ms, x.msAnt)) : '—'}</span>])} />
      </div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(430px,1fr))', gap: 16 }}>
      {bloques.map(([l, x, lineas, significa]) => <div key={l} style={{ ...caja, borderTop: `5px solid ${x.ms >= x.msAnt ? C.up : C.dn}`, marginBottom: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: C.txt, marginBottom: 8 }}>{l}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(120px,1fr))', gap: 8, marginBottom: 14 }}>
          {modelosDe(l).map(m => <div key={m.n} style={{ border: `1px solid ${C.brd}`, borderRadius: 12, padding: '8px 6px', textAlign: 'center' }}>
            <img src={`/images/${m.img}.png`} alt={m.n} style={{ height: 52, width: '100%', objectFit: 'contain' }} />
            <div style={{ fontSize: 11, fontWeight: 700, color: C.navy, marginTop: 4 }}>{m.n}</div>
            <div style={{ fontSize: 12, color: C.sub }}>{m.n === 'New Territory' && !m.b ? 'Nuevo · ' : `${num(m.b)} → `}<b style={{ color: col(m.a - m.b) }}>{num(m.a)}</b></div>
          </div>)}
        </div>
        {l === 'Pick Ups' && (ranger23[0] || ranger23[1]) ? <div style={{ fontSize: 12, color: C.mut, margin: '-6px 0 12px' }}>Fuera de las tarjetas: Ranger 2.3 gasolina, {num(ranger23[0])} → {num(ranger23[1])}.</div> : null}
        <Comparativo anios={['2025', '2026']} filas={lineas} />
        <div style={{ background: C.bg, borderRadius: 10, padding: '10px 14px', marginTop: 12, fontSize: 13, color: C.txt, lineHeight: 1.6 }}><b>Qué significa:</b> {significa}</div>
      </div>)}
    </div>

    <Titulo n="3 · Provincias" titulo={tituloProv} sub={subProv} />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(430px,1fr))', gap: 16, marginBottom: 16 }}>
      <div style={{ ...caja, marginBottom: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: C.navy, marginBottom: 16 }}>Aporte al crecimiento de Ford</div>
        {aportan.map(x => {
          const d = x.a - x.b
          return <div key={x.k} style={{ display: 'grid', gridTemplateColumns: '96px 1fr 92px', gap: 10, alignItems: 'center', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: C.txt }}>{x.l}</div>
              <div style={{ fontSize: 12, color: C.sub }}>{num(x.b)} → {num(x.a)}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: `${Math.max(2, (Math.max(0, d) / topeAporte) * 85)}%`, height: 30, background: C.navy, borderRadius: 5 }} />
              <b style={{ fontSize: 14, color: C.navy }}>{mas(d)}</b>
            </div>
            <div style={{ fontSize: 11, color: C.sub, background: C.bg, borderRadius: 8, padding: '5px 6px', textAlign: 'center' }}>{crecimientoFord > 0 ? <><b style={{ fontSize: 13, color: C.txt }}>{dec(part(d, crecimientoFord), 0)}%</b> del crecimiento</> : '—'}</div>
          </div>
        })}
      </div>
      <div style={{ ...caja, marginBottom: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: C.navy, marginBottom: 6 }}>Cambio de participación</div>
        <div style={{ fontSize: 11, color: C.mut, marginBottom: 10 }}>Punto gris: 2025. Punto de color: 2026. Más a la derecha es más participación.</div>
        {provs.map(x => {
          const dif = x.ms - x.msAnt, c = dif < 0 ? C.dn : C.up
          const a = (x.msAnt / topeShare) * 100, b = (x.ms / topeShare) * 100
          return <div key={x.k} style={{ display: 'grid', gridTemplateColumns: '82px 1fr 110px', gap: 12, alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${C.brd}` }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.txt }}>{x.l}</div>
            <div>
              <div style={{ position: 'relative', height: 16, margin: '0 6px' }}>
                <div style={{ position: 'absolute', left: 0, right: 0, top: 7, height: 2, background: C.brd }} />
                <div style={{ position: 'absolute', left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%`, top: 6, height: 4, background: c }} />
                <div style={{ position: 'absolute', left: `${a}%`, top: 2, width: 12, height: 12, marginLeft: -6, borderRadius: 99, background: '#B6C0CE' }} />
                <div style={{ position: 'absolute', left: `${b}%`, top: 2, width: 12, height: 12, marginLeft: -6, borderRadius: 99, background: c }} />
              </div>
              <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{dec(x.msAnt, 2)}% → <b style={{ color: C.txt }}>{dec(x.ms, 2)}%</b></div>
            </div>
            {pastilla(puntos(x), dif)}
          </div>
        })}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.mut, margin: '4px 128px 0 100px' }}><span>0%</span><span>{dec(topeShare / 2, 1)}%</span><span>{dec(topeShare, 1)}%</span></div>
      </div>
    </div>

    <div style={{ ...caja, overflowX: 'auto' }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: C.navy, marginBottom: 10 }}>Diagnóstico</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
        <thead><tr>{['Provincia', may(mes), 'Sin New Territory', 'Modelos que restan en el año', 'Lectura'].map((h, i) => <th key={h} style={{ ...th, textAlign: i === 1 || i === 2 ? 'center' : 'left', width: i === 4 ? '42%' : undefined }}>{h}</th>)}</tr></thead>
        <tbody>{provs.map(x => {
          const caen = bajan(x.k), lee = lecturaDe(x)
          return <tr key={x.k}>
            <td style={{ ...td, textAlign: 'left', fontWeight: 800 }}>{x.l}</td>
            <td style={td}>{x.nb < 20 ? pastilla(`${num(x.na)} ${x.na === 1 ? 'unidad' : 'unidades'}`, 0, 'base reducida') : pastilla(pct(x.nv, 0), x.nv >= x.mnv ? 1 : x.nv < 0 ? -1 : 0, `${num(x.nb)} → ${num(x.na)}`)}</td>
            <td style={td}>{poca(x) || x.vSin === null ? pastilla(`${mas(x.sinA - x.sinB)} unidades`, x.sinA - x.sinB, `${num(x.sinB)} → ${num(x.sinA)}`) : pastilla(pct(x.vSin, 0), x.vSin, `${num(x.sinB)} → ${num(x.sinA)}`)}</td>
            <td style={{ ...td, textAlign: 'left', lineHeight: 1.7 }}>{caen.length ? caen.map(m => <div key={m.n}>{m.n} <b style={{ color: C.dn }}>{mas(m.a - m.b)}</b> <span style={{ fontSize: 11, color: C.mut }}>({num(m.b)} → {num(m.a)})</span></div>) : 'Ninguno'}</td>
            <td style={{ ...td, textAlign: 'left', whiteSpace: 'normal', lineHeight: 1.55, padding: '12px 10px' }}><div style={{ borderLeft: `4px solid ${lee.c}`, paddingLeft: 12 }}><b>{lee.t}</b><div style={{ marginTop: 4 }}><b>En el año:</b> {lee.anio}</div>{lee.mesTxt && <div style={{ marginTop: 6 }}><b>Solo en {mes}:</b> {lee.mesTxt}</div>}</div></td>
          </tr>
        })}</tbody>
      </table>
      <div style={{ fontSize: 11, color: C.mut, marginTop: 8 }}>El color de {mes} compara contra el año anterior y contra su mercado. Los datos muestran qué cambia, no por qué. Parte de la caída de Escape puede ser reemplazo por New Territory; no está comprobado.</div>
    </div>

    {foco && <div style={{ background: C.navy, color: C.w, borderRadius: 12, padding: '14px 18px', marginBottom: 20, fontSize: 14, lineHeight: 1.6 }}>
      <b>Qué hacer:</b> atender primero {foco.l}.{restan.length ? ` En el año, lo que más resta sin New Territory es ${juntar(restan)}.` : ''}{dependiente ? ` En ${dependiente.l}, el reto es depender menos de New Territory.` : ''}
    </div>}

    <Titulo n="4 · Dónde gana y dónde pierde Ford · Nacional" titulo="Qué está funcionando y qué hay que atender" />
    {[['▲ Funcionando', fortalezas, '#047857', '#10B981'], ['▼ Por atender', alertas, '#B91C1C', '#EF4444']].map(([t, xs, c, barra]) => <div key={t} style={{ marginBottom: 18 }}>
      <div style={{ color: c, fontSize: 14, fontWeight: 800, marginBottom: 10 }}>{t}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 12 }}>
        {xs.map(([tema, antes, ahora_, formato, porque]) => <div key={tema} style={{ background: C.w, border: `1px solid ${C.brd}`, borderTop: `4px solid ${barra}`, borderRadius: 14, padding: '14px 16px' }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: C.txt, marginBottom: 10 }}>{tema}</div>
          {[['2025', antes, '#CBD5E1'], ['2026', ahora_, barra]].map(([anio, v, color_]) => <div key={anio} style={{ display: 'grid', gridTemplateColumns: '32px 1fr 52px', gap: 8, alignItems: 'center', marginBottom: 5 }}>
            <span style={{ fontSize: 11, color: C.mut }}>{anio}</span>
            <div style={{ background: C.bg, borderRadius: 4, height: 12 }}><div style={{ width: `${(v / (Math.max(antes, ahora_) || 1)) * 100}%`, height: 12, background: color_, borderRadius: 4 }} /></div>
            <b style={{ fontSize: 13, textAlign: 'right', color: C.txt }}>{formato(v)}</b>
          </div>)}
          <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.5, marginTop: 8 }}>{porque}</div>
        </div>)}
      </div>
    </div>)}
    <div style={{ background: C.navy, color: C.w, borderRadius: 14, padding: '16px 20px', marginTop: 16, fontSize: 15, lineHeight: 1.5 }}>{resumen}</div>

    <Titulo n="5 · Detalle" titulo="Tablas para revisar" />
    <Plegable titulo="Provincias · acumulado del año">
      <Tabla columnas={['', 'Mercado', 'Ford 2025', 'Ford 2026', 'Particip.', 'Cambio en particip.']} filas={corte(24, 12, M)} />
    </Plegable>
    <Plegable titulo={`${may(mes)} vs ${mesPrev}`}>
      <Tabla columnas={['', 'Mercado', `Ford ${mesPrev}`, `Ford ${mes}`, 'Particip.', 'Cambio en particip.']} filas={corte(ULT, ULT - 1, 1)} />
    </Plegable>
    <Plegable titulo="Últimos 3 meses vs los 3 anteriores">
      <Tabla columnas={['', 'Mercado', 'Ford 3 antes', 'Ford últimos 3', 'Particip.', 'Cambio en particip.']} filas={corte(ULT - 2, ULT - 5, 3)} />
    </Plegable>
  </div>
}
