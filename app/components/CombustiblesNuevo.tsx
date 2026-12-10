// @ts-nocheck
'use client'
import { Fragment, useEffect, useState } from 'react'
import { BarChart, ComposedChart, Bar, Cell, Line, LineChart, LabelList, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import { marca, juntar } from './analisis'

/* Pestaña Combustibles (propuesta). La anterior (Combustibles.tsx) sigue hasta que Mel apruebe esta.
   industria_mensual.json      [provincia, categoría, combustible, marca, meses desde ene-2024]
   modelos_electrificados.json [provincia, categoría, combustible, marca, modelo, 2025 YTD, 2026 YTD]
   datos_suv / datos_pickups   [provincia, marca, modelo, versión, segmento, franja, meses] → híbridos Ford del mes */

const C = { night: '#081534', navy: '#133A7C', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', amb: '#D97706', bg: '#F0F4F8' }
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const NOMBRE = { NAC: 'Nacional', ZONA: 'Zona Orgu', PICHINCHA: 'Pichincha', GUAYAS: 'Guayas', 'MANABÍ': 'Manabí', 'EL ORO': 'El Oro' }
const CATS = [['', 'Todo el mercado'], ['SUV', 'SUV'], ['PICK UPS', 'Pick Ups']]
const FUELS = [['GASOLINA', 'Gasolina', '#2A6BAC'], ['DIESEL', 'Diésel', '#94A3B8'], ['HIBRIDO', 'Híbrido', '#133A7C'], ['ELECTRICO BEV', 'Eléctrico', '#F59E0B']]
const VERDES = ['HIBRIDO', 'ELECTRICO BEV']
const MODELO = { TERRITORY: 'New Territory', ESCAPE: 'Escape', 'FORD F-150': 'F-150', MAVERICK: 'Maverick' }

const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const vari = (a, b) => (b ? (a / b - 1) * 100 : null)
const signo = v => (v > 0 ? '+' : v < 0 ? '−' : '')
const pct = (v, d = 1) => (v === null ? '—' : `${signo(v)}${dec(Math.abs(v), d)}%`)
const mas = v => `${signo(v)}${num(Math.abs(v))}`
const col = v => (v > 0 ? C.up : v < 0 ? C.dn : C.mut)
const part = (f, t) => (t ? (f / t) * 100 : 0)
const may = t => t.charAt(0).toUpperCase() + t.slice(1)
const pts = d => `${signo(d)}${dec(Math.abs(d), 2)} pts`
const enZona = (p, z) => (z === 'NAC' ? true : z === 'ZONA' ? PROVS.includes(p) : p === z)

const caja = { background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 20 }
const rotulo = { fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }
const th = { textAlign: 'right', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '7px 10px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '8px 10px', borderBottom: `1px solid ${C.brd}`, whiteSpace: 'nowrap' }
const sub15 = { fontSize: 15, fontWeight: 800, color: C.navy, marginBottom: 12 }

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

const Plegable = ({ titulo, children }) => {
  const [abierto, setAbierto] = useState(false)
  return <div style={{ ...caja, padding: 0, marginBottom: 12 }}>
    <button aria-expanded={abierto} onClick={() => setAbierto(!abierto)} style={{ width: '100%', textAlign: 'left', border: 0, background: 'none', padding: '14px 20px', fontSize: 13, fontWeight: 700, color: C.navy, cursor: 'pointer' }}>{abierto ? '−' : '+'} {titulo}</button>
    {abierto && <div style={{ padding: '0 20px 16px' }}>{children}</div>}
  </div>
}

// Cada marca se abre con la flechita para ver sus modelos
const Marcas = ({ ranking, modelos }) => {
  const [abiertas, setAbiertas] = useState({})
  const [todas, setTodas] = useState(false)
  const f = ranking.find(x => x.m === 'FORD'), tope = todas ? 15 : 5
  const lista = [...ranking.slice(0, tope), ...(f && f.p > tope ? [f] : [])]
  const cambio = x => (x.b >= 20 ? <span style={{ color: col(x.a - x.b) }}>{pct(vari(x.a, x.b), 0)}</span> : '—')
  return <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead><tr>{['Marca y modelo', '2025', '2026', 'Var.', 'Particip.'].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
      <tbody>{lista.map(x => {
        const abierta = abiertas[x.m], suyos = abierta ? modelos(x.m) : []
        return <Fragment key={x.m}>
          <tr style={{ background: x.m === 'FORD' ? '#EFF6FF' : undefined }}>
            <td style={{ ...td, textAlign: 'left', fontWeight: 700 }}><button aria-expanded={!!abierta} onClick={() => setAbiertas({ ...abiertas, [x.m]: !abierta })} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: C.txt }}><span style={{ display: 'inline-block', width: 16, color: C.navy }}>{abierta ? '▾' : '▸'}</span>{x.p}. {marca(x.m)}</button></td>
            <td style={td}>{num(x.b)}</td><td style={{ ...td, fontWeight: 800 }}>{num(x.a)}</td><td style={td}>{cambio(x)}</td><td style={td}>{dec(x.peso)}%</td>
          </tr>
          {abierta && suyos.map(m => <tr key={m.n} style={{ background: '#F8FAFC' }}>
            <td style={{ ...td, textAlign: 'left', paddingLeft: 30, fontSize: 12, color: C.sub }}>{MODELO[m.n] || m.n}</td>
            <td style={{ ...td, fontSize: 12, color: C.sub }}>{num(m.b)}</td><td style={{ ...td, fontSize: 12 }}>{num(m.a)}</td><td style={{ ...td, fontSize: 12 }}>{cambio(m)}</td>
            <td style={{ ...td, fontSize: 12, color: C.mut }}>{x.a ? `${dec(part(m.a, x.a), 0)}% de la marca` : '—'}</td>
          </tr>)}
        </Fragment>
      })}</tbody>
    </table>
    {!f && <div style={{ fontSize: 13, color: C.dn, fontWeight: 700, padding: '8px 10px' }}>Ford: sin unidades.</div>}
    {ranking.length > 5 && <button onClick={() => setTodas(!todas)} style={{ marginTop: 10, border: `1px solid ${C.brd}`, background: C.w, color: C.navy, borderRadius: 99, padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{todas ? 'Ver solo las primeras' : 'Ver 15 marcas'}</button>}
  </div>
}

export default function CombustiblesNuevo() {
  const [d, setD] = useState(undefined)
  useEffect(() => {
    const u = n => fetch(`/${n}?v=${Date.now()}`).then(r => { if (!r.ok) throw new Error(n); return r.json() })
    Promise.all(['industria_mensual.json', 'modelos_electrificados.json', 'datos_suv.json', 'datos_pickups.json'].map(u))
      .then(([ind, mod, suv, pu]) => setD({ ind, mod, suv, pu })).catch(() => setD(null))
  }, [])
  if (!d) return <div style={{ color: C.mut, fontSize: 13 }}>{d === null ? 'No se pudieron leer los datos.' : 'Cargando…'}</div>
  return <Hoja {...d} />
}

function Hoja({ ind, mod, suv, pu }) {
  const [zona, setZona] = useState('NAC')
  const [cat, setCat] = useState('')
  const M = ind.mes
  const ULT = 24 + M - 1, mes = MES[M - 1], mesPrev = MES[(M + 10) % 12]

  const suma = (l, a, b, i = 4) => l.reduce((t, f) => { for (let k = a; k < b; k++) t += f[i][k] || 0; return t }, 0)
  const anual = l => [suma(l, 12, 12 + M), suma(l, 24, 24 + M)]
  const de = (z, c = cat) => ind.filas.filter(f => enZona(f[0], z) && (!c || f[1] === c))
  const del = (l, k) => l.filter(f => f[2] === k)
  const esFord = l => l.filter(f => f[3] === 'FORD')
  const verdes = l => l.filter(f => VERDES.includes(f[2]))
  // Mercado (mb, ma) y Ford (b, a) con su participación
  const medir = l => {
    const [mb, ma] = anual(l), [b, a] = anual(esFord(l))
    return { a, b, ma, mb, ms: part(a, ma), msAnt: part(b, mb) }
  }
  const combs = l => FUELS.map(([k, nom, color]) => ({ k, l: nom, color, ...medir(del(l, k)) }))

  const donde = NOMBRE[zona]
  const que = cat ? CATS.find(c => c[0] === cat)[1] : 'todo el mercado'
  const ambito = `${donde} · ${que}`
  const enAmbito = [cat && `en ${que}`, zona === 'ZONA' ? 'en la Zona Orgu' : zona !== 'NAC' && `en ${donde}`].filter(Boolean).join(' ')

  // ── Encabezado: nacional, todo el mercado ──
  const todo = de('NAC', '')
  const nac = medir(todo), vNac = medir(verdes(todo))
  const [hibN, gasN, dieN, eleN] = ['HIBRIDO', 'GASOLINA', 'DIESEL', 'ELECTRICO BEV'].map(k => medir(del(todo, k)))
  const termico = { a: gasN.a + dieN.a, b: gasN.b + dieN.b }
  const peso25 = part(vNac.mb, nac.mb), peso26 = part(vNac.ma, nac.ma)
  const modelosNac = Object.values(mod.filas.filter(f => f[2] === 'HIBRIDO' && f[3] === 'FORD').reduce((g, f) => { const x = (g[f[4]] = g[f[4]] || { n: MODELO[f[4]] || f[4], a: 0 }); x.a += f[6]; return g }, {}))
    .filter(x => x.a >= 10).sort((x, y) => y.a - x.a)
  const tarjetas = [
    ['Mercado híbrido + eléctrico', num(vNac.ma), `${pct(vari(vNac.ma, vNac.mb), 0)} vs ${num(vNac.mb)}`, true, `${dec(peso26, 0)} de cada 100 vehículos; en 2025 eran ${dec(peso25, 0)}.`, C.sky],
    ['Ford híbrido', num(hibN.a), `${pct(vari(hibN.a, hibN.b), 0)} vs ${num(hibN.b)}`, hibN.a >= hibN.b, `Pasa de ${dec(part(hibN.b, nac.b), 0)} a ${dec(part(hibN.a, nac.a), 0)} de cada 100 Ford vendidos.`, '#10B981'],
    ['Ford gasolina + diésel', num(termico.a), `${pct(vari(termico.a, termico.b), 0)} vs ${num(termico.b)}`, termico.a >= termico.b, `El mercado de estos dos combustibles creció ${dec(vari(gasN.ma + dieN.ma, gasN.mb + dieN.mb), 0)}%.`, '#F59E0B'],
    ['Ford eléctrico', num(eleN.a), `Mercado: ${num(eleN.ma)}`, eleN.a > 0, `El eléctrico ya es ${dec(part(eleN.ma, nac.ma), 1)}% del mercado.`, '#94A3B8'],
  ]

  // ── 1. Qué significa para Ford, en el ámbito elegido ──
  const base = de(zona), sel = medir(base), cs = combs(base)
  const hib = cs[2]
  const dHib = hib.a - hib.b, dResto = sel.a - sel.b - dHib
  const titFord = sel.a + sel.b < 20 ? `Muy pocas ventas Ford ${enAmbito} para sacar conclusiones`
    : dHib > 0 && dResto < 0 ? `El híbrido suma ${num(dHib)} unidades; el resto de combustibles resta ${num(-dResto)}`
    : dHib > 0 ? `El híbrido suma ${num(dHib)} de las ${num(sel.a - sel.b)} unidades que Ford gana`
    : `Ford ${sel.a >= sel.b ? 'crece' : 'cae'} y el híbrido ${dHib < 0 ? 'también resta' : 'no cambia'}`
  // Qué modelos son el híbrido
  const modelos = Object.values(mod.filas.filter(f => enZona(f[0], zona) && (!cat || f[1] === cat) && f[2] === 'HIBRIDO' && f[3] === 'FORD')
    .reduce((g, f) => { const x = (g[f[4]] = g[f[4]] || { n: MODELO[f[4]] || f[4], b: 0, a: 0 }); x.b += f[5]; x.a += f[6]; return g }, {}))
    .filter(x => x.a || x.b).sort((x, y) => y.a - x.a)
  const nt = modelos.find(x => x.n === 'New Territory')

  // ── 2. El último mes contra el anterior ──
  const delMes = (l, i) => suma(l, i, i + 1)
  const hFord = esFord(del(base, 'HIBRIDO')), fSel = esFord(base)
  const tres3 = l => ({ prev: delMes(l, ULT - 1), hoy: delMes(l, ULT), anio: delMes(l, 12 + M - 1) })
  const mTot = tres3(fSel), mHib = tres3(hFord)
  // Híbridos Ford por modelo en el mes
  const modMes = [['New Territory', v => v.startsWith('TERRITORY')], ['F-150', v => /^F-?150/.test(v)], ['Escape', v => v.startsWith('ESCAPE')]].map(([n, es]) => {
    const l = [...(cat === 'PICK UPS' ? [] : suv.filas), ...(cat === 'SUV' ? [] : pu.filas)].filter(f => enZona(f[0], zona) && f[1] === 'FORD' && f[3].includes('HYBRID') && es(f[3]))
    return { n, b: suma(l, ULT - 1, ULT, 6), a: suma(l, ULT, ULT + 1, 6) }
  }).filter(x => x.a || x.b)
  const modOrden = [...modMes].sort((x, y) => (x.a - x.b) - (y.a - y.b))
  const serie = [...Array(M).keys()].map(m => ({ mes: may(MES[m].slice(0, 3)), '2025': delMes(hFord, 12 + m), '2026': delMes(hFord, 24 + m) }))
  const v26 = serie.map(x => x['2026'])
  // Titular: el año y el mes, cada uno con su veredicto
  const crec = sel.a - sel.b
  const delAnio = crec > 0 && dResto < 0 ? 'Los híbridos sostienen el crecimiento anual de Ford'
    : crec > 0 && dHib >= crec / 2 ? 'Los híbridos impulsan el crecimiento anual de Ford'
    : crec > 0 ? 'Ford crece en el año' : crec < 0 ? 'Ford cae en el año' : 'Ford se mantiene en el año'
  // El mes se juzga por los híbridos, solo con una base que lo permita
  const delUlt = mHib.prev < 20 ? '' : mHib.hoy < mHib.prev ? `${crec > 0 ? ', aunque' : ' y'} ${delAnio.startsWith('Los híbridos') ? '' : 'sus híbridos '}se desaceleran en ${mes}` : mHib.hoy > mHib.prev ? `${crec < 0 ? ', aunque' : ' y'} ${delAnio.startsWith('Los híbridos') ? '' : 'sus híbridos '}aceleran en ${mes}` : ''
  const titTres = sel.a + sel.b < 20 ? titFord : `${delAnio}${enAmbito ? ` ${enAmbito}` : ''}${delUlt}`
  const otros = { b: sel.b - hib.b, a: sel.a - hib.a }
  // Dos tarjetas con el mismo formato: barra gris antes, barra azul ahora, y el cambio en % con las unidades
  const otrosAnio = { n: 'Gasolina y otros', b: sel.b - hib.b, a: sel.a - hib.a }
  const conNombre = modelos.filter(x => x.n !== 'Maverick').map(x => ({ n: x.n === 'New Territory' ? x.n : `${x.n} híbrid${x.n === 'F-150' ? 'a' : 'o'}`, b: x.b, a: x.a }))
  const fuera = modelos.filter(x => x.n === 'Maverick').reduce((t, x) => ({ b: t.b + x.b, a: t.a + x.a }), { b: 0, a: 0 })
  const restoHib = { b: hib.b - conNombre.reduce((t, x) => t + x.b, 0) - fuera.b, a: hib.a - conNombre.reduce((t, x) => t + x.a, 0) - fuera.a }
  const filasAnio = [...conNombre, { n: 'Otros híbridos', ...restoHib }, otrosAnio].filter(x => x.a || x.b)
  const notaAnio = fuera.a || fuera.b ? `El total incluye además Maverick híbrida: ${num(fuera.b)} → ${num(fuera.a)}.` : ''
  const suman = k => modMes.reduce((t, x) => t + x[k], 0)
  const hibResto = { n: 'Otros híbridos', b: mHib.prev - suman('b'), a: mHib.hoy - suman('a') }
  const filasMes = [...[...modMes].sort((x, y) => (x.a - x.b) - (y.a - y.b)).map(x => ({ ...x, n: x.n === 'New Territory' ? x.n : `${x.n} híbrid${x.n === 'F-150' ? 'a' : 'o'}` })),
    hibResto, { n: 'Gasolina y otros', b: mTot.prev - mHib.prev, a: mTot.hoy - mHib.hoy }].filter(x => x.a || x.b)
  const tarjetasFord = [
    { h: 'En el año', antes: String(2025), ahora: String(2026), filas: filasAnio, b: sel.b, a: sel.a, nota: notaAnio },
    { h: `En ${mes}`, antes: may(mesPrev), ahora: may(mes), filas: filasMes, b: mTot.prev, a: mTot.hoy },
  ]
  const Cambio = ({ a, b }) => <span style={{ fontSize: 14, fontWeight: 800, textAlign: 'right', color: a < b ? '#B91C1C' : a > b ? '#047857' : C.sub }}>{b ? pct(vari(a, b), 0) : a ? 'nuevo' : '—'}</span>
  const rejilla = { display: 'grid', gridTemplateColumns: '116px minmax(0,1fr) 92px 52px', gap: 10, alignItems: 'center' }

  // ── 3. El mercado ──
  // Tres años por combustible: unidades, total y cuánto es híbrido o eléctrico
  const anios = [0, 12, 24].map((ini, i) => {
    const f = FUELS.map(([k, l, color]) => ({ k, l, color, u: suma(del(base, k), ini, ini + M) }))
    const total = f.reduce((t, x) => t + x.u, 0), elec = f[2].u + f[3].u
    return { a: 2024 + i, f, total, elec, peso: part(elec, total) }
  })
  const maxTotal = Math.max(...anios.map(x => x.total), 1)
  const miles = v => (Math.abs(v) >= 1000 ? `${dec(v / 1000, 1)}k` : num(v))
  const [p24, p25, p26] = anios.map(x => x.peso)
  const titMkt = !sel.ma ? 'Sin ventas con esta selección'
    : `${p26 - p25 > p25 - p24 && p25 > p24 ? 'La electrificación acelera: híbridos y eléctricos pasan' : 'Híbridos y eléctricos pasan'} de ${dec(p24, 0)}% a ${dec(p26, 0)}% del mercado${enAmbito ? ` ${enAmbito}` : ''}`
  // Cada tramo escribe su cifra solo si le cabe
  const Barra = ({ partes, ancho, alto, texto }) => {
    const t = partes.reduce((n, x) => n + x.v, 0)
    return <div style={{ display: 'flex', width: `${ancho}%`, height: alto, borderRadius: 8, overflow: 'hidden' }}>
      {partes.filter(x => x.v > 0).map(x => <div key={x.k} title={`${x.l}: ${num(x.v)}`} style={{ width: `${part(x.v, t)}%`, background: x.color, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}>{(part(x.v, t) * ancho) / 100 >= 5.5 ? texto(x.v) : ''}</div>)}
    </div>
  }
  // Filas de la tabla bajo las barras: unidades de cada año, su peso y cuánto cambió
  const filasAnios = [...FUELS.map(([k, l, color], n) => ({ l, color, u: anios.map(x => x.f[n].u) })),
    { l: 'Híbrido + eléctrico', u: anios.map(x => x.elec), fuerte: true },
    { l: 'Total mercado', u: anios.map(x => x.total), fuerte: true }]

  // Híbridos Ford de un modelo en un mes
  const delModelo = (n, i) => {
    const es = n === 'New Territory' ? v => v.startsWith('TERRITORY') : n === 'F-150' ? v => /^F-?150/.test(v) : v => v.startsWith(n.toUpperCase())
    const l = [...(cat === 'PICK UPS' ? [] : suv.filas), ...(cat === 'SUV' ? [] : pu.filas)].filter(f => enZona(f[0], zona) && f[1] === 'FORD' && f[3].includes('HYBRID') && es(f[3]))
    return suma(l, i, i + 1, 6)
  }

  // ── 4. Provincias ──
  const ambitos = ['NAC', 'ZONA', ...PROVS].map(z => {
    const l = de(z), g = verdes(l)
    const u = [0, 12, 24].map(i => suma(g, i, i + M)), w = [0, 12, 24].map((i, n) => +part(u[n], suma(l, i, i + M)).toFixed(1))
    // El cambio se calcula sin redondear
    const exacto = [0, 12, 24].map((i, n) => part(u[n], suma(l, i, i + M)))
    return { k: z, l: z === 'NAC' ? 'País' : NOMBRE[z], u, w, exacto }
  })
  const [pais, zonaO] = ambitos
  const Deltas = ({ x }) => <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
    {[1, 2].map(n => {
      const v = vari(x.u[n], x.u[n - 1])
      return <div key={n} style={{ background: C.bg, borderRadius: 8, padding: '6px 4px', textAlign: 'center' }}>
        <div style={{ fontSize: 10, color: C.mut }}>{2024 + n} vs {2023 + n}</div>
        <div style={{ fontSize: 15, fontWeight: 800, color: col(x.u[n] - x.u[n - 1]) }}>{pct(v, 0)}</div>
        <div style={{ fontSize: 11, color: C.sub }}>{num(x.u[n - 1])} → {num(x.u[n])}</div>
      </div>
    })}
  </div>
  const titProv = `La Zona Orgu ${zonaO.exacto[2] > pais.exacto[2] ? 'está más' : 'está menos'} electrificada que el país: ${dec(zonaO.exacto[2], 1)}% frente a ${dec(pais.exacto[2], 1)}%`

  // ── 5. Competencia ──
  const ranking = k => {
    const g = {}
    del(base, k).forEach(f => { (g[f[3]] = g[f[3]] || []).push(f) })
    const t = medir(del(base, k))
    return Object.entries(g).map(([m, f]) => { const [b, a] = anual(f); return { m, a, b, peso: part(a, t.ma) } }).filter(x => x.a).sort((x, y) => y.a - x.a).map((x, i) => ({ ...x, p: i + 1 }))
  }
  const rankHib = ranking('HIBRIDO'), rankEle = ranking('ELECTRICO BEV')

  const modelosDe = k => m => Object.values(mod.filas.filter(f => f[2] === k && f[3] === m && enZona(f[0], zona) && (!cat || f[1] === cat))
    .reduce((g, f) => { const x = (g[f[4]] = g[f[4]] || { n: f[4], b: 0, a: 0 }); x.b += f[5]; x.a += f[6]; return g }, {})).filter(x => x.a || x.b).sort((x, y) => y.a - x.a)

  // ── 6. Cierre, nacional ──
  const suvH = medir(del(de('NAC', 'SUV'), 'HIBRIDO')), puH = medir(del(de('NAC', 'PICK UPS'), 'HIBRIDO'))
  const hFordN = esFord(del(todo, 'HIBRIDO')), novA = delMes(hFordN, ULT), novB = delMes(hFordN, ULT - 1), novAnio = delMes(hFordN, 12 + M - 1)
  const Chip = ({ activo, onClick, children }) => <button aria-pressed={activo} onClick={onClick} style={{ border: `1px solid ${activo ? C.navy : C.brd}`, background: activo ? C.navy : C.w, color: activo ? C.w : C.sub, borderRadius: 99, padding: '7px 15px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{children}</button>

  return <div>
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '26px 28px' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase' }}>Combustibles · Nacional · YTD 2026 vs 2025</div>
      <h1 style={{ fontSize: 26, color: C.w, margin: '6px 0 6px', lineHeight: 1.3 }}>Híbridos y eléctricos ya son {dec(peso26, 0)} de cada 100 vehículos; {hibN.a - hibN.b > nac.a - nac.b ? 'Ford depende del híbrido' : 'así le va a Ford'}</h1>
      <p style={{ fontSize: 14, color: '#B8D4EE', margin: '0 0 20px' }}>Ford suma {num(hibN.a)} híbridos matriculados ({modelosNac.map(x => `${x.n} ${num(x.a)}`).join(', ')}), {pct(vari(hibN.a, hibN.b), 0)} frente a 2025. En gasolina y diésel pasa de {num(termico.b)} a {num(termico.a)}{eleN.a ? '' : ' y no registra eléctricos'}.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
        {tarjetas.map(([l, v, delta, bien, nota, borde], i) => <div key={l} style={{ background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: '16px 20px', borderLeft: `4px solid ${borde}` }}>
          <div style={{ fontSize: 10, color: '#7BA8D4', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{l}</div>
          <div style={{ fontSize: 32, fontWeight: 700, color: C.w, lineHeight: 1.1 }}>{v}</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: bien ? '#4ade80' : '#f87171', marginTop: 6 }}>{i < 3 ? (bien ? '↑ ' : '↓ ') : ''}{delta}</div>
          <div style={{ fontSize: 12, color: '#B8D4EE', marginTop: 8, lineHeight: 1.45 }}>{nota}</div>
        </div>)}
      </div>
    </div>

    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: C.bg, margin: '14px 0 0', padding: '8px 0', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      {Object.entries(NOMBRE).map(([k, l]) => <Chip key={k} activo={zona === k} onClick={() => setZona(k)}>{l}</Chip>)}
      <span style={{ width: 1, height: 24, background: '#CBD5E1', margin: '0 8px' }} />
      {CATS.map(([k, l]) => <Chip key={l} activo={cat === k} onClick={() => setCat(k)}>{l}</Chip>)}
    </div>

    <Titulo n={`1 · El mercado · ${ambito}`} titulo={titMkt} />
    <div style={caja}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
        {FUELS.map(([k, l, color]) => <span key={k} style={{ fontSize: 12, color: C.sub, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: color }} />{l}</span>)}
      </div>
      {anios.map(x => <div key={x.a} style={{ display: 'grid', gridTemplateColumns: '48px 1fr', gap: 12, marginBottom: 16 }}>
        <b style={{ fontSize: 15, color: C.txt, lineHeight: '46px' }}>{x.a}</b>
        <div>
          <Barra partes={x.f.map(f => ({ ...f, v: f.u }))} ancho={(x.total / maxTotal) * 100} alto={46} texto={miles} />
          <div style={{ marginTop: 5, fontSize: 14, color: C.txt }}><b>{num(x.total)} total</b> <b style={{ color: C.navy, marginLeft: 10, fontSize: 13 }}>{dec(x.peso, 0)}% híbrido o eléctrico</b></div>
        </div>
      </div>)}
      <div style={{ borderTop: `1px solid ${C.brd}`, marginTop: 20, paddingTop: 8, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Combustible', '2024', '% mercado', '2025', '% mercado', 'Var. vs 2024', '2026', '% mercado', 'Var. vs 2025'].map((h, i) => <th key={i} style={{ ...th, textAlign: i ? 'right' : 'left', borderLeft: i === 1 || i === 3 || i === 6 ? `2px solid ${C.brd}` : undefined }}>{h}</th>)}</tr></thead>
          <tbody>{filasAnios.map(f => <tr key={f.l} style={{ background: f.fuerte ? '#F8FAFC' : undefined }}>
            <td style={{ ...td, textAlign: 'left', fontWeight: 700 }}>{f.color && <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: f.color, marginRight: 8 }} />}{f.l}</td>
            {anios.map((x, i) => <Fragment key={x.a}>
              <td style={{ ...td, borderLeft: `2px solid ${C.brd}`, fontWeight: i === 2 ? 800 : 400 }}>{num(f.u[i])}</td>
              <td style={{ ...td, color: C.sub }}>{dec(part(f.u[i], x.total))}%</td>
              {i > 0 && <td style={{ ...td, fontWeight: 700, color: col(f.u[i] - f.u[i - 1]) }}>{f.u[i - 1] >= 100 ? pct(vari(f.u[i], f.u[i - 1]), 0) : `${mas(f.u[i] - f.u[i - 1]) || '0'} un.`}</td>}
            </Fragment>)}
          </tr>)}</tbody>
        </table>
      </div>
    </div>

    <Titulo n={`2 · Híbridos y eléctricos por provincia · ${que}`} titulo={titProv} />
    <div style={caja}>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={[0, 1, 2].map(i => ({ n: String(2024 + i), zona: zonaO.w[i], pais: pais.w[i] }))} margin={{ top: 30, right: 56, left: 8, bottom: 0 }}>
          <CartesianGrid stroke={C.brd} vertical={false} />
          <XAxis dataKey="n" tick={{ fontSize: 13, fontWeight: 700 }} axisLine={false} tickLine={false} padding={{ left: 40, right: 20 }} />
          <YAxis domain={[0, max => Math.ceil((max * 1.15) / 5) * 5]} tick={{ fontSize: 11, fill: C.mut }} tickFormatter={v => `${v}%`} axisLine={false} tickLine={false} />
          <Tooltip formatter={v => `${dec(v)}%`} />
          <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
          <Line dataKey="zona" name="Zona Orgu" stroke={C.navy} strokeWidth={4} dot={{ r: 6, fill: C.navy }} isAnimationActive={false}><LabelList position={zonaO.w[2] >= pais.w[2] ? 'top' : 'bottom'} offset={12} formatter={v => `${dec(v)}%`} style={{ fontSize: 15, fontWeight: 800, fill: C.navy }} /></Line>
          <Line dataKey="pais" name="País" stroke="#8FA6C4" strokeWidth={3} dot={{ r: 5, fill: '#8FA6C4' }} isAnimationActive={false}><LabelList position={zonaO.w[2] >= pais.w[2] ? 'bottom' : 'top'} offset={12} formatter={v => `${dec(v)}%`} style={{ fontSize: 13, fontWeight: 700, fill: C.sub }} /></Line>
        </LineChart>
      </ResponsiveContainer>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 12, marginTop: 8 }}>
        {[zonaO, pais].map(x => <div key={x.k}><div style={{ fontSize: 13, fontWeight: 800, color: x.k === 'ZONA' ? C.navy : C.sub }}>{x.l}</div><Deltas x={x} /></div>)}
      </div>
      <div style={{ ...sub15, borderTop: `1px solid ${C.brd}`, paddingTop: 16, marginTop: 16 }}>Detalle provincial</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
        {ambitos.slice(2).map(x => {
          // Todas las tarjetas usan la misma escala para poder compararlas
          const tope = Math.max(...ambitos.slice(2).flatMap(y => y.w), 1)
          const pt = x.w.map((v, i) => [30 + i * 80, 88 - (v / tope) * 62])
          return <div key={x.k} style={{ border: `${zona === x.k ? 2 : 1}px solid ${zona === x.k ? C.navy : C.brd}`, borderRadius: 12, padding: '10px 12px', textAlign: 'center' }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.txt, textAlign: 'left' }}>{x.l}</div>
            <svg viewBox="0 0 220 112" style={{ width: '100%' }} role="img" aria-label={`${x.l}: ${x.w.map((v, i) => `${2024 + i} ${dec(v)}%`).join(', ')}`}>
              <polyline points={pt.map(a => a.join(',')).join(' ')} fill="none" stroke={C.navy} strokeWidth="2.5" />
              {pt.map(([a, b], i) => <g key={i}>
                <circle cx={a} cy={b} r="4" fill={C.navy} />
                <text x={a} y={b - 9} textAnchor="middle" fontSize="12" fontWeight={i === 2 ? 800 : 600} fill={C.txt}>{dec(x.w[i])}%</text>
                <text x={a} y="108" textAnchor="middle" fontSize="10" fill={C.mut}>{2024 + i}</text>
              </g>)}
            </svg>
            <Deltas x={x} />
          </div>
        })}
      </div>
    </div>
    <Plegable titulo="Ver unidades">
      <Tabla columnas={['Híbridos + eléctricos', '2024', '2025', '2026']} filas={ambitos.map(x => [x.l, ...x.u.map(num)])} />
    </Plegable>

    <Titulo n={`3 · Ford · año y ${mes} · ${ambito}`} titulo={titTres} />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(380px,1fr))', gap: 16, marginBottom: 16 }}>
      {tarjetasFord.map(g => {
        const max = Math.max(...g.filas.map(x => x.a), 1)
        return <div key={g.h} style={{ ...caja, marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
            <span style={{ fontSize: 16, fontWeight: 800, color: C.navy }}>{g.h}</span>
            <span style={{ fontSize: 12, color: C.sub }}>{g.antes} → {g.ahora}</span>
          </div>
          {g.filas.map(x => <div key={x.n} style={{ ...rejilla, padding: '9px 0' }}>
            <span style={{ fontSize: 13, color: C.txt }}>{x.n}</span>
            <span><span style={{ display: 'block', height: 9, borderRadius: 3, background: C.navy, width: x.a ? `${Math.max(2, (x.a / max) * 100)}%` : 0 }} /></span>
            <span style={{ fontSize: 13, color: C.sub, textAlign: 'right' }}>{num(x.b)} → {num(x.a)}</span>
            <Cambio a={x.a} b={x.b} />
          </div>)}
          <div title={g.nota || undefined} style={{ ...rejilla, marginTop: 'auto', borderTop: `1px solid ${C.navy}`, paddingTop: 10 }}>
            <b style={{ fontSize: 14, color: C.txt }}>Total Ford</b>
            <span />
            <b style={{ fontSize: 13, color: C.txt, textAlign: 'right' }}>{num(g.b)} → {num(g.a)}</b>
            <Cambio a={g.a} b={g.b} />
          </div>
        </div>
      })}
    </div>
    <Plegable titulo="Ver tendencia mensual">
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={serie} margin={{ top: 18, right: 4, left: 4, bottom: 0 }}>
          <XAxis dataKey="mes" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis hide />
          <Tooltip formatter={v => num(v)} />
          <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="2025" fill="#CBD5E1" radius={[3, 3, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="2026" fill={C.navy} radius={[3, 3, 0, 0]} isAnimationActive={false}><LabelList position="top" style={{ fontSize: 10, fill: C.txt }} /></Bar>
        </ComposedChart>
      </ResponsiveContainer>
      <div style={{ fontSize: 12, color: C.sub, marginTop: 6 }}>Híbridos Ford por mes. En 2026 van de {num(Math.min(...v26))} a {num(Math.max(...v26))}.</div>
    </Plegable>
    <Plegable titulo="Ver detalle por combustible y modelo">
    <div style={{ overflowX: 'auto', marginBottom: 16 }}>
      <div style={sub15}>Ford por combustible y modelo</div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Combustible y modelo', '2025', '2026', 'Cambio', 'Particip. 2026', 'vs 2025', may(mesPrev), may(mes)].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left', borderLeft: i === 6 ? `2px solid ${C.brd}` : undefined }}>{h}</th>)}</tr></thead>
        <tbody>{[cs[2], cs[0], cs[1], cs[3], { k: 'TOTAL', l: 'Total Ford', ...sel }].map(x => {
          const lf = esFord(x.k === 'TOTAL' ? base : del(base, x.k))
          const fila = (nombre, b, a, ms, dif, ant, hoy, tipo) => <tr key={nombre} style={{ background: tipo === 'total' ? '#EFF6FF' : tipo === 'modelo' ? '#F8FAFC' : undefined }}>
            <td style={{ ...td, textAlign: 'left', fontWeight: tipo === 'modelo' ? 400 : 700, paddingLeft: tipo === 'modelo' ? 28 : 10, color: tipo === 'modelo' ? C.sub : C.txt }}>{nombre}</td>
            <td style={{ ...td, color: C.sub }}>{num(b)}</td><td style={{ ...td, fontWeight: 800 }}>{num(a)}</td>
            <td style={{ ...td, fontWeight: 700, color: col(a - b) }}>{mas(a - b) || '0'}</td>
            <td style={td}>{ms}</td><td style={{ ...td, color: col(dif) }}>{dif === null ? '' : pts(dif)}</td>
            <td style={{ ...td, borderLeft: `2px solid ${C.brd}`, color: C.sub }}>{num(ant)}</td><td style={{ ...td, fontWeight: 800 }}>{num(hoy)}</td>
          </tr>
          return <Fragment key={x.k}>
            {fila(x.l, x.b, x.a, `${dec(x.ms, 2)}%`, x.ms - x.msAnt, suma(lf, ULT - 1, ULT), suma(lf, ULT, ULT + 1), x.k === 'TOTAL' ? 'total' : '')}
            {x.k === 'HIBRIDO' && modelos.map(m => fila(m.n, m.b, m.a, '', null, delModelo(m.n, ULT - 1), delModelo(m.n, ULT), 'modelo'))}
          </Fragment>
        })}</tbody>
      </table>
      <div style={{ fontSize: 11, color: C.mut, marginTop: 8 }}>Participación: Ford sobre todo el mercado de ese combustible.</div>
    </div>
      {[[`${may(mes)} vs ${mesPrev}`, ULT, ULT - 1, 1], ['Últimos 3 meses vs los 3 anteriores', ULT - 2, ULT - 5, 3]].map(([t, a, b, n]) => <div key={t} style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.txt, margin: '6px 0' }}>{t}</div>
        <Tabla columnas={['Combustible', 'Mercado', 'Ford antes', 'Ford ahora', 'Particip.', 'Cambio']} filas={cs.map(x => {
          const l = del(base, x.k), fa = suma(esFord(l), a, a + n), fb = suma(esFord(l), b, b + n), ma = suma(l, a, a + n), mb = suma(l, b, b + n)
          const dif = part(fa, ma) - part(fb, mb)
          return [x.l, pct(vari(ma, mb)), num(fb), num(fa), `${dec(part(fa, ma), 2)}%`, <span style={{ color: col(dif) }}>{pts(dif)}</span>]
        })} />
      </div>)}
        </Plegable>

    <Titulo n={`4 · Competencia · ${ambito}`} titulo="Quién lidera en híbridos y eléctricos" sub="Toca la flechita de una marca para ver sus modelos." />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(430px,1fr))', gap: 16 }}>
      {[['Híbridos', 'HIBRIDO', rankHib], ['Eléctricos', 'ELECTRICO BEV', rankEle]].map(([t, k, r]) => <div key={k} style={{ ...caja, marginBottom: 0 }}>
        <div style={sub15}>{t}</div>
        <Marcas ranking={r} modelos={modelosDe(k)} />
      </div>)}
    </div>
  </div>
}
