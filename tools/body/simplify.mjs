// Fewer triangles with the same shape: one error limit in millimetres for the whole figure.
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
const [, , out, errMm, errInner, weight = '1'] = process.argv; await S.ready; S.useExperimentalFeatures = true;
const meta = JSON.parse(fs.readFileSync(out + '/culled.json')), bin = fs.readFileSync(out + '/culled.bin'), buf = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length);
let total = 0, verts = 0; const res = [], parts = []; let at = 0;
for (const m of meta) {
  const pos = new Float32Array(buf, m.pos, m.verts * 3), nor = new Float32Array(buf, m.nor, m.verts * 3), ao = new Float32Array(buf, m.ao, m.verts), ten = new Float32Array(buf, m.ten, m.verts), idx = new Uint32Array(buf, m.idx, m.faces * 3), from = new Uint32Array(buf, m.src, m.verts);
  const attr = new Float32Array(m.verts * 4); for (let i = 0; i < m.verts; i++) { attr.set(nor.subarray(i * 3, i * 3 + 3), i * 4); attr[i * 4 + 3] = ao[i]; }
  const err = m.name === 'inner' ? +errInner : m.name === 'neck' ? +errMm * 1.5 : +errMm;
  const w = err, K = +weight;
  let [ix, e] = S.simplifyWithAttributes(idx, pos, 3, attr, 4, [w * K, w * K, w * K, w * K * 1.5], null, 0, err, ['ErrorAbsolute', 'Prune', 'Regularize']);
  const used = new Map(), f = new Uint32Array(ix.length); ix.forEach((v, i) => { if (!used.has(v)) used.set(v, used.size); f[i] = used.get(v); });
  const P = new Float32Array(used.size * 3), N = new Float32Array(used.size * 3), A = new Float32Array(used.size), E = new Float32Array(used.size), src = new Uint32Array(used.size);
  for (const [v, i] of used) { P.set(pos.subarray(v * 3, v * 3 + 3), i * 3); N.set(nor.subarray(v * 3, v * 3 + 3), i * 3); A[i] = ao[v]; E[i] = ten[v]; src[i] = from[v]; }
  const add = (a) => { const o = at; parts.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); at += a.byteLength; return o; };
  res.push({ name: m.name, verts: used.size, faces: f.length / 3, pos: add(P), nor: add(N), ao: add(A), ten: add(E), src: add(src), idx: add(f) });
  total += f.length / 3; verts += used.size;
}
fs.writeFileSync(out + '/small.bin', Buffer.concat(parts)); fs.writeFileSync(out + '/small.json', JSON.stringify(res));
console.log(`half: ${total} triangles, ${verts} points`, Object.fromEntries(res.map((r) => [r.name, r.faces])));
