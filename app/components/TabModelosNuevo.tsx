// @ts-nocheck
'use client'
import { Fragment, useEffect, useState } from 'react'
import { BarChart, Bar, LabelList, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import { Paso, herramientas, marca, juntar } from './analisis'
import { UNIR } from './alias'
import { useCatalogo, useIndustria, enIndustria, textoIndustria } from './industria'

/* Pestaña genérica de modelos (HEV 40-50K, SUV 55-80K, SUV +80K y Pick Ups), todo desde el Excel (sin admin).
   /suv_gasolina.json: [provincia, marca, modelo, versión, segmento, franja de factura (miles), [unidades por mes desde ene-2024]]
   Comparables: SUV gasolina, 4x2 automático, segmento Compact y factura entre 25 y 40 mil (la Escape entra con todas sus ventas).
   /precios_lista.json: precio de lista por versión exacta (se edita en precios_lista.csv). */

const C = { night: '#081534', navy: '#133A7C', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', acB: '#EFF6FF', gld: '#B45309' }
const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const ZONAS = [['NACIONAL', 'Nacional'], ['ZONA ORGU', 'Zona Orgu'], ['PICHINCHA', 'Pichincha'], ['GUAYAS', 'Guayas'], ['MANABÍ', 'Manabí'], ['EL ORO', 'El Oro']]
const FRANJA_MIN = 25, FRANJA_MAX = 40

const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const pct = v => (v === null ? '—' : `${v >= 0 ? '+' : ''}${dec(v)}%`)
const part = (f, t) => (t ? (f / t) * 100 : 0)
const color = v => (v === null || Math.abs(v) < 0.005 ? C.mut : v > 0 ? C.up : C.dn)
const mas = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v))}`
// Con base chica se muestran unidades, no porcentajes
const celdaVar = (a, b, minimo = 20) => (b >= minimo ? { v: pct((a / b - 1) * 100), color: color(a - b) } : { v: `${mas(a - b)} un.`, color: C.sub })
const enZona = (fila, z) => (z === 'NACIONAL' ? true : z === 'ZONA ORGU' ? PROVS.includes(fila[0]) : fila[0] === z)
const esEscape = f => f[3] === 'FORD'
// Nombre corto de una versión: quita relleno de la ficha técnica
// Versiones que el informe muestra como una sola (decisión de Mel)
// Más pequeños: no compiten con la Escape; se dejan como referencia
// Fotos de los Ford (están en /public/images); se elige por modelo y, si hace falta, por versión
const fotoFord = (modelo, versiones) => {
  const m = String(modelo).toUpperCase(), v = versiones.join(' ').toUpperCase()
  if (m.includes('ESCAPE')) return /ST[ -]?LINE|FHEV|HYBRID/.test(v) ? 'escapestline' : 'escape15'
  if (m.includes('EVEREST')) return 'everest'
  if (m.includes('EXPLORER')) return v.includes('PLATINUM') && !v.includes('ACTIVE') ? 'explorerplatinum' : 'exploreractive'
  if (m.includes('EXPEDITION')) return 'expeditionplatinum'
  if (m.includes('BRONCO')) return 'bronco'
  if (m.includes('RANGER')) return /XLT|LIMITED|WILDTRAK|STORM|RAPTOR/.test(v) ? 'rangerxlt' : 'rangerxl'
  if (m.includes('F-150')) return /PLATINUM|RAPTOR/.test(v) && !/LARIAT|XLT/.test(v) ? 'f150platinum' : /XLT/.test(v) && !/LARIAT/.test(v) ? 'f150xlt' : 'f150lariat'
  if (m.includes('TERRITORY')) return 'territory'
  return null
}
const esRef = f => f[6] === 'ref'
// Colores propios de esta pestaña: bien distintos entre sí
const PALETA = ['#F97316', '#DC2626', '#0EA5E9', '#7C3AED', '#0D9488', '#EAB308', '#65A30D', '#DB2777', '#92400E', '#64748B', '#14B8A6', '#A855F7', '#1D4ED8', '#166534', '#78350F', '#0891B2']
const corto = v => v.split(' ').filter(t => !['AC', '5P', '4X2', 'TA', '7PAS'].includes(t)).join(' ')
const rejilla = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(460px,1fr))', columnGap: 20 }
const th = { textAlign: 'right', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '6px 10px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '7px 10px', borderBottom: `1px solid ${C.brd}`, whiteSpace: 'nowrap' }

const Tarjeta = ({ children, titulo, pregunta }) => (
  <div style={{ position: 'relative', background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 20, overflowX: 'auto' }}>
    <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }}>{pregunta}</div>
    <h3 style={{ margin: '2px 0 14px', fontSize: 17, color: C.txt }}>{titulo}</h3>
    {children}
  </div>
)

const Tabla = ({ columnas, filas }) => (
  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
    <thead><tr>{columnas.map((c, i) => <th key={i} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
    <tbody>{filas.map((f, i) => (
      <tr key={i} style={{ background: f.destacada ? C.acB : undefined, fontWeight: f.destacada ? 700 : 400 }}>
        {f.celdas.map((c, j) => <td key={j} style={{ ...td, textAlign: j ? 'right' : 'left', color: c?.color || C.txt }}>{c?.color ? c.v : c}</td>)}
      </tr>
    ))}</tbody>
  </table>
)

const Chip = ({ activo, onClick, children }) => (
  <button onClick={onClick} style={{ border: `1px solid ${activo ? C.navy : C.brd}`, background: activo ? C.navy : C.w, color: activo ? C.w : C.sub, borderRadius: 99, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{children}</button>
)

// Cada marca se abre para ver sus versiones
const Ranking = ({ filas, versiones, antesL, ahoraL, con2024 }) => {
  const [abiertas, setAbiertas] = useState({})
  const celda = (v, i, extra = {}) => <td key={i} style={{ ...td, textAlign: i ? 'right' : 'left', ...extra }}>{v?.color ? <span style={{ color: v.color }}>{v.v}</span> : v}</td>
  return <table style={{ width: '100%', borderCollapse: 'collapse' }}>
    <thead><tr>{['Marca', 'Puesto', ...(con2024 ? ['2024'] : []), antesL, ahoraL, 'Var.', 'Particip.'].map((c, i) => <th key={c} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
    <tbody>{filas.map(x => {
      const abierta = abiertas[x.m]
      return <Fragment key={x.m}>
        <tr style={{ background: x.m === 'FORD' ? C.acB : undefined, fontWeight: x.m === 'FORD' ? 700 : 400, cursor: 'pointer' }} onClick={() => setAbiertas({ ...abiertas, [x.m]: !abierta })}>
          {[<button aria-expanded={!!abierta} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: C.txt }}><span style={{ display: 'inline-block', width: 16, color: C.navy }}>{abierta ? '▾' : '▸'}</span>{marca(x.m)}</button>,
            x.p, ...(con2024 ? [num(x.c)] : []), num(x.b), num(x.a), celdaVar(x.a, x.b, 10), `${dec(x.peso)}%`].map((v, i) => celda(v, i))}
        </tr>
        {abierta && versiones(x.m).map(v => <tr key={v.n} style={{ background: '#F8FAFC' }}>
          {[corto(v.n), '', ...(con2024 ? [num(v.c)] : []), num(v.b), num(v.a), celdaVar(v.a, v.b, 10), x.a ? `${dec(part(v.a, x.a), 0)}% de la marca` : '—'].map((y, i) => celda(y, i, { fontSize: 11, color: C.sub, paddingLeft: i ? 10 : 30 }))}
        </tr>)}
      </Fragment>
    })}</tbody>
  </table>
}

export default function TabModelosNuevo(props) {
  const [datos, setDatos] = useState(undefined)
  const [precios, setPrecios] = useState([])
  const [deci, setDeci] = useState(null)
  useEffect(() => {
    fetch(`/decisiones.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : {})).then(d => setDeci(d[props.cfg.id] || {})).catch(() => setDeci({}))
    fetch(`${props.cfg.datos}?v=${Date.now()}`).then(r => (r.ok ? r.json() : null)).then(setDatos).catch(() => setDatos(null))
    fetch(`/precios_lista.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : [])).then(setPrecios).catch(() => setPrecios([]))
  }, [])
  if (datos === undefined || deci === null) return <div style={{ color: C.mut, fontSize: 13 }}>Cargando…</div>
  // Sin el archivo se muestra la hoja anterior
  return datos ? <HojaGen {...props} cfg={props.cfg} datos={datos} precios={precios} deci={props.cfg.general ? Object.fromEntries(datos.filas.map(f => [`${f[1]}|${f[3]}`, 'entra'])) : deci} /> : props.respaldo
}

function HojaGen({ cfg, datos, precios, deci, BBC, brandColor, shortName, Hd, Card, Dl }) {
  const [zona, setZona] = useState('NACIONAL')
  const [periodo, setPeriodo] = useState('ytd')
  const catalogo = useCatalogo()
  const [industria] = useIndustria()
  const grupo = 'comp' // siempre los que compiten; las referencias salen aparte, al final

  const M = datos.mes
  const H = herramientas(M)
  const { ult, rango, YTD26, YTD25, suma, medir } = H
  const YTD24 = rango(0, M)

  // Orden de columnas de analisis.tsx: [provincia, versión, modelo, marca, meses, franja]
  // Full Size: de Ford solo cuentan F-150 XLT, Lariat y Platinum (sin F-350 ni F-450)
  const filasOk = datos.filas.filter(f => !(cfg.id === 'pfull' && f[1] === 'FORD' && /F-?(350|450)/i.test(f[3])))
  const todasTodo = filasOk
    .filter(f => ['entra', 'ref'].includes(deci[`${f[1]}|${f[3]}`]))
    .map(f => [f[0], UNIR[f[3]] || f[3], f[2], f[1], f[6], f[5], deci[`${f[1]}|${f[3]}`]])
  const todas = grupo === 'comp' ? todasTodo.filter(f => !esRef(f)) : todasTodo
  const refer = todasTodo.filter(esRef)
  // Arriba (De un vistazo) cuenta todo el mercado del segmento, entra, referencia o no entra (lo sin decidir es de otro rango); del BBC hacia abajo solo lo que compite
  const mercadoTodo = filasOk.filter(f => enIndustria(f, industria?.[cfg.id], catalogo)).map(f => [f[0], UNIR[f[3]] || f[3], f[2], f[1], f[6], f[5], deci[`${f[1]}|${f[3]}`]])
  const mercadoDe = z => mercadoTodo.filter(f => enZona(f, z))
  const de = z => todas.filter(f => enZona(f, z))
  const precioDe = (marcaV, version) => precios.find(p => p.marca === marcaV && p.version === version)
  const enFranja = x => x[5] >= FRANJA_MIN && x[5] < FRANJA_MAX

  const marcasDe = (filas, ahora = YTD26, antes = YTD25) => {
    const g = {}
    filas.forEach(f => { (g[f[3]] = g[f[3]] || []).push(f) })
    const t = suma(filas, ahora)
    return Object.entries(g).map(([m, f]) => ({ m, a: suma(f, ahora), b: suma(f, antes), c: suma(f, YTD24) }))
      .filter(x => x.a || x.b).sort((x, y) => y.a - x.a).map((x, i) => ({ ...x, p: i + 1, peso: part(x.a, t) }))
  }
  // Ford se mide aparte
  const medirEscape = (filas, ahora = YTD26, antes = YTD25) => { const e = filas.filter(esEscape); return { a: suma(e, ahora), b: suma(e, antes) } }

  const rangoTxt = 'YTD'
  const mesTxt = MES_LARGO[M - 1], mesAnt = MES_LARGO[(M + 10) % 12]
  const donde = ZONAS.find(x => x[0] === zona)[1]

  // ── 1. Ford ──
  const escapeNac = medirEscape(de('NACIONAL'))

  const fordModelos = (() => {
    const g = {}
    de('NACIONAL').filter(esEscape).forEach(f => { const x = (g[f[2]] = g[f[2]] || { n: f[2], a: 0, vs: new Set() }); x.a += suma([f], YTD26); x.vs.add(f[1]) })
    return Object.values(g).filter(x => x.a > 0).map(x => ({ n: x.n, a: x.a, vs: x.vs, precio: Math.min(...[...x.vs].map(v => precioDe('FORD', v)?.precio).filter(Boolean), Infinity) }))
      .map(x => ({ ...x, precio: Number.isFinite(x.precio) ? x.precio : null, foto: fotoFord(x.n, [...x.vs]) })).sort((x, y) => y.a - x.a)
  })()

  // Bronco: sus versiones son el mismo vehículo con distinto nombre; se muestran como uno solo
  const esPU = ['pdtm', 'pdta', 'pfull'].includes(cfg.id)
  // Pick ups Ford: las versiones con el mismo nombre comercial se juntan (XLT, Lariat, Raptor…)
  const etiquetaPU = ver => {
    const v = ver.toUpperCase(), m = /RANGER/.test(v) ? 'Ranger' : /F-?150/.test(v) ? 'F-150' : /F-?350/.test(v) ? 'F-350' : /F-?450/.test(v) ? 'F-450' : null
    if (!m) return ver
    if (m === 'F-350') return 'F-350'
    if (m === 'F-450') return /AMBULANCIA/.test(v) ? 'F-450 Ambulancia' : 'F-450'
    const t = /RAPTOR/.test(v) ? 'Raptor' : /WILDTRAK/.test(v) ? 'Wildtrak' : /LARIAT/.test(v) ? 'Lariat' : /PLATINUM/.test(v) ? 'Platinum' : /LIMITED/.test(v) ? 'Limited' : /XLT/.test(v) ? 'XLT' : /\bXL\b/.test(v) ? 'XL' : ''
    return `${m} ${t}`.trim()
  }
  const vnom = (marcaV, ver) => (cfg.id === 's100br' && marcaV === 'FORD' ? 'BRONCO BADLANDS' : esPU && marcaV === 'FORD' ? etiquetaPU(ver) : cfg.id === 'pfull' && marcaV === 'CHEVROLET' && /SILVERADO/.test(ver) && /5\.3/.test(ver) ? 'SILVERADO 5.3' : ver)
  // Versiones de Ford: cada una con su precio, sus unidades y su variación
  const fordVers = (() => {
    const g = {}
    de('NACIONAL').filter(esEscape).forEach(f => { const k = vnom('FORD', f[1]); const x = (g[k] = g[k] || { n: k, a: 0, b: 0, ps: [] }); x.a += suma([f], YTD26); x.b += suma([f], YTD25); const pr = precioDe('FORD', f[1])?.precio; if (pr) x.ps.push(pr) })
    return Object.values(g).filter(x => x.a > 0).map(x => ({ ...x, nombre: esPU ? x.n : /ACTIVE/.test(x.n) ? 'Active' : /PLATINUM/.test(x.n) ? 'Platinum' : /ST.?LINE/.test(x.n) ? 'ST Line' : /BADLANDS/.test(x.n) ? 'Badlands' : corto(x.n).replace(/^(BRONCO|EXPEDITION|EXPLORER|EVEREST)\s*/, ''), precio: x.ps.length ? Math.min(...x.ps) : precioDe('FORD', x.n)?.precio })).sort((x, y) => (x.precio || 0) - (y.precio || 0))
  })()

  // ── 2. De un vistazo ──
  const ambitos = ZONAS.map(([k, l]) => { const f = mercadoDe(k); const t = medir(f); const e = medirEscape(de(k)); return { k, l, t: { ...t, fa: e.a, fb: e.b } } })
  const vistazo = ambitos.map(x => ({ n: x.l, 'Segmento 2025': x.t.b, 'Segmento 2026': x.t.a, 'Ford 2025': x.t.fb, 'Ford 2026': x.t.fa }))
  const delta = (campoA, campoB, subir, piso) => ({ x, y, width, height, index }) => {
    const t = ambitos[index]?.t
    if (!t || !t[campoB]) return null
    const v = (t[campoA] / t[campoB] - 1) * 100
    return <text x={x + width / 2} y={Math.min(y - subir, y + height - piso)} textAnchor="middle" fontSize={11} fontWeight={800} fill={t[campoB] >= 20 ? color(v) : C.sub}>{t[campoB] >= 20 ? pct(v) : `${mas(t[campoA] - t[campoB])} un.`}</text>
  }
  const nacT = ambitos[0].t, zonT = ambitos[1].t
  const provsA = ambitos.slice(2).filter(x => x.t.a || x.t.b).sort((x, y) => Math.abs(y.t.a - y.t.b) - Math.abs(x.t.a - x.t.b))
  // Título del segmento entero (no de una zona) y de qué precios de factura está hecho
  const titVistazo = `${cfg.nombre}: la industria ${nacT.a >= nacT.b ? 'crece' : 'cae'} ${pct(nacT.b ? (nacT.a / nacT.b - 1) * 100 : null)} en el país`
  const porPrecio = {}
  mercadoDe('NACIONAL').forEach(x => { porPrecio[x[5]] = (porPrecio[x[5]] || 0) + suma([x], YTD26) })
  const rangos = Object.entries(porPrecio).filter(([, u]) => part(u, nacT.a) >= 1).sort((x, y) => +x[0] - +y[0])
    .map(([k, u]) => `${+k ? `$${k}-${+k + 10}K` : 'menos de $10K'} ${dec(part(u, nacT.a), 0)}%`).join(' · ')
  const gruposVistazo = [{ items: [
    provsA[0] && ['mirar', `${provsA[0].l} es la que más mueve la zona: ${provsA[0].t.a >= provsA[0].t.b ? 'suma' : 'resta'} ${num(Math.abs(provsA[0].t.a - provsA[0].t.b))} unidades (${num(provsA[0].t.b)} → ${num(provsA[0].t.a)}).`],
    nacT.a && ['mercado', `Ford pesa ${dec(part(nacT.fa, nacT.a))}% del segmento en el país; en 2025 pesaba ${dec(part(nacT.fb, nacT.b))}%.`],
  ].filter(Boolean) }]

  const base = de(zona)
  const baseRango = base
  const marcasAno = marcasDe(base)
  const colorDe = m => (m === 'FORD' ? '#133A7C' : PALETA[Math.max(0, marcasAno.filter(x => x.m !== 'FORD').findIndex(x => x.m === m)) % PALETA.length])

  // ── 3. Burbujas: precio de lista por versión exacta ──
  const verAno = {}
  base.forEach(f => {
    const k = `${f[3]}|${f[1]}`
    verAno[k] = verAno[k] || { marca: f[3], version: f[1], a: 0, b: 0, franjas: {} }
    verAno[k].a += suma([f], YTD26); verAno[k].b += suma([f], YTD25)
    verAno[k].franjas[f[5]] = (verAno[k].franjas[f[5]] || 0) + suma([f], YTD26)
  })
  const versiones = Object.values(verAno).filter(x => x.a || x.b).sort((x, y) => y.a - x.a)
  const conPrecio = versiones.filter(v => v.a > 0 && precioDe(v.marca, v.version))
  const sinPrecio = versiones.filter(v => v.a > 0 && !precioDe(v.marca, v.version))
  const porMarca = {}
  conPrecio.forEach(v => {
    const arr = (porMarca[v.marca] = porMarca[v.marca] || []), nm = corto(vnom(v.marca, v.version)), pr = precioDe(v.marca, v.version).precio, ex = arr.find(x => x.name === nm)
    if (ex) { ex.vol += v.a; ex.price = Math.min(ex.price, pr) } else arr.push({ name: nm, price: pr, vol: v.a })
  })
  const burbujas = Object.entries(porMarca).map(([m, models]) => {
    const info = marcasAno.find(x => x.m === m)
    return { brand: shortName(m), models, totalVol: info?.a || 0, ms: info?.peso || 0, color: colorDe(m) }
  }).sort((a, b) => (a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol))
  const enBurbujas = conPrecio.reduce((t, v) => t + v.a, 0)
  // Referencia: solo se dibuja en el BBC, en gris; no cuenta en VOL, MS ni en el análisis
  const verRef = {}
  refer.filter(x => enZona(x, zona)).forEach(x => {
    const k = `${x[3]}|${x[1]}`
    verRef[k] = verRef[k] || { marca: x[3], version: x[1], a: 0 }
    verRef[k].a += suma([x], YTD26)
  })
  const burbujasBBC = burbujas.map(b => ({ ...b, models: [...b.models] }))
  Object.values(verRef).filter(v => v.a > 0 && precioDe(v.marca, v.version)).forEach(v => {
    let b = burbujasBBC.find(y => y.brand === shortName(v.marca))
    if (!b) { b = { brand: shortName(v.marca), models: [], totalVol: 0, ms: 0, color: '#94A3B8', soloRef: true }; burbujasBBC.push(b) }
    if (b.soloRef) b.totalVol += v.a
    b.models.push({ name: corto(v.version), price: precioDe(v.marca, v.version).precio, vol: v.a, gris: true })
  })
  const hayGris = burbujasBBC.some(b => b.models.some(m => m.gris))
  const porValidar = conPrecio.filter(v => precioDe(v.marca, v.version).estado !== 'ok')

  // Franja de 10 mil donde se junta la competencia: la que reúne más versiones (desempata por unidades)
  const todosM = burbujas.flatMap(b => b.models)
  const ventanas = []
  for (let k = cfg.v0; k <= cfg.v1; k += 5000) {
    const dentro = todosM.filter(m => m.price >= k && m.price < k + cfg.ventana)
    ventanas.push({ k, n: dentro.length, vol: dentro.reduce((t, m) => t + m.vol, 0) })
  }
  const mejorV = ventanas.filter(v => v.n).sort((x, y) => y.n - x.n || y.vol - x.vol)[0]
  const mejor = mejorV ? [mejorV.k, mejorV.vol] : null
  const todasBurb = burbujas.flatMap(b => b.models.map(m => ({ ...m, brand: b.brand })))
  const topBurb = [...todasBurb].sort((x, y) => y.vol - x.vol)[0]
  const fordBurb = todasBurb.find(m => m.brand === 'FORD')
  const kmil = v => `$${num(v / 1000)} mil`
  const titBurb = mejor ? `La competencia se junta entre ${kmil(+mejor[0])} y ${kmil(+mejor[0] + cfg.ventana)}` : 'Competencia por precio'
  const gruposBurb = [{ items: [
    mejor && ['mercado', `Esa franja de precio de lista reúne ${num(mejorV.n)} de las ${num(todosM.length)} versiones con precio y el ${dec(part(mejor[1], enBurbujas), 0)}% de sus unidades.`],
    topBurb && ['mirar', `${marca(topBurb.brand)} ${topBurb.name} es la versión que más vende (${num(topBurb.vol)}) y su lista es $${num(topBurb.price)}.`],
    fordBurb && topBurb && fordBurb !== topBurb && ['ford', `La ${fordBurb.name} (lista $${num(fordBurb.price)}) está ${mejor && fordBurb.price >= +mejor[0] && fordBurb.price < +mejor[0] + cfg.ventana ? 'dentro' : 'fuera'} de esa franja y vende ${num(fordBurb.vol)}.`],
    sinPrecio.length > 0 && ['ojo', `Faltan precios de lista de ${num(sinPrecio.length)} versiones (${num(sinPrecio.reduce((t, x) => t + x.a, 0))} unidades); no salen en las burbujas.`],
    porValidar.length > 0 && ['ojo', `${num(porValidar.length)} precios cargados siguen por validar.`],
  ].filter(Boolean) }]

  // ── 4. Marcas: doble clic por periodo ──
  const P = {
    ytd: { texto: `${rangoTxt} 2026 vs 2025`, antesL: '2025', ahoraL: '2026', ahora: YTD26, antes: YTD25 },
    mes: { texto: `${mesTxt} vs ${mesAnt}`, antesL: MES[(M + 10) % 12], ahoraL: MES[M - 1], ahora: [ult], antes: [ult - 1] },
    tri: { texto: `${MES[(M + 9) % 12]}–${MES[M - 1]} vs ${MES[(M + 6) % 12]}–${MES[(M + 8) % 12]}`, antesL: `${MES[(M + 6) % 12]}–${MES[(M + 8) % 12]}`, ahoraL: `${MES[(M + 9) % 12]}–${MES[M - 1]}`, ahora: rango(ult - 2, 3), antes: rango(ult - 5, 3) },
  }[periodo]
  const marcas = marcasDe(base, P.ahora, P.antes)
  const total = medir(baseRango, P.ahora, P.antes)
  const cambios = marcas.filter(x => x.m !== 'FORD').sort((x, y) => (y.a - y.b) - (x.a - x.b))
  const sube = cambios[0] && cambios[0].a > cambios[0].b ? cambios[0] : null
  const baja = cambios.length && cambios[cambios.length - 1].a < cambios[cambios.length - 1].b ? cambios[cambios.length - 1] : null
  const titMarcas = sube && baja ? `${marca(sube.m)} es quien más suma y ${marca(baja.m)} quien más cede`
    : sube ? `${marca(sube.m)} es quien más suma` : baja ? `${marca(baja.m)} es quien más cede` : 'El segmento casi no se mueve'
  const grupos = [{ items: [
    total.a + total.b > 0 && ['mercado', `El segmento ${total.a > total.b ? 'sube' : total.a < total.b ? 'baja' : 'se mantiene'} (${num(total.b)} → ${num(total.a)}).`],
    sube && ['mirar', `${marca(sube.m)} pone ${num(sube.a - sube.b)} unidades más y queda con ${dec(sube.peso, 0)}% del segmento.`],
    baja && ['mirar', `${marca(baja.m)} entrega ${num(baja.b - baja.a)} unidades menos.`],
  ].filter(Boolean) }]
  const marcasGraf = [...marcas.slice(0, 10), ...marcas.slice(10).filter(x => x.m === 'FORD')]
  const barras = marcasGraf.map(x => ({ n: marca(x.m), [P.antesL]: x.b, [P.ahoraL]: x.a }))
  const deltaMarca = ({ x, y, width, index }) => {
    const m = marcasGraf[index]
    if (!m || m.b < 10) return null
    const v = (m.a / m.b - 1) * 100
    return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={12} fontWeight={800} fill={color(v)}>{pct(v)}</text>
  }
  const versionesDe = m => {
    const g = {}
    base.filter(f => f[3] === m).forEach(f => {
      const k = vnom(f[3], f[1]); const x = (g[k] = g[k] || { n: k, c: 0, b: 0, a: 0 })
      x.c += suma([f], YTD24); x.b += suma([f], P.antes); x.a += suma([f], P.ahora)
    })
    return Object.values(g).filter(x => x.a || x.b).sort((x, y) => y.a - x.a || y.b - x.b).slice(0, 8)
  }

  const refReg = (() => {
    const g = {}
    refer.filter(f => enZona(f, zona)).forEach(f => { const x = (g[f[1]] = g[f[1]] || { m: f[3], n: f[1], a: 0, b: 0 }); x.a += suma([f], P.ahora); x.b += suma([f], P.antes) })
    return Object.values(g).filter(x => x.a || x.b).sort((x, y) => y.a - x.a)
  })()

  const franjaTxt = fr => Object.entries(fr).filter(([, v]) => v > 0).sort((x, y) => +x[0] - +y[0]).map(([k, v]) => `${k}–${+k + 5}K (${num(v)})`).join(' · ')

  // ── Titulares (siguen el selector de zona; la cabecera es nacional) ──
  const segV = nacT.b ? (nacT.a / nacT.b - 1) * 100 : 0
  const escV = escapeNac.b ? (escapeNac.a / escapeNac.b - 1) * 100 : 0
  const accion = escV >= 0 ? 'sube' : 'cae'
  const titulo = escapeNac.b === 0 ? `Ford vende ${num(escapeNac.a)} unidades en un segmento que ${segV >= 0 ? 'sube' : 'baja'} ${dec(Math.abs(segV))}%`
    : `Ford ${accion} ${dec(Math.abs(escV), escapeNac.b >= 20 ? 0 : 1)}%${escapeNac.b >= 20 ? '' : ` (de ${num(escapeNac.b)} a ${num(escapeNac.a)} unidades)`} en un segmento que ${segV >= 0 ? 'sube' : 'baja'} ${dec(Math.abs(segV))}%`
  const selT = ambitos.find(x => x.k === zona).t
  const enAmb = zona === 'NACIONAL' ? '' : zona === 'ZONA ORGU' ? ' en la Zona Orgu' : ` en ${donde}`
  const selV = selT.b ? (selT.a / selT.b - 1) * 100 : 0
  const escSel = selT.fb ? (selT.fa / selT.fb - 1) * 100 : 0
  const titSeg = selT.fb >= 20 ? `La Escape ${escSel >= 0 ? 'sube' : 'cae'} ${dec(Math.abs(escSel), 0)}% en un segmento que ${selV >= 0 ? 'sube' : 'baja'} ${dec(Math.abs(selV))}%${enAmb}`
    : `La Escape pasa de ${num(selT.fb)} a ${num(selT.fa)} unidades en un segmento que ${selV >= 0 ? 'sube' : 'baja'} ${dec(Math.abs(selV))}%${enAmb}`
  const titComp = mejor ? `La competencia se junta entre ${kmil(+mejor[0])} y ${kmil(+mejor[0] + cfg.ventana)}${enAmb}` : `Competencia por precio${enAmb}`
  const lineaComp = topBurb ? `${marca(topBurb.brand)} ${topBurb.name} es la versión que más vende (${num(topBurb.vol)}) con lista de $${num(topBurb.price)}.${fordBurb && fordBurb !== topBurb ? ` La Escape (lista $${num(fordBurb.price)}) vende ${num(fordBurb.vol)}.` : ''}` : ''
  const visibles = marcas.slice(0, 5)
  const fordM = marcas.find(x => x.m === 'FORD')
  if (fordM && fordM.p > 5) visibles.push(fordM)
  const resto = marcas.filter(x => !visibles.includes(x))

  const Titulo = ({ n, titulo, sub }) => <div style={{ margin: '30px 0 12px' }}>
    <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }}>{n}</div>
    <h2 style={{ fontSize: 22, color: C.txt, margin: '4px 0 0', lineHeight: 1.3 }}>{titulo}</h2>
    {sub && <p style={{ fontSize: 15, color: C.sub, margin: '6px 0 0', lineHeight: 1.5 }}>{sub}</p>}
  </div>
  const caja = { background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 14, overflowX: 'auto' }

  return <div>
    <Hd tag={cfg.tag} title={cfg.titulo} />
    <Card s={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 28px', marginBottom: 8 }}>
      {(cfg.id === 'pfull' || fordModelos[0]?.foto) && <img src={`/images/${cfg.id === 'pfull' ? 'f150full' : fordModelos[0].foto}.png`} alt={fordModelos[0].n} style={{ height: cfg.id === 'pfull' ? 130 : 90, objectFit: 'contain', flexShrink: 0 }} />}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.txt }}>{({ h40: 'Escape ST Line', s5070: 'Everest', s70100: 'Explorer', s100br: 'Bronco Badlands', s100ex: 'Expedition Platinum', pdtm: 'Ranger XL', pdta: 'Ranger XLT', pfull: 'Ford F-150' }[cfg.id]) || fordModelos.map(x => x.n).join(' · ') || `Ford en ${cfg.nombre}`}</div>
        <div style={{ fontSize: 13, color: '#3B82F6', fontWeight: 600 }}>{fordVers.length > 1 ? 'Versiones' : fordModelos[0]?.precio ? `$${num(fordModelos[0].precio)}` : ''}{cfg.id === 'h40' ? ' · Híbrido' : ''}</div>
      </div>
      {fordVers.length > 1 && <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
        {fordVers.map(v => <div key={v.n} style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, color: C.sub, fontWeight: 700 }}>{v.nombre}</div>
          <div style={{ fontSize: 12, color: '#3B82F6', fontWeight: 600 }}>{v.precio ? `desde $${num(v.precio)}` : 'sin precio'}</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: C.navy, lineHeight: 1.1 }}>{num(v.a)}</div>
          {v.b >= 5 && <div style={{ marginTop: 4 }}><Dl a={v.a} b={v.b} /></div>}
        </div>)}
      </div>}
      <div style={{ textAlign: 'right', flexShrink: 0, ...(fordVers.length > 1 ? { borderLeft: `1px solid ${C.brd}`, paddingLeft: 24 } : {}) }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{num(escapeNac.a)}</div>
        <div style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>un. YTD</div>
        {escapeNac.b > 0 && <div style={{ marginTop: 6 }}><Dl a={escapeNac.a} b={escapeNac.b} /></div>}
      </div>
    </Card>

    <Titulo n="1 · El segmento · Nacional" titulo={titulo} />
    <Tarjeta pregunta="De un vistazo" titulo={`Segmento y Ford · ${rangoTxt} 2026 vs 2025`}>
      <MasFiltros>Industria: {textoIndustria(industria?.[cfg.id], datos)}. {num(nacT.a)} unidades en 2026. Por precio de factura: {rangos}.</MasFiltros>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={vistazo} barSize={22} margin={{ top: 24, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.brd} vertical={false} />
          <XAxis dataKey="n" interval={0} tick={{ fontSize: 12, fontWeight: 700, fill: C.txt }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: C.mut }} tickFormatter={num} axisLine={false} tickLine={false} />
          <Tooltip formatter={v => num(v)} contentStyle={{ borderRadius: 12 }} />
          <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Segmento 2025" fill="#CBD5E1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="Segmento 2026" fill="#3B82F6" radius={[6, 6, 0, 0]} minPointSize={2} isAnimationActive={false}>
            <LabelList content={delta('a', 'b', 6, 26)} />
          </Bar>
          {[['Ford 2025', '#8FA3C8'], ['Ford 2026', C.navy]].map(([k, col]) => <Bar key={k} dataKey={k} fill={col} radius={[6, 6, 0, 0]} minPointSize={2} isAnimationActive={false}>
            <LabelList dataKey={k} position="top" formatter={v => (v ? num(v) : '')} style={{ fontSize: 11, fontWeight: 800, fill: k === 'Ford 2026' ? C.navy : C.mut }} />
            {k === 'Ford 2026' && <LabelList content={delta('fa', 'fb', 20, 44)} />}
          </Bar>)}
        </BarChart>
      </ResponsiveContainer>
    </Tarjeta>
    <Tarjeta pregunta="Detalle" titulo="Segmento y Ford · Nacional y Zona Orgu">
      <Tabla columnas={['', 'Segmento 2025', 'Segmento 2026', 'Var.', 'Ford 2025', 'Ford 2026', 'Var. Ford']}
        filas={ambitos.map(p => ({ destacada: p.k === 'NACIONAL' || p.k === 'ZONA ORGU', celdas: [p.l, num(p.t.b), num(p.t.a), celdaVar(p.t.a, p.t.b), num(p.t.fb), num(p.t.fa), celdaVar(p.t.fa, p.t.fb)] }))} />
    </Tarjeta>


    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '14px 0 4px', position: 'sticky', top: 96, zIndex: 40, background: '#F0F4F8' }}>
      {ZONAS.map(([k, l]) => <Chip key={k} activo={zona === k} onClick={() => setZona(k)}>{l}</Chip>)}
    </div>

    <Titulo n={`2 · Competencia por precio de lista · ${donde}`} titulo={titComp} />
    {burbujasBBC.length > 0 && <>
      <BBC brands={burbujasBBC} hotMin={mejor ? +mejor[0] : undefined} hotSpan={cfg.ventana} scopeLabel={donde} />
      <div style={{ fontSize: 12, color: C.mut, margin: '-12px 0 20px' }}>YTD. Las burbujas muestran solo versiones con precio de lista cargado: {num(enBurbujas)} de {num(versiones.reduce((t, v) => t + v.a, 0))} unidades.{sinPrecio.length > 0 ? ` Faltan precios de ${num(sinPrecio.length)} versiones.` : ''}{porValidar.length > 0 ? ` ${num(porValidar.length)} precios siguen por validar.` : ''}</div>
    </>}

    <Titulo n={`3 · Marcas · ${donde} · ${P.texto}`} titulo={titMarcas} />
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
      {[['ytd', 'Acumulado'], ['mes', 'Último mes'], ['tri', 'Últimos 3 meses']].map(([k, l]) => <Chip key={k} activo={periodo === k} onClick={() => setPeriodo(k)}>{l}</Chip>)}
    </div>
    <div style={caja}>
      <Ranking key={zona + periodo + 'top'} filas={visibles} versiones={versionesDe} antesL={P.antesL} ahoraL={P.ahoraL} con2024={false} />
    </div>
    {resto.length > 0 && <Plegable titulo="Ver las demás marcas">
      <Ranking key={zona + periodo + 'resto'} filas={resto} versiones={versionesDe} antesL={P.antesL} ahoraL={P.ahoraL} con2024={false} />
    </Plegable>}
    {refReg.length > 0 && <Plegable titulo="Referencia: no compiten con Ford">
      <Tabla columnas={['Modelo', P.antesL, P.ahoraL, 'Var %']}
        filas={refReg.map(x => ({ celdas: [`${marca(x.m)} ${corto(x.n)}`, num(x.b), num(x.a), celdaVar(x.a, x.b, 10)] }))} />
    </Plegable>}
  </div>
}

// Bloque plegable (cerrado al inicio)
function Plegable({ titulo, children }) {
  const [ab, setAb] = useState(false)
  return <div style={{ background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: '14px 20px', marginBottom: 14, overflowX: 'auto' }}>
    <button aria-expanded={ab} onClick={() => setAb(!ab)} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontSize: 13, fontWeight: 700, color: C.navy }}>{ab ? '−' : '+'} {titulo}</button>
    {ab && <div style={{ marginTop: 14 }}>{children}</div>}
  </div>
}

// "+" discreto en la esquina del gráfico: abre los filtros del segmento (referencia)
function MasFiltros({ children }) {
  const [ab, setAb] = useState(false)
  return <>
    <button aria-expanded={ab} aria-label="Filtros del segmento" title="Filtros del segmento" onClick={() => setAb(!ab)} style={{ position: 'absolute', top: 12, right: 16, border: 'none', background: 'none', cursor: 'pointer', fontSize: 16, lineHeight: 1, color: C.mut, opacity: 0.6, padding: 4 }}>{ab ? '−' : '+'}</button>
    {ab && <div style={{ fontSize: 11, color: C.mut, margin: '-8px 0 10px', lineHeight: 1.5 }}>{children}</div>}
  </>
}
