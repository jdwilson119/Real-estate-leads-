/* ==========================================================================
   EDEN DECORATORS — 3D landing hub (three.js r128)
   A matte paint roller at the centre, fine orbit lines drawn around it,
   and four paint tins as "portals" to every section of the site.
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

  // Eden brand colours (from edendecorators.co.uk)
  const SKY = 0x39b2e1, BLUE = 0x1c89c4, MID = 0x2d75b1, DEEP = 0x0058a0, YELLOW = 0xfff13a, YELLOW_SOFT = 0xfff696;
  const BG = 0x03101c;

  const PORTALS = [
    { href: "about.html", title: "About Us", sub: "Established 1981", n: "01", color: BLUE },
    { href: "industrial.html", title: "Industrial", sub: "Protective coatings", n: "02", color: YELLOW },
    { href: "commercial.html", title: "Commercial", sub: "Education, healthcare, offices", n: "03", color: SKY },
    { href: "contact.html", title: "Contact", sub: "028 3751 0816", n: "04", color: YELLOW },
  ];

  /* ---------- Renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.04);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const CAM_Z = 11;
  camera.position.set(0, 0.6, CAM_Z);

  scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x061827, 0.55));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(SKY, 0.5);
  rimLight.position.set(-6, 2, -4);
  scene.add(rimLight);

  /* ---------- Helpers ---------- */
  const hex = (n) => "#" + n.toString(16).padStart(6, "0");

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
    return new THREE.CanvasTexture(c);
  }
  const skyGlowTex = glowTexture("rgba(200,240,255,1)", "rgba(57,178,225,0.35)");
  const yellowGlowTex = glowTexture("rgba(255,255,220,1)", "rgba(255,241,58,0.35)");

  function sprite(tex, size, opacity) {
    const m = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity });
    const s = new THREE.Sprite(m);
    s.scale.set(size, size, 1);
    return s;
  }

  // Seeded random so the textures look the same on every visit
  let seed = 1981;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  /* ---------- Hub group (rotates with drag) ---------- */
  const hub = new THREE.Group();
  scene.add(hub);

  /* ---------- The paint roller ---------- */
  const roller = new THREE.Group();
  roller.position.y = 0.55;
  hub.add(roller);

  // Roller sleeve texture: wet yellow paint with nap streaks and a sky-blue band so the spin reads
  function sleeveTexture() {
    const W = 1024, H = 512, c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#fff13a";
    g.fillRect(0, 0, W, H);
    // nap: thousands of tiny strokes running around the sleeve
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * W, y = rnd() * H, l = 6 + rnd() * 18;
      const light = rnd() < 0.5;
      g.strokeStyle = light ? `rgba(255,255,230,${0.08 + rnd() * 0.15})` : `rgba(150,125,0,${0.05 + rnd() * 0.1})`;
      g.lineWidth = 1 + rnd() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l, y + (rnd() - 0.5) * 3);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  const sleeveTex = sleeveTexture();
  const SLEEVE_R = 0.62, SLEEVE_L = 2.5;
  const sleeveGeo = new THREE.CylinderGeometry(SLEEVE_R, SLEEVE_R, SLEEVE_L, 64, 1, true);
  sleeveGeo.rotateZ(Math.PI / 2); // axis along x
  const sleeve = new THREE.Mesh(
    sleeveGeo,
    new THREE.MeshStandardMaterial({ map: sleeveTex, bumpMap: sleeveTex, bumpScale: 0.02, roughness: 0.85, metalness: 0 })
  );
  roller.add(sleeve);

  const metal = new THREE.MeshStandardMaterial({ color: 0xcfd8e0, metalness: 0.9, roughness: 0.25 });
  const capGeo = new THREE.CylinderGeometry(SLEEVE_R * 0.98, SLEEVE_R * 0.98, 0.06, 48);
  capGeo.rotateZ(Math.PI / 2);
  [-1, 1].forEach((side) => {
    const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ color: 0x0b2c47, metalness: 0.3, roughness: 0.5 }));
    cap.position.x = side * (SLEEVE_L / 2 + 0.03);
    roller.add(cap);
  });

  // Wire frame: out of the right end, down, then back to the middle where the handle sits
  const framePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.0, 0, 0),
    new THREE.Vector3(1.45, 0, 0),
    new THREE.Vector3(1.62, -0.25, 0),
    new THREE.Vector3(1.6, -0.85, 0),
    new THREE.Vector3(1.1, -1.15, 0),
    new THREE.Vector3(0.35, -1.3, 0),
    new THREE.Vector3(0.05, -1.5, 0),
    new THREE.Vector3(0, -1.8, 0),
  ]);
  roller.add(new THREE.Mesh(new THREE.TubeGeometry(framePath, 80, 0.055, 12, false), metal));

  // Handle: deep blue grip, yellow ferrule, hanging hole
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 24), new THREE.MeshStandardMaterial({ color: YELLOW, roughness: 0.4, metalness: 0.2 }));
  ferrule.position.y = -1.9;
  roller.add(ferrule);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 1.4, 32), new THREE.MeshStandardMaterial({ color: DEEP, roughness: 0.45, metalness: 0.15 }));
  grip.position.y = -2.7;
  roller.add(grip);
  const gripEnd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), grip.material);
  gripEnd.rotation.x = Math.PI;
  gripEnd.position.y = -3.4;
  roller.add(gripEnd);
  // grip ridges
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.142 - i * 0.004, 0.012, 6, 32), new THREE.MeshStandardMaterial({ color: 0x0a3f70, roughness: 0.5 }));
    r.rotation.x = Math.PI / 2;
    r.position.y = -2.25 - i * 0.12;
    roller.add(r);
  }

  /* ---------- Fine orbit lines, drawn on and off around the roller ---------- */
  function lineRing(radius, color, opacity) {
    const seg = 240, pts = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    line.userData = { seg, base: opacity, radius };
    return line;
  }
  const ringA = lineRing(2.75, YELLOW, 0.75);
  ringA.rotation.x = 0.18;
  hub.add(ringA);
  const ringB = lineRing(3.35, SKY, 0.45);
  ringB.rotation.x = -0.35;
  ringB.rotation.z = 0.28;
  hub.add(ringB);
  const ringC = lineRing(4.0, 0x8fb3cf, 0.18); // static orbit the tins sit on
  hub.add(ringC);
  const strokes = [
    { mesh: ringA, speed: 0.08, offset: 0, dir: 1 },
    { mesh: ringB, speed: 0.06, offset: 0.5, dir: -1 },
  ];
  strokes.forEach((s) => {
    s.tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: s.mesh.material.color }));
    s.mesh.add(s.tip);
  });

  /* ---------- Portal nodes: paint tins ---------- */
  const ORBIT_R = 4.0;
  const nodes = [];

  function tinLabel(p) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d");
    // brushed metal
    const m = g.createLinearGradient(0, 0, 512, 0);
    for (let i = 0; i <= 8; i++) m.addColorStop(i / 8, i % 2 ? "#dfe6ec" : "#aab6c0");
    g.fillStyle = m;
    g.fillRect(0, 0, 512, 256);
    // label wrap
    g.fillStyle = "#03101c";
    g.fillRect(0, 50, 512, 160);
    g.fillStyle = hex(p.color);
    g.fillRect(0, 50, 512, 18);
    g.fillRect(0, 192, 512, 18);
    g.font = "800 60px Manrope, Arial, sans-serif";
    g.textBaseline = "middle";
    g.fillStyle = hex(p.color);
    g.fillText(p.n, 26, 132);
    g.fillText(p.n, 282, 132);
    g.font = "600 26px Inter, Arial, sans-serif";
    g.fillStyle = "#ffffff";
    g.fillText("EDEN", 140, 118);
    g.fillText("EDEN", 396, 118);
    g.fillStyle = "#a0b6c8";
    g.font = "500 18px Inter, Arial, sans-serif";
    g.fillText("Est. 1981", 140, 148);
    g.fillText("Est. 1981", 396, 148);
    return new THREE.CanvasTexture(c);
  }

  const tinBodyGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.52, 40, 1, true);
  const tinBaseGeo = new THREE.CircleGeometry(0.36, 40);
  const rimGeo = new THREE.TorusGeometry(0.36, 0.025, 8, 48);
  const paintGeo = new THREE.CircleGeometry(0.34, 40);
  const handleGeo = new THREE.TorusGeometry(0.38, 0.012, 6, 32, Math.PI);

  PORTALS.forEach((p, i) => {
    const angle = (i / PORTALS.length) * Math.PI * 2 + Math.PI / 4;
    const y = (i % 2 === 0 ? 1 : -1) * 0.7;
    const pos = new THREE.Vector3(Math.cos(angle) * ORBIT_R, y, Math.sin(angle) * ORBIT_R);

    const g = new THREE.Group();
    g.position.copy(pos);
    hub.add(g);

    const tin = new THREE.Group();
    g.add(tin);
    const body = new THREE.Mesh(tinBodyGeo, new THREE.MeshStandardMaterial({ map: tinLabel(p), metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide }));
    tin.add(body);
    const base = new THREE.Mesh(tinBaseGeo, metal);
    base.rotation.x = Math.PI / 2;
    base.position.y = -0.26;
    tin.add(base);
    [0.26, -0.26].forEach((yy) => {
      const rim = new THREE.Mesh(rimGeo, metal);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = yy;
      tin.add(rim);
    });
    // open tin: wet paint surface
    const paintMat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.3, metalness: 0, emissive: p.color, emissiveIntensity: 0.05 });
    const paint = new THREE.Mesh(paintGeo, paintMat);
    paint.rotation.x = -Math.PI / 2;
    paint.position.y = 0.24;
    tin.add(paint);
    // drip running down the side
    const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), paintMat);
    drip.position.set(0.355, 0.15, 0.05);
    tin.add(drip);
    const dripEnd = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), paintMat);
    dripEnd.position.set(0.355, 0.04, 0.05);
    tin.add(dripEnd);
    // wire handle
    const handle = new THREE.Mesh(handleGeo, metal);
    handle.position.y = 0.2;
    handle.rotation.y = Math.PI / 2;
    handle.rotation.z = 0;
    tin.add(handle);
    tin.rotation.z = 0.1;


    // Invisible, larger hit area for easier clicking
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.index = i;
    g.add(hit);

    // Curved paint trail from the roller to the tin
    const mid = pos.clone().multiplyScalar(0.5);
    mid.y += 1.1;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.3, 0), mid, pos.clone());
    const beam = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
      new THREE.LineBasicMaterial({ color: 0x8fb3cf, transparent: true, opacity: 0.18 })
    );
    hub.add(beam);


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

    nodes.push({ group: g, tin, paint, hit, beam, curve, label: a, pos, phase: Math.random() * 10, hover: 0, href: p.href, color: p.color });
  });

  /* ---------- Spray mist (airless spraying) ---------- */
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
      c.set(colors[Math.random() < 0.7 ? 0 : 1]);
      const k = 0.5 + Math.random() * 0.5;
      cols[i * 3] = c.r * k;
      cols[i * 3 + 1] = c.g * k;
      cols[i * 3 + 2] = c.b * k;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({
      size, vertexColors: true, transparent: true, opacity: 0.45,
      depthWrite: false, sizeAttenuation: true,
      map: skyGlowTex,
    });
    return new THREE.Points(geo, mat);
  }
  const isSmall = window.innerWidth < 700;
  const mist = particleField(isSmall ? 250 : 500, 6, 22, 0.07, [0x8fb3cf, SKY]);
  scene.add(mist);

  // Floor grid for depth
  const grid = new THREE.GridHelper(80, 80, MID, 0x0b2c47);
  grid.position.y = -4.4;
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  scene.add(grid);

  /* ---------- Interaction ---------- */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-10, -10);
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const rot = { y: 0, x: 0.12, vy: 0, vx: 0 };
  let dragging = false, moved = 0, last = { x: 0, y: 0 };
  let hovered = -1;
  let flying = null;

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
    if (reduceMotion) return window.EDEN_navigate(n.href);
    setTimeout(() => window.EDEN_navigate(n.href), 650);
  }

  /* ---------- Resize ---------- */
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const aspect = w / h;
    camera.position.z = aspect < 0.8 ? CAM_Z * 1.45 : aspect < 1.2 ? CAM_Z * 1.2 : CAM_Z;
    // Shift the scene away from the headline: right on wide screens, down on tall ones
    if (aspect >= 1.2) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, -h * 0.13, w, h);
    camera.updateProjectionMatrix();
    nodes.forEach((n) => (n.lw = 0));
  }
  resize();
  window.addEventListener("resize", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => nodes.forEach((n) => (n.lw = 0)));

  /* ---------- Loop ---------- */
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const speed = reduceMotion ? 0.25 : 1;
  let firstFrame = true;

  function animate() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime * speed;

    if (!dragging) {
      rot.vy *= 0.94;
      rot.vx *= 0.9;
      rot.y += rot.vy + (hovered < 0 ? 0.0011 * speed : 0.0003);
      rot.x += (0.12 - rot.x) * 0.02;
    }
    hub.rotation.y = rot.y;
    hub.rotation.x = rot.x;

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

    // roller: slow, steady roll
    roller.position.y = 0.55 + Math.sin(t * 0.8) * 0.05;
    roller.rotation.y = Math.sin(t * 0.25) * 0.25;
    sleeve.rotation.x -= dt * 0.9 * speed;

    // orbit lines draw on, hold, fade, repeat
    strokes.forEach((s) => {
      const u = s.mesh.userData;
      const cyc = (t * s.speed + s.offset) % 1.4;
      const prog = Math.min(1, cyc);
      const n = Math.max(2, Math.floor(prog * u.seg) + 1);
      s.mesh.geometry.setDrawRange(0, n);
      s.mesh.material.opacity = cyc > 1.2 ? u.base * (1 - (cyc - 1.2) / 0.2) : u.base;
      const a = ((n - 1) / u.seg) * Math.PI * 2;
      s.tip.position.set(Math.cos(a) * u.radius, 0, Math.sin(a) * u.radius);
      s.tip.visible = cyc < 1;
      s.mesh.rotation.y = s.dir * t * 0.03;
    });

    mist.rotation.y = t * 0.008;

    if (!dragging && !flying && pointer.x > -5) {
      const i = pick();
      if (i !== hovered && (i >= 0 || !document.activeElement || !document.activeElement.classList.contains("hub-label"))) setHover(i);
    }

    const w = window.innerWidth, h = window.innerHeight;
    nodes.forEach((n, i) => {
      const target = i === hovered ? 1 : 0;
      n.hover += (target - n.hover) * 0.12;
      n.group.position.y = n.pos.y + Math.sin(t * 0.8 + n.phase) * 0.05;
      n.tin.rotation.y = t * 0.3 + n.phase;
      n.tin.rotation.x = 0.28;
      n.group.scale.setScalar(1 + n.hover * 0.2);
      n.paint.material.emissiveIntensity = 0.05 + n.hover * 0.3;
      n.beam.material.opacity = 0.18 + n.hover * 0.5;

      n.group.getWorldPosition(tmp);
      const depth = tmp.clone().applyMatrix4(camera.matrixWorldInverse).z;
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * w;
      const y = (-tmp.y * 0.5 + 0.5) * h;
      const front = THREE.MathUtils.clamp((-depth - 6) / 6, 0, 1);
      const op = flying ? (i === flying.index ? 1 : 0) : 0.35 + front * 0.65;
      const s = 0.82 + front * 0.22 + n.hover * 0.06;
      if (!n.lw) n.lw = n.label.offsetWidth;
      let lx = x + 28;
      if (lx + n.lw > w - 8) lx = x - 28 - n.lw;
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
