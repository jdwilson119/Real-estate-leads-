/* ==========================================================================
   EDEN DECORATORS — 3D landing hub (three.js r128)
   A paint roller at the centre, painting brush-stroke rings around itself,
   with orbiting paint tins as "portals" to every page and a colour fan deck
   opening and closing in the background.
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
    { href: "about.html", title: "About Us", sub: "Est. 1981 · Armagh", n: "01", color: BLUE },
    { href: "industrial.html", title: "Industrial", sub: "Factories, plant & steel", n: "02", color: YELLOW },
    { href: "commercial.html", title: "Commercial", sub: "Schools, offices, hospitals", n: "03", color: SKY },
    { href: "contact.html", title: "Get a Quote", sub: "Call 028 3751 0816", n: "04", color: YELLOW },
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

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);
  const skyLight = new THREE.PointLight(SKY, 2.4, 30);
  skyLight.position.set(-4, 2, 3);
  scene.add(skyLight);
  const yellowLight = new THREE.PointLight(YELLOW, 1.4, 30);
  yellowLight.position.set(5, -2, 4);
  scene.add(yellowLight);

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
    // sky-blue band (where the roller last dipped into another colour)
    const band = g.createLinearGradient(0, 0, W, 0);
    band.addColorStop(0.0, "rgba(57,178,225,0)");
    band.addColorStop(0.08, "rgba(57,178,225,0.95)");
    band.addColorStop(0.22, "rgba(28,137,196,0.95)");
    band.addColorStop(0.3, "rgba(57,178,225,0)");
    g.fillStyle = band;
    g.fillRect(0, 0, W, H);
    // nap: thousands of tiny strokes running around the sleeve
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * W, y = rnd() * H, l = 6 + rnd() * 18;
      const light = rnd() < 0.5;
      g.strokeStyle = light ? `rgba(255,255,230,${0.12 + rnd() * 0.25})` : `rgba(160,130,0,${0.06 + rnd() * 0.14})`;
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
    new THREE.MeshStandardMaterial({ map: sleeveTex, bumpMap: sleeveTex, bumpScale: 0.025, roughness: 0.55, metalness: 0.05, emissive: 0x3a3500, emissiveIntensity: 0.35 })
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
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.142 - i * 0.004, 0.012, 6, 32), new THREE.MeshStandardMaterial({ color: SKY, roughness: 0.4 }));
    r.rotation.x = Math.PI / 2;
    r.position.y = -2.25 - i * 0.12;
    roller.add(r);
  }

  const rollerGlow = sprite(yellowGlowTex, 5.5, 0.28);
  roller.add(rollerGlow);

  // Paint drips falling from the bottom of the sleeve
  const drips = [];
  const dripGeo = new THREE.SphereGeometry(0.06, 12, 10);
  const dripMats = [YELLOW, YELLOW, YELLOW_SOFT, SKY].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.2, metalness: 0.1, emissive: c, emissiveIntensity: 0.25, transparent: true })
  );
  function resetDrip(d, initial) {
    d.mesh.position.set((Math.random() - 0.5) * (SLEEVE_L - 0.3), -SLEEVE_R + 0.02, (Math.random() - 0.5) * 0.2);
    d.v = 0;
    d.hang = 0.4 + Math.random() * 1.8; // seconds clinging before it lets go
    d.grow = 0;
    if (initial) d.hang = Math.random() * 3;
  }
  for (let i = 0; i < (window.innerWidth < 700 ? 8 : 14); i++) {
    const m = new THREE.Mesh(dripGeo, dripMats[i % dripMats.length]);
    roller.add(m);
    const d = { mesh: m };
    resetDrip(d, true);
    drips.push(d);
  }

  /* ---------- Brush-stroke rings, painted on and off around the roller ---------- */
  function strokeTexture(rgb) {
    const W = 2048, H = 128, c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    // ragged-edged stroke body
    g.fillStyle = `rgb(${rgb})`;
    g.beginPath();
    g.moveTo(0, 22);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, 14 + rnd() * 16);
    for (let x = W; x >= 0; x -= 16) g.lineTo(x, H - 14 - rnd() * 16);
    g.closePath();
    g.fill();
    // bristle streaks along the stroke
    for (let i = 0; i < 260; i++) {
      const y = 12 + rnd() * (H - 24);
      const x = rnd() * W, l = 80 + rnd() * 500;
      g.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.22)" : "rgba(0,20,40,0.18)";
      g.lineWidth = 1 + rnd() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l, y + (rnd() - 0.5) * 4);
      g.stroke();
    }
    // dry-brush gaps
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 90; i++) {
      const y = rnd() < 0.5 ? 10 + rnd() * 18 : H - 28 + rnd() * 18;
      g.fillRect(rnd() * W, y, 20 + rnd() * 160, 1 + rnd() * 3);
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  function strokeRing(radius, width, rgb, opacity) {
    // A flat ring whose u runs around the circle so the stroke texture follows it
    const seg = 220;
    const geo = new THREE.BufferGeometry();
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * (radius - width / 2), 0, sa * (radius - width / 2));
      pos.push(ca * (radius + width / 2), 0, sa * (radius + width / 2));
      uv.push(i / seg, 0, i / seg, 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ map: strokeTexture(rgb), transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.total = idx.length;
    mesh.userData.seg = seg;
    return mesh;
  }

  const strokeA = strokeRing(2.75, 0.42, "255,241,58", 0.9);
  strokeA.rotation.x = 0.18;
  hub.add(strokeA);
  const strokeB = strokeRing(3.35, 0.3, "57,178,225", 0.75);
  strokeB.rotation.x = -0.35;
  strokeB.rotation.z = 0.28;
  hub.add(strokeB);
  const strokeC = strokeRing(2.2, 0.16, "155,215,240", 0.4);
  strokeC.rotation.x = 1.1;
  strokeC.rotation.y = 0.5;
  hub.add(strokeC);
  const strokes = [
    { mesh: strokeA, speed: 0.13, offset: 0, dir: 1 },
    { mesh: strokeB, speed: 0.09, offset: 0.45, dir: -1 },
    { mesh: strokeC, speed: 0.17, offset: 0.2, dir: 1 },
  ];
  // glint at the wet leading edge of each stroke
  strokes.forEach((s, i) => {
    s.tip = sprite(i === 1 ? skyGlowTex : yellowGlowTex, 0.55, 0.9);
    s.mesh.add(s.tip);
    s.radius = [2.75, 3.35, 2.2][i];
  });

  /* ---------- Colour fan deck in the background ---------- */
  const fan = new THREE.Group();
  scene.add(fan);
  const FAN_Z = -6;
  const CARD_W = 1.35, CARD_H = 6.2;
  const FAN_SETS = [
    ["#e9f6fc", "#9bd7f0", "#39b2e1"],
    ["#cfe7f5", "#5aa9d8", "#1c89c4"],
    ["#d5e3f0", "#6f9fcc", "#2d75b1"],
    ["#c7d9ea", "#3f7fb8", "#0058a0"],
    ["#fffbe0", "#fff696", "#fff13a"],
    ["#f6f3ec", "#e3dccd", "#b9ad94"],
    ["#eef1f3", "#c6ced4", "#8c98a2"],
    ["#fff7d6", "#ffe27a", "#f2c200"],
    ["#e4f4f1", "#9fd8cc", "#4bb3a0"],
  ];
  const fanCards = [];
  FAN_SETS.forEach((set, i) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 1152;
    const g = c.getContext("2d");
    g.fillStyle = "#0a1f33";
    g.beginPath();
    g.roundRect ? g.roundRect(0, 0, 256, 1152, 18) : g.rect(0, 0, 256, 1152);
    g.fill();
    set.forEach((col, k) => {
      g.fillStyle = col;
      g.fillRect(14, 14 + k * 300, 228, 284);
      g.fillStyle = k === 2 && i < 4 ? "rgba(255,255,255,0.85)" : "rgba(3,16,28,0.55)";
      g.font = "600 22px Inter, Arial, sans-serif";
      g.fillText("EDEN " + String(i + 1).padStart(2, "0") + "-" + (k + 1), 28, 14 + k * 300 + 262);
    });
    g.font = "700 30px Unbounded, Arial, sans-serif";
    g.fillStyle = "#fff13a";
    g.fillText("EDEN", 28, 1060);
    g.fillStyle = "#8197aa";
    g.font = "500 18px Inter, Arial, sans-serif";
    g.fillText("Est. 1981 · Armagh", 28, 1100);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const pivot = new THREE.Group();
    pivot.position.set(0, -4.2, FAN_Z + i * 0.012);
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_W, CARD_H),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false })
    );
    card.position.y = CARD_H / 2 - 0.35;
    pivot.add(card);
    // rivet
    fan.add(pivot);
    fanCards.push({ pivot, card, k: i / (FAN_SETS.length - 1) - 0.5 });
  });
  const rivet = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: 0xcfd8e0, transparent: true, opacity: 0.6 }));
  rivet.position.set(0, -4.2, FAN_Z + 0.2);
  fan.add(rivet);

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
    g.font = "700 64px Unbounded, Arial, sans-serif";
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
    const paintMat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.15, metalness: 0.1, emissive: p.color, emissiveIntensity: 0.35 });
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
    tin.rotation.z = 0.18;

    const glow = sprite(p.color === YELLOW ? yellowGlowTex : skyGlowTex, 1.8, 0.4);
    g.add(glow);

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
      new THREE.LineBasicMaterial({ color: p.color, transparent: true, opacity: 0.3 })
    );
    hub.add(beam);

    // A droplet travelling along the trail
    const pulse = sprite(p.color === YELLOW ? yellowGlowTex : skyGlowTex, 0.45, 0.9);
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

    nodes.push({ group: g, tin, paint, glow, hit, beam, pulse, curve, label: a, pos, phase: Math.random() * 10, hover: 0, href: p.href, color: p.color });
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
      size, vertexColors: true, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
      map: skyGlowTex,
    });
    return new THREE.Points(geo, mat);
  }
  const isSmall = window.innerWidth < 700;
  const mist = particleField(isSmall ? 900 : 1800, 5, 22, 0.12, [SKY, YELLOW]);
  scene.add(mist);
  const halo = particleField(isSmall ? 300 : 550, 2.3, 3.4, 0.06, [YELLOW_SOFT, SKY]);
  hub.add(halo);

  // Floor grid for depth
  const grid = new THREE.GridHelper(80, 80, MID, 0x0b2c47);
  grid.position.y = -4.4;
  grid.material.transparent = true;
  grid.material.opacity = 0.25;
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
    const fanOpacity = aspect < 0.8 ? 0.3 : 0.55;
    fanCards.forEach((f) => (f.card.material.opacity = fanOpacity));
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
      rot.y += rot.vy + (hovered < 0 ? 0.0018 * speed : 0.0004);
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

    // roller: bob, sway and roll
    roller.position.y = 0.55 + Math.sin(t * 1.1) * 0.12;
    roller.rotation.z = Math.sin(t * 0.7) * 0.08;
    roller.rotation.y = Math.sin(t * 0.35) * 0.35 - rot.y * 0; // stays roughly facing out
    sleeve.rotation.x -= dt * 1.6 * speed;
    rollerGlow.material.opacity = 0.22 + Math.sin(t * 2) * 0.05;

    // drips cling, swell, then fall
    drips.forEach((d) => {
      if (d.hang > 0) {
        d.hang -= dt * speed;
        d.grow = Math.min(1, d.grow + dt * 0.8);
        const s = 0.4 + d.grow * 0.8;
        d.mesh.scale.set(s, s * (1 + d.grow * 0.8), s);
        d.mesh.material.opacity = 1;
      } else {
        d.v += 6 * dt * speed;
        d.mesh.position.y -= d.v * dt;
        d.mesh.scale.y = 1.2 + Math.min(1.2, d.v * 0.2);
        if (d.mesh.position.y < -3.4) d.mesh.material.opacity = Math.max(0, 1 + (d.mesh.position.y + 3.4) / 1.4);
        if (d.mesh.position.y < -5) resetDrip(d, false);
      }
    });

    // brush strokes: paint on, hold, wipe off, repeat
    strokes.forEach((s) => {
      const cyc = (t * s.speed + s.offset) % 1.4; // 0..1 paint on, 1..1.2 hold, 1.2..1.4 fade
      const prog = Math.min(1, cyc);
      const segs = Math.max(1, Math.floor(prog * s.mesh.userData.seg));
      s.mesh.geometry.setDrawRange(0, segs * 6);
      const base = s === strokes[0] ? 0.9 : s === strokes[1] ? 0.75 : 0.4;
      s.mesh.material.opacity = cyc > 1.2 ? base * (1 - (cyc - 1.2) / 0.2) : base;
      const a = (segs / s.mesh.userData.seg) * Math.PI * 2;
      s.tip.position.set(Math.cos(a) * s.radius, 0.02, Math.sin(a) * s.radius);
      s.tip.material.opacity = cyc < 1 ? 0.9 : 0;
      s.mesh.rotation.y = s.dir * t * 0.05;
    });

    halo.rotation.y = -t * 0.04;
    mist.rotation.y = t * 0.008;

    // fan deck breathes open and closed, always facing the viewer
    fan.quaternion.copy(camera.quaternion);
    const spread = 1.5 + Math.sin(t * 0.35) * 0.45;
    fanCards.forEach((f) => (f.pivot.rotation.z = -f.k * spread));

    if (!dragging && !flying && pointer.x > -5) {
      const i = pick();
      if (i !== hovered && (i >= 0 || !document.activeElement || !document.activeElement.classList.contains("hub-label"))) setHover(i);
    }

    const w = window.innerWidth, h = window.innerHeight;
    nodes.forEach((n, i) => {
      const target = i === hovered ? 1 : 0;
      n.hover += (target - n.hover) * 0.12;
      n.group.position.y = n.pos.y + Math.sin(t * 1.2 + n.phase) * 0.12;
      n.tin.rotation.y = t * 0.6 + n.phase;
      n.tin.rotation.x = Math.sin(t * 0.8 + n.phase) * 0.15 + 0.25;
      n.group.scale.setScalar(1 + n.hover * 0.4);
      n.paint.material.emissiveIntensity = 0.35 + n.hover * 0.6;
      n.glow.material.opacity = 0.35 + n.hover * 0.5;
      n.beam.material.opacity = 0.22 + n.hover * 0.6;

      const pk = (t * 0.4 + i * 0.25) % 1;
      n.curve.getPoint(pk, n.pulse.position);
      n.pulse.material.opacity = Math.sin(pk * Math.PI) * 0.9;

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
