// @ts-nocheck
'use client'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { enviar, esEnLinea, leerDatos } from './enlinea'
import { UNIR } from '../components/alias'

/* Lista de modelos: Mel decide qué entra en cada pestaña.
   Estados: entra (compite) · ref (sale en gris como referencia) · no (no aparece). Sin marcar = no entra.
   Todo sale del Excel; se guarda en public/decisiones.json y public/precios_lista.json (solo local). */

const C = { navy: '#133A7C', brd: '#E2E8F0', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', dn: '#DC2626', gld: '#B45309', bg: '#F0F4F8', w: '#FFF', acB: '#EFF6FF' }
// comb: combustibles que se muestran en la pestaña (null = todos); cat: categoría con la que abre el filtro
import PanelIndustria from './PanelIndustria'
const TABS = [
  { id: 'g25', nombre: 'Gas 25-40K', comb: ['GASOLINA'], fijo: true, cat: 'SUV', franja: ['20', '30'], trans: ['TA'] },
  { id: 'h25', nombre: 'HEV 30-40K', comb: ['HIBRIDO'], fijo: true, cat: 'SUV', franja: ['30'] },
  { id: 'h40', nombre: 'HEV 40-50K', comb: ['HIBRIDO'], cat: 'SUV', franja: ['40'] },
  { id: 's5070', nombre: 'SUV 50-70K · Everest', comb: [], cat: 'SUV', franja: ['50', '60'] },
  { id: 's70100', nombre: 'SUV 70-100K · Explorer', comb: [], cat: 'SUV', franja: ['70', '80', '90'] },
  { id: 's100br', nombre: 'SUV 100-140K · Bronco', comb: [], cat: 'SUV', franja: ['100', '110', '120', '130'] },
  { id: 's100ex', nombre: 'SUV 100-140K · Expedition', comb: [], cat: 'SUV', franja: ['100', '110', '120', '130'] },
  { id: 'pdtm', nombre: 'PU Diesel TM', comb: ['DIESEL'], cat: 'PICK UPS', trans: ['TM'], franja: ['40', '50', '60'] },
  { id: 'pdta', nombre: 'PU Diesel TA', comb: ['DIESEL'], cat: 'PICK UPS', trans: ['TA'], franja: ['50', '60', '70'] },
  { id: 'pfull', nombre: 'PU Full Size', comb: [], cat: 'PICK UPS', seg: ['FULL SIZE PICK UPS'], franja: ['60', '70', '80', '90'] },
]
const COMB = { GASOLINA: 'Gasolina', HIBRIDO: 'Híbrido', DIESEL: 'Diésel', 'ELECTRICO BEV': 'Eléctrico' }
const vacio = (T) => ({ q: '', marca: [], comb: T.comb || [], cat: T.cat ? [T.cat] : [], seg: T.seg || [], trac: [], trans: T.trans || [], tec: [], franja: T.franja || [], estado: '', conprecio: '', pmin: '', pmax: '' })
const ESTADOS = [['entra', 'Entra', C.up], ['ref', 'Referencia', C.gld], ['no', 'No entra', C.dn]]
const num = v => Math.round(v).toLocaleString('de-DE')
const tecnologia = (comb, v) => comb === 'GASOLINA' ? 'Gasolina' : comb === 'DIESEL' ? 'Diésel' : comb === 'ELECTRICO BEV' ? 'Eléctrico'
  : /PHEV|DM-I|DMI/.test(v) ? 'PHEV' : /MHEV|ISG/.test(v) ? 'MHEV' : 'HEV'
const franjaTxt = (fr, rangos) => Object.entries(fr).sort((a, b) => +a[0] - +b[0]).map(([k, v]) => `${rangos[k] || k} (${num(v)})`).join(' · ')

const sel = { border: `1px solid ${C.brd}`, borderRadius: 8, padding: '6px 8px', fontSize: 12, background: C.w, color: C.txt, minWidth: 110 }
const th = { textAlign: 'left', fontSize: 10, color: C.mut, textTransform: 'uppercase', padding: '6px 8px', borderBottom: `2px solid ${C.brd}`, position: 'sticky', top: 0, background: C.w, zIndex: 2 }
const td = { fontSize: 12, color: C.txt, padding: '5px 8px', borderBottom: `1px solid ${C.brd}`, verticalAlign: 'middle' }

const Boton = ({ activo, color, onClick, children, chico }) => (
  <button onClick={onClick} style={{ border: `1px solid ${activo ? color : C.brd}`, background: activo ? color : C.w, color: activo ? C.w : C.sub, borderRadius: 99, padding: chico ? '2px 9px' : '5px 12px', fontSize: chico ? 11 : 12, fontWeight: 700, cursor: 'pointer', marginRight: 4 }}>{children}</button>
)

// Lista desplegable con casillas: se pueden marcar varias opciones
function Multi({ label, valor, onChange, opciones }) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef(null)
  useEffect(() => {
    const cerrar = e => { if (caja.current && !caja.current.contains(e.target)) setAbierto(false) }
    document.addEventListener('mousedown', cerrar)
    return () => document.removeEventListener('mousedown', cerrar)
  }, [])
  const alternar = k => onChange(valor.includes(k) ? valor.filter(x => x !== k) : [...valor, k])
  const texto = !valor.length ? 'Todos' : valor.length === 1 ? (opciones.find(o => o[0] === valor[0])?.[1] || valor[0]) : `${valor.length} seleccionados`
  return <div ref={caja} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 2, fontSize: 10, color: C.mut, textTransform: 'uppercase', fontWeight: 700 }}>
    {label}
    <button onClick={() => setAbierto(!abierto)} style={{ ...sel, textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8, borderColor: valor.length ? C.navy : C.brd, color: valor.length ? C.navy : C.txt, fontWeight: valor.length ? 700 : 400, textTransform: 'none' }}>
      <span>{texto}</span><span style={{ color: C.mut }}>▾</span>
    </button>
    {abierto && <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 20, marginTop: 4, background: C.w, border: `1px solid ${C.brd}`, borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,.12)', padding: 6, minWidth: 190, maxHeight: 280, overflowY: 'auto', textTransform: 'none', fontWeight: 400 }}>
      <div style={{ display: 'flex', gap: 10, padding: '2px 6px 6px', fontSize: 11 }}>
        <button onClick={() => onChange(opciones.map(o => o[0]))} style={{ border: 'none', background: 'none', color: C.navy, cursor: 'pointer', fontWeight: 700, padding: 0 }}>Todas</button>
        <button onClick={() => onChange([])} style={{ border: 'none', background: 'none', color: C.navy, cursor: 'pointer', fontWeight: 700, padding: 0 }}>Ninguna</button>
      </div>
      {opciones.map(([k, l]) => <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 6px', fontSize: 12, color: C.txt, cursor: 'pointer', borderRadius: 6 }}>
        <input type="checkbox" checked={valor.includes(k)} onChange={() => alternar(k)} /> {l}
      </label>)}
    </div>}
  </div>
}

