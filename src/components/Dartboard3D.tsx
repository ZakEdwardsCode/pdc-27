import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import type { DartResult, Equipment } from '../types';
import { RING, clamp, gaussian, scoreFromPoint } from '../game/rules';
import { createBoardTexture, createDartMesh, disposeObject } from './boardTexture';
import { getEquipmentMods } from '../data/equipment';
import { audio } from '../game/audio';
import { getActivePad, isXboxMode } from '../game/xbox';

export interface DartboardHandle {
  addDart: (result: DartResult, delayMs?: number) => void;
  clear: () => void;
  setAimTo: (x: number, y: number) => void;
}

interface GhostTarget {
  x: number;
  y: number;
  label: string;
}

interface Dartboard3DProps {
  enabled: boolean;
  onThrow: (result: DartResult) => void;
  resetKey?: number;
  composure?: number;
  equipment: Equipment;
  pressure?: number;
  accent?: string;
  ghostTarget?: GhostTarget | null;
  windowBonus?: number;
  theme?: 'stage' | 'pub' | 'lab';
  onHeartRate?: (bpm: number) => void;
  initialAim?: { x: number; y: number };
}

const FOV = 31;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
const MIN_VIEW = 5.18;

function clampAim(x: number, y: number): { x: number; y: number } {
  const r = Math.hypot(x, y);
  const max = 214;
  if (r > max) return { x: (x / r) * max, y: (y / r) * max };
  return { x, y };
}

