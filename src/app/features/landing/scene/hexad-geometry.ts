/**
 * Pure math for the Hexad sculpture: a (2,3) torus knot (trefoil) split into six modules.
 * Kept free of three.js so the SVG fallback and unit tests can use it without loading WebGL.
 */

export const MODULE_COUNT = 6;

/** Fraction of each module's arc left empty as a machined joint between neighbours. */
export const JOINT_GAP = 0.035;

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** Trefoil knot, scaled to fit roughly inside a unit sphere of radius ~1.6. */
export function trefoil(t: number, scale = 0.52): Point3 {
  return {
    x: (Math.sin(t) + 2 * Math.sin(2 * t)) * scale,
    y: (Math.cos(t) - 2 * Math.cos(2 * t)) * scale,
    z: -Math.sin(3 * t) * scale,
  };
}

/** Parameter range [start, end] (radians) of module `index`, joints excluded. */
export function moduleRange(
  index: number,
  count = MODULE_COUNT,
  gap = JOINT_GAP,
): [number, number] {
  const span = (Math.PI * 2) / count;
  const start = index * span + (span * gap) / 2;
  return [start, start + span * (1 - gap)];
}

/** Centroid of a module, used as its radial "exploded view" direction. */
export function moduleCentroid(index: number, samples = 24): Point3 {
  const [a, b] = moduleRange(index);
  const acc = { x: 0, y: 0, z: 0 };
  for (let i = 0; i <= samples; i++) {
    const p = trefoil(a + ((b - a) * i) / samples);
    acc.x += p.x;
    acc.y += p.y;
    acc.z += p.z;
  }
  const n = samples + 1;
  return { x: acc.x / n, y: acc.y / n, z: acc.z / n };
}

/**
 * 2D polyline of a module projected with a fixed 3/4 view, for the static SVG fallback.
 * Returns an SVG path "d" in a 0..100 viewBox, plus the mean depth for painter's ordering.
 */
export function moduleSvgPath(index: number, samples = 48): { d: string; depth: number } {
  const [a, b] = moduleRange(index);
  const tiltX = -0.35;
  const cos = Math.cos(tiltX);
  const sin = Math.sin(tiltX);
  let depth = 0;
  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const p = trefoil(a + ((b - a) * i) / samples);
    const y = p.y * cos - p.z * sin;
    const z = p.y * sin + p.z * cos;
    depth += z;
    pts.push(`${(50 + p.x * 17).toFixed(2)} ${(50 - y * 17).toFixed(2)}`);
  }
  return { d: 'M' + pts.join(' L'), depth: depth / (samples + 1) };
}
