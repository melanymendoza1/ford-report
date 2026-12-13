// @ts-nocheck
'use client'
import { useState, useEffect, useMemo } from 'react'
import { ReportData } from './types'
import { N, getBrandColor, shortName } from './utils'
import PuSegmentosNuevo from './components/PuSegmentosNuevo'
import FordPortfolioNuevo from './components/FordPortfolioNuevo'
import ResumenEjecutivoNuevo from './components/ResumenEjecutivoNuevo'
import IndustriaNueva from './components/IndustriaNueva'
import CombustiblesNuevo from './components/CombustiblesNuevo'
import SuvSegmentosNuevo from './components/SuvSegmentosNuevo'
import Gas2540Nuevo from './components/Gas2540Nuevo'
import Hev2540Nuevo from './components/Hev2540Nuevo'
import TabModelosNuevo from './components/TabModelosNuevo'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'

/* ═══ TOKENS ═══ */
const BBC_STOP_K = new Set(['5P','4X2','4X4','CD','DIESEL','HYBRID','HIBRIDO','TA','TM','FWD','AWD','20','15','16','18','25','35','40','13','CVT','DSG','DCT','MT','NX4E','NX4','B01','DT','HEV','FHEV','MHEV','PHEV','SX2','SX','EV','ECOBOOST','ETORQUE','BIGHORN','TRAILBOSS','Z71','CREW','CAB','TOURING'])
const BBC_STOP_T = new Set(['5P','4X2','4X4','CD','DIESEL','HYBRID','HIBRIDO','TA','TM','FWD','AWD','20','15','16','18','25','35','40','13','CVT','DSG','DCT','MT'])
const BBC_GENERIC = new Set([...Array.from(BBC_STOP_K), 'AC'])
const bbcRmv = (s: string) => s.replace(/-/g,'').replace(/[.]/g,'').toUpperCase()
function bbcMatchTrim(mk: string, tk: string, others: string[]): boolean {
  const kW = new Set(bbcRmv(mk).split(' ').filter((w:string) => !BBC_STOP_K.has(w) && w.length >= 1))
  const tW = bbcRmv(tk).split(' ').filter((w:string) => !BBC_STOP_T.has(w) && w.length >= 1)
  if (!tW.length || !tW.every((w:string) => kW.has(w))) return false
  const sibs = others.flatMap((t:string) => bbcRmv(t).split(' ').filter((w:string) => !BBC_GENERIC.has(w) && w.length >= 1))
  return !sibs.some((s:string) => kW.has(s))
}
function bbcVol(row: Record<string,any>, brand: string, trimKey: string, others: string[]): number {
  let vol = 0
  Object.entries(row).forEach(([k,v]) => {
    if (!v || k === 'year' || k === brand) return
    let mk = k
    if (k.includes(' . ')) {
      if (!k.toUpperCase().startsWith(brand.toUpperCase() + ' . ')) return
      mk = k.split(' . ').pop()!
    }
    if (bbcMatchTrim(mk, trimKey, others)) vol += (v as number) || 0
  })
  return vol > 0 ? vol : (row[brand] as number) || 0
}
const C = { night: '#081534', navy: '#133A7C', steel: '#2A6BAC', sky: '#47A8E5', bg: '#F0F4F8', w: '#FFF', brd: '#E8ECF1', mut: '#8896AB', txt: '#1A2332', sub: '#5A6B80', up: '#0D9F6E', upB: '#ECFDF5', dn: '#DC2626', dnB: '#FEF2F2', ac: '#3B82F6', acB: '#EFF6FF', gld: '#F59E0B', glB: '#FFFBEB' }
// Global brand color map — one color per brand, consistent across all BBCs
const BRAND_COLORS: Record<string, string> = {
  'FORD': '#133A7C', 'TOYOTA': '#D4A017', 'MAZDA': '#E87722', 'KIA': '#BB162B',
  'NISSAN': '#2C4A8C', 'HYUNDAI': '#00287A', 'SUZUKI': '#005BAC', 'SUBARU': '#013B7C',
  'PEUGEOT': '#1E3A5F', 'JETOUR': '#2E8B57', 'MITSUBISHI': '#8B0000', 'HONDA': '#C8102E',
  'AUDI': '#666666', 'CHEVROLET': '#D4A500', 'JEEP': '#4A6741', 'RAM': '#3D3D3D',
  'GMC': '#1B4F8A', 'BMW': '#1C69D4', 'MERCEDES BENZ': '#1C1C1C', 'RENAULT': '#FFCC00',
  'CHERY': '#A0522D', 'GREAT WALL': '#5F4B3A', 'DFSK': '#7B68EE', 'CHANGAN': '#20B2AA',
  'BYD': '#1A6B3C', 'GEELY': '#4169E1', 'MG': '#8B1A1A', 'HAVAL': '#6B4423',
  'JAC': '#708090', 'BAIC': '#556B2F', 'DONGFENG': '#CD853F', 'MAXUS': '#4682B4',
  'CITROEN': '#CC2020', 'VOLKSWAGEN': '#1E3A8A', 'SKODA': '#4CAF50', 'OPEL': '#FFD700',
  'FIAT': '#B22222', 'PORSCHE': '#8B4513', 'LAND ROVER': '#2F4F4F', 'VOLVO': '#003087',
  'LEXUS': '#9B111E', 'ISUZU': '#FF6600', 'ZXAUTO': '#778899', 'MITSUBISHI FUSO': '#CC0000',
  'KIA TASMAN': '#BB162B', 'LYNK AND CO': '#1A1A2E', 'DS': '#8B0073',
}
const brandColor = (b: string) => BRAND_COLORS[b.toUpperCase()] || '#607D8B'
const SEG: Record<string, string> = { 'B SUV': 'BSUV', 'C SUV': 'Compact', 'D SUV': 'Midsize', 'E SUV': 'Full Size', 'PREMIUM SUV': 'Premium' }
const cn = (c: string) => ({ 'AUTOMOV. DE PASAJEROS': 'Automóviles', 'SUV': 'SUV', 'PICK UPS': 'Pick Ups', 'CAMION': 'Camiones', 'BUS': 'Buses', 'VAN': 'Vans' }[c] || c)
const sn = (s: string) => SEG[s] || s
const fc = (v: number, months = 5) => Math.round(v / months * 12)
const gr = (c: number, gap = 16) => ({ display: 'grid' as const, gridTemplateColumns: `repeat(${c},1fr)`, gap, marginBottom: 20 })
const PROVS = ['PICHINCHA', 'GUAYAS', 'MANABÍ', 'EL ORO']
const pn = (p: string) => ({ 'PICHINCHA': 'Pichincha', 'GUAYAS': 'Guayas', 'MANABÍ': 'Manabí', 'EL ORO': 'El Oro', 'ZONA ORGU': 'Zona Orgu', 'NACIONAL': 'Nacional', 'TODAS': 'Todas' }[p] || p)

// Pestañas armadas desde la lista de modelos del admin (id = clave en decisiones.json)
const NOTA_REF = 'Lo que marques como referencia en la lista de modelos sale en gris, al final del Ranking.'
const CFG_MODELOS: Record<string, any> = {
  h40: { id: 'h40', datos: '/datos_suv.json', nombre: 'HEV 40-50K', tag: 'SUV Híbrido 40-50K', titulo: 'Análisis de marcas · Rango $40K-$50K Híbrido', nota: NOTA_REF, ventana: 10000, v0: 20000, v1: 100000 },
  s55: { id: 's5070', datos: '/datos_suv.json', nombre: 'SUV 50-70K · Everest', tag: 'SUV 50-70K · Everest', titulo: 'Análisis de marcas · SUV $50K-$70K', nota: NOTA_REF, ventana: 10000, v0: 30000, v1: 120000 },
  s100b: { id: 's100br', datos: '/datos_suv.json', nombre: 'SUV 100-140K · Bronco', tag: 'SUV 100-140K · Bronco', titulo: 'Análisis de marcas · Bronco · SUV $100K-$140K', nota: NOTA_REF, ventana: 20000, v0: 60000, v1: 260000 },
  s100e: { id: 's100ex', datos: '/datos_suv.json', nombre: 'SUV 100-140K · Expedition', tag: 'SUV 100-140K · Expedition', titulo: 'Análisis de marcas · Expedition · SUV $100K-$140K', nota: NOTA_REF, ventana: 20000, v0: 60000, v1: 260000 },
  s80: { id: 's70100', datos: '/datos_suv.json', nombre: 'SUV 70-100K · Explorer', tag: 'SUV 70-100K · Explorer', titulo: 'Análisis de marcas · SUV $70K-$100K', nota: NOTA_REF, ventana: 10000, v0: 40000, v1: 200000 },
  pcat: { general: true, id: 'pseg', datos: '/datos_pickups.json', nombre: 'Pick Ups por segmento', tag: 'Pick Ups · Segmentos', titulo: 'Análisis de marcas · Pick Ups por segmento', nota: NOTA_REF, ventana: 10000, v0: 15000, v1: 100000 },
  pdtm: { id: 'pdtm', datos: '/datos_pickups.json', nombre: 'Pick Ups Diesel TM', tag: 'Pick Ups Diesel · Manual', titulo: 'Análisis de marcas · Pick Ups Diesel TM', nota: NOTA_REF, ventana: 10000, v0: 15000, v1: 100000 },
  pd: { id: 'pdta', datos: '/datos_pickups.json', nombre: 'Pick Ups Diesel TA', tag: 'Pick Ups Diesel · Automático', titulo: 'Análisis de marcas · Pick Ups Diesel TA', nota: NOTA_REF, ventana: 10000, v0: 15000, v1: 100000 },
  pf: { id: 'pfull', datos: '/datos_pickups.json', nombre: 'Pick Ups Full Size', tag: 'Pick Ups Full Size', titulo: 'Análisis de marcas · Pick Ups Full Size', nota: NOTA_REF, ventana: 10000, v0: 20000, v1: 150000 },
}
const TABS = [
  { id: 'res', l: 'Resumen Ejecutivo' },
  { id: 'ind', l: 'Industria' },
  { id: 'comb', l: 'Combustibles' }, { id: 'seg', l: 'SUV Segmentos' },
  { id: 'g25', l: 'Gas 25-40K' }, { id: 'h25', l: 'HEV 30-40K' }, { id: 'h40', l: 'HEV 40-50K' },
  { id: 's55', l: 'SUV 50-70K' }, { id: 's80', l: 'SUV 70-100K' }, { id: 's100', l: 'SUV 100-140K' },
  { id: 'pcat', l: 'PU Segmentos' }, { id: 'pdtm', l: 'PU Diesel TM' }, { id: 'pd', l: 'PU Diesel TA' }, { id: 'pf', l: 'PU Full Size' },
  { id: 'ford', l: 'Ford Portfolio' }, 
]

/* ═══ UI PRIMITIVES ═══ */
const Card = ({ children, s }: { children: React.ReactNode, s?: React.CSSProperties }) =>
  <div style={{ background: C.w, border: `1px solid ${C.brd}`, borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,.04)', ...s }}>{children}</div>
const Lbl = ({ children }: { children: React.ReactNode }) =>
  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.5px', textTransform: 'uppercase', color: C.mut, marginBottom: 14 }}>{children}</div>
const Hd = ({ tag, title }: { tag: string, title: string }) =>
  <div style={{ marginBottom: 20 }}><div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', color: C.ac, marginBottom: 4 }}>{tag}</div><h2 style={{ fontSize: 22, fontWeight: 700, color: C.txt, margin: 0 }}>{title}</h2></div>

function Ins({ items }: { items: string[] }) {
  return <div style={{ padding: '14px 20px', background: C.acB, borderLeft: `3px solid ${C.ac}`, borderRadius: '0 12px 12px 0', marginBottom: 20 }}>
    {items.map((t, i) => <div key={i} style={{ fontSize: 13, lineHeight: 1.7, color: C.navy }}>• {t}</div>)}
  </div>
}

/* Delta with context: ↑ +73.2% vs 306 un. */
function Dl({ a, b, suffix }: { a?: number | null, b?: number | null, suffix?: string }) {
  if (a == null || !b) return <span style={{ color: C.mut, fontSize: 11 }}>—</span>
  if (b === 0) return <span style={{ color: C.up, fontSize: 11, fontWeight: 600 }}>NEW</span>
  const v = ((a - b) / b * 100); const u = v >= 0
  return <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20, background: u ? C.upB : C.dnB, color: u ? C.up : C.dn }}>
    {u ? '↑' : '↓'} {Math.abs(v).toFixed(1)}% vs {N(b)} un.{suffix ? ` ${suffix}` : ''}
  </span>
}

function KPI({ label, value, sub, icon, accent = 'blue' }: { label: string, value: string, sub?: string, icon?: string, accent?: string }) {
  const a = { blue: C.ac, green: C.up, gold: C.gld, navy: C.navy }[accent] || C.ac
  return <Card s={{ borderLeft: `4px solid ${a}`, position: 'relative', overflow: 'hidden' }}>
    {icon && <div style={{ position: 'absolute', top: 16, right: 16, width: 40, height: 40, borderRadius: 12, background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{icon}</div>}
    <div style={{ fontSize: 11, fontWeight: 600, color: C.mut, marginBottom: 8 }}>{label}</div>
    <div style={{ fontSize: 28, fontWeight: 700, color: C.txt, lineHeight: 1 }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: C.sub, marginTop: 6 }}>{sub}</div>}
  </Card>
}


function RankBar({ rank, name, val, max, ford, v25, models }: { rank: number, name: string, val: number, max: number, ford?: boolean, v25?: number, models?: { n: string, v: number }[] }) {
  const w = max > 0 ? (val / max) * 100 : 0
  // Clean model name — remove brand prefix and trim specs
  const cleanModel = (n: string) => {
    let m = n.includes(' · ') ? n.split(' · ')[1] : n.includes(' . ') ? n.split(' . ')[1] : n
    return m || n
  }
  return <div style={{ padding: '10px 0', borderBottom: `1px solid ${C.bg}` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ width: 28, fontSize: 12, fontWeight: 700, color: ford ? C.ac : C.mut, textAlign: 'center' }}>#{rank}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
          <div>
            <span style={{ fontSize: 14, fontWeight: ford ? 700 : 600, color: ford ? C.navy : C.txt }}>{shortName(name)}</span>
            {models && models.length > 0 && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
              {models.map(m => <span key={m.n} style={{ fontSize: 10, color: C.mut }}>{cleanModel(m.n)}</span>)}
            </div>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: ford ? C.navy : C.txt }}>{N(val)}</span>
            {v25 != null && <Dl a={val} b={v25} />}
          </div>
        </div>
        <div style={{ height: 5, background: C.bg, borderRadius: 99, overflow: 'hidden' }}>
          <div style={{ width: `${w}%`, height: '100%', borderRadius: 99, background: ford ? `linear-gradient(90deg,${C.navy},${C.ac})` : `linear-gradient(90deg,${C.brd},#D1D5DB)` }} />
        </div>
      </div>
    </div>
  </div>
}

