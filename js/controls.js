/* ============================================================
   SOLARIS — Controls Logic
   Zoom, time, planet navigation
   ============================================================ */

class Controls {
  constructor(renderer) {
    this.renderer = renderer;
    this.speedLevels = [0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 50];
    this.speedIndex = 3; // Default 1×
    this.paused = false;

    this.buildPlanetPills();
    this.bindControls();
    this.updateSpeedUI();
    this.updateZoomUI(1);
  }

  buildPlanetPills() {
    const container = document.getElementById('planet-pills');
    container.innerHTML = '';

    window.PLANETS.forEach(planet => {
      const pill = document.createElement('button');
      pill.className = 'planet-pill';
      pill.dataset.id = planet.id;
      pill.style.setProperty('--pill-color', planet.color);
      pill.innerHTML = `
        <span class="planet-pill-dot" style="background:${planet.color}; box-shadow: 0 0 6px ${planet.color}"></span>
        ${planet.name.toUpperCase()}
      `;
      pill.addEventListener('click', () => {
        this.selectPill(planet.id);
        if (this.onPlanetPillClick) this.onPlanetPillClick(planet);
      });
      container.appendChild(pill);
    });
  }

  selectPill(id) {
    document.querySelectorAll('.planet-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.id === id);
    });
  }

  clearPills() {
    document.querySelectorAll('.planet-pill').forEach(p => p.classList.remove('active'));
  }

  bindControls() {
    // Zoom
    document.getElementById('zoom-in-btn').addEventListener('click', () => {
      this.renderer.targetZoom = Math.min(3.5, this.renderer.targetZoom * 1.3);
      this.updateZoomUI(this.renderer.targetZoom);
    });

    document.getElementById('zoom-out-btn').addEventListener('click', () => {
      this.renderer.targetZoom = Math.max(0.4, this.renderer.targetZoom / 1.3);
      this.updateZoomUI(this.renderer.targetZoom);
    });

    document.getElementById('center-btn').addEventListener('click', () => {
      this.renderer.centerView();
      this.clearPills();
      this.updateZoomUI(1);
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
      this.renderer.centerView();
      this.clearPills();
      this.updateZoomUI(1);
      this.speedIndex = 3;
      this.renderer.speedMultiplier = 1;
      this.paused = false;
      this.renderer.paused = false;
      this.updateSpeedUI();
      document.getElementById('play-icon').textContent = '❙❙';
      document.getElementById('play-btn').classList.remove('paused');
    });

    // Play/Pause
    document.getElementById('play-btn').addEventListener('click', () => {
      this.paused = !this.paused;
      this.renderer.paused = this.paused;
      document.getElementById('play-icon').textContent = this.paused ? '▶' : '❙❙';
      document.getElementById('play-btn').classList.toggle('paused', this.paused);
    });

    // Speed
    document.getElementById('slow-btn').addEventListener('click', () => {
      this.speedIndex = Math.max(0, this.speedIndex - 1);
      this.applySpeed();
    });

    document.getElementById('fast-btn').addEventListener('click', () => {
      this.speedIndex = Math.min(this.speedLevels.length - 1, this.speedIndex + 1);
      this.applySpeed();
    });

    // Renderer zoom callback
    this.renderer.onZoomChange = (z) => this.updateZoomUI(z);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      switch (e.key) {
        case ' ':
          e.preventDefault();
          document.getElementById('play-btn').click();
          break;
        case '+': case '=':
          document.getElementById('zoom-in-btn').click();
          break;
        case '-':
          document.getElementById('zoom-out-btn').click();
          break;
        case 'ArrowRight':
          document.getElementById('fast-btn').click();
          break;
        case 'ArrowLeft':
          document.getElementById('slow-btn').click();
          break;
        case 'Escape':
          document.getElementById('center-btn').click();
          if (this.onEscape) this.onEscape();
          break;
      }
    });
  }

  applySpeed() {
    const speed = this.speedLevels[this.speedIndex];
    this.renderer.speedMultiplier = speed;
    this.updateSpeedUI();
  }

  updateSpeedUI() {
    const speed = this.speedLevels[this.speedIndex];
    const label = speed < 1 ? `${speed}×` : `${speed}×`;
    document.getElementById('speed-display').textContent = label;

    const pct = (this.speedIndex / (this.speedLevels.length - 1)) * 100;
    document.getElementById('speed-fill').style.width = pct + '%';
  }

  updateZoomUI(z) {
    document.getElementById('zoom-display').textContent = Math.round(z * 100) + '%';
  }

  updateSimDate(timeMs) {
    // Sim time: each real second = a few sim days
    const simDays = Math.floor(timeMs * 0.001 * this.renderer.speedMultiplier * 10) % 365;
    const simYear = 2024 + Math.floor(timeMs * 0.001 * this.renderer.speedMultiplier * 10 / 365);
    document.getElementById('sim-date').textContent =
      `${simYear}.${String(simDays + 1).padStart(3, '0')}`;
  }
}

window.Controls = Controls;