export default function AdminModelos() {
  const [cat, setCat] = useState(null)
  const [dec, setDec] = useState(null)
  const [precios, setPrecios] = useState(null)
  const [tab, setTab] = useState('g25')
  const [f, setF] = useState(vacio(TABS[0]))
  const [guardado, setGuardado] = useState('')
  const [abiertos, setAbiertos] = useState({})
  const listo = useRef(false)
  const timer = useRef(null)
  const cola = useRef(Promise.resolve())

  useEffect(() => {
    const u = n => fetch(`/${n}?v=${Date.now()}`).then(r => r.json())
    Promise.all([u('catalogo_versiones.json'), leerDatos('decisiones'), leerDatos('precios')]).then(([c, d, p]) => { setCat(c); setDec(d); setPrecios(p); setTimeout(() => { listo.current = true }, 50) })
  }, [])

  // Guarda solo después de un cambio de Mel
  const guardar = (d, p) => {
    clearTimeout(timer.current)
    setGuardado('Guardando…')
    timer.current = setTimeout(() => {
      // Un guardado a la vez y en orden, para que el último cambio sea el que queda
      cola.current = cola.current.then(() => enviar({ decisiones: d, precios: p })
        .then(r => setGuardado(r.ok ? (esEnLinea() ? 'Borrador (falta publicar)' : 'Guardado ✓') : 'No se pudo guardar')).catch(() => setGuardado('No se pudo guardar')))
    }, 400)
  }

  const T = TABS.find(t => t.id === tab)
  // Los cambios ya se guardan solos; el botón espera a que termine y lo confirma, sin salir del admin
  const guardarAhora = async () => {
    setGuardado('Guardando…')
    await new Promise(r => setTimeout(r, 700))
    await cola.current
    setGuardado(g => (g === 'No se pudo guardar' ? g : 'Guardado ✓'))
  }
  const byId = useMemo(() => (cat ? Object.fromEntries(cat.filas.map(r => [r.id, r])) : {}), [cat])
  // Por revisar: lo que entra o es referencia y vende, pero no tiene precio o tiene el precio por validar
  const pendientesDe = (t) => {
    if (!dec || !precios) return 0
    const vistos = new Set()
    let n = 0
    Object.entries(dec[t.id] || {}).forEach(([id, e]) => {
      const r = byId[id]
      if (!r || !['entra', 'ref'].includes(e) || !(r.u26 > 0)) return
      const clave = UNIR[r.version] || r.version
      const k = `${r.marca}|${clave}`
      if (vistos.has(k)) return
      vistos.add(k)
      const p = precios.find(x => x.marca === r.marca && x.version === clave)
      if (!p || !p.precio || p.estado !== 'ok') n++
    })
    return n
  }
  const filas = useMemo(() => (cat ? cat.filas.filter(r => !T.fijo || T.comb.includes(r.comb)).map(r => ({ ...r, tec: tecnologia(r.comb, r.version), clave: UNIR[r.version] || r.version })) : []), [cat, tab])
  const precioDe = r => precios?.find(p => p.marca === r.marca && p.version === r.clave)
  const estadoDe = r => dec?.[tab]?.[r.id] || ''
  const opciones = k => [...new Set(filas.filter(r => (k === 'franja' ? true : true)).flatMap(r => (k === 'franja' ? Object.keys(r.franjas) : [r[k]])))].filter(x => x !== undefined && x !== '').sort((a, b) => (k === 'franja' ? +a - +b : String(a).localeCompare(String(b))))

  const visibles = filas.filter(r => {
    const txt = `${r.marca} ${r.modelo} ${r.version}`.toLowerCase()
    const p = precioDe(r)?.precio
    return (!f.q || f.q.toLowerCase().split(' ').every(w => txt.includes(w)))
      && (!f.marca.length || f.marca.includes(r.marca)) && (!f.comb.length || f.comb.includes(r.comb)) && (!f.cat.length || f.cat.includes(r.cat)) && (!f.seg.length || f.seg.includes(r.seg))
      && (!f.trac.length || f.trac.includes(r.trac)) && (!f.trans.length || f.trans.includes(r.trans)) && (!f.tec.length || f.tec.includes(r.tec))
      && (!f.franja.length || f.franja.some(k => (r.franjas[k] || 0) > 0 || (r.franjas25[k] || 0) > 0))
      && (!f.estado || (f.estado === 'sin' ? !estadoDe(r) : f.estado === 'comp' ? ['entra', 'ref'].includes(estadoDe(r)) : estadoDe(r) === f.estado))
      && (!f.conprecio || (f.conprecio === 'con' ? !!p : f.conprecio === 'rev' ? r.u26 > 0 && (!p || precioDe(r).estado !== 'ok') : !p))
      && (!f.pmin || (p && p >= +f.pmin)) && (!f.pmax || (p && p <= +f.pmax))
  })
  const grupos = (() => {
    const g = {}
    visibles.forEach(r => { const k = `${r.marca}|${r.modelo}`; (g[k] = g[k] || { k, marca: r.marca, modelo: r.modelo, v: [], u: 0 }).v.push(r); g[k].u += r.u26 })
    return Object.values(g).sort((a, b) => b.u - a.u)
  })()

  if (!cat || !dec || !precios) return <div style={{ padding: 40, fontFamily: 'sans-serif' }}>Cargando…</div>

  const marcar = (ids, estado) => {
    const nuevo = { ...dec, [tab]: { ...(dec[tab] || {}) } }
    ids.forEach(id => { if (estado === '') delete nuevo[tab][id]; else nuevo[tab][id] = estado })
    setDec(nuevo); guardar(nuevo, null)
  }
  const ponerPrecio = (r, valor, estado) => {
    const resto = precios.filter(p => !(p.marca === r.marca && p.version === r.clave))
    const actual = precioDe(r)
    const precio = valor === undefined ? actual?.precio : valor
    const nuevo = precio ? [...resto, { marca: r.marca, version: r.clave, precio: +precio, estado: estado || actual?.estado || 'por validar', nota: actual?.nota || 'cargado en el admin' }] : [...resto, { marca: r.marca, version: r.clave, precio: 0, estado: 'por validar', nota: 'borrado en el admin' }]
    setPrecios(nuevo); guardar(null, nuevo)
  }

  const cuenta = e => { const x = filas.filter(r => (!f.cat.length || f.cat.includes(r.cat)) && (!f.comb.length || f.comb.includes(r.comb)) && (e === 'sin' ? !estadoDe(r) : estadoDe(r) === e)); return [x.length, x.reduce((t, r) => t + r.u26, 0)] }
  const resumen = [['entra', 'Entran'], ['ref', 'Referencia'], ['no', 'No entran'], ['sin', 'Sin decidir']].map(([e, l]) => ({ e, l, c: cuenta(e) }))
  const idsVisibles = visibles.map(r => r.id)
  const Filtro = (k, label) => <Multi key={k} label={label} valor={f[k]} onChange={v => setF({ ...f, [k]: v })}
    opciones={opciones(k).map(o => [String(o), k === 'franja' ? (cat.rangos[o] || o) : k === 'comb' ? (COMB[o] || o) : String(o)])} />

  return <div style={{ background: C.bg, minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif', color: C.txt, padding: '18px 24px' }}>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
      <h1 style={{ fontSize: 20, margin: 0, color: C.navy }}>Lista de modelos · qué entra en cada pestaña</h1>
      <span style={{ fontSize: 12, color: C.mut }}>Datos del Excel hasta {['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][(cat.mes||10)-1]} 2026 · {guardado}</span>
    </div>
    <div style={{ display: 'flex', gap: 8, margin: '12px 0', flexWrap: 'wrap' }}>
      {TABS.map(t => <Boton key={t.id} activo={tab === t.id} color={C.navy} onClick={() => { setTab(t.id); setF(vacio(t)) }}>{t.nombre}{pendientesDe(t) > 0 && <span title="Por revisar: entra o es referencia y falta precio o está por validar" style={{ marginLeft: 8, background: '#F59E0B', color: '#fff', borderRadius: 99, padding: '1px 7px', fontSize: 10, fontWeight: 800 }}>{pendientesDe(t)}</span>}</Boton>)}
    </div>
    {!esEnLinea() && <button onClick={guardarAhora} style={{ position: 'fixed', right: 24, bottom: 24, zIndex: 20, background: C.navy, color: C.w, border: 'none', borderRadius: 99, padding: '14px 24px', fontSize: 14, fontWeight: 800, cursor: 'pointer', boxShadow: '0 6px 20px rgba(8,21,52,.35)' }}>{guardado === 'Guardando…' ? 'Guardando…' : guardado === 'No se pudo guardar' ? 'No se pudo guardar' : guardado === 'Guardado ✓' ? 'Guardado ✓' : 'Guardar'}</button>}
    <PanelIndustria key={tab} tab={tab} nombre={T.nombre} decisiones={dec[tab]} />
    <div style={{ fontSize: 14, fontWeight: 800, color: C.txt, marginBottom: 8 }}>Competencia · qué modelos entran del BBC hacia abajo</div>
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
      {resumen.map(x => <div key={x.e} onClick={() => setF({ ...f, estado: f.estado === x.e ? '' : x.e })} style={{ cursor: 'pointer', background: f.estado === x.e ? C.acB : C.w, border: `1px solid ${f.estado === x.e ? C.navy : C.brd}`, borderRadius: 10, padding: '8px 14px' }}>
        <div style={{ fontSize: 11, color: C.mut, fontWeight: 700 }}>{x.l}</div>
        <div style={{ fontSize: 18, fontWeight: 800 }}>{num(x.c[0])} <span style={{ fontSize: 11, color: C.sub, fontWeight: 500 }}>versiones · {num(x.c[1])} un.</span></div>
      </div>)}
      <div onClick={() => setF({ ...vacio(T), franja: [], seg: [], estado: 'comp', conprecio: 'rev' })} style={{ cursor: 'pointer', background: '#FFFBEB', border: '1px solid #F59E0B', borderRadius: 10, padding: '8px 14px' }}>
        <div style={{ fontSize: 11, color: '#B45309', fontWeight: 700 }}>Por revisar</div>
        <div style={{ fontSize: 18, fontWeight: 800 }}>{num(pendientesDe(T))} <span style={{ fontSize: 11, color: C.sub, fontWeight: 500 }}>sin precio o por validar · clic para verlas</span></div>
      </div>
      <div style={{ fontSize: 11, color: C.mut, alignSelf: 'center', maxWidth: 360 }}>Las marcas deciden quién compite (del BBC hacia abajo). La industria de cada pestaña usa filtros fijos y no cambia al marcar. Las unidades son enero–{['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][(cat.mes||10)-1]} 2026. Clic en una tarjeta para filtrar por ese estado.</div>
    </div>

    <div style={{ position: 'sticky', top: 0, zIndex: 5, background: C.bg, paddingBottom: 8 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', background: C.w, border: `1px solid ${C.brd}`, borderRadius: 12, padding: 12 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 10, color: C.mut, textTransform: 'uppercase', fontWeight: 700 }}>Buscar marca, modelo o versión
          <input value={f.q} onChange={e => setF({ ...f, q: e.target.value })} placeholder="ej. kona" style={{ ...sel, minWidth: 190 }} /></label>
        {Filtro('marca', 'Marca')}{Filtro('comb', 'Combustible')}{Filtro('cat', 'Categoría')}{Filtro('seg', 'Segmento')}
        {Filtro('trac', 'Tracción')}{Filtro('trans', 'Transmisión')}
        {Filtro('tec', 'Tecnología')}
        {Filtro('franja', 'Rango de factura (Excel)')}
        <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 10, color: C.mut, textTransform: 'uppercase', fontWeight: 700 }}>Decisión
          <select value={f.estado} onChange={e => setF({ ...f, estado: e.target.value })} style={sel}>
            <option value="">Todas</option><option value="comp">Entra + Referencia</option><option value="entra">Solo Entra</option><option value="ref">Solo Referencia</option><option value="no">Solo No entra</option><option value="sin">Sin decidir</option>
          </select></label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 10, color: C.mut, textTransform: 'uppercase', fontWeight: 700 }}>Precio de lista
          <select value={f.conprecio} onChange={e => setF({ ...f, conprecio: e.target.value })} style={sel}>
            <option value="">Todos</option><option value="con">Solo con precio</option><option value="sin">Solo sin precio</option><option value="rev">Por revisar</option>
          </select></label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 10, color: C.mut, textTransform: 'uppercase', fontWeight: 700 }}>Precio de lista ($)
          <span><input value={f.pmin} onChange={e => setF({ ...f, pmin: e.target.value })} placeholder="mín" style={{ ...sel, minWidth: 0, width: 66 }} /> <input value={f.pmax} onChange={e => setF({ ...f, pmax: e.target.value })} placeholder="máx" style={{ ...sel, minWidth: 0, width: 66 }} /></span></label>
        <button onClick={() => setF(vacio(T))} style={{ ...sel, cursor: 'pointer', minWidth: 0 }}>Limpiar filtros</button>
      </div>
      <div style={{ marginTop: 8, fontSize: 12, color: C.sub, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <b>{num(visibles.length)}</b> versiones a la vista. Marcar todas las de la vista:
        {ESTADOS.map(([e, l, col]) => <Boton key={e} chico color={col} activo={false} onClick={() => marcar(idsVisibles, e)}>{l}</Boton>)}
        <Boton chico color={C.mut} activo={false} onClick={() => marcar(idsVisibles, '')}>Quitar marca</Boton>
      </div>
    </div>

    <div style={{ background: C.w, border: `1px solid ${C.brd}`, borderRadius: 12, overflow: 'auto', maxHeight: '68vh' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Marca · modelo / versión', 'Seg.', 'Tracc.', 'Trans.', 'Tecnología', 'Rango de factura en el Excel (un. 2026)', '2025', '2026', 'Precio de lista', 'Estado del precio', 'Decisión'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>
          {grupos.map(g => {
            const abierto = abiertos[g.k] !== false
            return <Fragment key={g.k}>
              <tr style={{ background: '#F8FAFC' }}>
                <td style={{ ...td, fontWeight: 800 }} colSpan={6}>
                  <button onClick={() => setAbiertos({ ...abiertos, [g.k]: !abierto })} style={{ border: 'none', background: 'none', cursor: 'pointer', color: C.navy, fontWeight: 800, fontSize: 12 }}>{abierto ? '▾' : '▸'} {g.marca} · {g.modelo}</button>
                  <span style={{ color: C.mut, fontWeight: 500 }}> {g.v.length} {g.v.length > 1 ? 'versiones' : 'versión'}</span>
                </td>
                <td style={td} /><td style={{ ...td, fontWeight: 800 }}>{num(g.u)}</td><td style={td} colSpan={2} />
                <td style={td}>{ESTADOS.map(([e, l, col]) => <Boton key={e} chico color={col} activo={g.v.every(r => estadoDe(r) === e)} onClick={() => marcar(g.v.map(r => r.id), e)}>{l}</Boton>)}</td>
              </tr>
              {abierto && g.v.sort((a, b) => b.u26 - a.u26).map(r => {
                const p = precioDe(r)
                return <tr key={r.id}>
                  <td style={{ ...td, paddingLeft: 26 }}>{r.version}</td>
                  <td style={td}>{r.seg}</td><td style={td}>{r.trac}</td><td style={td}>{r.trans}</td><td style={td}>{r.tec}</td>
                  <td style={{ ...td, color: C.sub, fontSize: 11 }}>{franjaTxt(r.franjas, cat.rangos) || '—'}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{num(r.u25)}</td><td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{num(r.u26)}</td>
                  <td style={td}><input defaultValue={p?.precio || ''} key={r.id + (p?.precio || '')} placeholder="—" onBlur={e => { if ((e.target.value || '') !== String(p?.precio || '')) ponerPrecio(r, e.target.value.replace(/\D/g, '')) }} style={{ ...sel, minWidth: 0, width: 80, textAlign: 'right' }} /></td>
                  <td style={td}>{p && <select value={p.estado === 'ok' ? 'ok' : 'por validar'} onChange={e => ponerPrecio(r, undefined, e.target.value)} style={{ ...sel, minWidth: 0, color: p.estado === 'ok' ? C.up : C.gld }}><option value="ok">Validado</option><option value="por validar">Por validar</option></select>}</td>
                  <td style={td}>{ESTADOS.map(([e, l, col]) => <Boton key={e} chico color={col} activo={estadoDe(r) === e} onClick={() => marcar([r.id], estadoDe(r) === e ? '' : e)}>{l}</Boton>)}</td>
                </tr>
              })}
            </Fragment>
          })}
        </tbody>
      </table>
      {grupos.length === 0 && <div style={{ padding: 24, color: C.mut, fontSize: 13 }}>Ninguna versión coincide con los filtros.</div>}
    </div>
  </div>
}
