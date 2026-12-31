// Writes the finished model as a standard GLB: one named mesh per muscle group, small numbers instead of decimals, meshopt compression.
import fs from 'node:fs';
import { MeshoptEncoder as E } from 'meshoptimizer/encoder';
const [, , out, file] = process.argv, STEP = 0.4 /* millimetres per unit */, ext = 'KHR_meshopt_compression'; await E.ready;
const vertices = (a, n, stride) => E.encodeVertexBufferLevel(new Uint8Array(a.buffer), n, stride, 3, 1);
const LATIN = JSON.parse(fs.readFileSync(new URL('./latin.json', import.meta.url)));
const meta = JSON.parse(fs.readFileSync(out + '/small.json')), b = fs.readFileSync(out + '/small.bin'), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const fo = JSON.parse(fs.readFileSync(out + '/fibres.json')), fb = fs.readFileSync(out + '/fibres.bin'), fbuf = fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.length);
const chunks = [], views = [], accessors = [], meshes = [], nodes = []; let at = 0, plain = 0, T = 0, V = 0;
const push = (bytes, packed, props, spec) => { while (at % 4) { chunks.push(Buffer.alloc(1)); at++; } views.push({ buffer: 1, byteOffset: plain, byteLength: bytes, ...props, extensions: { [ext]: { buffer: 0, byteOffset: at, byteLength: packed.length, ...spec } } }); chunks.push(Buffer.from(packed)); at += packed.length; plain += bytes + ((4 - (bytes % 4)) % 4); return views.length - 1; };
for (const m of meta) {
  const pos = new Float32Array(buf, m.pos, m.verts * 3), nor = new Float32Array(buf, m.nor, m.verts * 3), ao = new Float32Array(buf, m.ao, m.verts), ten = new Float32Array(buf, m.ten, m.verts), fib = new Float32Array(fbuf, fo[m.name], m.verts), idx = new Uint32Array(buf, m.idx, m.faces * 3).slice();
  const [remap, n] = E.reorderMesh(idx, true, true); T += m.faces; V += n;
  const bytes = new Uint8Array(n * 16), dv = new DataView(bytes.buffer), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.verts; i++) {
    const j = remap[i] * 16; if (remap[i] === 0xffffffff) continue;
    // z is up and y points backwards in the source. glTF has y up and z towards the viewer.
    const p = [pos[i * 3], pos[i * 3 + 2], -pos[i * 3 + 1] - 60].map((v) => Math.round(v / STEP)), q = [nor[i * 3], nor[i * 3 + 2], -nor[i * 3 + 1]], f = Math.round(fib[i] * 10);
    p.forEach((v, k) => { dv.setInt16(j + k * 2, v, true); lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }); q.forEach((v, k) => dv.setInt8(j + 8 + k, Math.round(v * 127)));
    bytes.set([Math.round(ao[i] * 255), f & 255, f >> 8, Math.round(ten[i] * 255)], j + 12);
  }
  const view = push(bytes.length, vertices(bytes, n, 16), { byteStride: 16, target: 34962 }, { byteStride: 16, count: n, mode: 'ATTRIBUTES' });
  const attr = (byteOffset, componentType, type, extra) => { accessors.push({ bufferView: view, ...(byteOffset && { byteOffset }), componentType, count: n, type, ...extra }); return accessors.length - 1; };
  const POSITION = attr(0, 5122, 'VEC3', { min: lo, max: hi }), NORMAL = attr(8, 5120, 'VEC3', { normalized: true }), _SHADE = attr(12, 5121, 'VEC4', {});
  const i16 = Uint16Array.from(idx), iv = push(i16.byteLength, E.encodeIndexBuffer(new Uint8Array(i16.buffer), i16.length, 2), { target: 34963 }, { byteStride: 2, count: i16.length, mode: 'TRIANGLES' });
  accessors.push({ bufferView: iv, componentType: 5123, count: i16.length, type: 'SCALAR' });
  const id = m.name === 'inner' ? 'body' : m.name, [name, muscles] = LATIN[id];
  meshes.push({ name, extras: { id, muscles }, primitives: [{ attributes: { POSITION, NORMAL, _SHADE }, indices: accessors.length - 1, material: id === 'body' ? 1 : 0 }] });
  nodes.push({ name: `${name}, right`, mesh: meshes.length - 1 }, { name: `${name}, left`, mesh: meshes.length - 1, scale: [-1, 1, 1] });
}
const s = STEP / 1000, root = { name: 'Muscles', scale: [s, s, s], children: nodes.map((_, i) => i + 1) };
const json = {
  asset: { version: '2.0', generator: 'gym coach model tools', copyright: 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. Adapted: grouped by training muscle, covering tissue removed from the abs and lower back, muscles enlarged a little, right half mirrored, simplified, and a plain body added under the muscles. This adapted model is licensed under CC BY-SA 4.0.' },
  extensionsUsed: ['KHR_mesh_quantization', ext], extensionsRequired: ['KHR_mesh_quantization', ext],
  scene: 0, scenes: [{ nodes: [0] }], nodes: [root, ...nodes], meshes, accessors, bufferViews: views,
  materials: [{ name: 'Muscle', pbrMetallicRoughness: { baseColorFactor: [0.42, 0.37, 0.34, 1], metallicFactor: 0, roughnessFactor: 0.6 }, doubleSided: true }, { name: 'Body', pbrMetallicRoughness: { baseColorFactor: [0.16, 0.16, 0.18, 1], metallicFactor: 0, roughnessFactor: 0.7 }, doubleSided: true }],
  buffers: [{ byteLength: 0 }, { byteLength: plain, extensions: { [ext]: { fallback: true } } }],
};
while (at % 4) { chunks.push(Buffer.alloc(1)); at++; }
const bin = Buffer.concat(chunks); json.buffers[0].byteLength = bin.length;
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
const head = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8); h1.writeUInt32LE(js.length, 0); h1.write('JSON', 4); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4, 'latin1');
fs.writeFileSync(file, Buffer.concat([head, h1, js, h2, bin])); console.log(`${file.split('/').pop()}: ${(fs.statSync(file).size / 1024).toFixed(0)} KB, ${T * 2} triangles, ${V * 2} points, ${meshes.length} meshes, JSON ${(js.length / 1024).toFixed(0)} KB`);
