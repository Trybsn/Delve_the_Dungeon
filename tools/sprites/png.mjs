/** Writes pictures as PNG files, without any library. */
import { crc32, deflateSync } from 'node:zlib';

import { PALETTE } from '../../src/sprites/palette.ts';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const result = Buffer.alloc(body.length + 8);
  result.writeUInt32BE(data.length, 0);
  body.copy(result, 4);
  result.writeUInt32BE(crc32(body), body.length + 4);
  return result;
}

/** A sprite in the middle of a picture of `width` × `height`. Every pixel of it is a square of `scale` pixels. */
export function toPng(rows, scale, background, width, height) {
  const left = Math.floor((width - rows[0].length * scale) / 2);
  const top = Math.floor((height - rows.length * scale) / 2);
  const line = (y) => {
    const row = rows[Math.floor((y - top) / scale)] ?? '';
    const colors = Array.from({ length: width }, (_, x) =>
      rgb(PALETTE[row[Math.floor((x - left) / scale)]] ?? background),
    );
    return [0, ...colors.flat()]; // each line starts with its filter, which is none
  };
  const pixels = Buffer.from(Array.from({ length: height }, (_, y) => line(y)).flat());
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits for each of red, green and blue
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
