/* ==========================================================================
   OMNI TEMPUS — 3D landing hub (three.js r128)
   A glowing core with orbiting "portals" to every page of the site.
   ========================================================================== */
(function () {
  "use strict";

  const canvas = document.getElementById("hub-canvas");
  const labelLayer = document.getElementById("hub-labels");
  const loader = document.querySelector(".loader");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doneLoading = () => loader && loader.classList.add("done");

  function hasWebGL() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) {
      return false;
    }
  }
  if (!window.THREE || !hasWebGL()) {
    document.body.classList.add("no-webgl");
    doneLoading();
    return;
  }

  const RED = 0xe3121b, RED_BRIGHT = 0xff2a32, GOLD = 0xc9a24a, GOLD_SOFT = 0xe2c47c;

  const PORTALS = [
    { href: "about.html", title: "About Us", sub: "What Omni Tempus does", n: "01" },
    { href: "founder.html", title: "Meet Jonny", sub: "The founder", n: "02" },
    { href: "who-we-help.html", title: "Who We Help", sub: "Find your hidden costs", n: "03" },
    { href: "contact.html", title: "Enquire", sub: "Email & phone", n: "04" },
  ];

  /* ---------- Renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x050505, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050505, 0.045);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const CAM_Z = 11;
  camera.position.set(0, 0.6, CAM_Z);

  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const redLight = new THREE.PointLight(RED, 3, 30);
  redLight.position.set(0, 0, 0);
  scene.add(redLight);
  const goldLight = new THREE.PointLight(GOLD, 1.6, 40);
  goldLight.position.set(6, 6, 6);
  scene.add(goldLight);
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.4);
  rimLight.position.set(-5, 3, -4);
  scene.add(rimLight);

  /* ---------- Helpers ---------- */
  function glowTexture(inner, outer) {
    const s = 256, c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.25, outer);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    const t = new THREE.CanvasTexture(c);
    return t;
  }
  const redGlowTex = glowTexture("rgba(255,90,90,1)", "rgba(227,18,27,0.35)");
  const goldGlowTex = glowTexture("rgba(255,240,200,1)", "rgba(201,162,74,0.35)");

  function sprite(tex, size, opacity) {
    const m = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity });
    const s = new THREE.Sprite(m);
    s.scale.set(size, size, 1);
    return s;
  }

  /* ---------- Hub group (rotates with drag) ---------- */
  const hub = new THREE.Group();
  scene.add(hub);

  // Core: dark faceted sphere + gold wireframe shell + inner red heart
  const core = new THREE.Group();
  hub.add(core);

  const heart = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 3),
    new THREE.MeshStandardMaterial({ color: 0x1a0204, emissive: RED, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.4, flatShading: true })
  );
  core.add(heart);

  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.45, 1)),
    new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.85 })
  );
  core.add(shell);

  const outerShell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.9, 0)),
    new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0.35 })
  );
  core.add(outerShell);

  const coreGlow = sprite(redGlowTex, 7, 0.55);
  core.add(coreGlow);
  const coreGlowGold = sprite(goldGlowTex, 2.6, 0.35);
  core.add(coreGlowGold);

  // Background clock (Omni Tempus = "all time"): a large Roman-numeral clock face behind the orb,
  // always facing the viewer and showing the visitor's real local time.
  const dial = new THREE.Group();
  scene.add(dial);
  const CLOCK_Z = -5;          // distance behind the orb
  const CLOCK_SIZE = 13;       // world units across

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = faceCanvas.height = 2048;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  function drawFace() {
    const c = faceCanvas.getContext("2d"), S = 2048, C = S / 2;
    c.clearRect(0, 0, S, S);
    c.lineCap = "round";
    const ring = (r, color, w) => { c.beginPath(); c.arc(C, C, r, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
    ring(990, "rgba(201,162,74,0.55)", 6);
    ring(955, "rgba(201,162,74,0.25)", 2);
    ring(640, "rgba(227,18,27,0.35)", 3);
    // 60 minute marks, longer at the hours
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, hour = i % 5 === 0;
      const r1 = hour ? 880 : 920, r2 = 950;
      c.beginPath();
      c.moveTo(C + Math.sin(a) * r1, C - Math.cos(a) * r1);
      c.lineTo(C + Math.sin(a) * r2, C - Math.cos(a) * r2);
      c.strokeStyle = hour ? "rgba(226,196,124,0.85)" : "rgba(201,162,74,0.4)";
      c.lineWidth = hour ? 10 : 4;
      c.stroke();
    }
    // Roman numerals, upright, in the same Roman capitals as the logo
    const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    c.fillStyle = "rgba(226,196,124,0.7)";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '700 110px Cinzel, Georgia, "Times New Roman", serif';
    numerals.forEach((n, i) => {
      const a = (i / 12) * Math.PI * 2;
      c.fillText(n, C + Math.sin(a) * 765, C - Math.cos(a) * 765 + 6);
    });
    // motto under the centre
    c.font = '700 44px Cinzel, Georgia, serif';
    c.fillStyle = "rgba(227,18,27,0.55)";
    c.fillText("TEMPVS  SERVAMVS", C, C + 470);
    faceTex.needsUpdate = true;
  }
  drawFace();
  // Redraw once the Roman font has loaded so the numerals use it
  if (document.fonts && document.fonts.load) document.fonts.load('700 110px Cinzel').then(drawFace).catch(() => {});

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(CLOCK_SIZE, CLOCK_SIZE),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, opacity: 0.85 })
  );
  face.position.z = CLOCK_Z;
  dial.add(face);

  // Hands: hour + minute in gold, second hand in red with a glowing tip
  const unit = CLOCK_SIZE / 2048; // canvas px -> world units
  function makeHand(lengthPx, widthPx, color, opacity, tailPx) {
    const pivot = new THREE.Group();
    pivot.position.z = CLOCK_Z + 0.02;
    const len = (lengthPx + tailPx) * unit;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(widthPx * unit, len),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
    );
    m.position.y = len / 2 - tailPx * unit;
    pivot.add(m);
    dial.add(pivot);
    return pivot;
  }
  const hourHand = makeHand(470, 22, GOLD, 0.6, 60);
  const minuteHand = makeHand(700, 14, GOLD_SOFT, 0.6, 80);
  const secondHand = makeHand(860, 6, RED_BRIGHT, 0.85, 140);
  const secTip = sprite(redGlowTex, 0.7, 0.9);
  secTip.position.y = 860 * unit;
  secondHand.add(secTip);
  const hub0 = new THREE.Mesh(new THREE.CircleGeometry(40 * unit, 32), new THREE.MeshBasicMaterial({ color: GOLD_SOFT, transparent: true, opacity: 0.8, depthWrite: false }));
  hub0.position.z = CLOCK_Z + 0.04;
  dial.add(hub0);

  function setClockHands() {
    const now = new Date();
    const ms = now.getMilliseconds();
    const s = now.getSeconds() + ms / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    // smooth sweep unless the visitor prefers reduced motion (then tick once a second)
    const sec = reduceMotion ? Math.floor(s) : s;
    secondHand.rotation.z = -(sec / 60) * Math.PI * 2;
    minuteHand.rotation.z = -(m / 60) * Math.PI * 2;
    hourHand.rotation.z = -(h / 12) * Math.PI * 2;
  }

  // Orbital rings
  function ring(radius, color, opacity, tube) {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube || 0.008, 8, 200),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
    );
    return m;
  }
  const ringA = ring(2.6, GOLD, 0.5);
  ringA.rotation.x = Math.PI / 2;
  hub.add(ringA);
  const ringB = ring(3.9, RED, 0.35);
  ringB.rotation.x = Math.PI / 2.25;
  ringB.rotation.y = 0.25;
  hub.add(ringB);
  const ringC = ring(3.2, GOLD_SOFT, 0.18);
  ringC.rotation.x = Math.PI / 1.7;
  ringC.rotation.z = 0.6;
  hub.add(ringC);

  // Little satellites riding the rings
  const satellites = [];
  [[ringA, 2.6, GOLD, 0.6], [ringB, 3.9, RED_BRIGHT, -0.4], [ringC, 3.2, GOLD_SOFT, 0.9]].forEach(([r, rad, col, speed]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: col }));
    const g = sprite(col === RED_BRIGHT ? redGlowTex : goldGlowTex, 0.5, 0.8);
    s.add(g);
    r.add(s);
    satellites.push({ mesh: s, rad, speed, a: Math.random() * Math.PI * 2 });
  });

  /* ---------- Portal nodes ---------- */
  const ORBIT_R = 3.9;
  const nodes = [];
  const nodeGeo = new THREE.OctahedronGeometry(0.32, 0);
  const nodeEdges = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.44, 0));

  PORTALS.forEach((p, i) => {
    const angle = (i / PORTALS.length) * Math.PI * 2 + Math.PI / 4;
    const y = (i % 2 === 0 ? 1 : -1) * 0.65;
    const pos = new THREE.Vector3(Math.cos(angle) * ORBIT_R, y, Math.sin(angle) * ORBIT_R);

    const g = new THREE.Group();
    g.position.copy(pos);
    hub.add(g);

    const mat = new THREE.MeshStandardMaterial({ color: 0x2a2010, emissive: GOLD, emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.25, flatShading: true });
    const mesh = new THREE.Mesh(nodeGeo, mat);
    g.add(mesh);
    const cage = new THREE.LineSegments(nodeEdges, new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0.7 }));
    g.add(cage);
    const glow = sprite(goldGlowTex, 1.6, 0.45);
    g.add(glow);

    // Invisible, larger hit area for easier clicking
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.index = i;
    g.add(hit);

    // Beam from core to node
    const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), pos.clone()]);
    const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0.28 }));
    hub.add(beam);

    // Data pulse travelling along the beam
    const pulse = sprite(redGlowTex, 0.45, 0.9);
    hub.add(pulse);

    // HTML label
    const a = document.createElement("a");
    a.className = "hub-label";
    a.href = p.href;
    a.dataset.hub = "1";
    a.innerHTML = `<span class="num">${p.n}</span><span class="txt"><b>${p.title}</b><small>${p.sub}</small></span>`;
    labelLayer.appendChild(a);
    a.addEventListener("mouseenter", () => setHover(i));
    a.addEventListener("mouseleave", () => setHover(-1));
    a.addEventListener("focus", () => setHover(i));
    a.addEventListener("blur", () => setHover(-1));
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      flyTo(i);
    });

    nodes.push({ group: g, mesh, cage, glow, hit, beam, pulse, label: a, pos, phase: Math.random() * 10, hover: 0, href: p.href });
  });

  /* ---------- Particle field ---------- */
  function particleField(count, rMin, rMax, size, colors) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = rMin + Math.random() * (rMax - rMin);
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      positions[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.6;
      positions[i * 3 + 2] = r * Math.cos(ph);
      c.set(colors[Math.random() < 0.75 ? 0 : 1]);
      const k = 0.5 + Math.random() * 0.5;
      cols[i * 3] = c.r * k;
      cols[i * 3 + 1] = c.g * k;
      cols[i * 3 + 2] = c.b * k;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({
      size, vertexColors: true, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
      map: goldGlowTex,
    });
    return new THREE.Points(geo, mat);
  }
  const isSmall = window.innerWidth < 700;
  const dust = particleField(isSmall ? 900 : 1800, 5, 22, 0.12, [RED, GOLD]);
  scene.add(dust);
  const halo = particleField(isSmall ? 350 : 600, 2.1, 3.0, 0.06, [GOLD_SOFT, RED_BRIGHT]);
  hub.add(halo);

  // Grid floor for depth
  const grid = new THREE.GridHelper(80, 80, RED, 0x2a0a0c);
  grid.position.y = -4.2;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  scene.add(grid);

  /* ---------- Interaction ---------- */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-10, -10);
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const rot = { y: 0, x: 0.12, vy: 0, vx: 0 };
  let dragging = false, moved = 0, last = { x: 0, y: 0 };
  let hovered = -1;
  let flying = null; // { index, t0, from, to }

  function setHover(i) {
    hovered = i;
    nodes.forEach((n, k) => n.label.classList.toggle("active", k === i));
    canvas.style.cursor = i >= 0 ? "pointer" : dragging ? "grabbing" : "grab";
  }

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    moved = 0;
    last.x = e.clientX;
    last.y = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("dragging");
  });
  canvas.addEventListener("pointermove", (e) => {
    const w = window.innerWidth, h = window.innerHeight;
    pointer.x = (e.clientX / w) * 2 - 1;
    pointer.y = -(e.clientY / h) * 2 + 1;
    parallax.tx = pointer.x;
    parallax.ty = pointer.y;
    if (dragging) {
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      rot.vy = dx * 0.005;
      rot.vx = dy * 0.003;
      rot.y += rot.vy;
      rot.x = Math.max(-0.5, Math.min(0.7, rot.x + rot.vx));
      last.x = e.clientX;
      last.y = e.clientY;
    }
  });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove("dragging");
    if (moved < 6) {
      // treat as a click
      updatePointer(e);
      const i = pick();
      if (i >= 0) flyTo(i);
    }
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", () => { dragging = false; canvas.classList.remove("dragging"); });
  canvas.addEventListener("pointerleave", () => { if (!dragging) { pointer.set(-10, -10); setHover(-1); } });

  function updatePointer(e) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }
  function pick() {
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(nodes.map((n) => n.hit));
    return hits.length ? hits[0].object.userData.index : -1;
  }

  // Keyboard: arrow keys spin the hub
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") rot.vy = -0.06;
    if (e.key === "ArrowRight") rot.vy = 0.06;
  });

  function flyTo(i) {
    if (flying) return;
    const n = nodes[i];
    setHover(i);
    const target = new THREE.Vector3();
    n.group.getWorldPosition(target);
    flying = { index: i, t0: performance.now(), from: camera.position.clone(), to: target };
    if (reduceMotion) return window.OMNI_navigate(n.href);
    setTimeout(() => window.OMNI_navigate(n.href), 650);
  }

  /* ---------- Resize ---------- */
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // pull the camera back on narrow screens so all portals fit
    const aspect = w / h;
    camera.position.z = aspect < 0.8 ? CAM_Z * 1.4 : aspect < 1.2 ? CAM_Z * 1.2 : CAM_Z;
    // Shift the hub away from the headline: right on wide screens, down on tall ones
    if (aspect >= 1.2) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, -h * 0.13, w, h);
    // on phones the clock sits behind the headline, so keep it fainter there
    face.material.opacity = aspect < 0.8 ? 0.5 : 0.85;
    camera.updateProjectionMatrix();
    if (typeof nodes !== "undefined") nodes.forEach((n) => (n.lw = 0));
  }
  resize();
  window.addEventListener("resize", resize);
  // Label widths change once the web fonts arrive, so re-measure then
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => nodes.forEach((n) => (n.lw = 0)));

  /* ---------- Loop ---------- */
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const speed = reduceMotion ? 0.25 : 1;
  let firstFrame = true;

  function animate() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime * speed;

    // rotation with inertia + idle auto-spin
    if (!dragging) {
      rot.vy *= 0.94;
      rot.vx *= 0.9;
      rot.y += rot.vy + (hovered < 0 ? 0.0018 * speed : 0.0004);
      rot.x += (0.12 - rot.x) * 0.02;
    }
    hub.rotation.y = rot.y;
    hub.rotation.x = rot.x;

    // camera parallax
    parallax.x += (parallax.tx - parallax.x) * 0.04;
    parallax.y += (parallax.ty - parallax.y) * 0.04;
    if (flying) {
      const k = Math.min(1, (performance.now() - flying.t0) / 700);
      const e = k * k * (3 - 2 * k);
      camera.position.lerpVectors(flying.from, flying.to, e * 0.82);
      camera.lookAt(flying.to);
    } else {
      const baseZ = camera.position.z;
      camera.position.x = parallax.x * 1.2;
      camera.position.y = 0.6 + parallax.y * 0.8;
      camera.position.z = baseZ;
      camera.lookAt(0, 0, 0);
    }

    // core animation
    const beat = 1 + Math.sin(t * 2.2) * 0.04 + Math.max(0, Math.sin(t * 2.2 * 2)) * 0.02;
    heart.scale.setScalar(beat);
    heart.rotation.y = t * 0.3;
    heart.rotation.x = t * 0.18;
    shell.rotation.y = -t * 0.22;
    shell.rotation.z = t * 0.1;
    outerShell.rotation.x = t * 0.08;
    outerShell.rotation.y = t * 0.12;
    coreGlow.material.opacity = 0.45 + Math.sin(t * 2.2) * 0.1;
    redLight.intensity = 2.6 + Math.sin(t * 2.2) * 0.6;

    ringB.rotation.z = t * 0.05;
    ringC.rotation.y = -t * 0.07;
    halo.rotation.y = -t * 0.04;
    dust.rotation.y = t * 0.008;
    // the background clock always faces the viewer and shows the real time
    dial.quaternion.copy(camera.quaternion);
    setClockHands();

    satellites.forEach((s) => {
      s.a += dt * s.speed * speed;
      s.mesh.position.set(Math.cos(s.a) * s.rad, Math.sin(s.a) * s.rad, 0);
    });

    // hover detection (mouse only, not while dragging)
    if (!dragging && !flying && pointer.x > -5) {
      const i = pick();
      if (i !== hovered && (i >= 0 || !document.activeElement || !document.activeElement.classList.contains("hub-label"))) setHover(i);
    }

    // nodes + labels
    const w = window.innerWidth, h = window.innerHeight;
    nodes.forEach((n, i) => {
      const target = i === hovered ? 1 : 0;
      n.hover += (target - n.hover) * 0.12;
      n.group.position.y = n.pos.y + Math.sin(t * 1.2 + n.phase) * 0.12;
      n.mesh.rotation.y = t * 0.8 + n.phase;
      n.mesh.rotation.x = t * 0.4;
      n.cage.rotation.y = -t * 0.5;
      const sc = 1 + n.hover * 0.45;
      n.group.scale.setScalar(sc);
      n.mesh.material.emissive.setHex(n.hover > 0.5 ? RED_BRIGHT : GOLD);
      n.mesh.material.emissiveIntensity = 0.55 + n.hover * 0.8;
      n.glow.material.opacity = 0.4 + n.hover * 0.5;
      n.beam.material.opacity = 0.2 + n.hover * 0.6;

      // pulse travelling from core to node
      const pk = ((t * 0.45 + i * 0.25) % 1);
      n.pulse.position.copy(n.group.position).multiplyScalar(pk);
      n.pulse.material.opacity = Math.sin(pk * Math.PI) * 0.9;

      // project to screen for the HTML label
      n.group.getWorldPosition(tmp);
      const depth = tmp.clone().applyMatrix4(camera.matrixWorldInverse).z; // negative = in front
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * w;
      const y = (-tmp.y * 0.5 + 0.5) * h;
      const front = THREE.MathUtils.clamp((-depth - 6) / 6, 0, 1); // nearer = more opaque
      const op = flying ? (i === flying.index ? 1 : 0) : 0.35 + front * 0.65;
      const s = 0.82 + front * 0.22 + n.hover * 0.06;
      if (!n.lw) n.lw = n.label.offsetWidth;
      let lx = x + 26;
      if (lx + n.lw > w - 8) lx = x - 26 - n.lw; // flip to the left near the right edge
      lx = Math.max(8, lx);
      n.label.style.transform = `translate(${lx}px, ${y - 22}px) scale(${s})`;
      n.label.style.opacity = op.toFixed(3);
      n.label.style.zIndex = String(Math.round(front * 100));
    });

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      setTimeout(doneLoading, 250);
    }
    requestAnimationFrame(animate);
  }
  animate();
})();