// SUV 100-140K: un filtro por modelo arriba (Bronco / Expedition) y todo lo de abajo cambia con él
function Sub100({ data }: { data: any }) {
  const Tab: any = TabModelosNuevo
  const [sub, setSub] = useState('b')
  return <>
    <SubTab tabs={[{ id: 'b', label: 'Bronco' }, { id: 'e', label: 'Expedition' }]} active={sub} onChange={setSub} />
    <Tab key={sub} cfg={sub === 'b' ? CFG_MODELOS.s100b : CFG_MODELOS.s100e} d={data} respaldo={<T8 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />
  </>
}

function SubTab({ tabs, active, onChange }: { tabs: { id: string, label: string }[], active: string, onChange: (id: string) => void }) {
  return <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
    {tabs.map(t => <button key={t.id} onClick={() => onChange(t.id)} style={{ fontSize: 12, fontWeight: 600, padding: '10px 20px', borderRadius: 99, border: 'none', cursor: 'pointer', background: active === t.id ? C.navy : C.bg, color: active === t.id ? '#fff' : C.sub }}>{t.label}</button>)}
  </div>
}

/* BBC — Bubble Brand Chart */
function BBC({ brands, scopeLabel, hotMin, hotSpan = 5000 }: { brands: { brand: string, models: { name: string, price: number, vol: number, noPrice?: boolean }[], totalVol: number, ms: number, color: string }[], scopeLabel: string, hotMin?: number, hotSpan?: number }) {
  if (!brands.length) return null

  // Deduplicate colors within this BBC — assign fallback palette to collisions
  const FALLBACK_PALETTE = ['#607D8B','#795548','#009688','#FF5722','#9C27B0','#FF9800','#3F51B5','#00BCD4','#8BC34A','#E91E63']
  const usedColors = new Set<string>()
  const deduped = brands.map((b: any) => {
    if (b.soloRef) return b
    const c = b.color.toLowerCase()
    if (!usedColors.has(c)) { usedColors.add(c); return b }
    // Find unused fallback
    const fb = FALLBACK_PALETTE.find(p => !usedColors.has(p.toLowerCase())) || '#555'
    usedColors.add(fb.toLowerCase())
    return { ...b, color: fb }
  })
  const allModels = deduped.flatMap(b => b.models.map(m => ({ ...m, brand: b.brand, color: b.color })))
  const maxVol = Math.max(...allModels.map(m => m.vol), 1)
  const validPrices = allModels.filter(m => m.price > 0 && !m.noPrice).map(m => m.price)
  if (!validPrices.length) return null
  const minP = Math.floor((Math.min(...validPrices) - 2000) / 5000) * 5000
  const maxP = Math.ceil((Math.max(...validPrices) + 2000) / 5000) * 5000
  const rangeP = maxP - minP || 10000

  const W = 1200, H = 540, PAD = { t: 30, b: 85, l: 80, r: 20 }
  const plotW = W - PAD.l - PAD.r
  const plotH = H - PAD.t - PAD.b
  const colW = plotW / deduped.length

  const yScale = (p: number) => PAD.t + plotH - ((p - minP) / rangeP * plotH)
  const rScale = (v: number) => Math.max(9, Math.min(42, Math.sqrt(v / maxVol) * 42))

  const yTicks: number[] = []
  for (let p = minP; p <= maxP; p += 5000) yTicks.push(p)

  // Find THE one $5K range with most bubbles
  const priceBuckets: Record<number, number> = {}
  allModels.filter(m => m.price > 0).forEach(m => {
    const bucket = Math.floor(m.price / 5000) * 5000
    priceBuckets[bucket] = (priceBuckets[bucket] || 0) + 1
  })
  const hotBucket = Object.entries(priceBuckets).sort((a, b) => b[1] - a[1])[0]
  const hotRange = hotMin != null ? hotMin : (hotBucket ? Number(hotBucket[0]) : -1)

  const fmtPrice = (p: number) => `$${p.toLocaleString('es-EC')}`

  // Posiciones: las burbujas grandes se colocan primero y las demás se corren de lado (o la etiqueta pasa debajo) para que nada se monte
  const wrapName = (n: string) => {
    if (n.length <= 17) return [n]
    let best = -1
    for (let i = 0; i < n.length; i++) if (n[i] === ' ' && (best < 0 || Math.abs(i - n.length / 2) < Math.abs(best - n.length / 2))) best = i
    return best < 0 ? [n] : [n.slice(0, best), n.slice(best + 1)]
  }
  const lay = new Map<string, any>()
  const familia = (n: string) => n.split(' ')[0]
  const mezclar = (hex: string, con: number, t: number) => {
    const h = hex.replace('#', '')
    const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
    return '#' + v.map(x => Math.round(x + (con - x) * t).toString(16).padStart(2, '0')).join('')
  }
  const tonoDe = (color: string, i: number) => [color, mezclar(color, 255, 0.4), mezclar(color, 0, 0.3), mezclar(color, 255, 0.65), mezclar(color, 0, 0.5)][i % 5]
  {
    const placed: any[] = []
    const items: any[] = []
    deduped.forEach((b, bi) => b.models.filter(m => m.price > 0 && m.vol > 0).forEach((m, mi) => items.push({ bi, m, mi })))
    items.sort((x, y) => y.m.vol - x.m.vol)
    const rectsHit = (a: any, b: any) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
    const circHit = (c: any, r: any) => { const nx = Math.max(r.x, Math.min(c.x, r.x + r.w)), ny = Math.max(r.y, Math.min(c.y, r.y + r.h)); return (c.x - nx) ** 2 + (c.y - ny) ** 2 < c.r ** 2 }
    items.forEach(({ bi, m, mi }) => {
      const r = rScale(m.vol), y = yScale(m.price), cx = PAD.l + bi * colW + colW / 2
      const lines = wrapName(m.name)
      const lw = Math.max(...lines.map(l => l.length)) * 6.2 + 4
      const lh = lines.length * 11 + (m.noPrice ? 0 : 11)
      const maxK = Math.max(0, Math.floor((colW * 0.95 - r) / 12))
      const ks = [0]; for (let k = 1; k <= maxK; k++) ks.push(-k, k)
      let mejor: any = null
      for (const k of ks) for (const lado of ['up', 'down', 'right', 'left']) {
        const x = cx + k * 12
        const c = { x, y, r }
        const rect = lado === 'right' ? { x: x + r + 3, y: y - lh / 2, w: lw, h: lh } : lado === 'left' ? { x: x - r - 3 - lw, y: y - lh / 2, w: lw, h: lh } : { x: x - lw / 2, y: lado === 'up' ? y - r - lh - 3 : y + r + 3, w: lw, h: lh }
        let n = 0
        placed.forEach(p => {
          if ((c.x - p.c.x) ** 2 + (c.y - p.c.y) ** 2 < (c.r + p.c.r + 1) ** 2) n += 3
          if (rectsHit(rect, p.rect)) n += 2
          if (circHit(c, p.rect)) n += 1
          if (circHit(p.c, rect)) n += 1
        })
        if (!mejor || n < mejor.n) mejor = { n, c, rect, lado, lines, anchor: lado === 'right' ? 'start' : lado === 'left' ? 'end' : 'middle', tx: lado === 'right' ? rect.x : lado === 'left' ? rect.x + rect.w : x }
        if (n === 0) break
      }
      placed.push(mejor)
      lay.set(`${bi}|${m.name}|${mi}`, mejor)
    })
  }

  return <Card s={{ marginBottom: 20, overflow: 'hidden' }}>
    <Lbl>Competencia por precio y volumen · {scopeLabel}</Lbl>
    <div style={{ fontSize: 10, color: C.mut, marginBottom: 8 }}>Tamaño = volumen YTD · Posición vertical = precio</div>
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 0, height: 'auto' }}>
        {/* Grid lines — ONE strong range */}
        {yTicks.map(p => {
          const isHot = p === hotRange || p === hotRange + hotSpan
          return <g key={p}>
            <line x1={PAD.l} x2={W - PAD.r} y1={yScale(p)} y2={yScale(p)} stroke={isHot ? '#64748B' : '#E2E8F0'} strokeDasharray={isHot ? '8,4' : '4,4'} strokeWidth={isHot ? 2 : 0.8} />
            <text x={PAD.l - 8} y={yScale(p) + 4} textAnchor="end" fontSize={9} fill={isHot ? C.txt : C.mut} fontWeight={isHot ? 700 : 400}>{fmtPrice(p)}</text>
          </g>
        })}
        {/* Hot range shading */}
        {hotRange >= 0 && <rect x={PAD.l} y={yScale(hotRange + hotSpan)} width={W - PAD.l - PAD.r} height={yScale(hotRange) - yScale(hotRange + hotSpan)} fill="#F1F5F9" opacity={0.5} />}
        {/* Column separators */}
        {deduped.map((_, bi) => bi > 0 && <line key={bi} x1={PAD.l + bi * colW} x2={PAD.l + bi * colW} y1={PAD.t} y2={H - PAD.b + 5} stroke="#F1F5F9" strokeWidth={1} />)}
        {/* Brand columns */}
        {deduped.map((b, bi) => {
          const cx = PAD.l + bi * colW + colW / 2
          const visibleModels = b.models.filter(m => m.price > 0 && m.vol > 0)
          return <g key={b.brand}>
            <rect x={PAD.l + bi * colW + 2} y={H - PAD.b + 10} width={colW - 4} height={65} rx={6} fill={b.color} />
            <text x={cx} y={H - PAD.b + 28} textAnchor="middle" fontSize={13} fontWeight={700} fill="#fff">{b.brand}</text>
            <text x={cx} y={H - PAD.b + 44} textAnchor="middle" fontSize={10.5} fill="rgba(255,255,255,0.85)">VOL: {N(b.totalVol)}</text>
            <text x={cx} y={H - PAD.b + 58} textAnchor="middle" fontSize={10.5} fill="rgba(255,255,255,0.85)">{(b as any).soloRef ? 'Referencia' : `MS: ${b.ms.toFixed(0)}%`}</text>
            {visibleModels.map((m, mi) => {
              const L = lay.get(`${deduped.indexOf(b)}|${m.name}|${mi}`)
              if (!L) return null
              const { c, rect, lines, anchor, tx } = L
              const fams = [...new Set(b.models.filter(q => q.price > 0 && q.vol > 0).map(q => familia(q.name)))]
              const tono = (m as any).gris ? '#B6C0CE' : fams.length > 1 ? tonoDe(b.color, fams.indexOf(familia(m.name))) : b.color
              return <g key={m.name + mi}>
                <circle cx={c.x} cy={c.y} r={c.r} fill={tono} opacity={m.noPrice ? 0.4 : 0.9} stroke="#fff" strokeWidth={2} strokeDasharray={m.noPrice ? '4,3' : ''} />
                {lines.map((t: string, li: number) => <text key={li} x={tx} y={rect.y + 8 + li * 11} textAnchor={anchor} fontSize={10.5} fontWeight={600} fill={C.txt}>{t}</text>)}
                {!m.noPrice && <text x={tx} y={rect.y + 8 + lines.length * 11} textAnchor={anchor} fontSize={9.5} fontWeight={600} fill="#6B7280">{fmtPrice(m.price)}</text>}
                <text x={c.x} y={c.y + 4} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#fff">{m.vol}</text>
              </g>
            })}
          </g>
        })}
      </svg>
    </div>
  </Card>
}

/* Province selector + chart */

/* ═══ BRAND RANKING (integrated — no separate W&L) ═══ */

