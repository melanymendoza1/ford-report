// @ts-nocheck
'use client'
import { useEffect, useState } from 'react'
import { useCatalogo, useIndustria, enIndustria } from '../components/industria'

/* Boletín de 2 páginas para descargar (PDF desde imprimir). Mismas definiciones que las pestañas.
   orgu_ventas.json (facturación Orgu) es opcional y confidencial: si no existe, no sale nada de Orgu. */

const C = { navy: '#133A7C', night: '#081534', sky: '#47A8E5', azul: '#1D6FD6', mut: '#8896AB', sub: '#5A6B80', txt: '#1A2332', up: '#0D9F6E', dn: '#DC2626', gris: '#C5CEDB' }
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const num = v => Math.round(v).toLocaleString('de-DE')
const signo = v => (v > 0 ? '+' : v < 0 ? '−' : '')
const col = v => (v > 0 ? C.up : v < 0 ? C.dn : C.mut)
// Base menor a 20: se habla en unidades, no en porcentaje
const variacion = (a, b) => (!b ? (a ? 'nuevo' : '—') : b < 20 ? `${signo(a - b)}${num(Math.abs(a - b))} un.` : `${signo(a - b)}${num(Math.abs((a / b - 1) * 100))} %`)
const V = ({ a, b }) => <b style={{ color: col(a - b), fontWeight: 600 }}>{variacion(a, b)}</b>

const MODELOS = [
  ['New Territory', v => v.startsWith('TERRITORY') && v.includes('HYBRID'), 'h25', 'SUV híbrida 4x2, factura $30–40K'],
  ['Everest', v => v.startsWith('EVEREST'), 's5070', 'SUV 4x4 automática, $50–70K'],
  ['Explorer', v => v.startsWith('EXPLORER'), 's70100', 'SUV gasolina automática, $80–100K'],
  ['Expedition Platinum', v => v.includes('EXPEDITION'), 's100ex', 'SUV automática, $110–160K'],
  ['Bronco Badlands', v => v.startsWith('BRONCO'), 's100br', 'SUV 4x4 automática, $100–130K'],
  ['Escape gasolina', v => v.startsWith('ESCAPE') && !/HYBRID|HEV/.test(v), 'g25', 'SUV gasolina automática, $20–50K'],
  ['Escape ST Line (híbrida)', v => v.startsWith('ESCAPE') && /HYBRID|HEV/.test(v), 'h40', 'SUV híbrida automática, $40–50K'],
  ['F-150 (XLT, Lariat, Platinum)', v => /^F-?150/.test(v) && /XLT|LARIAT|PLATINUM/.test(v), 'pfull', 'Pick up full size automática, desde $60K'],
  ['Ranger XL (manual)', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TM /.test(v + ' '), 'pdtm', 'Pick up diésel manual 4x4'],
  ['Ranger XLT (automática)', v => v.startsWith('RANGER') && v.includes('DIESEL') && / TA /.test(v + ' ') && !v.includes('LIMITED'), 'pdta', 'Pick up diésel automática 4x4'],
  ['Ranger Limited', v => v.startsWith('RANGER') && v.includes('LIMITED'), 'pdta', null],
  ['Ranger Raptor', v => v.startsWith('RANGER RAPTOR'), null, null],
  ['F-150 Raptor', v => /^F-?150/.test(v) && v.includes('RAPTOR'), null, null],
]
const FOTO = { 'New Territory': 'territory', Everest: 'everest', Explorer: 'explorerplatinum', 'Expedition Platinum': 'expeditionplatinum', 'Bronco Badlands': 'bronco', 'Escape gasolina': 'escape15', 'Escape ST Line (híbrida)': 'escapestline', 'F-150 (XLT, Lariat, Platinum)': 'f150full', 'Ranger XL (manual)': 'rangerxl', 'Ranger XLT (automática)': 'rangerxlt', 'Ranger Raptor': 'rangerraptor_verde', 'F-150 Raptor': 'f150raptor' }
const ARCH = { g25: 'gas', h25: 'hib', h40: 'hib', s5070: 'suv', s70100: 'suv', s100br: 'suv', s100ex: 'suv', pdtm: 'pu', pdta: 'pu', pfull: 'pu' }

