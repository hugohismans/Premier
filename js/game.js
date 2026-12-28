// Simulation du jeu, sans DOM ni canvas.

import { balancedPair, isPrime } from './numbers.js';
import { SHAPES, clipHalf, placeShape, segmentHit } from './geometry.js';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export class Game {
  constructor(config, random = Math.random) {
    this.config = config;
    this.random = random;
    this.width = 600;
    this.height = config.world.height;
    this.safeTop = 0;
    this.time = 0; // temps de jeu : figé pendant un micro-arrêt
    this.freeze = 0;
    this.numbers = []; // nombres et morceaux tranchables, ou premiers lancés
    this.golds = []; // morceaux premiers, intouchables
    this.halves = [];
    this.slashes = [];
    this.flashes = [];
    this.pending = []; // lancers programmés de la vague en cours
    this.waveIndex = 0;
    this.nextWaveAt = config.launch.firstDelay;
    this.lastColor = null;
  }

  resize(width, safeTop) {
    const ratio = width / this.width;
    for (const list of [this.numbers, this.golds, this.halves, this.slashes, this.flashes]) {
      for (const item of list) item.x *= ratio;
    }
    this.width = width;
    this.safeTop = safeTop;
  }

  get fieldWidth() {
    return Math.min(this.width, this.config.world.maxFieldWidth);
  }

  get radius() {
    return this.fieldWidth * this.config.size.radius;
  }

  get goldTarget() {
    return { x: this.width / 2, y: this.safeTop + 45 };
  }

  between(min, max) {
    return min + this.random() * (max - min);
  }

  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }

  // --- Lancers ---

  nextWave() {
    const { waves, launch } = this.config;
    const intro = waves.intro[this.waveIndex++];
    const size = Math.floor(this.between(waves.sizeMin, waves.sizeMax + 1));
    const values = intro ?? Array.from({ length: size }, () => this.randomValue());
    // Une colonne par nombre, dans un ordre mélangé, pour éviter les superpositions.
    const lanes = values.map((_, i) => i);
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }
    this.pending = values.map((value, i) => ({
      value,
      lane: (lanes[i] + 0.5) / values.length,
      at: this.time + i * launch.stagger,
    }));
  }

  randomValue() {
    const { min, max, primeChance } = this.config.waves;
    const wantPrime = this.random() < primeChance;
    const pool = [];
    for (let n = min; n <= max; n++) if (isPrime(n) === wantPrime) pool.push(n);
    return this.pick(pool);
  }

  launch(value, lane) {
    const { launch, world } = this.config;
    const r = this.radius;
    const field = this.fieldWidth;
    const left = (this.width - field) / 2;
    const margin = r * 1.2;
    const span = field - margin * 2;
    const from = left + margin + span * clamp(lane + this.between(-0.08, 0.08), 0, 1);
    const to = clamp(
      from + this.between(-1, 1) * launch.drift * field,
      left + margin,
      left + field - margin,
    );
    const y = this.height + r * 1.3;
    const apex = Math.max(
      this.height * this.between(launch.apexMin, launch.apexMax),
      this.safeTop + r * 1.5,
    );
    const vy = -Math.sqrt(2 * world.gravity * (y - apex));
    const flight = (-2 * vy) / world.gravity;
    const colors = this.config.look.colors.filter((c) => c !== this.lastColor);
    this.lastColor = this.pick(colors);
    const number = this.makeNumber(value, from, y, r, this.lastColor, this.pick(SHAPES));
    number.vx = (to - from) / flight;
    number.vy = vy;
    this.numbers.push(number);
    return number;
  }

  makeNumber(value, x, y, r, color, shape) {
    return {
      value, x, y, r, color, shape,
      vx: 0,
      vy: 0,
      angle: 0,
      phase: this.random() * Math.PI * 2,
      bornAt: this.time,
      bornStroke: null, // geste qui a créé ce morceau
      immuneUntil: 0,
    };
  }

  // --- Temps ---

  update(realDt) {
    const frozen = Math.min(this.freeze, realDt);
    this.freeze -= frozen;
    const dt = realDt - frozen;
    if (dt <= 0) return;
    this.time += dt;

    for (const n of this.numbers) this.moveNumber(n, dt);
    this.numbers = this.numbers.filter((n) => n.vy < 0 || n.y < this.height + n.r * 1.4);

    const { gold, cut, prime, world } = this.config;
    for (const g of this.golds) this.moveGold(g, dt);
    this.golds = this.golds.filter((g) => this.time - g.bornAt < gold.hold + gold.flight);

    for (const h of this.halves) {
      h.x += h.vx * dt;
      h.y += h.vy * dt + 0.5 * world.gravity * dt * dt;
      h.vy += world.gravity * dt;
      h.spin += h.spinSpeed * dt;
    }
    this.halves = this.halves.filter((h) => this.time - h.bornAt < cut.halfLife);
    this.slashes = this.slashes.filter((s) => this.time - s.bornAt < cut.slashLife);
    this.flashes = this.flashes.filter((f) => this.time - f.bornAt < prime.flashLife);

    this.pending = this.pending.filter((p) => {
      if (p.at > this.time) return true;
      this.launch(p.value, p.lane);
      return false;
    });
    if (this.pending.length || this.numbers.length) {
      this.nextWaveAt = this.time + this.config.launch.gap;
    } else if (this.time >= this.nextWaveAt) {
      this.nextWave();
    }
  }

  moveNumber(n, dt) {
    const { world, launch } = this.config;
    n.x += n.vx * dt;
    n.y += n.vy * dt + 0.5 * world.gravity * dt * dt;
    n.vy += world.gravity * dt;
    if ((n.x < n.r && n.vx < 0) || (n.x > this.width - n.r && n.vx > 0)) {
      n.vx *= -world.wallBounce;
    }
    n.angle = Math.sin(n.phase + (this.time - n.bornAt) * launch.tiltSpeed) * launch.maxTilt;
  }

  moveGold(g, dt) {
    const { hold, flight } = this.config.gold;
    const age = this.time - g.bornAt;
    if (age < hold) {
      // Élan amorti : le morceau s'écarte puis se pose, bien lisible.
      const drag = Math.exp(-7 * dt);
      g.x = clamp(g.x + g.vx * dt, g.r, this.width - g.r);
      g.y += g.vy * dt;
      g.vx *= drag;
      g.vy *= drag;
      g.fromX = g.x;
      g.fromY = g.y;
      return;
    }
    const t = Math.min(1, (age - hold) / flight);
    const ease = t * t * (3 - 2 * t) * t;
    const target = this.goldTarget;
    g.x = g.fromX + (target.x - g.fromX) * ease;
    g.y = g.fromY + (target.y - g.fromY) * ease;
    g.flight = t;
  }

  // --- Lame ---

  // Applique un segment du geste. `direction` est l'angle lissé, normalisé.
  swipe(strokeId, a, b, direction) {
    const { hitScale } = this.config.size;
    const hits = [];
    for (const n of this.numbers) {
      if (!this.canTouch(n, strokeId)) continue;
      const t = segmentHit(a, b, placeShape(n.shape, n.x, n.y, n.r * hitScale, n.angle));
      if (t !== null) hits.push({ n, t });
    }
    hits.sort((p, q) => p.t - q.t);
    for (const { n, t } of hits) {
      const point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (isPrime(n.value)) this.hitPrime(n, point, direction);
      else this.cut(n, strokeId, point, direction);
    }
    return hits.length;
  }

  canTouch(n, strokeId) {
    if (this.time < n.immuneUntil) return false;
    const fresh = this.time - n.bornAt < this.config.blade.sameStrokeDelay;
    return !(fresh && n.bornStroke === strokeId);
  }

  cut(n, strokeId, point, direction) {
    const { cut, world, size } = this.config;
    // Normale à la coupe, toujours orientée vers la droite de l'écran.
    let normal = { x: -direction.y, y: direction.x };
    if (normal.x < 0) normal = { x: -normal.x, y: -normal.y };
    const limit = n.r * cut.maxOffset;
    const offset = clamp(
      (point.x - n.x) * normal.x + (point.y - n.y) * normal.y,
      -limit,
      limit,
    );

    this.numbers.splice(this.numbers.indexOf(n), 1);
    this.freeze = Math.max(this.freeze, cut.hitStop);

    const outline = placeShape(n.shape, 0, 0, n.r, n.angle);
    for (const side of [-1, 1]) {
      const facing = { x: normal.x * side, y: normal.y * side };
      this.halves.push({
        polygon: clipHalf(outline, facing, offset * side),
        value: n.value, r: n.r, color: n.color, angle: n.angle,
        x: n.x,
        y: n.y,
        vx: n.vx * cut.halfInherit + facing.x * cut.halfSpeed,
        vy: n.vy * cut.halfInherit + facing.y * cut.halfSpeed,
        spin: 0,
        spinSpeed: side * cut.halfSpin,
        bornAt: this.time,
      });
    }
    this.slashes.push({
      x: n.x + normal.x * offset,
      y: n.y + normal.y * offset,
      dx: direction.x,
      dy: direction.y,
      length: n.r * 2.1,
      bornAt: this.time,
    });

    // Rebond des morceaux, limité pour qu'ils restent sous le haut de l'écran.
    const ceiling = this.safeTop + n.r * 1.2;
    const rise = clamp(n.y - ceiling, cut.pieceMinRise, cut.pieceRise);
    const up = -Math.sqrt(2 * world.gravity * rise);
    const r = this.radius * size.pieceScale;
    // Même pour une coupe horizontale, les morceaux partent à gauche et à droite.
    const spreadX = Math.max(normal.x, 0.7);
    balancedPair(n.value).forEach((value, i) => {
      const side = i === 0 ? -1 : 1;
      const piece = this.makeNumber(value, n.x + side * spreadX * r * 0.7, n.y, r, n.color, n.shape);
      piece.y += side * normal.y * r * 0.4;
      piece.x = clamp(piece.x, r, this.width - r);
      piece.bornStroke = strokeId;
      piece.phase = 0;
      if (isPrime(value)) {
        piece.vx = side * spreadX * cut.pieceSpread * 1.8;
        piece.vy = side * normal.y * cut.pieceSpread - 120;
        piece.flight = 0;
        piece.fromX = piece.x;
        piece.fromY = piece.y;
        this.golds.push(piece);
      } else {
        piece.vx = side * spreadX * cut.pieceSpread;
        piece.vy = up;
        this.numbers.push(piece);
      }
    });
  }

  hitPrime(n, point, direction) {
    const { prime } = this.config;
    n.immuneUntil = this.time + prime.immunity;
    n.vx = clamp(n.vx + direction.x * prime.knock, -prime.knock, prime.knock);
    n.vy = Math.min(n.vy, 0) * 0.5 - prime.knockUp;
    this.freeze = Math.max(this.freeze, prime.hitStop);
    this.flashes.push({ x: point.x, y: point.y, r: n.r, target: n, bornAt: this.time });
  }
}
