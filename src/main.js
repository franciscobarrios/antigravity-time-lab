import './styles.css';
import { COLOR_THEMES, WATCHFACES } from './data/watchfaces.js';
import {
  formatMorseString,
  renderDotNumbers,
  renderMorseTime,
  renderQuietBits,
} from './renderers/watchScreens.js';
import { initHeroBackground } from './three/heroBackground.js';
import { initWatchStage } from './three/watchStage.js';

const SCREEN_SIZE = 512;

// Per-watchface interactive state
const appState = {
  useLiveClock: true,
  watches: {
    dotnumbers: { themeId: 0, showBgDots: true, aod: false, leadingZero: true },
    quietbits: { themeId: 0, use24h: false, labelMode: 0, aod: false, showGlow: true },
    morsetime: { themeId: 0, pulseEnabled: true, aod: false },
  },
};

function getDisplayTime(wf) {
  if (appState.useLiveClock) {
    const now = new Date();
    return { hours: now.getHours(), mins: now.getMinutes(), secs: now.getSeconds() };
  }
  return { hours: wf.presetTime.h, mins: wf.presetTime.m, secs: 0 };
}

function renderCardMarkup(wf) {
  const swatchesHtml = COLOR_THEMES.map(
    (theme) =>
      `<button type="button" class="swatch-btn${theme.id === 0 ? ' active' : ''}" data-wf="${wf.id}" data-theme="${theme.id}" title="${theme.name}" aria-label="${wf.name} ${theme.name} theme" style="background:${theme.swatch}"></button>`
  ).join('');

  let togglesHtml = '';
  if (wf.id === 'dotnumbers') {
    togglesHtml = `
      <button type="button" class="mini-toggle active" data-wf="dotnumbers" data-toggle="showBgDots">GRID</button>
      <button type="button" class="mini-toggle" data-wf="dotnumbers" data-toggle="aod">AOD</button>
    `;
  } else if (wf.id === 'quietbits') {
    togglesHtml = `
      <button type="button" class="mini-toggle" data-wf="quietbits" data-toggle="use24h">24H 5-BIT</button>
      <button type="button" class="mini-toggle" data-wf="quietbits" data-cycle="labelMode">LABELS: OFF</button>
      <button type="button" class="mini-toggle" data-wf="quietbits" data-toggle="aod">AOD</button>
    `;
  } else if (wf.id === 'morsetime') {
    togglesHtml = `
      <button type="button" class="mini-toggle active" data-wf="morsetime" data-toggle="pulseEnabled">PULSE</button>
      <button type="button" class="mini-toggle" data-wf="morsetime" data-toggle="aod">AOD</button>
    `;
  }

  const tagsHtml = wf.tags.map((tag) => `<span class="tag">${tag}</span>`).join('');

  const primaryAction = wf.storeUrl
    ? `<a href="${wf.storeUrl}" target="_blank" rel="noreferrer" class="action-primary">${wf.storeLabel}</a>`
    : `<span class="action-muted">${wf.storeLabel}</span>`;

  const githubAction = wf.githubUrl
    ? `<a href="${wf.githubUrl}" target="_blank" rel="noreferrer" class="action-secondary">GitHub Source ↗</a>`
    : '';

  const morseReadout =
    wf.id === 'morsetime'
      ? `<div class="morse-readout">
           <span>ITU MORSE</span>
           <strong id="morse-decode-text">---.. ..--- / ...-- ..---</strong>
         </div>`
      : '';

  return `
    <article class="watch-card reveal" data-watch-id="${wf.id}">
      <div class="watch-visual">
        <div class="watch-canvas-slot" id="slot-${wf.id}" aria-label="Interactive 3D preview of ${wf.name} watchface. Drag to tilt.">
          <canvas class="watch-fallback-canvas" id="fallback-${wf.id}" width="${SCREEN_SIZE}" height="${SCREEN_SIZE}"></canvas>
        </div>
        <span class="watch-hint">DRAG TO TILT 3D</span>
      </div>
      <div class="watch-info">
        <div class="status-row">
          <span class="status-badge ${wf.status}">
            <span class="dot" aria-hidden="true"></span>
            ${wf.statusLabel}
          </span>
        </div>

        <div>
          <h2 class="watch-heading"><span class="idx">${wf.index} //</span> ${wf.name}</h2>
          <p class="watch-subtitle">${wf.subtitle}</p>
        </div>

        <p class="watch-desc">${wf.description}</p>

        <div class="tag-row">${tagsHtml}</div>

        <div class="controls-panel" aria-label="${wf.name} live preview controls">
          <div class="swatches">
            <span class="swatches-label">THEME</span>
            ${swatchesHtml}
          </div>
          <div class="toggle-group">${togglesHtml}</div>
          ${morseReadout}
        </div>

        <div class="card-actions">
          ${primaryAction}
          ${githubAction}
        </div>
      </div>
    </article>
  `;
}

