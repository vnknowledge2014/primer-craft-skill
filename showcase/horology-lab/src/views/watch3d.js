/**
 * Lazy-loaded procedural 3D cel-shaded mechanical watch movement (Three.js).
 * Follows primer-sim-3d + teardown rules:
 *  - ZERO domain physics here (all poses read from watchModel.computeWatchState).
 *  - EdgesGeometry dark ink outlines on matte/satin pale studio materials.
 *  - Exploded view (E), cutaway bridge toggle, click-to-zoom projected HTML pins.
 *  - Graceful 2D fallback if WebGL context cannot be created.
 */
import { WATCH_CONSTANTS, computeWatchState } from '../model/watchModel.js';
import { renderGearSchematicSVG } from './diagrams2d.js';

let threePromise = null;
function loadThree() {
  if (!threePromise) threePromise = import('three');
  return threePromise;
}

function makeGearShape(THREE, teeth, outerR, rootR, holeR) {
  const shape = new THREE.Shape();
  const step = (2 * Math.PI) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const a1 = a + step * 0.22;
    const a2 = a + step * 0.34;
    const a3 = a + step * 0.62;
    const a4 = a + step * 0.74;
    const x0 = Math.cos(a) * rootR;
    const y0 = Math.sin(a) * rootR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();
  if (holeR > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return shape;
}

function addInkEdges(THREE, mesh, color = 0x1e222b, threshold = 26, opacity = 0.68) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  mesh.add(line);
  return line;
}

