<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#09111e" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <link rel="manifest" href="./manifest.webmanifest?v=3" />
  <title>Proyecto F1 3D · Azul</title>
  <style>
    :root {
      --panel: rgba(9, 17, 30, 0.72);
      --border: rgba(255, 255, 255, 0.16);
      --text: #f4f7fb;
      --muted: #9eb2cc;
      --blue: #1d6fff;
      --blue-glow: #4da3ff;
      --drs: #22d3ee;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #09111e;
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", Segoe UI, Roboto, sans-serif;
      touch-action: none;
    }
    #scene { position: fixed; inset: 0; width: 100%; height: 100%; display: block; }

    .hud {
      position: fixed;
      top: max(12px, env(safe-area-inset-top));
      left: 12px;
      right: 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      z-index: 10;
      pointer-events: none;
    }
    .telemetry {
      background: var(--panel);
      backdrop-filter: blur(12px);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 10px 14px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .tag { font-size: 11px; letter-spacing: 0.12em; color: var(--muted); text-transform: uppercase; }
    .tag strong { color: var(--blue-glow); }
    .metrics { display: flex; gap: 12px; font-size: 14px; font-weight: 800; font-variant-numeric: tabular-nums; }
    .drs-txt { color: var(--drs); }

    .side { display: flex; flex-direction: column; align-items: flex-end; gap: 7px; }
    .minimap {
      width: 124px;
      height: 78px;
      background: var(--panel);
      backdrop-filter: blur(10px);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 4px;
    }
    .chips { display: flex; gap: 6px; pointer-events: auto; }
    .chip {
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--text);
      border-radius: 999px;
      padding: 6px 11px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .chip.on { border-color: var(--drs); color: var(--drs); }

    .dock {
      position: fixed;
      left: 16px;
      right: 16px;
      bottom: max(18px, env(safe-area-inset-bottom));
      display: flex;
      gap: 12px;
      z-index: 10;
      pointer-events: none;
    }
    .single-btn {
      pointer-events: auto;
      flex: 1;
      height: 78px;
      border-radius: 24px;
      border: 1px solid rgba(130, 196, 255, 0.45);
      background: linear-gradient(135deg, #1b6dff 0%, #0d368a 100%);
      color: #fff;
      font-size: 17px;
      font-weight: 900;
      letter-spacing: 0.04em;
      box-shadow: 0 16px 36px rgba(27, 109, 255, 0.38);
      transition: transform 0.07s ease, filter 0.1s ease;
    }
    .single-btn.pressed {
      transform: scale(0.97);
      filter: brightness(1.18);
      box-shadow: 0 8px 22px rgba(77, 163, 255, 0.55);
    }
    .drs-btn {
      pointer-events: auto;
      width: 96px;
      height: 78px;
      border-radius: 24px;
      border: 1px solid rgba(34, 211, 238, 0.5);
      background: var(--panel);
      color: var(--drs);
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.06em;
    }
    .drs-btn.active {
      background: rgba(34, 211, 238, 0.22);
      box-shadow: 0 0 24px rgba(34, 211, 238, 0.35);
    }
  </style>
</head>
<body>
  <canvas id="scene"></canvas>

  <div class="hud">
    <div class="telemetry">
      <div class="tag"><strong>PROYECTO F1</strong> · AZUL #16 · GP 3D</div>
      <div class="metrics">
        <span id="spd">0 km/h</span>
        <span id="lap">VUELTA 1/3</span>
        <span id="drs-lbl" class="drs-txt">DRS 100%</span>
      </div>
    </div>
    <div class="side">
      <canvas id="minimap" class="minimap" width="124" height="78"></canvas>
      <div class="chips">
        <button id="snd-btn" class="chip" type="button">Audio OFF</button>
        <button id="rst-btn" class="chip" type="button">Reset</button>
      </div>
    </div>
  </div>

  <div class="dock">
    <button id="apex-btn" class="single-btn" type="button">MANTÉN · APEX / GIRO</button>
    <button id="drs-btn" class="drs-btn" type="button">DRS</button>
  </div>

  <script type="importmap">
    {
      "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js"
      }
    }
  </script>
  <script type="module">
    import * as THREE from 'three';

    const canvas = document.getElementById('scene');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#6ca6e8');
    scene.fog = new THREE.FogExp2('#88b8ec', 0.00145);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.3, 1200);

    scene.add(new THREE.HemisphereLight('#dceeff', '#2f452d', 1.15));
    const sun = new THREE.DirectionalLight('#fff5e4', 2.4);
    sun.position.set(180, 220, 110);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sBound = 280;
    sun.shadow.camera.left = -sBound;
    sun.shadow.camera.right = sBound;
    sun.shadow.camera.top = sBound;
    sun.shadow.camera.bottom = -sBound;
    sun.shadow.camera.far = 700;
    scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600),
      new THREE.MeshStandardMaterial({ color: '#243b28', roughness: 0.96 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.15;
    ground.receiveShadow = true;
    scene.add(ground);

    const pts = [
      new THREE.Vector3(0, 0, 240),
      new THREE.Vector3(145, 0, 240),
      new THREE.Vector3(245, 0, 165),
      new THREE.Vector3(215, 0, 45),
      new THREE.Vector3(268, 0, -68),
      new THREE.Vector3(195, 0, -210),
      new THREE.Vector3(45, 0, -245),
      new THREE.Vector3(-115, 0, -195),
      new THREE.Vector3(-235, 0, -110),
      new THREE.Vector3(-205, 0, 35),
      new THREE.Vector3(-255, 0, 165),
      new THREE.Vector3(-140, 0, 242)
    ];
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);
    const roadWidth = 24;
    const segments = 320;

    function makeCurbTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 64;
      const g = c.getContext('2d');
      const stripes = 8;
      const sw = c.width / stripes;
      for (let i = 0; i < stripes; i++) {
        g.fillStyle = i % 2 === 0 ? '#d92638' : '#f4f7fb';
        g.fillRect(i * sw, 0, sw + 1, c.height);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(80, 1);
      return tex;
    }

    const roadPos = [], roadUV = [], roadIdx = [];
    const curbPos = [], curbUV = [], curbIdx = [];
    const wallPos = [], wallIdx = [];

    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const nrm = new THREE.Vector3(-tan.z, 0, tan.x);

      const half = roadWidth * 0.5;
      const l = p.clone().addScaledVector(nrm, -half);
      const r = p.clone().addScaledVector(nrm, half);
      roadPos.push(l.x, 0.04, l.z, r.x, 0.04, r.z);
      roadUV.push(0, t * 90, 1, t * 90);

      const cL = p.clone().addScaledVector(nrm, -(half + 3.2));
      const cR = p.clone().addScaledVector(nrm, half + 3.2);
      curbPos.push(cL.x, 0.08, cL.z, l.x, 0.08, l.z, r.x, 0.08, r.z, cR.x, 0.08, cR.z);
      curbUV.push(0, t * 85, 1, t * 85, 0, t * 85, 1, t * 85);

      const wL = p.clone().addScaledVector(nrm, -(half + 6.5));
      const wR = p.clone().addScaledVector(nrm, half + 6.5);
      wallPos.push(wL.x, 0, wL.z, wL.x, 2.6, wL.z, wR.x, 0, wR.z, wR.x, 2.6, wR.z);

      if (i < segments - 1) {
        const b = i * 2;
        roadIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        const cb = i * 4;
        curbIdx.push(cb, cb + 1, cb + 4, cb + 1, cb + 5, cb + 4, cb + 2, cb + 3, cb + 6, cb + 3, cb + 7, cb + 6);
        wallIdx.push(cb, cb + 1, cb + 4, cb + 1, cb + 5, cb + 4, cb + 2, cb + 3, cb + 6, cb + 3, cb + 7, cb + 6);
      }
    }
    const lb = (segments - 1) * 2;
    roadIdx.push(lb, lb + 1, 0, lb + 1, 1, 0);
    const lcb = (segments - 1) * 4;
    curbIdx.push(lcb, lcb + 1, 0, lcb + 1, 1, 0, lcb + 2, lcb + 3, 2, lcb + 3, 3, 2);
    wallIdx.push(lcb, lcb + 1, 0, lcb + 1, 1, 0, lcb + 2, lcb + 3, 2, lcb + 3, 3, 2);

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUV, 2));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();
    const road = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({ color: '#262d36', roughness: 0.72, metalness: 0.08 }));
    road.receiveShadow = true;
    scene.add(road);

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
    curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUV, 2));
    curbGeo.setIndex(curbIdx);
    curbGeo.computeVertexNormals();
    const curb = new THREE.Mesh(curbGeo, new THREE.MeshStandardMaterial({ map: makeCurbTexture(), roughness: 0.55 }));
    curb.receiveShadow = true;
    scene.add(curb);

    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
    wallGeo.setIndex(wallIdx);
    wallGeo.computeVertexNormals();
    const walls = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ color: '#dbe4f0', roughness: 0.5, side: THREE.DoubleSide }));
    walls.castShadow = true;
    scene.add(walls);

    const p0 = curve.getPointAt(0);
    const t0 = curve.getTangentAt(0);
    const finish = new THREE.Mesh(
      new THREE.PlaneGeometry(roadWidth, 4.5),
      new THREE.MeshBasicMaterial({ color: '#f8fafc', side: THREE.DoubleSide })
    );
    finish.rotation.x = -Math.PI / 2;
    finish.position.set(p0.x, 0.1, p0.z);
    finish.rotation.z = Math.atan2(t0.x, t0.z);
    scene.add(finish);

    function buildF1(mainHex, trimHex) {
      const g = new THREE.Group();
      const paint = new THREE.MeshStandardMaterial({ color: mainHex, metalness: 0.62, roughness: 0.22 });
      const carbon = new THREE.MeshStandardMaterial({ color: '#13171f', roughness: 0.65 });
      const trim = new THREE.MeshStandardMaterial({ color: trimHex, metalness: 0.35, roughness: 0.35 });

      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.52, 5.6), paint);
      nose.position.set(0, 0.62, 0.4);
      nose.castShadow = true;
      g.add(nose);

      const sidepods = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.68, 2.7), paint);
      sidepods.position.set(0, 0.66, -0.45);
      sidepods.castShadow = true;
      g.add(sidepods);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.11, 10, 22, Math.PI), carbon);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.18, 0.85);
      g.add(halo);

      const frontWing = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.18, 1.05), trim);
      frontWing.position.set(0, 0.32, 3.15);
      frontWing.castShadow = true;
      g.add(frontWing);

      const rearWing = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.95, 0.55), paint);
      rearWing.position.set(0, 1.38, -2.85);
      rearWing.castShadow = true;
      g.add(rearWing);

      const wheelGeo = new THREE.CylinderGeometry(0.64, 0.64, 0.68, 20);
      wheelGeo.rotateZ(Math.PI / 2);
      [
        [-1.62, 0.64, 2.05], [1.62, 0.64, 2.05],
        [-1.68, 0.64, -2.05], [1.68, 0.64, -2.05]
      ].forEach(([x, y, z]) => {
        const w = new THREE.Mesh(wheelGeo, carbon);
        w.position.set(x, y, z);
        w.castShadow = true;
        g.add(w);
      });
      return g;
    }

    const player = buildF1('#1565ff', '#9bd0ff');
    scene.add(player);

    const aiCars = [
      { t: 0.035, lane: -5.2, spd: 0.052, mesh: buildF1('#e11d2e', '#ffe4e6') },
      { t: 0.075, lane: 5.4, spd: 0.048, mesh: buildF1('#0f766e', '#ccfbf1') }
    ];
    aiCars.forEach(c => scene.add(c.mesh));

    // --- Audio F1 envolvente y fuerte (con compresor) ---
    let holding = false, drsOn = false, drsEnergy = 100;
    const apexBtn = document.getElementById('apex-btn');
    const drsBtn = document.getElementById('drs-btn');
    const sndBtn = document.getElementById('snd-btn');
    const rstBtn = document.getElementById('rst-btn');

    let audioCtx = null, masterGain = null, engineGain = null;
    let oscBase = null, oscHarm = null, oscSub = null, engineFilter = null;
    let rivalNodes = [];

    function makeNoiseBuffer(ctx) {
      const len = ctx.sampleRate * 1.5;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return buf;
    }

    function ensureAudio() {
      if (audioCtx) {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();

      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.12;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.55;
      masterGain.connect(compressor);
      compressor.connect(audioCtx.destination);

      // Motor principal F1 (grave + cuerpo + armónico agudo)
      engineFilter = audioCtx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 950;
      engineFilter.Q.value = 2.6;

      engineGain = audioCtx.createGain();
      engineGain.gain.value = 0.34;

      oscSub = audioCtx.createOscillator();
      oscSub.type = 'triangle';
      oscSub.frequency.value = 65;
      const subGain = audioCtx.createGain();
      subGain.gain.value = 0.55;
      oscSub.connect(subGain).connect(engineFilter);

      oscBase = audioCtx.createOscillator();
      oscBase.type = 'sawtooth';
      oscBase.frequency.value = 130;
      const baseGain = audioCtx.createGain();
      baseGain.gain.value = 0.45;
      oscBase.connect(baseGain).connect(engineFilter);

      oscHarm = audioCtx.createOscillator();
      oscHarm.type = 'sawtooth';
      oscHarm.frequency.value = 390;
      const harmGain = audioCtx.createGain();
      harmGain.gain.value = 0.22;
      oscHarm.connect(harmGain).connect(engineFilter);

      // Viento / estela de velocidad (DRS)
      const noise = audioCtx.createBufferSource();
      noise.buffer = makeNoiseBuffer(audioCtx);
      noise.loop = true;
      const windFilter = audioCtx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 1200;
      windFilter.Q.value = 0.8;
      const windGain = audioCtx.createGain();
      windGain.gain.value = 0.08;
      noise.connect(windFilter).connect(windGain).connect(masterGain);

      engineFilter.connect(engineGain).connect(masterGain);

      // Sonido envolvente estéreo de rivales (paneo izquierda/derecha)
      rivalNodes = aiCars.map(() => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 120;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 700;
        const g = audioCtx.createGain();
        g.gain.value = 0.0;
        const pan = audioCtx.createStereoPanner();
        pan.pan.value = 0;
        osc.connect(filter).connect(g).connect(pan).connect(masterGain);
        osc.start();
        return { osc, filter, g, pan };
      });

      oscSub.start();
      oscBase.start();
      oscHarm.start();
      noise.start();

      sndBtn.textContent = 'Audio ON';
      sndBtn.classList.add('on');
    }

    const setHolding = (v) => { holding = v; apexBtn.classList.toggle('pressed', v); };
    apexBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); ensureAudio(); setHolding(true); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => apexBtn.addEventListener(ev, () => setHolding(false)));

    drsBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ensureAudio();
      if (drsEnergy > 10) { drsOn = !drsOn; drsBtn.classList.toggle('active', drsOn); }
    });

    sndBtn.addEventListener('click', () => {
      if (!audioCtx) { ensureAudio(); return; }
      const turnOn = masterGain.gain.value < 0.01;
      masterGain.gain.setTargetAtTime(turnOn ? 0.55 : 0.0, audioCtx.currentTime, 0.06);
      sndBtn.textContent = turnOn ? 'Audio ON' : 'Audio OFF';
      sndBtn.classList.toggle('on', turnOn);
    });

    let progress = 0, lane = 0, speed = 0, lap = 1;
    const maxLaps = 3;

    function resetRace() {
      progress = 0; lane = 0; speed = 0; lap = 1;
      drsEnergy = 100; drsOn = false; drsBtn.classList.remove('active');
    }
    rstBtn.addEventListener('click', resetRace);

    const mCtx = document.getElementById('minimap').getContext('2d');
    const mPts = curve.getSpacedPoints(120);
    const box = mPts.reduce((a, p) => ({
      minX: Math.min(a.minX, p.x), maxX: Math.max(a.maxX, p.x),
      minZ: Math.min(a.minZ, p.z), maxZ: Math.max(a.maxZ, p.z)
    }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });

    function drawMini(pos) {
      const w = mCtx.canvas.width, h = mCtx.canvas.height;
      mCtx.clearRect(0, 0, w, h);
      const map = (x, z) => [
        8 + ((x - box.minX) / (box.maxX - box.minX || 1)) * (w - 16),
        8 + ((z - box.minZ) / (box.maxZ - box.minZ || 1)) * (h - 16)
      ];
      mCtx.beginPath();
      mPts.forEach((p, i) => { const [x, y] = map(p.x, p.z); i ? mCtx.lineTo(x, y) : mCtx.moveTo(x, y); });
      mCtx.closePath();
      mCtx.strokeStyle = 'rgba(255,255,255,0.5)';
      mCtx.lineWidth = 2;
      mCtx.stroke();
      const [px, py] = map(pos.x, pos.z);
      mCtx.beginPath(); mCtx.arc(px, py, 4.2, 0, Math.PI * 2);
      mCtx.fillStyle = '#4da3ff'; mCtx.fill();
    }

    const clock = new THREE.Clock();
    const spdEl = document.getElementById('spd');
    const lapEl = document.getElementById('lap');
    const drsEl = document.getElementById('drs-lbl');

    function loop() {
      requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (drsOn && drsEnergy > 0) {
        drsEnergy = Math.max(0, drsEnergy - dt * 26);
        if (drsEnergy === 0) { drsOn = false; drsBtn.classList.remove('active'); }
      } else {
        drsEnergy = Math.min(100, drsEnergy + dt * 12);
      }

      const targetSpd = drsOn ? 0.125 : (holding ? 0.095 : 0.106);
      speed += (targetSpd - speed) * Math.min(1, dt * 3.5);

      const curT = curve.getTangentAt(progress % 1);
      const nxtT = curve.getTangentAt((progress + 0.035) % 1);
      const curveAmt = curT.x * nxtT.z - curT.z * nxtT.x;

      const targetLane = holding
        ? THREE.MathUtils.clamp(curveAmt * 85, -7.2, 7.2)
        : THREE.MathUtils.clamp(-curveAmt * 28, -4.5, 4.5);
      lane += (targetLane - lane) * Math.min(1, dt * 5.6);

      const prevLap = Math.floor(progress);
      progress += speed * dt;
      if (Math.floor(progress) > prevLap) lap = Math.min(maxLaps, lap + 1);

      const p = curve.getPointAt(progress % 1);
      const tan = curve.getTangentAt(progress % 1).normalize();
      const nrm = new THREE.Vector3(-tan.z, 0, tan.x);
      const carPos = p.clone().addScaledVector(nrm, lane);

      player.position.copy(carPos);
      player.rotation.y = Math.atan2(tan.x, tan.z) + (holding ? -curveAmt * 1.15 : 0);

      aiCars.forEach((c, idx) => {
        c.t = (c.t + c.spd * dt) % 1;
        const ap = curve.getPointAt(c.t);
        const at = curve.getTangentAt(c.t).normalize();
        const an = new THREE.Vector3(-at.z, 0, at.x);
        c.mesh.position.copy(ap).addScaledVector(an, c.lane);
        c.mesh.rotation.y = Math.atan2(at.x, at.z);

        const node = rivalNodes[idx];
        if (node && audioCtx) {
          const dist = carPos.distanceTo(c.mesh.position);
          const prox = THREE.MathUtils.clamp(1 - dist / 140, 0, 1);
          const sideDiff = (c.lane - lane) / 12;
          const doppler = 1 + THREE.MathUtils.clamp((c.t - (progress % 1)) * 2.2, -0.18, 0.22);
          node.pan.pan.setTargetAtTime(THREE.MathUtils.clamp(sideDiff, -1, 1), audioCtx.currentTime, 0.06);
          node.osc.frequency.setTargetAtTime(125 * doppler, audioCtx.currentTime, 0.06);
          node.g.gain.setTargetAtTime(prox * prox * 0.16, audioCtx.currentTime, 0.08);
        }
      });

      const targetFov = drsOn ? 75 : (holding ? 63 : 60);
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();

      const camTarget = carPos.clone().addScaledVector(tan, -16.5).add(new THREE.Vector3(0, 7.2, 0));
      camera.position.lerp(camTarget, Math.min(1, dt * 8.5));
      camera.lookAt(carPos.clone().addScaledVector(tan, 18).add(new THREE.Vector3(0, 1.5, 0)));

      if (audioCtx && oscBase && oscHarm && oscSub && engineFilter) {
        const rpmRatio = THREE.MathUtils.clamp(speed / 0.135, 0.15, 1.15);
        const gearShift = ((rpmRatio * 5.2) % 1) * 0.35 + 0.65;
        const baseFreq = 95 + rpmRatio * 290 * gearShift + (holding ? 28 : 0) + (drsOn ? 40 : 0);
        oscSub.frequency.setTargetAtTime(baseFreq * 0.5, audioCtx.currentTime, 0.04);
        oscBase.frequency.setTargetAtTime(baseFreq, audioCtx.currentTime, 0.04);
        oscHarm.frequency.setTargetAtTime(baseFreq * 2.95, audioCtx.currentTime, 0.04);
        engineFilter.frequency.setTargetAtTime(520 + rpmRatio * 1850 + (drsOn ? 650 : 0), audioCtx.currentTime, 0.05);
      }

      spdEl.textContent = `${Math.round(speed * 2720)} km/h`;
      lapEl.textContent = `VUELTA ${lap}/${maxLaps}`;
      drsEl.textContent = drsOn ? 'DRS ACTIVO' : `DRS ${Math.round(drsEnergy)}%`;
      drawMini(carPos);

      renderer.render(scene, camera);
    }

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js?v=3').catch(() => {});
    }

    loop();
  </script>
</body>
</html>