export const Dartboard3D = forwardRef<DartboardHandle, Dartboard3DProps>(function Dartboard3D(
  {
    enabled,
    onThrow,
    resetKey = 0,
    composure = 85,
    equipment,
    pressure = 0.2,
    accent = '#d6ff3f',
    ghostTarget = null,
    windowBonus = 0,
    theme = 'stage',
    onHeartRate,
    initialAim,
  },
  ref,
) {
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const focusWrapRef = useRef<HTMLDivElement>(null);
  const focusInnerRef = useRef<HTMLSpanElement>(null);
  const ghostWrapRef = useRef<HTMLDivElement>(null);
  const ghostLabelRef = useRef<HTMLElement>(null);
  const impactRef = useRef<HTMLDivElement>(null);
  const heartRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  const enabledRef = useRef(enabled);
  const onThrowRef = useRef(onThrow);
  const composureRef = useRef(composure);
  const equipmentRef = useRef(equipment);
  const pressureRef = useRef(pressure);
  const ghostRef = useRef<GhostTarget | null>(ghostTarget);
  const windowBonusRef = useRef(windowBonus);
  const onHeartRateRef = useRef(onHeartRate);
  const apiRef = useRef<DartboardHandle | null>(null);
  const chargeCancelRef = useRef<(() => void) | null>(null);
  const baseAimRef = useRef<{ x: number; y: number }>(initialAim ?? { x: 0, y: 103 });

  // Always keep the latest props available inside the render loop.
  enabledRef.current = enabled;
  onThrowRef.current = onThrow;
  composureRef.current = composure;
  equipmentRef.current = equipment;
  pressureRef.current = pressure;
  ghostRef.current = ghostTarget;
  windowBonusRef.current = windowBonus;
  onHeartRateRef.current = onHeartRate;

  useImperativeHandle(ref, () => ({
    addDart: (result, delayMs) => apiRef.current?.addDart(result, delayMs),
    clear: () => apiRef.current?.clear(),
    setAimTo: (x, y) => apiRef.current?.setAimTo(x, y),
  }), []);

  useEffect(() => {
    apiRef.current?.clear();
  }, [resetKey]);

  useEffect(() => {
    if (enabled) return;
    // If a parent disables the board mid-charge, drop the charge safely.
    chargeCancelRef.current?.();
  }, [enabled]);

  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      shell.classList.add('no-webgl');
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    camera.position.set(0, 0.02, 9.3);
    camera.lookAt(0, 0, 0);

    const baseZRef = { current: 9.3 };
    const sizeRef = { w: 1, h: 1 };
    const seed = Math.random() * 10;
    let disposeAccent = accent;
    let shakeUntil = 0;

    // Stage backplate halo.
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(2.46, 96),
      new THREE.MeshBasicMaterial({ color: '#03060b', transparent: true, opacity: 0.82 }),
    );
    halo.position.z = -0.06;
    scene.add(halo);

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    const texture = createBoardTexture(accent);
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(RING.boardRadius / 100, 128),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.04, toneMapped: false }),
    );
    boardGroup.add(face);

    // Physical metal spider for depth.
    const wireMat = new THREE.MeshStandardMaterial({ color: '#d4dbe4', metalness: 0.95, roughness: 0.26 });
    const wireRadii = [
      RING.innerBull / 100, RING.outerBull / 100, RING.trebleInner / 100,
      RING.trebleOuter / 100, RING.doubleInner / 100, RING.doubleOuter / 100,
    ];
    wireRadii.forEach((r, i) => {
      const geo = new THREE.TorusGeometry(r, i < 2 ? 0.006 : 0.008, 8, 128);
      const mesh = new THREE.Mesh(geo, wireMat);
      mesh.position.z = 0.03;
      boardGroup.add(mesh);
    });
    const wireLen = RING.doubleOuter / 100 - RING.outerBull / 100;
    const wireMid = (RING.doubleOuter / 100 + RING.outerBull / 100) / 2;
    for (let i = 0; i < 20; i += 1) {
      const deg = i * 18 - 9;
      const a = (deg * Math.PI) / 180;
      const geo = new THREE.BoxGeometry(0.013, wireLen, 0.013);
      const mesh = new THREE.Mesh(geo, wireMat);
      mesh.position.set(Math.sin(a) * wireMid, Math.cos(a) * wireMid, 0.03);
      mesh.rotation.z = -a;
      boardGroup.add(mesh);
    }
    // Outer rim.
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.285, 0.028, 10, 128), new THREE.MeshStandardMaterial({ color: '#111821', metalness: 0.7, roughness: 0.4 }));
    rim.position.z = 0.01;
    boardGroup.add(rim);

    // Lights.
    scene.add(new THREE.AmbientLight(0xffffff, 1.35));
    const keyLight = new THREE.DirectionalLight(0xdcefff, 1.7);
    keyLight.position.set(-3, 4, 6);
    scene.add(keyLight);
    const cyanLight = new THREE.PointLight(0x5fe3ff, 10, 16, 2);
    cyanLight.position.set(-3.4, 1.5, 3.4);
    scene.add(cyanLight);
    const accentLight = new THREE.PointLight(new THREE.Color(accent), 12, 16, 2);
    accentLight.position.set(3.2, -1, 3.2);
    scene.add(accentLight);

    // Dart state.
    interface Flight {
      group: THREE.Group; start: THREE.Vector3; end: THREE.Vector3; t0: number; dur: number; spin: number; result: DartResult;
    }
    const darts: THREE.Group[] = [];
    const flights: Flight[] = [];
    const pendingTimers: number[] = [];
    let dartsOnBoard = 0;
    let busyTimer = 0;

    const raycaster = new THREE.Raycaster();
    const aimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.03);
    const ndc = new THREE.Vector2();
    const tmpHit = new THREE.Vector3();
    const tmpVec = new THREE.Vector3();

    // Interaction state.
    let charging = false;
    let chargeStart = 0;
    let busy = false;
    let activePointer: number | null = null;
    let chargeVia: 'pointer' | 'keyboard' | 'pad' | null = null;
    let padHeld = false;
    let lastFrameT = 0;

    const canAim = () => enabledRef.current && !busy;

    const project = (xmm: number, ymm: number, z = 0.07): { x: number; y: number } => {
      tmpVec.set(xmm / 100, ymm / 100, z).project(camera);
      return { x: (tmpVec.x * 0.5 + 0.5) * sizeRef.w, y: (-tmpVec.y * 0.5 + 0.5) * sizeRef.h };
    };

    const currentPeriod = () => {
      const mods = getEquipmentMods(equipmentRef.current);
      return 1.18 * (1 - clamp(mods.tempo, -0.18, 0.18));
    };

    const currentTolerance = () => {
      const mods = getEquipmentMods(equipmentRef.current);
      return clamp(0.155 + mods.window + windowBonusRef.current, 0.11, 0.25);
    };

    const swayAmplitude = (now: number, chargeSec: number) => {
      const mods = getEquipmentMods(equipmentRef.current);
      const composureFactor = 1.35 - clamp(composureRef.current, 0, 100) / 100 * 0.75;
      const stabilityFactor = 1 - clamp(mods.stability, -0.2, 0.42) * 1.1;
      const press = clamp(pressureRef.current, 0, 1);
      const holdRamp = charging ? 1.05 + Math.min(1.25, chargeSec) * 0.16 : 1;
      const amp = 2.15 * composureFactor * stabilityFactor * (1 + press * 0.4) * holdRamp;
      void now;
      return Math.max(0.55, amp);
    };

    const swayAt = (now: number, chargeSec: number) => {
      const t = now / 1000;
      const amp = swayAmplitude(now, chargeSec);
      return {
        x: amp * (Math.sin(t * 2.05 + seed) * 0.64 + Math.sin(t * 3.4 + seed * 0.7 + 1.3) * 0.36 + Math.sin(t * 0.61) * 0.25),
        y: amp * (Math.cos(t * 1.75 + seed * 0.6 + 0.7) * 0.64 + Math.sin(t * 3.9 + seed * 1.3 + 2.1) * 0.31 + Math.cos(t * 0.52) * 0.22),
      };
    };

    const showImpact = (result: DartResult) => {
      const el = impactRef.current;
      if (!el) return;
      const p = project(result.x, result.y, 0.05);
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    };

    const landFlight = (f: Flight) => {
      f.group.position.copy(f.end);
      f.group.rotation.z = f.spin;
      darts.push(f.group);
      dartsOnBoard += 1;
      audio.thud();
      showImpact(f.result);
      if (f.result.score === 180) {
        shakeUntil = performance.now() + 170;
        shell.classList.add('flash-180');
        window.setTimeout(() => shell.classList.remove('flash-180'), 750);
      }
    };

    const startFlight = (result: DartResult) => {
      const group = createDartMesh(equipmentRef.current);
      const end = new THREE.Vector3(result.x / 100, result.y / 100, 0.045 + dartsOnBoard * 0.002);
      const start = new THREE.Vector3(end.x * 0.28 - 0.18, -2.55, 5.9 + (dartsOnBoard % 3) * 0.12);
      const spin = (Math.random() * 2 - 1) * 1.6;
      group.position.copy(start);
      group.rotation.z = spin;
      scene.add(group);
      flights.push({ group, start, end, t0: performance.now(), dur: 310, spin, result });
      audio.whoosh();
    };

    const clearDarts = () => {
      pendingTimers.forEach((id) => window.clearTimeout(id));
      pendingTimers.length = 0;
      for (const g of darts) {
        scene.remove(g);
        disposeObject(g);
      }
      darts.length = 0;
      for (const f of flights) {
        scene.remove(f.group);
        disposeObject(f.group);
      }
      flights.length = 0;
      dartsOnBoard = 0;
      if (impactRef.current) impactRef.current.classList.remove('pop');
    };

    const cancelCharge = () => {
      if (!charging) return;
      charging = false;
      chargeVia = null;
      busy = false;
      shell.classList.remove('is-charging');
    };
    chargeCancelRef.current = cancelCharge;

    const setAimFromEvent = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.ray.intersectPlane(aimPlane, tmpHit);
      if (hit) {
        baseAimRef.current = clampAim(hit.x * 100, hit.y * 100);
      }
    };

    const startCharge = (via: 'pointer' | 'keyboard' | 'pad') => {
      if (charging || !canAim()) return;
      charging = true;
      chargeVia = via;
      chargeStart = performance.now();
      busy = true;
      shell.classList.add('is-charging');
      audio.resume();
    };

    const releaseDart = () => {
      if (!charging) return;
      if (!enabledRef.current) {
        cancelCharge();
        return;
      }
      const now = performance.now();
      const mods = getEquipmentMods(equipmentRef.current);
      const chargeSec = (now - chargeStart) / 1000;
      const phase = (chargeSec / currentPeriod()) % 1;
      const q = clamp(1 - Math.abs(phase - 0.5) / currentTolerance(), 0, 1);
      charging = false;
      chargeVia = null;
      shell.classList.remove('is-charging');
      busy = true;

      const base = baseAimRef.current;
      const sway = swayAt(now, chargeSec);
      const sx = base.x + sway.x;
      const sy = base.y + sway.y;
      const sigma = 0.85 + Math.pow(1 - q, 1.35) * 20;
      const r = Math.hypot(sx, sy);
      const ux = r > 0.01 ? sx / r : 0;
      const uy = r > 0.01 ? sy / r : 1;
      const px = -uy;
      const py = ux;
      const radial = gaussian(Math.random) * sigma * (r > 25 ? 1.14 : 0.8);
      const tangential = gaussian(Math.random) * sigma * (r > 25 ? 0.62 : 0.8);
      const lx = clamp(sx + ux * radial + px * tangential, -235, 235);
      const ly = clamp(sy + uy * radial + py * tangential, -235, 235);
      const result = scoreFromPoint(lx, ly);
      void mods;
      startFlight(result);
      onThrowRef.current(result);
      window.clearTimeout(busyTimer);
      busyTimer = window.setTimeout(() => {
        busy = false;
      }, 430);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!enabledRef.current || (!charging && busy)) return;
      setAimFromEvent(ev);
    };
    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button > 0 || !canAim()) return;
      ev.preventDefault();
      setAimFromEvent(ev);
      activePointer = ev.pointerId;
      try { canvas.setPointerCapture(ev.pointerId); } catch { /* not supported */ }
      startCharge('pointer');
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (activePointer !== ev.pointerId) return;
      activePointer = null;
      try { canvas.releasePointerCapture(ev.pointerId); } catch { /* not supported */ }
      releaseDart();
    };
    const onPointerCancel = (ev: PointerEvent) => {
      if (activePointer !== ev.pointerId) return;
      activePointer = null;
      cancelCharge();
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || target?.isContentEditable) return;
      if (ev.code === 'Space') {
        if (!enabledRef.current) return;
        ev.preventDefault();
        if (ev.repeat) return;
        if (!charging) startCharge('keyboard');
      } else if (ev.code.startsWith('Arrow')) {
        if (!enabledRef.current || charging) return;
        ev.preventDefault();
        const step = ev.shiftKey ? 1 : 3.2;
        const cur = baseAimRef.current;
        const dx = ev.code === 'ArrowLeft' ? -step : ev.code === 'ArrowRight' ? step : 0;
        const dy = ev.code === 'ArrowUp' ? step : ev.code === 'ArrowDown' ? -step : 0;
        baseAimRef.current = clampAim(cur.x + dx, cur.y + dy);
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.code === 'Space' && charging) {
        ev.preventDefault();
        releaseDart();
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('lostpointercapture', onPointerCancel);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const api: DartboardHandle = {
      addDart(result, delayMs = 0) {
        if (delayMs > 0) {
          const id = window.setTimeout(() => startFlight(result), delayMs);
          pendingTimers.push(id);
        } else {
          startFlight(result);
        }
      },
      clear: clearDarts,
      setAimTo(x, y) {
        baseAimRef.current = clampAim(x, y);
      },
    };
    apiRef.current = api;

    // Resize handling.
    const resize = () => {
      const w = Math.max(1, shell.clientWidth);
      const h = Math.max(1, shell.clientHeight);
      sizeRef.w = w;
      sizeRef.h = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      const view = aspect < 1 ? MIN_VIEW / aspect : MIN_VIEW;
      baseZRef.current = view / (2 * TAN);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(shell);
    window.addEventListener('resize', resize);

    // Render loop.
    let raf = 0;
    let lastHr = 0;
    let hintedText = '';
    let lastGhostLabel = '';
    const reticleEl = reticleRef.current;
    const focusWrap = focusWrapRef.current;
    const focusInner = focusInnerRef.current;
    const ghostWrap = ghostWrapRef.current;
    const ghostLabelEl = ghostLabelRef.current;
    const hintEl = hintRef.current;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      const t = now / 1000;
      const chargeSec = charging ? (now - chargeStart) / 1000 : 0;
      const dt = lastFrameT ? Math.min(0.05, Math.max(0.001, (now - lastFrameT) / 1000)) : 0.016;
      lastFrameT = now;

      // Gamepad throwing: left stick aims, hold A (or right trigger) to focus, release to throw.
      const pad = enabledRef.current ? getActivePad() : null;
      if (pad) {
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        const dz = 0.18;
        const stickX = Math.abs(ax) > dz ? (ax - Math.sign(ax) * dz) / (1 - dz) : 0;
        const stickY = Math.abs(ay) > dz ? (ay - Math.sign(ay) * dz) / (1 - dz) : 0;
        const curve = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 1.6);
        if (canAim() && !charging && (stickX !== 0 || stickY !== 0)) {
          const cur = baseAimRef.current;
          const speed = 235;
          baseAimRef.current = clampAim(
            cur.x + curve(stickX) * speed * dt,
            cur.y - curve(stickY) * speed * dt,
          );
        }
        const valueA = pad.buttons[0]?.value ?? (pad.buttons[0]?.pressed ? 1 : 0);
        const valueRT = pad.buttons[7]?.value ?? (pad.buttons[7]?.pressed ? 1 : 0);
        const held = valueA > 0.5 || valueRT > 0.5;
        if (held && !padHeld) {
          padHeld = true;
          if (!charging) startCharge('pad');
        } else if (!held && padHeld) {
          padHeld = false;
          if (charging && chargeVia === 'pad') releaseDart();
        }
      } else if (padHeld) {
        padHeld = false;
        if (charging && chargeVia === 'pad') cancelCharge();
      }

      // Camera focus zoom + tiny shake for maximums.
      const targetZ = baseZRef.current * (charging ? 0.956 : 1);
      camera.position.z += (targetZ - camera.position.z) * 0.12;
      if (now < shakeUntil) {
        const decay = (shakeUntil - now) / 170;
        camera.position.x = Math.sin(now * 0.09) * 0.018 * decay;
        camera.position.y = 0.02 + Math.cos(now * 0.11) * 0.012 * decay;
      } else {
        camera.position.x += (0 - camera.position.x) * 0.2;
        camera.position.y += (0.02 - camera.position.y) * 0.2;
      }
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();

      // Dart flights.
      for (let i = flights.length - 1; i >= 0; i -= 1) {
        const f = flights[i];
        const raw = clamp((now - f.t0) / f.dur, 0, 1);
        const e = 1 - Math.pow(1 - raw, 3);
        f.group.position.lerpVectors(f.start, f.end, e);
        f.group.position.y += Math.sin(raw * Math.PI) * 0.1;
        if (raw >= 1) {
          flights.splice(i, 1);
          landFlight(f);
        }
      }

      // Reticle + timing ring + ghost.
      const live = enabledRef.current && (charging || !busy);
      if (reticleEl) reticleEl.style.opacity = live ? '1' : '0';
      if (focusWrap) {
        focusWrap.style.opacity = live && charging ? '1' : '0';
      }
      if (live) {
        const s = swayAt(now, chargeSec);
        const px = baseAimRef.current.x + s.x;
        const py = baseAimRef.current.y + s.y;
        const p = project(px, py, 0.075);
        if (reticleEl) reticleEl.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
        if (focusWrap) focusWrap.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
        if (focusInner && charging) {
          const phase = (chargeSec / currentPeriod()) % 1;
          const pulse = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
          const minPx = 17;
          const maxPx = 44;
          const scale = 1 - (1 - minPx / maxPx) * pulse;
          focusInner.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;
          focusInner.classList.toggle('is-close', pulse > 0.84);
        }
      }

      const ghost = ghostRef.current;
      if (ghostWrap) {
        const showGhost = Boolean(ghost) && enabledRef.current && !busy;
        ghostWrap.style.opacity = showGhost ? '1' : '0';
        if (ghost && showGhost) {
          const gp = project(ghost.x, ghost.y, 0.06);
          ghostWrap.style.transform = `translate3d(${gp.x.toFixed(1)}px, ${gp.y.toFixed(1)}px, 0)`;
          if (ghostLabelEl && lastGhostLabel !== ghost.label) {
            lastGhostLabel = ghost.label;
            ghostLabelEl.textContent = ghost.label;
          }
        }
      }

      // Heart rate readout.
      const press = clamp(pressureRef.current, 0, 1);
      const hr = Math.round(95 + press * 26 + (charging ? 8 + Math.min(10, chargeSec * 9) : 0) + Math.sin(t * 1.45 + seed) * 3);
      if (heartRef.current) heartRef.current.textContent = String(hr);
      if (now - lastHr > 420) {
        lastHr = now;
        onHeartRateRef.current?.(hr);
      }

      // Hint line under the board.
      let hint = '';
      const padHints = Boolean(getActivePad()) || isXboxMode();
      if (live && charging) hint = 'RELEASE WHEN THE RINGS MEET';
      else if (live) hint = padHints ? 'STICK TO AIM · HOLD A TO FOCUS · RELEASE A TO THROW' : 'MOVE TO AIM · HOLD TO FOCUS · RELEASE TO THROW';
      else if (enabledRef.current) hint = 'STEADY...';
      if (hintEl && hint !== hintedText) {
        hintedText = hint;
        hintEl.textContent = hint;
        hintEl.style.opacity = hint ? '1' : '0';
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    // Subtle CSS custom property to keep the halo in sync with the board's accent.
    shell.style.setProperty('--board-accent', disposeAccent);
    disposeAccent = accent;

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('lostpointercapture', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.clearTimeout(busyTimer);
      pendingTimers.forEach((id) => window.clearTimeout(id));
      chargeCancelRef.current = null;
      clearDarts();
      texture.dispose();
      halo.geometry.dispose();
      (halo.material as THREE.Material).dispose();
      face.geometry.dispose();
      (face.material as THREE.Material).dispose();
      wireMat.dispose();
      (rim.material as THREE.Material).dispose();
      rim.geometry.dispose();
      renderer.dispose();
      apiRef.current = null;
    };
    // Mount-only: the rest of the game communicates through refs and the imperative API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={shellRef}
      className={`board-shell theme-${theme} ${enabled ? 'is-enabled' : 'is-locked'}`}
      data-testid="dartboard"
    >
      <div className="board-ambient" aria-hidden="true" />
      <canvas ref={canvasRef} className="board-canvas" aria-label="3D dartboard. Move to aim, hold to focus and release to throw." />
      <div className="board-vignette" aria-hidden="true" />

      <div ref={ghostWrapRef} className="ghost-target" aria-hidden="true">
        <span className="ghost-ring" />
        <span className="ghost-label"><em ref={ghostLabelRef}>T20</em></span>
      </div>
      <div ref={focusWrapRef} className="focus-wrap" aria-hidden="true">
        <span ref={focusInnerRef} className="focus-ring-inner" />
        <span className="sweet-ring" />
      </div>
      <div ref={reticleRef} className="aim-reticle" aria-hidden="true">
        <span className="reticle-ring" />
        <span className="reticle-dot" />
      </div>
      <div ref={impactRef} className="hit-marker" aria-hidden="true">
        <span />
      </div>

      <div className="board-heart" aria-hidden="true">
        <span className="heart-dot" />
        <span>HEART RATE</span>
        <b ref={heartRef}>104</b>
        <small>BPM</small>
      </div>
      <div ref={hintRef} className="board-hint" aria-live="polite" />
      <div className="board-fallback">
        <strong>3D view unavailable</strong>
        <span>Enable WebGL in your browser to see the board.</span>
      </div>
    </div>
  );
});
