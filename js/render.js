// Dessin sur le canvas. Aucune règle de jeu ici.

const TAU = Math.PI * 2;

function tracePolygon(ctx, polygon, scale = 1) {
  ctx.beginPath();
  polygon.forEach((p, i) => {
    if (i) ctx.lineTo(p.x * scale, p.y * scale);
    else ctx.moveTo(p.x * scale, p.y * scale);
  });
  ctx.closePath();
}

function popScale(age, duration) {
  const t = Math.min(1, age / duration) - 1;
  return Math.max(0.35, 1 + 2.7 * t * t * t + 1.7 * t * t);
}

export class Renderer {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.config = config;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.scale = 1;
  }

  // Renvoie la largeur du monde pour cette taille d'écran.
  resize(cssWidth, cssHeight) {
    const ratio = Math.min(window.devicePixelRatio || 1, this.config.perf.maxPixelRatio);
    this.canvas.width = Math.round(cssWidth * ratio);
    this.canvas.height = Math.round(cssHeight * ratio);
    this.scale = this.canvas.height / this.config.world.height;
    return this.canvas.width / this.scale;
  }

  draw(game, blade, now) {
    const { ctx, config } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.fillStyle = config.look.background;
    ctx.fillRect(0, 0, game.width, game.height);

    for (const h of game.halves) this.drawHalf(h, game.time);
    for (const n of game.numbers) this.drawNumber(n, game.time, n.color);
    for (const g of game.golds) this.drawGold(g, game.time);
    for (const s of game.slashes) this.drawSlash(s, game.time);
    for (const f of game.flashes) this.drawFlash(f, game.time);
    for (const stroke of blade.strokes) this.drawTrail(stroke.points, now);
  }

  label(value, r) {
    const { ctx, config } = this;
    ctx.fillStyle = config.look.ink;
    ctx.font = `800 ${r * (value < 10 ? 1.2 : 1.02)}px ${config.look.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, 0, r * (value < 10 ? 0.42 : 0.36));
  }

  drawNumber(n, time, fill) {
    const { ctx, config } = this;
    const pop = n.bornStroke === null ? 1 : popScale(time - n.bornAt, config.cut.popTime);
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.angle);
    ctx.scale(pop, pop);
    tracePolygon(ctx, n.shape, n.r);
    ctx.fillStyle = fill;
    ctx.fill();
    this.label(n.value, n.r);
    ctx.restore();
  }

  drawGold(g, time) {
    const { ctx, config } = this;
    const age = time - g.bornAt;
    const scale = popScale(age, config.cut.popTime) * (1 - 0.65 * g.flight * g.flight);
    ctx.save();
    ctx.globalAlpha = g.flight > 0.8 ? (1 - g.flight) * 5 : 1;
    ctx.translate(g.x, g.y);
    ctx.scale(scale, scale);
    tracePolygon(ctx, g.shape, g.r);
    ctx.fillStyle = config.gold.fill;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = config.gold.edge;
    ctx.stroke();
    this.label(g.value, g.r);
    ctx.restore();
  }

  drawHalf(h, time) {
    const { ctx, config } = this;
    const t = (time - h.bornAt) / config.cut.halfLife;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.translate(h.x, h.y);
    ctx.rotate(h.spin);
    tracePolygon(ctx, h.polygon);
    ctx.fillStyle = h.color;
    ctx.fill();
    ctx.clip();
    ctx.rotate(h.angle);
    this.label(h.value, h.r);
    ctx.restore();
  }

  drawSlash(s, time) {
    const { ctx, config } = this;
    const t = (time - s.bornAt) / config.cut.slashLife;
    const length = s.length * (0.8 + 0.4 * t);
    const width = 9 * (1 - t);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.atan2(s.dy, s.dx));
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.lineTo(0, -width);
    ctx.lineTo(length, 0);
    ctx.lineTo(0, width);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  // Contact avec un premier : forme blanchie et anneau au point d'impact.
  drawFlash(f, time) {
    const { ctx, config } = this;
    const t = (time - f.bornAt) / config.prime.flashLife;
    const n = f.target;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(n.angle);
    tracePolygon(ctx, n.shape, n.r);
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * (0.2 + 0.9 * t), 0, TAU);
    ctx.lineWidth = 8 * (1 - t);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }

  drawTrail(points, now) {
    const { blade } = this.config;
    if (points.length < 2) return;
    const path = smooth(points, blade.smoothing);
    this.drawRibbon(path, now, blade.glowWidth, blade.glowColor);
    this.drawRibbon(path, now, blade.coreWidth, blade.coreColor);
  }

  // Ruban effilé : large sous le doigt, nul à la queue.
  drawRibbon(path, now, width, color) {
    const { ctx } = this;
    const { trailLife } = this.config.blade;
    const left = [];
    const right = [];
    let half = 0;
    path.forEach((p, i) => {
      const before = path[Math.max(0, i - 1)];
      const after = path[Math.min(path.length - 1, i + 1)];
      const dx = after.x - before.x;
      const dy = after.y - before.y;
      const length = Math.hypot(dx, dy) || 1;
      const life = Math.min(1, Math.max(0, 1 - (now - p.t) / trailLife));
      half = (width / 2) * life * Math.min(1, (i / path.length) * 1.6);
      const nx = (-dy / length) * half;
      const ny = (dx / length) * half;
      left.push({ x: p.x + nx, y: p.y + ny });
      right.push({ x: p.x - nx, y: p.y - ny });
    });
    const head = path[path.length - 1];
    const tail = path[path.length - 2];
    const angle = Math.atan2(head.y - tail.y, head.x - tail.x);
    ctx.beginPath();
    left.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.arc(head.x, head.y, half, angle + Math.PI / 2, angle - Math.PI / 2, true);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
}

// Courbe de Catmull-Rom passant par tous les points du geste.
function smooth(points, steps) {
  const path = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      path.push({
        x: catmull(p0.x, p1.x, p2.x, p3.x, t),
        y: catmull(p0.y, p1.y, p2.y, p3.y, t),
        t: p1.t + (p2.t - p1.t) * t,
      });
    }
  }
  path.push(points[points.length - 1]);
  return path;
}

function catmull(a, b, c, d, t) {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t
    + (3 * b - a - 3 * c + d) * t * t * t);
}
