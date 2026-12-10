// @ts-nocheck
'use client'
import { useEffect, useState } from 'react'

/* BORRADOR · Resumen Ejecutivo: de lo nacional a la zona, las provincias y los modelos.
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

export default function ResumenEjecutivo() {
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

  return <div>
    <div style={{ background: `linear-gradient(135deg,${C.night},#0F2B5E)`, borderRadius: 16, padding: '22px 28px', marginBottom: 16 }}>
      <div style={{ fontSize: 11, color: C.sky, letterSpacing: 1.5, textTransform: 'uppercase' }}>Nacional · Resumen ejecutivo · borrador · enero–{mes} 2026 vs 2025</div>
      <h1 style={{ fontSize: 24, color: C.w, margin: '6px 0 0', lineHeight: 1.3 }}>Ford Ecuador {crece(nac.v)}, pero el crecimiento está concentrado en New Territory</h1>
    </div>

    {bloque(1, nac)}
    {bloque(2, zon)}

    <div style={{ ...caja, overflowX: 'auto' }}>
      <div style={rotulo}>3 · Provincias · clic en una fila para ver su detalle</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
        <thead><tr>{['Provincia', 'Aporte al crecimiento', 'Participación', `Estado ${mes}`, 'Sin New Territory', 'Lectura'].map((h, i) => <th key={h} style={{ ...th, textAlign: i === 0 || i === 5 ? 'left' : 'right' }}>{h}</th>)}</tr></thead>
        <tbody>{provs.map(x => <tr key={x.z} onClick={() => setZona(x.z)} style={{ cursor: 'pointer', background: zona === x.z ? '#EFF6FF' : undefined }}>
          <td style={{ ...td, textAlign: 'left', whiteSpace: 'nowrap', boxShadow: zona === x.z ? `inset 4px 0 0 ${C.navy}` : undefined }}><button aria-pressed={zona === x.z} onClick={e => { e.stopPropagation(); setZona(x.z) }} style={{ border: 0, background: 'none', padding: 0, font: 'inherit', fontWeight: 700, color: zona === x.z ? C.navy : C.txt, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>{NOMBRE[x.z]}</button></td>
          <td style={td}><b>{mas(x.a - x.b)}</b> <span style={{ color: C.mut }}>de {mas(aporteZona)}</span></td>
          <td style={{ ...td, whiteSpace: 'nowrap' }}>{dec(x.msAnt, 2)}% → <b style={{ color: col(x.ms - x.msAnt) }}>{dec(x.ms, 2)}%</b></td>
          <td style={{ ...td, color: chico(x) ? C.sub : col(x.vNov), fontWeight: 700, whiteSpace: 'nowrap' }}>{!chico(x) && <span style={{ marginRight: 7 }}><Punto c={semNov(x)} /></span>}{chico(x) ? `${num(x.nov)} ${x.nov === 1 ? 'unidad' : 'unidades'}` : pct(x.vNov)}</td>
          <td style={{ ...td, whiteSpace: 'nowrap', fontWeight: 700, color: x.b < 100 ? C.sub : col(x.vSin) }}>{x.b < 100 ? `${num(x.sinB)} → ${num(x.sinA)}` : pct(x.vSin)}</td>
          <td style={{ ...td, textAlign: 'left', fontSize: 12, color: C.sub }}>{lectura(x)}</td>
        </tr>)}</tbody>
      </table>
      <div style={{ fontSize: 11, color: C.mut, marginTop: 8 }}>El punto de color califica solo {mes}: se compara con {mes} del año pasado y con su mercado. No es una nota de toda la provincia. Con menos de {MINIMO} unidades en el mes no se pone.</div>
    </div>

    <div style={{ position: 'sticky', top: 100, zIndex: 30, background: C.bg, padding: '8px 0', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
      <span style={{ fontSize: 12, fontWeight: 700, color: C.sub, marginRight: 4 }}>Ver el detalle de:</span>
      {Object.entries(NOMBRE).map(([k, l]) => <button key={k} onClick={() => setZona(k)} style={{ border: `1px solid ${zona === k ? C.navy : C.brd}`, background: zona === k ? C.navy : C.w, color: zona === k ? C.w : C.sub, borderRadius: 99, padding: '7px 15px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{l}</button>)}
    </div>

    <div style={{ margin: '10px 0 14px' }}>
      <div style={rotulo}>Detalle · {NOMBRE[zona]}</div>
      <h2 style={{ fontSize: 19, color: C.navy, margin: '4px 0 0', lineHeight: 1.35 }}>{encabezado(sel)}</h2>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 16, margin: '0 0 16px' }}>
      {tarjetas.map(([c, t, texto]) => <div key={t} style={{ ...caja, marginBottom: 0, borderTop: `5px solid ${c}` }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: C.txt, marginBottom: 6 }}>{t}</div>
        <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.5 }}>{texto}</div>
      </div>)}
    </div>

    <div style={caja}>
      <div style={rotulo}>4 · Modelos · puente del crecimiento · {NOMBRE[zona]}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 18, marginTop: 14 }}>
        {pasos.map(([n, desde, hasta, c, v], i) => <div key={n} style={{ textAlign: 'center' }}>
          <div style={{ position: 'relative', height: 190, borderBottom: `1px solid ${C.brd}` }}>
            <div style={{ position: 'absolute', left: '18%', right: '18%', bottom: `${(Math.min(desde, hasta) / tope) * 82}%`, height: `${Math.max(1, (Math.abs(hasta - desde) / tope) * 82)}%`, background: c, borderRadius: 6 }} />
            {i < 3 && <div style={{ position: 'absolute', left: '82%', width: 'calc(36% + 18px)', bottom: `${(hasta / tope) * 82}%`, borderTop: `1px dashed ${C.mut}` }} />}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: `calc(${(Math.max(desde, hasta) / tope) * 82}% + 6px)`, fontSize: 18, fontWeight: 800, color: C.txt }}>{v}</div>
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.sub, marginTop: 8 }}>{n}</div>
        </div>)}
      </div>
      <div style={{ fontSize: 13, color: C.txt, marginTop: 14 }}>
        <b>Cambio de mix:</b> New Territory y Escape juntos pasan de {num(junto.b)} a {num(junto.a)} unidades{pequena ? '' : ` (${pct(vari(junto.a, junto.b))})`}. Puede haber sustitución entre ambos, pero los datos no dicen cuánto.
      </div>
      <button onClick={() => setDetalle(!detalle)} style={{ marginTop: 12, border: `1px solid ${C.navy}`, background: detalle ? C.navy : C.w, color: detalle ? C.w : C.navy, borderRadius: 99, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{detalle ? '− Ocultar modelos' : '+ Abrir el detalle por modelo'}</button>
      {detalle && <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
        <thead><tr>{['Modelo', 'Año pasado', 'Este año', 'Cambio'].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{sel.porModelo.filter(x => x.a || x.b).sort((x, y) => (y.a - y.b) - (x.a - x.b)).map(x => <tr key={x.n}>
          <td style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{x.n}</td><td style={td}>{num(x.b)}</td><td style={td}>{num(x.a)}</td><td style={{ ...td, fontWeight: 700, color: col(x.a - x.b) }}>{mas(x.a - x.b)}</td>
        </tr>)}</tbody>
      </table>}
    </div>

    <div style={caja}>
      <div style={rotulo}>Rango de cierre 2026 · {NOMBRE[zona]}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginTop: 10 }}>
        {cierres.map(([regla, v]) => <div key={regla} style={{ background: C.bg, borderRadius: 10, padding: '12px 14px' }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.navy }}>{num(v)}</div>
          <div style={{ fontSize: 12, color: C.sub, marginTop: 4 }}>{regla}</div>
        </div>)}
      </div>
      <div style={{ fontSize: 11, color: C.mut, marginTop: 8 }}>Son cálculos mecánicos, no probabilidades. Falta la meta anual para decir si alcanza.</div>
    </div>

    <div style={{ ...caja, overflowX: 'auto' }}>
      <div style={rotulo}>Qué explica numéricamente {mes} · {NOMBRE[zona]}</div>
      <div style={{ fontSize: 14, color: C.txt, marginTop: 10 }}><b>Frente a {mes} del año pasado</b> {frase('novAnt')}</div>
      <div style={{ fontSize: 14, color: C.txt, marginTop: 6 }}><b>Frente a {mesPrev}</b> {frase('prev')}</div>
      <div style={{ fontSize: 12, color: '#92400E', background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: 10, padding: '9px 12px', marginTop: 12 }}>
        Los datos identifican qué modelos explican la variación, pero no determinan la causa. Inventario, entregas, demanda y gestión comercial deben ser validados por el equipo.
      </div>
      <button aria-expanded={mensual} onClick={() => setMensual(!mensual)} style={{ marginTop: 12, border: `1px solid ${C.navy}`, background: mensual ? C.navy : C.w, color: mensual ? C.w : C.navy, borderRadius: 99, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{mensual ? '− Ocultar detalle mensual' : '+ Ver detalle mensual por modelo'}</button>
      {mensual && <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
        <thead><tr>{['Modelo', `${may(mes)} 2025`, `${may(mesPrev)} 2026`, `${may(mes)} 2026`, `vs ${mes} 2025`, `vs ${mesPrev}`].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
        <tbody>{sel.porModelo.filter(x => x.nov || x.novAnt || x.prev).sort((x, y) => (x.nov - x.novAnt) - (y.nov - y.novAnt)).map(x => <tr key={x.n}>
          <td style={{ ...td, textAlign: 'left', fontWeight: 600 }}>{x.n}</td><td style={td}>{num(x.novAnt)}</td><td style={td}>{num(x.prev)}</td><td style={{ ...td, fontWeight: 800 }}>{num(x.nov)}</td>
          <td style={{ ...td, fontWeight: 700, color: col(x.nov - x.novAnt) }}>{mas(x.nov - x.novAnt)}</td><td style={{ ...td, fontWeight: 700, color: col(x.nov - x.prev) }}>{mas(x.nov - x.prev)}</td>
        </tr>)}</tbody>
      </table>}
    </div>
  </div>
}