function renderSpecsTable() {
  const tbody = document.getElementById('specs-tbody');
  if (!tbody) return;
  tbody.innerHTML = WATCHFACES.map((wf) => {
    const statusShort =
      wf.status === 'approved'
        ? 'APPROVED'
        : wf.status === 'pending'
          ? 'AWAITING APPROVAL'
          : 'IN DEVELOPMENT';
    return `
      <tr>
        <td class="name-cell">${wf.index} // ${wf.name}</td>
        <td>${statusShort}</td>
        <td>${wf.apiLevel}</td>
        <td>${wf.deviceCount}</td>
        <td>${wf.encoding}</td>
        <td>${wf.rendering}</td>
      </tr>
    `;
  }).join('');
}

function bootstrap() {
  // 1. Render cards & comparison table
  const listEl = document.getElementById('watchface-list');
  listEl.innerHTML = WATCHFACES.map(renderCardMarkup).join('');
  renderSpecsTable();

  // 2. Init hero ambient Three.js dot dial
  const heroCanvas = document.getElementById('hero-webgl-canvas');
  if (heroCanvas) {
    initHeroBackground(heroCanvas);
  }

  // 3. Prepare offscreen screen canvases (also used directly as fallback if WebGL is off)
  const screenEntries = WATCHFACES.map((wf) => {
    const fallbackCanvas = document.getElementById(`fallback-${wf.id}`);
    return {
      wf,
      id: wf.id,
      slotEl: document.getElementById(`slot-${wf.id}`),
      screenCanvas: fallbackCanvas,
      ctx: fallbackCanvas.getContext('2d'),
    };
  });

  // 4. Init single shared WebGLRenderer 3D watch stage
  const stageCanvas = document.getElementById('watch-stage-canvas');
  const stage = initWatchStage(stageCanvas, screenEntries);
  if (!stage) {
    document.body.classList.add('no-webgl');
  }

  const drawWatchScreen = (entry, pulsePhase = 0) => {
    const { wf, ctx } = entry;
    const { hours, mins } = getDisplayTime(wf);
    const st = appState.watches[wf.id];

    if (wf.id === 'dotnumbers') {
      renderDotNumbers(ctx, SCREEN_SIZE, { hours, mins, ...st });
    } else if (wf.id === 'quietbits') {
      renderQuietBits(ctx, SCREEN_SIZE, { hours, mins, ...st });
    } else if (wf.id === 'morsetime') {
      renderMorseTime(ctx, SCREEN_SIZE, { hours, mins, ...st, pulsePhase });
      const decodeEl = document.getElementById('morse-decode-text');
      if (decodeEl) {
        const hStr = String(hours).padStart(2, '0');
        const mStr = String(mins).padStart(2, '0');
        decodeEl.textContent = `${hStr}:${mStr}  →  ${formatMorseString(hours, mins)}`;
      }
    }

    if (stage) {
      stage.markScreenDirty(wf.id);
    }
  };

  const redrawAll = (pulsePhase = 0) => {
    screenEntries.forEach((entry) => drawWatchScreen(entry, pulsePhase));
  };

  // Initial paint
  redrawAll(0);

  // Sync hero clock text + smooth Morse pulse animation
  const heroClockEl = document.getElementById('hero-clock');
  let lastMinuteKey = '';
  let lastMorseStep = -1;

  const updateTick = (tSeconds) => {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    if (heroClockEl) {
      heroClockEl.textContent = `${h}:${m}:${s}`;
    }

    const minuteKey = appState.useLiveClock ? `${h}:${m}` : 'preset';
    if (minuteKey !== lastMinuteKey) {
      lastMinuteKey = minuteKey;
      redrawAll((tSeconds * 0.14) % 1);
    }

    // Smooth stepped telegraph pulse on MorseTime without excessive canvas churn
    const morseEntry = screenEntries.find((e) => e.id === 'morsetime');
    if (morseEntry && appState.watches.morsetime.pulseEnabled && !appState.watches.morsetime.aod) {
      const pulsePhase = (tSeconds * 0.14) % 1;
      const step = Math.floor(pulsePhase * 20);
      if (step !== lastMorseStep) {
        lastMorseStep = step;
        drawWatchScreen(morseEntry, pulsePhase);
      }
    }
  };

  if (stage) {
    stage.setOnFrame((t) => updateTick(t));
  } else {
    const start = performance.now();
    setInterval(() => updateTick((performance.now() - start) * 0.001), 250);
  }

  // 5. Wire interactive controls
  const globalClockBtn = document.getElementById('toggle-global-clock');
  const globalClockLabel = document.getElementById('global-clock-label');
  globalClockBtn?.classList.add('is-active');
  globalClockBtn?.addEventListener('click', () => {
    appState.useLiveClock = !appState.useLiveClock;
    globalClockBtn.classList.toggle('is-active', appState.useLiveClock);
    if (globalClockLabel) {
      globalClockLabel.textContent = appState.useLiveClock ? 'TIME: LIVE' : 'TIME: PREVIEW (08:32 / 10:03)';
    }
    lastMinuteKey = '';
    redrawAll(0);
  });

  listEl.addEventListener('click', (e) => {
    const swatch = e.target.closest('.swatch-btn');
    if (swatch) {
      const wfId = swatch.dataset.wf;
      const themeId = Number(swatch.dataset.theme);
      appState.watches[wfId].themeId = themeId;

      swatch
        .closest('.swatches')
        .querySelectorAll('.swatch-btn')
        .forEach((btn) => btn.classList.toggle('active', btn === swatch));

      const entry = screenEntries.find((item) => item.id === wfId);
      if (entry) drawWatchScreen(entry, 0);
      return;
    }

    const toggleBtn = e.target.closest('[data-toggle]');
    if (toggleBtn) {
      const wfId = toggleBtn.dataset.wf;
      const key = toggleBtn.dataset.toggle;
      const next = !appState.watches[wfId][key];
      appState.watches[wfId][key] = next;
      toggleBtn.classList.toggle('active', next);

      const entry = screenEntries.find((item) => item.id === wfId);
      if (entry) drawWatchScreen(entry, 0);
      return;
    }

    const cycleBtn = e.target.closest('[data-cycle]');
    if (cycleBtn) {
      const wfId = cycleBtn.dataset.wf;
      const key = cycleBtn.dataset.cycle;
      if (key === 'labelMode') {
        const nextMode = (appState.watches[wfId].labelMode + 1) % 3;
        appState.watches[wfId].labelMode = nextMode;
        const names = ['OFF', 'ACTIVE', 'ALL'];
        cycleBtn.textContent = `LABELS: ${names[nextMode]}`;
        cycleBtn.classList.toggle('active', nextMode > 0);
      }
      const entry = screenEntries.find((item) => item.id === wfId);
      if (entry) drawWatchScreen(entry, 0);
    }
  });

  // 6. Smooth IntersectionObserver reveal animations
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
}

bootstrap();
