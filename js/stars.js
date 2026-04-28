/* ============================================================
   SOLARIS — Star Field Generator
   ============================================================ */

class StarField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    this.nebulae = [];
    this.init();
  }

  init() {
    this.generateStars(800);
    this.generateNebulae(4);
  }

  generateStars(count) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.stars = [];

    for (let i = 0; i < count; i++) {
      const size = Math.random();
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: size < 0.7 ? 0.4 : size < 0.9 ? 0.8 : 1.4,
        brightness: 0.3 + Math.random() * 0.7,
        twinkleSpeed: 0.5 + Math.random() * 2,
        twinkleOffset: Math.random() * Math.PI * 2,
        color: this.randomStarColor(),
      });
    }
  }

  generateNebulae(count) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.nebulae = [];

    const colors = [
      [0, 100, 200],
      [100, 0, 150],
      [0, 60, 120],
      [50, 0, 80],
    ];

    for (let i = 0; i < count; i++) {
      const [r, g, b] = colors[i % colors.length];
      this.nebulae.push({
        x: 100 + Math.random() * (w - 200),
        y: 100 + Math.random() * (h - 200),
        rx: 200 + Math.random() * 300,
        ry: 150 + Math.random() * 200,
        r, g, b,
        opacity: 0.03 + Math.random() * 0.04,
      });
    }
  }

  randomStarColor() {
    const r = Math.random();
    if (r < 0.6) return '#ffffff';
    if (r < 0.7) return '#b0d0ff'; // blue-white
    if (r < 0.8) return '#ffd0a0'; // orange
    if (r < 0.9) return '#ffe0c0'; // yellow-white
    return '#ffb0b0'; // red
  }

  resize() {
    this.generateStars(800);
    this.generateNebulae(4);
  }

  draw(t) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Deep space background
    ctx.fillStyle = '#00000f';
    ctx.fillRect(0, 0, w, h);

    // Nebulae
    for (const neb of this.nebulae) {
      const grad = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, Math.max(neb.rx, neb.ry));
      grad.addColorStop(0, `rgba(${neb.r},${neb.g},${neb.b},${neb.opacity})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.scale(neb.rx / neb.ry, 1);
      const scaleX = neb.rx / neb.ry;
      ctx.beginPath();
      ctx.ellipse(neb.x / scaleX, neb.y, neb.ry, neb.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }

    // Stars
    for (const star of this.stars) {
      const twinkle = 0.7 + 0.3 * Math.sin(t * star.twinkleSpeed + star.twinkleOffset);
      const alpha = star.brightness * twinkle;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();

      // Glow for bright stars
      if (star.radius > 1.2) {
        const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.radius * 4);
        glow.addColorStop(0, `rgba(255,255,255,${0.2 * alpha})`);
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}

window.StarField = StarField;
