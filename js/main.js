import { CONFIG } from './config.js';
import { Game } from './game.js';
import { Blade } from './input.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('stage');
const pauseScreen = document.getElementById('pause');
const safeArea = document.getElementById('safe-area');
const fpsLabel = document.getElementById('fps');

const game = new Game(CONFIG);
const renderer = new Renderer(canvas, CONFIG);
let bounds = canvas.getBoundingClientRect();
const blade = new Blade(canvas, CONFIG, (clientX, clientY) => {
  const scale = CONFIG.world.height / bounds.height;
  return { x: (clientX - bounds.left) * scale, y: (clientY - bounds.top) * scale };
});

function resize() {
  bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const width = renderer.resize(bounds.width, bounds.height);
  const inset = parseFloat(getComputedStyle(safeArea).paddingTop) || 0;
  game.resize(width, inset * (CONFIG.world.height / bounds.height));
}
new ResizeObserver(resize).observe(canvas);
resize();

let paused = false;
function setPaused(value) {
  paused = value;
  pauseScreen.hidden = !value;
  blade.reset();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setPaused(true);
});
pauseScreen.addEventListener('click', () => setPaused(false));

const debug = new URLSearchParams(location.search).has('debug');
if (debug) {
  fpsLabel.hidden = false;
  window.premiers = { game, blade };
}
let frames = 0;
let fpsSince = performance.now();
function countFrame(now) {
  frames++;
  if (now - fpsSince < 500) return;
  fpsLabel.textContent = `${Math.round((frames * 1000) / (now - fpsSince))} images/s`;
  frames = 0;
  fpsSince = now;
}

let last = performance.now();
function frame() {
  const now = performance.now();
  const dt = Math.min((now - last) / 1000, CONFIG.perf.maxStep);
  last = now;
  if (!paused) {
    game.update(dt);
    blade.apply(game);
  }
  blade.expire(now / 1000);
  renderer.draw(game, blade, now / 1000);
  if (debug) countFrame(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
