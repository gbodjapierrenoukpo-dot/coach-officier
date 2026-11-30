// Génère les icônes PNG (sans dépendance) : fond sombre, anneau doré, réticule, triangle géodésique.
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const BG = [11, 15, 12], GOLD = [201, 165, 74], OLIVE = [95, 122, 74]
function crcTable() { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t }
const T = crcTable()
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) }

function shade(x, y) { // coordonnées normalisées -1..1 ; renvoie couleur
  const r = Math.hypot(x, y)
  if (Math.abs(r - 0.62) < 0.045) return GOLD
  if (Math.abs(r - 0.48) < 0.012) return OLIVE
  // réticule
  if ((Math.abs(x) < 0.018 && Math.abs(y) > 0.66 && Math.abs(y) < 0.86) || (Math.abs(y) < 0.018 && Math.abs(x) > 0.66 && Math.abs(x) < 0.86)) return GOLD
  // triangle (point géodésique) : sommet en haut
  const ty = y + 0.05, h = 0.36
  if (ty > -h * 0.66 && ty < h * 0.34) {
    const half = ((ty + h * 0.66) / h) * 0.24
    const inside = Math.abs(x) < half
    const inner = Math.abs(x) < half - 0.06 && ty < h * 0.34 - 0.045 && ty > -h * 0.66 + 0.1
    if (inside && !inner) return GOLD
  }
  if (Math.hypot(x, y + 0.02) < 0.035) return GOLD
  return BG
}
function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size); const S = 3
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0
    for (let px = 0; px < size; px++) {
      let acc = [0, 0, 0]
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const c = shade(((px + (sx + 0.5) / S) / size) * 2 - 1, ((py + (sy + 0.5) / S) / size) * 2 - 1)
        acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]
      }
      const o = py * (size * 3 + 1) + 1 + px * 3
      raw[o] = acc[0] / (S * S); raw[o + 1] = acc[1] / (S * S); raw[o + 2] = acc[2] / (S * S)
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
writeFileSync('public/icon-192.png', png(192))
writeFileSync('public/icon-512.png', png(512))
writeFileSync('public/apple-touch-icon.png', png(180))
writeFileSync('public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 2 2"><rect x="-1" y="-1" width="2" height="2" fill="#0b0f0c"/><circle r=".62" fill="none" stroke="#c9a54a" stroke-width=".09"/><path d="M0-.29 L.24 .12 L-.24 .12 Z" fill="none" stroke="#c9a54a" stroke-width=".06"/><circle cy="-.02" r=".035" fill="#c9a54a"/></svg>`)
console.log('icônes générées')