export async function mountWatch3D(container, callbacks) {
  const { getParams, onSelectPart, onTick, lang } = callbacks;
  container.innerHTML = '';

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', 'Interactive 3D mechanical watch movement');
  container.appendChild(canvas);

  const calloutLayer = document.createElement('div');
  calloutLayer.className = 'callout-layer';
  container.appendChild(calloutLayer);

  let THREE;
  try {
    THREE = await loadThree();
  } catch (err) {
    container.innerHTML = `<div class="viewport-fallback"><div><p><strong>3D engine unavailable.</strong> Showing live 2D schematic fallback.</p><div id="fb2d"></div></div></div>`;
    const fb = container.querySelector('#fb2d');
    if (fb) fb.innerHTML = renderGearSchematicSVG(computeWatchState(getParams(), 0));
    return { dispose() {}, updateTheme() {}, setCameraPreset() {} };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' });
  } catch (err) {
    container.innerHTML = `<div class="viewport-fallback"><div><p><strong>WebGL disabled or unavailable.</strong> Showing live 2D schematic synced to the same physics model.</p><div id="fb2d"></div></div></div>`;
    const fb = container.querySelector('#fb2d');
    if (fb) fb.innerHTML = renderGearSchematicSVG(computeWatchState(getParams(), 0));
    return { dispose() {}, updateTheme() {}, setCameraPreset() {} };
  }

  const readBg = () => {
    const css = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#f6f1e6';
    return new THREE.Color(css);
  };

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = readBg();

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 80);

  // Pale studio lighting (per teardown & primer-sim-3d)
  const hemi = new THREE.HemisphereLight(0xfffaf0, 0xd8cfc0, 1.2);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e0, 1.35);
  key.position.set(5, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 25;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc2d8f2, 0.5);
  rim.position.set(-5, 4, -5);
  scene.add(rim);

  // Materials (roughness >= 0.45 on large metals to prevent glare without HDRI)
  const matPlate = new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.58, metalness: 0.2 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xd9a742, roughness: 0.48, metalness: 0.35 });
  const matGoldLight = new THREE.MeshStandardMaterial({ color: 0xe6be63, roughness: 0.46, metalness: 0.38 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0xb0b8c5, roughness: 0.5, metalness: 0.35 });
  const matRuby = new THREE.MeshStandardMaterial({ color: 0xb83b1d, roughness: 0.32, metalness: 0.1 });
  const matBlue = new THREE.MeshStandardMaterial({ color: 0x205295, roughness: 0.36, metalness: 0.45 });
  const matBridge = new THREE.MeshStandardMaterial({
    color: 0xe8e1d4,
    roughness: 0.62,
    metalness: 0.12,
    transparent: true,
    opacity: 0.36,
  });

  // Ground cutting mat shadow catcher (polygonOffset prevents z-fighting)
  const floorGeo = new THREE.CircleGeometry(6.5, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xebe4d4,
    roughness: 0.92,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.35;
  floor.receiveShadow = true;
  scene.add(floor);

  const root = new THREE.Group();
  scene.add(root);

  // Layer 0: Mainplate
  const plateMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.3, 0.22, 48), matPlate);
  plateMesh.position.y = -0.14;
  plateMesh.receiveShadow = true;
  plateMesh.castShadow = true;
  addInkEdges(THREE, plateMesh, 0x1e222b, 35, 0.55);
  root.add(plateMesh);

  // Helper to extrude a toothed gear lying flat in XZ
  function buildGear(teeth, outerR, rootR, holeR, height, mat, yPos, x, z, explodeY) {
    const shape = makeGearShape(THREE, teeth, outerR, rootR, holeR);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 1,
    });
    geo.rotateX(-Math.PI / 2);
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addInkEdges(THREE, mesh, 0x1e222b, 28, 0.65);
    group.add(mesh);

    // Ruby bearing jewel center
    const jewel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, height + 0.05, 16), matRuby);
    jewel.position.y = height / 2;
    group.add(jewel);

    group.position.set(x, yPos, z);
    group.userData = { baseY: yPos, explodeY };
    root.add(group);
    return group;
  }

  // Layer 1: Real watch gear train positions (meshed visually!)
  const barrel = buildGear(36, 1.32, 1.2, 0.22, 0.26, matBrass, 0.0, -1.35, 0.35, 0.32);
  // Sealed barrel cap + mainspring visual coil mark
  const barrelCap = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.06, 32), matGoldLight);
  barrelCap.position.y = 0.26;
  addInkEdges(THREE, barrelCap, 0x1e222b, 35, 0.5);
  barrel.add(barrelCap);

  const center = buildGear(32, 0.96, 0.85, 0.16, 0.16, matGoldLight, 0.16, 0.1, -0.05, 0.62);
  const third = buildGear(24, 0.68, 0.58, 0.12, 0.14, matBrass, 0.05, 1.18, -0.78, 0.48);
  const fourth = buildGear(24, 0.64, 0.54, 0.12, 0.14, matGoldLight, 0.18, 1.38, 0.55, 0.82);
  const escape = buildGear(WATCH_CONSTANTS.teeth.escapeWheel, 0.58, 0.44, 0.1, 0.13, matBrass, 0.08, 0.18, 1.45, 1.02);

  // Blued screws on mainplate perimeter
  const screwPositions = [
    [-2.5, 0.0, 1.1],
    [2.5, 0.0, -0.8],
    [0.0, 0.0, -2.55],
    [-0.9, 0.0, 2.38],
  ];
  for (const [sx, sy, sz] of screwPositions) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 16), matBlue);
    screw.position.set(sx, sy, sz);
    addInkEdges(THREE, screw, 0x101624, 40, 0.8);
    root.add(screw);
  }

  // Pallet fork (between escape wheel and balance wheel)
  const palletGroup = new THREE.Group();
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.14), matSteel);
  lever.castShadow = true;
  addInkEdges(THREE, lever, 0x1e222b, 25, 0.75);
  palletGroup.add(lever);
  const rubyA = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.18), matRuby);
  rubyA.position.set(-0.32, 0.01, -0.14);
  const rubyB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.18), matRuby);
  rubyB.position.set(-0.32, 0.01, 0.14);
  palletGroup.add(rubyA, rubyB);
  palletGroup.position.set(-0.7, 0.18, 1.72);
  palletGroup.userData = { baseY: 0.18, explodeY: 1.22 };
  root.add(palletGroup);

  // Balance wheel + coiled hairspring
  const balanceGroup = new THREE.Group();
  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.09, 12, 40), matBrass);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.castShadow = true;
  addInkEdges(THREE, rimMesh, 0x1e222b, 35, 0.45);
  balanceGroup.add(rimMesh);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.14), matGoldLight);
  balanceGroup.add(spoke);
  // Coiled hairspring spiral
  const spiralPts = [];
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    const ang = t * Math.PI * 8;
    const r = 0.12 + t * 0.42;
    spiralPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.06, Math.sin(ang) * r));
  }
  const spiralGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 80, 0.016, 6, false);
  const hairspring = new THREE.Mesh(spiralGeo, matBlue);
  balanceGroup.add(hairspring);
  const balJewel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16), matRuby);
  balanceGroup.add(balJewel);
  balanceGroup.position.set(-1.35, 0.34, -1.48);
  balanceGroup.userData = { baseY: 0.34, explodeY: 1.42 };
  root.add(balanceGroup);

  // Layer 2: Cutaway top bridge
  const bridgeGroup = new THREE.Group();
  const bridgeGeo = new THREE.BoxGeometry(4.4, 0.1, 1.5);
  const bridgeMesh = new THREE.Mesh(bridgeGeo, matBridge);
  addInkEdges(THREE, bridgeMesh, 0x1e222b, 20, 0.45);
  bridgeGroup.add(bridgeMesh);
  bridgeGroup.position.set(0, 0.62, 0.25);
  bridgeGroup.userData = { baseY: 0.62, explodeY: 1.82 };
  root.add(bridgeGroup);

  // Projected HTML callout pins
  const calloutDefs = [
    { id: 'barrel', label: lang === 'vi' ? 'Ổ cót' : 'Barrel', target: barrel, cam: { az: -0.9, el: 0.9, dist: 5.8, look: [-1.1, 0.2, 0.3] } },
    { id: 'center', label: lang === 'vi' ? 'Trung tâm' : 'Center', target: center, cam: { az: 0.4, el: 0.95, dist: 5.2, look: [0.1, 0.2, 0] } },
    { id: 'escape', label: lang === 'vi' ? 'Thoát' : 'Escape', target: escape, cam: { az: 0.6, el: 0.8, dist: 4.3, look: [0.15, 0.18, 1.4] } },
    { id: 'pallet', label: lang === 'vi' ? 'Ngựa' : 'Pallet', target: palletGroup, cam: { az: -0.4, el: 0.72, dist: 4.1, look: [-0.7, 0.2, 1.7] } },
    { id: 'balance', label: lang === 'vi' ? 'Cân bằng' : 'Balance', target: balanceGroup, cam: { az: -0.6, el: 0.75, dist: 4.6, look: [-1.3, 0.35, -1.4] } },
  ];

  const pinBtns = calloutDefs.map((def) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pin-btn';
    btn.textContent = def.label;
    btn.addEventListener('click', () => {
      setCameraPreset(def.id);
      if (onSelectPart) onSelectPart(def.id);
    });
    calloutLayer.appendChild(btn);
    return { def, btn };
  });

  // Orbit camera state
  const camState = {
    az: 0.65,
    el: 0.78,
    dist: 8.6,
    look: new THREE.Vector3(0, 0.2, 0),
    targetAz: 0.65,
    targetEl: 0.78,
    targetDist: 8.6,
    targetLook: new THREE.Vector3(0, 0.2, 0),
  };

  function setCameraPreset(presetId) {
    if (presetId === 'reset' || presetId === 'all') {
      const exp = getParams().exploded;
      camState.targetAz = 0.65;
      camState.targetEl = exp ? 0.66 : 0.78;
      camState.targetDist = exp ? 11.4 : 8.6;
      camState.targetLook.set(0, exp ? 0.62 : 0.2, 0);
      return;
    }
    const found = calloutDefs.find((d) => d.id === presetId);
    if (found) {
      camState.targetAz = found.cam.az;
      camState.targetEl = found.cam.el;
      camState.targetDist = found.cam.dist;
      camState.targetLook.set(...found.cam.look);
    }
  }

  // Pointer orbit & wheel zoom
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  const onPointerDown = (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    camState.targetAz -= dx * 0.008;
    camState.targetEl = Math.max(0.22, Math.min(1.42, camState.targetEl + dy * 0.006));
  };
  const onPointerUp = () => { dragging = false; };
  const onWheel = (e) => {
    e.preventDefault();
    camState.targetDist = Math.max(3.6, Math.min(13.5, camState.targetDist + e.deltaY * 0.006));
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  function resize() {
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  function updateTheme() {
    const bg = readBg();
    scene.background = bg;
    const isDark = bg.r < 0.2;
    floorMat.color.setHex(isDark ? 0x161f33 : 0xebe4d4);
    renderer.compile(scene, camera);
  }

  let explodeLerp = 0;
  let simTime = 0;
  let lastBeat = -1;
  let lastFrame = performance.now();
  let disposed = false;
  let rafId = 0;
  const projVec = new THREE.Vector3();
  const explodables = [barrel, center, third, fourth, escape, palletGroup, balanceGroup, bridgeGroup];

  // Warm shaders once before first frame
  renderer.compile(scene, camera);

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastFrame = now;
      return;
    }

    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const params = getParams();
    simTime += dt * (params.speedFactor ?? 1);

    const state = computeWatchState(params, simTime);
    if (state.running && state.beatIndex !== lastBeat) {
      lastBeat = state.beatIndex;
      if (onTick) onTick(state.beatIndex % 2 === 1);
    }

    // Apply pure model angles
    barrel.rotation.y = state.poses.barrelAngleRad;
    center.rotation.y = state.poses.centerAngleRad * 4;
    third.rotation.y = state.poses.thirdAngleRad * 2;
    fourth.rotation.y = state.poses.fourthAngleRad * 2;
    escape.rotation.y = state.poses.escapeAngleRad;
    palletGroup.rotation.y = state.poses.palletAngleRad;
    balanceGroup.rotation.y = state.poses.balanceAngleRad;

    // Explode & Cutaway transitions
    const targetExp = params.exploded ? 1 : 0;
    explodeLerp += (targetExp - explodeLerp) * Math.min(1, dt * 6);
    for (const grp of explodables) {
      grp.position.y = grp.userData.baseY + (grp.userData.explodeY - grp.userData.baseY) * explodeLerp;
    }
    matBridge.opacity = params.cutaway ? 0.28 : 0.92;
    matBridge.transparent = params.cutaway;

    // Color signal for magnetized fault on hairspring
    hairspring.material.color.setHex(params.fault === 'magnetized' ? 0xb83b1d : 0x205295);

    // Smooth camera orbit (auto pull back on explode when not zoomed into a part)
    const lerpK = Math.min(1, dt * 6);
    camState.az += (camState.targetAz - camState.az) * lerpK;
    camState.el += (camState.targetEl - camState.el) * lerpK;
    camState.dist += (camState.targetDist - camState.dist) * lerpK;
    camState.look.lerp(camState.targetLook, lerpK);

    camera.position.set(
      camState.look.x + Math.sin(camState.az) * Math.cos(camState.el) * camState.dist,
      camState.look.y + Math.sin(camState.el) * camState.dist,
      camState.look.z + Math.cos(camState.az) * Math.cos(camState.el) * camState.dist
    );
    camera.lookAt(camState.look);

    renderer.render(scene, camera);

    // Project HTML callout pins with 2-pass collision-separation (desktop + mobile)
    const cw = container.clientWidth || 640;
    const ch = container.clientHeight || 360;
    const items = [];
    for (const { def, btn } of pinBtns) {
      def.target.getWorldPosition(projVec);
      projVec.y += 0.42;
      projVec.project(camera);
      const visible = projVec.z < 1 && projVec.x > -0.96 && projVec.x < 0.96 && projVec.y > -0.96 && projVec.y < 0.96;
      btn.style.display = visible ? 'inline-block' : 'none';
      if (visible) {
        items.push({
          btn,
          id: def.id,
          x: Math.max(40, Math.min(cw - 40, (projVec.x * 0.5 + 0.5) * cw)),
          y: Math.max(20, Math.min(ch - 20, (-projVec.y * 0.5 + 0.5) * ch)),
        });
      }
    }
    const minDx = cw < 480 ? 64 : 84;
    const minDy = 30;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          if (Math.abs(a.x - b.x) < minDx && Math.abs(a.y - b.y) < minDy) {
            const push = (minDy - Math.abs(a.y - b.y)) * 0.55 + 4;
            if (a.y <= b.y) {
              a.y = Math.max(20, a.y - push);
              b.y = Math.min(ch - 20, b.y + push);
            } else {
              a.y = Math.min(ch - 20, a.y + push);
              b.y = Math.max(20, b.y - push);
            }
            if (Math.abs(a.x - b.x) < minDx * 0.65) {
              const nudgeX = 14;
              if (a.x <= b.x) {
                a.x = Math.max(40, a.x - nudgeX);
                b.x = Math.min(cw - 40, b.x + nudgeX);
              } else {
                a.x = Math.min(cw - 40, a.x + nudgeX);
                b.x = Math.max(40, b.x - nudgeX);
              }
            }
          }
        }
      }
    }
    for (const it of items) {
      it.btn.style.left = `${it.x.toFixed(1)}px`;
      it.btn.style.top = `${it.y.toFixed(1)}px`;
      it.btn.classList.toggle('is-active', params.activePart === it.id);
    }
  }

  rafId = requestAnimationFrame(animate);

  return {
    updateTheme,
    setCameraPreset,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
