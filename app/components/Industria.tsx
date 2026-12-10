// @ts-nocheck
'use client'
import { useState } from 'react'
import { BarChart, Bar, LabelList, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'
import { Paso, herramientas, marca, juntar } from './analisis'

/* Pestaña Industria. Todo se calcula desde /industria_mensual.json:
   filas = [provincia, categoría, combustible, marca, [unidades por mes desde ene-2024]] */

const C = { night: '#081534', navy: '#133A7C', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', acB: '#EFF6FF', gld: '#F59E0B' }
const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const ZONAS = [['NAC', 'Nacional'], ['ZONA', 'Zona Orgu'], ['PICHINCHA', 'Pichincha'], ['GUAYAS', 'Guayas'], ['MANABÍ', 'Manabí'], ['EL ORO', 'El Oro']]
const CATS = [['AUTOMOV. DE PASAJEROS', 'Automóviles'], ['BUS', 'Buses'], ['CAMION', 'Camiones'], ['PICK UPS', 'Pick Ups'], ['SUV', 'SUV'], ['VAN', 'Vans']]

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

export default function Industria({ datos }) {
  const [zona, setZona] = useState('NAC')

  const M = datos.mes
  // Los meses son posiciones seguidas desde ene-2024
  const rango = (desde, n) => [...Array(n).keys()].map(i => desde + i)
  const YTD26 = rango(24, M), YTD25 = rango(12, M), FY25 = rango(12, 12)
  const ult = 24 + M - 1
  const suma = (filas, ms) => filas.reduce((t, f) => t + ms.reduce((s, i) => s + (f[4][i] || 0), 0), 0)
  const ford = filas => filas.filter(f => f[3] === 'FORD')
  const de = z => datos.filas.filter(f => enZona(f, z))

  // Compara industria y Ford entre dos periodos
  const medir = (filas, ahora = YTD26, antes = YTD25) => {
    const fd = ford(filas)
    const a = suma(filas, ahora), b = suma(filas, antes), fa = suma(fd, ahora), fb = suma(fd, antes)
    return { a, b, fa, fb, ms: part(fa, a), msAnt: part(fb, b), v: varia(a, b), vf: varia(fa, fb) }
  }
  // El año pasado dice cuánto pesan los meses que faltan
  const cierre = filas => {
    const p = suma(filas, YTD25)
    return p ? suma(filas, YTD26) * (suma(filas, FY25) / p) : null
  }

  const rangoTxt = `enero–${MES_LARGO[M - 1]}`
  const donde = nombre(ZONAS, zona)

  // ── 1. Industria nacional ──
  const nac = medir(de('NAC'))
  const tituloNac = Math.abs(nac.ms - nac.msAnt) < 0.05 ? 'Ford crece al ritmo del mercado' : nac.ms > nac.msAnt ? 'Ford crece más que el mercado' : 'El mercado crece más que Ford'
  const kpis = [
    { l: 'Industria YTD', v: num(nac.a), d: `${pct(nac.v)} vs ${num(nac.b)}`, e: `Se vendieron ${num(nac.a - nac.b)} vehículos más que en 2025.`, c: C.sky, up: nac.v >= 0 },
    { l: 'Ford nacional YTD', v: num(nac.fa), d: `${pct(nac.vf)} vs ${num(nac.fb)}`, e: `Ford suma ${num(nac.fa - nac.fb)} unidades sobre 2025.`, c: '#10B981', up: nac.vf >= 0 },
    { l: 'Participación Ford', v: `${dec(nac.ms, 2)}%`, d: `vs ${dec(nac.msAnt, 2)}% en 2025`, e: `${dec(nac.ms, 1)} de cada 100 vehículos vendidos son Ford.`, c: C.gld, up: nac.ms >= nac.msAnt },
    { l: 'Cierre 2026 estimado', v: num(cierre(ford(de('NAC')))), d: `mercado ${num(cierre(de('NAC')))}`, e: 'Unidades Ford si lo que falta del año se comporta como en 2025.', c: '#94A3B8' },
  ]

  // ── 2. Zona elegida ──
  const base = de(zona), sel = medir(base)
  const porCat = CATS.map(([k, l]) => ({ k, l, ...medir(base.filter(f => f[1] === k)) }))
  const motor = [...porCat].sort((x, y) => (y.a - y.b) - (x.a - x.b))[0]
  const conFord = porCat.filter(x => x.fa + x.fb >= 10).map(x => ({ ...x, d: x.ms - x.msAnt })).sort((x, y) => y.d - x.d)
  const zonaT = medir(de('ZONA'))

  const grafico = porCat.map(x => ({ n: x.l, 'Ind 2025': x.b, 'Ind 2026': x.a, 'Ford 2026': x.fa, v: pct(x.v) }))

  // ── 3. Provincias ──
  const provs = PROVS.map(p => ({ k: p, l: nombre(ZONAS, p), ...medir(de(p)) }))
  const graficoProv = provs.map(x => ({ n: x.l, 'Ind 2025': x.b, 'Ind 2026': x.a, 'Ford 2026': x.fa, v: pct(x.v) }))

  const Barras = ({ data, alto }) => (
    <ResponsiveContainer width="100%" height={alto}>
      <BarChart data={data} barSize={26} margin={{ top: 22, right: 10, left: 0, bottom: 0 }}>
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
  )

  // ── 5. Doble clic ──
  const cortes = [
    { id: 'mes', t: `${MES_LARGO[M - 1]} vs ${MES_LARGO[(M + 10) % 12]}`, corto: 'En el último mes', antesL: MES[(M + 10) % 12], ahoraL: MES[M - 1], ahora: [ult], antes: [ult - 1] },
    { id: 'tri', t: `Últimos 3 meses (${MES[(M + 9) % 12]}–${MES[M - 1]}) vs los 3 anteriores (${MES[(M + 6) % 12]}–${MES[(M + 8) % 12]})`, corto: 'En los últimos 3 meses', antesL: '3 antes', ahoraL: 'últimos 3', ahora: rango(ult - 2, 3), antes: rango(ult - 5, 3) },
  ]
  const serie = [...Array(12).keys()].map(m => {
    const fila = { mes: MES[m] }
    ;[2025, 2026].forEach(a => {
      if (a === 2026 && m >= M) return
      const i = (a - 2024) * 12 + m, t = suma(base, [i])
      fila[a] = t
      fila[`ms${a}`] = t ? +part(suma(ford(base), [i]), t).toFixed(2) : 0
    })
    return fila
  })

  // ── Titulares de cada sección ──
  const gana = conFord.length && conFord[0].d > 0.05 ? conFord[0] : null
  const pierde = conFord.length && conFord[conFord.length - 1].d < -0.05 ? conFord[conFord.length - 1] : null
  const titDonde = gana && pierde ? `Ford gana en ${gana.l}, pierde en ${pierde.l}`
    : gana ? `Ford gana terreno en ${gana.l}`
    : pierde ? `Ford pierde terreno en ${pierde.l}`
    : `Ford ${efecto(sel.ms - sel.msAnt)} participación`

  const motores = [...provs].sort((x, y) => (y.a - y.b) - (x.a - x.b)).slice(0, 2)
  const titProv = zonaT.a > zonaT.b
    ? `${motores[0].l} y ${motores[1].l} explican el ${dec(part(motores.reduce((t, x) => t + x.a - x.b, 0), zonaT.a - zonaT.b), 0)}% del crecimiento de la zona`
    : `La Zona Orgu ${cambio(zonaT.v)}`
  const orden = [...provs].sort((x, y) => (y.ms - y.msAnt) - (x.ms - x.msAnt))
  const suben = orden.filter(x => x.ms - x.msAnt > 0.05)
  const resto = orden.filter(x => x.ms - x.msAnt <= 0.05)
  const titFord = suben.length > 1 ? `${suben[0].l} y ${suben[1].l} son donde más sube Ford`
    : suben.length ? `${suben[0].l} es donde más sube Ford`
    : 'Ford no gana participación en ninguna provincia'
  const mesSel = medir(base, [ult], [ult - 1])
  const titClic = `En ${MES_LARGO[M - 1]} Ford ${efecto(mesSel.ms - mesSel.msAnt)} participación: ${dec(mesSel.msAnt, 2)}% → ${dec(mesSel.ms, 2)}%`

  // ── Análisis: qué es bueno, qué preocupa y qué mirar ──
  const H = herramientas(M)
  // Arriba cómo se mueve el mercado de la zona; abajo SUV y Pick Ups
  const gruposDonde = [
    { completo: true, items: [['mercado', pulso()]] },
    ...['SUV', 'PICK UPS'].map(c => ({ titulo: nombre(CATS, c), items: H.analizar(base.filter(f => f[1] === c), { planas: true }) })),
  ]

  function pulso() {
    const pais = medir(de('NAC'))
    const entero = v => `${v < 0 ? '−' : ''}${dec(Math.abs(v), 0)}%`
    const lugar = zona === 'NAC' ? 'El país' : zona === 'ZONA' ? 'La Zona Orgu' : donde
    const dif = sel.v - pais.v
    let t = zona === 'NAC' ? `${lugar} crece ${entero(sel.v)} en el año`
      : Math.abs(dif) < 3 ? `${lugar} crece en el año casi como el país (${entero(sel.v)} vs ${entero(pais.v)})`
      : `${lugar} crece ${dif > 0 ? 'más' : 'menos'} que el país en el año (${entero(sel.v)} vs ${entero(pais.v)})`

    const mes = medir(base, [ult], [ult - 1]), mesPais = medir(de('NAC'), [ult], [ult - 1])
    const historia = rango(0, ult + 1).map(i => suma(base, [i]))
    const m = MES_LARGO[M - 1]
    if (historia[ult] >= Math.max(...historia)) t += `${dif <= -3 ? ', pero' : ' y'} ${m} fue su mes más alto desde 2024.`
    else if (mes.v <= -2) t += `, pero en ${m} se frenó: ${entero(mes.v)} sobre ${MES_LARGO[(M + 10) % 12]}${zona !== 'NAC' && mesPais.v > 0 ? `, mientras el país subió ${entero(mesPais.v)}` : ''}.`
    else if (mes.v >= 2) t += ` y en ${m} sube ${entero(mes.v)} sobre ${MES_LARGO[(M + 10) % 12]}.`
    else t += ` y en ${m} se mantiene igual que en ${MES_LARGO[(M + 10) % 12]}.`

    // La categoría grande que más se aparta del total de la zona
    const ARTICULO = { SUV: ['Los SUV', 'lo'], 'PICK UPS': ['Las pickups', 'lo'], 'AUTOMOV. DE PASAJEROS': ['Los automóviles', 'lo'], CAMION: ['Los camiones', 'lo'] }
    const grandesCat = porCat.filter(x => ARTICULO[x.k] && x.a >= sel.a * 0.1 && x.v !== null)
    const freno = [...grandesCat].sort((x, y) => x.v - y.v)[0], motor_ = [...grandesCat].sort((x, y) => y.v - x.v)[0]
    if (freno && freno.v < sel.v - 8) t += freno.v < 50 ? ` ${ARTICULO[freno.k][0]} lo frenan: ${freno.v < 0 ? 'caen' : 'crecen solo'} ${dec(Math.abs(freno.v), 0)}%.` : ` Lo que menos crece son ${ARTICULO[freno.k][0].toLowerCase()} (${entero(freno.v)}).`
    else if (motor_ && motor_.v > sel.v + 5) t += ` ${ARTICULO[motor_.k][0]} lo empujan: crecen ${entero(motor_.v)}.`
    return t
  }

  const grandes = provs.slice(0, 2), chicas = provs.slice(2)
  const sinAvance = grandes.filter(x => x.ms - x.msAnt <= 0.05)
  const crecenChicas = chicas.filter(x => x.ms - x.msAnt > 0.05)
  const triProv = provs.map(x => ({ ...x, t: medir(de(x.k), rango(ult - 2, 3), rango(ult - 5, 3)) })).sort((x, y) => (x.t.ms - x.t.msAnt) - (y.t.ms - y.t.msAnt))[0]
  const rapida = [...provs].sort((x, y) => y.v - x.v)[0]
  const gruposProv = [{ items: [
    crecenChicas.length && ['bien', `Ford avanza en ${juntar(crecenChicas.map(x => x.l))}, aunque con pocas unidades (${juntar(crecenChicas.map(x => num(x.fa)))} en el año).`],
    sinAvance.length && ['ojo', `${juntar(sinAvance.map(x => x.l))} ${sinAvance.length > 1 ? 'ponen' : 'pone'} el volumen de la zona y ahí Ford no gana participación.`],
    ['mirar', `${rapida.l} es el mercado que más rápido crece (${pct(rapida.v)}).`],
  ].filter(Boolean) }]

  const peor = triProv.t.ms - triProv.t.msAnt < -0.05 ? triProv : null
  const lideresPeor = peor ? H.avanzan(de(peor.k), rango(ult - 2, 3), rango(ult - 5, 3), 3) : []
  const gruposFord = [{ items: [
    sel.fa > sel.fb && ['bien', `Ford vende ${num(sel.fa - sel.fb)} unidades más que en 2025 ${zona === 'NAC' ? 'a nivel nacional' : zona === 'ZONA' ? 'en la Zona Orgu' : 'en ' + donde}.`],
    peor && ['ojo', `Cuidado con ${peor.l}: en los últimos 3 meses la participación de Ford cae de ${dec(peor.t.msAnt, 2)}% a ${dec(peor.t.ms, 2)}%.`],
    lideresPeor.length && ['mirar', `Ahí quienes más avanzan son ${juntar(lideresPeor.map(x => marca(x.m)))}.`],
  ].filter(Boolean) }]

  const gruposClic = [{ items: H.analizar(base) }]

  // Si hay una provincia elegida, las secciones 3 y 4 hablan de ella
  const prov = provs.find(x => x.k === zona)
  let tit3 = titProv, tit4 = titFord, grupos3 = gruposProv, grupos4 = gruposFord
  if (prov) {
    const d = prov.ms - prov.msAnt
    const aporte = part(prov.a - prov.b, zonaT.a - zonaT.b)
    const t3 = medir(base, rango(ult - 2, 3), rango(ult - 5, 3)), d3 = t3.ms - t3.msAnt
    const lideres = H.avanzan(base, rango(ult - 2, 3), rango(ult - 5, 3), 3)
    tit3 = `${donde} pone el ${dec(aporte, 0)}% del crecimiento de la zona`
    tit4 = `En ${donde} Ford ${efecto(d)} participación: ${dec(prov.msAnt, 2)}% → ${dec(prov.ms, 2)}%`
    grupos3 = [{ items: [
      ['mirar', `${donde} es ${dec(part(prov.a, zonaT.a), 0)}% del mercado de la zona y crece ${prov.v > zonaT.v + 3 ? 'más rápido que ella' : prov.v < zonaT.v - 3 ? 'más lento que ella' : 'a su mismo ritmo'} (${pct(prov.v)} vs ${pct(zonaT.v)}).`],
      [d > 0.05 ? 'bien' : 'ojo', `Ford vende ${prov.fa >= prov.fb ? 'más' : 'menos'} (${num(prov.fb)} → ${num(prov.fa)} unidades)${d > 0.05 ? ' y gana participación' : d < -0.05 ? ' y pierde participación' : ', pero no gana participación'}${prov.fa < 150 ? ', todavía con poco volumen' : ''}.`],
      ['mirar', `Su participación Ford (${dec(prov.ms, 2)}%) está ${prov.ms > zonaT.ms + 0.05 ? 'por encima' : prov.ms < zonaT.ms - 0.05 ? 'por debajo' : 'en línea con'}${Math.abs(prov.ms - zonaT.ms) > 0.05 ? ' del' : ' el'} promedio de la zona (${dec(zonaT.ms, 2)}%).`],
    ] }]
    grupos4 = [{ items: [
      prov.fa > prov.fb && ['bien', `En el año Ford vende ${num(prov.fa - prov.fb)} unidades más que en 2025.`],
      d3 < -0.05 ? ['ojo', `En los últimos 3 meses la participación cae de ${dec(t3.msAnt, 2)}% a ${dec(t3.ms, 2)}% (${num(t3.fb)} → ${num(t3.fa)} unidades).`]
        : d3 > 0.05 ? ['bien', `En los últimos 3 meses la participación sube de ${dec(t3.msAnt, 2)}% a ${dec(t3.ms, 2)}% (${num(t3.fb)} → ${num(t3.fa)} unidades).`]
        : ['mirar', `En los últimos 3 meses la participación se mantiene (${dec(t3.ms, 2)}%).`],
      lideres.length && ['mirar', `En ese periodo quienes más avanzan son ${juntar(lideres.map(x => marca(x.m)))}.`],
    ].filter(Boolean) }]
  }

  const total = { l: 'Total', ...sel }
  const celdaFordVar = x => (x.fb ? celdaVar(x.fa, x.fb) : '—')

  return <div>
    {/* 1. LO MACRO */}
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '28px 28px 30px' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>{MES_LARGO[M - 1]} 2026 · acumulado {rangoTxt} vs mismo periodo 2025 · Nacional</div>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: C.w, margin: '0 0 4px' }}>{tituloNac}</h1>
      <p style={{ fontSize: 14, color: '#7BA8D4', margin: '0 0 20px' }}>Industria {pct(nac.v)} vs Ford {pct(nac.vf)}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
        {kpis.map(k => <div key={k.l} style={{ background: 'rgba(255,255,255,.07)', borderRadius: 14, padding: '16px 20px', borderLeft: `4px solid ${k.c}` }}>
          <div style={{ fontSize: 10, color: '#7BA8D4', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>{k.l}</div>
          <div style={{ fontSize: 32, fontWeight: 700, color: C.w, lineHeight: 1.1 }}>{k.v}</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: k.up === undefined ? '#B8D4EE' : k.up ? '#4ade80' : '#f87171', marginTop: 6 }}>{k.up === undefined ? '' : k.up ? '↑ ' : '↓ '}{k.d}</div>
          <div style={{ fontSize: 12, color: '#B8D4EE', marginTop: 8, lineHeight: 1.45 }}>{k.e}</div>
        </div>)}
      </div>
    </div>

    {/* 2. ZONA ELEGIDA */}
    <Paso n="2" pregunta={`¿Dónde? · ${donde}`} titulo={titDonde} grupos={gruposDonde} />
    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: '#F0F4F8', padding: '8px 0 10px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {ZONAS.map(([k, l]) => <button key={k} onClick={() => setZona(k)} style={{ border: `1px solid ${zona === k ? C.navy : C.brd}`, background: zona === k ? C.navy : C.w, color: zona === k ? C.w : C.sub, borderRadius: 99, padding: '9px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{l}</button>)}
    </div>
    <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16, marginBottom: 20 }}>
      {[
        [`Industria ${donde}`, num(sel.a), `vs ${num(sel.b)} un. (2025)`, '#3B82F6'],
        [`Ford ${donde}`, num(sel.fa), `vs ${num(sel.fb)} un. (2025)`, C.navy],
        ['Crecimiento', pct(sel.v), `industria · Ford ${pct(sel.vf)}`, C.up],
        ['Participación Ford', `${dec(sel.ms, 2)}%`, `vs ${dec(sel.msAnt, 2)}% en 2025`, C.gld],
      ].map(([l, v, s, c]) => <div key={l} style={{ background: C.w, border: `1px solid ${C.brd}`, borderLeft: `4px solid ${c}`, borderRadius: 16, padding: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: C.mut, marginBottom: 8 }}>{l}</div>
        <div style={{ fontSize: 28, fontWeight: 700, color: C.txt, lineHeight: 1 }}>{v}</div>
        <div style={{ fontSize: 12, color: C.sub, marginTop: 6 }}>{s}</div>
      </div>)}
    </div>
    <Tarjeta pregunta="Por categoría" titulo={`${donde} · industria y Ford, ${rangoTxt}`}>
      <Barras data={grafico} alto={300} />
    </Tarjeta>
    <Tarjeta pregunta="Detalle" titulo={`Detalle por categoría · ${donde}`}>
      <Tabla columnas={['Categoría', 'Ind 2025', 'Ind 2026', 'Var. ind', 'Ford 2025', 'Ford 2026', 'Var. Ford', 'Particip. Ford']}
        filas={[...porCat, total].map(x => ({ destacada: x.l === 'Total', celdas: [x.l, num(x.b), num(x.a), celdaVar(x.a, x.b), num(x.fb), num(x.fa), celdaFordVar(x), `${dec(x.ms, 2)}%`] }))} />
    </Tarjeta>

    {/* 3. PROVINCIAS */}
    <Paso n="3" pregunta="¿Quién empuja? · Zona Orgu, desempeño por provincia" titulo={tit3} grupos={grupos3} />
    <Tarjeta>
      <Barras data={graficoProv} alto={280} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginTop: 12 }}>
        {provs.map(x => <div key={x.k} style={{ textAlign: 'center', padding: '12px 6px', borderRadius: 12, background: zona === x.k ? C.acB : '#F8FAFC' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.navy }}>{x.l}</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: color(x.v), marginTop: 4 }}>{pct(x.v)} vs {num(x.b)} un.</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: C.txt, marginTop: 8, lineHeight: 1 }}>{dec(part(x.a - x.b, zonaT.a - zonaT.b), 0)}%</div>
          <div style={{ fontSize: 11, color: C.mut }}>aporte al crecimiento de la zona</div>
          <div style={{ fontSize: 12, color: C.navy, fontWeight: 600, marginTop: 8 }}>Particip. Ford {dec(x.ms, 2)}% <span style={{ color: color(x.ms - x.msAnt) }}>({flecha(x.ms - x.msAnt).v})</span></div>
        </div>)}
      </div>
    </Tarjeta>

    {/* 4. FORD */}
    <Paso n="4" pregunta="¿Dónde gana y pierde Ford?" titulo={tit4} grupos={grupos4} />
    <div style={rejilla}>
      {[['Por zona y provincia', ZONAS.map(([k, l]) => ({ k, l, ...medir(de(k)) })), zona], [`Por categoría · ${donde}`, [...porCat].sort((x, y) => y.fa - x.fa), '']].map(([t, filas, s]) => (
        <Tarjeta key={t} pregunta={`${rangoTxt} 2026 vs 2025`} titulo={t}>
          <Tabla columnas={['', 'Ford 2025', 'Ford 2026', 'Var.', 'Particip. 2026', 'Cambio']}
            filas={filas.map(x => ({ destacada: s === x.k, celdas: [x.l, num(x.fb), num(x.fa), celdaFordVar(x), `${dec(x.ms, 2)}%`, flecha(x.ms - x.msAnt)] }))} />
        </Tarjeta>
      ))}
    </div>

    {/* 5. DOBLE CLIC */}
    <Paso n="5" pregunta={`Doble clic · ¿qué está pasando ahora? · ${donde}`} titulo={titClic} grupos={gruposClic} />
    <div style={rejilla}>
      {cortes.map(c => (
        <Tarjeta key={c.id} pregunta={c.id === 'mes' ? 'El último mes' : 'El trimestre móvil'} titulo={c.t}>
          <Tabla columnas={['', 'Industria', `Ford ${c.antesL}`, `Ford ${c.ahoraL}`, 'Particip.', 'Cambio']}
            filas={ZONAS.map(([k, l]) => { const x = medir(de(k), c.ahora, c.antes); return { destacada: zona === k, celdas: [l, celdaVar(x.a, x.b), num(x.fb), num(x.fa), `${dec(x.ms, 2)}%`, flecha(x.ms - x.msAnt)] } })} />
        </Tarjeta>
      ))}
    </div>
    <Tarjeta pregunta="Mes a mes" titulo={`2026 contra 2025 · ${donde}`}>
      <div style={rejilla}>
        {[['Industria (unidades)', [[2025, '#9DB4D0'], [2026, C.navy]], ''], ['Participación Ford (%)', [['ms2025', '#9DB4D0'], ['ms2026', C.navy]], '%']].map(([t, lineas, u]) => (
          <div key={t}>
            <div style={{ fontSize: 12, color: C.sub, marginBottom: 8, fontWeight: 600 }}>{t}</div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={serie} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={C.brd} vertical={false} />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => (u ? `${dec(v, 1)}%` : num(v))} />
                <Tooltip formatter={v => (u ? `${dec(v, 2)}%` : num(v))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {lineas.map(([k, col]) => <Line key={k} dataKey={k} name={String(k).replace('ms', '')} stroke={col} strokeWidth={String(k).includes('2026') ? 3 : 2} dot={{ r: 2 }} isAnimationActive={false} />)}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>
    </Tarjeta>
  </div>
}
