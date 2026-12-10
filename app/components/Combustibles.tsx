// @ts-nocheck
'use client'
import { Fragment, useEffect, useState } from 'react'
import { BarChart, Bar, LabelList, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import { Paso, herramientas, marca, juntar } from './analisis'

/* Pestaña Combustibles. Todo se calcula desde /industria_mensual.json:
   filas = [provincia, categoría, combustible, marca, [unidades por mes desde ene-2024]] */

const C = { night: '#081534', navy: '#133A7C', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', acB: '#EFF6FF', gld: '#F59E0B' }
const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const ZONAS = [['NAC', 'Nacional'], ['ZONA', 'Zona Orgu'], ['PICHINCHA', 'Pichincha'], ['GUAYAS', 'Guayas'], ['MANABÍ', 'Manabí'], ['EL ORO', 'El Oro']]
const CATS = [['', 'Todo el mercado'], ['SUV', 'SUV'], ['PICK UPS', 'Pick Ups']]
const FUELS = [['GASOLINA', 'Gasolina', '#2A6BAC'], ['DIESEL', 'Diésel', '#94A3B8'], ['HIBRIDO', 'Híbrido', '#133A7C'], ['ELECTRICO BEV', 'Eléctrico', '#F59E0B']]
const VERDES = ['HIBRIDO', 'ELECTRICO BEV']

const nombre = (lista, k) => (lista.find(x => x[0] === k) || [k, k])[1]
const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const varia = (a, b) => (b ? (a / b - 1) * 100 : null)
const pct = v => (v === null ? '—' : `${v >= 0 ? '+' : ''}${dec(v)}%`)
const part = (f, t) => (t ? (f / t) * 100 : 0)
const color = v => (v === null || Math.abs(v) < 0.005 ? C.mut : v > 0 ? C.up : C.dn)
const enZona = (fila, z) => (z === 'NAC' ? true : z === 'ZONA' ? PROVS.includes(fila[0]) : fila[0] === z)

const Tarjeta = ({ children, titulo, pregunta }) => (
  <div style={{ background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 20, overflowX: 'auto' }}>
    {titulo && <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }}>{pregunta}</div>}
    {titulo && <h3 style={{ margin: '2px 0 14px', fontSize: 17, color: C.txt }}>{titulo}</h3>}
    {children}
  </div>
)

const th = { textAlign: 'right', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '6px 10px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '7px 10px', borderBottom: `1px solid ${C.brd}`, whiteSpace: 'nowrap' }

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

const verbo = v => (v >= 0 ? 'crece' : 'cae')
const cambio = v => (v === null ? 'sin comparación' : `${verbo(v)} ${dec(Math.abs(v))}%`)
const efecto = d => (Math.abs(d) < 0.05 ? 'mantiene' : d > 0 ? 'gana' : 'pierde')
const flecha = d => (Math.abs(d) < 0.005 ? { v: '= 0,00 pts', color: C.mut } : { v: `${d > 0 ? '▲' : '▼'} ${dec(Math.abs(d), 2)} pts`, color: color(d) })
const celdaVar = (a, b) => ({ v: pct(varia(a, b)), color: color(varia(a, b)) })
const rejilla = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(460px,1fr))', columnGap: 20 }

