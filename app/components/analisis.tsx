// @ts-nocheck
'use client'
import { useState } from 'react'

/* Análisis de Industria y Combustibles: en vez de repetir la tabla, busca
   rachas, rebotes y qué marcas avanzan. Solo afirma lo que dicen los datos. */

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const SIGLAS = ['BYD', 'DFSK', 'GAC', 'JAC', 'MG', 'BMW', 'GMC', 'RAM', 'DS', 'JMC', 'SWM', 'KYC', 'ZNA', 'MAN', 'GWM']

export const marca = m => (SIGLAS.includes(m) ? m : m.replace('-LA CAMIONETA DE ECUADOR', '').toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase()))
export const juntar = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0] || '')

const num = v => Math.round(v).toLocaleString('de-DE')
const dec = (v, d = 1) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
const PALABRAS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']

export function herramientas(mes) {
  const ult = 24 + mes - 1
  const rango = (desde, n) => [...Array(n).keys()].map(i => desde + i)
  const YTD26 = rango(24, mes), YTD25 = rango(12, mes)
  const suma = (filas, ms) => filas.reduce((t, f) => t + ms.reduce((s, i) => s + (f[4][i] || 0), 0), 0)
  const ford = filas => filas.filter(f => f[3] === 'FORD')

  const medir = (filas, ahora = YTD26, antes = YTD25) => {
    const fd = ford(filas)
    const a = suma(filas, ahora), b = suma(filas, antes), fa = suma(fd, ahora), fb = suma(fd, antes)
    return { a, b, fa, fb, ms: a ? (fa / a) * 100 : 0, msAnt: b ? (fb / b) * 100 : 0, v: b ? (a / b - 1) * 100 : null, vf: fb ? (fa / fb - 1) * 100 : null }
  }

  // Otras marcas que más participación ganan
  const avanzan = (filas, ahora = YTD26, antes = YTD25, cuantas = 2) => {
    const g = {}
    filas.forEach(f => { (g[f[3]] = g[f[3]] || []).push(f) })
    const ta = suma(filas, ahora), tb = suma(filas, antes)
    if (!ta || !tb) return []
    return Object.entries(g).filter(([m]) => m !== 'FORD')
      .map(([m, fs]) => { const a = suma(fs, ahora), b = suma(fs, antes); return { m, a, b, d: (a / ta - b / tb) * 100 } })
      .filter(x => x.d > 0.5 && x.a >= 10).sort((x, y) => y.d - x.d).slice(0, cuantas)
  }

  // Marca que se dispara en el último mes
  const salto = filas => {
    const total = suma(filas, [ult])
    const g = {}
    filas.forEach(f => { (g[f[3]] = g[f[3]] || []).push(f) })
    return Object.entries(g).filter(([m]) => m !== 'FORD')
      .map(([m, fs]) => ({ m, a: suma(fs, [ult]), b: suma(fs, [ult - 1]) }))
      .filter(x => x.a >= 2 * x.b && x.a - x.b >= Math.max(15, total * 0.05))
      .sort((x, y) => (y.a - y.b) - (x.a - x.b))[0]
  }

  // Meses seguidos cayendo hasta el último
  const racha = (filas, planas = false) => {
    const fd = ford(filas)
    const valores = [suma(fd, [ult])]
    let i = ult
    while (i > 24 && (planas ? suma(fd, [i - 1]) >= valores[0] : suma(fd, [i - 1]) > valores[0])) { i--; valores.unshift(suma(fd, [i])) }
    const n = valores.length - 1
    const bajas = valores.filter((v, j) => j && v < valores[j - 1]).length
    return bajas >= 2 && valores[0] >= 20 ? { n, valores, desde: i, seguidas: bajas === n, mercado: suma(filas, [ult]) > suma(filas, [i]) } : null
  }

  // Hasta tres líneas: lo bueno, ojo y mirar
  const analizar = (filas, { planas = false } = {}) => {
    const t = medir(filas)
    if (!t.a) return []
    const r = racha(filas, planas), s = salto(filas)
    const m = medir(filas, [ult], [ult - 1])
    const rebote = m.fa - m.fb >= 10 && m.fa >= m.fb * 1.2
    const d = t.ms - t.msAnt
    const nombres = xs => juntar(xs.map(x => marca(x.m)))
    const out = []
    // Con tan pocas unidades los porcentajes engañan
    if (t.fa && t.fa + t.fb < 30) return [['mirar', `Son muy pocas unidades Ford (${num(t.fb)} en 2025, ${num(t.fa)} en 2026) para sacar conclusiones.`]]
    let yaNombrados = false

    if (rebote) out.push(['bien', `${MES[mes - 1].replace(/^./, c => c.toUpperCase())} rebota: Ford pasa de ${num(m.fb)} a ${num(m.fa)} unidades.`])
    else if (d > 0.05) out.push(['bien', `En el año Ford gana terreno: de ${num(t.fb)} a ${num(t.fa)} unidades (${dec(t.msAnt, 2)}% → ${dec(t.ms, 2)}%).`])

    if (r) out.push(['ojo', `Ford ${r.seguidas ? `lleva ${PALABRAS[r.n] || r.n} meses bajando` : `no recupera desde ${MES[(r.desde - 24) % 12]}`} (${num(r.valores[0])}${r.seguidas ? ` en ${MES[(r.desde - 24) % 12]}` : ''} → ${r.valores.slice(1).map(num).join(' → ')})${r.mercado ? ' mientras el mercado crece' : ''}.`])
    else if (d < -0.05 && t.v !== null && t.fb) {
      const que = Math.abs(t.vf) < 10 ? 'vende casi lo mismo' : t.vf < 0 ? 'cae' : 'crece menos'
      const lideres = avanzan(filas)
      yaNombrados = lideres.length > 0
      out.push(['ojo', `Frente a 2025 el mercado ${t.v >= 0 ? 'crece' : 'cae'} ${dec(Math.abs(t.v), 0)}% y Ford ${que} (${num(t.fb)} → ${num(t.fa)}).${lideres.length ? ` ${nombres(lideres)} ${lideres.length > 1 ? 'son quienes más avanzan' : 'es quien más avanza'}.` : ''}`])
    } else if (!t.fa) out.push(['ojo', `Se venden ${num(t.a)} unidades y Ford no tiene ninguna.`])

    if (s) out.push(['mirar', `${marca(s.m)} saltó de ${num(s.b)} a ${num(s.a)} unidades en un mes.`])
    else if (r) {
      const g = avanzan(filas, [ult], [ult - 1], 3)
      if (g.length) out.push(['mirar', `En ${MES[mes - 1]} ganaron terreno ${nombres(g)}.`])
    } else if (!yaNombrados) {
      const g = avanzan(filas, YTD26, YTD25, 1)
      if (g.length) out.push(['mirar', `${marca(g[0].m)} es quien más participación gana en el año (+${dec(g[0].d)} puntos).`])
    }
    return out
  }

  return { ult, rango, YTD26, YTD25, suma, ford, medir, avanzan, salto, racha, analizar }
}

