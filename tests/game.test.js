import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/config.js';
import { Game } from '../js/game.js';
import { SHAPES, clipHalf, placeShape, segmentHit } from '../js/geometry.js';

const RIGHT = { x: 1, y: 0 };
const area = (p) => Math.abs(p.reduce((s, a, i) => {
  const b = p[(i + 1) % p.length];
  return s + a.x * b.y - b.x * a.y;
}, 0)) / 2;

function gameWith(value) {
  const game = new Game(CONFIG);
  game.nextWaveAt = Infinity;
  const n = game.launch(value, 0.5);
  Object.assign(n, { x: 300, y: 500, vx: 0, vy: 0 });
  return game;
}
const sweep = (game, stroke, y = 500) => game.swipe(stroke, { x: 0, y }, { x: 600, y }, RIGHT);

test('un geste rapide ne passe pas à travers une forme', () => {
  for (const shape of SHAPES) {
    const polygon = placeShape(shape, 300, 500, 80, 0.1);
    assert.ok(segmentHit({ x: 0, y: 500 }, { x: 600, y: 500 }, polygon) > 0.3);
    assert.equal(segmentHit({ x: 0, y: 700 }, { x: 600, y: 700 }, polygon), null);
    assert.equal(segmentHit({ x: 0, y: 500 }, { x: 100, y: 500 }, polygon), null);
    assert.equal(segmentHit({ x: 295, y: 500 }, { x: 305, y: 500 }, polygon), 0);
  }
});

test('les deux moitiés recomposent la forme', () => {
  const n = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
  for (const shape of SHAPES) {
    const sum = area(clipHalf(shape, n, 0.3)) + area(clipHalf(shape, { x: -n.x, y: -n.y }, -0.3));
    assert.ok(Math.abs(sum - area(shape)) < 1e-9);
  }
});

test('12 donne 3 (doré) et 4 (tranchable)', () => {
  const game = gameWith(12);
  sweep(game, 1);
  assert.deepEqual(game.golds.map((g) => g.value), [3]);
  assert.deepEqual(game.numbers.map((n) => n.value), [4]);
});

test('un geste ne tranche pas aussitôt le morceau qu\'il a créé', () => {
  const game = gameWith(36);
  sweep(game, 1);
  assert.equal(sweep(game, 1), 0);
  assert.equal(sweep(game, 2), 2, 'un nouveau geste peut trancher tout de suite');

  const waiting = gameWith(12);
  sweep(waiting, 1);
  waiting.update(0.05); // micro-arrêt
  for (let i = 0; i < 10; i++) waiting.update(0.016);
  assert.equal(sweep(waiting, 1, waiting.numbers[0].y), 1, 'le même geste après le délai');
});

test('un premier lancé résiste et n\'est touché qu\'une fois', () => {
  const game = gameWith(17);
  assert.equal(sweep(game, 1), 1);
  assert.equal(sweep(game, 1), 0);
  assert.deepEqual(game.numbers.map((n) => n.value), [17]);
  assert.equal(game.golds.length, 0);
});

test('la trajectoire ne dépend pas du nombre d\'images par seconde', () => {
  const positions = [30, 60, 120].map((fps) => {
    const game = gameWith(8);
    game.numbers[0].vy = -600;
    for (let i = 0; i < fps; i++) game.update(1 / fps);
    return game.numbers[0].y;
  });
  assert.ok(Math.max(...positions) - Math.min(...positions) < 0.001);
});

test('les nombres lancés restent visibles et ne valent jamais 1', () => {
  for (const width of [450, 600, 1800]) {
    const game = new Game(CONFIG);
    game.resize(width, 60);
    for (let i = 0; i < 60 * 120; i++) {
      game.update(1 / 60);
      for (const n of game.numbers) {
        assert.ok(n.value >= 4 && n.value <= 50);
        assert.ok(n.x > n.r * 0.9 && n.x < width - n.r * 0.9);
        assert.ok(n.y > game.safeTop + n.r);
      }
    }
    assert.ok(game.waveIndex > 20);
  }
});
