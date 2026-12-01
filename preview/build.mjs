import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const read = (path, encoding) => readFile(new URL(path, import.meta.url), encoding);
const common = '../native/entry/src/main/js/MainAbility/common/';
const template = await read('index.template.html', 'utf8');
const pond = await read(common + 'pond.js', 'utf8');

async function frameSet(prefix, first, count) {
  return Promise.all(Array.from({ length: count }, async (_, index) => {
    const name = prefix + String(first + index).padStart(2, '0') + '.jpg';
    const jpeg = await read('../art/frames/' + name);
    assert.equal(jpeg.readUInt16BE(0), 0xffd8, name + ' 必须是 JPEG 图片');
    return 'data:image/jpeg;base64,' + jpeg.toString('base64');
  }));
}
async function duckImage(side) {
  const png = await read(common + 'duck-' + side + '.png');
  assert.equal(png.readUInt32BE(0), 0x89504e47, '小鸭素材必须是 PNG 图片');
  return 'data:image/png;base64,' + png.toString('base64');
}

const [orange, pet, left, right] = await Promise.all([
  frameSet('f', 0, 49), frameSet('p', 1, 5), duckImage('left'), duckImage('right'),
]);
const markers = ['/* POND_LOGIC */', '/* EMBEDDED_ART */{}'];
for (const marker of markers) assert.equal(template.split(marker).length, 2, '模板缺少唯一插入点 ' + marker);
const page = template
  .replace(markers[0], () => pond.replace(/^export\s+/gm, ''))
  .replace(markers[1], () => JSON.stringify({ orange, pet, left, right }));
await writeFile(new URL('../水豚泡汤.html', import.meta.url), page);