/* ═══ MAIN ═══ */
export default function Page() {
  const [data, setData] = useState<ReportData | null>(null)
  const [tab, setTab] = useState('ind')
  // Datos mes a mes de Industria; si el archivo no está, se muestra la hoja anterior
  const [mensual, setMensual] = useState<any>(null)
  useEffect(() => { fetch(`/industria_mensual.json?v=${Date.now()}`).then(r => r.ok ? r.json() : null).then(setMensual).catch(() => {}) }, [])
  useEffect(() => { fetch(`/report_data.json?v=${Date.now()}`).then(r => r.json()).then(setData) }, [])
  if (!data) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: C.bg }}><div style={{ fontSize: 16, color: C.navy, fontWeight: 600 }}>Cargando reporte…</div></div>

  const ytdM = ((data as any).mercado_ytd_nacional || []) as any[]
  const ytdF = ((data as any).ford_ytd_nacional || []) as any[]
  const mT = ytdM.find((r: any) => r.cat === 'Total general') || {} as any
  const fT = ytdF.find((r: any) => r.cat === 'Total general') || {} as any
  const dInd = mT.ytd2025 ? ((mT.ytd2026 - mT.ytd2025) / mT.ytd2025 * 100).toFixed(1) : '0'
  const dFord = fT.ytd2025 ? ((fT.ytd2026 - fT.ytd2025) / fT.ytd2025 * 100).toFixed(1) : '0'
  const msF = mT.ytd2026 ? ((fT.ytd2026 || 0) / mT.ytd2026 * 100).toFixed(2) : '0'
  const ms25 = mT.ytd2025 ? ((fT.ytd2025 || 0) / mT.ytd2025 * 100).toFixed(2) : '0'

  return <div style={{ minHeight: '100vh', background: C.bg }}>
    {/* HEADER */}
    <header style={{ background: C.night, position: 'sticky', top: 0, zIndex: 50, padding: '0 32px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <img src="/images/logo_orgu_ford.png" alt="Orgu Ford" style={{ height: 28 }} />
      <div style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>Análisis de Mercado Automotriz</div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <span style={{ background: C.sky, color: C.night, fontSize: 11, fontWeight: 600, padding: '5px 14px', borderRadius: 99 }}>{data.report_month}</span>
        <button onClick={() => { window.location.href = '/boletin?imprimir=1' }} style={{ background: 'rgba(255,255,255,.1)', border: 'none', color: '#94BFDC', fontSize: 11, padding: '5px 14px', borderRadius: 99, cursor: 'pointer' }}>⎙ Imprimir</button>
      </div>
    </header>

    {/* NAV */}
    <nav style={{ background: C.w, borderBottom: `1px solid ${C.brd}`, position: 'sticky', top: 56, zIndex: 40 }}>
      <div style={{ maxWidth: 1360, margin: '0 auto', padding: '0 24px', display: 'flex', gap: 2, overflowX: 'auto' }}>
        {TABS.map(t => <button key={t.id} onClick={() => setTab(t.id)} style={{ fontSize: 11, fontWeight: 600, padding: '14px 14px', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: tab === t.id ? `3px solid ${C.ac}` : '3px solid transparent', color: tab === t.id ? C.navy : C.mut, whiteSpace: 'nowrap' }}>{t.l}</button>)}
      </div>
    </nav>

    {/* CONTENT */}
    <main style={{ maxWidth: 1360, margin: '0 auto', padding: '28px 32px 80px' }}>
      {tab === 'ind' && <IndustriaNueva />}
      {tab === 'comb' && <CombustiblesNuevo />}
      {tab === 'seg' && <SuvSegmentosNuevo />}
      {tab === 'g25' && <Gas2540Nuevo d={data} respaldo={<T4 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 'h25' && <Hev2540Nuevo d={data} respaldo={<T5 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 'h40' && <TabModelosNuevo cfg={CFG_MODELOS.h40} d={data} respaldo={<T6 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 's55' && <TabModelosNuevo cfg={CFG_MODELOS.s55} d={data} respaldo={<T7 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 's100' && <Sub100 data={data} />}
      {tab === 's80' && <TabModelosNuevo cfg={CFG_MODELOS.s80} d={data} respaldo={<T8 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 'pcat' && <PuSegmentosNuevo />}
      {tab === 'pdtm' && <TabModelosNuevo cfg={CFG_MODELOS.pdtm} d={data} respaldo={<T10 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 'pd' && <TabModelosNuevo cfg={CFG_MODELOS.pd} d={data} respaldo={<T10 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 'pf' && <TabModelosNuevo cfg={CFG_MODELOS.pf} d={data} respaldo={<T11 d={data} />} BBC={BBC} brandColor={brandColor} shortName={shortName} Hd={Hd} Card={Card} Dl={Dl} />}
      {tab === 'res' && <ResumenEjecutivoNuevo />}
      {tab === 'ford' && <FordPortfolioNuevo respaldo={<T12 d={data} />} />}
    </main>

    <footer style={{ borderTop: `1px solid ${C.brd}`, padding: '20px 32px', textAlign: 'center', background: C.w }}>
      <p style={{ fontSize: 11, color: C.mut, margin: 0 }}>Datos a {data.report_month} · Fuente: AEADE Matriculación · YTD 2026 vs 2025 · Orgu Ford Ecuador</p>
    </footer>
  </div>
}




function T4({ d }: { d: any }) {
  const [scope, setScope] = useState('NACIONAL')
  const provMarcas = d.suv_25_40_gas?.prov_marcas || {}
  const nacRows = d.suv_25_40_gas?.NACIONAL || []
  const provTotals = d.suv_25_40_gas?.por_provincia || []
  const precio = (d.precios_ford || []).find((p: any) => p.modelo === 'Escape')
  const filters = d.model_filters?.suv_gas_25_40 || {}
  const bCol = (b: string) => brandColor(b)

  const getRawRows = () => {
    if (scope === 'NACIONAL') return nacRows
    if (scope === 'ZONA ORGU') {
      const allPD = PROVS.map(p => provMarcas[p] || [])
      if (!allPD.length || !allPD[0].length) return nacRows
      return ['2024', '2025', '2026'].map(yr => {
        const m: any = { year: yr }
        allPD.forEach(pd => { const row = pd.find((r: any) => r.year === yr) || {}; Object.entries(row).forEach(([k, v]) => { if (k !== 'year') m[k] = (m[k] || 0) + ((v as number) || 0) }) })
        Object.keys(m).forEach(k => { if (k !== 'year' && m[k] === 0) m[k] = null })
        return m
      })
    }
    return provMarcas[scope] || []
  }

  const rows = getRawRows()

  // Sum only filtered models per brand per year — recalculate brand totals
  const getFilteredBrandTotal = (brand: string, yr: string) => {
    const terms = filters[brand] || []
    if (!terms.length) return 0
    const row = rows.find((r: any) => r.year === yr) || {} as any
    let total = 0
    const coveredByDot = new Set<string>()
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === brand) return
      if (k.includes(' . ') && k.toUpperCase().startsWith(brand.toUpperCase() + ' . ')) {
        const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()))
        if (mt.length) { total += ((v as number) || 0); mt.forEach(t => coveredByDot.add(t.toUpperCase())) }
      }
    })
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === brand || k.includes(' . ') || !v) return
      const isBrandKey = k === k.toUpperCase() && k.length < 15 && !k.includes(' AC ') && !k.includes(' 5P')
      if (!isBrandKey) {
        const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()) && !coveredByDot.has(t.toUpperCase()))
        if (mt.length) total += ((v as number) || 0)
      }
    })
    if (total === 0 && terms.length > 0 && (row[brand] as number) > 0) total = (row[brand] as number) || 0
    return total
  }

  // Build filtered brand data for ranking
  const filteredBrands = useMemo(() => {
    const brandList = Object.keys(filters).filter(b => filters[b]?.length > 0)
    return brandList.map(b => ({
      brand: b,
      v26: getFilteredBrandTotal(b, '2026'),
      v25: getFilteredBrandTotal(b, '2025'),
      v24: getFilteredBrandTotal(b, '2024'),
    })).filter(x => x.v26 > 0).sort((a, b) => b.v26 - a.v26)
  }, [scope, rows])

  const top10 = filteredBrands.slice(0, 10)
  const maxV = Math.max(...top10.map(b => b.v26), 1)
  const fordEntry = filteredBrands.find(b => b.brand === 'FORD')
  const fordIn = top10.some(b => b.brand === 'FORD')
  const fordPos = filteredBrands.findIndex(b => b.brand === 'FORD') + 1

  // Get model names for display
  const getModelNames = (brand: string) => {
    const terms = filters[brand] || []
    return terms.filter(t => t.length > 0).map(t => t.replace(/-/g, ' ').toUpperCase())
  }

  // Province chart — always Zona Orgu
  const fordProvData = PROVS.map(p => {
    const fp = provMarcas[p] || []
    const fr26 = fp.find((x: any) => x.year === '2026') || {} as any
    const fr25 = fp.find((x: any) => x.year === '2025') || {} as any
    return { prov: p, f26: fr26['FORD'] || 0, f25: fr25['FORD'] || 0 }
  })
  const provChartData = PROVS.map(p => {
    const r = (provTotals || []).find((x: any) => (x.label || x.prov) === p)
    const v26 = r?.ytd2026 || 0, v25 = r?.ytd2025 || 0
    const pct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : '0'
    const fd = fordProvData.find(f => f.prov === p)
    const ms = v26 && fd ? (fd.f26 / v26 * 100).toFixed(1) : '0'
    return { prov: pn(p), '2025 YTD': v25, '2026 YTD': v26, 'Ford 2026': fd?.f26 || 0, delta: `${parseFloat(pct) >= 0 ? '+' : ''}${pct}%`, ms }
  })
  const PDL = (props: any) => { const { x, y, width, index } = props; if (!provChartData[index]) return null; const dd = provChartData[index].delta; return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight={600} fill={dd.startsWith('-') ? C.dn : C.up}>{dd}</text> }

  // Line + bubble chart data
  const top5 = filteredBrands.slice(0, 5)
  const lineData = ['2024', '2025', '2026'].map(yr => {
    const obj: any = { year: yr + ' YTD' }
    top5.forEach(b => { obj[shortName(b.brand)] = getFilteredBrandTotal(b.brand, yr) })
    if (!top5.some(b => b.brand === 'FORD') && fordEntry) obj['FORD'] = getFilteredBrandTotal('FORD', yr)
    return obj
  })
  const lineKeys = [...top5.map(b => shortName(b.brand)), ...(!top5.some(b => b.brand === 'FORD') && fordEntry ? ['FORD'] : [])]

  // Bubble chart data: x=2025, y=2026, size=growth
  const bubbleData = filteredBrands.slice(0, 8).map(b => ({
    name: shortName(b.brand),
    x: b.v25 || 0,
    y: b.v26,
    z: Math.max(b.v26 - (b.v25 || 0), 5),
    ford: b.brand === 'FORD',
    delta: b.v25 ? ((b.v26 - b.v25) / b.v25 * 100).toFixed(0) : 'NEW'
  }))

  const scopeLabel = scope === 'NACIONAL' ? 'Nacional' : scope === 'ZONA ORGU' ? 'Zona Orgu' : pn(scope)

  return <>
    <Hd tag="SUV Gasolina 25-40K" title="Análisis de marcas · Rango $25K-$40K Gasolina" />

    {(() => {
      const fc4 = d.ford_cards?.['T4_gas_25_40'] || {}
      const fv26 = fc4.v26 != null ? fc4.v26 : (fordEntry?.v26 || 0)
      const fv25 = fc4.v25 != null ? fc4.v25 : (fordEntry?.v25 || 0)
      const fmodel = fc4.model || 'Escape 1.5'
      const fprice = fc4.price || precio?.precio || 35990
      const ffuel = fc4.fuel || 'Gasolina'
      return <Card s={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 28px', marginBottom: 24 }}>
        <img src="/images/escape15.png" alt={fmodel} style={{ height: 90, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: C.txt }}>{fmodel}</div>
          <div style={{ fontSize: 13, color: C.ac, fontWeight: 600 }}>${N(fprice)} · {ffuel}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 36, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N(fv26)}</div>
            <div style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>un. YTD</div>
          </div>
          <Dl a={fv26} b={fv25} />
        </div>
      </Card>
    })()}

    {/* Province chart — always Zona Orgu with Ford + MS */}
    <Card s={{ marginBottom: 20 }}>
      <Lbl>SUV Gas 25-40K · Zona Orgu . YTD 2026 vs 2025</Lbl>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={provChartData} barSize={18} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
          <XAxis dataKey="prov" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: C.mut }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: any) => N(v)} contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="2025 YTD" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="2026 YTD" fill={C.ac} radius={[6, 6, 0, 0]} label={<PDL />} />
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div style={gr(4)}>
        {provChartData.map((r: any) => <div key={r.prov} style={{ textAlign: 'center', padding: '6px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>{r.prov}</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>MS Ford: {r.ms}%</div>
        </div>)}
      </div>
    </Card>

    {/* Selector for rankings + BBC */}
    <SubTab tabs={[{ id: 'NACIONAL', label: pn('NACIONAL') }, { id: 'ZONA ORGU', label: pn('ZONA ORGU') }, ...PROVS.map(p => ({ id: p, label: pn(p) }))]} active={scope} onChange={setScope} />

    {/* BBC — Bubble Brand Chart */}
    {(() => {
      const priceKey = 'SUV GAS 25 - 40'
      const prices = (d.precios_competidores?.[priceKey] || []) as any[]
      // Ford first — Escape Titanium 1.5 only (not ST-Line)
      const fc4bbc = d.ford_cards?.['T4_gas_25_40'] || {}
      const fordModels = [{ name: fc4bbc.model || 'Escape 1.5', price: fc4bbc.price || 35990, vol: fc4bbc.v26 != null ? fc4bbc.v26 : (fordEntry?.v26 || 0) }]
      const _pcB2=[...new Set(prices.filter((p:any)=>p.precio!=null).map((p:any)=>(p.marca||'').toUpperCase()).filter(Boolean))];const _src2=['FORD',..._pcB2.filter(b=>b!=='FORD')].map(brand=>{const fb=filteredBrands.find((x:any)=>x.brand===brand);if(fb)return fb;const _r=(rows.find((r:any)=>r.year==='2026')||{}) as any;return{brand,v26:(_r[brand] as number)||0,v25:0,v24:0}}).filter((b:any)=>b.v26>0||b.brand==='FORD')
      const bbcBrands = _src2.map(b => {
        // Ford uses general precios path
        const bPrices = prices.filter((p: any) => p.marca?.toUpperCase() === b.brand)
        const models = bPrices.filter((p: any) => p.precio).map((p: any) => {
          const trimKey = `${p.modelo} ${p.trim || ''}`.trim()
          const price = typeof p.precio === 'number' ? p.precio : parseFloat(String(p.precio).replace(/[^0-9.]/g, '')) || 0
          const row = rows.find((r: any) => r.year === '2026') || {} as any
          const others = bPrices.filter((x:any) => x.modelo === p.modelo && x.trim !== p.trim).map((x:any) => x.trim || '')
          const computedVol = bbcVol(row, b.brand, trimKey, others)
          return { name: trimKey, price, vol: (p.vol_override?.[scope] != null ? p.vol_override[scope] : computedVol) }
        })
        const modVol = models.reduce((s: number, m: any) => s + (m.vol || 0), 0); return { brand: shortName(b.brand), models, totalVol: modVol > 0 ? modVol : (b.v26 || 0), ms: 0, color: brandColor(b.brand) }
      }).filter(b => b.models.some(m => m.price > 0 && m.vol > 0) || (b.brand === 'FORD' && b.totalVol > 0))
      // Recalculate MS
      // Add fallback bubble for brands with volume but no matching price trims
      bbcBrands.forEach(b => {
        const matchedVol = b.models.reduce((s, m) => s + m.vol, 0)
        if (matchedVol === 0 && b.models.some(m => m.price > 0) && b.totalVol > 0) {
          // Has price entry but no vol matched — use totalVol on first model
          b.models[0].vol = b.models[0].vol || b.totalVol
        }
      })
      const totalSeg = bbcBrands.reduce((s, x) => s + x.totalVol, 0)
      bbcBrands.forEach(b => { b.ms = totalSeg ? (b.totalVol / totalSeg * 100) : 0 })
      // Ford first
      bbcBrands.sort((a, b) => a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol)
      return <BBC brands={bbcBrands} hotMin={(scope === 'MANABÍ' || scope === 'EL ORO') ? 35000 : undefined} scopeLabel={scopeLabel} />
    })()}

    {/* Insight */}
    <Ins items={[...(d.insights?.['T4_gas_25_40'] || [])]} />

    {/* Ranking — filtered brand totals */}
    <Card s={{ marginBottom: 16 }}>
      <Lbl>Top marcas · {scopeLabel} · YTD 2026 vs YTD 2025</Lbl>
      {top10.map((b, i) => <RankBar key={b.brand + scope} rank={i + 1} name={b.brand} val={b.v26} max={maxV} ford={b.brand === 'FORD'} v25={b.v25} models={getModelNames(b.brand).map(m => ({ n: b.brand + ' · ' + m, v: b.v26 }))} />)}
      {!fordIn && fordEntry && fordEntry.v26 > 0 && <>
        <div style={{ borderTop: `2px dashed ${C.brd}`, margin: '14px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', top: -10, left: 16, background: C.w, padding: '0 8px', fontSize: 10, fontWeight: 700, color: C.ac }}>FORD · #{fordPos}</span>
        </div>
        <RankBar rank={fordPos} name="FORD" val={fordEntry.v26} max={maxV} ford v25={fordEntry.v25} models={getModelNames('FORD').map(m => ({ n: 'FORD · ' + m, v: fordEntry.v26 }))} />
      </>}
    </Card>
  </>
}

function T5({ d }: { d: any }) {
  const [scope, setScope] = useState('NACIONAL')
  const provMarcas = d.suv_25_40_fhev?.prov_marcas || {}
  const nacRows = d.suv_25_40_fhev?.NACIONAL || []
  const provTotals = d.suv_25_40_fhev?.por_provincia || []
  const precio = (d.precios_ford || []).find((p: any) => p.modelo === 'Territory')
  const filters = d.model_filters?.suv_hib_25_40 || {}
  const bCol = (b: string) => brandColor(b)

  const r26nac = nacRows.find((r: any) => r.year === '2026') || {} as any
  const fordVal = (() => {
    const fc5h = (d.ford_cards?.['T5_hev_25_40'] || {}) as any
    if (fc5h.v26 != null) return fc5h.v26
    const terms = filters['FORD'] || []
    let total = 0
    Object.entries(r26nac).forEach(([k, v]) => {
      if (k === 'year' || k === 'FORD') return
      if (terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
    })
    return total || 0
  })()


  const getRawRows = () => {
    if (scope === 'NACIONAL') return nacRows
    if (scope === 'ZONA ORGU') {
      const allPD = PROVS.map(p => provMarcas[p] || [])
      if (!allPD.length || !allPD[0].length) return nacRows
      return ['2024', '2025', '2026'].map(yr => {
        const m: any = { year: yr }
        allPD.forEach(pd => { const row = pd.find((r: any) => r.year === yr) || {}; Object.entries(row).forEach(([k, v]) => { if (k !== 'year') m[k] = (m[k] || 0) + ((v as number) || 0) }) })
        Object.keys(m).forEach(k => { if (k !== 'year' && m[k] === 0) m[k] = null })
        return m
      })
    }
    return provMarcas[scope] || []
  }

  const rows = getRawRows()
  const r25 = rows.find((r: any) => r.year === '2025') || {} as any
  const r26 = rows.find((r: any) => r.year === '2026') || {} as any

  // Filtered brand totals
  const getFilteredTotal = (brand: string, yr: string) => {
    const terms = filters[brand] || []
    if (!terms.length) return 0
    const row = rows.find((r: any) => r.year === yr) || {} as any
    let total = 0
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === brand) return
      if (k.includes(' . ') && k.startsWith(brand + ' . ')) {
        // Provincial format: BRAND . MODEL
        if (terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      } else if (!k.includes(' . ')) {
        const isBrandKey = k === k.toUpperCase() && k.length < 15 && !k.includes(' AC ') && !k.includes(' 5P')
        if (!isBrandKey && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      }
    })
    // No fallback — if no filtered models found, return 0
    return total
  }

  const filteredBrands = useMemo(() => {
    return Object.keys(filters).filter(b => filters[b]?.length > 0)
      .map(b => ({ brand: b, v26: getFilteredTotal(b, '2026'), v25: getFilteredTotal(b, '2025'), v24: getFilteredTotal(b, '2024') }))
      .filter(x => x.v26 > 0).sort((a, b) => b.v26 - a.v26)
  }, [scope, rows])

  const top10 = filteredBrands.slice(0, 10)
  const maxV = Math.max(...top10.map(b => b.v26), 1)
  const fordEntry = filteredBrands.find(b => b.brand === 'FORD')
  const fordIn = top10.some(b => b.brand === 'FORD')
  const fordPos = filteredBrands.findIndex(b => b.brand === 'FORD') + 1
  const getModelNames = (brand: string) => (filters[brand] || []).filter((t: string) => t.length > 0).map((t: string) => t.replace(/-/g, ' ').toUpperCase())

  // Province chart
  const provChartData = PROVS.map(p => {
    const r = (provTotals || []).find((x: any) => (x.label || x.prov) === p)
    const v26 = r?.ytd2026 || 0, v25 = r?.ytd2025 || 0
    const pct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : '0'
    const fp = provMarcas[p] || []
    const fr26 = fp.find((x: any) => x.year === '2026') || {} as any
    const ms = v26 ? ((fr26['FORD'] || 0) / v26 * 100).toFixed(1) : '0'
    return { prov: pn(p), '2025 YTD': v25, '2026 YTD': v26, 'Ford 2026': fr26['FORD'] || 0, delta: `${parseFloat(pct) >= 0 ? '+' : ''}${pct}%`, ms }
  })
  const PDL = (props: any) => { const { x, y, width, index } = props; if (!provChartData[index]) return null; const dd = provChartData[index].delta; return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight={600} fill={dd.startsWith('-') ? C.dn : C.up}>{dd}</text> }

  // Line chart
  const top5 = filteredBrands.slice(0, 5)
  const lineData = ['2024', '2025', '2026'].map(yr => {
    const obj: any = { year: yr + ' YTD' }
    top5.forEach(b => { obj[shortName(b.brand)] = getFilteredTotal(b.brand, yr) })
    if (!top5.some(b => b.brand === 'FORD') && fordEntry) obj['FORD'] = getFilteredTotal('FORD', yr)
    return obj
  })
  const lineKeys = [...top5.map(b => shortName(b.brand)), ...(!top5.some(b => b.brand === 'FORD') && fordEntry ? ['FORD'] : [])]
  const scopeLabel = scope === 'NACIONAL' ? 'Nacional' : scope === 'ZONA ORGU' ? 'Zona Orgu' : pn(scope)

  return <>
    <Hd tag="SUV Híbrido 25-40K" title="Análisis de marcas · Rango $25K-$40K Híbrido" />
    <Ins items={[...(d.insights?.['T5_hev_25_40'] || [])]} />

    {/* Territory card + Territory Effect */}
    <div style={gr(2)}>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 28px' }}>
        <img src="/images/territory.png" alt="Territory" style={{ height: 90, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: C.txt }}>New Territory</div>
          <div style={{ fontSize: 13, color: C.ac, fontWeight: 600 }}>{precio?.precio || '$35,990'} · HEV</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 36, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N(fordVal)}</div>
            <div style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>un. YTD</div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20, background: C.upB, color: C.up }}>NEW</span>
        </div>
      </Card>
      <Card s={{ background: `linear-gradient(135deg,${C.glB},#FEF3C7)`, border: `1px solid #FDE68A`, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 28px' }}>
        <div style={{ fontSize: 11, color: C.gld, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Territory Effect</div>
        <div style={{ fontSize: 14, color: C.txt, lineHeight: 1.8 }}>
          El New Territory redefinió el posicionamiento de Ford en Ecuador. Con {N(fordVal)} unidades YTD representa el <strong>38% del volumen total Ford</strong> y es el principal motor del crecimiento de +73% de la marca. A $35,990 en versión híbrida, captura exactamente donde el mercado está migrando. Posición <strong>#5 nacional</strong> en su primer Q1 completo.
        </div>
      </Card>
    </div>

    {/* Province chart — always Zona Orgu */}
    <Card s={{ marginBottom: 20 }}>
      <Lbl>SUV HEV 25-40K · Zona Orgu · YTD 2026 vs 2025</Lbl>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={provChartData} barSize={18} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
          <XAxis dataKey="prov" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: C.mut }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: any) => N(v)} contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="2025 YTD" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="2026 YTD" fill={C.ac} radius={[6, 6, 0, 0]} label={<PDL />} />
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div style={gr(4)}>
        {provChartData.map((r: any) => <div key={r.prov} style={{ textAlign: 'center', padding: '6px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>{r.prov}</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>MS Ford: {r.ms}%</div>
        </div>)}
      </div>
    </Card>

    {/* Selector for rankings */}
    <SubTab tabs={[{ id: 'NACIONAL', label: pn('NACIONAL') }, { id: 'ZONA ORGU', label: pn('ZONA ORGU') }, ...PROVS.map(p => ({ id: p, label: pn(p) }))]} active={scope} onChange={setScope} />

    {/* Ranking */}
{/* BBC */}
    {(() => {
      const prices = (d.precios_competidores?.['SUV  HEV 25 - 40'] || []) as any[]
      const fc5 = d.ford_cards?.['T5_hev_25_40'] || {}
      const fordModels = [{ name: fc5.model || 'Territory', price: fc5.price || 35990, vol: fc5.v26 != null ? fc5.v26 : (fordEntry?.v26 || 0) }]
      const _pcB=[...new Set(prices.filter((p:any)=>p.precio!=null).map((p:any)=>(p.marca||'').toUpperCase()).filter(Boolean))];const _src=['FORD',..._pcB.filter(b=>b!=='FORD')].map(brand=>{const fb=filteredBrands.find((x:any)=>x.brand===brand);if(fb)return fb;const _r=(rows.find((r:any)=>r.year==='2026')||{}) as any;return{brand,v26:(_r[brand] as number)||0,v25:0,v24:0}}).filter((b:any)=>b.v26>0||b.brand==='FORD')
      const bbcBrands = _src.map(b => {
        // Ford uses general precios path
        const bPrices = prices.filter((p: any) => p.marca?.toUpperCase() === b.brand)
        const models = bPrices.filter((p: any) => p.precio).map((p: any) => {
          const trimKey = `${p.modelo} ${p.trim || ''}`.trim()
          const price = typeof p.precio === 'number' ? p.precio : parseFloat(String(p.precio).replace(/[^0-9.]/g, '')) || 0
          const row = rows.find((r: any) => r.year === '2026') || {} as any
          const others = bPrices.filter((x:any) => x.modelo === p.modelo && x.trim !== p.trim).map((x:any) => x.trim || '')
          const computedVol = bbcVol(row, b.brand, trimKey, others)
          return { name: trimKey, price, vol: (p.vol_override?.[scope] != null ? p.vol_override[scope] : computedVol) }
        })
        const modVol = models.reduce((s: number, m: any) => s + (m.vol || 0), 0); return { brand: shortName(b.brand), models, totalVol: modVol > 0 ? modVol : (b.v26 || 0), ms: 0, color: brandColor(b.brand) }
      }).filter(b => b.models.some(m => m.price > 0) || b.brand === 'FORD')
      // Brands with volume but no price — place at range average with negative price flag
      const allPricesInBBC = bbcBrands.flatMap(b => b.models.filter(m => m.price > 0).map(m => m.price))
      const avgPrice = allPricesInBBC.length ? allPricesInBBC.reduce((s, p) => s + p, 0) / allPricesInBBC.length : 0
      bbcBrands.forEach(b => { b.models.forEach(m => { if (m.price === 0 && m.vol > 0 && avgPrice > 0) m.price = -avgPrice }) })
      // Add fallback bubble for brands with volume but no matching price trims
      bbcBrands.forEach(b => {
        const matchedVol = b.models.reduce((s, m) => s + m.vol, 0)
        if (matchedVol === 0 && b.models.some(m => m.price > 0) && b.totalVol > 0) {
          // Has price entry but no vol matched — use totalVol on first model
          b.models[0].vol = b.models[0].vol || b.totalVol
        }
      })
      const totalSeg = bbcBrands.reduce((s, x) => s + x.totalVol, 0)
      bbcBrands.forEach(b => { b.ms = totalSeg ? (b.totalVol / totalSeg * 100) : 0 })
      bbcBrands.sort((a, b) => a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol)
      return <BBC brands={bbcBrands} hotMin={(scope === 'MANABÍ' || scope === 'EL ORO') ? 30000 : (d.bbc_hotlines?.['SUV  HEV 25 - 40'] ?? undefined)} scopeLabel={scopeLabel} />
    })()}

    <Card s={{ marginBottom: 16 }}>
      <Lbl>Top marcas · {scopeLabel} · YTD 2026 vs YTD 2025</Lbl>
      {top10.map((b, i) => <RankBar key={b.brand + scope} rank={i + 1} name={b.brand} val={b.v26} max={maxV} ford={b.brand === 'FORD'} v25={b.v25} models={getModelNames(b.brand).map(m => ({ n: b.brand + ' · ' + m, v: b.v26 }))} />)}
      {!fordIn && fordEntry && fordEntry.v26 > 0 && <>
        <div style={{ borderTop: `2px dashed ${C.brd}`, margin: '14px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', top: -10, left: 16, background: C.w, padding: '0 8px', fontSize: 10, fontWeight: 700, color: C.ac }}>FORD · #{fordPos}</span>
        </div>
        <RankBar rank={fordPos} name="FORD" val={fordEntry.v26} max={maxV} ford v25={fordEntry.v25} models={getModelNames('FORD').map(m => ({ n: 'FORD · ' + m, v: fordEntry.v26 }))} />
      </>}
    </Card>

  </>
}
function T6({ d }: { d: any }) {
  const [scope, setScope] = useState('NACIONAL')
  const provMarcas = d.suv_40_50?.prov_marcas || {}
  const nacRows = d.suv_40_50?.NACIONAL || []
  const provTotals = d.suv_40_50?.por_provincia || []
  const filters = d.model_filters?.suv_hib_40_50 || {}
  const bCol = (b: string) => brandColor(b)

  const getRawRows = () => {
    if (scope === 'NACIONAL') return nacRows
    if (scope === 'ZONA ORGU') {
      const allPD = PROVS.map(p => provMarcas[p] || [])
      if (!allPD.length || !allPD[0].length) return nacRows
      return ['2024', '2025', '2026'].map(yr => {
        const m: any = { year: yr }
        allPD.forEach(pd => { const row = pd.find((r: any) => r.year === yr) || {}; Object.entries(row).forEach(([k, v]) => { if (k !== 'year') m[k] = (m[k] || 0) + ((v as number) || 0) }) })
        Object.keys(m).forEach(k => { if (k !== 'year' && m[k] === 0) m[k] = null })
        return m
      })
    }
    return provMarcas[scope] || []
  }

  const rows = getRawRows()
  const r25 = rows.find((r: any) => r.year === '2025') || {} as any
  const r26 = rows.find((r: any) => r.year === '2026') || {} as any

  const getFilteredTotal = (brand: string, yr: string) => {
    const terms = filters[brand] || []
    if (!terms.length) return 0
    const row = rows.find((r: any) => r.year === yr) || {} as any
    let total = 0
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === brand) return
      if (k.includes(' . ') && k.startsWith(brand + ' . ')) {
        if (terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      } else if (!k.includes(' . ')) {
        const isBrandKey = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' 5P') && !k.includes(' TD ')
        if (!isBrandKey && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      }
    })
    // No fallback — if no filtered models found, return 0
    return total
  }

  const filteredBrands = useMemo(() => {
    return Object.keys(filters).filter(b => filters[b]?.length > 0)
      .map(b => ({ brand: b, v26: getFilteredTotal(b, '2026'), v25: getFilteredTotal(b, '2025'), v24: getFilteredTotal(b, '2024') }))
      .filter(x => x.v26 > 0).sort((a, b) => b.v26 - a.v26)
  }, [scope, rows])

  const top10 = filteredBrands.slice(0, 10)
  const maxV = Math.max(...top10.map(b => b.v26), 1)
  const fordEntry = filteredBrands.find(b => b.brand === 'FORD')
  const fordIn = top10.some(b => b.brand === 'FORD')
  const fordPos = filteredBrands.findIndex(b => b.brand === 'FORD') + 1
  const getModelNames = (brand: string) => (filters[brand] || []).filter((t: string) => t.length > 0).map((t: string) => t.replace(/-/g, ' ').toUpperCase())

  // Province chart
  const provChartData = PROVS.map(p => {
    const r = (provTotals || []).find((x: any) => (x.label || x.prov) === p)
    const v26 = r?.ytd2026 || 0, v25 = r?.ytd2025 || 0
    const pct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : '0'
    const fp = provMarcas[p] || []
    const fr26 = fp.find((x: any) => x.year === '2026') || {} as any
    const ms = v26 ? ((fr26['FORD'] || 0) / v26 * 100).toFixed(1) : '0'
    return { prov: pn(p), '2025 YTD': v25, '2026 YTD': v26, 'Ford 2026': fr26['FORD'] || 0, delta: `${parseFloat(pct) >= 0 ? '+' : ''}${pct}%`, ms }
  })
  const PDL = (props: any) => { const { x, y, width, index } = props; if (!provChartData[index]) return null; const dd = provChartData[index].delta; return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight={600} fill={dd.startsWith('-') ? C.dn : C.up}>{dd}</text> }

  // Line chart
  const top5 = filteredBrands.slice(0, 5)
  const lineData = ['2024', '2025', '2026'].map(yr => {
    const obj: any = { year: yr + ' YTD' }
    top5.forEach(b => { obj[shortName(b.brand)] = getFilteredTotal(b.brand, yr) })
    if (!top5.some(b => b.brand === 'FORD') && fordEntry) obj['FORD'] = getFilteredTotal('FORD', yr)
    return obj
  })
  const lineKeys = [...top5.map(b => shortName(b.brand)), ...(!top5.some(b => b.brand === 'FORD') && fordEntry ? ['FORD'] : [])]
  const scopeLabel = scope === 'NACIONAL' ? 'Nacional' : scope === 'ZONA ORGU' ? 'Zona Orgu' : pn(scope)

  return <>
    <Hd tag="SUV Híbrido 40-50K" title="Análisis de marcas · Rango $40K-$50K Híbrido" />
    <Ins items={[...(d.insights?.['T6_hev_40_50'] || [])]} />

    <div style={gr(2)}>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 28px' }}>
        <img src="/images/escapestline.png" alt="Escape ST-Line" style={{ height: 90, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: C.txt }}>Escape ST-Line</div>
          <div style={{ fontSize: 13, color: C.ac, fontWeight: 600 }}>$46,990 · HEV</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 36, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{(() => { const f6=(d.ford_cards?.['T6_hev_40_50'] as any)||{}; return f6.v26!=null?f6.v26:(fordEntry?.v26||0) })()}</div>
            <div style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>un. YTD</div>
          </div>
          <Dl a={(()=>{const f6=(d.ford_cards?.['T6_hev_40_50'] as any)||{};return f6.v26!=null?f6.v26:(fordEntry?.v26||0)})()} b={(()=>{const f6=(d.ford_cards?.['T6_hev_40_50'] as any)||{};return f6.v25!=null?f6.v25:(fordEntry?.v25||0)})()}  />
        </div>
      </Card>
      <Card s={{ background: C.dnB, border: `1px solid #FECACA`, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 28px' }}>
        <div style={{ fontSize: 11, color: C.dn, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Alerta de canibalización</div>
        <div style={{ fontSize: 14, color: C.txt, lineHeight: 1.8 }}>
          El Escape ST-Line HEV cae -50% YTD (14 a 7 un.) por canibalización directa del Territory. Territory captura volumen en el rango inferior con una propuesta de valor más agresiva. Monitorear si el ST-Line necesita reposicionamiento de precio o de comunicación.
        </div>
      </Card>
    </div>

    {/* Province chart */}
    <Card s={{ marginBottom: 20 }}>
      <Lbl>SUV HEV 40-50K · Zona Orgu · YTD 2026 vs 2025</Lbl>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={provChartData} barSize={18} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
          <XAxis dataKey="prov" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: C.mut }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: any) => N(v)} contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="2025 YTD" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="2026 YTD" fill={C.ac} radius={[6, 6, 0, 0]} label={<PDL />} />
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div style={gr(4)}>
        {provChartData.map((r: any) => <div key={r.prov} style={{ textAlign: 'center', padding: '6px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>{r.prov}</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>MS Ford: {r.ms}%</div>
        </div>)}
      </div>
    </Card>

    {/* Selector */}
    <SubTab tabs={[{ id: 'NACIONAL', label: pn('NACIONAL') }, { id: 'ZONA ORGU', label: pn('ZONA ORGU') }, ...PROVS.map(p => ({ id: p, label: pn(p) }))]} active={scope} onChange={setScope} />

    {/* Ranking */}
{/* BBC */}
    {(() => {
      const prices = (d.precios_competidores?.['SUV  HEV 40 - 50'] || []) as any[]
      const fc6 = d.ford_cards?.['T6_hev_40_50'] || {}
      const fordModels = [{ name: fc6.model || 'Escape ST-Line', price: fc6.price || 46990, vol: fc6.v26 != null ? fc6.v26 : (fordEntry?.v26 || 0) }]
      const _pcB=[...new Set(prices.filter((p:any)=>p.precio!=null).map((p:any)=>(p.marca||'').toUpperCase()).filter(Boolean))];const _src=['FORD',..._pcB.filter(b=>b!=='FORD')].map(brand=>{const fb=filteredBrands.find((x:any)=>x.brand===brand);if(fb)return fb;const _r=(rows.find((r:any)=>r.year==='2026')||{}) as any;return{brand,v26:(_r[brand] as number)||0,v25:0,v24:0}}).filter((b:any)=>b.v26>0||b.brand==='FORD')
      const bbcBrands = _src.map(b => {
        // Ford uses general precios path
        const bPrices = prices.filter((p: any) => p.marca?.toUpperCase() === b.brand)
        const models = bPrices.filter((p: any) => p.precio).map((p: any) => {
          const trimKey = `${p.modelo} ${p.trim || ''}`.trim()
          const price = typeof p.precio === 'number' ? p.precio : parseFloat(String(p.precio).replace(/[^0-9.]/g, '')) || 0
          const row = rows.find((r: any) => r.year === '2026') || {} as any
          const others = bPrices.filter((x:any) => x.modelo === p.modelo && x.trim !== p.trim).map((x:any) => x.trim || '')
          const computedVol = bbcVol(row, b.brand, trimKey, others)
          return { name: trimKey, price, vol: (p.vol_override?.[scope] != null ? p.vol_override[scope] : computedVol) }
        })
        const modVol = models.reduce((s: number, m: any) => s + (m.vol || 0), 0); return { brand: shortName(b.brand), models, totalVol: modVol > 0 ? modVol : (b.v26 || 0), ms: 0, color: brandColor(b.brand) }
      }).filter(b => b.models.some(m => m.price > 0) || b.brand === 'FORD')
      // Brands with volume but no price — place at range average with negative price flag
      const allPricesInBBC = bbcBrands.flatMap(b => b.models.filter(m => m.price > 0).map(m => m.price))
      const avgPrice = allPricesInBBC.length ? allPricesInBBC.reduce((s, p) => s + p, 0) / allPricesInBBC.length : 0
      bbcBrands.forEach(b => { b.models.forEach(m => { if (m.price === 0 && m.vol > 0 && avgPrice > 0) m.price = -avgPrice }) })
      // Add fallback bubble for brands with volume but no matching price trims
      bbcBrands.forEach(b => {
        const matchedVol = b.models.reduce((s, m) => s + m.vol, 0)
        if (matchedVol === 0 && b.models.some(m => m.price > 0) && b.totalVol > 0) {
          // Has price entry but no vol matched — use totalVol on first model
          b.models[0].vol = b.models[0].vol || b.totalVol
        }
      })
      const totalSeg = bbcBrands.reduce((s, x) => s + x.totalVol, 0)
      bbcBrands.forEach(b => { b.ms = totalSeg ? (b.totalVol / totalSeg * 100) : 0 })
      bbcBrands.sort((a, b) => a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol)
      return <BBC brands={bbcBrands} hotMin={d.bbc_hotlines?.['SUV  HEV 40 - 50'] ?? undefined} scopeLabel={scopeLabel} />
    })()}

    <Card s={{ marginBottom: 16 }}>
      <Lbl>Top marcas · {scopeLabel} · YTD 2026 vs YTD 2025</Lbl>
      {!fordIn && fordEntry && fordEntry.v26 > 0 && <>
        <div style={{ borderTop: `2px dashed ${C.brd}`, margin: '14px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', top: -10, left: 16, background: C.w, padding: '0 8px', fontSize: 10, fontWeight: 700, color: C.ac }}>FORD · #{fordPos}</span>
        </div>
        <RankBar rank={fordPos} name="FORD" val={fordEntry.v26} max={maxV} ford v25={fordEntry.v25} models={getModelNames('FORD').map(m => ({ n: 'FORD · ' + m, v: fordEntry.v26 }))} />
      </>}
    </Card>


    {/* BBC */}
  </>
}

function T7({ d }: { d: any }) {
  const [sub, setSub] = useState('everest')
  const [scope, setScope] = useState('NACIONAL')
  const n55 = d.suv_55_80?.NACIONAL || []
  const n60 = d.suv_60_80?.NACIONAL || []
  const pm55 = d.suv_55_80?.prov_marcas || {}
  const pm60 = d.suv_60_80?.prov_marcas || {}
  const pt55 = d.suv_55_80?.por_provincia || []
  const pt60 = d.suv_60_80?.por_provincia || []
  const filters55 = d.model_filters?.suv_55_80_everest || {}
  const filters60 = d.model_filters?.suv_55_80_explorer || {}
  const bCol = (b: string) => brandColor(b)

  const activeNac = sub === 'everest' ? n55 : n60
  const activePM = sub === 'everest' ? pm55 : pm60
  const activePT = sub === 'everest' ? pt55 : pt60
  const activeFilters = sub === 'everest' ? filters55 : filters60

  const getRawRows = () => {
    if (scope === 'NACIONAL') return activeNac
    if (scope === 'ZONA ORGU') {
      const allPD = PROVS.map(p => activePM[p] || [])
      if (!allPD.length || !allPD[0].length) return activeNac
      return ['2024', '2025', '2026'].map(yr => {
        const m: any = { year: yr }
        allPD.forEach(pd => { const row = pd.find((r: any) => r.year === yr) || {}; Object.entries(row).forEach(([k, v]) => { if (k !== 'year') m[k] = (m[k] || 0) + ((v as number) || 0) }) })
        Object.keys(m).forEach(k => { if (k !== 'year' && m[k] === 0) m[k] = null })
        return m
      })
    }
    return activePM[scope] || []
  }

  const rows = getRawRows()
  const r25 = rows.find((r: any) => r.year === '2025') || {} as any
  const r26 = rows.find((r: any) => r.year === '2026') || {} as any

  const getFilteredTotal = (brand: string, yr: string) => {
    const terms = activeFilters[brand] || []
    if (!terms.length) return 0
    const row = rows.find((r: any) => r.year === yr) || {} as any
    let total = 0
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === brand) return
      if (k.includes(' . ') && k.toUpperCase().startsWith(brand.toUpperCase() + ' . ')) {
        if (terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      } else if (!k.includes(' . ')) {
        const isBrandKey = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' 5P') && !k.includes(' TD ')
        if (!isBrandKey && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      }
    })
    // No fallback — if no filtered models found, return 0
    return total
  }

  const filteredBrands = useMemo(() => {
    return Object.keys(activeFilters).filter(b => activeFilters[b]?.length > 0)
      .map(b => ({ brand: b, v26: getFilteredTotal(b, '2026'), v25: getFilteredTotal(b, '2025'), v24: getFilteredTotal(b, '2024') }))
      .filter(x => x.v26 > 0).sort((a, b) => b.v26 - a.v26)
  }, [scope, rows, sub])

  const top10 = filteredBrands.slice(0, 10)
  const maxV = Math.max(...top10.map(b => b.v26), 1)
  const fordEntry = filteredBrands.find(b => b.brand === 'FORD')
  const fordIn = top10.some(b => b.brand === 'FORD')
  const fordPos = filteredBrands.findIndex(b => b.brand === 'FORD') + 1
  const getModelNames = (brand: string) => (activeFilters[brand] || []).filter((t: string) => t.length > 0).map((t: string) => t.replace(/-/g, ' ').toUpperCase())

  // Province chart — sum brand totals only for brands in activeFilters (segment competitors)
  const getProvFilteredTotal = (p: string, yr: string) => {
    const fp = activePM[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    return Object.keys(activeFilters).reduce((s, brand) => {
      return s + ((row[brand] as number) || 0)
    }, 0)
  }
  const getProvFordTotal = (p: string, yr: string) => {
    const terms = activeFilters['FORD'] || []
    if (!terms.length) return 0
    const fp = activePM[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    let total = 0; const covered = new Set<string>()
    Object.entries(row).forEach(([k, v]) => {
      if (!v || !k.toUpperCase().startsWith('FORD . ')) return
      const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()))
      if (mt.length) { total += ((v as number) || 0); mt.forEach(t => covered.add(t.toUpperCase())) }
    })
    Object.entries(row).forEach(([k, v]) => {
      if (!v || k === 'year' || k === 'FORD' || k.includes(' . ')) return
      const isBrandOnly = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' 5P') && !k.includes(' TD ')
      if (!isBrandOnly) {
        const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()) && !covered.has(t.toUpperCase()))
        if (mt.length) total += ((v as number) || 0)
      }
    })
    // Fallback: if no trim match, use FORD brand total from row
    if (total === 0 && (row['FORD'] as number) > 0) total = (row['FORD'] as number) || 0
    return total
  }

  const provChartData = PROVS.map(p => {
    const v26 = getProvFilteredTotal(p, '2026')
    const v25 = getProvFilteredTotal(p, '2025')
    const f26 = getProvFordTotal(p, '2026')
    const pct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : '0'
    const ms = v26 ? (f26 / v26 * 100).toFixed(1) : '0'
    return { prov: pn(p), '2025 YTD': v25, '2026 YTD': v26, 'Ford 2026': f26, delta: `${parseFloat(pct) >= 0 ? '+' : ''}${pct}%`, ms }
  })
  const PDL = (props: any) => { const { x, y, width, index } = props; if (!provChartData[index]) return null; const dd = provChartData[index].delta; return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight={600} fill={dd.startsWith('-') ? C.dn : C.up}>{dd}</text> }

  // Line chart
  const top5 = filteredBrands.slice(0, 5)
  const lineData = ['2024', '2025', '2026'].map(yr => {
    const obj: any = { year: yr + ' YTD' }
    top5.forEach(b => { obj[shortName(b.brand)] = getFilteredTotal(b.brand, yr) })
    if (!top5.some(b => b.brand === 'FORD') && fordEntry) obj['FORD'] = getFilteredTotal('FORD', yr)
    return obj
  })
  const lineKeys = [...top5.map(b => shortName(b.brand)), ...(!top5.some(b => b.brand === 'FORD') && fordEntry ? ['FORD'] : [])]
  const scopeLabel = scope === 'NACIONAL' ? 'Nacional' : scope === 'ZONA ORGU' ? 'Zona Orgu' : pn(scope)

  // Everest/Explorer values for cards — use filtered totals
  const getCardFordVal = (nacData: any[], filterSet: any, yr: string) => {
    const row = nacData.find((r: any) => r.year === yr) || {} as any
    const terms = filterSet['FORD'] || []
    let total = 0
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === 'FORD' || k.includes(' . ')) return
      if (terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
    })
    return total
  }
  const everestV26 = getCardFordVal(n55, filters55, '2026')
  const everestV25 = getCardFordVal(n55, filters55, '2025')
  const explorerV26 = getCardFordVal(n60, filters60, '2026')
  const explorerV25 = getCardFordVal(n60, filters60, '2025')

  return <>
    <Hd tag="SUV 55-80K" title="Análisis de marcas · Rango $55K-$80K" />

    <div style={gr(2)}>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src="/images/everest.png" alt="Everest" style={{ height: 80, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.txt }}>Everest Active</div>
          <div style={{ fontSize: 12, color: C.ac, fontWeight: 600 }}>$69,990</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N((d.ford_cards?.['T7_everest'] as any)?.v26 ?? everestV26)}</div>
            <div style={{ fontSize: 10, color: C.sub }}>un. YTD</div>
          </div>
          <Dl a={(d.ford_cards?.['T7_everest'] as any)?.v26 ?? everestV26} b={(d.ford_cards?.['T7_everest'] as any)?.v25 ?? everestV25} />
        </div>
      </Card>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src="/images/exploreractive.png" alt="Explorer" style={{ height: 80, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.txt }}>Explorer Active</div>
          <div style={{ fontSize: 12, color: C.ac, fontWeight: 600 }}>$79,990</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N((d.ford_cards?.['T7_explorer_active'] as any)?.v26 ?? explorerV26)}</div>
            <div style={{ fontSize: 10, color: C.sub }}>un. YTD</div>
          </div>
          <Dl a={(d.ford_cards?.['T7_explorer_active'] as any)?.v26 ?? explorerV26} b={(d.ford_cards?.['T7_explorer_active'] as any)?.v25 ?? explorerV25} />
        </div>
      </Card>
    </div>

    {/* Everest / Explorer sub-tabs */}
    <SubTab tabs={[{ id: 'everest', label: 'Everest' }, { id: 'explorer', label: 'Explorer Active' }]} active={sub} onChange={(id) => { setSub(id); setScope('NACIONAL') }} />

    {/* Province chart */}
    <Card s={{ marginBottom: 20 }}>
      <Lbl>SUV 55-80K · {sub === 'everest' ? 'Everest' : 'Explorer'} · Zona Orgu · YTD 2026 vs 2025</Lbl>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={provChartData} barSize={18} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
          <XAxis dataKey="prov" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: C.mut }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: any) => N(v)} contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="2025 YTD" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="2026 YTD" fill={C.ac} radius={[6, 6, 0, 0]} label={<PDL />} />
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div style={gr(4)}>
        {provChartData.map((r: any) => <div key={r.prov} style={{ textAlign: 'center', padding: '6px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>{r.prov}</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>MS Ford: {r.ms}%</div>
        </div>)}
      </div>
    </Card>

    {/* Scope selector for ranking */}
    <SubTab tabs={[{ id: 'NACIONAL', label: pn('NACIONAL') }, { id: 'ZONA ORGU', label: pn('ZONA ORGU') }, ...PROVS.map(p => ({ id: p, label: pn(p) }))]} active={scope} onChange={setScope} />

    {/* Ranking */}
{/* BBC */}
    {(() => {
      const pk = sub === 'everest' ? 'SUV  55 - 80 everest' : 'SUV  55 - 80 explorer'
      const fm = sub === 'everest' ? 'Everest' : 'Explorer Active'
      const fp = sub === 'everest' ? 69990 : 79990
      const prices = (d.precios_competidores?.[pk] || []) as any[]
      const fordModels = [{ name: fm, price: fp, vol: fordEntry?.v26 || 0 }]
      const _pcB=[...new Set(prices.filter((p:any)=>p.precio!=null).map((p:any)=>(p.marca||'').toUpperCase()).filter(Boolean))];const _src=['FORD',..._pcB.filter(b=>b!=='FORD')].map(brand=>{const fb=filteredBrands.find((x:any)=>x.brand===brand);if(fb)return fb;const _r=(rows.find((r:any)=>r.year==='2026')||{}) as any;return{brand,v26:(_r[brand] as number)||0,v25:0,v24:0}}).filter((b:any)=>b.v26>0||b.brand==='FORD')
      const bbcBrands = _src.map(b => {
        // Ford uses general precios path
        const bPrices = prices.filter((p: any) => p.marca?.toUpperCase() === b.brand)
        const models = bPrices.filter((p: any) => p.precio).map((p: any) => {
          const trimKey = `${p.modelo} ${p.trim || ''}`.trim()
          const price = typeof p.precio === 'number' ? p.precio : parseFloat(String(p.precio).replace(/[^0-9.]/g, '')) || 0
          const row = rows.find((r: any) => r.year === '2026') || {} as any
          const others = bPrices.filter((x:any) => x.modelo === p.modelo && x.trim !== p.trim).map((x:any) => x.trim || '')
          const computedVol = bbcVol(row, b.brand, trimKey, others)
          return { name: trimKey, price, vol: (p.vol_override?.[scope] != null ? p.vol_override[scope] : computedVol) }
        })
        const modVol = models.reduce((s: number, m: any) => s + (m.vol || 0), 0); return { brand: shortName(b.brand), models, totalVol: modVol > 0 ? modVol : (b.v26 || 0), ms: 0, color: brandColor(b.brand) }
      }).filter(b => b.models.some(m => m.price > 0) || b.brand === 'FORD')
      // Brands with volume but no price — place at range average with negative price flag
      const allPricesInBBC = bbcBrands.flatMap(b => b.models.filter(m => m.price > 0).map(m => m.price))
      const avgPrice = allPricesInBBC.length ? allPricesInBBC.reduce((s, p) => s + p, 0) / allPricesInBBC.length : 0
      bbcBrands.forEach(b => { b.models.forEach(m => { if (m.price === 0 && m.vol > 0 && avgPrice > 0) m.price = -avgPrice }) })
      // Add fallback bubble for brands with volume but no matching price trims
      bbcBrands.forEach(b => {
        const matchedVol = b.models.reduce((s, m) => s + m.vol, 0)
        if (matchedVol === 0 && b.models.some(m => m.price > 0) && b.totalVol > 0) {
          // Has price entry but no vol matched — use totalVol on first model
          b.models[0].vol = b.models[0].vol || b.totalVol
        }
      })
      const totalSeg = bbcBrands.reduce((s, x) => s + x.totalVol, 0)
      bbcBrands.forEach(b => { b.ms = totalSeg ? (b.totalVol / totalSeg * 100) : 0 })
      bbcBrands.sort((a, b) => a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol)
      return <BBC brands={bbcBrands}
        hotMin={sub === 'everest'
          ? ((scope === 'MANABÍ' || scope === 'EL ORO') ? 60000 : (d.bbc_hotlines?.['SUV  55 - 80 everest'] ?? 65000))
          : (d.bbc_hotlines?.['SUV  55 - 80 explorer'] ?? 80000)}
        scopeLabel={scopeLabel} />
    })()}

    <Card s={{ marginBottom: 16 }}>
      <Lbl>Top marcas · {sub === 'everest' ? 'Everest' : 'Explorer'} · {scopeLabel} · YTD 2026 vs YTD 2025</Lbl>
      {top10.map((b, i) => <RankBar key={b.brand + scope + sub} rank={i + 1} name={b.brand} val={b.v26} max={maxV} ford={b.brand === 'FORD'} v25={b.v25} models={getModelNames(b.brand).map(m => ({ n: b.brand + ' · ' + m, v: b.v26 }))} />)}
      {!fordIn && fordEntry && fordEntry.v26 > 0 && <>
        <div style={{ borderTop: `2px dashed ${C.brd}`, margin: '14px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', top: -10, left: 16, background: C.w, padding: '0 8px', fontSize: 10, fontWeight: 700, color: C.ac }}>FORD · #{fordPos}</span>
        </div>
        <RankBar rank={fordPos} name="FORD" val={fordEntry.v26} max={maxV} ford v25={fordEntry.v25} models={getModelNames('FORD').map(m => ({ n: 'FORD · ' + m, v: fordEntry.v26 }))} />
      </>}
    </Card>

    {/* Evolution */}
    {/* BBC */}
  </>
}

function T8({ d }: { d: any }) {
  const [sub, setSub] = useState('expedition')
  const [scope, setScope] = useState('NACIONAL')
  const nacRows80 = d.suv_80plus?.NACIONAL || []
  const nacRows60 = d.suv_60_80?.NACIONAL || []
  const provMarcas80 = d.suv_80plus?.prov_marcas || {}
  const provMarcas60 = d.suv_60_80?.prov_marcas || {}
  const filtersExp = d.model_filters?.suv_80plus_expedition || {}
  const filtersBr = d.model_filters?.suv_80plus_bronco || {}
  const filtersEP = d.model_filters?.suv_80plus_explorer_plat || {}
  const bCol = (b: string) => brandColor(b)

  const activeFilters = sub === 'expedition' ? filtersExp : sub === 'bronco' ? filtersBr : filtersEP
  // Explorer Platinum needs combined data from both sheets
  const isEP = sub === 'explorer_plat'

  // Merge two row arrays by summing values per key per year
  const mergeRows = (rows1: any[], rows2: any[]) => {
    return ['2024', '2025', '2026'].map(yr => {
      const r1 = rows1.find((r: any) => r.year === yr) || {} as any
      const r2 = rows2.find((r: any) => r.year === yr) || {} as any
      const merged: any = { year: yr }
      const allKeys = new Set([...Object.keys(r1), ...Object.keys(r2)])
      allKeys.forEach(k => { if (k !== 'year') merged[k] = (r1[k] || 0) + (r2[k] || 0) || null })
      return merged
    })
  }

  const getNacRows = () => isEP ? mergeRows(nacRows60, nacRows80) : nacRows80
  const getProvMarcas = () => {
    if (!isEP) return provMarcas80
    const merged: Record<string, any[]> = {}
    PROVS.forEach(p => { merged[p] = mergeRows(provMarcas60[p] || [], provMarcas80[p] || []) })
    return merged
  }

  const activeNac = getNacRows()
  const activePM = getProvMarcas()

  const getRawRows = () => {
    if (scope === 'NACIONAL') return activeNac
    if (scope === 'ZONA ORGU') {
      const allPD = PROVS.map(p => activePM[p] || [])
      if (!allPD.length || !allPD[0].length) return activeNac
      return ['2024', '2025', '2026'].map(yr => {
        const m: any = { year: yr }
        allPD.forEach(pd => { const row = pd.find((r: any) => r.year === yr) || {}; Object.entries(row).forEach(([k, v]) => { if (k !== 'year') m[k] = (m[k] || 0) + ((v as number) || 0) }) })
        Object.keys(m).forEach(k => { if (k !== 'year' && m[k] === 0) m[k] = null })
        return m
      })
    }
    return activePM[scope] || []
  }

  const rows = getRawRows()

  const getFilteredTotal = (brand: string, yr: string) => {
    const terms = activeFilters[brand] || []
    if (!terms.length) return 0
    const row = rows.find((r: any) => r.year === yr) || {} as any
    let total = 0
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === brand) return
      if (k.includes(' . ') && k.toUpperCase().startsWith(brand.toUpperCase() + ' . ')) {
        if (terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      } else if (!k.includes(' . ')) {
        const isBrandKey = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' 5P') && !k.includes(' TD ')
        if (!isBrandKey && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      }
    })
    return total
  }

  const filteredBrands = useMemo(() => {
    return Object.keys(activeFilters).filter(b => activeFilters[b]?.length > 0)
      .map(b => ({ brand: b, v26: getFilteredTotal(b, '2026'), v25: getFilteredTotal(b, '2025') }))
      .filter(x => x.v26 > 0).sort((a, b) => b.v26 - a.v26)
  }, [scope, rows, sub])

  const top10 = filteredBrands.slice(0, 10)
  const maxV = Math.max(...top10.map(b => b.v26), 1)
  const fordEntry = filteredBrands.find(b => b.brand === 'FORD')
  const fordIn = top10.some(b => b.brand === 'FORD')
  const fordPos = filteredBrands.findIndex(b => b.brand === 'FORD') + 1
  const getModelNames = (brand: string) => (activeFilters[brand] || []).filter((t: string) => t.length > 0).map((t: string) => t.replace(/-/g, ' ').toUpperCase())

  // Province chart with filtered totals
  const getProvFilteredTotal = (p: string, yr: string) => {
    const fp = activePM[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    let total = 0
    Object.keys(activeFilters).forEach(brand => {
      const terms = activeFilters[brand] || []
      if (!terms.length) return
      Object.entries(row).forEach(([k, v]) => {
        if (k === 'year' || k === brand) return
        if (k.startsWith(brand + ' . ') && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      })
    })
    return total
  }
  const getProvFordTotal = (p: string, yr: string) => {
    const terms = activeFilters['FORD'] || []
    if (!terms.length) return 0
    const fp = activePM[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    let total = 0; const covered = new Set<string>()
    Object.entries(row).forEach(([k, v]) => {
      if (!v || !k.toUpperCase().startsWith('FORD . ')) return
      const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()))
      if (mt.length) { total += ((v as number) || 0); mt.forEach(t => covered.add(t.toUpperCase())) }
    })
    Object.entries(row).forEach(([k, v]) => {
      if (!v || k === 'year' || k === 'FORD' || k.includes(' . ')) return
      const isBrandOnly = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' 5P') && !k.includes(' TD ')
      if (!isBrandOnly) {
        const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()) && !covered.has(t.toUpperCase()))
        if (mt.length) total += ((v as number) || 0)
      }
    })
    if (total === 0 && (row['FORD'] as number) > 0) total = (row['FORD'] as number) || 0
    return total
  }
  const provChartData = PROVS.map(p => {
    const v26 = getProvFilteredTotal(p, '2026')
    const v25 = getProvFilteredTotal(p, '2025')
    const f26 = getProvFordTotal(p, '2026')
    const pct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : '0'
    const ms = v26 ? (f26 / v26 * 100).toFixed(1) : '0'
    return { prov: pn(p), '2025 YTD': v25, '2026 YTD': v26, 'Ford 2026': f26, delta: `${parseFloat(pct) >= 0 ? '+' : ''}${pct}%`, ms }
  })
  const PDL = (props: any) => { const { x, y, width, index } = props; if (!provChartData[index]) return null; const dd = provChartData[index].delta; return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight={600} fill={dd.startsWith('-') ? C.dn : C.up}>{dd}</text> }

  // Line chart
  const top5 = filteredBrands.slice(0, 5)
  const lineData = ['2024', '2025', '2026'].map(yr => {
    const obj: any = { year: yr + ' YTD' }
    top5.forEach(b => { obj[shortName(b.brand)] = getFilteredTotal(b.brand, yr) })
    if (!top5.some(b => b.brand === 'FORD') && fordEntry) obj['FORD'] = getFilteredTotal('FORD', yr)
    return obj
  })
  const lineKeys = [...top5.map(b => shortName(b.brand)), ...(!top5.some(b => b.brand === 'FORD') && fordEntry ? ['FORD'] : [])]
  const scopeLabel = scope === 'NACIONAL' ? 'Nacional' : scope === 'ZONA ORGU' ? 'Zona Orgu' : pn(scope)

  // Ford card values
  const getCardFordVal = (filterKey: string, yr: string) => {
    const flt = d.model_filters?.[filterKey] || {}
    const terms = flt['FORD'] || []
    // For Explorer Plat, combine both sheets
    const sources = filterKey === 'suv_80plus_explorer_plat' ? [nacRows60, nacRows80] : [nacRows80]
    let total = 0
    sources.forEach(src => {
      const r = src.find((x: any) => x.year === yr) || {} as any
      Object.entries(r).forEach(([k, v]) => { if (k !== 'year' && k !== 'FORD' && !k.includes(' . ') && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0) })
    })
    return total
  }

  const subLabel = sub === 'expedition' ? 'Expedition' : sub === 'bronco' ? 'Bronco' : 'Explorer Platinum'

  return <>
    <Hd tag="SUV +80K" title="Análisis de marcas · Rango +$80K" />

    <div style={gr(3)}>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px' }}>
        <img src="/images/expeditionplatinum.png" alt="Expedition" style={{ height: 60, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Expedition</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>${N((d.ford_cards?.['T8_expedition'] as any)?.price || 129990)}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: C.navy }}>{N((d.ford_cards?.['T8_expedition'] as any)?.v26 ?? getCardFordVal('suv_80plus_expedition', '2026'))}</div>
          <Dl a={(d.ford_cards?.['T8_expedition'] as any)?.v26 ?? getCardFordVal('suv_80plus_expedition', '2026')} b={(d.ford_cards?.['T8_expedition'] as any)?.v25 ?? getCardFordVal('suv_80plus_expedition', '2025')} />
          <div style={{ fontSize: 9, color: C.sub }}>un. YTD</div>
        </div>
      </Card>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px' }}>
        <img src="/images/bronco.png" alt="Bronco" style={{ height: 60, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Bronco</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>${N((d.ford_cards?.['T8_bronco'] as any)?.price || 119990)}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: C.navy }}>{N((d.ford_cards?.['T8_bronco'] as any)?.v26 ?? getCardFordVal('suv_80plus_bronco', '2026'))}</div>
          <Dl a={(d.ford_cards?.['T8_bronco'] as any)?.v26 ?? getCardFordVal('suv_80plus_bronco', '2026')} b={(d.ford_cards?.['T8_bronco'] as any)?.v25 ?? getCardFordVal('suv_80plus_bronco', '2025')} />
          <div style={{ fontSize: 9, color: C.sub }}>un. YTD</div>
        </div>
      </Card>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px' }}>
        <img src="/images/explorerplatinum.png" alt="Explorer Platinum" style={{ height: 60, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.txt }}>Explorer Platinum</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>${N((d.ford_cards?.['T8_explorer_plat'] as any)?.price || 94990)}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: C.navy }}>{N((d.ford_cards?.['T8_explorer_plat'] as any)?.v26 ?? getCardFordVal('suv_80plus_explorer_plat', '2026'))}</div>
          <Dl a={(d.ford_cards?.['T8_explorer_plat'] as any)?.v26 ?? getCardFordVal('suv_80plus_explorer_plat', '2026')} b={(d.ford_cards?.['T8_explorer_plat'] as any)?.v25 ?? getCardFordVal('suv_80plus_explorer_plat', '2025')} />
          <div style={{ fontSize: 9, color: C.sub }}>un. YTD</div>
        </div>
      </Card>
    </div>

    <SubTab tabs={[{ id: 'expedition', label: 'Expedition' }, { id: 'bronco', label: 'Bronco' }, { id: 'explorer_plat', label: 'Explorer Platinum' }]} active={sub} onChange={(id) => { setSub(id); setScope('NACIONAL') }} />

    {/* Province chart */}
    <Card s={{ marginBottom: 20 }}>
      <Lbl>SUV +80K · {subLabel} · Zona Orgu · YTD 2026 vs 2025</Lbl>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={provChartData} barSize={18} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
          <XAxis dataKey="prov" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: C.mut }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: any) => N(v)} contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="2025 YTD" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="2026 YTD" fill={C.ac} radius={[6, 6, 0, 0]} label={<PDL />} />
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div style={gr(4)}>
        {provChartData.map((r: any) => <div key={r.prov} style={{ textAlign: 'center', padding: '6px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>{r.prov}</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>MS Ford: {r.ms}%</div>
        </div>)}
      </div>
    </Card>

    <SubTab tabs={[{ id: 'NACIONAL', label: pn('NACIONAL') }, { id: 'ZONA ORGU', label: pn('ZONA ORGU') }, ...PROVS.map(p => ({ id: p, label: pn(p) }))]} active={scope} onChange={setScope} />

{/* BBC */}
    {(() => {
      const pkMap: Record<string,string> = { 'expedition': 'SUV  80 plus expedition', 'bronco': '', 'explorer_plat': 'SUV  80 plus explorer' }
      const fmMap: Record<string,string> = { 'expedition': 'Expedition', 'bronco': 'Bronco', 'explorer_plat': 'Explorer Platinum' }
      const fpMap: Record<string,number> = { 'expedition': 129990, 'bronco': 119990, 'explorer_plat': 94990 }
      const pk = pkMap[sub] || ''
      if (!pk) return null
      const prices = (d.precios_competidores?.[pk] || []) as any[]
      const fordModels = [{ name: fmMap[sub], price: fpMap[sub], vol: fordEntry?.v26 || 0 }]
      const _pcB=[...new Set(prices.filter((p:any)=>p.precio!=null).map((p:any)=>(p.marca||'').toUpperCase()).filter(Boolean))];const _src=['FORD',..._pcB.filter(b=>b!=='FORD')].map(brand=>{const fb=filteredBrands.find((x:any)=>x.brand===brand);if(fb)return fb;const _r=(rows.find((r:any)=>r.year==='2026')||{}) as any;return{brand,v26:(_r[brand] as number)||0,v25:0,v24:0}}).filter((b:any)=>b.v26>0||b.brand==='FORD')
      const bbcBrands = _src.map(b => {
        // Ford uses general precios path
        const bPrices = prices.filter((p: any) => p.marca?.toUpperCase() === b.brand)
        const models = bPrices.filter((p: any) => p.precio).map((p: any) => {
          const trimKey = `${p.modelo} ${p.trim || ''}`.trim()
          const price = typeof p.precio === 'number' ? p.precio : parseFloat(String(p.precio).replace(/[^0-9.]/g, '')) || 0
          const row = rows.find((r: any) => r.year === '2026') || {} as any
          const others = bPrices.filter((x:any) => x.modelo === p.modelo && x.trim !== p.trim).map((x:any) => x.trim || '')
          const computedVol = bbcVol(row, b.brand, trimKey, others)
          return { name: trimKey, price, vol: (p.vol_override?.[scope] != null ? p.vol_override[scope] : computedVol) }
        })
        const modVol = models.reduce((s: number, m: any) => s + (m.vol || 0), 0); return { brand: shortName(b.brand), models, totalVol: modVol > 0 ? modVol : (b.v26 || 0), ms: 0, color: brandColor(b.brand) }
      }).filter(b => b.models.some(m => m.price > 0) || b.brand === 'FORD')
      // Brands with volume but no price — place at range average with negative price flag
      const allPricesInBBC = bbcBrands.flatMap(b => b.models.filter(m => m.price > 0).map(m => m.price))
      const avgPrice = allPricesInBBC.length ? allPricesInBBC.reduce((s, p) => s + p, 0) / allPricesInBBC.length : 0
      bbcBrands.forEach(b => { b.models.forEach(m => { if (m.price === 0 && m.vol > 0 && avgPrice > 0) m.price = -avgPrice }) })
      // Add fallback bubble for brands with volume but no matching price trims
      bbcBrands.forEach(b => {
        const matchedVol = b.models.reduce((s, m) => s + m.vol, 0)
        if (matchedVol === 0 && b.models.some(m => m.price > 0) && b.totalVol > 0) {
          // Has price entry but no vol matched — use totalVol on first model
          b.models[0].vol = b.models[0].vol || b.totalVol
        }
      })
      const totalSeg = bbcBrands.reduce((s, x) => s + x.totalVol, 0)
      bbcBrands.forEach(b => { b.ms = totalSeg ? (b.totalVol / totalSeg * 100) : 0 })
      bbcBrands.sort((a, b) => a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol)
      return <BBC brands={bbcBrands} scopeLabel={scopeLabel} />
    })()}

    <Card s={{ marginBottom: 16 }}>
      <Lbl>Top marcas · {subLabel} · {scopeLabel} · YTD 2026 vs YTD 2025</Lbl>
      {top10.length === 0 && <div style={{ padding: '24px 16px', textAlign: 'center', color: C.mut, fontSize: 13 }}>No hay matriculación al 2026 YTD en este segmento</div>}
      {top10.map((b, i) => <RankBar key={b.brand + scope + sub} rank={i + 1} name={b.brand} val={b.v26} max={maxV} ford={b.brand === 'FORD'} v25={b.v25} models={getModelNames(b.brand).map(m => ({ n: b.brand + ' · ' + m, v: b.v26 }))} />)}
      {!fordIn && fordEntry && fordEntry.v26 > 0 && <>
        <div style={{ borderTop: `2px dashed ${C.brd}`, margin: '14px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', top: -10, left: 16, background: C.w, padding: '0 8px', fontSize: 10, fontWeight: 700, color: C.ac }}>FORD · #{fordPos}</span>
        </div>
        <RankBar rank={fordPos} name="FORD" val={fordEntry.v26} max={maxV} ford v25={fordEntry.v25} models={getModelNames('FORD').map(m => ({ n: 'FORD · ' + m, v: fordEntry.v26 }))} />
      </>}
    </Card>

    {/* BBC */}
  </>
}


function T10({ d }: { d: any }) {
  const [sub, setSub] = useState('xl')
  const [scope, setScope] = useState('NACIONAL')
  const nacTM = d.pick_diesel_tm?.NACIONAL || []
  const nacTA = d.pick_diesel_ta?.NACIONAL || []
  const pmTM = d.pick_diesel_tm?.prov_marcas || {}
  const pmTA = d.pick_diesel_ta?.prov_marcas || {}
  const filtersTM = d.model_filters?.pu_diesel_ranger_xl || {}
  const filtersTA = d.model_filters?.pu_diesel_ranger_xlt || {}
  const bCol = (b: string) => brandColor(b)

  const activeNac = sub === 'xl' ? nacTM : nacTA
  const activePM = sub === 'xl' ? pmTM : pmTA
  const activeFilters = sub === 'xl' ? filtersTM : filtersTA

  const getRawRows = () => {
    if (scope === 'NACIONAL') return activeNac
    if (scope === 'ZONA ORGU') {
      const allPD = PROVS.map(p => activePM[p] || [])
      if (!allPD.length || !allPD[0].length) return activeNac
      return ['2024', '2025', '2026'].map(yr => {
        const m: any = { year: yr }
        allPD.forEach(pd => { const row = pd.find((r: any) => r.year === yr) || {}; Object.entries(row).forEach(([k, v]) => { if (k !== 'year') m[k] = (m[k] || 0) + ((v as number) || 0) }) })
        Object.keys(m).forEach(k => { if (k !== 'year' && m[k] === 0) m[k] = null })
        return m
      })
    }
    return activePM[scope] || []
  }

  const rows = getRawRows()

  const getFilteredTotal = (brand: string, yr: string) => {
    const terms = activeFilters[brand] || []
    if (!terms.length) return 0
    const row = rows.find((r: any) => r.year === yr) || {} as any
    let total = 0
    Object.entries(row).forEach(([k, v]) => {
      if (k === 'year' || k === brand) return
      if (scope !== 'NACIONAL' && k.includes(' . ') && k.startsWith(brand + ' . ')) {
        if (terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      } else if (!k.includes(' . ')) {
        const isBrandKey = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' CD ') && !k.includes(' 5P') && !k.includes(' TD ')
        if (!isBrandKey && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      }
    })
    return total
  }

  const filteredBrands = useMemo(() => {
    return Object.keys(activeFilters).filter(b => activeFilters[b]?.length > 0)
      .map(b => ({ brand: b, v26: getFilteredTotal(b, '2026'), v25: getFilteredTotal(b, '2025') }))
      .filter(x => x.v26 > 0).sort((a, b) => b.v26 - a.v26)
  }, [scope, rows, sub])

  const top10 = filteredBrands.slice(0, 10)
  const maxV = Math.max(...top10.map(b => b.v26), 1)
  const fordEntry = filteredBrands.find(b => b.brand === 'FORD')
  const fordIn = top10.some(b => b.brand === 'FORD')
  const fordPos = filteredBrands.findIndex(b => b.brand === 'FORD') + 1
  const displayNamesXL: Record<string,string> = { 'FORD': 'Ranger XL', 'CHEVROLET': 'Colorado LT', 'TOYOTA': 'Hilux 2.4 TM', 'MAZDA': 'BT-50 TM', 'NISSAN': 'Frontier', 'KIA': 'Tasman TM' }
  const displayNamesXLT: Record<string,string> = { 'FORD': 'Ranger XLT', 'CHEVROLET': 'Colorado', 'TOYOTA': 'Hilux 2.8 TA', 'MAZDA': 'BT-50 TA', 'NISSAN': 'Frontier', 'KIA': 'Tasman TA', 'ISUZU': 'Pickup RBD Plus', 'MITSUBISHI': 'Triton GLS' }
  const displayNames = sub === 'xl' ? displayNamesXL : displayNamesXLT
  const getModelNames = (brand: string) => {
    const dn = displayNames[brand]
    return dn ? [dn] : []
  }

  // Province chart with filtered totals
  const getProvFilteredTotal = (p: string, yr: string) => {
    const fp = activePM[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    let total = 0
    Object.keys(activeFilters).forEach(brand => {
      const terms = activeFilters[brand] || []
      if (!terms.length) return
      Object.entries(row).forEach(([k, v]) => {
        if (k === 'year' || k === brand) return
        if (k.startsWith(brand + ' . ') && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      })
    })
    return total
  }
  const getProvFordTotal = (p: string, yr: string) => {
    const terms = activeFilters['FORD'] || []
    if (!terms.length) return 0
    const fp = activePM[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    let total = 0; const covered = new Set<string>()
    Object.entries(row).forEach(([k, v]) => {
      if (!v || !k.toUpperCase().startsWith('FORD . ')) return
      const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()))
      if (mt.length) { total += ((v as number) || 0); mt.forEach(t => covered.add(t.toUpperCase())) }
    })
    Object.entries(row).forEach(([k, v]) => {
      if (!v || k === 'year' || k === 'FORD' || k.includes(' . ')) return
      const isBrandOnly = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' 5P') && !k.includes(' TD ')
      if (!isBrandOnly) {
        const mt = terms.filter((t: string) => k.toUpperCase().includes(t.toUpperCase()) && !covered.has(t.toUpperCase()))
        if (mt.length) total += ((v as number) || 0)
      }
    })
    if (total === 0 && (row['FORD'] as number) > 0) total = (row['FORD'] as number) || 0
    return total
  }
  const provChartData = PROVS.map(p => {
    const v26 = getProvFilteredTotal(p, '2026')
    const v25 = getProvFilteredTotal(p, '2025')
    const f26 = getProvFordTotal(p, '2026')
    const pct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : '0'
    const ms = v26 ? (f26 / v26 * 100).toFixed(1) : '0'
    return { prov: pn(p), '2025 YTD': v25, '2026 YTD': v26, 'Ford 2026': f26, delta: `${parseFloat(pct) >= 0 ? '+' : ''}${pct}%`, ms }
  })
  const PDL = (props: any) => { const { x, y, width, index } = props; if (!provChartData[index]) return null; const dd = provChartData[index].delta; return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight={600} fill={dd.startsWith('-') ? C.dn : C.up}>{dd}</text> }

  // Line chart
  const top5 = filteredBrands.slice(0, 5)
  const lineData = ['2024', '2025', '2026'].map(yr => {
    const obj: any = { year: yr + ' YTD' }
    top5.forEach(b => { obj[shortName(b.brand)] = getFilteredTotal(b.brand, yr) })
    if (!top5.some(b => b.brand === 'FORD') && fordEntry) obj['FORD'] = getFilteredTotal('FORD', yr)
    return obj
  })
  const lineKeys = [...top5.map(b => shortName(b.brand)), ...(!top5.some(b => b.brand === 'FORD') && fordEntry ? ['FORD'] : [])]
  const scopeLabel = scope === 'NACIONAL' ? 'Nacional' : scope === 'ZONA ORGU' ? 'Zona Orgu' : pn(scope)
  const subLabel = sub === 'xl' ? 'Ranger XL (TM)' : 'Ranger XLT (TA)'

  // Card values
  const xlV26 = (() => { const r = nacTM.find((x: any) => x.year === '2026') || {} as any; return r['FORD'] || 0 })()
  const xlV25 = (() => { const r = nacTM.find((x: any) => x.year === '2025') || {} as any; return r['FORD'] || 0 })()
  const xltV26 = (() => { const r = nacTA.find((x: any) => x.year === '2026') || {} as any; return r['FORD'] || 0 })()
  const xltV25 = (() => { const r = nacTA.find((x: any) => x.year === '2025') || {} as any; return r['FORD'] || 0 })()

  return <>
    <Hd tag="Pick Up Diesel 4x4" title="Análisis de marcas · Ranger XL y XLT" />

    <div style={gr(2)}>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src="/images/rangerxl.png" alt="Ranger XL" style={{ height: 70, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.txt }}>Ranger XL</div>
          <div style={{ fontSize: 12, color: C.ac, fontWeight: 600 }}>$53,990 · Diesel TM 4x4</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N(xlV26)}</div>
            <div style={{ fontSize: 10, color: C.sub }}>un. YTD</div>
          </div>
          <Dl a={xlV26} b={xlV25} />
        </div>
      </Card>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src="/images/rangerxlt.png" alt="Ranger XLT" style={{ height: 70, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.txt }}>Ranger XLT</div>
          <div style={{ fontSize: 12, color: C.ac, fontWeight: 600 }}>$67,990 · Diesel TA 4x4</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N(xltV26)}</div>
            <div style={{ fontSize: 10, color: C.sub }}>un. YTD</div>
          </div>
          <Dl a={xltV26} b={xltV25} />
        </div>
      </Card>
    </div>

    <SubTab tabs={[{ id: 'xl', label: 'Ranger XL (TM)' }, { id: 'xlt', label: 'Ranger XLT (TA)' }]} active={sub} onChange={(id) => { setSub(id); setScope('NACIONAL') }} />

    <Card s={{ marginBottom: 20 }}>
      <Lbl>PU Diesel · {subLabel} · Zona Orgu · YTD 2026 vs 2025</Lbl>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={provChartData} barSize={18} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
          <XAxis dataKey="prov" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: C.mut }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: any) => N(v)} contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="2025 YTD" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="2026 YTD" fill={C.ac} radius={[6, 6, 0, 0]} label={<PDL />} />
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div style={gr(4)}>
        {provChartData.map((r: any) => <div key={r.prov} style={{ textAlign: 'center', padding: '6px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>{r.prov}</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>MS Ford: {r.ms}%</div>
        </div>)}
      </div>
    </Card>

    <SubTab tabs={[{ id: 'NACIONAL', label: pn('NACIONAL') }, { id: 'ZONA ORGU', label: pn('ZONA ORGU') }, ...PROVS.map(p => ({ id: p, label: pn(p) }))]} active={scope} onChange={setScope} />

{/* BBC */}
    {(() => {
      const fm = sub === 'xl' ? 'Ranger XL' : 'Ranger XLT'
      const fp = sub === 'xl' ? 53990 : 67990
      const prices = (d.precios_competidores?.['Pick up TM'] || []) as any[]
      const fordModels = [{ name: fm, price: fp, vol: fordEntry?.v26 || 0 }]
      const _pcB=[...new Set(prices.filter((p:any)=>p.precio!=null).map((p:any)=>(p.marca||'').toUpperCase()).filter(Boolean))];const _src=['FORD',..._pcB.filter(b=>b!=='FORD')].map(brand=>{const fb=filteredBrands.find((x:any)=>x.brand===brand);if(fb)return fb;const _r=(rows.find((r:any)=>r.year==='2026')||{}) as any;return{brand,v26:(_r[brand] as number)||0,v25:0,v24:0}}).filter((b:any)=>b.v26>0||b.brand==='FORD')
      const bbcBrands = _src.map(b => {
        // Ford uses general precios path
        const bPrices = prices.filter((p: any) => p.marca?.toUpperCase() === b.brand)
        const models = bPrices.filter((p: any) => p.precio).map((p: any) => {
          const trimKey = `${p.modelo} ${p.trim || ''}`.trim()
          const price = typeof p.precio === 'number' ? p.precio : parseFloat(String(p.precio).replace(/[^0-9.]/g, '')) || 0
          const row = rows.find((r: any) => r.year === '2026') || {} as any
          const others = bPrices.filter((x:any) => x.modelo === p.modelo && x.trim !== p.trim).map((x:any) => x.trim || '')
          const computedVol = bbcVol(row, b.brand, trimKey, others)
          return { name: trimKey, price, vol: (p.vol_override?.[scope] != null ? p.vol_override[scope] : computedVol) }
        })
        const modVol = models.reduce((s: number, m: any) => s + (m.vol || 0), 0); return { brand: shortName(b.brand), models, totalVol: modVol > 0 ? modVol : (b.v26 || 0), ms: 0, color: brandColor(b.brand) }
      }).filter(b => b.models.some(m => m.price > 0) || b.brand === 'FORD')
      // Brands with volume but no price — place at range average with negative price flag
      const allPricesInBBC = bbcBrands.flatMap(b => b.models.filter(m => m.price > 0).map(m => m.price))
      const avgPrice = allPricesInBBC.length ? allPricesInBBC.reduce((s, p) => s + p, 0) / allPricesInBBC.length : 0
      bbcBrands.forEach(b => { b.models.forEach(m => { if (m.price === 0 && m.vol > 0 && avgPrice > 0) m.price = -avgPrice }) })
      // Add fallback bubble for brands with volume but no matching price trims
      bbcBrands.forEach(b => {
        const matchedVol = b.models.reduce((s, m) => s + m.vol, 0)
        if (matchedVol === 0 && b.models.some(m => m.price > 0) && b.totalVol > 0) {
          // Has price entry but no vol matched — use totalVol on first model
          b.models[0].vol = b.models[0].vol || b.totalVol
        }
      })
      const totalSeg = bbcBrands.reduce((s, x) => s + x.totalVol, 0)
      bbcBrands.forEach(b => { b.ms = totalSeg ? (b.totalVol / totalSeg * 100) : 0 })
      bbcBrands.sort((a, b) => a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol)
      return <BBC brands={bbcBrands} scopeLabel={scopeLabel} />
    })()}

    <Card s={{ marginBottom: 16 }}>
      <Lbl>Top marcas · {subLabel} · {scopeLabel} · YTD 2026 vs YTD 2025</Lbl>
      {top10.length === 0 && <div style={{ padding: '24px 16px', textAlign: 'center', color: C.mut, fontSize: 13 }}>No hay matriculación al 2026 YTD en este segmento</div>}
      {top10.map((b, i) => <RankBar key={b.brand + scope + sub} rank={i + 1} name={b.brand} val={b.v26} max={maxV} ford={b.brand === 'FORD'} v25={b.v25} models={getModelNames(b.brand).map(m => ({ n: b.brand + ' · ' + m, v: b.v26 }))} />)}
      {!fordIn && fordEntry && fordEntry.v26 > 0 && <>
        <div style={{ borderTop: `2px dashed ${C.brd}`, margin: '14px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', top: -10, left: 16, background: C.w, padding: '0 8px', fontSize: 10, fontWeight: 700, color: C.ac }}>FORD · #{fordPos}</span>
        </div>
        <RankBar rank={fordPos} name="FORD" val={fordEntry.v26} max={maxV} ford v25={fordEntry.v25} models={getModelNames('FORD').map(m => ({ n: 'FORD · ' + m, v: fordEntry.v26 }))} />
      </>}
    </Card>

    {/* BBC */}

    <Ins items={[...(d.insights?.['T10_ranger_xl'] || [])]}/>
  </>
}

function T11({ d }: { d: any }) {
  const [sub, setSub] = useState('xlt')
  const [scope, setScope] = useState('NACIONAL')
  const nacRows = d.pick_fullsize?.NACIONAL || []
  const provMarcas = d.pick_fullsize?.prov_marcas || {}
  const filtersAll = d.model_filters?.pu_fullsize_all || {}
  const bCol = (b: string) => brandColor(b)

  const activeFilters = filtersAll

  const getRawRows = () => {
    if (scope === 'NACIONAL') return nacRows
    if (scope === 'ZONA ORGU') {
      const allPD = PROVS.map(p => provMarcas[p] || [])
      if (!allPD.length || !allPD[0].length) return nacRows
      return ['2024', '2025', '2026'].map(yr => {
        const m: any = { year: yr }
        allPD.forEach(pd => { const row = pd.find((r: any) => r.year === yr) || {}; Object.entries(row).forEach(([k, v]) => { if (k !== 'year') m[k] = (m[k] || 0) + ((v as number) || 0) }) })
        Object.keys(m).forEach(k => { if (k !== 'year' && m[k] === 0) m[k] = null })
        return m
      })
    }
    return provMarcas[scope] || []
  }

  const rows = getRawRows()

  const getFilteredTotal = (brand: string, yr: string) => {
    const terms = activeFilters[brand] || []
    if (!terms.length) return 0
    const row = rows.find((r: any) => r.year === yr) || {} as any
    let total = 0
    if (scope === 'NACIONAL') {
      Object.entries(row).forEach(([k, v]) => {
        if (k === 'year' || k === brand || k.includes(' . ')) return
        const isBrandKey = k === k.toUpperCase() && k.length < 20 && !k.includes(' AC ') && !k.includes(' CD ') && !k.includes(' 5P') && !k.includes(' TD ')
        if (!isBrandKey && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
      })
    } else {
      const matched: string[] = []
      Object.entries(row).forEach(([k]) => {
        if (k === 'year' || k === brand) return
        if (k.startsWith(brand + ' . ') && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) matched.push(k)
      })
      matched.forEach(k => {
        const isSubtotal = matched.some(other => other !== k && other.startsWith(k + ' . '))
        // Skip double-prefixed subtotals like "BRAND . BRAND . MODEL"
        const parts = k.split(' . ')
        const isDoublePrefixed = parts.length >= 3 && parts[0] === parts[1]
        if (!isSubtotal && !isDoublePrefixed) total += ((row[k] as number) || 0)
      })
    }
    return total
  }

  const filteredBrands = useMemo(() => {
    return Object.keys(activeFilters).filter(b => activeFilters[b]?.length > 0)
      .map(b => ({ brand: b, v26: getFilteredTotal(b, '2026'), v25: getFilteredTotal(b, '2025') }))
      .filter(x => x.v26 > 0).sort((a, b) => b.v26 - a.v26)
  }, [scope, rows])

  const top10 = filteredBrands.slice(0, 10)
  const maxV = Math.max(...top10.map(b => b.v26), 1)
  const fordEntry = filteredBrands.find(b => b.brand === 'FORD')
  const fordIn = top10.some(b => b.brand === 'FORD')
  const fordPos = filteredBrands.findIndex(b => b.brand === 'FORD') + 1

  const displayNamesXLT: Record<string,string> = { 'FORD': 'F-150 XLT', 'RAM': 'RAM 1500' }
  const displayNamesLP: Record<string,string> = { 'FORD': 'F-150 Lariat + Platinum', 'CHEVROLET': 'Silverado', 'JEEP': 'Gladiator', 'TOYOTA': 'Tundra', 'GMC': 'Sierra' }
  const displayNames = { ...displayNamesXLT, ...displayNamesLP }
  const getModelNames = (brand: string) => {
    const dn = displayNames[brand]
    return dn ? [dn] : []
  }

  // Province chart with filtered totals
  const getProvFilteredTotal = (p: string, yr: string) => {
    const fp = provMarcas[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    let total = 0
    Object.keys(activeFilters).forEach(brand => {
      const terms = activeFilters[brand] || []
      if (!terms.length) return
      // Find deepest matching keys only (with specs like AC, CD) to avoid double-counting subtotals
      const matched: string[] = []
      Object.entries(row).forEach(([k, v]) => {
        if (k === 'year' || k === brand) return
        if (k.startsWith(brand + ' . ') && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) matched.push(k)
      })
      // For each matched key, only add if no other matched key is a child of it
      matched.forEach(k => {
        const isSubtotal = matched.some(other => other !== k && other.startsWith(k + ' . '))
        // Skip double-prefixed subtotals like "BRAND . BRAND . MODEL"
        const parts = k.split(' . ')
        const isDoublePrefixed = parts.length >= 3 && parts[0] === parts[1]
        if (!isSubtotal && !isDoublePrefixed) total += ((row[k] as number) || 0)
      })
    })
    return total
  }
  const getProvFordTotal = (p: string, yr: string) => {
    const terms = activeFilters['FORD'] || []
    if (!terms.length) return 0
    const fp = provMarcas[p] || []
    const row = fp.find((x: any) => x.year === yr) || {} as any
    const matched: string[] = []
    Object.entries(row).forEach(([k, v]) => {
      if (k.startsWith('FORD . ') && terms.some((t: string) => k.toUpperCase().includes(t.toUpperCase()))) matched.push(k)
    })
    let total = 0
    matched.forEach(k => {
      const isSubtotal = matched.some(other => other !== k && other.startsWith(k + ' . '))
      const parts = k.split(' . ')
      const isDoublePrefixed = parts.length >= 3 && parts[0] === parts[1]
      if (!isSubtotal && !isDoublePrefixed) total += ((row[k] as number) || 0)
    })
    if (total === 0 && (row['FORD'] as number) > 0) total = (row['FORD'] as number) || 0
    return total
  }
  const provChartData = PROVS.map(p => {
    const v26 = getProvFilteredTotal(p, '2026')
    const v25 = getProvFilteredTotal(p, '2025')
    const f26 = getProvFordTotal(p, '2026')
    const pct = v25 ? ((v26 - v25) / v25 * 100).toFixed(1) : '0'
    const ms = v26 ? (f26 / v26 * 100).toFixed(1) : '0'
    return { prov: pn(p), '2025 YTD': v25, '2026 YTD': v26, 'Ford 2026': f26, delta: `${parseFloat(pct) >= 0 ? '+' : ''}${pct}%`, ms }
  })
  const PDL = (props: any) => { const { x, y, width, index } = props; if (!provChartData[index]) return null; const dd = provChartData[index].delta; return <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight={600} fill={dd.startsWith('-') ? C.dn : C.up}>{dd}</text> }

  // Line chart
  const top5 = filteredBrands.slice(0, 5)
  const lineData = ['2024', '2025', '2026'].map(yr => {
    const obj: any = { year: yr + ' YTD' }
    top5.forEach(b => { obj[shortName(b.brand)] = getFilteredTotal(b.brand, yr) })
    if (!top5.some(b => b.brand === 'FORD') && fordEntry) obj['FORD'] = getFilteredTotal('FORD', yr)
    return obj
  })
  const lineKeys = [...top5.map(b => shortName(b.brand)), ...(!top5.some(b => b.brand === 'FORD') && fordEntry ? ['FORD'] : [])]
  const scopeLabel = scope === 'NACIONAL' ? 'Nacional' : scope === 'ZONA ORGU' ? 'Zona Orgu' : pn(scope)
  const subLabel = 'F-150 XLT · Lariat · Platinum vs Competencia'

  // Card values
  const xltV26 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2026')||{} as any; Object.entries(r).forEach(([k,v])=>{ if(k!=='year'&&k!=='FORD'&&!' . '.includes(k)&&(k.toUpperCase().includes('F150 XLT')||k.toUpperCase().includes('F-150 XLT'))&&v) t+=((v as number)||0) }); return t })()
  const xltV25 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2025')||{} as any; Object.entries(r).forEach(([k,v])=>{ if(k!=='year'&&k!=='FORD'&&!k.includes(' . ')&&(k.toUpperCase().includes('F150 XLT')||k.toUpperCase().includes('F-150 XLT'))&&v) t+=((v as number)||0) }); return t })()
  const lpV26 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2026')||{} as any; const terms=['F150 LARIAT','F150 PLATINUM','F-150 LARIAT','F-150 PLATINUM']; Object.entries(r).forEach(([k,v])=>{ if(k!=='year'&&k!=='FORD'&&!k.includes(' . ')&&terms.some(tt=>k.toUpperCase().includes(tt.toUpperCase()))&&v) t+=((v as number)||0) }); return t })()
  const lpV25 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2025')||{} as any; const terms=['F150 LARIAT','F150 PLATINUM','F-150 LARIAT','F-150 PLATINUM']; Object.entries(r).forEach(([k,v])=>{ if(k!=='year'&&k!=='FORD'&&!k.includes(' . ')&&terms.some(tt=>k.toUpperCase().includes(tt.toUpperCase()))&&v) t+=((v as number)||0) }); return t })()
  const lariatV26 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2026')||{} as any; const terms=['F150 LARIAT','F-150 LARIAT']; Object.entries(r).forEach(([k,v]:any)=>{ if(k!=='year'&&k!=='FORD'&&!k.includes(' . ')&&terms.some((tt:any)=>k.toUpperCase().includes(tt.toUpperCase()))&&v) t+=((v as number)||0) }); return t })()
  const lariatV25 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2025')||{} as any; const terms=['F150 LARIAT','F-150 LARIAT']; Object.entries(r).forEach(([k,v]:any)=>{ if(k!=='year'&&k!=='FORD'&&!k.includes(' . ')&&terms.some((tt:any)=>k.toUpperCase().includes(tt.toUpperCase()))&&v) t+=((v as number)||0) }); return t })()
  const platV26 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2026')||{} as any; const terms=['F150 PLATINUM','F-150 PLATINUM']; Object.entries(r).forEach(([k,v]:any)=>{ if(k!=='year'&&k!=='FORD'&&!k.includes(' . ')&&terms.some((tt:any)=>k.toUpperCase().includes(tt.toUpperCase()))&&v) t+=((v as number)||0) }); return t })()
  const platV25 = (() => { let t=0; const r=nacRows.find((x:any)=>x.year==='2025')||{} as any; const terms=['F150 PLATINUM','F-150 PLATINUM']; Object.entries(r).forEach(([k,v]:any)=>{ if(k!=='year'&&k!=='FORD'&&!k.includes(' . ')&&terms.some((tt:any)=>k.toUpperCase().includes(tt.toUpperCase()))&&v) t+=((v as number)||0) }); return t })()
  const allV26 = xltV26 + lpV26
  const allV25 = xltV25 + lpV25

  return <>
    <Hd tag="Pick Up Full Size" title="Análisis de marcas · F-150" />
    <Ins items={[...(d.insights?.['T11_fullsize'] || [])]} />

    <div style={gr(3)}>
    <Card s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src="/images/f150xlt.png" alt="F-150 XLT" style={{ height: 70, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.txt }}>F-150 XLT</div>
          <div style={{ fontSize: 12, color: C.ac, fontWeight: 600 }}>${N((d.ford_cards?.['T11_ranger_xlt'] as any)?.price || 75990)} · Gasolina</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N((d.ford_cards?.['T11_ranger_xlt'] as any)?.v26 ?? xltV26)}</div>
            <div style={{ fontSize: 10, color: C.sub }}>un. YTD</div>
          </div>
          <Dl a={(d.ford_cards?.['T11_ranger_xlt'] as any)?.v26 ?? xltV26} b={(d.ford_cards?.['T11_ranger_xlt'] as any)?.v25 ?? xltV25} />
        </div>
      </Card>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src="/images/f150lariat.png" alt="F-150 Lariat" style={{ height: 70, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.txt }}>F-150 Lariat</div>
          <div style={{ fontSize: 12, color: C.ac, fontWeight: 600 }}>${N((d.ford_cards?.['T11_lariat'] as any)?.price || 89990)} · Gasolina</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N((d.ford_cards?.['T11_lariat'] as any)?.v26 ?? lariatV26)}</div>
            <div style={{ fontSize: 10, color: C.sub }}>un. YTD</div>
          </div>
          <Dl a={(d.ford_cards?.['T11_lariat'] as any)?.v26 ?? lariatV26} b={(d.ford_cards?.['T11_lariat'] as any)?.v25 ?? lariatV25} />
        </div>
      </Card>
      <Card s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px' }}>
        <img src="/images/f150platinum.png" alt="F-150 Platinum" style={{ height: 70, objectFit: 'contain', flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.txt }}>F-150 Platinum</div>
          <div style={{ fontSize: 12, color: C.ac, fontWeight: 600 }}>${N((d.ford_cards?.['T11_platinum'] as any)?.price || 99990)} · Gasolina</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.navy, lineHeight: 1 }}>{N((d.ford_cards?.['T11_platinum'] as any)?.v26 ?? platV26)}</div>
            <div style={{ fontSize: 10, color: C.sub }}>un. YTD</div>
          </div>
          <Dl a={(d.ford_cards?.['T11_platinum'] as any)?.v26 ?? platV26} b={(d.ford_cards?.['T11_platinum'] as any)?.v25 ?? platV25} />
        </div>
      </Card>
    </div>

    

    <Card s={{ marginBottom: 20 }}>
      <Lbl>Full Size · {subLabel} · Zona Orgu · YTD 2026 vs 2025</Lbl>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={provChartData} barSize={18} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
          <XAxis dataKey="prov" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: C.mut }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: any) => N(v)} contentStyle={{ borderRadius: 12 }} /><Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="2025 YTD" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="2026 YTD" fill={C.ac} radius={[6, 6, 0, 0]} label={<PDL />} />
          <Bar dataKey="Ford 2026" fill={C.navy} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      <div style={gr(4)}>
        {provChartData.map((r: any) => <div key={r.prov} style={{ textAlign: 'center', padding: '6px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>{r.prov}</div>
          <div style={{ fontSize: 11, color: C.ac, fontWeight: 600 }}>MS Ford: {r.ms}%</div>
        </div>)}
      </div>
    </Card>

    <SubTab tabs={[{ id: 'NACIONAL', label: pn('NACIONAL') }, { id: 'ZONA ORGU', label: pn('ZONA ORGU') }, ...PROVS.map(p => ({ id: p, label: pn(p) }))]} active={scope} onChange={setScope} />

{/* BBC */}
    {(() => {
      const prices = (d.precios_competidores?.['Full size Pick up'] || []) as any[]
      const fordModels = [
        { name: 'F-150 XLT', price: 75990, vol: xltV26 },
        { name: 'F-150 Lariat', price: 89990, vol: lariatV26 },
        { name: 'F-150 Platinum', price: 99990, vol: platV26 },
      ]
      const _pcB=[...new Set(prices.filter((p:any)=>p.precio!=null).map((p:any)=>(p.marca||'').toUpperCase()).filter(Boolean))];const _src=['FORD',..._pcB.filter(b=>b!=='FORD')].map(brand=>{const fb=filteredBrands.find((x:any)=>x.brand===brand);if(fb)return fb;const _r=(rows.find((r:any)=>r.year==='2026')||{}) as any;return{brand,v26:(_r[brand] as number)||0,v25:0,v24:0}}).filter((b:any)=>b.v26>0||b.brand==='FORD')
      const bbcBrands = _src.map(b => {
        // Ford uses general precios path
        const bPrices = prices.filter((p: any) => p.marca?.toUpperCase() === b.brand)
        const models = bPrices.filter((p: any) => p.precio).map((p: any) => {
          const trimKey = `${p.modelo} ${p.trim || ''}`.trim()
          const price = typeof p.precio === 'number' ? p.precio : parseFloat(String(p.precio).replace(/[^0-9.]/g, '')) || 0
          const row = rows.find((r: any) => r.year === '2026') || {} as any
          const others = bPrices.filter((x:any) => x.modelo === p.modelo && x.trim !== p.trim).map((x:any) => x.trim || '')
          const computedVol = bbcVol(row, b.brand, trimKey, others)
          return { name: trimKey, price, vol: (p.vol_override?.[scope] != null ? p.vol_override[scope] : computedVol) }
        })
        const modVol = models.reduce((s: number, m: any) => s + (m.vol || 0), 0); return { brand: shortName(b.brand), models, totalVol: modVol > 0 ? modVol : (b.v26 || 0), ms: 0, color: brandColor(b.brand) }
      }).filter(b => b.models.some(m => m.price > 0) || b.brand === 'FORD')
      // Brands with volume but no price — place at range average with negative price flag
      const allPricesInBBC = bbcBrands.flatMap(b => b.models.filter(m => m.price > 0).map(m => m.price))
      const avgPrice = allPricesInBBC.length ? allPricesInBBC.reduce((s, p) => s + p, 0) / allPricesInBBC.length : 0
      bbcBrands.forEach(b => { b.models.forEach(m => { if (m.price === 0 && m.vol > 0 && avgPrice > 0) m.price = -avgPrice }) })
      // Add fallback bubble for brands with volume but no matching price trims
      bbcBrands.forEach(b => {
        const matchedVol = b.models.reduce((s, m) => s + m.vol, 0)
        if (matchedVol === 0 && b.models.some(m => m.price > 0) && b.totalVol > 0) {
          // Has price entry but no vol matched — use totalVol on first model
          b.models[0].vol = b.models[0].vol || b.totalVol
        }
      })
      const totalSeg = bbcBrands.reduce((s, x) => s + x.totalVol, 0)
      bbcBrands.forEach(b => { b.ms = totalSeg ? (b.totalVol / totalSeg * 100) : 0 })
      bbcBrands.sort((a, b) => a.brand === 'FORD' ? -1 : b.brand === 'FORD' ? 1 : b.totalVol - a.totalVol)
      return <BBC brands={bbcBrands} scopeLabel={scopeLabel} />
    })()}

    <Card s={{ marginBottom: 16 }}>
      <Lbl>Top marcas · {subLabel} · {scopeLabel} · YTD 2026 vs YTD 2025</Lbl>
      {top10.length === 0 && <div style={{ padding: '24px 16px', textAlign: 'center', color: C.mut, fontSize: 13 }}>No hay matriculación al 2026 YTD en este segmento</div>}
      {top10.map((b, i) => <RankBar key={b.brand + scope + sub} rank={i + 1} name={b.brand} val={b.v26} max={maxV} ford={b.brand === 'FORD'} v25={b.v25} models={getModelNames(b.brand).map(m => ({ n: b.brand + ' · ' + m, v: b.v26 }))} />)}
      {!fordIn && fordEntry && fordEntry.v26 > 0 && <>
        <div style={{ borderTop: `2px dashed ${C.brd}`, margin: '14px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', top: -10, left: 16, background: C.w, padding: '0 8px', fontSize: 10, fontWeight: 700, color: C.ac }}>FORD · #{fordPos}</span>
        </div>
        <RankBar rank={fordPos} name="FORD" val={fordEntry.v26} max={maxV} ford v25={fordEntry.v25} models={getModelNames('FORD').map(m => ({ n: 'FORD · ' + m, v: fordEntry.v26 }))} />
      </>}
    </Card>

    {/* BBC */}
  </>
}

function T12({ d }: { d: any }) {
  const ytdF = (d.ford_ytd || []) as any[]
  const fT = ytdF.find((r: any) => r.cat === 'Total general') || {} as any
  const mktT = (d.mercado_ytd || []).find((r: any) => r.cat === 'Total general') || {} as any
  const ms = mktT.ytd2026 ? ((fT.ytd2026 || 0) / mktT.ytd2026 * 100).toFixed(2) : '0'
  const growth = fT.ytd2025 ? ((fT.ytd2026 / fT.ytd2025 - 1) * 100).toFixed(1) : '0'
  const months = d.months_ytd || 5

  // Calculate each model from data
  const getVal = (section: string, yr: string, terms: string[]) => {
    const rows = d[section]?.NACIONAL || []
    const r = rows.find((x: any) => x.year === yr) || {} as any
    let total = 0
    Object.entries(r).forEach(([k, v]) => {
      if (k === 'year' || k === 'FORD' || k.includes(' . ')) return
      if (terms.some(t => k.toUpperCase().includes(t.toUpperCase()))) total += ((v as number) || 0)
    })
    return total
  }

  const suvs = [
    { name: 'New Territory', trim: 'Titanium · Titanium Plus', fuel: 'HEV', price: '$35,990', img: '/images/territory.png',
      v26: getVal('suv_25_40_fhev', '2026', ['TERRITORY TITANIUM']), v25: 0, segment: 'SUV HEV 25-40K', highlight: 'Motor del crecimiento Ford' },
    { name: 'Escape 1.5', trim: 'Titanium', fuel: 'Gasolina', price: '$35,990', img: '/images/escape15.png',
      v26: getVal('suv_25_40_gas', '2026', ['ESCAPE']), v25: getVal('suv_25_40_gas', '2025', ['ESCAPE']), segment: 'SUV Gas 25-40K', highlight: 'Inventario residual' },
    { name: 'Escape ST-Line', trim: 'ST-Line', fuel: 'HEV', price: '$46,990', img: '/images/escapestline.png',
      v26: getVal('suv_40_50', '2026', ['ESCAPE ST']), v25: getVal('suv_40_50', '2025', ['ESCAPE ST']), segment: 'SUV HEV 40-50K', highlight: 'Monitorear' },
    { name: 'Everest', trim: 'Active', fuel: 'Gasolina', price: '$69,990', img: '/images/everest.png',
      v26: getVal('suv_55_80', '2026', ['EVEREST']), v25: getVal('suv_55_80', '2025', ['EVEREST']), segment: 'SUV 55-80K', highlight: '#3 en su segmento' },
    { name: 'Explorer Active', trim: 'Active', fuel: 'Gasolina', price: '$79,990', img: '/images/exploreractive.png',
      v26: getVal('suv_60_80', '2026', ['EXPLORER ACTIVE']), v25: getVal('suv_60_80', '2025', ['EXPLORER ACTIVE']), segment: 'SUV 60-80K', highlight: 'Estable' },
    { name: 'Explorer Platinum', trim: 'Platinum', fuel: 'Gasolina', price: '$94,990', img: '/images/explorerplatinum.png',
      v26: getVal('suv_60_80', '2026', ['EXPLORER PLATINUM']), v25: getVal('suv_60_80', '2025', ['EXPLORER PLATINUM']), segment: 'SUV 60-80K', highlight: 'Premium' },
    { name: 'Bronco', trim: 'Wildtrak · Badlands', fuel: 'Gasolina', price: '$119,990', img: '/images/bronco.png',
      v26: getVal('suv_80plus', '2026', ['BRONCO']), v25: getVal('suv_80plus', '2025', ['BRONCO']), segment: 'SUV +80K', highlight: 'Sin unidades YTD' },
    { name: 'Expedition', trim: 'Platinum', fuel: 'Gasolina', price: '$129,990', img: '/images/expeditionplatinum.png',
      v26: getVal('suv_80plus', '2026', ['EXPEDITION']), v25: getVal('suv_80plus', '2025', ['EXPEDITION']), segment: 'SUV +80K', highlight: 'Premium estable' },
  ]
  const pickups = [
    { name: 'Ranger XL', trim: 'XL', fuel: 'Diesel TM 4x4', price: '$53,990', img: '/images/rangerxl.png',
      v26: (d.pick_diesel_tm?.NACIONAL?.find((r:any)=>r.year==='2026') || {})['FORD'] || 0,
      v25: (d.pick_diesel_tm?.NACIONAL?.find((r:any)=>r.year==='2025') || {})['FORD'] || 0, segment: 'Pickup Diesel TM', highlight: 'Mid Size manual' },
    { name: 'Ranger XLT', trim: 'XLT', fuel: 'Diesel TA 4x4', price: '$67,990', img: '/images/rangerxlt.png',
      v26: (d.pick_diesel_ta?.NACIONAL?.find((r:any)=>r.year==='2026') || {})['FORD'] || 0,
      v25: (d.pick_diesel_ta?.NACIONAL?.find((r:any)=>r.year==='2025') || {})['FORD'] || 0, segment: 'Pickup Diesel TA', highlight: 'Mid Size automática' },
    { name: 'F-150 XLT', trim: 'XLT', fuel: 'HEV', price: '$75,990', img: '/images/f150xlt.png',
      v26: getVal('pick_fullsize', '2026', ['F150 XLT', 'F-150 XLT']), v25: getVal('pick_fullsize', '2025', ['F150 XLT', 'F-150 XLT']), segment: 'Full Size', highlight: '#1 vs RAM' },
    { name: 'F-150 Lariat + Platinum', trim: 'Lariat · Platinum', fuel: 'HEV', price: '$85,990 – $95,990', img: '/images/f150lariat.png',
      v26: getVal('pick_fullsize', '2026', ['F150 LARIAT', 'F150 PLATINUM']), v25: getVal('pick_fullsize', '2025', ['F150 LARIAT', 'F150 PLATINUM']), segment: 'Full Size Premium', highlight: 'Dominio premium' },
    { name: 'F-150 Raptor', trim: 'Raptor', fuel: 'Gasolina', price: '$119,990', img: '/images/f150platinum.png',
      v26: getVal('pick_fullsize', '2026', ['F150 RAPTOR', 'F-150 RAPTOR']), v25: getVal('pick_fullsize', '2025', ['F150 RAPTOR', 'F-150 RAPTOR']), segment: 'Full Size', highlight: 'Performance' },
  ]

  return <>
    <Hd tag="Ford Portfolio Ecuador" title="Rendimiento Abril 2026 · Todos los modelos" />
    <Ins items={[...(d.insights?.['T12_portafolio'] || [])]} />

    <Card s={{ background: `linear-gradient(135deg, ${C.navy}, #1E3A5F)`, padding: '28px 32px', marginBottom: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#fff', lineHeight: 1 }}>{N(fT.ytd2026)}</div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>Unidades YTD</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#4ADE80', lineHeight: 1 }}>+{growth}%</div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>Crecimiento vs 2025</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 36, fontWeight: 700, color: C.sky, lineHeight: 1 }}>{ms}%</div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>Market Share</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#FBBF24', lineHeight: 1 }}>{N(fc(fT.ytd2026 || 0, months))}</div>
          <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>Forecast 2026</div>
        </div>
      </div>
    </Card>

    <Lbl>Nacional · SUVs · Ordenado por precio (menor a mayor)</Lbl>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 24 }}>
      {suvs.map((m, i) => {
        const u = m.v25 ? m.v26 >= m.v25 : m.v26 > 0
        return <Card key={m.name} s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px', borderLeft: m.v26 > 20 ? `4px solid ${C.ac}` : undefined }}>
          <img src={m.img} alt={m.name} style={{ height: 65, objectFit: 'contain', flexShrink: 0, width: 100 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.navy }}>{m.name}</div>
                <div style={{ fontSize: 11, color: C.sub }}>{m.trim} · {m.fuel}</div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.ac, flexShrink: 0 }}>{m.price}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: C.txt }}>{N(m.v26)}</span>
              <span style={{ fontSize: 11, color: C.sub }}>un. YTD</span>
              {m.v25 === 0 && m.v26 > 0 ? <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20, background: C.upB, color: C.up }}>NEW</span> : <Dl a={m.v26} b={m.v25} />}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
              <span style={{ fontSize: 10, color: C.mut, background: C.bg, padding: '2px 8px', borderRadius: 4 }}>{m.segment}</span>
              <span style={{ fontSize: 10, fontWeight: 600, color: u ? C.up : C.dn }}>{m.highlight}</span>
            </div>
          </div>
        </Card>
      })}
    </div>

    <Lbl>Nacional · Pickups · Ordenado por precio (menor a mayor)</Lbl>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 24 }}>
      {pickups.map((m, i) => {
        const u = m.v25 ? m.v26 >= m.v25 : m.v26 > 0
        return <Card key={m.name} s={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 20px', borderLeft: m.v26 > 20 ? `4px solid ${C.ac}` : undefined }}>
          <img src={m.img} alt={m.name} style={{ height: 65, objectFit: 'contain', flexShrink: 0, width: 100 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.navy }}>{m.name}</div>
                <div style={{ fontSize: 11, color: C.sub }}>{m.trim} · {m.fuel}</div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.ac, flexShrink: 0 }}>{m.price}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: C.txt }}>{N(m.v26)}</span>
              <span style={{ fontSize: 11, color: C.sub }}>un. YTD</span>
              <Dl a={m.v26} b={m.v25} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
              <span style={{ fontSize: 10, color: C.mut, background: C.bg, padding: '2px 8px', borderRadius: 4 }}>{m.segment}</span>
              <span style={{ fontSize: 10, fontWeight: 600, color: u ? C.up : C.dn }}>{m.highlight}</span>
            </div>
          </div>
        </Card>
      })}
    </div>

    <Card s={{ marginBottom: 20 }}>
      <Lbl>Ford por categoría · YTD comparable</Lbl>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead><tr style={{ borderBottom: `2px solid ${C.brd}` }}>
          {['Categoría', 'YTD 2025', 'YTD 2026', 'Variación', 'Forecast'].map((h, i) => <th key={h} style={{ padding: '10px 14px', textAlign: i === 0 ? 'left' : 'right', fontSize: 11, fontWeight: 600, color: C.mut }}>{h}</th>)}
        </tr></thead>
        <tbody>{ytdF.filter((r: any) => r.cat !== 'Total general').map((r: any) =>
          <tr key={r.cat} style={{ borderBottom: `1px solid ${C.bg}` }}>
            <td style={{ padding: '12px 14px', fontWeight: 600, color: C.txt }}>{cn(r.cat)}</td>
            <td style={{ padding: '12px 14px', textAlign: 'right', color: C.sub }}>{N(r.ytd2025)}</td>
            <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: C.navy }}>{N(r.ytd2026)}</td>
            <td style={{ padding: '12px 14px', textAlign: 'right' }}><Dl a={r.ytd2026} b={r.ytd2025} /></td>
            <td style={{ padding: '12px 14px', textAlign: 'right', color: C.ac, fontWeight: 600 }}>{N(fc(r.ytd2026 || 0, months))}</td>
          </tr>
        )}</tbody>
      </table>
    </Card>
  </>
}

