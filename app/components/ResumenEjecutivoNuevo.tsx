// @ts-nocheck
'use client'
import { Fragment, useEffect, useState } from 'react'
import { BarChart, Bar, Cell, LabelList, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts'

/* Resumen Ejecutivo (nuevo): de lo nacional a la zona, las provincias y los modelos.
   industria_mensual.json  [provincia, categoría, combustible, marca, meses]  → mercado y Ford
   datos_suv / datos_pickups [provincia, marca, modelo, versión, segmento, franja, meses] → modelos
   Los meses empiezan en enero 2024. Los textos salen de las cifras: no atribuyen causas. */

const C = { navy: '#133A7C', night: '#081534', sky: '#47A8E5', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', amb: '#D97706', bg: '#F0F4F8' }
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const NOMBRE = { NAC: 'Nacional', ZONA: 'Zona Orgu', PICHINCHA: 'Pichincha', GUAYAS: 'Guayas', 'MANABÍ': 'Manabí', 'EL ORO': 'El Oro' }
const MODELOS = [['New Territory', v => v.startsWith('TERRITORY') && v.includes('HYBRID')], ['Territory anterior', v => v.startsWith('TERRITORY') && !v.includes('HYBRID')], ['Escape', v => v.startsWith('ESCAPE')], ['Everest', v => v.startsWith('EVEREST')], ['Explorer', v => v.startsWith('EXPLORER')],
  ['Bronco', v => v.startsWith('BRONCO')], ['Expedition', v => v.includes('EXPEDITION')], ['Ranger', v => v.startsWith('RANGER')], ['F-150', v => /^F-?150/.test(v)]]
const MINIMO = 20 // menos unidades en el mes que esto: sin semáforo ni porcentaje

const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const vari = (a, b) => (b ? (a / b - 1) * 100 : null)
const pct = (v, d = 0) => (v === null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${dec(Math.abs(v), d)}%`)
const mas = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v))}`
const col = v => (v > 0 ? C.up : v < 0 ? C.dn : C.mut)
const may = t => t.charAt(0).toUpperCase() + t.slice(1)
const enZona = (p, z) => (z === 'NAC' ? true : z === 'ZONA' ? PROVS.includes(p) : p === z)

const caja = { background: C.w, border: `1px solid ${C.brd}`, borderRadius: 14, padding: 20, marginBottom: 16 }
const rotulo = { fontSize: 11, color: C.sky, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }
const th = { textAlign: 'right', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '8px 10px', borderBottom: `2px solid ${C.brd}` }
const td = { textAlign: 'right', fontSize: 13, color: C.txt, padding: '9px 10px', borderBottom: `1px solid ${C.brd}` }
const Punto = ({ c }) => <span style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 99, background: c, flexShrink: 0 }} />

export default function ResumenEjecutivoNuevo() {
  const [d, setD] = useState(undefined)
  useEffect(() => {
    const u = n => fetch(`/${n}?v=${Date.now()}`).then(r => { if (!r.ok) throw new Error(n); return r.json() })
    const decis = fetch(`/decisiones.json?v=${Date.now()}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}))
    Promise.all([...['industria_mensual.json', 'datos_suv.json', 'datos_pickups.json'].map(u), decis]).then(([ind, suv, pu, decis]) => setD({ ind, suv, pu, decis })).catch(() => setD(null))
  }, [])
  if (!d) return <div style={{ color: C.mut, fontSize: 13 }}>{d === null ? 'No se pudieron leer los datos.' : 'Cargando…'}</div>
  return <Hoja {...d} />
}

function Hoja({ ind, suv, pu, decis }) {
  const [zona, setZona] = useState('NAC')
  const [detalle, setDetalle] = useState(false)
  const [mensual, setMensual] = useState(false)
  const M = ind.mes
  const ULT = 24 + M - 1, ANT = 12 + M - 1, PREV = ULT - 1
  const mes = MES[M - 1], mesPrev = MES[(M + 10) % 12]

  const suma = (l, i, a, b) => l.reduce((t, f) => { for (let k = a; k < b; k++) t += f[i][k] || 0; return t }, 0)
  const modelos = [...suv.filas, ...pu.filas].filter(f => f[1] === 'FORD')

  // Todo lo que se dice de un ámbito sale de aquí
  const medir = z => {
    const todo = ind.filas.filter(f => enZona(f[0], z)), ford = todo.filter(f => f[3] === 'FORD')
    const mods = modelos.filter(f => enZona(f[0], z))
    const anio = (l, i) => [suma(l, i, 12, 12 + M), suma(l, i, 24, 24 + M)]
    const [b, a] = anio(ford, 4), [mb, ma] = anio(todo, 4)
    const [tb, ta] = anio(mods.filter(f => f[3].startsWith('TERRITORY') && f[3].includes('HYBRID')), 6)
    const nov = suma(ford, 4, ULT, ULT + 1), novAnt = suma(ford, 4, ANT, ANT + 1)
    const cat = c => anio(ford.filter(f => f[1] === c), 4)
    const porModelo = [...MODELOS, ['Otros Ford', v => !MODELOS.some(([, es]) => es(v))]].map(([n, es]) => {
      const l = mods.filter(f => es(f[3])); const [mB, mA] = anio(l, 6)
      return { n, b: mB, a: mA, nov: suma(l, 6, ULT, ULT + 1), novAnt: suma(l, 6, ANT, ANT + 1), prev: suma(l, 6, PREV, PREV + 1) }
    })
    // Autos, van y camión no vienen por modelo: se suman a "Otros Ford" para que cuadre con el total
    const o = porModelo[porModelo.length - 1]
    const falta = (campo, total) => { o[campo] += total - porModelo.reduce((t, x) => t + x[campo], 0) }
    falta('b', b); falta('a', a); falta('nov', nov); falta('novAnt', novAnt); falta('prev', suma(ford, 4, PREV, PREV + 1))
    return {
      z, a, b, ma, mb, v: vari(a, b), mv: vari(ma, mb), ms: ma ? (a / ma) * 100 : 0, msAnt: mb ? (b / mb) * 100 : 0,
      nov, novAnt, vNov: vari(nov, novAnt), mNov: vari(suma(todo, 4, ULT, ULT + 1), suma(todo, 4, ANT, ANT + 1)),
      ta, tb, sinA: a - ta, sinB: b - tb, vSin: vari(a - ta, b - tb),
      pu: cat('PICK UPS'), mpu: anio(todo.filter(f => f[1] === 'PICK UPS'), 4), suv: cat('SUV'), hib: anio(ford.filter(f => f[2] === 'HIBRIDO'), 4),
      porModelo, ult3: suma(ford, 4, ULT - 2, ULT + 1), dicAnt: suma(ford, 4, 23, 24), fyAnt: suma(ford, 4, 12, 24),
    }
  }

  const nac = medir('NAC'), zon = medir('ZONA'), provs = PROVS.map(medir)
  const sel = zona === 'NAC' ? nac : zona === 'ZONA' ? zon : provs[PROVS.indexOf(zona)]
  const chico = x => x.nov < MINIMO && x.novAnt < MINIMO
  const parte = x => (x.ms - x.msAnt > 0.05 ? 'gana' : x.ms - x.msAnt < -0.05 ? 'pierde' : x.ms < x.msAnt - 0.005 ? 'pierde ligeramente' : 'mantiene')
  const semNov = x => (x.vNov === null || chico(x) ? C.mut : x.vNov >= x.mNov ? C.up : x.vNov < 0 ? C.dn : C.amb)
  const crece = v => (v >= 0 ? `crece ${dec(v, 0)}%` : `cae ${dec(-v, 0)}%`)

  const lineas = x => [
    [x.v >= x.mv - 0.5 ? C.up : C.amb, `Ford ${crece(x.v)} en el año, ${Math.abs(x.v - x.mv) < 0.5 ? 'a la par del' : x.v > x.mv ? 'por encima del' : 'por debajo del'} mercado (${pct(x.mv)}), y ${parte(x)} participación: ${dec(x.msAnt, 2)}% → ${dec(x.ms, 2)}%.`],
    [semNov(x), `En ${mes} Ford ${crece(x.vNov)} frente a ${mes} del año pasado (${num(x.novAnt)} → ${num(x.nov)}), mientras el mercado ${crece(x.mNov)}.`],
    [x.vSin < 0 ? C.amb : C.up, `Sin New Territory, el portafolio ${x.vSin < 0 ? 'caería' : 'crecería'} ${dec(Math.abs(x.vSin), 0)}% (${num(x.sinB)} → ${num(x.sinA)}).`],
  ]

  const bloque = (n, x) => <div style={caja}>
    <div style={rotulo}>{n} · {NOMBRE[x.z]}</div>
    {lineas(x).map(([c, t]) => <div key={t} style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10, fontSize: 15, color: C.txt }}><Punto c={c} />{t}</div>)}
  </div>

  // ── Provincias ──
  const aporteZona = zon.a - zon.b
  const mayor = [...provs].sort((x, y) => (y.a - y.b) - (x.a - x.b))[0]
  const lectura = x => {
    const sube = x.ms >= x.msAnt, aporte = x.a - x.b
    if (x.b < 100) return aporte >= 50 ? 'Crecimiento real, sobre una base todavía pequeña' : 'Avance pequeño en términos absolutos'
    if (x === mayor && !sube) return `Mayor aporte anual, pero crece menos que su mercado${x.vNov < 0 ? ' y se debilita al cierre' : ''}`
    if (sube && x.vSin < 0) return `Mejora, pero el resultado depende de New Territory`
    return sube ? 'Gana participación' : 'Crece menos que su mercado'
  }

  // ── Encabezado del ámbito elegido (el titular grande se queda en lo nacional) ──
  const encabezado = x => {
    const dif = x.ms - x.msAnt, poco = Math.abs(dif) < 0.05 ? ' ligeramente' : ''
    const share = Math.abs(dif) < 0.005 ? 'mantiene participación' : `${dif > 0 ? 'gana' : 'pierde'}${poco} participación`
    const sinT = x.vSin < 0 ? `sin New Territory ${x.z === 'ZONA' ? 'el portafolio cae' : 'cae'} ${dec(-x.vSin, 0)}%` : null
    const enMes = !chico(x) && x.vNov !== null ? `${crece(x.vNov)} en ${mes}` : null
    if (x.z === 'NAC') return `${may(share)}${enMes ? ` y ${enMes}` : ''}.`
    if (x.z === 'ZONA') return `${may(share)}${sinT ? `, ${dif < -0.005 ? 'y' : 'pero'} ${sinT}` : ''}.`
    if (x.b < 100) return `${x.a >= x.b ? 'Suma' : 'Resta'} ${num(Math.abs(x.a - x.b))} unidades y ${dif > 0 ? 'mejora participación' : share}, ${x.a >= 50 ? 'todavía sobre una base reducida' : 'con un volumen aún pequeño'}.`
    if (x.z === mayor.z && x.a > x.b) return `Es la mayor aportante al crecimiento, ${dif < -0.005 ? 'pero' : 'y'} ${share}${enMes && x.vNov < 0 ? ` y ${enMes}` : ''}.`
    return `${x.a >= x.b ? 'Crece' : 'Cae'} y ${share}${sinT ? `, aunque ${sinT}` : ''}.`
  }

  // ── Semáforos del ámbito elegido ──
  const pequena = sel.b < 100 // base chica: se habla en unidades, el porcentaje no va de titular
  const puV = vari(sel.pu[1], sel.pu[0]), mpuV = vari(sel.mpu[1], sel.mpu[0]), suvV = vari(sel.suv[1], sel.suv[0]), hibV = vari(sel.hib[1], sel.hib[0])
  const un = (b, a) => `${num(b)} → ${num(a)} unidades`
  const tSin = sel.vSin >= 0 ? 'El resto del portafolio también crece' : sel.a >= sel.b ? 'New Territory sostiene el resultado' : 'El resto del portafolio cae'
  const tPu = puV === null ? 'Pick Ups sin comparación' : puV < 0 ? `Pick Ups cae ${dec(-puV, 0)}%` : puV < mpuV ? 'Pick Ups crece menos que su mercado' : `Pick Ups crece ${dec(puV, 0)}%`
  const tarjetas = [
    [semNov(sel), `${may(mes)} frente a ${mes} del año pasado`, chico(sel) ? `${num(sel.nov)} ${sel.nov === 1 ? 'unidad' : 'unidades'} en el mes (${num(sel.novAnt)} hace un año): base muy chica para dar un veredicto.` : `Ford ${num(sel.novAnt)} → ${num(sel.nov)} (${pct(sel.vNov)}). Mercado ${pct(sel.mNov)}.`],
    pequena
      ? [sel.sinA < sel.sinB || sel.pu[1] < sel.pu[0] ? C.amb : C.up, 'Crecimiento sobre una base pequeña', `Sin New Territory: ${un(sel.sinB, sel.sinA)}. Pick Ups Ford: ${un(sel.pu[0], sel.pu[1])}.`]
      : [sel.vSin < 0 || puV < mpuV ? C.amb : C.up, `${tSin}; ${tPu}`, `Sin New Territory: ${pct(sel.vSin)}. Pick Ups Ford ${pct(puV)} en un mercado que ${crece(mpuV)} (${num(sel.pu[0])} → ${num(sel.pu[1])}).`],
    [sel.suv[1] > sel.suv[0] ? C.up : C.amb, 'SUV e híbridos', pequena ? `SUV Ford: ${un(sel.suv[0], sel.suv[1])}. Híbridos: ${un(sel.hib[0], sel.hib[1])}.` : `SUV Ford ${pct(suvV)} (${num(sel.suv[0])} → ${num(sel.suv[1])}). Híbridos ${pct(hibV)} (${num(sel.hib[0])} → ${num(sel.hib[1])}).`],
  ]

  // ── Puente ──
  const terr = sel.ta - sel.tb, resto = sel.sinA - sel.sinB
  const tope = Math.max(sel.b, sel.b + terr, sel.a, 1)
  const pasos = [['Ford 2025', 0, sel.b, '#94A3B8', num(sel.b)], ['New Territory', sel.b, sel.b + terr, terr >= 0 ? C.up : C.dn, mas(terr)], ['Resto del portafolio', sel.b + terr, sel.a, resto >= 0 ? C.up : C.dn, mas(resto)], ['Ford 2026', 0, sel.a, C.navy, num(sel.a)]]
  const mod = n => sel.porModelo.find(x => x.n === n)
  const junto = { b: mod('New Territory').b + mod('Escape').b, a: mod('New Territory').a + mod('Escape').a }

  // ── Qué explica numéricamente el mes ──
  const total = c => sel.porModelo.reduce((t, x) => t + x[c], 0)
  const lista = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0])
  const nombres = xs => lista(xs.map(x => `${x.n === 'Otros Ford' ? 'otros Ford' : x.n} (${mas(x.d)})`))
  const frase = campo => {
    const antes = campo === 'novAnt' ? sel.novAnt : total('prev'), dif = sel.nov - antes
    const cifras = `(${num(antes)} → ${num(sel.nov)})`
    if (sel.nov < MINIMO && antes < MINIMO) return `${cifras}: base reducida; son muy pocas unidades para atribuir el cambio a un modelo.`
    const cambios = sel.porModelo.map(x => ({ n: x.n, d: x.nov - x[campo] }))
    const sube = cambios.filter(x => x.d > 0).sort((x, y) => y.d - x.d), baja = cambios.filter(x => x.d < 0).sort((x, y) => x.d - y.d)
    if (!sube.length && !baja.length) return `${cifras}: ningún modelo cambia.`
    if (!dif) return `${cifras}: las caídas en ${nombres(baja)} se compensan con avances en ${nombres(sube)}.`
    if (dif < 0) return `${cifras}: la caída se concentra en ${nombres(baja.slice(0, 2))}${sube.length ? `, compensada en parte por ${nombres(sube.slice(0, 2))}` : ''}.`
    return `${cifras}: el crecimiento se explica principalmente por ${nombres(sube.slice(0, 3))}${baja.length ? `, compensado en parte por ${nombres(baja.slice(0, 2))}` : ''}.`
  }

  // ── Rango de cierre ──
  const cierres = [
    [`Diciembre igual que ${mes}`, sel.a + sel.nov],
    ['Diciembre igual al promedio de los últimos 3 meses', sel.a + sel.ult3 / 3],
    ['Diciembre replica la estacionalidad observada en 2025', sel.b ? sel.a * (sel.fyAnt / sel.b) : null],
  ].filter(x => x[1] !== null).sort((x, y) => x[1] - y[1])

  // ── Modelos (mismas tarjetas y mismo conteo que Ford Portfolio y las pestañas) ──
  const DEFS = [
    ['New Territory', v => v.startsWith('TERRITORY') && v.includes('HYBRID'), 'h25', 'suv'],
    ['Escape gasolina', v => v.startsWith('ESCAPE') && !/HYBRID|HEV/.test(v), 'g25', 'suv'],
    ['Escape híbrida', v => v.startsWith('ESCAPE') && /HYBRID|HEV/.test(v), 'h40', 'suv'],
    ['Everest', v => v.startsWith('EVEREST'), 's5070', 'suv'],
    ['Explorer Active', v => v.startsWith('EXPLORER') && !v.includes('PLATINUM'), 's70100', 'suv'],
    ['Explorer Platinum', v => v.startsWith('EXPLORER') && v.includes('PLATINUM'), 's70100', 'suv'],
    ['Bronco Badlands', v => v.startsWith('BRONCO'), 's100br', 'suv'],
    ['Expedition Platinum', v => v.includes('EXPEDITION'), 's100ex', 'suv'],
    ['Ranger XL', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TM /.test(v + ' '), 'pdtm', 'pu'],
    ['Ranger XLT', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TA /.test(v + ' ') && !v.includes('LIMITED'), 'pdta', 'pu'],
    ['Ranger Limited', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TA /.test(v + ' ') && v.includes('LIMITED'), 'pdta', 'pu'],
    ['Ranger Raptor', v => v.startsWith('RANGER RAPTOR'), null, 'pu'],
    ['F-150 XLT', v => /^F-?150/.test(v) && v.includes('XLT'), 'pfull', 'pu'],
    ['F-150 Lariat', v => /^F-?150/.test(v) && v.includes('LARIAT'), 'pfull', 'pu'],
    ['F-150 Platinum', v => /^F-?150/.test(v) && v.includes('PLATINUM'), 'pfull', 'pu'],
    ['F-150 Raptor', v => /^F-?150/.test(v) && v.includes('RAPTOR'), null, 'pu'],
  ]
  const filasFord = { suv: suv.filas.filter(f => f[1] === 'FORD' && enZona(f[0], zona)), pu: pu.filas.filter(f => f[1] === 'FORD' && enZona(f[0], zona)) }
  const tarj = DEFS.map(([n, es, tab, grupo]) => {
    const l = filasFord[grupo].filter(f => es(f[3]) && (!tab || !decis?.[tab] || decis[tab][`FORD|${f[3]}`] === 'entra') && !(tab === 'pfull' && /F-?(350|450)/i.test(f[3])))
    return { n, b: suma(l, 6, 12, 12 + M), a: suma(l, 6, 24, 24 + M) }
  }).filter(x => x.a || x.b).map(x => ({ ...x, d: x.a - x.b })).sort((x, y) => y.d - x.d)
  const sube = tarj.filter(x => x.d > 0), baja = tarj.filter(x => x.d < 0)

  // ── Gráficas: textos y datos ──
  const ambitos = [nac, zon, ...provs]
  const partData = ambitos.map(x => ({ n: NOMBRE[x.z], '2025': x.msAnt, '2026': x.ms, l25: `${dec(x.msAnt, 2)}%`, l26: `${dec(x.ms, 2)}%` }))
  const vsData = ambitos.map(x => ({ n: NOMBRE[x.z], Mercado: x.mv, Ford: x.b >= 20 ? x.v : 0, lm: pct(x.mv), lf: x.b >= 20 ? pct(x.v) : `${mas(x.a - x.b)} un.` }))
  const rotuloDer = (campo) => ({ x, y, width, height, index }) => {
    const d = vsData[index]
    if (!d) return null
    const v = d[campo === 'lm' ? 'Mercado' : 'Ford'], izq = v < 0
    const px = izq ? Math.min(x, x + width) - 6 : Math.max(x, x + width) + 6
    return <text x={px} y={y + height / 2 + 4} textAnchor={izq ? 'end' : 'start'} fontSize={12} fontWeight={800} fill={campo === 'lm' ? C.mut : (d.Ford < 0 ? C.dn : C.navy)}>{d[campo]}</text>
  }
  const tit1 = pequena
    ? `Ford ${sel.a >= sel.b ? 'suma' : 'resta'} ${num(Math.abs(sel.a - sel.b))} unidades: de ${num(sel.b)} a ${num(sel.a)}`
    : `Ford ${crece(sel.v)}, ${Math.abs(sel.v - sel.mv) < 0.5 ? 'a la par del' : sel.v > sel.mv ? 'por encima del' : 'por debajo del'} mercado (${pct(sel.mv)})`
  const txtMes = chico(sel) ? `En ${mes} Ford vende ${num(sel.nov)} ${sel.nov === 1 ? 'unidad' : 'unidades'} (${num(sel.novAnt)} en ${mes} del año pasado).` : lineas(sel)[1][1]
  const sub1 = `Su participación ${parte(sel)}: ${dec(sel.msAnt, 2)}% → ${dec(sel.ms, 2)}%. ${txtMes}`

  const tit2 = terr === 0 && sel.ta === 0 ? `El portafolio ${resto >= 0 ? 'suma' : 'resta'} ${num(Math.abs(resto))} unidades`
    : `New Territory ${terr >= 0 ? 'aporta' : 'resta'} ${mas(terr)} unidades; el resto del portafolio ${resto >= 0 ? 'suma' : 'resta'} ${num(Math.abs(resto))}`
  const wf = [
    { n: 'Ford 2025', base: 0, v: sel.b, fill: '#94A3B8', lbl: num(sel.b) },
    { n: 'New Territory', base: Math.min(sel.b, sel.b + terr), v: Math.abs(terr), fill: terr >= 0 ? C.up : C.dn, lbl: mas(terr) },
    { n: 'Resto del portafolio', base: Math.min(sel.b + terr, sel.a), v: Math.abs(resto), fill: resto >= 0 ? C.up : C.dn, lbl: mas(resto) },
    { n: 'Ford 2026', base: 0, v: sel.a, fill: C.navy, lbl: num(sel.a) },
  ]

  const tit3 = !tarj.length ? 'Sin modelos Ford en esta zona'
    : sube.length && baja.length ? `${sube[0].n} suma ${num(sube[0].d)} unidades; ${baja[baja.length - 1].n} es la mayor caída (${mas(baja[baja.length - 1].d)})`
    : sube.length ? `${sube[0].n} es el modelo que más suma (${mas(sube[0].d)})` : `${baja[baja.length - 1].n} es la mayor caída (${mas(baja[baja.length - 1].d)})`
  const lim = Math.max(...tarj.map(x => Math.abs(x.d)), 1)
  const rotuloMod = ({ x, y, width, height, index }) => {
    const d = tarj[index]
    if (!d) return null
    const neg = d.d < 0
    const px = neg ? Math.min(x, x + width) - 6 : Math.max(x, x + width) + 6
    return <text x={px} y={y + height / 2 + 4} textAnchor={neg ? 'end' : 'start'} fontSize={12} fontWeight={800} fill={neg ? C.dn : C.up}>{d.b >= 20 || d.b === 0 ? `${mas(d.d)} un.` : `${mas(d.d)} un.`}{d.b >= 20 ? ` (${pct(vari(d.a, d.b))})` : ''}</text>
  }

  const cats = [['SUV', sel.suv], ['Pick Ups', sel.pu], ['Híbridos', sel.hib]]
  const catData = cats.map(([n, [b, a]]) => ({ n, '2025': b, '2026': a, dl: b >= 20 ? pct(vari(a, b)) : `${mas(a - b)} un.`, dv: a - b }))
  const txtCat = ([b, a]) => (b >= 20 ? crece(vari(a, b)) : `${a >= b ? 'suma' : 'resta'} ${num(Math.abs(a - b))} un.`)
  const tit4 = `SUV ${txtCat(sel.suv)}; Pick Ups ${txtCat(sel.pu)}${pequena ? '' : ` en un mercado que ${crece(mpuV)}`}`
  const rotuloCat = ({ x, y, width, index }) => !catData[index] ? null : <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={12} fontWeight={800} fill={col(catData[index].dv)}>{catData[index].dl}</text>

  const tit5 = chico(sel) ? `En ${mes} Ford vende ${num(sel.nov)} ${sel.nov === 1 ? 'unidad' : 'unidades'}, frente a ${num(sel.novAnt)} en ${mes} de 2025`
    : `En ${mes} Ford vende ${num(sel.nov)} unidades, ${dec(Math.abs(sel.vNov), 0)}% ${sel.vNov < 0 ? 'menos' : 'más'} que en ${mes} de 2025`
  const barrasMes = [[`${may(mes)} 2025`, sel.novAnt], [`${may(mesPrev)} 2026`, total('prev')], [`${may(mes)} 2026`, sel.nov]]
  const topeMes = Math.max(...barrasMes.map(x => x[1]), 1)
  const fordMes = ind.filas.filter(f => f[3] === 'FORD' && enZona(f[0], zona))
  const serieMes = Array.from({ length: 12 }, (_, k) => ({ mes: may(MES[k]).slice(0, 3), '2025': suma(fordMes, 4, 12 + k, 13 + k), '2026': k < M ? suma(fordMes, 4, 24 + k, 25 + k) : null }))

  const Titulo = ({ n, titulo, sub }) => <div style={{ margin: '28px 0 12px' }}>
    <div style={rotulo}>{n}</div>
    <h2 style={{ fontSize: 22, color: C.txt, margin: '4px 0 0', lineHeight: 1.3 }}>{titulo}</h2>
    {sub && <p style={{ fontSize: 15, color: C.sub, margin: '6px 0 0', lineHeight: 1.5 }}>{sub}</p>}
  </div>
  const Plegable = ({ titulo, children }) => {
    const [abierto, setAbierto] = useState(false)
    return <div style={{ ...caja, padding: '14px 20px' }}>
      <button aria-expanded={abierto} onClick={() => setAbierto(!abierto)} style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontSize: 13, fontWeight: 700, color: C.navy }}>{abierto ? '−' : '+'} {titulo}</button>
      {abierto && <div style={{ marginTop: 14, overflowX: 'auto' }}>{children}</div>}
    </div>
  }
  const Pastilla = ({ a, b }) => b >= 20 ? <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 700, color: col(a - b), background: a >= b ? '#ECFDF5' : '#FEF2F2', borderRadius: 99, padding: '3px 10px', marginTop: 6 }}>{a >= b ? '↑' : '↓'} {pct(vari(a, b), 1)} vs {num(b)}</span>
    : <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 700, color: col(a - b), marginTop: 6 }}>{mas(a - b)} un. vs {num(b)}</span>
  const corta = x => (x.b < 100 ? 'Base pequeña' : x === mayor && x.ms < x.msAnt ? 'Crece menos que su mercado' : x.ms >= x.msAnt && x.vSin < 0 ? 'Depende de New Territory' : x.ms >= x.msAnt ? 'Gana participación' : 'Crece menos que su mercado')

  return <div>
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '22px 28px' }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase' }}>Resumen ejecutivo · Nacional · YTD {mes} 2026 vs 2025</div>
      <h1 style={{ fontSize: 26, color: C.w, margin: '6px 0 4px', lineHeight: 1.3 }}>Ford Ecuador {crece(nac.v)}{nac.vSin < 0 && nac.v > 0 ? `; sin New Territory caería ${dec(-nac.vSin, 0)}%` : ''}</h1>
      <p style={{ fontSize: 14, color: '#B8D4EE', margin: 0, lineHeight: 1.5 }}>Ford suma {num(nac.a - nac.b)} unidades ({num(nac.b)} → {num(nac.a)}); el mercado {crece(nac.mv)} y la participación {parte(nac)} ({dec(nac.msAnt, 2)}% → {dec(nac.ms, 2)}%).</p>
    </div>

    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: C.bg, margin: '12px 0 0', padding: '8px 0', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      {Object.entries(NOMBRE).map(([k, l]) => <button key={k} aria-pressed={zona === k} onClick={() => setZona(k)} style={{ border: `1px solid ${zona === k ? C.navy : C.brd}`, background: zona === k ? C.navy : C.w, color: zona === k ? C.w : C.sub, borderRadius: 99, padding: '7px 15px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{l}</button>)}
    </div>

    <Titulo n={`1 · Cómo le va a Ford · ${NOMBRE[zona]}`} titulo={tit1} sub={sub1} />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginBottom: 14 }}>
      {[['Ford · YTD 2026', num(sel.a), <Pastilla a={sel.a} b={sel.b} />], ['Mercado · YTD 2026', num(sel.ma), <Pastilla a={sel.ma} b={sel.mb} />], ['Participación', `${dec(sel.ms, 2)}%`, <span style={{ fontSize: 12, fontWeight: 700, color: col(sel.ms - sel.msAnt), display: 'inline-block', marginTop: 6 }}>antes {dec(sel.msAnt, 2)}%</span>], [`${may(mes)} Ford`, num(sel.nov), <Pastilla a={sel.nov} b={sel.novAnt} />]].map(([t, v, p]) => <div key={t} style={{ ...caja, marginBottom: 0, textAlign: 'center' }}>
        <div style={{ fontSize: 11, color: C.mut, textTransform: 'uppercase', letterSpacing: 1 }}>{t}</div>
        <div style={{ fontSize: 32, fontWeight: 800, color: C.navy, lineHeight: 1.2 }}>{v}</div>{p}
      </div>)}
    </div>
    <div style={caja}>
      <div style={{ fontSize: 13, color: C.sub, marginBottom: 6 }}>Participación de Ford en el mercado, por zona (YTD)</div>
      <ResponsiveContainer width="100%" height={ambitos.length * 58 + 30}>
        <BarChart data={partData} layout="vertical" barSize={16} margin={{ top: 4, right: 60, left: 0, bottom: 0 }}>
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis type="category" dataKey="n" width={92} tick={{ fontSize: 13, fontWeight: 700, fill: C.txt }} axisLine={false} tickLine={false} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="2025" fill="#B8C7DD" radius={[0, 6, 6, 0]} isAnimationActive={false}><LabelList dataKey="l25" position="right" style={{ fontSize: 12, fontWeight: 700, fill: C.mut }} /></Bar>
          <Bar dataKey="2026" fill={C.navy} radius={[0, 6, 6, 0]} isAnimationActive={false}><LabelList dataKey="l26" position="right" style={{ fontSize: 12, fontWeight: 800, fill: C.navy }} /></Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>

    <div style={{ ...caja, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Provincia', 'Ford 2025 → 2026', 'Var. Ford', 'Var. mercado', 'Aporte al crecimiento', 'Participación', `Estado ${mes}`, 'Lectura'].map((h, i) => <th key={h} style={{ ...th, textAlign: i === 0 || i === 7 ? 'left' : 'center' }}>{h}</th>)}</tr></thead>
        <tbody>{provs.map(x => <tr key={x.z} onClick={() => setZona(x.z)} style={{ cursor: 'pointer', background: zona === x.z ? '#EFF6FF' : undefined }}>
          <td style={{ ...td, textAlign: 'left', fontWeight: 800, color: zona === x.z ? C.navy : C.txt }}>{NOMBRE[x.z]}</td>
          <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap' }}>{num(x.b)} → <b>{num(x.a)}</b></td>
          <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 700, color: col(x.a - x.b) }}>{x.b >= 20 ? pct(x.v) : `${mas(x.a - x.b)} un.`}</td>
          <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap', color: C.sub }}>{pct(x.mv)}</td>
          <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap' }}><b>{mas(x.a - x.b)}</b> <span style={{ color: C.mut }}>de {mas(aporteZona)}</span></td>
          <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap' }}>{dec(x.msAnt, 2)}% → <b style={{ color: col(x.ms - x.msAnt) }}>{dec(x.ms, 2)}%</b></td>
          <td style={{ ...td, textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 700, color: chico(x) ? C.sub : col(x.vNov) }}>{!chico(x) && <span style={{ marginRight: 7 }}><Punto c={semNov(x)} /></span>}{chico(x) ? `${num(x.nov)} ${x.nov === 1 ? 'unidad' : 'unidades'}` : pct(x.vNov)}</td>
          <td style={{ ...td, textAlign: 'left', fontSize: 13, color: C.sub }}>{corta(x)}</td>
        </tr>)}</tbody>
      </table>
      <div style={{ fontSize: 11, color: C.mut, marginTop: 8 }}>Con menos de 20 unidades Ford el año pasado se muestran unidades, no porcentaje. Clic en una provincia para ver todo el resumen de esa zona. El punto de color califica solo {mes} contra {mes} del año pasado y contra su mercado; con menos de {MINIMO} unidades no se pone.</div>
    </div>

    <Titulo n={`2 · De dónde viene el crecimiento · ${NOMBRE[zona]}`} titulo={tit2} />
    <div style={caja}>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={wf} barSize={64} margin={{ top: 28, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.brd} vertical={false} />
          <XAxis dataKey="n" tick={{ fontSize: 13, fontWeight: 700, fill: C.txt }} axisLine={false} tickLine={false} interval={0} />
          <YAxis hide domain={[0, Math.max(sel.b, sel.b + terr, sel.a, 1) * 1.15]} />
          <Bar dataKey="base" stackId="a" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="v" stackId="a" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {wf.map(x => <Cell key={x.n} fill={x.fill} />)}
            <LabelList dataKey="lbl" position="top" style={{ fontSize: 16, fontWeight: 800, fill: C.txt }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      {sel.z === 'NAC' || sel.z === 'ZONA' || !pequena ? <div style={{ fontSize: 14, color: C.txt, marginTop: 6 }}><b>Cambio de mix:</b> New Territory y Escape juntos pasan de {num(junto.b)} a {num(junto.a)} unidades{pequena ? '' : ` (${pct(vari(junto.a, junto.b))})`}. Puede haber sustitución entre ambos, pero los datos no dicen cuánto.</div> : null}
    </div>

    <Titulo n={`3 · Qué modelos suman y restan · ${NOMBRE[zona]}`} titulo={tit3} sub="Cambio en unidades YTD 2026 vs 2025. Cada modelo cuenta igual que en su pestaña de rango." />
    {tarj.length > 0 && <div style={caja}>
      <ResponsiveContainer width="100%" height={tarj.length * 34 + 24}>
        <BarChart data={tarj} layout="vertical" barSize={18} margin={{ top: 4, right: 110, left: 10, bottom: 0 }}>
          <XAxis type="number" hide domain={[-lim * 1.5, lim * 1.5]} />
          <YAxis type="category" dataKey="n" width={130} tick={{ fontSize: 13, fontWeight: 600, fill: C.txt }} axisLine={false} tickLine={false} />
          <Bar dataKey="d" radius={4} isAnimationActive={false}>
            {tarj.map(x => <Cell key={x.n} fill={x.d >= 0 ? C.up : C.dn} />)}
            <LabelList content={rotuloMod} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>}
    <Plegable titulo="Ver unidades por modelo">
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Modelo', '2025', '2026', 'Cambio'].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{tarj.map(x => <tr key={x.n}><td style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{x.n}</td><td style={td}>{num(x.b)}</td><td style={{ ...td, fontWeight: 800 }}>{num(x.a)}</td><td style={{ ...td, fontWeight: 700, color: col(x.d) }}>{x.b >= 20 ? pct(vari(x.a, x.b)) : `${mas(x.d)} un.`}</td></tr>)}</tbody>
      </table>
    </Plegable>

    <Titulo n={`4 · Por segmento · ${NOMBRE[zona]}`} titulo={tit4} sub="Detalle de cada segmento en las pestañas SUV Segmentos y PU Segmentos." />
    <div style={caja}>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={catData} barSize={34} margin={{ top: 28, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.brd} vertical={false} />
          <XAxis dataKey="n" tick={{ fontSize: 13, fontWeight: 700, fill: C.txt }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: C.mut }} tickFormatter={num} axisLine={false} tickLine={false} />
          <Tooltip formatter={v => num(v)} contentStyle={{ borderRadius: 12 }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="2025" fill="#94A3B8" radius={[6, 6, 0, 0]} isAnimationActive={false}><LabelList dataKey="2025" position="top" formatter={v => (v ? num(v) : '')} style={{ fontSize: 11, fontWeight: 700, fill: C.mut }} /></Bar>
          <Bar dataKey="2026" fill="#3B82F6" radius={[6, 6, 0, 0]} isAnimationActive={false}><LabelList content={rotuloCat} /></Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>

    <Titulo n={`5 · ${may(mes)} · ${NOMBRE[zona]}`} titulo={tit5} sub={txtMes} />
    <div style={caja}>
      {barrasMes.map(([l, v], i) => <div key={l} style={{ display: 'grid', gridTemplateColumns: '120px minmax(0,1fr) 70px', gap: 12, alignItems: 'center', padding: '7px 0' }}>
        <span style={{ fontSize: 14, color: C.sub, fontWeight: i === 2 ? 800 : 500 }}>{l}</span>
        <span><span style={{ display: 'block', height: 18, borderRadius: 4, background: i === 2 ? C.navy : '#B8C7DD', width: `${Math.max(1, (v / topeMes) * 100)}%` }} /></span>
        <b style={{ fontSize: 16, color: C.txt, textAlign: 'right' }}>{num(v)}</b>
      </div>)}
      <div style={{ borderTop: `1px solid ${C.brd}`, marginTop: 12, paddingTop: 12 }}>
        <div style={{ fontSize: 13, color: C.sub, marginBottom: 6 }}>Ford mes a mes: 2025 vs 2026</div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={serieMes} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={C.brd} vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={num} />
            <Tooltip formatter={v => (v === null ? '' : num(v))} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line dataKey="2025" stroke="#94A3B8" strokeWidth={3} dot={{ r: 2 }} isAnimationActive={false} />
            <Line dataKey="2026" stroke={C.navy} strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
    <Plegable titulo={`Qué explica numéricamente ${mes}`}>
      <div style={{ fontSize: 14, color: C.txt }}><b>Frente a {mes} del año pasado</b> {frase('novAnt')}</div>
      <div style={{ fontSize: 14, color: C.txt, marginTop: 6 }}><b>Frente a {mesPrev}</b> {frase('prev')}</div>
      <div style={{ fontSize: 12, color: C.sub, marginTop: 10 }}>Los datos identifican qué modelos explican la variación, pero no determinan la causa: inventario, entregas, demanda y gestión comercial deben ser validados por el equipo.</div>
    </Plegable>
    <Plegable titulo="Ver detalle mensual por modelo">
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Modelo', `${may(mes)} 2025`, `${may(mesPrev)} 2026`, `${may(mes)} 2026`, `vs ${mes} 2025`, `vs ${mesPrev}`].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{sel.porModelo.filter(x => x.nov || x.novAnt || x.prev).sort((x, y) => (x.nov - x.novAnt) - (y.nov - y.novAnt)).map(x => <tr key={x.n}>
          <td style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{x.n}</td><td style={td}>{num(x.novAnt)}</td><td style={td}>{num(x.prev)}</td><td style={{ ...td, fontWeight: 800 }}>{num(x.nov)}</td>
          <td style={{ ...td, fontWeight: 700, color: col(x.nov - x.novAnt) }}>{mas(x.nov - x.novAnt)}</td><td style={{ ...td, fontWeight: 700, color: col(x.nov - x.prev) }}>{mas(x.nov - x.prev)}</td>
        </tr>)}</tbody>
      </table>
    </Plegable>
    <Plegable titulo={`Rango de cierre 2026 · ${NOMBRE[zona]}`}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14 }}>
        {cierres.map(([regla, v]) => <div key={regla} style={{ background: C.bg, borderRadius: 10, padding: '12px 14px' }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.navy }}>{num(v)}</div>
          <div style={{ fontSize: 12, color: C.sub, marginTop: 4 }}>{regla}</div>
        </div>)}
      </div>
      <div style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>Son cálculos mecánicos, no probabilidades. Falta la meta anual para decir si alcanza.</div>
    </Plegable>
  </div>
}
