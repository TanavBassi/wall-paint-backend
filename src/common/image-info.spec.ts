import { readImageInfo } from './image-info.js';

/** The first bytes of a PNG file, which hold its width and height. */
function pngHeader(width: number, height: number) {
  const buffer = Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(buffer);
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

describe('readImageInfo', () => {
  it('reads the size of a PNG', () => {
    expect(readImageInfo(pngHeader(640, 480))).toEqual({
      mimeType: 'image/png',
      extension: 'png',
      width: 640,
      height: 480,
    });
  });

  it('refuses files that only pretend to be pictures', () => {
    expect(readImageInfo(Buffer.from('<script>alert(1)</script>'))).toBeNull();
    expect(
      readImageInfo(Buffer.from('<svg width="10" height="10"></svg>')),
    ).toBeNull();
    expect(readImageInfo(Buffer.alloc(0))).toBeNull();
  });
});
