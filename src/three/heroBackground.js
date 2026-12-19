import * as THREE from 'three';

/**
 * Subtle ambient Three.js dot-matrix dial field behind the hero section.
 * Concentric circular rings of crisp monochrome dots gently breathe and react to pointer motion.
 */
export function initHeroBackground(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
  } catch {
    // Graceful fallback if WebGL is unavailable
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.35, 11.5);

  const root = new THREE.Group();
  root.position.set(2.8, 0.15, -1.5);
  root.rotation.x = -0.28;
  root.rotation.y = -0.24;
  scene.add(root);

  // Build concentric watch-dial dot rings
  const positions = [];
  const sizes = [];
  const alphas = [];

  const ringDefs = [
    { r: 1.5, count: 24, size: 1.3, alpha: 0.25 },
    { r: 2.35, count: 36, size: 1.4, alpha: 0.32 },
    { r: 3.2, count: 60, size: 1.8, alpha: 0.55 },
    { r: 4.1, count: 72, size: 1.25, alpha: 0.22 },
    { r: 5.0, count: 96, size: 1.05, alpha: 0.14 },
  ];

  ringDefs.forEach(({ r, count, size, alpha }) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const isCardinal = count === 60 && i % 5 === 0;
      positions.push(Math.cos(a) * r, Math.sin(a) * r, (isCardinal ? 0.12 : 0));
      sizes.push(isCardinal ? size * 1.9 : size);
      alphas.push(isCardinal ? Math.min(1, alpha * 1.55) : alpha);
    }
  });

  // Subtle planar background grid dots matching architectural feel
  for (let gx = -9; gx <= 9; gx++) {
    for (let gy = -6; gy <= 6; gy++) {
      const dist = Math.hypot(gx, gy);
      if (dist < 1.2 || dist > 9.5) continue;
      positions.push(gx * 0.92, gy * 0.92, -0.8);
      sizes.push(0.85);
      alphas.push(Math.max(0.03, 0.12 * (1 - dist / 10)));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alphas, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float dist = length(p.xy);
        float wave = sin(dist * 1.15 - uTime * 1.1) * 0.08;
        p.z += wave;
        vAlpha = aAlpha * (0.85 + 0.15 * sin(dist * 1.6 - uTime * 1.4));
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (26.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.12, d);
        gl_FragColor = vec4(0.95, 0.96, 0.98, soft * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  root.add(points);

  // Ultra-fine concentric orbital rings
  [3.2, 4.1].forEach((r, idx) => {
    const ringGeo = new THREE.RingGeometry(r - 0.008, r + 0.008, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: idx === 0 ? 0.08 : 0.045,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.z = -0.05;
    root.add(ringMesh);
  });

  // Subtle geometric second sweep arc
  const arcGeo = new THREE.RingGeometry(3.185, 3.215, 64, 1, 0, Math.PI * 0.35);
  const arcMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  const sweepArc = new THREE.Mesh(arcGeo, arcMat);
  sweepArc.position.z = 0.06;
  root.add(sweepArc);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointerMove = (e) => {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    root.position.x = w < 820 ? 0 : 2.65;
    root.scale.setScalar(w < 820 ? 0.72 : 1.0);
  };
  resize();
  window.addEventListener('resize', resize);

  let rafId = 0;
  const start = performance.now();
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const animate = (now) => {
    rafId = requestAnimationFrame(animate);
    const t = prefersReduced ? 0 : (now - start) * 0.001;
    mat.uniforms.uTime.value = t;

    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    root.rotation.y = -0.22 + mouse.x * 0.14 + Math.sin(t * 0.18) * 0.05;
    root.rotation.x = -0.24 + mouse.y * 0.1 + Math.cos(t * 0.14) * 0.03;
    points.rotation.z = t * 0.025;
    sweepArc.rotation.z = -t * 0.22;

    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(animate);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    geo.dispose();
    mat.dispose();
    renderer.dispose();
  };
}