const Chip = ({ activo, onClick, children }) => (
  <button onClick={onClick} style={{ border: `1px solid ${activo ? C.navy : C.brd}`, background: activo ? C.navy : C.w, color: activo ? C.w : C.sub, borderRadius: 99, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{children}</button>
)

// Cada marca se abre para ver sus modelos
const TablaMarcas = ({ filas, modelos, listo, reintentar }) => {
  const [abiertas, setAbiertas] = useState({})
  const celda = (v, i, extra = {}) => <td key={i} style={{ ...td, textAlign: i ? 'right' : 'left', ...extra }}>{v?.color ? <span style={{ color: v.color }}>{v.v}</span> : v}</td>
  return <table style={{ width: '100%', borderCollapse: 'collapse' }}>
    <thead><tr>{['Marca', 'Puesto', '2025', '2026', 'Var.', 'Particip.'].map((c, i) => <th key={c} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
    <tbody>{filas.map(x => {
      const abierta = abiertas[x.m]
      const fondo = x.m === 'FORD' ? { background: C.acB, fontWeight: 700 } : {}
      return <Fragment key={x.m}>
        <tr style={{ ...fondo, cursor: 'pointer' }} onClick={() => { if (!listo) reintentar(); setAbiertas({ ...abiertas, [x.m]: !abierta }) }}>
          {[<button aria-expanded={!!abierta} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: C.txt }}><span style={{ display: 'inline-block', width: 16, color: C.navy }}>{abierta ? '▾' : '▸'}</span>{x.m}</button>,
            x.p, num(x.b), num(x.a), x.b >= 20 ? celdaVar(x.a, x.b) : '—', `${dec(x.peso)}%`].map((v, i) => celda(v, i))}
        </tr>
        {abierta && (modelos(x.m).length ? modelos(x.m).map(mm => <tr key={mm.n} style={{ background: '#F8FAFC' }}>
          {[mm.n, '', num(mm.b), num(mm.a), mm.b >= 20 ? celdaVar(mm.a, mm.b) : '—', x.a ? `${dec(part(mm.a, x.a), 0)}% de la marca` : '—'].map((v, i) => celda(v, i, { fontSize: 12, color: C.sub, paddingLeft: i ? 10 : 30 }))}
        </tr>) : <tr><td colSpan={6} style={{ ...td, textAlign: 'left', color: C.mut }}>{listo ? 'Sin detalle de modelos.' : 'No se pudo cargar el detalle. Recarga la página.'}</td></tr>)}
      </Fragment>
    })}</tbody>
  </table>
}

const porciento2 = v => `${dec(v, 2)}%`

export default function Combustibles({ datos }) {
  const [zona, setZona] = useState('NAC')
  const [cat, setCat] = useState('')
  const [detalle, setDetalle] = useState(null)
  const [seg, setSeg] = useState(null)
  useEffect(() => { fetch(`/segmentos.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : null)).then(setSeg).catch(() => {}) }, [])
  const cargarModelos = () => { fetch(`/modelos_electrificados.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : null)).then(setDetalle).catch(() => {}) }
  useEffect(cargarModelos, [])

  const M = datos.mes
  const rango = (desde, n) => [...Array(n).keys()].map(i => desde + i)
  const YTD26 = rango(24, M), YTD25 = rango(12, M), YTD24 = rango(0, M)
  const ult = 24 + M - 1
  const suma = (filas, ms) => filas.reduce((t, f) => t + ms.reduce((s, i) => s + (f[4][i] || 0), 0), 0)
  const ford = filas => filas.filter(f => f[3] === 'FORD')
  const de = (z, c = cat) => datos.filas.filter(f => enZona(f, z) && (!c || f[1] === c))
  const del = (filas, k) => filas.filter(f => f[2] === k)
  const verdes = filas => filas.filter(f => VERDES.includes(f[2]))

  const medir = (filas, ahora = YTD26, antes = YTD25) => {
    const fd = ford(filas)
    const a = suma(filas, ahora), b = suma(filas, antes), fa = suma(fd, ahora), fb = suma(fd, antes)
    return { a, b, fa, fb, ms: part(fa, a), msAnt: part(fb, b), v: varia(a, b), vf: varia(fa, fb) }
  }
  // Cada combustible dentro de un grupo de filas, con su peso en la mezcla
  const mezcla = (filas, ahora = YTD26, antes = YTD25) => {
    const t = medir(filas, ahora, antes)
    return FUELS.map(([k, l, col]) => {
      const x = medir(del(filas, k), ahora, antes)
      return { k, l, col, ...x, peso: part(x.a, t.a), pesoAnt: part(x.b, t.b), aporte: t.a > t.b ? part(x.a - x.b, t.a - t.b) : null }
    })
  }

  const rangoTxt = `enero–${MES_LARGO[M - 1]}`
  const donde = nombre(ZONAS, zona)
  const que = cat ? nombre(CATS, cat) : 'todo el mercado'
  const enQue = cat ? `En ${que}, ` : ''
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1)
  const min = l => l.toLowerCase()

  // ── 1. Todo el mercado nacional ──
  const todoNac = de('NAC', '')
  const nac = mezcla(todoNac)
  const vNac = medir(verdes(todoNac)), tNac = medir(todoNac)
  const titulo = `Híbridos y eléctricos pasan de ${dec(part(vNac.b, tNac.b), 0)}% a ${dec(part(vNac.a, tNac.a), 0)}% del mercado`

  // ── 2. Selección ──
  const base = de(zona), sel = medir(base), comb = mezcla(base)
  const sube = [...comb].sort((x, y) => (y.peso - y.pesoAnt) - (x.peso - x.pesoAnt))[0]
  const articulo = sube.k === 'GASOLINA' ? 'La' : 'El'
  const titDonde = sel.a ? `${enQue}${enQue ? min(articulo) : articulo} ${min(sube.l)} es lo que más peso gana: ${dec(sube.pesoAnt, 0)}% → ${dec(sube.peso, 0)}%` : 'Sin ventas con esta selección'

  const barras = comb.map(x => ({ n: x.l, 'Ind 2025': x.b, 'Ind 2026': x.a, 'Ford 2026': x.fa, v: x.v === null ? '' : pct(x.v) }))
  const anios = [['2024', YTD24], ['2025', YTD25], ['2026', YTD26]].map(([a, ms]) => {
    const t = suma(base, ms)
    return Object.fromEntries([['n', a], ...FUELS.map(([k, l]) => [l, t ? +part(suma(del(base, k), ms), t).toFixed(1) : 0])])
  })

  // ── 3. Quién empuja ──
  const vSel = medir(verdes(base))
  const titEmpuja = sel.a > sel.b ? `${enQue}${enQue ? 'híbrido' : 'Híbrido'} y eléctrico explican el ${dec(part(vSel.a - vSel.b, sel.a - sel.b), 0)}% del crecimiento` : `El mercado ${cambio(sel.v)}`
  const provs = ['ZONA', ...PROVS].map(p => {
    const f = de(p), t = medir(f), v = medir(verdes(f))
    return { k: p, l: nombre(ZONAS, p), antes: part(v.b, t.b), ahora: part(v.a, t.a), a: v.a }
  })
  const lider = [...provs.slice(1)].sort((x, y) => y.ahora - x.ahora)[0]
  // ── 4. Ford ──
  const conFord = comb.filter(x => x.fa + x.fb >= 10).map(x => ({ ...x, d: x.ms - x.msAnt })).sort((x, y) => y.d - x.d)
  const gana = conFord.length && conFord[0].d > 0.05 ? conFord[0] : null
  const pierde = conFord.length && conFord[conFord.length - 1].d < -0.05 ? conFord[conFord.length - 1] : null
  const titFord = gana && pierde ? `${enQue}Ford gana en ${min(gana.l)} y baja en ${min(pierde.l)}`
    : gana ? `${enQue}Ford gana terreno en ${min(gana.l)}`
    : pierde ? `${enQue}Ford pierde terreno en ${min(pierde.l)}`
    : `${enQue}Ford ${efecto(sel.ms - sel.msAnt)} participación`
  const marcas = k => {
    const g = {}
    del(base, k).forEach(f => { (g[f[3]] = g[f[3]] || []).push(f) })
    const t = medir(del(base, k))
    const todas = Object.entries(g).map(([m, f]) => ({ m, a: suma(f, YTD26), b: suma(f, YTD25) })).filter(x => x.a)
      .sort((x, y) => y.a - x.a).map((x, i) => ({ ...x, p: i + 1, peso: part(x.a, t.a) }))
    const top = todas.slice(0, 5), f = todas.find(x => x.m === 'FORD')
    if (f && f.p > 5) top.push(f)
    return top
  }

  const modelosDe = k => m => {
    const g = {}
    ;(detalle?.filas || []).forEach(f => {
      if (f[2] !== k || f[3] !== m || !enZona(f, zona) || (cat && f[1] !== cat)) return
      const x = (g[f[4]] = g[f[4]] || { n: f[4], b: 0, a: 0 })
      x.b += f[5]; x.a += f[6]
    })
    return Object.values(g).filter(x => x.a || x.b).sort((x, y) => y.a - x.a || y.b - x.b)
  }

  // ── 5. Doble clic ──
  const cortes = [
    { id: 'mes', t: `${MES_LARGO[M - 1]} vs ${MES_LARGO[(M + 10) % 12]}`, p: 'El último mes', antesL: MES[(M + 10) % 12], ahoraL: MES[M - 1], ahora: [ult], antes: [ult - 1] },
    { id: 'tri', t: `Últimos 3 meses (${MES[(M + 9) % 12]}–${MES[M - 1]}) vs los 3 anteriores (${MES[(M + 6) % 12]}–${MES[(M + 8) % 12]})`, p: 'El trimestre móvil', antesL: '3 antes', ahoraL: 'últimos 3', ahora: rango(ult - 2, 3), antes: rango(ult - 5, 3) },
  ]
  const pesoVerde = ms => part(suma(verdes(base), ms), suma(base, ms))
  const titClic = `${enQue}${enQue ? 'en' : 'En'} ${MES_LARGO[M - 1]} híbridos y eléctricos son el ${dec(pesoVerde([ult]), 0)}% (${MES_LARGO[(M + 10) % 12]}: ${dec(pesoVerde([ult - 1]), 0)}%)`
  const serie = rango(12, 12 + M).map(i => {
    const t = suma(base, [i])
    return Object.fromEntries([['mes', `${MES[i % 12]} ${String(2024 + Math.floor(i / 12)).slice(2)}`], ...FUELS.map(([k, l]) => [l, t ? +part(suma(del(base, k), [i]), t).toFixed(1) : 0])])
  })

  // ── Análisis de la industria: hacia dónde va, dónde está la pelea, quién gana y dónde queda Ford ──
  // seg.filas = [provincia, categoría, combustible, marca, segmento, rango de precio, unidades 2025, unidades 2026]
  function industria() {
    if (!sel.a) return []
    const out = []
    // En mercados muy chicos los porcentajes engañan
    if (sel.a < 500) return [['rumbo', `Son apenas ${num(sel.a)} unidades en el año: muy poco volumen para hablar de tendencia.`]]
    const sujeto = cat ? (cat === 'SUV' ? 'El SUV' : 'La pickup') : 'El mercado'
    const mesTxt = MES_LARGO[M - 1]
    const peso = (filas, i) => part(suma(filas, [i]), suma(base, [i]))
    const vAnt = peso(verdes(base), ult - 12), vHoy = peso(verdes(base), ult)
    const eAnt = peso(del(base, 'ELECTRICO BEV'), ult - 12), eHoy = peso(del(base, 'ELECTRICO BEV'), ult)
    out.push(['rumbo', vHoy - vAnt >= 3
      ? `${sujeto} ${sel.v > 0 ? 'no solo crece, está cambiando de tecnología' : 'está cambiando de tecnología'}: híbridos y eléctricos eran ${dec(vAnt, 0)}% en ${mesTxt} de 2025 y en ${mesTxt} de 2026 son ${dec(vHoy, 0)}%.${eHoy - eAnt >= 2 ? ` El eléctrico solo pasó de ${dec(eAnt, 0)}% a ${dec(eHoy, 0)}%.` : ''}`
      : `${sujeto} ${cambio(sel.v)} sin cambiar mucho de tecnología: híbridos y eléctricos eran ${dec(vAnt, 0)}% en ${mesTxt} de 2025 y son ${dec(vHoy, 0)}% en ${mesTxt} de 2026.`])

    const filas = (seg?.filas || []).filter(f => enZona(f, zona) && (!cat || f[1] === cat))
    if (!filas.length) return out
    const agrupar = llave => {
      const g = {}
      filas.forEach(f => {
        const x = (g[llave(f)] = g[llave(f)] || { k: llave(f), b: 0, a: 0, v: 0, fb: 0, fa: 0 })
        x.b += f[6]; x.a += f[7]
        if (VERDES.includes(f[2])) x.v += f[7]
        if (f[3] === 'FORD') { x.fb += f[6]; x.fa += f[7] }
      })
      return Object.values(g)
    }
    const total = filas.reduce((t, f) => t + f[7], 0), antes = filas.reduce((t, f) => t + f[6], 0), crecio = total - antes
    const NOMBRES = { 'B SUV': 'B SUV', 'C SUV': 'SUV compactos', 'D SUV': 'SUV medianos', 'E SUV': 'SUV grandes', 'PREMIUM SUV': 'SUV premium', 'MID SIZE PICK UPS': 'pickups medianas', 'FULL SIZE PICK UPS': 'pickups full size', 'COMPACT PICK UPS': 'pickups compactas', 'AUTOMOV. DE PASAJEROS': 'automóviles', SUV: 'SUV', 'PICK UPS': 'pickups', CAMION: 'camiones', BUS: 'buses', VAN: 'vans' }
    const nom = k => NOMBRES[k] || k
    const grupos = agrupar(f => (cat ? f[4] : f[1]))
    const motores = [...grupos].sort((x, y) => (y.a - y.b) - (x.a - x.b)).filter(x => x.a > x.b)

    // Dónde está la pelea: segmentos que ponen el crecimiento y cómo pesa el precio
    let pelea = ''
    if (crecio > 0 && motores.length) {
      const uno = part(motores[0].a - motores[0].b, crecio)
      const top = uno >= 70 || motores.length < 2 ? motores.slice(0, 1) : motores.slice(0, 2)
      const cuanto = part(top.reduce((t, x) => t + x.a - x.b, 0), crecio)
      pelea = cuanto >= 95 ? `Prácticamente todo el crecimiento está en ${juntar(top.map(x => nom(x.k)))}.` : `El crecimiento está en ${juntar(top.map(x => nom(x.k)))}: ${top.length > 1 ? 'ponen' : 'pone'} el ${dec(cuanto, 0)}%.`
    }
    if (cat) {
      // Los cuatro rangos que más venden; se compara el mayor con los otros tres juntos
      const precios = agrupar(f => f[5]).sort((x, y) => y.a - x.a).slice(0, 4)
      if (precios.length > 2) {
        const [mayor, ...otros] = precios
        const limites = k => (k.match(/(\d+) A (\d+)/) || []).slice(1).map(Number)
        const orden = otros.map(x => limites(x.k)).filter(x => x.length).sort((x, y) => x[0] - y[0])
        const seguidos = orden.length === otros.length && orden.every((x, i) => !i || x[0] === orden[i - 1][1])
        const donde2 = seguidos ? `de ${orden[0][0]} a ${orden[orden.length - 1][1]} mil` : 'en los otros rangos que más venden'
        const pm = part(mayor.v, mayor.a), po = part(otros.reduce((t, x) => t + x.v, 0), otros.reduce((t, x) => t + x.a, 0))
        const m = limites(mayor.k)
        if (m.length && Math.abs(po - pm) >= 15) pelea += ` El cambio depende del precio: ${donde2} el ${dec(po, 0)}% ya es híbrido o eléctrico; de ${m[0]} a ${m[1]} mil, el rango que más vende, ${pm < 15 ? 'apenas ' : ''}${dec(pm, 0)}%.`
      }
    }
    if (pelea) out.push(['pelea', pelea.trim()])

    // Quién la está ganando
    const marcasG = agrupar(f => f[3]).sort((x, y) => (y.a - y.b) - (x.a - x.b))
    if (crecio > 0 && marcasG.length > 2) {
      const [m1, m2, m3] = marcasG, cae = marcasG[marcasG.length - 1]
      out.push(['gana', `${marca(m1.k)} y ${marca(m2.k)} se llevan el ${dec(part(m1.a - m1.b + m2.a - m2.b, crecio), 0)}% del crecimiento y ${marca(m3.k)} es la tercera que más suma.${cae.a < cae.b ? ` ${marca(cae.k)} es la que más cede, con ${num(cae.b - cae.a)} unidades menos.` : ''}`])
    }

    // Dónde queda Ford
    const mejora = [...grupos].filter(x => x.fa >= x.fb * 1.1 && x.fa >= 20).sort((x, y) => (y.fa - y.fb) - (x.fa - x.fb))[0]
    const ausente = [...grupos].filter(x => !x.fa && part(x.a, total) >= 15).sort((x, y) => y.a - x.a)[0]
    const frases = []
    if (mejora) frases.push(`Crece en ${nom(mejora.k)} (${num(mejora.fb)} → ${num(mejora.fa)})${part(mejora.v, mejora.a) > part(grupos.reduce((t, x) => t + x.v, 0), total) + 5 ? ', donde híbridos y eléctricos pesan más que el promedio' : ''}.`)
    else if (sel.fb) frases.push(`${Math.abs(sel.fa / sel.fb - 1) < 0.05 ? 'Vende casi lo mismo que' : sel.fa < sel.fb ? 'Vende menos que' : 'Vende más que'} en 2025 (${num(sel.fb)} → ${num(sel.fa)})${crecio > 0 && sel.fa < sel.fb * 1.05 ? ', mientras el mercado crece' : ''}.`)
    if (ausente) frases.push(`No vende en ${nom(ausente.k)}, que es ${dec(part(ausente.a, total), 0)}% del mercado${crecio > 0 ? ` y ${dec(part(ausente.a - ausente.b, crecio), 0)}% del crecimiento` : ''}.`)
    if (bev.peso >= 3 && !bev.fa) frases.push('En eléctricos no tiene ventas.')
    if (frases.length) out.push(['ford', frases.join(' ')])

    if (ausente && mejora) out.push(['pregunta', `¿Ford va a competir en ${nom(ausente.k)}, o su apuesta es seguir creciendo en ${nom(mejora.k)}?`])
    return out
  }

  // ── Análisis: qué es bueno, qué preocupa y qué mirar ──
  const H = herramientas(M)
  const bev = comb.find(x => x.k === 'ELECTRICO BEV')
  const gruposDonde = [{ ancho: 108, items: industria() }]

  const resto = provs.slice(1)
  const atrasada = [...resto].sort((x, y) => x.ahora - y.ahora)[0]
  const salta = [...resto].sort((x, y) => (y.ahora - y.antes) - (x.ahora - x.antes))[0]
  const gruposEmpuja = [{ items: [
    sel.a > sel.b && sel.a && ['mirar', `Híbridos y eléctricos son ${dec(part(vSel.a, sel.a), 0)}% de las ventas pero ponen ${dec(part(vSel.a - vSel.b, sel.a - sel.b), 0)}% del crecimiento: el mercado se está moviendo hacia ahí.`],
    ['mirar', `${lider.l} va adelante (${dec(lider.ahora, 0)}%) y ${atrasada.l} atrás (${dec(atrasada.ahora, 0)}%). Donde más rápido cambia es ${salta.l}.`],
  ].filter(Boolean) }]

  // Un bloque por cada segmento donde Ford tiene volumen
  const segmentos = []
  ;(cat ? [cat] : ['SUV', 'PICK UPS']).forEach(c => FUELS.forEach(([k, l]) => {
    const filas = de(zona, c).filter(f => f[2] === k), x = medir(filas)
    if (x.fa + x.fb >= 30) segmentos.push({ titulo: `${c === 'SUV' ? 'SUV' : 'Pickup'} · ${l}`, n: x.fa + x.fb, items: H.analizar(filas) })
  }))
  const gruposFord = segmentos.sort((x, y) => y.n - x.n).slice(0, 4)

  const gruposClic = [{ items: H.analizar(verdes(base)).map(([t, x]) => [t, x]) , titulo: 'Híbridos y eléctricos juntos' }]

  const celdaFordVar = x => (x.fb ? celdaVar(x.fa, x.fb) : '—')
  const porciento = v => `${dec(v)}%`

  return <div>
    {/* 1. LO MACRO */}
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '28px 28px 30px' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>Combustibles · acumulado {rangoTxt} 2026 vs 2025 · Nacional, todo el mercado</div>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: C.w, margin: '0 0 20px' }}>{titulo}</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
        {nac.map(x => <div key={x.k} style={{ background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: '16px 20px', borderLeft: `4px solid ${x.k === 'HIBRIDO' ? C.sky : x.col}` }}>
          <div style={{ fontSize: 10, color: '#7BA8D4', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{x.l}</div>
          <div style={{ fontSize: 32, fontWeight: 700, color: C.w, lineHeight: 1.1 }}>{num(x.a)}</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: x.a >= x.b ? '#4ade80' : '#f87171', marginTop: 6 }}>{x.a >= x.b ? '↑' : '↓'} {pct(x.v)} vs {num(x.b)}</div>
          <div style={{ fontSize: 12, color: '#B8D4EE', marginTop: 8, lineHeight: 1.45 }}>{dec(x.peso, 0)} de cada 100 vehículos; en 2025 eran {dec(x.pesoAnt, 0)}.</div>
        </div>)}
      </div>
    </div>

    {/* 2. DÓNDE */}
    <Paso n="2" pregunta={`¿Dónde? · ${donde} · ${que}`} titulo={titDonde} grupos={gruposDonde} />
    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: '#F0F4F8', padding: '8px 0 10px', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      {ZONAS.map(([k, l]) => <Chip key={k} activo={zona === k} onClick={() => setZona(k)}>{l}</Chip>)}
      <span style={{ width: 1, height: 24, background: '#CBD5E1', margin: '0 8px' }} />
      {CATS.map(([k, l]) => <Chip key={l} activo={cat === k} onClick={() => setCat(k)}>{l}</Chip>)}
    </div>
    <div style={{ ...rejilla, marginTop: 8 }}>
      <Tarjeta pregunta="Unidades" titulo={`Por combustible, ${rangoTxt}`}>
        <ResponsiveContainer width="100%" height={290}>
          <BarChart data={barras} barSize={24} margin={{ top: 22, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={C.brd} vertical={false} />
            <XAxis dataKey="n" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: C.mut }} tickFormatter={num} axisLine={false} tickLine={false} />
            <Tooltip formatter={v => num(v)} contentStyle={{ borderRadius: 12 }} />
            <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Ind 2025" fill="#CBD5E1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="Ind 2026" fill="#3B82F6" radius={[6, 6, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="v" position="top" style={{ fontSize: 11, fontWeight: 700, fill: C.sub }} />
            </Bar>
            <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} minPointSize={2} isAnimationActive={false}>
              <LabelList dataKey="Ford 2026" position="top" formatter={v => num(v)} style={{ fontSize: 12, fontWeight: 800, fill: C.navy }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Tarjeta>
      <Tarjeta pregunta="Mezcla del mercado" titulo={`Cómo cambia cada año (${rangoTxt})`}>
        <ResponsiveContainer width="100%" height={290}>
          <BarChart data={anios} layout="vertical" barSize={44} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis type="category" dataKey="n" tick={{ fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} />
            <Tooltip formatter={porciento} contentStyle={{ borderRadius: 12 }} />
            <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
            {FUELS.map(([k, l, col]) => <Bar key={k} dataKey={l} stackId="m" fill={col} isAnimationActive={false}>
              <LabelList dataKey={l} position="center" formatter={v => (v >= 6 ? `${dec(v, 0)}%` : '')} style={{ fontSize: 12, fontWeight: 700, fill: '#fff' }} />
            </Bar>)}
          </BarChart>
        </ResponsiveContainer>
      </Tarjeta>
    </div>
    <Tarjeta pregunta="Detalle" titulo={`Detalle por combustible · ${donde} · ${que}`}>
      <Tabla columnas={['Combustible', 'Ind 2025', 'Ind 2026', 'Var. ind', 'Peso 2025', 'Peso 2026', 'Ford 2025', 'Ford 2026', 'Particip. Ford']}
        filas={[...comb, { l: 'Total', peso: 100, pesoAnt: 100, ...sel }].map(x => ({ destacada: x.l === 'Total', celdas: [x.l, num(x.b), num(x.a), x.b ? celdaVar(x.a, x.b) : '—', porciento(x.pesoAnt), porciento(x.peso), num(x.fb), num(x.fa), porciento2(x.ms)] }))} />
    </Tarjeta>

    {/* 3. QUIÉN EMPUJA */}
    <Paso n="3" pregunta={`¿Quién empuja? · ${donde} · ${que}`} titulo={titEmpuja} grupos={gruposEmpuja} />
    <div style={rejilla}>
      <Tarjeta pregunta="Aporte al crecimiento" titulo="Cuánto del crecimiento pone cada combustible">
        {comb.map(x => <div key={x.k} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 110px', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>{x.l}</span>
          <div style={{ background: '#F1F5F9', borderRadius: 99, height: 14 }}><div style={{ width: `${Math.max(0, Math.min(100, x.aporte || 0))}%`, height: '100%', borderRadius: 99, background: x.col }} /></div>
          <span style={{ fontSize: 13, textAlign: 'right', color: C.sub }}><b style={{ color: C.txt }}>{x.aporte === null ? '—' : `${dec(x.aporte, 0)}%`}</b> ({x.a >= x.b ? '+' : ''}{num(x.a - x.b)})</span>
        </div>)}
      </Tarjeta>
      <Tarjeta pregunta="Por provincia" titulo={`Peso de híbridos + eléctricos · ${que}`}>
        <Tabla columnas={['', 'Unidades 2026', 'Peso 2025', 'Peso 2026', 'Cambio']}
          filas={provs.map(x => ({ destacada: zona === x.k, celdas: [x.l, num(x.a), porciento(x.antes), porciento(x.ahora), flecha(x.ahora - x.antes)] }))} />
      </Tarjeta>
    </div>

    {/* 4. FORD */}
    <Paso n="4" pregunta={`¿Y Ford? · ${donde} · ${que}`} titulo={titFord} grupos={gruposFord} />
    <Tarjeta pregunta={`${rangoTxt} 2026 vs 2025`} titulo="¿Dónde gana y pierde Ford?">
      <Tabla columnas={['Combustible', 'Ford 2025', 'Ford 2026', 'Var.', 'Particip. 2025', 'Particip. 2026', 'Cambio']}
        filas={comb.map(x => ({ celdas: [x.l, num(x.fb), num(x.fa), celdaFordVar(x), porciento2(x.msAnt), porciento2(x.ms), flecha(x.ms - x.msAnt)] }))} />
    </Tarjeta>
    <div style={rejilla}>
      {[['HIBRIDO', 'híbridos'], ['ELECTRICO BEV', 'eléctricos']].map(([k, l]) => (
        <Tarjeta key={k} pregunta="¿Quién lidera?" titulo={`Marcas en ${l} · ${donde}`}>
          <TablaMarcas filas={marcas(k)} modelos={modelosDe(k)} listo={!!detalle} reintentar={cargarModelos} />
        </Tarjeta>
      ))}
    </div>

    {/* 5. DOBLE CLIC */}
    <Paso n="5" pregunta={`Doble clic · ¿qué está pasando ahora? · ${donde}`} titulo={titClic} grupos={gruposClic} />
    <div style={rejilla}>
      {cortes.map(c => (
        <Tarjeta key={c.id} pregunta={c.p} titulo={c.t}>
          <Tabla columnas={['', 'Industria', `Ford ${c.antesL}`, `Ford ${c.ahoraL}`, 'Particip.', 'Cambio']}
            filas={mezcla(base, c.ahora, c.antes).map(x => ({ celdas: [x.l, x.b ? celdaVar(x.a, x.b) : '—', num(x.fb), num(x.fa), porciento2(x.ms), flecha(x.ms - x.msAnt)] }))} />
        </Tarjeta>
      ))}
    </div>
    <Tarjeta pregunta="Mes a mes" titulo={`Peso de cada combustible desde enero 2025 · ${donde} · ${que}`}>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={serie} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.brd} vertical={false} />
          <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
          <Tooltip formatter={porciento} />
          <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
          {FUELS.map(([k, l, col]) => <Line key={k} dataKey={l} stroke={col} strokeWidth={3} dot={{ r: 2 }} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </Tarjeta>
  </div>
}