export default function Boletin() {
  const [d, setD] = useState(null)
  const catalogo = useCatalogo()
  const [industria] = useIndustria()
  useEffect(() => {
    const u = n => fetch(`/${n}?v=${Date.now()}`).then(r => (r.ok ? r.json() : null)).catch(() => null)
    Promise.all(['industria_mensual', 'datos_suv', 'datos_pickups', 'suv_gasolina', 'suv_hibrido', 'decisiones', 'orgu_ventas'].map(n => u(`${n}.json`)))
      .then(([ind, suv, pu, gas, hib, dec, orgu]) => setD({ ind, suv, pu, gas, hib, dec, orgu }))
  }, [])
  // Desde "Imprimir" del reporte: abre la ventana de impresión cuando ya cargaron datos y fotos
  const listo = !!(d && industria && Object.keys(catalogo).length)
  useEffect(() => {
    if (!listo || !window.location.search.includes('imprimir')) return
    const fotos = [...document.images].map(i => i.decode().catch(() => {}))
    let vivo = true
    Promise.all(fotos).then(() => setTimeout(() => { if (vivo) { window.history.replaceState(null, '', '/boletin'); window.print() } }, 300))
    return () => { vivo = false }
  }, [listo])

  if (!d || !industria || !Object.keys(catalogo).length) return <div style={{ padding: 40, fontFamily: 'sans-serif' }}>Cargando…</div>

  const { ind, suv, pu, dec, orgu } = d
  const M = ind.mes, iNov = 24 + M - 1
  const mes = MES[M - 1], Mes = mes[0].toUpperCase() + mes.slice(1), ant = MES[(M + 10) % 12]
  const suma = (l, a, b) => l.reduce((t, f) => t + f[f.length - 1].slice(a, b).reduce((x, y) => x + y, 0), 0)
  const medir = l => ({ a: suma(l, 24, 24 + M), b: suma(l, 12, 12 + M), n: suma(l, iNov, iNov + 1), o: suma(l, iNov - 1, iNov), p: suma(l, iNov - 12, iNov - 11) })
  const F = f => f[3] === 'FORD'
  const mercado = medir(ind.filas), ford = medir(ind.filas.filter(F))
  const tipos = [['SUV', ['SUV']], ['Pick-ups', ['PICK UPS']], ['Autos', ['AUTOMOV. DE PASAJEROS']], ['Camiones, buses y vans', ['CAMION', 'BUS', 'VAN']]].map(([nom, c]) => ({ nom, ...medir(ind.filas.filter(f => c.includes(f[1]))) }))
  const elec = medir(ind.filas.filter(f => /HIBRIDO|ELECTRICO/.test(f[2])))
  const provs = [['Pichincha', 'PICHINCHA'], ['Guayas', 'GUAYAS'], ['Manabí', 'MANABÍ'], ['El Oro', 'EL ORO'], ['Resto del país', 'OTRAS']].map(([n, k]) => ({ n, k, m: medir(ind.filas.filter(f => f[0] === k)), f: medir(ind.filas.filter(f => f[0] === k && F(f))) }))
  const sinNT = ford.a - medir(suv.filas.filter(f => f[1] === 'FORD' && MODELOS[0][1](f[3]))).a

  const oSuma = (es, soloMes) => (orgu?.filas || []).filter(f => es(f) && (!soloMes || f[0] === M)).reduce((t, f) => t + f[3], 0)
  const oAno = oSuma(f => f[0] <= M), oMes = oSuma(() => true, true), oAnt = oSuma(f => f[0] === M - 1)

  const fuente = { gas: d.gas, hib: d.hib, suv, pu }
  const fordFilas = [...suv.filas, ...pu.filas].filter(f => f[1] === 'FORD')
  const modelos = MODELOS.map(([nombre, es, pest, seg]) => {
    const f = medir(fordFilas.filter(x => es(x[3]) && !/F-?(350|450)/.test(x[3]) && (!pest || !seg || !dec?.[pest] || dec[pest][`FORD|${x[3]}`] === 'entra')))
    const s = seg ? medir(fuente[ARCH[pest]].filas.filter(x => enIndustria(x, industria[pest], catalogo))) : null
    const o = orgu ? oSuma(x => x[0] <= M && es(x[2])) : null
    const pf = f.b >= 20 ? (f.a / f.b - 1) * 100 : null, ps = s?.b ? (s.a / s.b - 1) * 100 : null
    const estado = !s ? null : !f.b ? ['★ Nuevo este año', C.azul] : pf === null ? ['Pocas unidades: se lee en unidades', C.mut]
      : pf - ps > 5 ? ['▲ Ganamos terreno', C.up] : pf - ps < -5 ? ['▼ Perdemos terreno', C.dn] : ['= Vamos parejo', C.mut]
    return { nombre, seg, f, s, o, pf, ps, estado }
  }).filter(x => x.f.a || x.f.b)
  const principales = modelos.filter(x => x.seg)
  const otras = modelos.filter(x => !x.seg)
  const fm = ind.filas.filter(F)
  const porMes = Array.from({ length: M }, (_, i) => ({ a: suma(fm, 24 + i, 25 + i), b: suma(fm, 12 + i, 13 + i) }))
  const topeMes = Math.max(...porMes.flatMap(x => [x.a, x.b]), 1)
  const pctSin = Math.abs(sinNT / ford.b - 1) * 100

  const raya = '1px solid #EDF0F4'
  const th = { textAlign: 'right', fontSize: 9.5, color: C.mut, fontWeight: 500, textTransform: 'uppercase', letterSpacing: .8, padding: '0 0 6px', borderBottom: `1px solid ${C.navy}` }
  const td = { textAlign: 'right', fontSize: 12.5, padding: '6px 0', borderBottom: raya }
  const izq = { textAlign: 'left' }
  const Sec = ({ children }) => <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', fontWeight: 700, color: C.navy, margin: '26px 0 10px' }}>{children}</div>
  const Cab = ({ p }) => <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: C.night, margin: '0 -48px', padding: '10px 48px' }}>
      <img src="/images/logo_orgu_ford.png" alt="Orgu Ford" style={{ height: 22 }} />
      <span style={{ color: '#94A9CC', fontSize: 10 }}>{p} / 2</span>
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 22, paddingBottom: 12, borderBottom: `2px solid ${C.navy}` }}>
      <div style={{ fontSize: 30, fontWeight: 300, color: C.night }}>Boletín de mercado <b style={{ fontWeight: 700 }}>{Mes} 2026</b></div>
      <div style={{ fontSize: 10, color: C.mut }}>Matrículas AEADE</div>
    </div>
  </div>
  const Cifra = ({ t, v, children, primera }) => <div style={{ padding: '0 14px', borderLeft: primera ? 'none' : raya }}>
    <div style={{ fontSize: 10, color: C.mut }}>{t}</div>
    <div style={{ fontSize: 30, fontWeight: 300, color: C.night, margin: '2px 0' }}>{v}</div>
    <div style={{ fontSize: 10.5, color: C.mut, lineHeight: 1.6 }}>{children}</div>
  </div>
  const Pie = () => <div style={{ fontSize: 8.5, color: C.mut, marginTop: 'auto', padding: '8px 0 16px', borderTop: raya, lineHeight: 1.5 }}>Fuente: AEADE. "Ford" es toda la marca en el país (incluye Quito Motors). Provincias por residencia del comprador. Con base menor a 20 se muestra la diferencia en unidades.{orgu ? ' Orgu: unidades facturadas, incluye gestiones de importación. Confidencial.' : ''}</div>

  return <div className="fondo">
    <style>{`
      .fondo{background:#E9ECF2;min-height:100vh;padding:16px;font-family:'FordF1',Inter,system-ui,sans-serif;color:${C.txt}}
      .hoja{background:#fff;width:794px;height:1122px;overflow:hidden;box-sizing:border-box;padding:0 48px;margin:0 auto 16px;display:flex;flex-direction:column;box-shadow:0 8px 30px rgba(8,21,52,.1)}
      .hoja table{width:100%;border-collapse:collapse}
      @page{size:A4;margin:0}
      @media print{.fondo{background:#fff;padding:0}.hoja{margin:0;box-shadow:none;page-break-after:always}.no-print{display:none!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    `}</style>
    <div className="no-print" style={{ width: 794, margin: '0 auto 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <a href="/" style={{ color: C.navy, fontSize: 13 }}>← Volver al reporte</a>
      <button onClick={() => window.print()} style={{ background: C.night, color: '#fff', border: 'none', borderRadius: 99, padding: '10px 22px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Descargar PDF</button>
    </div>

    <div className="hoja">
      <Cab p={1} />
      <div style={{ fontSize: 17, lineHeight: 1.45, margin: '18px 0 20px', color: C.night }}>Ford crece <b>{num((ford.a / ford.b - 1) * 100)}%</b> en el año y el mercado {num((mercado.a / mercado.b - 1) * 100)}%. Sin New Territory, Ford {sinNT >= ford.b ? 'crecería' : 'caería'} <b>{num(pctSin)}%</b>.</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', margin: '0 -14px' }}>
        <Cifra primera t={`Ford · enero–${mes}`} v={num(ford.a)}><V a={ford.a} b={ford.b} /> vs 2025{orgu && <div style={{ color: C.azul, fontWeight: 700 }}>Orgu: {num(oAno)} ({num(oAno / ford.a * 100)}%)</div>}</Cifra>
        <Cifra t={`Mercado · enero–${mes}`} v={num(mercado.a)}><V a={mercado.a} b={mercado.b} /> vs 2025</Cifra>
        <Cifra t={`Ford · ${mes}`} v={num(ford.n)}><V a={ford.n} b={ford.o} /> vs {ant}<br /><V a={ford.n} b={ford.p} /> vs {mes} 2025{orgu && <div style={{ color: C.azul, fontWeight: 700 }}>Orgu: {num(oMes)} ({num(oMes / ford.n * 100)}%)</div>}</Cifra>
        <Cifra t={`Mercado · ${mes}`} v={num(mercado.n)}><V a={mercado.n} b={mercado.o} /> vs {ant}<br /><V a={mercado.n} b={mercado.p} /> vs {mes} 2025</Cifra>
      </div>

      <Sec>Mercado por tipo</Sec>
      <table>
        <thead><tr><th style={{ ...th, ...izq }} /><th style={th}>{Mes}</th><th style={th}>vs {ant}</th><th style={th}>Enero–{mes}</th><th style={th}>vs 2025</th></tr></thead>
        <tbody>{tipos.map(x => <tr key={x.nom}><td style={{ ...td, ...izq }}>{x.nom}</td><td style={td}>{num(x.n)}</td><td style={td}><V a={x.n} b={x.o} /></td><td style={td}>{num(x.a)}</td><td style={td}><V a={x.a} b={x.b} /></td></tr>)}</tbody>
      </table>
      <div style={{ fontSize: 10.5, color: C.sub, marginTop: 6 }}>Híbridos y eléctricos: {num(elec.a / mercado.a * 100)}% del mercado en el año (2025: {num(elec.b / mercado.b * 100)}%).</div>

      <Sec>Ford mes a mes</Sec>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${M},1fr)` }}>
        {porMes.map((x, i) => <div key={i} style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 9.5, color: C.night, marginBottom: 2 }}>{num(x.a)}</div>
          <div style={{ height: 50, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 2, borderBottom: raya }}>
            <div style={{ width: 5, height: x.b / topeMes * 50, background: C.gris }} />
            <div style={{ width: 9, height: x.a / topeMes * 50, background: C.navy }} />
          </div>
          <div style={{ fontSize: 9, color: C.mut, marginTop: 3 }}>{MES[i].slice(0, 3)}</div>
          <div style={{ fontSize: 9.5, marginTop: 2 }}><V a={x.a} b={x.b} /></div>
          {orgu && <div style={{ fontSize: 9.5, color: C.azul, fontWeight: 700 }}>{num(oSuma(f => f[0] === i + 1))}</div>}
        </div>)}
      </div>
      <div style={{ fontSize: 9, color: C.mut, marginTop: 4 }}><span style={{ color: C.navy }}>■</span> 2026 &nbsp; <span style={{ color: C.gris }}>■</span> 2025 &nbsp; · &nbsp; debajo de cada mes: diferencia contra el mismo mes de 2025{orgu ? <span style={{ color: C.azul }}> y, en azul, lo facturado por Orgu</span> : ''}</div>

      <Sec>Provincias donde está Orgu</Sec>
      <table>
        <thead><tr><th style={{ ...th, ...izq }} /><th style={th}>Mercado año</th><th style={th}>vs 2025</th><th style={th}>Ford año</th><th style={th}>vs 2025</th><th style={th}>Ford {mes.slice(0, 3)}</th><th style={th}>vs {ant.slice(0, 3)}</th>{orgu && <><th style={{ ...th, color: C.azul }}>Orgu {mes.slice(0, 3)}</th><th style={{ ...th, color: C.azul }}>vs {ant.slice(0, 3)}</th></>}</tr></thead>
        <tbody>
          {[...provs, { n: 'Total país', m: mercado, f: ford, k: null }].map(p => { const total = p.k === null
            const del = f => total || f[1] === p.k
            const c = { ...td, fontWeight: total ? 700 : 400 }, az = { ...td, color: C.azul, fontWeight: 700 }
            return <tr key={p.n}><td style={{ ...c, ...izq }}>{p.n}</td><td style={c}>{num(p.m.a)}</td><td style={c}><V a={p.m.a} b={p.m.b} /></td><td style={c}>{num(p.f.a)}</td><td style={c}><V a={p.f.a} b={p.f.b} /></td>
              <td style={c}>{num(p.f.n)}</td><td style={c}><V a={p.f.n} b={p.f.o} /></td>
              {orgu && (p.k === 'OTRAS' ? <><td style={az}>—</td><td style={c}>—</td></> : <><td style={az}>{num(oSuma(f => f[0] === M && del(f)))}</td><td style={c}><V a={oSuma(f => f[0] === M && del(f))} b={oSuma(f => f[0] === M - 1 && del(f))} /></td></>)}</tr> })}
        </tbody>
      </table>
      {orgu && <div style={{ fontSize: 10.5, color: C.sub, marginTop: 6 }}>Ford es toda la marca; Orgu, lo que facturaron nuestras sucursales. Orgu se cuenta por la sucursal y Ford por residencia del comprador, por eso en una provincia Orgu puede superar a Ford.</div>}
      <Pie />
    </div>

    <div className="hoja">
      <Cab p={2} />
      <div style={{ fontSize: 17, lineHeight: 1.45, margin: '18px 0 20px', color: C.night }}>¿Cada Ford crece más o menos que su segmento? <span style={{ color: C.mut, fontSize: 12 }}>Enero–{mes} 2026 vs 2025</span></div>
      <table>
        <thead><tr><th style={{ ...th, ...izq }} colSpan={2}>Modelo</th><th style={th}>Unidades</th><th style={th}>Ford</th><th style={th}>Segmento</th>{orgu && <th style={{ ...th, color: C.azul }}>De ellos Orgu</th>}</tr></thead>
        <tbody>{principales.map(x => {
          const [txt, color] = !x.f.b ? ['Nuevo este año', C.azul] : x.pf === null ? ['Pocas unidades', C.mut] : [x.estado[0].replace(/^[▲▼=★] /, ''), x.estado[1]]
          const c = { ...td, padding: '9px 0', fontSize: 14 }
          return <tr key={x.nombre}>
            <td style={{ ...c, ...izq, width: 112 }}><img src={`/images/${FOTO[x.nombre]}.png`} alt="" style={{ width: 96, height: 46, objectFit: 'contain', display: 'block' }} /></td>
            <td style={{ ...c, ...izq }}>
              <div style={{ fontWeight: 700, color: C.night }}>{x.nombre.replace(' (XLT, Lariat, Platinum)', '')}</div>
              <div style={{ fontSize: 10.5, color }}>● {txt}</div>
              <div style={{ fontSize: 9, color: C.mut }}>{x.seg}</div>
            </td>
            <td style={{ ...c, width: 92 }}>{num(x.f.a)}<div style={{ fontSize: 9, color: C.mut }}>2025: {num(x.f.b)}</div></td>
            <td style={{ ...c, width: 80 }}><V a={x.f.a} b={x.f.b} /></td>
            <td style={{ ...c, width: 80, color: C.sub }}>{variacion(x.s.a, x.s.b)}</td>
            {orgu && <td style={{ ...c, width: 60, color: C.azul }}>{num(x.o)}</td>}
          </tr>
        })}</tbody>
      </table>
      {otras.length > 0 && <div style={{ fontSize: 10.5, color: C.sub, marginTop: 14 }}>Otras versiones en el año: {otras.map(x => `${x.nombre} ${num(x.f.a)}${x.o !== null ? ` (Orgu ${num(x.o)})` : ''}`).join(' · ')}.</div>}
      <div style={{ fontSize: 10, color: C.mut, marginTop: 8 }}>Segmento = Ford más sus rivales. Ganamos o perdemos terreno cuando Ford se separa más de 5 puntos de su segmento.</div>
      <Pie />
    </div>
  </div>
}
