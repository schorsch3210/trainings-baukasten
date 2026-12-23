// Zeichnet das App-Symbol (Trainingsprofil in Zonenfarben) als PNG-Dateien. Nur bei Änderungen am Symbol nötig.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const BACK = [0x24, 0x20, 0x30];
// x, Höhe, Farbe im Raster von 100 × 100, innerhalb der sicheren Mitte für runde Symbole
const BARS = [[23, 20, [0x00, 0x9e, 0x80]], [35, 30, [0x00, 0x9e, 0x00]], [47, 54, [0xdd, 0x04, 0x47]], [59, 40, [0xff, 0x7f, 0x0e]], [71, 26, [0xff, 0xcb, 0x0e]]];
const WIDTH = 9;
const BASE = 76;

function colorAt(x, y) {
  for (const [left, height, color] of BARS) {
    if (x >= left - 2 && x < left - 2 + WIDTH && y < BASE && y >= BASE - height) return color;
  }
  return BACK;
}

function png(size) {
  const rows = [];
  const SUB = 4; // weiche Kanten
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let i = 0; i < SUB * SUB; i++) {
        const c = colorAt(((x + ((i % SUB) + 0.5) / SUB) / size) * 100, ((y + (Math.floor(i / SUB) + 0.5) / SUB) / size) * 100);
        for (let k = 0; k < 3; k++) sum[k] += c[k];
      }
      for (let k = 0; k < 3; k++) row[1 + x * 3 + k] = Math.round(sum[k] / SUB ** 2);
    }
    rows.push(row);
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

for (const size of [180, 192, 512]) writeFileSync(new URL(`../icons/icon-${size}.png`, import.meta.url), png(size));
