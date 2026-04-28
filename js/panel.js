/* ============================================================
   SOLARIS — Detail Panel Logic
   ============================================================ */

class PlanetPanel {
  constructor() {
    this.panel = document.getElementById('detail-panel');
    this.closeBtn = document.getElementById('panel-close');
    this.focusBtn = document.getElementById('focus-btn');
    this.compareAddBtn = document.getElementById('compare-add-btn');
    this.currentPlanet = null;
    this.onFocusRequest = null;
    this.onCompareAdd = null;

    this.closeBtn.addEventListener('click', () => this.close());
    this.focusBtn.addEventListener('click', () => {
      if (this.currentPlanet && this.onFocusRequest) {
        this.onFocusRequest(this.currentPlanet);
      }
    });
    this.compareAddBtn.addEventListener('click', () => {
      if (this.currentPlanet && this.onCompareAdd) {
        this.onCompareAdd(this.currentPlanet);
        this.compareAddBtn.textContent = '✓ ADDED';
        this.compareAddBtn.classList.add('added');
        setTimeout(() => {
          this.compareAddBtn.textContent = '⊕ ADD TO COMPARE';
          this.compareAddBtn.classList.remove('added');
        }, 2000);
      }
    });
  }

  open(data) {
    this.currentPlanet = data;
    this.render(data);
    this.panel.classList.add('open');

    // Set panel color variable
    const color = data.color || '#00d4ff';
    this.panel.style.setProperty('--panel-color', color);

    // Animate bars after open
    requestAnimationFrame(() => {
      setTimeout(() => this.animateBars(), 200);
    });
  }

  close() {
    this.panel.classList.remove('open');
    this.currentPlanet = null;
    if (this.onClose) this.onClose();
  }

  render(data) {
    // Icon
    const icon = document.getElementById('panel-icon');
    icon.style.background = this.createPlanetGradient(data);
    if (data.hasRings) {
      icon.style.boxShadow = `0 0 30px ${data.color}, inset 0 0 20px rgba(0,0,0,0.4)`;
    } else {
      icon.style.boxShadow = `0 0 30px ${data.color}, inset 0 0 20px rgba(0,0,0,0.4)`;
    }

    document.getElementById('panel-name').textContent = data.name;
    document.getElementById('panel-type').textContent = data.type;

    // Stats
    const statsGrid = document.getElementById('stats-grid');
    statsGrid.innerHTML = '';
    Object.values(data.stats).forEach(stat => {
      const card = document.createElement('div');
      card.className = 'stat-card';
      card.innerHTML = `
        <div class="stat-label">${stat.label}</div>
        <div class="stat-value">${stat.value}</div>
        <div class="stat-unit">${stat.unit}</div>
      `;
      statsGrid.appendChild(card);
    });

    // Surface bars
    const surfaceBars = document.getElementById('surface-bars');
    surfaceBars.innerHTML = '';
    data.surface.forEach(item => {
      const row = document.createElement('div');
      row.className = 'surface-bar-row';
      row.innerHTML = `
        <span class="surface-bar-label">${item.label}</span>
        <div class="surface-bar-track">
          <div class="surface-bar-fill" data-pct="${item.pct}" style="width:0%"></div>
        </div>
        <span class="surface-bar-value">${item.value}</span>
      `;
      surfaceBars.appendChild(row);
    });

    // Orbital info
    const orbitalInfo = document.getElementById('orbital-info');
    orbitalInfo.innerHTML = '';
    Object.entries(data.orbital).forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'orbital-row';
      row.innerHTML = `
        <span class="orbital-key">${k.toUpperCase()}</span>
        <span class="orbital-val">${v}</span>
      `;
      orbitalInfo.appendChild(row);
    });

    // Fun facts
    const funFacts = document.getElementById('fun-facts');
    funFacts.innerHTML = '';
    data.facts.forEach((fact, i) => {
      const item = document.createElement('div');
      item.className = 'fact-item';
      item.innerHTML = `
        <div class="fact-index">LOG-${String(i + 1).padStart(3, '0')}</div>
        ${fact}
      `;
      funFacts.appendChild(item);
    });
  }

  animateBars() {
    document.querySelectorAll('.surface-bar-fill').forEach(bar => {
      const pct = bar.dataset.pct;
      bar.style.width = pct + '%';
    });
  }

  createPlanetGradient(data) {
    // Use inline canvas for the icon
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(22, 20, 0, 32, 32, 32);
    grad.addColorStop(0, this.lightenColor(data.color, 0.6));
    grad.addColorStop(0.5, data.color);
    grad.addColorStop(1, this.darkenColor(data.color, 0.5));
    ctx.arc(32, 32, 32, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    return `url(${c.toDataURL()})`;
  }

  lightenColor(hex, amt) {
    const [r, g, b] = hex.match(/\w\w/g).map(x => parseInt(x, 16));
    return `rgb(${Math.min(255, r + (255-r)*amt)},${Math.min(255, g + (255-g)*amt)},${Math.min(255, b + (255-b)*amt)})`;
  }

  darkenColor(hex, amt) {
    const [r, g, b] = hex.match(/\w\w/g).map(x => parseInt(x, 16));
    return `rgb(${r*(1-amt)},${g*(1-amt)},${b*(1-amt)})`;
  }

  isOpen() {
    return this.panel.classList.contains('open');
  }
}

window.PlanetPanel = PlanetPanel;