const ETIQUETAS = { bien: ['Lo bueno', '#0D9F6E', '#ECFDF5'], ojo: ['Ojo', '#B91C1C', '#FEF2F2'], mirar: ['Mirar', '#133A7C', '#E0E9F8'], mercado: ['Mercado', '#FFF', '#133A7C'],
  rumbo: ['Hacia dónde va', '#133A7C', '#E0E9F8'], pelea: ['La pelea', '#133A7C', '#E0E9F8'], gana: ['Quién gana', '#133A7C', '#E0E9F8'],
  ford: ['Ford', '#FFF', '#133A7C'], pregunta: ['Para decidir', '#92400E', '#FFFBEB'] }

// grupos = [{ titulo, items: [[tipo, texto]] }]
const Analisis = ({ grupos }) => {
  const conDatos = grupos.filter(g => g.items.length)
  return <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit,minmax(${conDatos.some(g => g.completo) ? 560 : conDatos.length > 1 ? 420 : 600}px,1fr))`, gap: 12, marginBottom: 8 }}>
    {!conDatos.length && <div style={{ fontSize: 13, color: '#5A6B80' }}>Sin cambios que destacar con esta selección.</div>}
    {conDatos.map((g, i) => <div key={i} style={{ background: '#FFF', border: '1px solid #E8ECF1', borderRadius: 12, padding: '14px 18px', gridColumn: g.completo ? '1 / -1' : undefined }}>
      {g.titulo && <div style={{ fontSize: 13, fontWeight: 700, color: '#1A2332', marginBottom: 8 }}>{g.titulo}</div>}
      {g.items.map(([tipo, texto], j) => <div key={j} style={{ display: 'grid', gridTemplateColumns: `${g.ancho || 76}px 1fr`, gap: 10, alignItems: 'start', marginTop: j ? 8 : 0 }}>
        <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center', borderRadius: 6, padding: '3px 0', color: ETIQUETAS[tipo][1], background: ETIQUETAS[tipo][2] }}>{ETIQUETAS[tipo][0]}</span>
        <span style={{ fontSize: 13.5, color: '#1A2332', lineHeight: 1.5 }}>{texto}</span>
      </div>)}
    </div>)}
  </div>
}

// El titular siempre se ve; el análisis se abre con clic
export const Paso = ({ n, pregunta, titulo, grupos }) => {
  const [abierto, setAbierto] = useState(false)
  return <div style={{ margin: '36px 0 16px' }}>
    <div style={{ fontSize: 11, color: '#47A8E5', letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: 700 }}>{n} · {pregunta}</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginTop: 4 }}>
      <h2 style={{ margin: 0, fontSize: 22, color: '#1A2332' }}>{titulo}</h2>
      <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto} style={{ border: '1px solid #133A7C', background: abierto ? '#133A7C' : '#FFF', color: abierto ? '#FFF' : '#133A7C', borderRadius: 99, padding: '5px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{abierto ? '− Ocultar análisis' : '+ Ver análisis'}</button>
    </div>
    {abierto && <div style={{ marginTop: 12 }}><Analisis grupos={grupos} /></div>}
  </div>
}
