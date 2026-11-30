// Scènes synthétiques originales : une même géométrie rendue en « vue aérienne » ou en « carte topographique ».
// Signes simplifiés à but pédagogique — se référer au recueil officiel « Условные знаки для топографических карт ».
import { useId } from 'react'

type Pt = [number, number]
export type Feature =
  | { t: 'forest' | 'field' | 'lake' | 'marsh' | 'orchard' | 'meadow'; pts: Pt[] }
  | { t: 'river' | 'road' | 'rail' | 'track'; d: string; w?: number }
  | { t: 'power'; a: Pt; b: Pt }
  | { t: 'building'; r: [number, number, number, number] } // x y w h
  | { t: 'geod'; at: Pt }
  | { t: 'tree'; at: Pt }
  | { t: 'contours'; c: Pt; rx: number; ry: number; n: number }

export const W = 200, H = 140
const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const full = rect(0, 0, W, H)
const buildings = (x: number, y: number, cols: number, rows: number, s = 9, g = 7) => {
  const out: Feature[] = []
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.push({ t: 'building', r: [x + i * (s + g), y + j * (s + g), s, s * 0.8] })
  return out
}

export const SCENES: Record<string, Feature[]> = {
  // Objets isolés
  forest: [{ t: 'forest', pts: [[10, 15], [180, 8], [192, 120], [20, 132]] }],
  field: [{ t: 'field', pts: [[15, 15], [185, 20], [180, 125], [20, 120]] }],
  lake: [{ t: 'lake', pts: [[40, 30], [120, 18], [170, 50], [150, 110], [70, 120], [30, 80]] }],
  river: [{ t: 'river', d: 'M-5 30 C 50 10, 70 90, 110 70 S 170 40, 205 110', w: 12 }],
  road: [{ t: 'road', d: 'M-5 100 L 205 40' }],
  rail: [{ t: 'rail', d: 'M-5 70 L 205 70' }],
  village: [{ t: 'road', d: 'M-5 70 L 205 70' }, ...buildings(20, 40, 9, 1), ...buildings(28, 82, 8, 1)],
  marsh: [{ t: 'marsh', pts: [[20, 25], [90, 15], [180, 40], [170, 115], [60, 125], [15, 80]] }],
  orchard: [{ t: 'orchard', pts: rect(25, 20, 150, 100) }],
  power: [{ t: 'forest', pts: full }, { t: 'power', a: [-5, 120], b: [205, 20] }],
  geod: [{ t: 'meadow', pts: full }, { t: 'geod', at: [100, 70] }],
  hill: [{ t: 'contours', c: [100, 70], rx: 80, ry: 55, n: 5 }],
  tree: [{ t: 'meadow', pts: full }, { t: 'tree', at: [100, 70] }],

  // Scènes composées (association photo ↔ carte)
  s1: [
    { t: 'field', pts: [[0, 0], [90, 0], [70, 55], [0, 60]] }, { t: 'field', pts: [[120, 85], [200, 80], [200, 140], [130, 140]] },
    { t: 'river', d: 'M-5 20 C 40 30, 80 50, 100 75 S 150 120, 205 125', w: 11 }, { t: 'road', d: 'M-5 95 L 205 60' },
    ...buildings(140, 20, 3, 2, 8, 6),
  ],
  s2: [{ t: 'forest', pts: full }, { t: 'power', a: [-5, 30], b: [205, 110] }, { t: 'track', d: 'M100 -5 C 90 50, 120 90, 110 145' }],
  s3: [
    { t: 'field', pts: [[0, 0], [200, 0], [200, 45], [0, 50]] }, { t: 'orchard', pts: rect(120, 95, 75, 40) },
    { t: 'road', d: 'M-5 75 L 205 75' }, ...buildings(10, 55, 10, 1, 8, 10), ...buildings(14, 90, 5, 2, 8, 10),
  ],
  s4: [
    { t: 'forest', pts: [[0, 0], [70, 0], [50, 60], [0, 70]] }, { t: 'lake', pts: [[80, 20], [150, 15], [175, 55], [140, 85], [90, 75]] },
    { t: 'marsh', pts: [[60, 80], [140, 90], [150, 135], [40, 135]] }, { t: 'river', d: 'M170 50 C 185 70, 190 100, 205 130', w: 7 },
  ],
  s5: [
    { t: 'forest', pts: [[0, 0], [200, 0], [200, 55], [0, 55]] }, { t: 'forest', pts: [[0, 85], [200, 85], [200, 140], [0, 140]] },
    { t: 'rail', d: 'M-5 70 L 205 70' }, { t: 'road', d: 'M60 -5 L 140 145' }, { t: 'geod', at: [170, 110] },
  ],
}

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const pts = (p: Pt[]) => p.map((x) => x.join(',')).join(' ')
const bbox = (p: Pt[]) => { const xs = p.map((x) => x[0]), ys = p.map((x) => x[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } }
const lineDots = (a: Pt, b: Pt, step: number) => { const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); return Array.from({ length: n + 1 }, (_, i): Pt => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]) }

