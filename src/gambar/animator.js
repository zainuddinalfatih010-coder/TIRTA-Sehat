const SHARPNESS = [2, 1.5, 1];
const SLOW_MS = 15;
const SAMPLE = 50;

/**
 * Menggambar ulang satu kanvas selama ada gerak. Berhenti saat tab tersembunyi, kanvas di luar layar,
 * atau draw() menjawab false. Kalau perangkatnya lambat, ketajamannya diturunkan bertahap.
 */
export class Animator {
  constructor(canvas, draw) {
    this.canvas = canvas;
    this.draw = draw;
    this.context = canvas.getContext("2d");
    this.level = 0;
    this.cost = [];
    this.seen = true;
    this.stillness = matchMedia("(prefers-reduced-motion: reduce)");
    this.sizes = new ResizeObserver(this.wake);
    this.sizes.observe(canvas);
    this.view = new IntersectionObserver(([entry]) => { this.seen = entry.isIntersecting; this.wake(); });
    this.view.observe(canvas);
    document.addEventListener("visibilitychange", this.wake);
    this.stillness.addEventListener("change", this.wake);
  }

  wake = () => {
    if (!this.frame && this.seen && !document.hidden) this.frame = requestAnimationFrame(this.tick);
  };

  tick = (now) => {
    this.frame = 0;
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, SHARPNESS[this.level]);
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.context.clearRect(0, 0, width, height);

    const still = this.stillness.matches;
    const dt = Math.min(0.05, (now - (this.last ?? now)) / 1000);
    const started = performance.now();
    const moving = this.draw(this.context, { width, height, dt, time: now / 1000, still });
    this.measure(performance.now() - started);
    this.last = moving && !still ? now : undefined;
    if (moving && !still) this.wake();
  };

  measure(cost) {
    this.cost.push(cost);
    if (this.cost.length < SAMPLE) return;
    const average = this.cost.reduce((sum, value) => sum + value, 0) / SAMPLE;
    if (average > SLOW_MS && this.level < SHARPNESS.length - 1) this.level += 1;
    this.cost = [];
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.sizes.disconnect();
    this.view.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
    this.stillness.removeEventListener("change", this.wake);
  }
}

/** Mendekati nilai tujuan dengan halus. speed 5 berarti sampai dalam kira-kira satu detik. */
export const glide = (value, goal, dt, speed) => value + (goal - value) * (1 - Math.exp(-dt * speed));

/** Sedikit melewati tujuan lalu kembali, untuk benda yang baru muncul. t dari 0 sampai 1. */
export const bounce = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
