import * as THREE from 'three';

/**
 * Generates a subtle radial-brushed dark metallic texture for the watch bezel.
 */
function createBrushedMetalTexture(isFenix = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#52565e';
  ctx.fillRect(0, 0, 512, 512);

  // Anisotropic-like brushed streaks
  for (let i = 0; i < 650; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 68 + Math.floor(Math.random() * 68);
    ctx.strokeStyle = `rgba(${v},${v + 3},${v + 6},0.22)`;
    ctx.lineWidth = 0.8 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 165, cy + Math.sin(a) * 165);
    ctx.lineTo(cx + Math.cos(a) * 255, cy + Math.sin(a) * 255);
    ctx.stroke();
  }

  // Fenix-style subtle etched bezel tick marks & top-right accent pip
  if (isFenix) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const r0 = major ? 214 : 222;
      const r1 = 236;
      ctx.strokeStyle = major ? 'rgba(220,225,232,0.42)' : 'rgba(180,185,192,0.18)';
      ctx.lineWidth = major ? 2.2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a subtle ribbed silicone strap texture.
 */
function createStrapTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#18191b';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = '#222326';
    ctx.fillRect(0, y, 256, 7);
    ctx.fillStyle = '#121315';
    ctx.fillRect(0, y + 7, 256, 3);
  }
  // Subtle recessed center seam lines
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(48, 0, 4, 256);
  ctx.fillRect(204, 0, 4, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

/**
 * Builds a procedural 3D Garmin smartwatch (either rugged Fenix-style or sleek Venu/Vivoactive-style).
 */
function buildGarminWatch(variant, screenCanvas) {
  const isFenix = variant === 'dotnumbers';
  const group = new THREE.Group();

  const strapTex = createStrapTexture();
  const bezelTex = createBrushedMetalTexture(isFenix);

  const caseMat = new THREE.MeshStandardMaterial({
    color: 0x18191c,
    roughness: 0.58,
    metalness: 0.35,
  });

  const bezelMat = new THREE.MeshStandardMaterial({
    color: isFenix ? 0xd2d6de : 0xb8bec8,
    map: bezelTex,
    roughness: isFenix ? 0.34 : 0.25,
    metalness: 0.72,
  });

  const metalDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c606a,
    roughness: 0.38,
    metalness: 0.72,
  });

  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x33353b,
    map: strapTex,
    roughness: 0.82,
    metalness: 0.08,
  });

  // 1. Main cylindrical case body
  const bodyGeo = new THREE.CylinderGeometry(1.16, 1.12, 0.38, 64);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, caseMat);
  body.position.z = -0.18;
  group.add(body);

  // Inner dark case wall framing the screen
  const innerRimGeo = new THREE.RingGeometry(0.95, 1.155, 64);
  const innerRim = new THREE.Mesh(
    innerRimGeo,
    new THREE.MeshStandardMaterial({
      color: 0x0b0c0e,
      roughness: 0.35,
      metalness: 0.3,
    })
  );
  innerRim.position.z = 0.015;
  group.add(innerRim);

  // 2. Brushed Metallic Bezel (outer bevel + front face)
  const bezelRingGeo = new THREE.TorusGeometry(1.075, isFenix ? 0.11 : 0.088, 28, 80);
  const bezelRing = new THREE.Mesh(bezelRingGeo, bezelMat);
  bezelRing.scale.set(1, 1, 0.62);
  bezelRing.position.z = 0.02;
  group.add(bezelRing);

  // Fenix subtle inner accent ring at 2 o'clock / side edge
  if (isFenix) {
    const accentGeo = new THREE.RingGeometry(0.955, 0.978, 64, 1, 0.06, 0.5);
    const accentMat = new THREE.MeshBasicMaterial({
      color: 0xd0e262,
      transparent: true,
      opacity: 0.72,
    });
    const accent = new THREE.Mesh(accentGeo, accentMat);
    accent.position.z = 0.028;
    group.add(accent);
  }

  // 3. Physical Watch Buttons
  const addButton = (angleDeg, len = 0.13, radius = 0.065) => {
    const rad = (angleDeg * Math.PI) / 180;
    const btnGeo = new THREE.CylinderGeometry(radius, radius * 1.08, len, 20);
    btnGeo.rotateZ(Math.PI / 2);
    const btn = new THREE.Mesh(btnGeo, metalDarkMat);
    const dist = 1.16 + len * 0.25;
    btn.position.set(Math.cos(rad) * dist, Math.sin(rad) * dist, -0.14);
    btn.rotation.z = rad;
    group.add(btn);
  };

  if (isFenix) {
    addButton(28, 0.14, 0.072);   // Start/Stop
    addButton(-28, 0.14, 0.066);  // Back/Lap
    addButton(150, 0.12, 0.066);  // Light
    addButton(180, 0.12, 0.066);  // Up
    addButton(210, 0.12, 0.066);  // Down
  } else {
    // Sleek Venu / Vivoactive 2-button layout
    addButton(24, 0.1, 0.052);
    addButton(-24, 0.1, 0.052);
  }

  // 4. Sculpted Lugs (top and bottom pairs)
  const addLug = (sx, sy) => {
    const lugGeo = new THREE.BoxGeometry(0.18, 0.44, 0.22);
    const lug = new THREE.Mesh(lugGeo, caseMat);
    lug.position.set(sx * 0.56, sy * 1.12, -0.2);
    lug.rotation.z = sx * sy * -0.14;
    lug.rotation.x = sy * 0.22;
    group.add(lug);
  };
  addLug(-1, 1);
  addLug(1, 1);
  addLug(-1, -1);
  addLug(1, -1);

  // 5. Ribbed Silicone Straps (top & bottom curved slightly backward)
  const buildStrap = (dir) => {
    const strapGeo = new THREE.BoxGeometry(0.96, 1.35, 0.14, 1, 12, 1);
    const pos = strapGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = (y * dir + 0.675) / 1.35; // 0 near watch, 1 far
      const curveZ = -Math.pow(Math.max(0, t), 1.75) * 0.42;
      const taperX = 1 - Math.max(0, t) * 0.1;
      pos.setZ(i, pos.getZ(i) + curveZ);
      pos.setX(i, pos.getX(i) * taperX);
    }
    strapGeo.computeVertexNormals();
    const strap = new THREE.Mesh(strapGeo, strapMat);
    strap.position.set(0, dir * 1.56, -0.26);
    group.add(strap);
  };
  buildStrap(1);
  buildStrap(-1);

  // 6. Live OLED Watchface Screen (CanvasTexture)
  const screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  screenTexture.minFilter = THREE.LinearFilter;
  screenTexture.magFilter = THREE.LinearFilter;
  screenTexture.anisotropy = 4;

  const screenGeo = new THREE.CircleGeometry(0.955, 64);
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTexture,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = 0.022;
  group.add(screenMesh);

  // 7. Subtle Sapphire Crystal Glass Sheen (gives realistic diagonal highlight)
  const sheenCanvas = document.createElement('canvas');
  sheenCanvas.width = 256;
  sheenCanvas.height = 256;
  const sctx = sheenCanvas.getContext('2d');
  const grad = sctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.14)');
  grad.addColorStop(0.26, 'rgba(255,255,255,0.03)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.0)');
  grad.addColorStop(1, 'rgba(255,255,255,0.0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 256, 256);

  // Delicate inner bezel specular arc
  sctx.strokeStyle = 'rgba(255,255,255,0.16)';
  sctx.lineWidth = 3;
  sctx.beginPath();
  sctx.arc(128, 128, 124, Math.PI * 1.1, Math.PI * 1.65);
  sctx.stroke();

  const sheenTex = new THREE.CanvasTexture(sheenCanvas);
  sheenTex.colorSpace = THREE.SRGBColorSpace;
  const glassMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.96, 64),
    new THREE.MeshBasicMaterial({
      map: sheenTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glassMesh.position.z = 0.032;
  group.add(glassMesh);

  return { group, screenTexture };
}

/**
 * Single shared WebGLRenderer rendering 3 interactive 3D watches into their DOM slots
 * via scissor/viewport rectangles — zero multi-context overhead, silky 60fps.
 */
export function initWatchStage(canvas, entries) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const views = entries.map((entry, idx) => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.set(0, 0, 5.85);

    // Studio rim + soft overhead key lighting
    scene.add(new THREE.HemisphereLight(0xeef2f8, 0x262930, 1.35));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(3.2, 4.0, 5.2);
    scene.add(keyLight);

    const rimLeft = new THREE.DirectionalLight(0xb8c8de, 1.75);
    rimLeft.position.set(-4.2, 2.0, 2.2);
    scene.add(rimLeft);

    const rimBottom = new THREE.DirectionalLight(0xdce2ec, 0.95);
    rimBottom.position.set(0.5, -3.5, 2.8);
    scene.add(rimBottom);

    const { group, screenTexture } = buildGarminWatch(entry.id, entry.screenCanvas);
    scene.add(group);

    // Interactive tilt/drag state
    const interaction = {
      dragging: false,
      lastX: 0,
      lastY: 0,
      targetRotX: 0,
      targetRotY: 0,
      rotX: 0,
      rotY: 0,
      hovering: false,
      phase: idx * 2.1,
    };

    const el = entry.slotEl;
    const onPointerEnter = () => {
      interaction.hovering = true;
    };
    const onPointerLeave = () => {
      interaction.hovering = false;
      interaction.dragging = false;
      interaction.targetRotX = 0;
      interaction.targetRotY = 0;
    };
    const onPointerDown = (e) => {
      interaction.dragging = true;
      interaction.lastX = e.clientX;
      interaction.lastY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      if (interaction.dragging) {
        const dx = e.clientX - interaction.lastX;
        const dy = e.clientY - interaction.lastY;
        interaction.lastX = e.clientX;
        interaction.lastY = e.clientY;
        interaction.targetRotY = THREE.MathUtils.clamp(interaction.targetRotY + dx * 0.0085, -0.85, 0.85);
        interaction.targetRotX = THREE.MathUtils.clamp(interaction.targetRotX + dy * 0.0085, -0.6, 0.6);
      } else if (interaction.hovering) {
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        interaction.targetRotY = nx * 0.34;
        interaction.targetRotX = ny * 0.24;
      }
    };
    const onPointerUp = (e) => {
      interaction.dragging = false;
      el.releasePointerCapture?.(e.pointerId);
      if (!interaction.hovering) {
        interaction.targetRotX = 0;
        interaction.targetRotY = 0;
      }
    };

    el.addEventListener('pointerenter', onPointerEnter);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);

    return {
      id: entry.id,
      slotEl: el,
      scene,
      camera,
      group,
      screenTexture,
      interaction,
      cleanup: () => {
        el.removeEventListener('pointerenter', onPointerEnter);
        el.removeEventListener('pointerleave', onPointerLeave);
        el.removeEventListener('pointerdown', onPointerDown);
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerup', onPointerUp);
        el.removeEventListener('pointercancel', onPointerUp);
      },
    };
  });

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setSize(width, height, false);
  };
  resize();
  window.addEventListener('resize', resize);

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = 0;
  let onFrameCallback = null;
  const start = performance.now();

  const renderFrame = (now) => {
    rafId = requestAnimationFrame(renderFrame);
    const t = prefersReduced ? 0 : (now - start) * 0.001;

    if (onFrameCallback) onFrameCallback(t);

    const viewW = window.innerWidth;
    const viewH = window.innerHeight;

    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    for (let i = 0; i < views.length; i++) {
      const v = views[i];
      const rect = v.slotEl.getBoundingClientRect();

      // Skip offscreen watches for peak battery/GPU efficiency
      if (rect.bottom < -40 || rect.top > viewH + 40 || rect.width < 10 || rect.height < 10) {
        continue;
      }

      const left = rect.left;
      const bottom = viewH - rect.bottom;
      renderer.setViewport(left, bottom, rect.width, rect.height);
      renderer.setScissor(left, bottom, rect.width, rect.height);

      v.camera.aspect = rect.width / rect.height;
      v.camera.updateProjectionMatrix();

      const it = v.interaction;
      // Gently breathe idle angle
      const idleY = Math.sin(t * 0.55 + it.phase) * 0.065;
      const idleX = Math.cos(t * 0.42 + it.phase) * 0.035;

      const damp = it.dragging ? 0.22 : 0.085;
      it.rotX += (it.targetRotX + idleX - it.rotX) * damp;
      it.rotY += (it.targetRotY + idleY - it.rotY) * damp;

      v.group.rotation.x = it.rotX;
      v.group.rotation.y = it.rotY;
      v.group.position.y = Math.sin(t * 0.8 + it.phase) * 0.03;

      renderer.render(v.scene, v.camera);
    }
  };

  rafId = requestAnimationFrame(renderFrame);

  return {
    views,
    setOnFrame(fn) {
      onFrameCallback = fn;
    },
    markScreenDirty(id) {
      const v = views.find((item) => item.id === id);
      if (v) v.screenTexture.needsUpdate = true;
    },
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      views.forEach((v) => v.cleanup());
      renderer.dispose();
    },
  };
}