function Aerial({ f, uid, r }: { f: Feature[]; uid: string; r: () => number }) {
  const els: React.ReactNode[] = []
  f.forEach((x, i) => {
    const k = `${uid}${i}`
    switch (x.t) {
      case 'forest': case 'orchard': case 'marsh': case 'field': case 'lake': case 'meadow': {
        const b = bbox(x.pts)
        const clip = <clipPath id={k}><polygon points={pts(x.pts)} /></clipPath>
        if (x.t === 'forest') {
          const c = Array.from({ length: Math.round(((b.x1 - b.x0) * (b.y1 - b.y0)) / 22) }, () => [b.x0 + r() * (b.x1 - b.x0), b.y0 + r() * (b.y1 - b.y0), 2.2 + r() * 2.6, r()])
          els.push(<g key={k}>{clip}<polygon points={pts(x.pts)} fill="#22331f" /><g clipPath={`url(#${k})`}>{c.map(([cx, cy, rr, s], j) => <circle key={j} cx={cx} cy={cy} r={rr} fill={s > 0.5 ? '#3a5530' : '#2d4627'} />)}</g></g>)
        } else if (x.t === 'orchard') {
          const dots: Pt[] = []; for (let xx = b.x0 + 5; xx < b.x1; xx += 9) for (let yy = b.y0 + 5; yy < b.y1; yy += 9) dots.push([xx, yy])
          els.push(<g key={k}><polygon points={pts(x.pts)} fill="#7c8a55" />{dots.map(([cx, cy], j) => <circle key={j} cx={cx} cy={cy} r={2.8} fill="#34492a" />)}</g>)
        } else if (x.t === 'marsh') {
          const blobs = Array.from({ length: 40 }, () => [b.x0 + r() * (b.x1 - b.x0), b.y0 + r() * (b.y1 - b.y0), 3 + r() * 8, 2 + r() * 4])
          els.push(<g key={k}>{clip}<polygon points={pts(x.pts)} fill="#4b5536" /><g clipPath={`url(#${k})`}>{blobs.map(([cx, cy, rx, ry], j) => <ellipse key={j} cx={cx} cy={cy} rx={rx} ry={ry} fill={j % 3 ? '#2f3a28' : '#5d6a45'} />)}</g></g>)
        } else if (x.t === 'field') {
          const lines = Array.from({ length: Math.ceil((b.y1 - b.y0) / 4) + 20 }, (_, j) => b.y0 - 40 + j * 4)
          els.push(<g key={k}>{clip}<polygon points={pts(x.pts)} fill="#b8a774" /><g clipPath={`url(#${k})`} stroke="#9c8c5c" strokeWidth={1.2}>{lines.map((y, j) => <line key={j} x1={b.x0} y1={y} x2={b.x1} y2={y + 25} />)}</g></g>)
        } else if (x.t === 'lake') {
          els.push(<polygon key={k} points={pts(x.pts)} fill="#18242c" stroke="#56634a" strokeWidth={2.5} strokeLinejoin="round" />)
        } else els.push(<polygon key={k} points={pts(x.pts)} fill="#8b9867" />)
        break
      }
      case 'river': els.push(<g key={k} fill="none" strokeLinecap="round"><path d={x.d} stroke="#5e6a4a" strokeWidth={(x.w ?? 10) + 5} /><path d={x.d} stroke="#1b2830" strokeWidth={x.w ?? 10} /></g>); break
      case 'road': els.push(<path key={k} d={x.d} fill="none" stroke="#cdc6b2" strokeWidth={5} />); break
      case 'track': els.push(<path key={k} d={x.d} fill="none" stroke="#a69d7d" strokeWidth={2} />); break
      case 'rail': els.push(<g key={k} fill="none"><path d={x.d} stroke="#7a7466" strokeWidth={6} /><path d={x.d} stroke="#3b3a36" strokeWidth={2.5} strokeDasharray="1.2 2" /></g>); break
      case 'power': els.push(<g key={k}><line x1={x.a[0]} y1={x.a[1]} x2={x.b[0]} y2={x.b[1]} stroke="#7d8f5c" strokeWidth={11} />{lineDots(x.a, x.b, 28).map(([cx, cy], j) => <g key={j}><circle cx={cx + 2} cy={cy + 2} r={2.6} fill="#111" opacity={0.6} /><circle cx={cx} cy={cy} r={2} fill="#ddd" /></g>)}</g>); break
      case 'building': { const [bx, by, bw, bh] = x.r; els.push(<g key={k}><rect x={bx + 2.5} y={by + 2.5} width={bw} height={bh} fill="#111" opacity={0.55} /><rect x={bx} y={by} width={bw} height={bh} fill="#dcd6c8" /></g>); break }
      case 'geod': els.push(<g key={k}><circle cx={x.at[0]} cy={x.at[1]} r={4} fill="#e8e4d8" /><line x1={x.at[0]} y1={x.at[1]} x2={x.at[0] + 9} y2={x.at[1] + 6} stroke="#111" strokeWidth={1.5} opacity={0.6} /></g>); break
      case 'tree': els.push(<g key={k}><ellipse cx={x.at[0] + 10} cy={x.at[1] + 7} rx={10} ry={5} fill="#111" opacity={0.5} /><circle cx={x.at[0]} cy={x.at[1]} r={8} fill="#2f4a2a" /></g>); break
      case 'contours': { const cs = Array.from({ length: x.n }, (_, j) => j); els.push(<g key={k}>{cs.map((j) => <ellipse key={j} cx={x.c[0] - j * 3} cy={x.c[1] - j * 2} rx={x.rx * (1 - j / x.n)} ry={x.ry * (1 - j / x.n)} fill={`rgb(${120 + j * 12},${130 + j * 10},${90 + j * 6})`} />)}</g>); break }
    }
  })
  return <>{els}</>
}

