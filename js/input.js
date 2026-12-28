// Gestes : transforme les Pointer Events en segments de lame.
// Chaque contact forme un geste distinct, ce qui autorise plusieurs doigts.

export class Blade {
  constructor(canvas, config, toWorld) {
    this.config = config;
    this.toWorld = toWorld;
    this.active = new Map();
    this.strokes = []; // gestes en cours et traînées qui s'effacent
    this.nextId = 1;

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      canvas.setPointerCapture?.(e.pointerId);
      const stroke = { id: this.nextId++, points: [], cursor: 0 };
      this.active.set(e.pointerId, stroke);
      this.strokes.push(stroke);
      this.add(stroke, e);
    });
    canvas.addEventListener('pointermove', (e) => {
      const stroke = this.active.get(e.pointerId);
      if (!stroke) return;
      // Les positions intermédiaires rendent la traînée et la coupe plus précises.
      const events = e.getCoalescedEvents?.() ?? [];
      for (const event of events.length ? events : [e]) this.add(stroke, event);
    });
    canvas.addEventListener('pointerup', (e) => {
      const stroke = this.active.get(e.pointerId);
      if (stroke) this.add(stroke, e);
      this.active.delete(e.pointerId);
    });
    canvas.addEventListener('pointercancel', (e) => this.active.delete(e.pointerId));

    // iOS ignore parfois touch-action : on bloque aussi à la source.
    const block = (e) => e.preventDefault();
    canvas.addEventListener('touchstart', block, { passive: false });
    document.addEventListener('touchmove', block, { passive: false });
    document.addEventListener('gesturestart', block);
    document.addEventListener('dblclick', block);
    document.addEventListener('contextmenu', block);
  }

  add(stroke, event) {
    const point = this.toWorld(event.clientX, event.clientY);
    const last = stroke.points[stroke.points.length - 1];
    if (last && last.x === point.x && last.y === point.y) return;
    point.t = event.timeStamp / 1000;
    stroke.points.push(point);
  }

  // Envoie au jeu les segments reçus depuis la dernière image.
  apply(game) {
    const { minSpeed, directionWindow } = this.config.blade;
    for (const stroke of this.strokes) {
      const { points } = stroke;
      for (let i = Math.max(1, stroke.cursor); i < points.length; i++) {
        const to = points[i];
        // Angle et vitesse mesurés sur une courte fenêtre, pour ignorer le tremblement.
        let start = i - 1;
        while (start > 0 && to.t - points[start].t < directionWindow) start--;
        const dx = to.x - points[start].x;
        const dy = to.y - points[start].y;
        const distance = Math.hypot(dx, dy);
        const speed = distance / Math.max(to.t - points[start].t, 0.004);
        if (distance > 3 && speed >= minSpeed) {
          game.swipe(stroke.id, points[i - 1], to, { x: dx / distance, y: dy / distance });
        }
      }
      stroke.cursor = points.length;
    }
  }

  // Efface les points trop vieux. Le dernier point d'un geste en cours est
  // conservé : c'est le départ du prochain segment.
  expire(now) {
    const { trailLife } = this.config.blade;
    const active = new Set(this.active.values());
    this.strokes = this.strokes.filter((stroke) => {
      const keep = active.has(stroke) ? 1 : 0;
      let drop = 0;
      while (drop < stroke.points.length - keep && now - stroke.points[drop].t > trailLife) drop++;
      stroke.points.splice(0, drop);
      stroke.cursor = Math.max(0, stroke.cursor - drop);
      return stroke.points.length > 0;
    });
  }

  reset() {
    this.active.clear();
    this.strokes = [];
  }
}
