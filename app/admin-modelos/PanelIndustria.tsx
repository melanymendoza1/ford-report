// @ts-nocheck
'use client'
import { useEffect, useState } from 'react'
import { enviar, leerDatos } from './enlinea'
import { ARCHIVO, enIndustria, textoIndustria, useCatalogo, useIndustria } from '../components/industria'

/* Filtros fijos de la industria de cada pestaña, con la data que suman. Es lo mismo que usa el informe. */
const C = { navy: '#133A7C', brd: '#E2E8F0', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', w: '#FFF', acB: '#EFF6FF' }
const COMB = { GASOLINA: 'Gasolina', HIBRIDO: 'Híbrido', DIESEL: 'Diésel', 'ELECTRICO BEV': 'Eléctrico' }
const SEG = { 'B SUV': 'B SUV', 'C SUV': 'C SUV', 'D SUV': 'D SUV', 'E SUV': 'E SUV', 'PREMIUM SUV': 'Premium SUV', 'MID SIZE PICK UPS': 'Mid Size', 'FULL SIZE PICK UPS': 'Full Size', 'COMPACT PICK UPS': 'Compact' }
const num = v => Math.round(v).toLocaleString('de-DE')
const pct = (a, b) => (b ? `${a >= b ? '+' : ''}${((a / b - 1) * 100).toFixed(1).replace('.', ',')}%` : '—')
const rango = k => (k === 0 ? '<10K' : `${k}-${k + 10}K`)
const th = { textAlign: 'right', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '6px 8px', borderBottom: `2px solid ${C.brd}`, position: 'sticky', top: 0, background: C.w }
const td = { textAlign: 'right', fontSize: 12, color: C.txt, padding: '5px 8px', borderBottom: `1px solid ${C.brd}` }
const boton = on => ({ border: `1px solid ${on ? C.navy : C.brd}`, background: on ? C.navy : C.w, color: on ? C.w : C.sub, borderRadius: 99, padding: '5px 11px', fontSize: 12, fontWeight: 600, cursor: 'pointer' })

export default function PanelIndustria({ tab, nombre, decisiones }) {
  const cat = useCatalogo()
  const [cfgs, setCfgs] = useIndustria(() => leerDatos('industria'))
  const [datos, setDatos] = useState(null)
  const [ver, setVer] = useState(false)
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('')
  const archivo = ARCHIVO[tab]

  useEffect(() => {
    setDatos(null); setQ(''); setEstado('')
    fetch(`/${archivo}?v=${Date.now()}`).then(r => r.json()).then(setDatos).catch(() => {})
  }, [archivo])

  const cfg = cfgs?.[tab]
  if (!datos || !cfg || !Object.keys(cat).length) return <div style={{ fontSize: 12, color: C.mut, marginBottom: 12 }}>Cargando la industria…</div>

  const M = datos.mes
  const a26 = r => r[6].slice(24, 24 + M).reduce((t, x) => t + x, 0)
  const a25 = r => r[6].slice(12, 12 + M).reduce((t, x) => t + x, 0)
  const filas = datos.filas.filter(r => (a26(r) || a25(r)) && cat[`${r[1]}|${r[3]}`])
  const dentro = filas.filter(r => enIndustria(r, cfg, cat))
  const suma = (l, f) => l.reduce((t, r) => t + f(r), 0)
  const t26 = suma(dentro, a26), t25 = suma(dentro, a25)

  // Opciones con las unidades 2026 que tiene cada una en la base
  const opciones = de => {
    const o = {}
    filas.forEach(r => { const k = de(r); o[k] = (o[k] || 0) + a26(r) })
    return Object.entries(o)
  }
  const grupos = [
    ['comb', 'Combustible', opciones(r => cat[`${r[1]}|${r[3]}`].comb), k => COMB[k] || k, k => k],
    ['trans', 'Transmisión', opciones(r => cat[`${r[1]}|${r[3]}`].trans), k => k, k => k],
    ['trac', 'Tracción', opciones(r => cat[`${r[1]}|${r[3]}`].trac), k => k, k => k],
    ['seg', 'Segmento', opciones(r => r[4]), k => SEG[k] || k, k => k],
    ['franjas', 'Precio de factura', opciones(r => r[5]).sort((x, y) => +x[0] - +y[0]), k => rango(+k), k => +k],
  ]

  const cambiar = nuevo => {
    const todo = { ...cfgs, [tab]: nuevo }
    setCfgs(todo)
    enviar({ industria: { [tab]: nuevo } })
  }
  const alternar = (campo, valor) => {
    const l = cfg[campo] || []
    cambiar({ ...cfg, [campo]: l.includes(valor) ? l.filter(x => x !== valor) : [...l, valor] })
  }

  const deci = decisiones || {}
  const fordFuera = filas.filter(r => r[1] === 'FORD' && deci[`${r[1]}|${r[3]}`] === 'entra' && !enIndustria(r, cfg, cat) && a26(r))

  const porVersion = {}
  dentro.forEach(r => {
    const id = `${r[1]}|${r[3]}`
    const x = (porVersion[id] = porVersion[id] || { marca: r[1], version: r[3], comb: cat[id].comb, trans: cat[id].trans, trac: cat[id].trac, seg: r[4], rangos: {}, a: 0, b: 0, estado: deci[id] || '' })
    x.a += a26(r); x.b += a25(r)
    if (a26(r)) x.rangos[r[5]] = (x.rangos[r[5]] || 0) + a26(r)
  })
  const palabras = q.toLowerCase().split(' ')
  const versiones = Object.values(porVersion)
    .filter(x => palabras.every(w => `${x.marca} ${x.version}`.toLowerCase().includes(w)) && (!estado || (estado === 'sin' ? !x.estado : x.estado === estado)))
    .sort((x, y) => y.a - x.a || y.b - x.b)
  const rangosTxt = x => Object.entries(x.rangos).sort((i, j) => +i[0] - +j[0]).map(([k, u]) => `${rango(+k)} (${num(u)})`).join(' · ')

  const descargar = () => {
    const celdas = [['Marca', 'Versión', 'Combustible', 'Transmisión', 'Tracción', 'Segmento', 'Precio de factura (un. 2026)', `2025 ene-mes ${M}`, `2026 ene-mes ${M}`, 'Marca en admin'],
      ...versiones.map(x => [x.marca, x.version, COMB[x.comb] || x.comb, x.trans, x.trac, SEG[x.seg] || x.seg, rangosTxt(x), x.b, x.a, x.estado || 'sin marcar'])]
    const csv = '﻿' + celdas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `industria_${tab}.csv`
    a.click()
  }

  return <div style={{ background: C.w, border: `2px solid ${C.navy}`, borderRadius: 12, padding: 14, marginBottom: 16 }}>
    <div style={{ fontSize: 14, fontWeight: 800, color: C.txt }}>Industria de {nombre} · filtros fijos</div>
    <div style={{ fontSize: 11, color: C.mut, marginBottom: 10 }}>Esto arma el título “la industria crece o cae” del informe. No depende de las marcas. Se guarda solo. Sin nada elegido en una fila = entran todos.</div>
    {grupos.map(([campo, etiqueta, ops, texto, valor]) => <div key={campo} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
      <span style={{ fontSize: 10, fontWeight: 700, color: C.mut, textTransform: 'uppercase', width: 110 }}>{etiqueta}</span>
      {ops.map(([k, u]) => <button key={k} style={boton((cfg[campo] || []).includes(valor(k)))} title={`${num(u)} unidades en 2026`} onClick={() => alternar(campo, valor(k))}>{texto(k)}</button>)}
    </div>)}

    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'baseline', background: C.acB, borderRadius: 10, padding: '10px 14px', marginTop: 4 }}>
      <div><div style={{ fontSize: 10, color: C.mut, fontWeight: 700 }}>2026</div><b style={{ fontSize: 22 }}>{num(t26)}</b></div>
      <div><div style={{ fontSize: 10, color: C.mut, fontWeight: 700 }}>2025</div><b style={{ fontSize: 22 }}>{num(t25)}</b></div>
      <div><div style={{ fontSize: 10, color: C.mut, fontWeight: 700 }}>VARIACIÓN</div><b style={{ fontSize: 22, color: t26 >= t25 ? C.up : C.dn }}>{pct(t26, t25)}</b></div>
      <div><div style={{ fontSize: 10, color: C.mut, fontWeight: 700 }}>FORD ADENTRO 2026</div><b style={{ fontSize: 22 }}>{num(suma(dentro.filter(r => r[1] === 'FORD'), a26))}</b></div>
      <div style={{ fontSize: 11, color: C.sub, flex: 1, minWidth: 200 }}>{textoIndustria(cfg, datos)} · Nacional · enero a mes {M}</div>
    </div>

    {fordFuera.length > 0 && <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 10, padding: '8px 12px', marginTop: 8, fontSize: 12, color: '#991B1B' }}>
      <b>Ojo: {num(suma(fordFuera, a26))} unidades de Ford en Entra quedan fuera.</b> {[...new Set(fordFuera.map(r => `${r[3]} (factura ${rango(r[5])})`))].join(' · ')}
    </div>}

    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
      <button style={boton(ver)} onClick={() => setVer(!ver)}>{ver ? 'Ocultar la data' : 'Ver la data para verificar'}</button>
      <button style={boton(false)} onClick={descargar}>Descargar en Excel (CSV)</button>
      {ver && <>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="buscar marca o versión" style={{ border: `1px solid ${C.brd}`, borderRadius: 8, padding: '6px 8px', fontSize: 12 }} />
        <select value={estado} onChange={e => setEstado(e.target.value)} style={{ border: `1px solid ${C.brd}`, borderRadius: 8, padding: '6px 8px', fontSize: 12 }}>
          <option value="">Todas las marcas</option><option value="entra">Solo Entra</option><option value="ref">Solo Referencia</option><option value="no">Solo No entra</option><option value="sin">Sin marcar</option>
        </select>
      </>}
    </div>
    {ver && <div style={{ maxHeight: 420, overflow: 'auto', marginTop: 8, border: `1px solid ${C.brd}`, borderRadius: 8 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Marca', 'Versión', 'Combustible', 'Trans.', 'Tracc.', 'Segmento', 'Precio de factura (un. 2026)', '2025', '2026', 'Marca'].map((c, i) => <th key={i} style={{ ...th, textAlign: i > 6 && i < 9 ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
        <tbody>
          {versiones.map(x => <tr key={x.marca + x.version}>
            {[x.marca, x.version, COMB[x.comb] || x.comb, x.trans, x.trac, SEG[x.seg] || x.seg, rangosTxt(x)].map((v, i) => <td key={i} style={{ ...td, textAlign: 'left' }}>{v}</td>)}
            <td style={td}>{num(x.b)}</td><td style={{ ...td, fontWeight: 700 }}>{num(x.a)}</td>
            <td style={{ ...td, textAlign: 'left', color: C.sub }}>{{ entra: 'Entra', ref: 'Referencia', no: 'No entra' }[x.estado] || '—'}</td>
          </tr>)}
          <tr style={{ background: C.acB, fontWeight: 800 }}><td style={{ ...td, textAlign: 'left' }} colSpan={7}>Total de {num(versiones.length)} versiones a la vista</td><td style={td}>{num(suma(versiones, x => x.b))}</td><td style={td}>{num(suma(versiones, x => x.a))}</td><td style={td} /></tr>
        </tbody>
      </table>
    </div>}
  </div>
}
