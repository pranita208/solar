/* ============================================================
   SOLARIS — Canvas Renderer
   Draws the solar system: Sun, orbits, planets, effects
   ============================================================ */

class SolarRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.starField = new StarField(canvas);

    // Viewport state
    this.viewX = 0;
    this.viewY = 0;
    this.zoom = 1;
    this.targetZoom = 1;
    this.targetX = 0;
    this.targetY = 0;

    // Planet angles
    this.angles = {};
    window.PLANETS.forEach(p => {
      this.angles[p.id] = p.startAngle;
    });

    // Interaction state
    this.hoveredPlanet = null;
    this.selectedPlanet = null;
    this.focusedPlanet = null;

    // Animation
    this.time = 0;
    this.speedMultiplier = 1;
    this.paused = false;

    // Pan
    this.isPanning = false;
    this.panStart = { x: 0, y: 0 };
    this.panOrigin = { x: 0, y: 0 };

    this.resize();
    this.bindEvents();
  }

  resize() {
    const canvas = this.canvas;
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    this.W = canvas.offsetWidth;
    this.H = canvas.offsetHeight;
    this.cx = this.W / 2 + this.viewX;
    this.cy = this.H / 2 + this.viewY;
    this.starField.resize();
  }

  bindEvents() {
    const canvas = this.canvas;

    // Scroll to zoom
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.001;
      this.targetZoom = Math.max(0.4, Math.min(3.5, this.targetZoom + delta * this.targetZoom));
      this.onZoomChange && this.onZoomChange(this.targetZoom);
    }, { passive: false });

    // Mouse move — hover detection
    canvas.addEventListener('mousemove', (e) => {
      if (this.isPanning) {
        this.targetX = this.panOrigin.x + (e.clientX - this.panStart.x);
        this.targetY = this.panOrigin.y + (e.clientY - this.panStart.y);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.updateHover(mx, my, e.clientX, e.clientY);
    });

    // Pan on middle-click or space+drag
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 1 || e.button === 0 && e.altKey) {
        this.isPanning = true;
        this.panStart = { x: e.clientX, y: e.clientY };
        this.panOrigin = { x: this.targetX, y: this.targetY };
        canvas.style.cursor = 'grabbing';
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.isPanning) {
        this.isPanning = false;
        canvas.style.cursor = 'crosshair';
      }
    });

    // Click — select planet
    canvas.addEventListener('click', (e) => {
      if (this.isPanning) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = this.hitTest(mx, my);
      this.onPlanetClick && this.onPlanetClick(hit);
    });

    canvas.addEventListener('mouseleave', () => {
      this.hoveredPlanet = null;
      this.onHoverChange && this.onHoverChange(null);
    });
  }

  // World → screen coordinate
  worldToScreen(wx, wy) {
    const cx = this.W / 2 + this.viewX;
    const cy = this.H / 2 + this.viewY;
    return {
      x: cx + wx * this.zoom,
      y: cy + wy * this.zoom,
    };
  }

  getPlanetWorldPos(planet) {
    const angle = this.angles[planet.id];
    return {
      x: Math.cos(angle) * planet.orbitRadius,
      y: Math.sin(angle) * planet.orbitRadius,
    };
  }

  hitTest(mx, my) {
    // Check Sun
    const sunScreen = this.worldToScreen(0, 0);
    const sunR = window.SUN.radius * this.zoom;
    if (Math.hypot(mx - sunScreen.x, my - sunScreen.y) < sunR + 10) {
      return { type: 'sun', data: window.SUN };
    }

    // Check planets (largest to smallest for click priority)
    const sorted = [...window.PLANETS].sort((a, b) => b.radius - a.radius);
    for (const planet of sorted) {
      const world = this.getPlanetWorldPos(planet);
      const screen = this.worldToScreen(world.x, world.y);
      const r = planet.radius * this.zoom + 10;
      if (Math.hypot(mx - screen.x, my - screen.y) < r) {
        return { type: 'planet', data: planet };
      }
    }
    return null;
  }

  updateHover(mx, my, clientX, clientY) {
    const hit = this.hitTest(mx, my);
    const prev = this.hoveredPlanet;
    this.hoveredPlanet = hit ? hit.data.id || 'sun' : null;

    if (this.hoveredPlanet !== prev) {
      this.onHoverChange && this.onHoverChange(hit, clientX, clientY);
    } else if (hit) {
      this.onHoverMove && this.onHoverMove(clientX, clientY);
    }
  }

  focusPlanet(planet) {
    this.focusedPlanet = planet ? planet.id : null;
    if (planet) {
      // Fly camera to planet
      const world = this.getPlanetWorldPos(planet);
      this.targetX = -world.x * this.targetZoom;
      this.targetY = -world.y * this.targetZoom;
      this.targetZoom = 1.8;
    } else {
      this.targetX = 0;
      this.targetY = 0;
      this.targetZoom = 1;
    }
    this.onZoomChange && this.onZoomChange(this.targetZoom);
  }

  centerView() {
    this.targetX = 0;
    this.targetY = 0;
    this.targetZoom = 1;
    this.focusedPlanet = null;
    this.onZoomChange && this.onZoomChange(1);
  }

  update(dt) {
    if (!this.paused) {
      // Advance orbital angles
      const baseSpeed = 0.0002;
      window.PLANETS.forEach(p => {
        // Real relative orbital speeds (kepler's 3rd law)
        const relSpeed = 1 / Math.pow(p.orbitalPeriod, 1);
        this.angles[p.id] += baseSpeed * relSpeed * this.speedMultiplier;
      });
      this.time += dt;
    }

    // Smooth zoom + pan
    this.zoom += (this.targetZoom - this.zoom) * 0.08;
    this.viewX += (this.targetX - this.viewX) * 0.08;
    this.viewY += (this.targetY - this.viewY) * 0.08;
  }

  draw() {
    const ctx = this.ctx;
    const W = this.W, H = this.H;
    const t = this.time * 0.001;

    ctx.clearRect(0, 0, W, H);

    // Star field
    this.starField.draw(t);

    ctx.save();

    const cx = W / 2 + this.viewX;
    const cy = H / 2 + this.viewY;

    // Draw orbit paths
    this.drawOrbits(ctx, cx, cy);

    // Draw Sun
    this.drawSun(ctx, cx, cy, t);

    // Draw planets
    window.PLANETS.forEach(planet => {
      this.drawPlanet(ctx, planet, cx, cy, t);
    });

    ctx.restore();
  }

  drawOrbits(ctx, cx, cy) {
    window.PLANETS.forEach(planet => {
      const r = planet.orbitRadius * this.zoom;
      const isFocused = this.focusedPlanet === planet.id;
      const isSelected = this.selectedPlanet === planet.id;
      const isHovered = this.hoveredPlanet === planet.id;

      let alpha = 0.12;
      if (isSelected || isFocused) alpha = 0.5;
      else if (isHovered) alpha = 0.28;
      else if (this.focusedPlanet && !isFocused) alpha = 0.03;

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 180, 255, ${alpha})`;
      ctx.lineWidth = isSelected ? 1.5 : 1;
      ctx.setLineDash(isSelected ? [] : [4, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbit label
      if (!this.focusedPlanet || isFocused) {
        const labelX = cx + r;
        const labelY = cy;
        ctx.font = '9px "Share Tech Mono"';
        ctx.fillStyle = `rgba(0, 180, 255, ${alpha * 2})`;
        ctx.textAlign = 'left';
        ctx.fillText(planet.name.toUpperCase(), labelX + 4, labelY + 3);
      }
    });
  }

  drawSun(ctx, cx, cy, t) {
    const r = window.SUN.radius * this.zoom;
    const isHovered = this.hoveredPlanet === 'sun';
    const isSelected = this.selectedPlanet === 'sun';

    // Corona outer glow
    const coronaCount = 3;
    for (let i = coronaCount; i >= 0; i--) {
      const coronaR = r * (2.5 - i * 0.4) + Math.sin(t * 2 + i) * r * 0.1;
      const alpha = 0.04 - i * 0.008;
      const grad = ctx.createRadialGradient(cx, cy, r, cx, cy, coronaR);
      grad.addColorStop(0, `rgba(255, 180, 0, ${alpha + (isHovered ? 0.02 : 0)})`);
      grad.addColorStop(1, 'rgba(255,100,0,0)');
      ctx.beginPath();
      ctx.arc(cx, cy, coronaR, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Sun body gradient
    const sunGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0, cx, cy, r);
    sunGrad.addColorStop(0, '#fff8e1');
    sunGrad.addColorStop(0.3, '#ffe57f');
    sunGrad.addColorStop(0.6, '#ffb300');
    sunGrad.addColorStop(1, '#e65100');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = sunGrad;
    ctx.fill();

    // Surface animation — granulation
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 5; i++) {
      const a = t * (0.3 + i * 0.1) + i * 1.2;
      const gx = cx + Math.cos(a) * r * 0.3;
      const gy = cy + Math.sin(a) * r * 0.3;
      const gGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 0.5);
      gGrad.addColorStop(0, 'rgba(255,255,0,0.8)');
      gGrad.addColorStop(1, 'rgba(255,100,0,0)');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(gx, gy, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Hover ring
    if (isHovered || isSelected) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? '#ffb300' : 'rgba(255,180,0,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  drawPlanet(ctx, planet, cx, cy, t) {
    const angle = this.angles[planet.id];
    const px = cx + Math.cos(angle) * planet.orbitRadius * this.zoom;
    const py = cy + Math.sin(angle) * planet.orbitRadius * this.zoom;
    const r = planet.radius * this.zoom;
    const isHovered = this.hoveredPlanet === planet.id;
    const isSelected = this.selectedPlanet === planet.id;
    const isFocused = this.focusedPlanet === planet.id;
    const isFaded = this.focusedPlanet && !isFocused;

    ctx.save();
    if (isFaded) ctx.globalAlpha = 0.15;

    // Planet glow
    if (isHovered || isSelected || isFocused) {
      const glowR = r * 3;
      const glow = ctx.createRadialGradient(px, py, r * 0.5, px, py, glowR);
      glow.addColorStop(0, `${planet.glowColor}40`);
      glow.addColorStop(1, `${planet.glowColor}00`);
      ctx.beginPath();
      ctx.arc(px, py, glowR, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }

    // Saturn rings (behind planet)
    if (planet.hasRings && r > 10) {
      this.drawSaturnRings(ctx, px, py, r, 'back');
    }

    // Planet body
    const grad = ctx.createRadialGradient(px - r * 0.3, py - r * 0.35, 0, px, py, r);
    grad.addColorStop(0, this.lighten(planet.color, 0.6));
    grad.addColorStop(0.5, planet.color);
    grad.addColorStop(1, this.darken(planet.color, 0.6));

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Jupiter bands
    if (planet.hasBands && r > 8) {
      this.drawJupiterBands(ctx, px, py, r, t);
    }

    // Atmosphere rim
    if (!isFaded) {
      const rimGrad = ctx.createRadialGradient(px, py, r * 0.75, px, py, r);
      rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
      rimGrad.addColorStop(1, `${planet.glowColor}30`);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = rimGrad;
      ctx.fill();
    }

    // Saturn rings (front)
    if (planet.hasRings && r > 10) {
      this.drawSaturnRings(ctx, px, py, r, 'front');
    }

    // Hover/select outline
    if (isHovered || isSelected) {
      ctx.beginPath();
      ctx.arc(px, py, r + 4, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? planet.glowColor : `${planet.glowColor}90`;
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.stroke();
    }

    // Selection pulse
    if (isSelected) {
      const pulseR = r + 8 + Math.sin(t * 3) * 4;
      ctx.beginPath();
      ctx.arc(px, py, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = `${planet.glowColor}40`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawSaturnRings(ctx, px, py, r, side) {
    const ringRX = r * 2.4;
    const ringRY = r * 0.45;

    ctx.save();
    ctx.translate(px, py);

    const ringColors = [
      { inner: 1.25, outer: 1.5, color: 'rgba(180,160,110,0.5)', label: 'B' },
      { inner: 1.5, outer: 1.9, color: 'rgba(200,180,130,0.6)', label: 'A' },
      { inner: 2.0, outer: 2.4, color: 'rgba(160,140,100,0.3)', label: 'outer' },
    ];

    for (const ring of ringColors) {
      const innerRX = r * ring.inner * (ringRX / (r * 2.4));
      const outerRX = r * ring.outer * (ringRX / (r * 2.4));

      if (side === 'back') {
        ctx.save();
        ctx.beginPath();
        // Clip to top half
        ctx.rect(-outerRX - 4, -ringRY - 4, (outerRX + 4) * 2, ringRY + 4);
        ctx.clip();
        this.drawEllipticRing(ctx, outerRX, innerRX, ringRY / outerRX, ring.color);
        ctx.restore();
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-outerRX - 4, 0, (outerRX + 4) * 2, ringRY + 4);
        ctx.clip();
        this.drawEllipticRing(ctx, outerRX, innerRX, ringRY / outerRX, ring.color);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  drawEllipticRing(ctx, outerRX, innerRX, aspect, color) {
    const outerRY = outerRX * aspect;
    const innerRY = innerRX * aspect;
    ctx.save();
    ctx.scale(1, aspect);
    ctx.beginPath();
    ctx.ellipse(0, 0, outerRX, outerRX, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 0, innerRX, innerRX, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill('evenodd');
    ctx.restore();
  }

  drawJupiterBands(ctx, px, py, r, t) {
    const bands = [
      { y: -0.6, h: 0.25, color: 'rgba(180,130,80,0.25)' },
      { y: -0.15, h: 0.2, color: 'rgba(200,150,90,0.2)' },
      { y: 0.1, h: 0.3, color: 'rgba(160,110,60,0.22)' },
      { y: 0.5, h: 0.2, color: 'rgba(180,140,85,0.2)' },
    ];

    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.clip();

    for (const band of bands) {
      const by = py + band.y * r;
      const bh = band.h * r;
      ctx.fillStyle = band.color;
      ctx.fillRect(px - r, by - bh / 2, r * 2, bh);
    }

    // Great Red Spot
    const spotX = px + Math.cos(t * 0.5) * r * 0.3;
    const spotY = py + r * 0.1;
    const spotGrad = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, r * 0.18);
    spotGrad.addColorStop(0, 'rgba(180,60,40,0.5)');
    spotGrad.addColorStop(1, 'rgba(180,60,40,0)');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.ellipse(spotX, spotY, r * 0.18, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  lighten(hex, amount) {
    const [r, g, b] = this.hexToRgb(hex);
    return `rgb(${Math.min(255, r + (255 - r) * amount)}, ${Math.min(255, g + (255 - g) * amount)}, ${Math.min(255, b + (255 - b) * amount)})`;
  }

  darken(hex, amount) {
    const [r, g, b] = this.hexToRgb(hex);
    return `rgb(${r * (1 - amount)}, ${g * (1 - amount)}, ${b * (1 - amount)})`;
  }

  hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
}

window.SolarRenderer = SolarRenderer;
