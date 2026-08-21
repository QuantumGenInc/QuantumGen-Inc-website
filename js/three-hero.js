/* QuantumGen — 3D hero scene (Three.js)
   Rotating quantum particle sphere + wireframe core + orbit rings.
   Gracefully skips on reduced-motion, no-WebGL, or if Three fails to load. */
(function () {
  const host = document.getElementById('hero3d');
  if (!host || typeof THREE === 'undefined') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch (e) { return; } // no WebGL — photo slider still looks great alone

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = 7;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const group = new THREE.Group();
  scene.add(group);

  // Particle sphere (the "quantum cloud")
  const COUNT = 900;
  const positions = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    // Fibonacci sphere for even distribution
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = i * 2.399963;
    const R = 2.6 + (Math.random() - 0.5) * 0.25;
    positions[i * 3] = Math.cos(theta) * r * R;
    positions[i * 3 + 1] = y * R;
    positions[i * 3 + 2] = Math.sin(theta) * r * R;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: 0x5fc0ff, size: 0.045, transparent: true, opacity: 0.9,
  }));
  group.add(points);

  // Wireframe core
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.5, 1),
    new THREE.MeshBasicMaterial({ color: 0x1e7fe8, wireframe: true, transparent: true, opacity: 0.55 })
  );
  group.add(core);

  // Inner glow sphere
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x5fc0ff, transparent: true, opacity: 0.18 })
  );
  group.add(glow);

  // Orbit rings (like the logo's swirls)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x2a93ff, transparent: true, opacity: 0.5 });
  const rings = [];
  [[1, 0.35, 0], [0.5, -0.6, 1.1], [-0.9, 0.2, 2.2]].forEach(([rx, rz]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.015, 8, 120), ringMat);
    ring.rotation.set(rx, 0, rz);
    rings.push(ring);
    group.add(ring);
  });

  // Mouse / touch parallax
  let targetX = 0, targetY = 0;
  window.addEventListener('pointermove', (e) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 0.6;
    targetY = (e.clientY / window.innerHeight - 0.5) * 0.4;
  }, { passive: true });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // Pause when off-screen to save battery
  let visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(host);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (!visible) return;
    const t = clock.getElapsedTime();
    group.rotation.y = reduced ? 0.4 : t * 0.12;
    group.rotation.x += ((targetY * 0.6) - group.rotation.x) * 0.04;
    group.rotation.y += targetX * 0.02;
    core.rotation.x = reduced ? 0.5 : t * 0.2;
    rings.forEach((r, i) => { if (!reduced) r.rotation.z = t * 0.08 * (i + 1); });
    const s = reduced ? 1 : 1 + Math.sin(t * 1.4) * 0.06;
    glow.scale.set(s, s, s);
    renderer.render(scene, camera);
  }
  animate();
})();
