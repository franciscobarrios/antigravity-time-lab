# ANTIGRAVITY // TIME LAB

Minimalist showcase landing page for the Garmin Connect IQ watchface trilogy, built with **Vite** and **Three.js** and ready to host on **GitHub Pages**.

## Watchfaces Featured

| # | Name | Status | Devices | Source |
| - | --- | --- | --- | --- |
| 01 | **DotNumbers** | Approved · Live on Connect IQ | 58 round models (CIQ 3.1.0+) | [DotNumbers](https://github.com/franciscobarrios/DotNumbers) |
| 02 | **QuietBits** | Published · Awaiting Approval | 109 models (CIQ 3.0.0+) | [QuietBits](https://github.com/franciscobarrios/QuietBits) |
| 03 | **MorseTime** | In Development (Next Build) | Planned MIP & AMOLED | Coming soon |

## Features

- **Interactive Three.js 3D Watches**: Single shared WebGLRenderer rendering all three Garmin smartwatches (Fenix-style beveled bezel for DotNumbers, sleek Venu/Vivoactive-style casing for QuietBits & MorseTime) with brushed metal textures, physical buttons, ribbed silicone straps, sapphire glass sheen, and drag-to-tilt physics.
- **Ambient WebGL Hero Dial**: Concentric rings of monochrome luminous dots with gentle breathing motion and pointer parallax.
- **Faithful Live Watchface Engines**:
  - `DotNumbers` renders the exact `9×13` 4-tone shaded font extracted from `DotMatrixFont.mc`, plus background dot grid and AMOLED AOD burn-in toggles.
  - `QuietBits` renders authentic `4/5`-bit hour and `6`-bit minute binary dots with glow halos, optional bit-weight labels, and AOD shrink/shift preview.
  - `MorseTime` encodes live `HH:MM` into international Morse code circular pips and dashes with an animated telegraph pulse sweep and live decoder readout.
- **All 5 Real Color Themes**: Switch live between Monochrome White, Classic Amber, Matrix Green, Ice Cyan, and Crimson Red using the exact hex values from the Connect IQ source files.
- **Graceful Fallback**: Falls back to crisp 2D `<canvas>` watchfaces if WebGL is unavailable, and respects `prefers-reduced-motion`.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Publish to GitHub Pages

1. Push this repository to GitHub (branch `main`).
2. In your GitHub repo, open **Settings → Pages → Build and deployment**.
3. Set **Source** to **GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) builds and deploys `dist/` automatically on every push to `main`.

## Updating Connect IQ Store URLs

Once your direct store pages are live, update the `storeUrl` fields in [`src/data/watchfaces.js`](src/data/watchfaces.js).
