// @ts-nocheck
'use client'
import { Fragment, useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import { herramientas, juntar, marca } from './analisis'

/* SUV Segmentos (nuevo). Todo sale de /suv_mensual.json:
   filas = [provincia, segmento, modelo, marca, [unidades por mes desde ene-2024]] */

const C = { night: '#081534', navy: '#133A7C', sky: '#47A8E5', w: '#FFF', bg: '#F0F4F8', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#047857', dn: '#B91C1C' }
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const ZONAS = [['NAC', 'Nacional'], ['ZONA', 'Zona Orgu'], ['PICHINCHA', 'Pichincha'], ['GUAYAS', 'Guayas'], ['MANABÍ', 'Manabí'], ['EL ORO', 'El Oro']]
// Provincias con muy pocas ventas Ford: siempre en unidades, sin semáforos de porcentaje
const CHICAS = ['MANABÍ', 'EL ORO']
const SEGS = [['B SUV', 'BSUV', '#47A8E5'], ['C SUV', 'Compact', '#133A7C'], ['D SUV', 'Midsize', '#2A6BAC'], ['E SUV', 'Full Size', '#F59E0B'], ['PREMIUM SUV', 'Premium', '#94A3B8']]

const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const signo = v => (v > 0 ? '+' : v < 0 ? '−' : '')
const mas = v => `${signo(v)}${num(Math.abs(v))}`
const pct = (a, b, d = 1) => `${signo(a - b)}${dec(Math.abs((a / b - 1) * 100), d)}%`
const part = (f, t) => (t ? (f / t) * 100 : 0)
const col = v => (Math.abs(v) < 0.0001 ? C.mut : v > 0 ? C.up : C.dn)
const may = t => t[0].toUpperCase() + t.slice(1)
const unid = v => `${num(Math.abs(v))} ${Math.abs(v) === 1 ? 'unidad' : 'unidades'}`
const enZona = (f, z) => (z === 'NAC' ? true : z === 'ZONA' ? PROVS.includes(f[0]) : f[0] === z)
const modeloTxt = m => m.toLowerCase().split(' ').map(may).join(' ')

const caja = { background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 14, overflowX: 'auto' }
const th = { textAlign: 'right', fontSize: 11, color: C.mut, textTransform: 'uppercase', padding: '8px 10px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 14, color: C.txt, padding: '10px', borderBottom: `1px solid ${C.brd}` }

const Titulo = ({ n, titulo, sub }) => <div style={{ margin: '30px 0 12px' }}>
  <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }}>{n}</div>
  <h2 style={{ fontSize: 22, color: C.txt, margin: '4px 0 0', lineHeight: 1.3 }}>{titulo}</h2>
  {sub && <p style={{ fontSize: 15, color: C.sub, margin: '6px 0 0', lineHeight: 1.5 }}>{sub}</p>}
</div>

const Plegable = ({ titulo, children }) => {
  const [abierto, setAbierto] = useState(false)
  return <div style={{ ...caja, padding: '14px 20px' }}>
    <button aria-expanded={abierto} onClick={() => setAbierto(!abierto)} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontSize: 13, fontWeight: 700, color: C.navy }}>{abierto ? '−' : '+'} {titulo}</button>
    {abierto && <div style={{ marginTop: 14 }}>{children}</div>}
  </div>
}

const Tabla = ({ columnas, filas }) => <table style={{ width: '100%', borderCollapse: 'collapse' }}>
  <thead><tr>{columnas.map((c, i) => <th key={i} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
  <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={{ ...td, textAlign: j ? 'right' : 'left' }}>{c}</td>)}</tr>)}</tbody>
</table>

