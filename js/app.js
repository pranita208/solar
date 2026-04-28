/* ============================================================
   SOLARIS — Main Application Orchestrator
   ============================================================ */

(function () {
  'use strict';

  // ── Init ──────────────────────────────────────────────────
  const canvas = document.getElementById('space-canvas');
  const tooltip = document.getElementById('planet-tooltip');
  const focusOverlay = document.getElementById('focus-overlay');

  const renderer = new SolarRenderer(canvas);
  const panel = new PlanetPanel();
  const compare = new PlanetCompare();
  const controls = new Controls(renderer);

  let focusMode = false;
  let currentFocusPlanet = null;
  let audioCtx = null;
  let ambientPlaying = false;
  let animNodes = [];

  // ── Resize handling ───────────────────────────────────────
  const resizeObserver = new ResizeObserver(() => {
    renderer.resize();
  });
  resizeObserver.observe(canvas.parentElement);

  // ── Hover / Tooltip ───────────────────────────────────────
  let tooltipX = 0, tooltipY = 0;

  renderer.onHoverChange = (hit, cx, cy) => {
    if (!hit) {
      tooltip.classList.remove('visible');
      canvas.style.cursor = 'crosshair';
      return;
    }

    const data = hit.data;
    tooltip.querySelector('.tooltip-name').textContent = data.name;
    tooltip.querySelector('.tooltip-type').textContent = data.type;
    tooltip.querySelector('.tooltip-distance').textContent =
      data.distanceAU !== undefined && data.distanceAU > 0
        ? `${data.distanceAU} AU from Sun`
        : data.distanceAU === 0 ? 'Center of Solar System' : '';

    tooltip.style.setProperty('--tooltip-color', data.color || '#00d4ff');
    tooltip.classList.add('visible');
    canvas.style.cursor = 'pointer';
    positionTooltip(cx, cy);
    tooltipX = cx;
    tooltipY = cy;
  };

  renderer.onHoverMove = (cx, cy) => {
    positionTooltip(cx, cy);
    tooltipX = cx;
    tooltipY = cy;
  };

  function positionTooltip(cx, cy) {
    const tw = tooltip.offsetWidth + 20;
    const th = tooltip.offsetHeight + 20;
    let tx = cx + 16;
    let ty = cy - 10;

    const canvasRect = canvas.getBoundingClientRect();
    if (tx + tw > canvasRect.right) tx = cx - tw;
    if (ty + th > canvasRect.bottom) ty = cy - th;

    tooltip.style.left = (tx - canvasRect.left) + 'px';
    tooltip.style.top = (ty - canvasRect.top) + 'px';
  }

  // ── Click → Open Panel ────────────────────────────────────
  renderer.onPlanetClick = (hit) => {
    if (!hit) {
      panel.close();
      renderer.selectedPlanet = null;
      controls.clearPills();
      return;
    }

    const data = hit.data;
    renderer.selectedPlanet = data.id || 'sun';
    panel.open(data);

    if (data.id) {
      controls.selectPill(data.id);
    } else {
      controls.clearPills();
    }

    // Play click sound
    playUIClick();
  };

  // ── Panel callbacks ───────────────────────────────────────
  panel.onClose = () => {
    renderer.selectedPlanet = null;
    controls.clearPills();
    if (focusMode) exitFocusMode();
  };

  panel.onFocusRequest = (data) => {
    if (focusMode && currentFocusPlanet === data.id) {
      exitFocusMode();
    } else {
      enterFocusMode(data);
    }
  };

  panel.onCompareAdd = (data) => {
    compare.addPlanet(data);
  };

  // ── Planet pill navigation ────────────────────────────────
  controls.onPlanetPillClick = (planet) => {
    renderer.selectedPlanet = planet.id;
    renderer.focusPlanet(planet);
    panel.open(planet);
  };

  controls.onEscape = () => {
    panel.close();
    if (focusMode) exitFocusMode();
  };

  // ── Focus Mode ────────────────────────────────────────────
  function enterFocusMode(data) {
    focusMode = true;
    currentFocusPlanet = data.id;
    renderer.focusedPlanet = data.id;
    renderer.focusPlanet(data);
    focusOverlay.classList.add('active');
    document.getElementById('focus-btn').textContent = '◈ EXIT FOCUS';
  }

  function exitFocusMode() {
    focusMode = false;
    currentFocusPlanet = null;
    renderer.focusedPlanet = null;
    renderer.centerView();
    focusOverlay.classList.remove('active');
    document.getElementById('focus-btn').textContent = '◈ FOCUS MODE';
  }

  // ── Ambient Sound ─────────────────────────────────────────
  document.getElementById('sound-toggle').addEventListener('click', () => {
    toggleAmbient();
  });

  function initAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }

  function toggleAmbient() {
    initAudio();
    if (ambientPlaying) {
      stopAmbient();
    } else {
      startAmbient();
    }
  }

  function startAmbient() {
    if (!audioCtx) return;
    stopAmbient();
    animNodes = [];

    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 3);
    masterGain.connect(audioCtx.destination);

    // Deep drone layers
    const drones = [40, 60, 80, 120];
    drones.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      // Slow drift
      osc.frequency.linearRampToValueAtTime(freq * 1.01, audioCtx.currentTime + 20);
      osc.frequency.linearRampToValueAtTime(freq, audioCtx.currentTime + 40);

      filter.type = 'lowpass';
      filter.frequency.value = 200;

      gain.gain.value = 0.2 - i * 0.04;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      osc.start();
      animNodes.push(osc);
    });

    // High shimmer
    const shimmer = audioCtx.createOscillator();
    const shimmerGain = audioCtx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(440, audioCtx.currentTime);
    shimmerGain.gain.value = 0.003;
    shimmer.connect(shimmerGain);
    shimmerGain.connect(masterGain);
    shimmer.start();
    animNodes.push(shimmer);

    animNodes.push(masterGain);
    ambientPlaying = true;

    document.getElementById('sound-toggle').classList.add('active');
    document.getElementById('sound-icon').textContent = '♪';
  }

  function stopAmbient() {
    animNodes.forEach(node => {
      try {
        if (node.stop) node.stop(audioCtx.currentTime + 0.5);
        else node.gain?.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
      } catch (e) {}
    });
    animNodes = [];
    ambientPlaying = false;
    document.getElementById('sound-toggle').classList.remove('active');
    document.getElementById('sound-icon').textContent = '♪';
  }

  function playUIClick() {
    initAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
  }

  // ── Main Loop ─────────────────────────────────────────────
  let lastTime = performance.now();

  function loop(now) {
    const dt = now - lastTime;
    lastTime = now;

    renderer.update(dt);
    renderer.draw();
    controls.updateSimDate(renderer.time);

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  // ── Intro animation ──────────────────────────────────────
  // Slight zoom-in on load
  renderer.targetZoom = 0.6;
  renderer.zoom = 0.6;
  setTimeout(() => {
    renderer.targetZoom = 1;
  }, 200);

  // ── Console easter egg ────────────────────────────────────
  console.log('%c◈ SOLARIS SOLAR SYSTEM EXPLORER', 'color:#00d4ff; font-size:18px; font-weight:bold; font-family:monospace');
  console.log('%cKeyboard: SPACE=pause, +/-=zoom, ←/→=speed, ESC=reset', 'color:#7ab3cc; font-size:11px; font-family:monospace');

})();
