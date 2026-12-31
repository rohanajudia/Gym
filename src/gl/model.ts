// Reads the anatomy model, a standard GLB with one named mesh per muscle group, and finds which muscle a finger points at.
import { MeshoptDecoder } from 'meshoptimizer/decoder';

export type V3 = [number, number, number];
export interface Part {
  id: string;
  /** Its triangles in the index list. */
  from: number;
  count: number;
  /** A ball around it, in metres, and the way it faces. Both are for the right half of the body. */
  middle: V3;
  radius: number;
  facing: V3;
}
/** The right half of the body. The left half is the same shape mirrored. */
export interface Model {
  parts: Part[];
  /** Metres per step of the positions. */
  scale: number;
  height: number;
  /** 16 bytes for each point: x, y, z and the number of the part as 16 bit, the normal as 8 bit, then light, fibre (two bytes) and tendon. */
  points: Int16Array;
  index: Uint16Array;
}
interface View { byteOffset: number; byteLength: number; byteStride: number; count: number; mode: 'ATTRIBUTES' | 'TRIANGLES' }
interface Mesh { extras: { id: string }; primitives: { attributes: { POSITION: number }; indices: number }[] }

export async function readModel(file: ArrayBuffer): Promise<Model> {
  const head = new DataView(file);
  if (file.byteLength < 28 || head.getUint32(0, true) !== 0x46546c67) throw new Error('Not a model file');
  const size = head.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, size))), bin = new Uint8Array(file, 28 + size);
  await MeshoptDecoder.ready;
  const view = (accessor: number): View => json.bufferViews[json.accessors[accessor].bufferView].extensions.KHR_meshopt_compression;
  const unpack = (to: Uint8Array, v: View) => MeshoptDecoder.decodeGltfBuffer(to, v.count, v.byteStride, bin.subarray(v.byteOffset, v.byteOffset + v.byteLength), v.mode);
  const meshes = (json.meshes as Mesh[]).map((m) => ({ id: m.extras.id, points: view(m.primitives[0].attributes.POSITION), index: view(m.primitives[0].indices) }));
  const scale: number = json.nodes[0].scale[0], points = new Int16Array(meshes.reduce((n, m) => n + m.points.count * 8, 0)), index = new Uint16Array(meshes.reduce((n, m) => n + m.index.count, 0)), normals = new Int8Array(points.buffer);
  const model: Model = { parts: [], scale, height: 0, points, index };
  let point = 0, from = 0;
  meshes.forEach((m, k) => {
    const n = m.points.count, lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9], facing: V3 = [0, 0, 0];
    unpack(new Uint8Array(points.buffer, point * 16, n * 16), m.points);
    unpack(new Uint8Array(index.buffer, from * 2, m.index.count * 2), m.index);
    for (let i = point; i < point + n; i++) {
      points[i * 8 + 3] = k;
      for (let j = 0; j < 3; j++) { const v = points[i * 8 + j] * scale; lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v); facing[j] += normals[i * 16 + 8 + j] * (normals[i * 16 + 12] & 255); }
    }
    for (let i = from; i < from + m.index.count; i++) index[i] += point;
    const far = Math.hypot(...facing) || 1;
    model.parts.push({ id: m.id, from, count: m.index.count, middle: lo.map((v, j) => (v + hi[j]) / 2) as V3, radius: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, facing: facing.map((v) => v / far) as V3 });
    model.height = Math.max(model.height, hi[1]);
    point += n; from += m.index.count;
  });
  return model;
}

export interface Hit { part: number; distance: number }
/** The nearest part along a ray, on either half of the body. `way` has a length of one. */
export function pick(m: Model, eye: V3, way: V3): Hit | null {
  let best: Hit | null = null;
  const { points: p, index, scale } = m;
  for (const side of [1, -1]) {
    // Mirroring the ray is the same as mirroring the body, and far quicker.
    const ox = (eye[0] * side) / scale, oy = eye[1] / scale, oz = eye[2] / scale, dx = way[0] * side, dy = way[1], dz = way[2];
    m.parts.forEach((part, k) => {
      const cx = part.middle[0] / scale - ox, cy = part.middle[1] / scale - oy, cz = part.middle[2] / scale - oz, along = cx * dx + cy * dy + cz * dz, r = part.radius / scale;
      if (cx * cx + cy * cy + cz * cz - along * along > r * r) return;
      for (let i = part.from; i < part.from + part.count; i += 3) {
        const a = index[i] * 8, b = index[i + 1] * 8, c = index[i + 2] * 8;
        const x = p[a], y = p[a + 1], z = p[a + 2], e1x = p[b] - x, e1y = p[b + 1] - y, e1z = p[b + 2] - z, e2x = p[c] - x, e2y = p[c + 1] - y, e2z = p[c + 2] - z;
        const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz;
        if (det > -1e-6 && det < 1e-6) continue;
        const sx = ox - x, sy = oy - y, sz = oz - z, u = (sx * hx + sy * hy + sz * hz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = ((e2x * qx + e2y * qy + e2z * qz) / det) * scale;
        if (t > 0 && (!best || t < best.distance)) best = { part: k, distance: t };
      }
    });
  }
  return best;
}
