// Dependency-free QR Code generator (byte mode, ECC level M, versions 1–10, auto mask).
// Based on the public algorithm described in the QR Code Model 2 spec.
const ECC_M = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26] // ecc codewords per block, versions 1..10
const BLOCKS_M = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5]
const MAX_VER = 10

const rawModules = (ver) => {
  let r = (16 * ver + 128) * ver + 64
  if (ver >= 2) {
    const n = Math.floor(ver / 7) + 2
    r -= (25 * n - 10) * n - 55
    if (ver >= 7) r -= 36
  }
  return r
}
const dataCodewords = (ver) => Math.floor(rawModules(ver) / 8) - ECC_M[ver - 1] * BLOCKS_M[ver - 1]

function gfMul(x, y) {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z
}
function rsDivisor(degree) {
  const result = new Array(degree).fill(0)
  result[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMul(result[j], root)
      if (j + 1 < degree) result[j] ^= result[j + 1]
    }
    root = gfMul(root, 0x02)
  }
  return result
}
function rsRemainder(data, divisor) {
  const result = divisor.map(() => 0)
  for (const b of data) {
    const factor = b ^ result.shift()
    result.push(0)
    divisor.forEach((c, i) => { result[i] ^= gfMul(c, factor) })
  }
  return result
}

function utf8Bytes(text) {
  return Array.from(new TextEncoder().encode(text))
}

function buildCodewords(bytes, ver) {
  const bits = []
  const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1) }
  push(0b0100, 4)
  push(bytes.length, ver < 10 ? 8 : 16)
  bytes.forEach((b) => push(b, 8))
  const cap = dataCodewords(ver) * 8
  push(0, Math.min(4, cap - bits.length))
  while (bits.length % 8) bits.push(0)
  const data = []
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let pad = 0xec; data.length < dataCodewords(ver); pad ^= 0xec ^ 0x11) data.push(pad)

  const nBlocks = BLOCKS_M[ver - 1]
  const eccLen = ECC_M[ver - 1]
  const raw = Math.floor(rawModules(ver) / 8)
  const numShort = nBlocks - (raw % nBlocks)
  const shortLen = Math.floor(raw / nBlocks)
  const divisor = rsDivisor(eccLen)
  const blocks = []
  for (let i = 0, k = 0; i < nBlocks; i++) {
    const len = shortLen - eccLen + (i < numShort ? 0 : 1)
    const dat = data.slice(k, k + len)
    k += len
    const ecc = rsRemainder(dat, divisor)
    if (i < numShort) dat.push(0)
    blocks.push(dat.concat(ecc))
  }
  const out = []
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((blk, j) => { if (i !== shortLen - eccLen || j >= numShort) out.push(blk[i]) })
  }
  return out
}

const maskFn = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

function penalty(m) {
  const n = m.length
  let p = 0
  const runs = (get) => {
    for (let a = 0; a < n; a++) {
      let run = 1
      for (let b = 1; b < n; b++) {
        if (get(a, b) === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++ } else run = 1
      }
    }
  }
  runs((a, b) => m[a][b]); runs((a, b) => m[b][a])
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3
  const dark = m.flat().filter(Boolean).length
  p += Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10
  return p
}

export function qrMatrix(text) {
  const bytes = utf8Bytes(text)
  let ver = 1
  while (ver <= MAX_VER && bytes.length + (ver < 10 ? 2 : 3) > dataCodewords(ver)) ver++
  if (ver > MAX_VER) throw new Error('QR text too long')
  const size = ver * 4 + 17
  const mod = Array.from({ length: size }, () => new Array(size).fill(false))
  const fn = Array.from({ length: size }, () => new Array(size).fill(false))
  const set = (x, y, v) => { mod[y][x] = v; fn[y][x] = true }

  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0) }
  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)); const x = cx + dx; const y = cy + dy
      if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4)
    }
  }
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4)
  const nAlign = ver === 1 ? 0 : Math.floor(ver / 7) + 2
  if (nAlign) {
    const step = Math.ceil((ver * 4 + 4) / (nAlign * 2 - 2)) * 2
    const pos = [6]
    for (let p = size - 7; pos.length < nAlign; p -= step) pos.splice(1, 0, p)
    pos.forEach((cy, i) => pos.forEach((cx, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === nAlign - 1) || (i === nAlign - 1 && j === 0)) return
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
    }))
  }
  const formatBits = (mask) => {
    const data = (0 << 3) | mask // ECC level M = 0b00
    let rem = data
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    return ((data << 10) | rem) ^ 0x5412
  }
  const drawFormat = (mask) => {
    const bits = formatBits(mask)
    const b = (i) => ((bits >>> i) & 1) !== 0
    for (let i = 0; i <= 5; i++) set(8, i, b(i))
    set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, b(i))
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, b(i))
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, b(i))
    set(8, size - 8, true)
  }
  drawFormat(0)
  if (ver >= 7) {
    let rem = ver
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const bits = (ver << 12) | rem
    for (let i = 0; i < 18; i++) {
      const c = ((bits >>> i) & 1) !== 0
      const a = size - 11 + (i % 3); const b = Math.floor(i / 3)
      set(a, b, c); set(b, a, c)
    }
  }

  const cw = buildCodewords(bytes, ver)
  let bit = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const upward = ((right + 1) & 2) === 0
        const y = upward ? size - 1 - vert : vert
        if (!fn[y][x] && bit < cw.length * 8) { mod[y][x] = ((cw[bit >>> 3] >>> (7 - (bit & 7))) & 1) !== 0; bit++ }
      }
    }
  }

  let best = null; let bestScore = Infinity; let bestMask = 0
  for (let mask = 0; mask < 8; mask++) {
    const trial = mod.map((row, y) => row.map((v, x) => (!fn[y][x] && maskFn[mask](x, y) ? !v : v)))
    const s = penalty(trial)
    if (s < bestScore) { bestScore = s; best = trial; bestMask = mask }
  }
  // overwrite format bits for the chosen mask
  const final = best
  const bits = formatBits(bestMask)
  const b = (i) => ((bits >>> i) & 1) !== 0
  const put = (x, y, v) => { final[y][x] = v }
  for (let i = 0; i <= 5; i++) put(8, i, b(i))
  put(8, 7, b(6)); put(8, 8, b(7)); put(7, 8, b(8))
  for (let i = 9; i < 15; i++) put(14 - i, 8, b(i))
  for (let i = 0; i < 8; i++) put(size - 1 - i, 8, b(i))
  for (let i = 8; i < 15; i++) put(8, size - 15 + i, b(i))
  put(8, size - 8, true)
  return final
}

export function qrSvg(text, { margin = 4, dark = '#111827', light = '#ffffff' } = {}) {
  const m = qrMatrix(text)
  const n = m.length + margin * 2
  let d = ''
  m.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (row[x]) {
        let w = 1
        while (x + w < row.length && row[x + w]) w++
        d += `M${x + margin},${y + margin}h${w}v1h-${w}z`
        x += w
      } else x++
    }
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`
}