const Chip = ({ activo, onClick, children }) => <button aria-pressed={activo} onClick={onClick} style={{ border: `1px solid ${activo ? C.navy : C.brd}`, background: activo ? C.navy : C.w, color: activo ? C.w : C.sub, borderRadius: 99, padding: '7px 15px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{children}</button>

// Todas las marcas; cada una se abre para ver sus modelos
const TodasMarcas = ({ filas, modelos }) => {
  const [abiertas, setAbiertas] = useState({})
  return <table style={{ width: '100%', borderCollapse: 'collapse' }}>
    <thead><tr>{['Marca y modelo', '2025', '2026', 'Cambio', 'Participación'].map((c, i) => <th key={c} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
    <tbody>{filas.map(x => <Fragment key={x.m}>
      <tr style={{ background: x.m === 'FORD' ? '#EFF6FF' : undefined }}>
        <td style={{ ...td, textAlign: 'left', fontWeight: 700 }}><button aria-expanded={!!abiertas[x.m]} onClick={() => setAbiertas({ ...abiertas, [x.m]: !abiertas[x.m] })} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: C.txt }}><span style={{ display: 'inline-block', width: 16, color: C.navy }}>{abiertas[x.m] ? '▾' : '▸'}</span>{x.p}. {marca(x.m)}</button></td>
        <td style={td}>{num(x.b)}</td><td style={{ ...td, fontWeight: 800 }}>{num(x.a)}</td>
        <td style={{ ...td, color: col(x.a - x.b) }}>{x.b >= 100 ? pct(x.a, x.b) : `${mas(x.a - x.b) || '0'} un.`}</td>
        <td style={td}>{dec(x.peso)}%</td>
      </tr>
      {abiertas[x.m] && modelos(x.m).map(m => <tr key={m.n} style={{ background: '#F8FAFC' }}>
        <td style={{ ...td, textAlign: 'left', fontSize: 12, color: C.sub, paddingLeft: 30 }}>{modeloTxt(m.n)}</td>
        <td style={{ ...td, fontSize: 12 }}>{num(m.b)}</td><td style={{ ...td, fontSize: 12 }}>{num(m.a)}</td>
        <td style={{ ...td, fontSize: 12, color: col(m.a - m.b) }}>{m.b >= 100 ? pct(m.a, m.b) : `${mas(m.a - m.b) || '0'} un.`}</td><td style={td} />
      </tr>)}
    </Fragment>)}</tbody>
  </table>
}

export default function SuvSegmentosNuevo() {
  const [datos, setDatos] = useState(undefined)
  useEffect(() => { fetch(`/suv_mensual.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : null)).then(setDatos).catch(() => setDatos(null)) }, [])
  if (datos === undefined) return <div style={{ color: C.mut, fontSize: 13 }}>Cargando…</div>
  if (!datos) return <div style={{ color: C.mut, fontSize: 13 }}>No se pudo cargar la información.</div>
  return <Hoja datos={datos} />
}

function Hoja({ datos }) {
  const [zona, setZona] = useState('NAC')
  const [segComp, setSegComp] = useState('C SUV')
  const [abSeg, setAbSeg] = useState({})

  const M = datos.mes
  const { rango, suma, ford } = herramientas(M)
  const A24 = rango(0, M), A25 = rango(12, M), A26 = rango(24, M)
  const iMes = 24 + M - 1
  const mes = MES[M - 1], mesAnt = MES[(M + 10) % 12], periodo = 'YTD'
  const de = z => datos.filas.filter(f => enZona(f, z))
  const delSeg = (l, k) => l.filter(f => f[1] === k)
  const medir = l => {
    const a = suma(l, A26), b = suma(l, A25), fa = suma(ford(l), A26), fb = suma(ford(l), A25)
    return { a, b, fa, fb, ms: part(fa, a), msAnt: part(fb, b) }
  }

  // ── Encabezado: siempre nacional ──
  const pais = medir(de('NAC'))
  const vMkt = (pais.a / pais.b - 1) * 100, vFord = (pais.fa / pais.fb - 1) * 100
  const fNac = ford(de('NAC')), modsNac = {}
  fNac.forEach(f => { const x = (modsNac[f[2]] = modsNac[f[2]] || { n: f[2], a: 0, b: 0 }); x.a += suma([f], A26); x.b += suma([f], A25) })
  const tope = Object.values(modsNac).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0]
  const depende = tope && tope.a > 0 && pais.fa - tope.a < pais.fb
  const sinTope = depende ? (pais.fa - tope.a) / pais.fb - 1 : 0
  const vacios = SEGS.filter(([k]) => !suma(ford(delSeg(de('NAC'), k)), A26) && !suma(ford(delSeg(de('NAC'), k)), A25) && suma(delSeg(de('NAC'), k), A26))
  const pesoVacios = part(vacios.reduce((t, [k]) => t + suma(delSeg(de('NAC'), k), A26), 0), pais.a)
  const titulo = vMkt > 0 && vFord > vMkt ? `El mercado SUV crece ${dec(vMkt)}%; Ford crece ${dec(vFord)}%${depende ? `, pero depende de ${modeloTxt(tope.n)}` : ''}`
    : `El mercado SUV ${vMkt >= 0 ? 'crece' : 'cae'} ${dec(Math.abs(vMkt))}%; Ford ${vFord >= 0 ? 'crece' : 'cae'} ${dec(Math.abs(vFord))}%${depende ? `, pero depende de ${modeloTxt(tope.n)}` : ''}`
  const subTitulo = vacios.length ? `Ford no participa en ${juntar(vacios.map(x => x[1]))}, que representan ${dec(pesoVacios)}% del mercado SUV.` : ''

  const base = de(zona), sel = medir(base), chica = sel.fa < 100
  const nombreZona = ZONAS.find(z => z[0] === zona)[1]
  const enAmbito = zona === 'NAC' ? '' : zona === 'ZONA' ? ' en la Zona Orgu' : ` en ${nombreZona}`
  const segs = SEGS.map(([k, l, color]) => {
    const x = medir(delSeg(base, k))
    return { k, l, color, ...x, a24: suma(delSeg(base, k), A24), peso: part(x.a, sel.a), aporte: sel.a > sel.b ? part(x.a - x.b, sel.a - sel.b) : null }
  })

  // ── 1. Mercado: cuánto creció cada segmento frente al año anterior ──
  const crece = x => x.b >= 100
  const conPct = segs.filter(crece).sort((x, y) => (y.a / y.b) - (x.a / x.b))
  const lider = conPct[0]
  const top2 = [...segs].sort((x, y) => (y.a - y.b) - (x.a - x.b)).slice(0, 2)
  const aporte2 = sel.a > sel.b ? part(top2[0].a - top2[0].b + top2[1].a - top2[1].b, sel.a - sel.b) : 0
  const titMkt = sel.a > sel.b ? `El mercado SUV crece ${dec((sel.a / sel.b - 1) * 100)}%${enAmbito}${lider ? `; ${lider.l} es el que más sube` : ''}`
    : `El mercado SUV ${sel.a < sel.b ? 'cae' : 'se mantiene'}${enAmbito}`
  const subMkt = sel.a > sel.b ? `${top2[0].l} y ${top2[1].l} ponen el ${dec(aporte2, 0)}% del crecimiento en unidades.` : ''
  const maxPct = Math.max(...segs.filter(crece).map(x => Math.abs((x.a / x.b - 1) * 100)), 1)

  // ── 2. Ford ──
  // Solo se califica un segmento con base suficiente: 100 unidades Ford el año anterior y provincia con volumen
  const califica = x => !chica && x.fb >= 20
  const delta = x => x.ms - x.msAnt
  const calificados = segs.filter(califica)
  const gana = calificados.filter(x => delta(x) > 0.05)
  const pierde = calificados.filter(x => delta(x) < -0.05).sort((x, y) => delta(x) - delta(y))
  const motor = [...calificados].filter(x => x.fa > x.fb).sort((x, y) => (y.fa - y.fb) - (x.fa - x.fb))[0]
  const ausentes = segs.filter(x => !x.fa && !x.fb && x.a).sort((x, y) => y.a - x.a)
  const soloUno = gana.length === 1 && !segs.some(x => x !== gana[0] && x.fa && delta(x) > 0.05)
  const titFord = !calificados.length ? `Ford ${sel.fa >= sel.fb ? 'suma' : 'resta'} ${unid(sel.fa - sel.fb)} SUV${enAmbito}: de ${num(sel.fb)} a ${num(sel.fa)}`
    : gana.length && pierde.length ? `Ford gana participación ${soloUno ? 'solamente ' : ''}en ${juntar(gana.map(x => x.l))}; ${pierde[0].l} es la principal pérdida${enAmbito}`
    : gana.length ? `Ford gana participación en ${juntar(gana.map(x => x.l))}${enAmbito}`
    : pierde.length ? `${pierde[0].l} es la principal pérdida de participación de Ford${enAmbito}`
    : `Ford mantiene su participación en SUV${enAmbito}`
  const modsZ = {}
  ford(base).forEach(f => { const x = (modsZ[f[2]] = modsZ[f[2]] || { n: f[2], a: 0, b: 0 }); x.a += suma([f], A26); x.b += suma([f], A25) })
  const topeZ = Object.values(modsZ).sort((x, y) => (y.a - y.b) - (x.a - x.b))[0]
  const dependeZ = topeZ && topeZ.a > 0 && sel.fa - topeZ.a < sel.fb
  const subFord = `Ford pasa de ${num(sel.fb)} a ${num(sel.fa)} unidades`
    + (chica ? '.' : ` y su participación ${sel.ms >= sel.msAnt ? 'sube' : 'baja'} de ${dec(sel.msAnt, 2)}% a ${dec(sel.ms, 2)}%.`)
    + (dependeZ ? ` ${modeloTxt(topeZ.n)} aporta ${num(topeZ.a)} unidades; sin ese modelo, Ford caería ${dec(Math.abs((sel.fa - topeZ.a) / sel.fb - 1) * 100, 0)}%.` : '')
  const lectura = x => {
    if (!x.fa && !x.fb) return ausentes[0] && x.k === ausentes[0].k ? ['Mayor espacio sin presencia', C.navy] : [x.peso < 5 ? 'Espacio pequeño sin presencia' : 'Sin presencia', C.mut]
    if (!califica(x)) return ['Base reducida', C.mut]
    if (pierde[0] && x.k === pierde[0].k) return ['Alerta principal', C.dn]
    if (motor && x.k === motor.k) return ['Principal motor', C.up]
    if (delta(x) < -0.05) return x.fa >= x.fb ? ['Crece menos que el mercado', '#B45309'] : ['Cae', C.dn]
    return delta(x) > 0.05 ? ['Gana participación', C.up] : ['Se mantiene', C.mut]
  }
  const modelosFord = k => {
    const g = {}
    ford(delSeg(base, k)).forEach(f => { const x = (g[f[2]] = g[f[2]] || { n: f[2], b: 0, a: 0 }); x.b += suma([f], A25); x.a += suma([f], A26) })
    return Object.values(g).filter(x => x.a || x.b).sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b))
  }
  const compact = modelosFord('C SUV')
  const nt = compact.find(x => x.n === 'NEW TERRITORY'), esc = compact.find(x => x.n === 'ESCAPE')
  const sCompact = segs.find(x => x.k === 'C SUV')
  const notaNt = nt && nt.a ? `En Compact, New Territory aporta ${num(nt.a)} de las ${num(sCompact.fa)} unidades${esc && esc.a < esc.b ? `; Escape baja de ${num(esc.b)} a ${num(esc.a)}` : ''}.` : ''

  // ── 3. Competencia ──
  const marcas = (() => {
    const g = {}
    delSeg(base, segComp).forEach(f => { (g[f[3]] = g[f[3]] || []).push(f) })
    const t = suma(delSeg(base, segComp), A26)
    return Object.entries(g).map(([m, f]) => ({ m, a: suma(f, A26), b: suma(f, A25) })).filter(x => x.a || x.b)
      .sort((x, y) => y.a - x.a).map((x, i) => ({ ...x, p: i + 1, peso: part(x.a, t) }))
  })()
  const sComp = segs.find(x => x.k === segComp)
  const fordComp = marcas.find(x => x.m === 'FORD' && x.a)
  const visibles = marcas.slice(0, 5)
  if (fordComp && fordComp.p > 5) visibles.push(fordComp)
  const titComp = !marcas.length ? `Sin ventas en ${sComp.l}${enAmbito}`
    : !fordComp ? `Ford no vende en ${sComp.l}; lidera ${marca(marcas[0].m)}${enAmbito}`
    : fordComp.p === 1 ? `Ford lidera ${sComp.l}${enAmbito}`
    : `Ford es la marca ${fordComp.p} en ${sComp.l}${enAmbito}; lidera ${marca(marcas[0].m)}`
  const modelosDe = m => {
    const g = {}
    delSeg(base, segComp).filter(f => f[3] === m).forEach(f => { const x = (g[f[2]] = g[f[2]] || { n: f[2], b: 0, a: 0 }); x.b += suma([f], A25); x.a += suma([f], A26) })
    return Object.values(g).filter(x => x.a || x.b).sort((x, y) => y.a - x.a)
  }
  const explica = modelosFord(segComp).slice(0, 2)

  // ── 4. El último mes ──
  const enMes = (l, i) => suma(l, [i])
  const hoy = enMes(ford(base), iMes), antes = enMes(ford(base), iMes - 1), hace = enMes(ford(base), iMes - 12)
  const msHoy = part(hoy, enMes(base, iMes)), msAntes = part(antes, enMes(base, iMes - 1))
  const interanual = hoy === hace ? 'las mismas que'
    : !chica && hace >= 20 ? `${dec(Math.abs((hoy / hace - 1) * 100), 0)}% ${hoy < hace ? 'menos' : 'más'} que las ${num(hace)} unidades de`
    : `${unid(hoy - hace)} ${hoy < hace ? 'menos' : 'más'} que en`
  const titMes = hoy === 0 ? `En ${mes} Ford no registra ventas SUV${enAmbito}, ${hace === 0 ? `igual que en ${mes} de 2025` : `frente a ${unid(hace)} en ${mes} de 2025`}`
    : `En ${mes} Ford vende ${num(hoy)} SUV${enAmbito}, ${interanual}${interanual.endsWith('que') ? ' en' : ''} ${mes} de 2025`
  const porSegMes = SEGS.map(([k, l]) => { const f = ford(delSeg(base, k)); return { k, l, hace: enMes(f, iMes - 12), antes: enMes(f, iMes - 1), hoy: enMes(f, iMes) } }).filter(x => x.hace || x.antes || x.hoy)
  const caida = [...porSegMes].sort((x, y) => (x.hoy - x.antes) - (y.hoy - y.antes))[0]
  const pulso = hoy === 0 && antes === 0 ? `Frente a ${mesAnt}, tampoco registra ventas.` : (hoy === antes ? `Frente a ${mesAnt}, se mantiene en ${num(hoy)} unidades` : `Frente a ${mesAnt}, ${hoy < antes ? 'baja' : 'sube'} de ${num(antes)} a ${num(hoy)} unidades`)
    + (chica ? '.' : ` y su participación pasa de ${dec(msAntes, 2)}% a ${dec(msHoy, 2)}%.`)
    + (hoy < antes && caida && caida.antes - caida.hoy >= (antes - hoy) / 2 ? ` La caída se concentra en ${caida.l}: ${num(caida.antes)} → ${num(caida.hoy)}.` : '')

  const serieF = rango(24, M).map(i => enMes(ford(base), i))
  const mejor = Math.max(...serieF.slice(0, M - 1))
  const cercano = serieF.slice(0, M - 1).map((v, n) => ({ n, d: Math.abs(v - hoy) })).sort((x, y) => x.d - y.d)[0]
  const contexto = !chica && M > 3 && antes === mejor && hoy < antes && antes >= 20 ? `${may(mesAnt)} fue el mejor mes del año; ${mes} queda en el nivel de ${MES[cercano.n]}.` : ''
  const cortes = [[`${may(mes)} vs ${mesAnt}`, [iMes], [iMes - 1]], ['Últimos 3 meses vs los 3 anteriores', rango(iMes - 2, 3), rango(iMes - 5, 3)]]
  const serie = soloFord => rango(24, M).map((i, n) => Object.fromEntries([['mes', may(MES[n]).slice(0, 3)], ...SEGS.map(([k, l]) => [l, suma(soloFord ? ford(delSeg(base, k)) : delSeg(base, k), [i])])]))

  return <div>
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '20px 26px' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase' }}>SUV · Nacional · {periodo} 2026 vs 2025</div>
      <h1 style={{ fontSize: 24, color: C.w, margin: '6px 0 4px', lineHeight: 1.3 }}>{titulo}</h1>
      {subTitulo && <p style={{ fontSize: 14, color: '#B8D4EE', margin: 0, lineHeight: 1.5 }}>{subTitulo}</p>}
    </div>

    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: C.bg, margin: '12px 0 0', padding: '8px 0', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      {ZONAS.map(([k, l]) => <Chip key={k} activo={zona === k} onClick={() => setZona(k)}>{l}</Chip>)}
    </div>

    <Titulo n={`1 · Cómo está cambiando el mercado · ${nombreZona}`} titulo={titMkt} sub={subMkt} />
    <div style={caja}>
      <div style={{ fontSize: 13, color: C.sub, marginBottom: 12 }}>Cuánto creció cada segmento frente al año anterior ({periodo})</div>
      {[...segs, { k: 'T', l: 'Total SUV', ...sel }].map(x => {
        const total = x.k === 'T', v = (x.a / x.b - 1) * 100
        return <div key={x.k} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0,1fr) 200px', gap: 12, alignItems: 'center', padding: '7px 0', borderTop: total ? `1px solid ${C.brd}` : undefined, marginTop: total ? 6 : 0 }}>
          <b style={{ fontSize: 14, color: C.txt }}>{x.l}</b>
          <span>{crece(x) && <span style={{ display: 'block', height: 16, borderRadius: 4, background: total ? C.night : v >= 0 ? C.navy : C.dn, width: `${Math.max(1, (Math.abs(v) / maxPct) * 100)}%` }} />}</span>
          <span style={{ fontSize: 14, textAlign: 'right', color: C.sub }}>{crece(x) ? <b style={{ color: C.txt }}>{pct(x.a, x.b)}</b> : <b style={{ color: C.txt }}>{mas(x.a - x.b) || '0'} un.</b>}<span style={{ fontSize: 12 }}> · {num(x.b)} → {num(x.a)}</span></span>
        </div>
      })}
    </div>
    <Plegable titulo="Ver unidades por segmento">
      <Tabla columnas={['Segmento', '2024', '2025', '2026', 'Cambio vs 2025']} filas={segs.map(x => [x.l, num(x.a24), num(x.b), num(x.a), <span style={{ color: col(x.a - x.b) }}>{x.b >= 100 ? pct(x.a, x.b) : `${mas(x.a - x.b) || '0'} un.`}</span>])} />
    </Plegable>

    <Titulo n={`2 · Qué significa para Ford · ${nombreZona}`} titulo={titFord} sub={subFord} />
    <div style={caja}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Segmento', 'Ford 2025 → 2026', 'Participación', 'Var %', 'Lectura'].map((c, i) => <th key={c} style={{ ...th, textAlign: i ? 'center' : 'left' }}>{c}</th>)}</tr></thead>
        <tbody>{[...segs, { k: 'T', l: 'Total Ford SUV', ...sel }].map(x => {
          const total = x.k === 'T', nada = !x.fa && !x.fb
          const [txt, c] = total ? ['', C.txt] : lectura(x)
          const reducida = total ? chica : !nada && !califica(x)
          const mods = total ? [] : modelosFord(x.k), abierta = !!abSeg[x.k]
          return <Fragment key={x.k}>
            <tr style={{ background: total ? '#EFF6FF' : undefined }}>
              <td style={{ ...td, textAlign: 'left', fontWeight: 800 }}>{mods.length ? <button aria-expanded={abierta} onClick={() => setAbSeg({ ...abSeg, [x.k]: !abierta })} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: C.txt }}><span style={{ display: 'inline-block', width: 16, color: C.navy }}>{abierta ? '▾' : '▸'}</span>{x.l}</button> : <span style={{ paddingLeft: 16 }}>{x.l}</span>}</td>
              <td style={{ ...td, textAlign: 'center', fontSize: 16, whiteSpace: 'nowrap' }}>{num(x.fb)} → <b>{num(x.fa)}</b></td>
              <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap' }}>{reducida ? <span style={{ color: C.mut }}>—</span> : nada ? <span style={{ color: C.mut }}>0%</span> : <>{dec(x.msAnt, 2)}% → <b>{dec(x.ms, 2)}%</b></>}</td>
              <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 700, color: nada ? C.mut : reducida ? C.sub : col(x.fa - x.fb) }}>{nada ? '—' : reducida ? `${mas(x.fa - x.fb) || '0'} un.` : pct(x.fa, x.fb)}</td>
              <td style={{ ...td, textAlign: 'center', color: c, fontWeight: 700, fontSize: 13 }}>{total && reducida ? <span style={{ color: C.mut }}>Base reducida</span> : txt}</td>
            </tr>
            {abierta && mods.map(m => <tr key={m.n} style={{ background: '#F8FAFC' }}>
              <td style={{ ...td, textAlign: 'left', fontSize: 12, color: C.sub, paddingLeft: 34 }}>{modeloTxt(m.n)}</td>
              <td style={{ ...td, textAlign: 'center', fontSize: 12 }}>{num(m.b)} → <b>{num(m.a)}</b></td>
              <td style={td} />
              <td style={{ ...td, textAlign: 'center', fontSize: 12, color: col(m.a - m.b) }}>{!chica && m.b >= 20 ? pct(m.a, m.b) : `${mas(m.a - m.b) || '0'} un.`}</td>
              <td style={td} />
            </tr>)}
          </Fragment>
        })}</tbody>
      </table>
      {notaNt && <div style={{ background: '#E3EEFB', borderLeft: `4px solid ${C.navy}`, borderRadius: 8, padding: '10px 14px', marginTop: 14, fontSize: 14, color: C.txt }}>{notaNt}</div>}
    </div>

    <Titulo n={`3 · Competencia · ${nombreZona}`} titulo={titComp} />
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
      {SEGS.map(([k, l]) => <Chip key={k} activo={segComp === k} onClick={() => setSegComp(k)}>{l}</Chip>)}
    </div>
    <div style={caja}>
      <TodasMarcas key={segComp + zona + 'top'} filas={visibles} modelos={modelosDe} />
      {explica.length > 0 && <div style={{ marginTop: 14, fontSize: 14, color: C.txt }}><b>Modelos Ford que explican el resultado:</b> {explica.map(x => `${modeloTxt(x.n)} ${num(x.b)} → ${num(x.a)}`).join(' · ')}</div>}
    </div>
    <Plegable titulo="Ver las demás marcas">
      <TodasMarcas key={segComp + zona} filas={marcas.slice(5).filter(x => !visibles.includes(x))} modelos={modelosDe} />
    </Plegable>

    <Titulo n={`4 · ${may(mes)} · ${nombreZona}`} titulo={titMes} sub={pulso} />
    <div style={caja}>
      {[[`${may(mes)} 2025`, hace], [`${may(mesAnt)} 2026`, antes], [`${may(mes)} 2026`, hoy]].map(([l, v], i) => {
        const tope = Math.max(hace, antes, hoy, 1)
        const dv = (a, b) => (chica || b < 20 ? `${mas(a - b) || '0'} un.` : pct(a, b, 0))
        return <div key={l} style={{ display: 'grid', gridTemplateColumns: '110px minmax(0,1fr) 230px', gap: 12, alignItems: 'center', padding: '7px 0' }}>
          <span style={{ fontSize: 14, color: C.sub, fontWeight: i === 2 ? 800 : 500 }}>{l}</span>
          <span><span style={{ display: 'block', height: 18, borderRadius: 4, background: i === 2 ? C.navy : '#B8C7DD', width: `${Math.max(1, (v / tope) * 100)}%` }} /></span>
          <span style={{ fontSize: 14, textAlign: 'right' }}><b style={{ fontSize: 16, color: C.txt }}>{num(v)}</b>{i === 2 && <span style={{ fontSize: 12, color: C.sub }}> · {dv(hoy, hace)} vs {mes} 2025 · {dv(hoy, antes)} vs {mesAnt}</span>}</span>
        </div>
      })}
      {porSegMes.some(x => x.antes || x.hoy) && <div style={{ borderTop: `1px solid ${C.brd}`, marginTop: 12, paddingTop: 12 }}>
        <div style={{ fontSize: 13, color: C.sub, marginBottom: 8 }}>Dónde cambió, por segmento: {mesAnt} → {mes}</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {porSegMes.filter(x => x.antes || x.hoy).map(x => <div key={x.k} style={{ background: C.bg, borderRadius: 10, padding: '8px 14px', fontSize: 14 }}>
            <b>{x.l}</b> {num(x.antes)} → <b>{num(x.hoy)}</b> <span style={{ fontSize: 12, color: col(x.hoy - x.antes) }}>({mas(x.hoy - x.antes) || '0'})</span>
          </div>)}
        </div>
      </div>}
      {contexto && <div style={{ marginTop: 12, fontSize: 14, color: C.txt }}>{contexto}</div>}
    </div>
    <Plegable titulo="Ver por segmento y trimestre">
      {cortes.map(([t, a, b], n) => <div key={t} style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.txt, marginBottom: 6 }}>{t}</div>
        <Tabla columnas={['Segmento', 'Ford antes', 'Ford ahora', 'Cambio', 'Participación']} filas={SEGS.map(([k, l]) => {
          const s = delSeg(base, k), fa = suma(ford(s), a), fb = suma(ford(s), b)
          const poca = chica || fb < 20
          return [l, num(fb), num(fa), <span style={{ color: poca ? C.sub : col(fa - fb) }}>{mas(fa - fb) || '0'} un.</span>,
            !fa && !fb ? '—' : poca ? <span style={{ color: C.mut }}>sin calificación</span> : `${dec(part(fb, suma(s, b)), 2)}% → ${dec(part(fa, suma(s, a)), 2)}%`]
        })} />
      </div>)}
    </Plegable>
    <Plegable titulo="Ver mes a mes 2026">
      {[['Industria por segmento', false], ['Ford por segmento', true]].map(([t, soloFord]) => <div key={t} style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.txt, marginBottom: 6 }}>{t}</div>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={serie(soloFord)} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={C.brd} vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={num} />
            <Tooltip formatter={v => num(v)} />
            <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
            {SEGS.filter(([k]) => !soloFord || segs.find(x => x.k === k).fa).map(([k, l, color]) => <Line key={k} dataKey={l} stroke={color} strokeWidth={3} dot={{ r: 2 }} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>)}
    </Plegable>
  </div>
}
