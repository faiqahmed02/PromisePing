// Deterministic exports of assets/brand/icon.svg. Uses Expo's existing Jimp dependency.
const Jimp = require('jimp-compact');
const path = require('node:path');
const root = path.join(__dirname, '..', 'assets', 'brand');
const size = 2048,
  scale = 2;
const cubic = (a, b, c, d) =>
  Array.from({ length: 101 }, (_, i) => {
    const t = i / 100;
    return [0, 1].map(
      (k) =>
        (1 - t) ** 3 * a[k] +
        3 * (1 - t) ** 2 * t * b[k] +
        3 * (1 - t) * t * t * c[k] +
        t ** 3 * d[k],
    );
  });
const bell = [
  [307, 642],
  ...cubic([307, 642], [355, 590], [367, 533], [367, 447]),
  ...cubic([367, 447], [367, 277], [657, 277], [657, 447]),
  ...cubic([657, 447], [657, 533], [669, 590], [717, 642]),
  [307, 642],
];
async function generate(background, filename) {
  const im = new Jimp(size, size, background);
  function disc(x, y, r) {
    x *= scale;
    y *= scale;
    r *= scale;
    const r2 = r * r;
    for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(size - 1, Math.ceil(y + r)); j++)
      for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(size - 1, Math.ceil(x + r)); i++)
        if ((i - x) ** 2 + (j - y) ** 2 <= r2) {
          const offset = (j * size + i) * 4;
          im.bitmap.data.writeUInt32BE(0xffffffff, offset);
        }
  }
  function stroke(points, width) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
      for (let j = 0; j <= steps; j++)
        disc(a[0] + ((b[0] - a[0]) * j) / steps, a[1] + ((b[1] - a[1]) * j) / steps, width / 2);
    }
  }
  stroke(bell, 44);
  stroke(cubic([465, 716], [483, 755], [541, 755], [559, 716]), 40);
  stroke(
    [
      [512, 307],
      [512, 280],
    ],
    35,
  );
  stroke(cubic([286, 450], [276, 387], [292, 338], [320, 309]), 31);
  stroke(cubic([738, 450], [748, 387], [732, 338], [704, 309]), 31);
  await im.resize(1024, 1024, Jimp.RESIZE_BICUBIC).writeAsync(path.join(root, filename));
  return im;
}
(async () => {
  const icon = await generate(0x5265e8ff, 'icon.png');
  await icon.resize(64, 64).writeAsync(path.join(root, 'favicon.png'));
  await generate(0x00000000, 'foreground.png');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
