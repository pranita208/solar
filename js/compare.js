/* ============================================================
   SOLARIS — Planet Compare Logic
   ============================================================ */

class PlanetCompare {
  constructor() {
    this.panel = document.getElementById('compare-panel');
    this.body = document.getElementById('compare-body');
    this.closeBtn = document.getElementById('compare-close');
    this.openBtn = document.getElementById('compare-btn');
    this.planets = [];

    this.closeBtn.addEventListener('click', () => this.close());
    this.openBtn.addEventListener('click', () => this.toggle());
  }

  toggle() {
    if (this.panel.classList.contains('open')) {
      this.close();
    } else {
      this.open();
    }
  }

  open() {
    this.panel.classList.add('open');
    document.getElementById('compare-btn').classList.add('active');
    this.render();
  }

  close() {
    this.panel.classList.remove('open');
    document.getElementById('compare-btn').classList.remove('active');
  }

  addPlanet(data) {
    if (this.planets.find(p => p.id === data.id)) return;
    if (this.planets.length >= 2) this.planets.shift();
    this.planets.push(data);
    this.render();
    if (!this.panel.classList.contains('open')) {
      this.open();
    }
  }

  render() {
    this.body.innerHTML = '';

    if (this.planets.length === 0) {
      this.body.innerHTML = `
        <div class="compare-empty">
          ⊕ SELECT PLANETS FROM THE DETAIL PANEL<br>
          TO COMPARE THEIR STATS SIDE BY SIDE
        </div>`;
      return;
    }

    const container = document.createElement('div');
    container.className = 'compare-columns';

    // Slots
    for (let slot = 0; slot < 2; slot++) {
      const planet = this.planets[slot];
      if (planet) {
        container.appendChild(this.renderPlanetCol(planet, slot));
      } else {
        const empty = document.createElement('div');
        empty.className = 'compare-slot-empty';
        empty.innerHTML = `
          <div class="compare-slot-icon">◎</div>
          <span>SLOT ${slot + 1} EMPTY</span>
          <span style="font-size:9px; opacity:0.6">CLICK A PLANET + ADD TO COMPARE</span>
        `;
        container.appendChild(empty);
      }

      if (slot === 0) {
        const divider = document.createElement('div');
        divider.className = 'compare-divider';
        container.appendChild(divider);
      }
    }

    this.body.appendChild(container);

    // Animate bars
    requestAnimationFrame(() => {
      setTimeout(() => {
        container.querySelectorAll('.surface-bar-fill').forEach(bar => {
          bar.style.width = bar.dataset.pct + '%';
        });
      }, 100);
    });
  }

  renderPlanetCol(planet, index) {
    const col = document.createElement('div');
    col.className = 'compare-col';
    col.style.setProperty('--col-color', planet.color);

    // Header
    col.innerHTML = `
      <div class="compare-col-header">
        <div class="compare-planet-ball" style="background: ${planet.color}; box-shadow: 0 0 16px ${planet.color}"></div>
        <div>
          <div class="compare-planet-name">${planet.name}</div>
          <div class="compare-planet-type">${planet.type}</div>
        </div>
      </div>
    `;

    // Compare stats
    const compareFields = [
      { key: 'diameter', label: 'DIAMETER' },
      { key: 'mass', label: 'MASS' },
      { key: 'gravity', label: 'GRAVITY' },
      { key: 'moons', label: 'MOONS' },
    ];

    const other = this.planets[index === 0 ? 1 : 0];

    compareFields.forEach(field => {
      const stat = planet.stats[field.key];
      if (!stat) return;
      const row = document.createElement('div');
      row.className = 'compare-stat-row';
      row.innerHTML = `
        <div class="compare-stat-label">${field.label}</div>
        <div class="compare-stat-value">${stat.value} <span style="font-size:10px; color: var(--text-muted); font-family: var(--font-mono)">${stat.unit}</span></div>
      `;
      col.appendChild(row);
    });

    // Distance from sun
    const distRow = document.createElement('div');
    distRow.className = 'compare-stat-row';
    distRow.innerHTML = `
      <div class="compare-stat-label">DISTANCE FROM SUN</div>
      <div class="compare-stat-value">${planet.distanceAU} <span style="font-size:10px; color: var(--text-muted); font-family: var(--font-mono)">AU</span></div>
    `;
    col.appendChild(distRow);

    // Orbital period
    const orbRow = document.createElement('div');
    orbRow.className = 'compare-stat-row';
    orbRow.innerHTML = `
      <div class="compare-stat-label">ORBITAL PERIOD</div>
      <div class="compare-stat-value">${planet.orbital['Orbital Period']}</div>
    `;
    col.appendChild(orbRow);

    // Surface conditions bars
    const barsTitle = document.createElement('div');
    barsTitle.style.cssText = 'font-family: var(--font-mono); font-size: 9px; color: var(--text-muted); letter-spacing: 2px; padding: 14px 0 8px; border-bottom: 1px solid var(--hud-border); margin-bottom: 10px;';
    barsTitle.textContent = 'SURFACE CONDITIONS';
    col.appendChild(barsTitle);

    planet.surface.forEach(item => {
      const row = document.createElement('div');
      row.className = 'surface-bar-row';
      row.innerHTML = `
        <span class="surface-bar-label">${item.label}</span>
        <div class="surface-bar-track">
          <div class="surface-bar-fill" data-pct="${item.pct}" style="width:0%; background: ${planet.color}; box-shadow: 0 0 8px ${planet.color}"></div>
        </div>
        <span class="surface-bar-value" style="color: ${planet.color}">${item.value}</span>
      `;
      col.appendChild(row);
    });

    // Winner badges
    if (other) {
      const gravSelf = parseFloat(planet.stats.gravity?.value);
      const gravOther = parseFloat(other.stats.gravity?.value);
      if (!isNaN(gravSelf) && !isNaN(gravOther)) {
        const winner = gravSelf > gravOther ? index : 1 - index;
        if (winner === index) {
          const badge = document.createElement('div');
          badge.innerHTML = '<div class="winner-badge">★ HIGHER GRAVITY</div>';
          col.appendChild(badge);
        }
      }

      if (planet.distanceAU < other.distanceAU) {
        const badge = document.createElement('div');
        badge.innerHTML = '<div class="winner-badge">★ CLOSER TO SUN</div>';
        col.appendChild(badge);
      }

      if (parseFloat(planet.stats.moons?.value) > parseFloat(other.stats.moons?.value)) {
        const badge = document.createElement('div');
        badge.innerHTML = '<div class="winner-badge">★ MORE MOONS</div>';
        col.appendChild(badge);
      }
    }

    return col;
  }
}

window.PlanetCompare = PlanetCompare;
