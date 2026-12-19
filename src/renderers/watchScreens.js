import { COLOR_THEMES, MORSE_DIGITS } from '../data/watchfaces.js';
import { DOT_FONT_COLS, DOT_FONT_ROWS, DOT_GLYPHS } from './dotMatrixFont.js';

function getTheme(themeId) {
  return COLOR_THEMES.find((t) => t.id === themeId) || COLOR_THEMES[0];
}

function drawPureBlackBase(ctx, size) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
}

/**
 * 01 // DOTNUMBERS — Exact 9x13 4-tone shaded dot-matrix watchface renderer
 * Faithfully mirrors DotMatrixWatchView.mc layout, grid math, radii, and AOD mode.
 */
export function renderDotNumbers(ctx, size, state) {
  const { hours, mins, themeId = 0, showBgDots = true, aod = false, leadingZero = true } = state;
  const theme = getTheme(themeId).dot;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2;

  drawPureBlackBase(ctx, size);

  const pitch = (radius * 0.88) / 16.5;
  const r0 = Math.max(1.2, pitch * 0.14);
  const r1 = Math.max(1.8, pitch * 0.24);
  const r2 = Math.max(2.6, pitch * 0.33);
  const r3 = Math.max(3.4, pitch * 0.41);

  const gridMaxR2 = Math.pow(radius - r0 - 4, 2);

  // Subtle full-bleed background dot grid (hidden in AOD burn-in mode)
  if (showBgDots && !aod) {
    ctx.fillStyle = theme.bg;
    const halfCount = Math.ceil(radius / pitch) + 1;
    for (let gr = -halfCount; gr < halfCount; gr++) {
      const py = cy + (gr + 0.5) * pitch;
      const dy = py - cy;
      for (let gc = -halfCount; gc < halfCount; gc++) {
        const px = cx + (gc + 0.5) * pitch;
        const dx = px - cx;
        if (dx * dx + dy * dy <= gridMaxR2) {
          ctx.beginPath();
          ctx.arc(px, py, r0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const hTens = Math.floor(hours / 10);
  const hOnes = hours % 10;
  const mTens = Math.floor(mins / 10);
  const mOnes = mins % 10;

  // Gentle AOD pixel shift based on minute
  const shiftX = aod ? ((mins % 3) - 1) * (size * 0.006) : 0;
  const shiftY = aod ? ((Math.floor(mins / 3) % 3) - 1) * (size * 0.006) : 0;

  const drawDigit = (digit, startCol, startRow) => {
    const glyph = DOT_GLYPHS[digit] || DOT_GLYPHS[0];
    const c1 = aod ? theme.bg : theme.t1;
    const c2 = aod ? theme.t1 : theme.t2;
    const c3 = aod ? theme.t2 : theme.t3;
    const rad1 = aod ? Math.max(1.2, r1 * 0.72) : r1;
    const rad2 = aod ? Math.max(1.8, r2 * 0.72) : r2;
    const rad3 = aod ? Math.max(2.2, r3 * 0.72) : r3;

    for (let r = 0; r < DOT_FONT_ROWS; r++) {
      const rowData = glyph[r];
      const py = cy + shiftY + (startRow + r + 0.5) * pitch;
      for (let c = 0; c < DOT_FONT_COLS; c++) {
        const level = rowData[c];
        if (level === 0) continue;
        if (level === 1 && aod) continue;

        const px = cx + shiftX + (startCol + c + 0.5) * pitch;
        let fill = c3;
        let rad = rad3;
        if (level === 2) {
          fill = c2;
          rad = rad2;
        } else if (level === 1) {
          fill = c1;
          rad = rad1;
        }

        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  if (leadingZero || hTens > 0) {
    drawDigit(hTens, -10, -14);
    drawDigit(hOnes, 1, -14);
  } else {
    drawDigit(hOnes, -4.5, -14);
  }
  drawDigit(mTens, -10, 1);
  drawDigit(mOnes, 1, 1);

  // Subtle glass vignette near edge
  const vig = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);
}

/**
 * 02 // QUIETBITS — Faithful binary dot watchface renderer
 * Matches BinaryDotsView.mc proportions, glow halos, hollow rings, labels, and 4/5-bit modes.
 */
export function renderQuietBits(ctx, size, state) {
  const {
    hours,
    mins,
    themeId = 0,
    aod = false,
    use24h = false,
    labelMode = 0, // 0 = hidden, 1 = active values, 2 = static weights
    showGlow = true,
  } = state;

  const theme = getTheme(themeId).bin;
  const cx = size / 2;
  const cy = size / 2;

  drawPureBlackBase(ctx, size);

  const hourBits = use24h ? 5 : 4;
  const minBits = 6;
  const displayHour = use24h ? hours : hours % 12 || 12;

  const dotRadius = size * 0.056;
  const dotStep = dotRadius * 2.58;
  const rowOffset = dotRadius * 2.15;
  const ringWidth = Math.max(2, size * 0.0075);
  const rimWidth = Math.max(1.5, size * 0.0045);

  const shiftX = aod ? ((mins % 3) - 1) * (size * 0.006) : 0;
  const shiftY = aod ? ((Math.floor(mins / 3) % 3) - 1) * (size * 0.006) : 0;

  const drawRow = (value, bitCount, yCenter, weights) => {
    const totalW = (bitCount - 1) * dotStep;
    const startX = cx + shiftX - totalW / 2;

    for (let i = 0; i < bitCount; i++) {
      const bitIndex = bitCount - 1 - i;
      const isOn = ((value >> bitIndex) & 1) === 1;
      const px = startX + i * dotStep;
      const py = yCenter + shiftY;

      if (aod) {
        const aodR = dotRadius * 0.65;
        if (isOn) {
          ctx.fillStyle = theme.aodOn;
          ctx.beginPath();
          ctx.arc(px, py, aodR, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = theme.aodOff;
          ctx.lineWidth = Math.max(1.2, ringWidth * 0.55);
          ctx.beginPath();
          ctx.arc(px, py, aodR, 0, Math.PI * 2);
          ctx.stroke();
        }
        continue;
      }

      if (isOn) {
        if (showGlow) {
          ctx.fillStyle = theme.glowOuter;
          ctx.beginPath();
          ctx.arc(px, py, dotRadius * 1.48, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = theme.glowInner;
          ctx.beginPath();
          ctx.arc(px, py, dotRadius * 1.24, 0, Math.PI * 2);
          ctx.fill();
        }

        // Rim + core shading matching BinaryDotsView.mc
        ctx.fillStyle = theme.onRim;
        ctx.beginPath();
        ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = theme.onCore;
        ctx.beginPath();
        ctx.arc(px, py, dotRadius - rimWidth, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = theme.offRing;
        ctx.lineWidth = ringWidth;
        ctx.beginPath();
        ctx.arc(px, py, dotRadius - ringWidth / 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (labelMode > 0) {
        const text = labelMode === 1 ? (isOn ? String(weights[i]) : '0') : String(weights[i]);
        ctx.fillStyle = isOn ? theme.labelOn : theme.labelOff;
        ctx.font = `600 ${Math.round(size * 0.036)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, px, py + dotRadius + size * 0.042);
      }
    }
  };

  const hourWeights = use24h ? [16, 8, 4, 2, 1] : [8, 4, 2, 1];
  const minWeights = [32, 16, 8, 4, 2, 1];
  const extraLabelShift = labelMode > 0 ? size * 0.025 : 0;

  drawRow(displayHour, hourBits, cy - rowOffset - extraLabelShift, hourWeights);
  drawRow(mins, minBits, cy + rowOffset + extraLabelShift * 0.35, minWeights);
}

/**
 * 03 // MORSETIME — Geometric telegraphic Morse code renderer
 * Renders 4 time digits (H1 H2 / M1 M2) in international Morse using circular pips & dashes,
 * with a clean telegraph pulse sweep animating through the 20 total Morse elements.
 */
export function renderMorseTime(ctx, size, state) {
  const { hours, mins, themeId = 0, aod = false, pulsePhase = 0, pulseEnabled = true } = state;
  const theme = getTheme(themeId).morse;
  const cx = size / 2;
  const cy = size / 2;

  drawPureBlackBase(ctx, size);

  const digits = [
    Math.floor(hours / 10),
    hours % 10,
    Math.floor(mins / 10),
    mins % 10,
  ];

  const pipR = size * 0.0175;
  const colStep = size * 0.056;
  const groupW = colStep * 4;
  const groupGapX = size * 0.095;
  const rowGapY = size * 0.145;
  const linePairGap = size * 0.056;

  // Build subtle background matrix guide (all 5x2 pip slots per digit, mirroring mockup's geometric elegance)
  const positions = [
    { gx: cx - groupGapX / 2 - groupW / 2, gy: cy - rowGapY / 2 - linePairGap * 0.5 }, // H1
    { gx: cx + groupGapX / 2 + groupW / 2, gy: cy - rowGapY / 2 - linePairGap * 0.5 }, // H2
    { gx: cx - groupGapX / 2 - groupW / 2, gy: cy + rowGapY / 2 + linePairGap * 0.5 }, // M1
    { gx: cx + groupGapX / 2 + groupW / 2, gy: cy + rowGapY / 2 + linePairGap * 0.5 }, // M2
  ];

  // Active pulse element index across 20 total Morse symbols (0..19)
  const activeStep = pulseEnabled && !aod ? Math.floor(pulsePhase * 20) % 20 : -1;

  // Subtle horizontal divider ticks between HH and MM rows
  if (!aod) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = Math.max(1, size * 0.0025);
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.31, cy);
    ctx.lineTo(cx + size * 0.31, cy);
    ctx.stroke();
  }

  let globalIdx = 0;

  digits.forEach((digit, gIdx) => {
    const code = MORSE_DIGITS[digit] || '-----';
    const { gx, gy } = positions[gIdx];
    const startX = gx - groupW / 2;

    // Top line of digit block: reference hollow pip strip (always 5 rings representing total 5-bit Morse slot)
    const topY = gy - linePairGap / 2;
    const botY = gy + linePairGap / 2;

    // Render row 1 = subtle Morse index track (dash shows filled, dot shows hollow) & row 2 = luminous Morse output
    // This creates the exact crisp double-track geometric rhythm seen in the design mockup!
    for (let i = 0; i < 5; i++) {
      const symbol = code[i];
      const px = startX + i * colStep;
      const isPulsed = globalIdx === activeStep;
      const isDash = symbol === '-';
      globalIdx++;

      // Upper indicator track: hollow reference ring for all slots
      ctx.strokeStyle = aod ? '#222222' : theme.ring;
      ctx.lineWidth = Math.max(1.2, size * 0.0038);
      ctx.beginPath();
      ctx.arc(px, topY, pipR * 0.88, 0, Math.PI * 2);
      ctx.stroke();

      // If dash, fill subtle connected dash bar on the upper track
      if (isDash) {
        const pillAlpha = aod ? 0.4 : isPulsed ? 1 : 0.88;
        ctx.save();
        ctx.globalAlpha = pillAlpha;
        if (isPulsed) {
          ctx.shadowColor = theme.glow;
          ctx.shadowBlur = size * 0.025;
        }
        ctx.fillStyle = isPulsed ? theme.pulse : theme.on;
        ctx.beginPath();
        ctx.arc(px, topY, pipR * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Lower track: luminous dot pip (for '.') or twin/solid geometric bar (for '-')
      if (isDash) {
        ctx.save();
        if (isPulsed) {
          ctx.shadowColor = theme.glow;
          ctx.shadowBlur = size * 0.03;
        }
        ctx.fillStyle = aod ? '#686868' : isPulsed ? theme.pulse : theme.on;
        ctx.beginPath();
        const barW = pipR * 2.15;
        const barH = pipR * 1.1;
        ctx.roundRect(px - barW / 2, botY - barH / 2, barW, barH, barH / 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        if (isPulsed) {
          ctx.shadowColor = theme.glow;
          ctx.shadowBlur = size * 0.03;
        }
        ctx.fillStyle = aod ? '#686868' : isPulsed ? theme.pulse : theme.on;
        ctx.beginPath();
        ctx.arc(px, botY, pipR * (isPulsed ? 1.18 : 0.98), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  });

  // Subtle corner status label inside watch rim for MorseTime clarity
  if (!aod) {
    const hStr = String(hours).padStart(2, '0');
    const mStr = String(mins).padStart(2, '0');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.font = `500 ${Math.round(size * 0.033)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hStr}:${mStr}  ·  ITU MORSE`, cx, cy + size * 0.315);
  }
}

export function formatMorseString(hours, mins) {
  const digits = [
    Math.floor(hours / 10),
    hours % 10,
    Math.floor(mins / 10),
    mins % 10,
  ];
  return `${MORSE_DIGITS[digits[0]]} ${MORSE_DIGITS[digits[1]]}  /  ${MORSE_DIGITS[digits[2]]} ${MORSE_DIGITS[digits[3]]}`;
}
