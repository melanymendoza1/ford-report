// @ts-nocheck
'use client'
import { Fragment, useEffect, useState } from 'react'
import { BarChart, Bar, LabelList, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import { Paso, herramientas, marca, juntar } from './analisis'

/* Pestaña PU Segmentos. Todo se calcula desde /pu_mensual.json:
   filas = [provincia, segmento, modelo, marca, [unidades por mes desde ene-2024]] */

const C = { night: '#081534', navy: '#133A7C', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', acB: '#EFF6FF' }
const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const ZONAS = [['NAC', 'Nacional'], ['ZONA', 'Zona Orgu'], ['PICHINCHA', 'Pichincha'], ['GUAYAS', 'Guayas'], ['MANABÍ', 'Manabí'], ['EL ORO', 'El Oro']]
const SEGS = [['MID SIZE PICK UPS', 'Mid Size', '#133A7C'], ['FULL SIZE PICK UPS', 'Full Size', '#F59E0B'], ['COMPACT PICK UPS', 'Compact', '#47A8E5']]

const nombre = (lista, k) => (lista.find(x => x[0] === k) || [k, k])[1]
const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const pct = v => (v === null ? '—' : `${v >= 0 ? '+' : ''}${dec(v)}%`)
const entero = v => `${v < 0 ? '−' : ''}${dec(Math.abs(v), 0)}%`
const part = (f, t) => (t ? (f / t) * 100 : 0)
const color = v => (v === null || Math.abs(v) < 0.005 ? C.mut : v > 0 ? C.up : C.dn)
const efecto = d => (Math.abs(d) < 0.05 ? 'mantiene' : d > 0 ? 'gana' : 'pierde')
const flecha = d => (Math.abs(d) < 0.005 ? { v: '= 0,00 pts', color: C.mut } : { v: `${d > 0 ? '▲' : '▼'} ${dec(Math.abs(d), 2)} pts`, color: color(d) })
const celdaVar = (a, b) => (b ? { v: pct((a / b - 1) * 100), color: color(a - b) } : '—')
const enZona = (fila, z) => (z === 'NAC' ? true : z === 'ZONA' ? PROVS.includes(fila[0]) : fila[0] === z)
const rejilla = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(460px,1fr))', columnGap: 20 }
const th = { textAlign: 'right', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '6px 10px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '7px 10px', borderBottom: `1px solid ${C.brd}`, whiteSpace: 'nowrap' }

const Tarjeta = ({ children, titulo, pregunta }) => (
  <div style={{ background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 20, overflowX: 'auto' }}>
    {titulo && <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }}>{pregunta}</div>}
    {titulo && <h3 style={{ margin: '2px 0 14px', fontSize: 17, color: C.txt }}>{titulo}</h3>}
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

// Cada marca se abre para ver sus modelos
const TablaMarcas = ({ filas, modelos }) => {
  const [abiertas, setAbiertas] = useState({})
  const celda = (v, i, extra = {}) => <td key={i} style={{ ...td, textAlign: i ? 'right' : 'left', ...extra }}>{v?.color ? <span style={{ color: v.color }}>{v.v}</span> : v}</td>
  return <table style={{ width: '100%', borderCollapse: 'collapse' }}>
    <thead><tr>{['Marca', 'Puesto', '2025', '2026', 'Var.', 'Particip.'].map((c, i) => <th key={c} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
    <tbody>{filas.map(x => {
      const abierta = abiertas[x.m]
      const fondo = x.m === 'FORD' ? { background: C.acB, fontWeight: 700 } : {}
      return <Fragment key={x.m}>
        <tr style={{ ...fondo, cursor: 'pointer' }} onClick={() => setAbiertas({ ...abiertas, [x.m]: !abierta })}>
          {[<button aria-expanded={!!abierta} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: C.txt }}><span style={{ display: 'inline-block', width: 16, color: C.navy }}>{abierta ? '▾' : '▸'}</span>{x.m}</button>,
            x.p, num(x.b), num(x.a), x.b >= 20 ? celdaVar(x.a, x.b) : '—', `${dec(x.peso)}%`].map((v, i) => celda(v, i))}
        </tr>
        {abierta && modelos(x.m).map(mm => <tr key={mm.n} style={{ background: '#F8FAFC' }}>
          {[mm.n, '', num(mm.b), num(mm.a), mm.b >= 20 ? celdaVar(mm.a, mm.b) : '—', x.a ? `${dec(part(mm.a, x.a), 0)}% de la marca` : '—'].map((v, i) => celda(v, i, { fontSize: 12, color: C.sub, paddingLeft: i ? 10 : 30 }))}
        </tr>)}
      </Fragment>
    })}</tbody>
  </table>
}

export default function PuSegmentos({ respaldo }) {
  const [datos, setDatos] = useState(undefined)
  useEffect(() => { fetch(`/pu_mensual.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : null)).then(setDatos).catch(() => setDatos(null)) }, [])
  if (datos === undefined) return <div style={{ color: C.mut, fontSize: 13 }}>Cargando…</div>
  // Sin el archivo se muestra la hoja anterior
  return datos ? <Hoja datos={datos} /> : respaldo
}

function Hoja({ datos }) {
  const [zona, setZona] = useState('NAC')
  const [segMarcas, setSegMarcas] = useState('MID SIZE PICK UPS')

  const M = datos.mes
  const H = herramientas(M)
  const { ult, rango, YTD26, YTD25, suma, ford, medir } = H
  const YTD24 = rango(0, M)
  const de = z => datos.filas.filter(f => enZona(f, z))
  const delSeg = (filas, k) => filas.filter(f => f[1] === k)
  const segmentos = (filas, ahora = YTD26, antes = YTD25) => {
    const t = medir(filas, ahora, antes)
    return SEGS.map(([k, l, col]) => {
      const x = medir(delSeg(filas, k), ahora, antes)
      return { k, l, col, ...x, peso: part(x.a, t.a), pesoAnt: part(x.b, t.b), aporte: t.a > t.b ? part(x.a - x.b, t.a - t.b) : null }
    })
  }
  const porSubida = (x, y) => (y.a - y.b) - (x.a - x.b)

  const rangoTxt = `enero–${MES_LARGO[M - 1]}`
  const donde = nombre(ZONAS, zona)
  const mesTxt = MES_LARGO[M - 1], mesAnt = MES_LARGO[(M + 10) % 12]

  // ── 1. Nacional ──
  const pais = medir(de('NAC')), nac = segmentos(de('NAC'))
  const motoresNac = [...nac].sort(porSubida).slice(0, 2)
  const titulo = motoresNac[0].aporte >= 90 ? `${motoresNac[0].l} pone casi todo el crecimiento en pick ups` : `${juntar(motoresNac.map(x => x.l))} ponen el ${dec(motoresNac.reduce((t, x) => t + x.aporte, 0), 0)}% del crecimiento en pick ups`

  // ── 2. Zona ──
  const base = de(zona), sel = medir(base), segs = segmentos(base)
  const conFord = segs.filter(x => x.fa + x.fb >= 30).map(x => ({ ...x, d: x.ms - x.msAnt })).sort((x, y) => y.d - x.d)
  const gana = conFord.length && conFord[0].d > 0.05 ? conFord[0] : null
  const pierde = conFord.length && conFord[conFord.length - 1].d < -0.05 ? conFord[conFord.length - 1] : null
  const titDonde = gana && pierde ? `Ford gana en ${gana.l} y pierde en ${pierde.l}`
    : gana ? `Ford gana terreno en ${gana.l}`
    : pierde ? `Ford pierde terreno en ${pierde.l}`
    : `Ford ${efecto(sel.ms - sel.msAnt)} participación en pick ups`

  function pulso() {
    const lugar = zona === 'NAC' ? 'En el país la pick up' : zona === 'ZONA' ? 'En la Zona Orgu la pick up' : `En ${donde} la pick up`
    const dif = sel.v - pais.v
    let t = zona === 'NAC' ? `${lugar} crece ${entero(sel.v)} en el año`
      : Math.abs(dif) < 3 ? `${lugar} crece casi como en el país (${entero(sel.v)} vs ${entero(pais.v)})`
      : `${lugar} crece ${dif > 0 ? 'más' : 'menos'} que en el país (${entero(sel.v)} vs ${entero(pais.v)})`
    const m = medir(base, [ult], [ult - 1])
    const historia = rango(0, ult + 1).map(i => suma(base, [i]))
    if (historia[ult] >= Math.max(...historia)) t += ` y ${mesTxt} fue su mes más alto desde 2024.`
    else if (m.v <= -2) t += `, pero en ${mesTxt} se frenó: ${entero(m.v)} sobre ${mesAnt}.`
    else if (m.v >= 2) t += ` y en ${mesTxt} sube ${entero(m.v)} sobre ${mesAnt}.`
    else t += ` y en ${mesTxt} se mantiene.`
    const motor = [...segs].sort(porSubida)[0]
    if (motor.aporte !== null) t += ` El que más empuja es ${motor.l}: pone el ${dec(motor.aporte, 0)}% del crecimiento.`
    return t
  }
  const gruposDonde = [
    { completo: true, items: sel.a ? [['mercado', pulso()]] : [] },
    ...segs.filter(x => x.fa + x.fb >= 30).map(x => ({ titulo: x.l, items: H.analizar(delSeg(base, x.k), { planas: true }) })),
  ]

  const barras = segs.map(x => ({ n: x.l, '2024': suma(delSeg(base, x.k), YTD24), '2025': x.b, '2026': x.a, 'Ford 2025': x.fb, 'Ford 2026': x.fa }))
  // Delta 2026 vs 2025 sobre la barra; "piso" lo mantiene despegado de los números de Ford cuando la barra es muy baja
  const delta = (campoA, campoB, subir, piso) => ({ x, y, width, height, index }) => {
    const s = segs[index]
    if (!s[campoB]) return null
    const v = (s[campoA] / s[campoB] - 1) * 100
    return <text x={x + width / 2} y={Math.min(y - subir, y + height - piso)} textAnchor="middle" fontSize={12} fontWeight={800} fill={color(v)}>{pct(v)}</text>
  }

  // ── 3. Quién empuja ──
  const orden = [...segs].sort(porSubida)
  const titEmpuja = sel.a > sel.b ? (orden[0].aporte >= 90 ? `${orden[0].l} pone casi todo el crecimiento` : `${orden[0].l} solo pone el ${dec(orden[0].aporte, 0)}% del crecimiento`) : `El mercado de pick ups ${sel.v < 0 ? 'cae' : 'se mantiene'}`
  const provs = ['ZONA', ...PROVS].map(p => ({ k: p, l: nombre(ZONAS, p), t: medir(de(p)), s: segmentos(de(p)) }))
  const rapido = segs.filter(x => x.b >= 100).sort((x, y) => y.v - x.v)[0]
  const gruposEmpuja = [{ items: [
    sel.a > sel.b && ['mirar', `El volumen nuevo está en ${juntar(orden.slice(0, 2).map(x => x.l))}: ${dec(orden[0].aporte + orden[1].aporte, 0)}% del crecimiento ${zona === 'NAC' ? 'nacional' : 'de ' + donde}.`],
    rapido && rapido.k !== orden[0].k && ['mirar', `El que más rápido crece es ${rapido.l} (${pct(rapido.v)}), aunque pesa solo ${dec(rapido.peso, 0)}% de las pick ups.`],
  ].filter(Boolean) }]

  // ── 4. Ford ──
  const ausentes = segs.filter(x => !x.fa && x.a)
  const pesoAusente = ausentes.reduce((t, x) => t + x.peso, 0)
  const titFord = pesoAusente >= 10 ? `Ford no compite en el ${dec(pesoAusente, 0)}% del mercado de pick ups` : 'Ford está en casi todo el mercado de pick ups'
  const marcasDe = k => {
    const g = {}
    delSeg(base, k).forEach(f => { (g[f[3]] = g[f[3]] || []).push(f) })
    const t = suma(delSeg(base, k), YTD26)
    return Object.entries(g).map(([m, f]) => ({ m, a: suma(f, YTD26), b: suma(f, YTD25) })).filter(x => x.a)
      .sort((x, y) => y.a - x.a).map((x, i) => ({ ...x, p: i + 1, peso: part(x.a, t) }))
  }
  const topMarcas = k => {
    const todas = marcasDe(k), top = todas.slice(0, 5), f = todas.find(x => x.m === 'FORD')
    if (f && f.p > 5) top.push(f)
    return top
  }
  const modelosDe = m => {
    const g = {}
    delSeg(base, segMarcas).filter(f => f[3] === m).forEach(f => {
      const x = (g[f[2]] = g[f[2]] || { n: f[2], b: 0, a: 0 })
      x.b += suma([f], YTD25); x.a += suma([f], YTD26)
    })
    return Object.values(g).filter(x => x.a || x.b).sort((x, y) => y.a - x.a || y.b - x.b)
  }
  const gruposFord = segs.filter(x => x.fa >= 10).map(x => {
    const todas = marcasDe(x.k), f = todas.find(y => y.m === 'FORD'), lider = todas[0]
    return { titulo: x.l, items: [
      ['mirar', lider.m === 'FORD' ? `Ford es líder con ${dec(f.peso)}% del segmento.` : `Ford es la marca ${f.p} del segmento. Lidera ${marca(lider.m)} con ${dec(lider.peso, 0)}%; Ford tiene ${dec(f.peso)}%.`],
      [x.ms - x.msAnt > 0.05 ? 'bien' : 'ojo', x.ms - x.msAnt > 0.05 ? `Su participación sube de ${dec(x.msAnt, 2)}% a ${dec(x.ms, 2)}%.`
        : x.ms - x.msAnt < -0.05 ? `Su participación baja de ${dec(x.msAnt, 2)}% a ${dec(x.ms, 2)}% porque el segmento crece ${entero(x.v)} y Ford ${x.fa >= x.fb ? 'menos' : 'cae'}.`
        : `Su participación no se mueve (${dec(x.ms, 2)}%).`],
    ] }
  })

  // ── 5. Doble clic ──
  const cortes = [
    { id: 'mes', t: `${mesTxt} vs ${mesAnt}`, p: 'El último mes', antesL: MES[(M + 10) % 12], ahoraL: MES[M - 1], ahora: [ult], antes: [ult - 1] },
    { id: 'tri', t: `Últimos 3 meses (${MES[(M + 9) % 12]}–${MES[M - 1]}) vs los 3 anteriores (${MES[(M + 6) % 12]}–${MES[(M + 8) % 12]})`, p: 'El trimestre móvil', antesL: '3 antes', ahoraL: 'últimos 3', ahora: rango(ult - 2, 3), antes: rango(ult - 5, 3) },
  ]
  const mesSel = medir(base, [ult], [ult - 1])
  const titClic = !mesSel.fa && !mesSel.fb ? `Ford no registra pick ups en ${mesAnt} ni en ${mesTxt}` : `En ${mesTxt} Ford ${efecto(mesSel.ms - mesSel.msAnt)} participación en pick ups: ${dec(mesSel.msAnt, 2)}% → ${dec(mesSel.ms, 2)}%`
  const gruposClic = [{ items: H.analizar(base, { planas: true }) }]
  const serie = soloFord => rango(24, M).map(i => Object.fromEntries([['mes', MES[i % 12]], ...SEGS.map(([k, l]) => [l, suma(soloFord ? ford(delSeg(base, k)) : delSeg(base, k), [i])])]))

  return <div>
    {/* 1. LO MACRO */}
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '28px 28px 30px' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>Pick ups por segmento · acumulado {rangoTxt} 2026 vs 2025 · Nacional</div>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: C.w, margin: '0 0 4px' }}>{titulo}</h1>
      <p style={{ fontSize: 14, color: '#7BA8D4', margin: '0 0 20px' }}>{num(pais.a)} pick ups vendidas, {pct(pais.v)} vs {num(pais.b)}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 14 }}>
        {nac.map(x => <div key={x.k} style={{ background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: '16px 18px', borderLeft: `4px solid ${x.col}` }}>
          <div style={{ fontSize: 10, color: '#7BA8D4', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{x.l}</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: C.w, lineHeight: 1.1 }}>{num(x.a)}</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: x.a >= x.b ? '#4ade80' : '#f87171', marginTop: 6 }}>{x.a >= x.b ? '↑' : '↓'} {pct(x.v)} vs {num(x.b)}</div>
          <div style={{ fontSize: 12, color: '#B8D4EE', marginTop: 8, lineHeight: 1.45 }}>{dec(x.peso, 0)} de cada 100 pick ups. {x.fa ? `Ford vende ${num(x.fa)}.` : 'Ford no vende aquí.'}</div>
        </div>)}
      </div>
    </div>

    {/* 2. DÓNDE */}
    <Paso n="2" pregunta={`¿Dónde? · ${donde}`} titulo={titDonde} grupos={gruposDonde} />
    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: '#F0F4F8', padding: '8px 0 10px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {ZONAS.map(([k, l]) => <Chip key={k} activo={zona === k} onClick={() => setZona(k)}>{l}</Chip>)}
    </div>
    <div style={{ marginTop: 8 }}>
      <Tarjeta pregunta="Evolución" titulo={`Pick ups por segmento · ${donde} · ${rangoTxt}`}>
        <ResponsiveContainer width="100%" height={360}>
          <BarChart data={barras} barSize={22} margin={{ top: 24, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={C.brd} vertical={false} />
            <XAxis dataKey="n" tick={{ fontSize: 13, fontWeight: 700, fill: C.txt }} interval={0} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: C.mut }} tickFormatter={num} axisLine={false} tickLine={false} />
            <Tooltip formatter={v => num(v)} contentStyle={{ borderRadius: 12 }} />
            <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="2024" fill="#E2E8F0" radius={[6, 6, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="2025" fill="#94A3B8" radius={[6, 6, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="2026" fill="#3B82F6" radius={[6, 6, 0, 0]} isAnimationActive={false}>
              <LabelList content={delta('a', 'b', 6, 26)} />
            </Bar>
            {[['Ford 2025', '#8FA3C8'], ['Ford 2026', C.navy]].map(([k, col]) => <Bar key={k} dataKey={k} fill={col} radius={[6, 6, 0, 0]} minPointSize={2} isAnimationActive={false}>
              <LabelList dataKey={k} position="top" formatter={v => (v ? num(v) : '')} style={{ fontSize: 11, fontWeight: 800, fill: k === 'Ford 2026' ? C.navy : C.mut }} />
              {k === 'Ford 2026' && <LabelList content={delta('fa', 'fb', 20, 44)} />}
            </Bar>)}
          </BarChart>
        </ResponsiveContainer>
      </Tarjeta>
      <Tarjeta pregunta="Detalle" titulo={`Detalle por segmento · ${donde}`}>
        <Tabla columnas={['Segmento', 'Ind 2025', 'Ind 2026', 'Var. ind', 'Ford 2025', 'Ford 2026', 'Var. Ford', 'Particip. Ford']}
          filas={[...segs, { l: 'Total', ...sel }].map(x => ({ destacada: x.l === 'Total', celdas: [x.l, num(x.b), num(x.a), celdaVar(x.a, x.b), num(x.fb), num(x.fa), celdaVar(x.fa, x.fb), `${dec(x.ms, 2)}%`] }))} />
      </Tarjeta>
    </div>

    {/* 3. QUIÉN EMPUJA */}
    <Paso n="3" pregunta={`¿Quién empuja? · ${donde}`} titulo={titEmpuja} grupos={gruposEmpuja} />
    <div style={rejilla}>
      <Tarjeta pregunta="Aporte al crecimiento" titulo="Cuánto del crecimiento pone cada segmento">
        {segs.map(x => <div key={x.k} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 110px', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: C.txt }}>{x.l}</span>
          <div style={{ background: '#F1F5F9', borderRadius: 99, height: 14 }}><div style={{ width: `${Math.max(0, Math.min(100, x.aporte || 0))}%`, height: '100%', borderRadius: 99, background: x.col }} /></div>
          <span style={{ fontSize: 13, textAlign: 'right', color: C.sub }}><b style={{ color: C.txt }}>{x.aporte === null ? '—' : `${dec(x.aporte, 0)}%`}</b> ({x.a >= x.b ? '+' : ''}{num(x.a - x.b)})</span>
        </div>)}
      </Tarjeta>
      <Tarjeta pregunta="Por provincia" titulo="Cuánto crece cada segmento">
        <Tabla columnas={['', 'Pick ups', ...SEGS.map(x => x[1])]}
          filas={provs.map(p => ({ destacada: zona === p.k, celdas: [p.l, celdaVar(p.t.a, p.t.b), ...p.s.map(x => (x.b >= 20 ? celdaVar(x.a, x.b) : '—'))] }))} />
      </Tarjeta>
    </div>

    {/* 4. FORD */}
    <Paso n="4" pregunta={`¿Y Ford? · ${donde}`} titulo={titFord} grupos={gruposFord} />
    <div style={rejilla}>
      <Tarjeta pregunta={`${rangoTxt} 2026 vs 2025`} titulo="¿Dónde gana y pierde Ford?">
        <Tabla columnas={['Segmento', 'Ford 2025', 'Ford 2026', 'Particip. 2025', 'Particip. 2026', 'Cambio']}
          filas={segs.map(x => ({ celdas: [x.l, num(x.fb), num(x.fa), `${dec(x.msAnt, 2)}%`, `${dec(x.ms, 2)}%`, flecha(x.ms - x.msAnt)] }))} />
      </Tarjeta>
      <Tarjeta pregunta="¿Quién lidera?" titulo={`Marcas en ${nombre(SEGS, segMarcas)} · ${donde}`}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {SEGS.map(([k, l]) => <Chip key={k} activo={segMarcas === k} onClick={() => setSegMarcas(k)}>{l}</Chip>)}
        </div>
        <TablaMarcas key={segMarcas + zona} filas={topMarcas(segMarcas)} modelos={modelosDe} />
      </Tarjeta>
    </div>

    {/* 5. DOBLE CLIC */}
    <Paso n="5" pregunta={`Doble clic · ¿qué está pasando ahora? · ${donde}`} titulo={titClic} grupos={gruposClic} />
    <div style={rejilla}>
      {cortes.map(c => (
        <Tarjeta key={c.id} pregunta={c.p} titulo={c.t}>
          <Tabla columnas={['', 'Industria', `Ford ${c.antesL}`, `Ford ${c.ahoraL}`, 'Particip.', 'Cambio']}
            filas={segmentos(base, c.ahora, c.antes).map(x => ({ celdas: [x.l, celdaVar(x.a, x.b), num(x.fb), num(x.fa), `${dec(x.ms, 2)}%`, flecha(x.ms - x.msAnt)] }))} />
        </Tarjeta>
      ))}
    </div>
    <div style={rejilla}>
      {[['Industria por segmento', false], ['Ford por segmento', true]].map(([t, soloFord]) => (
        <Tarjeta key={t} pregunta="Mes a mes 2026" titulo={`${t} · ${donde}`}>
          <ResponsiveContainer width="100%" height={270}>
            <LineChart data={serie(soloFord)} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={C.brd} vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={num} />
              <Tooltip formatter={v => num(v)} />
              <Legend itemSorter={null} wrapperStyle={{ fontSize: 12 }} />
              {SEGS.filter(([k]) => !soloFord || segs.find(x => x.k === k).fa).map(([k, l, col]) => <Line key={k} dataKey={l} stroke={col} strokeWidth={3} dot={{ r: 2 }} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </Tarjeta>
      ))}
    </div>
  </div>
}