const tree = (x: number, y: number, k: string | number) => <g key={k} stroke="#2e6b2e" strokeWidth={1} fill="none"><circle cx={x} cy={y - 3} r={2.4} /><line x1={x} y1={y - 0.6} x2={x} y2={y + 2} /></g>

function MapStyle({ f, uid, r }: { f: Feature[]; uid: string; r: () => number }) {
  const els: React.ReactNode[] = []
  f.forEach((x, i) => {
    const k = `${uid}m${i}`
    switch (x.t) {
      case 'forest': {
        const b = bbox(x.pts)
        const sy = Array.from({ length: Math.round(((b.x1 - b.x0) * (b.y1 - b.y0)) / 900) + 2 }, () => [b.x0 + 8 + r() * (b.x1 - b.x0 - 16), b.y0 + 8 + r() * (b.y1 - b.y0 - 16)])
        els.push(<g key={k}><clipPath id={k}><polygon points={pts(x.pts)} /></clipPath><polygon points={pts(x.pts)} fill="#cfe5b3" stroke="#6b9a4f" strokeWidth={0.8} strokeDasharray="2 1.5" /><g clipPath={`url(#${k})`}>{sy.map(([a, c], j) => tree(a, c, j))}</g></g>)
        break
      }
      case 'orchard': {
        const b = bbox(x.pts); const dots: Pt[] = []; for (let xx = b.x0 + 8; xx < b.x1 - 4; xx += 14) for (let yy = b.y0 + 8; yy < b.y1 - 4; yy += 14) dots.push([xx, yy])
        els.push(<g key={k}><polygon points={pts(x.pts)} fill="#d9ecc4" stroke="#333" strokeWidth={0.6} strokeDasharray="1 1.5" />{dots.map(([a, c], j) => <circle key={j} cx={a} cy={c} r={2} fill="none" stroke="#2e6b2e" strokeWidth={0.9} />)}</g>)
        break
      }
      case 'marsh': {
        const b = bbox(x.pts); const ls: React.ReactNode[] = []
        for (let yy = b.y0 + 5; yy < b.y1; yy += 6) for (let xx = b.x0 + ((yy / 6) % 2) * 6; xx < b.x1; xx += 14) ls.push(<line key={`${xx}-${yy}`} x1={xx} y1={yy} x2={xx + 8} y2={yy} />)
        els.push(<g key={k}><clipPath id={k}><polygon points={pts(x.pts)} /></clipPath><g clipPath={`url(#${k})`} stroke="#3c84c4" strokeWidth={1.1}>{ls}</g></g>)
        break
      }
      case 'field': els.push(<polygon key={k} points={pts(x.pts)} fill="none" stroke="#555" strokeWidth={0.6} strokeDasharray="0.8 2.2" />); break
      case 'lake': els.push(<polygon key={k} points={pts(x.pts)} fill="#bfe0f2" stroke="#2f7ec2" strokeWidth={1.4} strokeLinejoin="round" />); break
      case 'meadow': break
      case 'river': els.push(<path key={k} d={x.d} fill="none" stroke="#2f7ec2" strokeWidth={Math.max(2, (x.w ?? 10) / 3.5)} strokeLinecap="round" />); break
      case 'road': els.push(<g key={k} fill="none"><path d={x.d} stroke="#222" strokeWidth={5} /><path d={x.d} stroke="#f0a23a" strokeWidth={3.2} /></g>); break
      case 'track': els.push(<path key={k} d={x.d} fill="none" stroke="#333" strokeWidth={0.9} strokeDasharray="5 2" />); break
      case 'rail': els.push(<g key={k} fill="none"><path d={x.d} stroke="#111" strokeWidth={3.6} /><path d={x.d} stroke="#fff" strokeWidth={1.8} strokeDasharray="7 7" /></g>); break
      case 'power': els.push(<g key={k}><line x1={x.a[0]} y1={x.a[1]} x2={x.b[0]} y2={x.b[1]} stroke="#222" strokeWidth={0.9} />{lineDots(x.a, x.b, 28).map(([cx, cy], j) => <circle key={j} cx={cx} cy={cy} r={1.8} fill="#222" />)}</g>); break
      case 'building': { const [bx, by, bw, bh] = x.r; els.push(<rect key={k} x={bx + 1} y={by + 1} width={bw - 2} height={bh - 2} fill="#1a1a1a" />); break }
      case 'geod': { const [a, c] = x.at; els.push(<g key={k}><polygon points={`${a},${c - 9} ${a + 8},${c + 5} ${a - 8},${c + 5}`} fill="none" stroke="#111" strokeWidth={1.4} /><circle cx={a} cy={c + 1} r={1.6} fill="#111" /><text x={a + 11} y={c + 4} fontSize={8} fill="#111">152,4</text></g>); break }
      case 'tree': els.push(<g key={k} transform={`translate(${x.at[0]},${x.at[1]}) scale(2.4)`}>{tree(0, 0, 'tr')}</g>); break
      case 'contours': {
        const cs = Array.from({ length: x.n }, (_, j) => j)
        els.push(<g key={k} fill="none" stroke="#a0622d">{cs.map((j) => <ellipse key={j} cx={x.c[0] - j * 3} cy={x.c[1] - j * 2} rx={x.rx * (1 - j / x.n)} ry={x.ry * (1 - j / x.n)} strokeWidth={j === 0 ? 1.6 : 0.8} />)}
          <line x1={x.c[0] - 3 * (x.n - 1) + x.rx / x.n} y1={x.c[1]} x2={x.c[0] - 3 * (x.n - 1) + x.rx / x.n + 6} y2={x.c[1]} strokeWidth={1} />
          <text x={x.c[0] + x.rx - 18} y={x.c[1] + x.ry - 8} fontSize={7} fill="#a0622d" stroke="none">140</text></g>)
        break
      }
    }
  })
  return <>{els}</>
}

export function Scene({ id, style, className = '' }: { id: string; style: 'aerial' | 'map'; className?: string }) {
  const uid = useId().replace(/:/g, '')
  const f = SCENES[id] ?? []
  const seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full rounded-xl border border-line ${className}`} role="img" aria-label={id}>
      <rect width={W} height={H} fill={style === 'aerial' ? '#8b9867' : '#f4f0e4'} />
      {style === 'aerial' ? <Aerial f={f} uid={uid} r={rng(seed)} /> : <MapStyle f={f} uid={uid} r={rng(seed)} />}
    </svg>
  )
}
