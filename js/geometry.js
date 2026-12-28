// Formes convexes : tableaux de points {x, y} centrés sur l'origine, rayon 1.

function roundedPolygon(sides, corner, turn, scale) {
  const tips = [];
  for (let i = 0; i < sides; i++) {
    const a = turn + (i / sides) * Math.PI * 2;
    tips.push({ x: Math.cos(a) * scale, y: Math.sin(a) * scale });
  }
  const points = [];
  const steps = 6;
  tips.forEach((tip, i) => {
    const prev = tips[(i + sides - 1) % sides];
    const next = tips[(i + 1) % sides];
    const from = { x: tip.x + (prev.x - tip.x) * corner, y: tip.y + (prev.y - tip.y) * corner };
    const to = { x: tip.x + (next.x - tip.x) * corner, y: tip.y + (next.y - tip.y) * corner };
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      points.push({
        x: u * u * from.x + 2 * u * t * tip.x + t * t * to.x,
        y: u * u * from.y + 2 * u * t * tip.y + t * t * to.y,
      });
    }
  });
  return points;
}

const circle = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2;
  return { x: Math.cos(a), y: Math.sin(a) };
});

export const SHAPES = [
  circle,
  roundedPolygon(4, 0.3, Math.PI / 4, 1.28),
  roundedPolygon(6, 0.25, 0, 1.1),
  roundedPolygon(5, 0.28, -Math.PI / 2, 1.18),
];

// Place une forme dans le monde (ou autour de l'origine si x et y valent 0).
export function placeShape(shape, x, y, scale, angle) {
  const c = Math.cos(angle) * scale;
  const s = Math.sin(angle) * scale;
  return shape.map((p) => ({ x: x + p.x * c - p.y * s, y: y + p.x * s + p.y * c }));
}

// Intersection d'un segment avec un polygone convexe (sens horaire à l'écran).
// Renvoie la position d'entrée sur le segment, entre 0 et 1, ou null.
// Un segment entièrement contenu dans la forme compte comme une intersection.
export function segmentHit(a, b, polygon) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let enter = 0;
  let exit = 1;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i];
    const q = polygon[(i + 1) % polygon.length];
    const nx = q.y - p.y;
    const ny = p.x - q.x;
    const distance = nx * (a.x - p.x) + ny * (a.y - p.y); // > 0 : dehors
    const speed = nx * dx + ny * dy;
    if (Math.abs(speed) < 1e-9) {
      if (distance > 0) return null;
      continue;
    }
    const t = -distance / speed;
    if (speed < 0) enter = Math.max(enter, t);
    else exit = Math.min(exit, t);
    if (enter > exit) return null;
  }
  return enter;
}

// Garde la partie du polygone située du côté de la normale n,
// pour la droite des points p tels que p·n = offset.
export function clipHalf(polygon, n, offset) {
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i];
    const q = polygon[(i + 1) % polygon.length];
    const dp = p.x * n.x + p.y * n.y - offset;
    const dq = q.x * n.x + q.y * n.y - offset;
    if (dp >= 0) result.push(p);
    if ((dp >= 0) !== (dq >= 0)) {
      const t = dp / (dp - dq);
      result.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  }
  return result;
}
