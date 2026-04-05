// Génère les icônes PWA (couleur primaire Cyclones #132f38)
const { deflateSync } = require('zlib')
const fs = require('fs')
const path = require('path')

function createSolidPNG(width, height, r, g, b) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8; ihdr[9] = 2 // 8-bit RGB

  const rowSize = 3 * width
  const raw = Buffer.alloc((rowSize + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (rowSize + 1)] = 0 // filter: None
    for (let x = 0; x < width; x++) {
      const o = y * (rowSize + 1) + 1 + x * 3
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b
    }
  }

  function crc32(buf) {
    let c = 0xFFFFFFFF
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i]
      for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xEDB88320 : 0)
    }
    return (~c) >>> 0
  }

  function chunk(type, data) {
    const t = Buffer.from(type)
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])))
    return Buffer.concat([len, t, data, crcBuf])
  }

  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

const dir = path.join(__dirname, '..', 'public', 'icons')
fs.mkdirSync(dir, { recursive: true })

// #132f38 = rgb(19, 47, 56)
fs.writeFileSync(path.join(dir, 'icon-192.png'), createSolidPNG(192, 192, 19, 47, 56))
fs.writeFileSync(path.join(dir, 'icon-512.png'), createSolidPNG(512, 512, 19, 47, 56))
console.log('✓ Icônes créées : public/icons/icon-192.png, icon-512.png')
