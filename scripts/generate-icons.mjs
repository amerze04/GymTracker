import { mkdir, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';

const destination = new URL('../public/icons/', import.meta.url);
const plates = [[112, 245, 288, 22, 11], [120, 198, 32, 116, 10], [160, 174, 34, 164, 10], [318, 174, 34, 164, 10], [360, 198, 32, 116, 10]];

function inside(x, y, [left, top, width, height, radius]) {
  const dx = Math.max(left + radius - x, 0, x - (left + width - radius));
  const dy = Math.max(top + radius - y, 0, y - (top + height - radius));
  return dx * dx + dy * dy <= radius * radius;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([size, name, data, checksum]);
}

function png(size) {
  const rows = Buffer.alloc(size * (size * 3 + 1));
  const background = [20, 107, 82];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hits = 0;
      // Supersampling keeps the small PNG plates smooth without an image library.
      for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
        if (plates.some((plate) => inside((x + (sx + 0.5) / 3) * 512 / size, (y + (sy + 0.5) / 3) * 512 / size, plate))) hits++;
      }
      for (let channel = 0; channel < 3; channel++) rows[y * (size * 3 + 1) + 1 + x * 3 + channel] = Math.round(background[channel] + (255 - background[channel]) * hits / 9);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

await mkdir(destination, { recursive: true });
for (const size of [180, 192, 512]) await writeFile(new URL(`icon-${size}.png`, destination), png(size));
await writeFile(new URL('icon-maskable-512.png', destination), png(512));
console.log('Generated opaque app icons; the barbell stays inside the maskable safe area.');
