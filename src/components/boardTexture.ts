import * as THREE from 'three';
import type { Equipment } from '../types';
import { BOARD_ORDER, RING } from '../game/rules';

/** Draw the full bristle board onto a 2048px canvas texture. 20 is at the top. */
export function createBoardTexture(accent = '#d6ff3f'): THREE.CanvasTexture {
  const SIZE = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const facePx = 988;
  const ppm = facePx / RING.boardRadius;
  const px = (mm: number) => mm * ppm;

  // Deterministic speckle generator for sisal fibre texture.
  let seed = 27012027;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Outer cabinet bevel / surround.
  const outerGrad = ctx.createRadialGradient(cx - facePx * 0.3, cy - facePx * 0.35, facePx * 0.1, cx, cy, facePx);
  outerGrad.addColorStop(0, '#303a48');
  outerGrad.addColorStop(0.45, '#121821');
  outerGrad.addColorStop(1, '#05070b');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, facePx, 0, Math.PI * 2);
  ctx.fill();

  // Number ring disc.
  const ringGrad = ctx.createRadialGradient(cx - 160, cy - 220, 100, cx, cy, facePx);
  ringGrad.addColorStop(0, '#1a202a');
  ringGrad.addColorStop(0.55, '#0d1118');
  ringGrad.addColorStop(1, '#07090d');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, px(216), 0, Math.PI * 2);
  ctx.fill();

  const R_PLAY = px(RING.playRadius);
  const R_T_IN = px(RING.trebleInner);
  const R_T_OUT = px(RING.trebleOuter);
  const R_D_IN = px(RING.doubleInner);
  const R_D_OUT = px(RING.doubleOuter);

  const wedge = (rIn: number, rOut: number, a0: number, a1: number, fill: string) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rOut, a0, a1);
    if (rIn <= 0.01) ctx.lineTo(cx, cy);
    else ctx.arc(cx, cy, rIn, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // 20 sectors, 20 at top (angle -90°), clockwise.
  const CREAM = '#e6d2a5';
  const DARK = '#14171b';
  const RED = '#d62d34';
  const GREEN = '#129052';

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R_PLAY, 0, Math.PI * 2);
  ctx.clip();

  for (let i = 0; i < 20; i += 1) {
    const a0 = ((i * 18 - 9 - 90) * Math.PI) / 180;
    const a1 = ((i * 18 + 9 - 90) * Math.PI) / 180;
    const even = i % 2 === 0;
    const base = even ? CREAM : DARK;
    const ring = even ? RED : GREEN;
    wedge(0, R_PLAY, a0, a1, base);
    wedge(R_D_IN, R_D_OUT, a0, a1, ring);
    wedge(R_T_IN, R_T_OUT, a0, a1, ring);
  }

  // Sisal speckles and micro-fibres.
  for (let i = 0; i < 7000; i += 1) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * R_PLAY;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillStyle = rnd() > 0.48 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.075)';
    ctx.beginPath();
    ctx.ellipse(x, y, 0.6 + rnd() * 2.2, 0.4 + rnd() * 1.2, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle radial fibre streaks.
  for (let i = 0; i < 260; i += 1) {
    const a = rnd() * Math.PI * 2;
    const r = 35 + rnd() * (R_PLAY - 60);
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.lineTo(cx + Math.cos(a + 0.06) * (r + 18 + rnd() * 22), cy + Math.sin(a + 0.06) * (r + 18 + rnd() * 22));
    ctx.stroke();
  }

  // Soft spotlight + edge vignette baked into the face.
  const light = ctx.createRadialGradient(cx - R_PLAY * 0.3, cy - R_PLAY * 0.35, 20, cx, cy, R_PLAY * 1.1);
  light.addColorStop(0, 'rgba(255,255,255,0.17)');
  light.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  light.addColorStop(0.82, 'rgba(0,0,0,0.12)');
  light.addColorStop(1, 'rgba(0,0,0,0.40)');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(cx, cy, R_PLAY, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer ring of the playing surface.
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, R_PLAY + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#c7ced8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, R_PLAY, 0, Math.PI * 2);
  ctx.stroke();

  // Spider: radial wires.
  for (let i = 0; i < 20; i += 1) {
    const a = ((i * 18 - 9 - 90) * Math.PI) / 180;
    const x1 = cx + Math.cos(a) * px(RING.outerBull);
    const y1 = cy + Math.sin(a) * px(RING.outerBull);
    const x2 = cx + Math.cos(a) * R_D_OUT;
    const y2 = cy + Math.sin(a) * R_D_OUT;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1 + 3);
    ctx.lineTo(x2 + 2, y2 + 3);
    ctx.stroke();
    ctx.strokeStyle = '#b9c1cc';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x1 - 1, y1 - 1);
    ctx.lineTo(x2 - 1, y2 - 1);
    ctx.stroke();
  }

  // Spider: concentric rings.
  const ringRadii = [px(RING.innerBull), px(RING.outerBull), R_T_IN, R_T_OUT, R_D_IN, R_D_OUT];
  for (const r of ringRadii) {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 3, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#cfd6e0';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Staples on the outer double wire.
  for (let i = 0; i < 40; i += 1) {
    const a = ((i * 9 - 9) * Math.PI) / 180 - Math.PI / 2;
    const x = cx + Math.cos(a) * R_D_OUT;
    const y = cy + Math.sin(a) * R_D_OUT;
    ctx.fillStyle = '#eef2f7';
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(x + 1.5, y + 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bullseyes.
  ctx.fillStyle = GREEN;
  ctx.beginPath();
  ctx.arc(cx, cy, px(RING.outerBull), 0, Math.PI * 2);
  ctx.fill();
  const bullShade = ctx.createRadialGradient(cx - 12, cy - 14, 2, cx, cy, px(RING.outerBull));
  bullShade.addColorStop(0, 'rgba(255,255,255,0.25)');
  bullShade.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = bullShade;
  ctx.beginPath();
  ctx.arc(cx, cy, px(RING.outerBull), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(cx, cy, px(RING.innerBull), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dfe5ed';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, px(RING.innerBull), 0, Math.PI * 2);
  ctx.stroke();

  // Chrome trim around the number ring.
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, px(218), 0, Math.PI * 2);
  ctx.stroke();
  const rim = ctx.createLinearGradient(cx - facePx, cy - facePx, cx + facePx, cy + facePx);
  rim.addColorStop(0, '#f4f6f9');
  rim.addColorStop(0.25, '#6b7381');
  rim.addColorStop(0.5, '#d4d9e1');
  rim.addColorStop(0.75, '#4b5260');
  rim.addColorStop(1, '#e9edf2');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, px(218), 0, Math.PI * 2);
  ctx.stroke();

  // Numbers.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 94px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
  for (let i = 0; i < 20; i += 1) {
    const a = ((i * 18 - 90) * Math.PI) / 180;
    const r = px(RING.numberRadius);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#f2eee2';
    ctx.fillText(String(BOARD_ORDER[i]), x, y + 3);
    ctx.restore();
  }

  // Outer accents & tiny reference marks.
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, facePx - 14, -Math.PI * 0.72, -Math.PI * 0.58);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, facePx - 14, Math.PI * 0.28, Math.PI * 0.42);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Build a 3D dart pointing toward -Z (tip at z=0, flight toward +Z). */
export function createDartMesh(equipment: Equipment): THREE.Group {
  const group = new THREE.Group();
  const { colPrimary, colSecondary, colShaft, barrel } = equipment;

  const silver = new THREE.MeshStandardMaterial({ color: '#d9dee6', metalness: 0.92, roughness: 0.24 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#262c35', metalness: 0.85, roughness: 0.32 });
  const shaftMat = new THREE.MeshStandardMaterial({ color: colShaft, metalness: 0.55, roughness: 0.4 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: colPrimary, emissive: colPrimary, emissiveIntensity: 0.3, metalness: 0.5, roughness: 0.3,
  });
  const flightTop = new THREE.MeshStandardMaterial({
    color: colPrimary, emissive: colPrimary, emissiveIntensity: 0.12, metalness: 0.15, roughness: 0.48, side: THREE.DoubleSide,
  });
  const flightBottom = new THREE.MeshStandardMaterial({
    color: colSecondary, emissive: colSecondary, emissiveIntensity: 0.1, metalness: 0.15, roughness: 0.48, side: THREE.DoubleSide,
  });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.12 });

  const addCyl = (
    rt: number, rb: number, h: number, z: number, mat: THREE.Material, radial = 20,
  ) => {
    const geo = new THREE.CylinderGeometry(rt, rb, h, radial);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = z;
    group.add(mesh);
    return mesh;
  };

  // Tip (cone points along -Z; apex at z=0).
  const tipGeo = new THREE.ConeGeometry(0.019, 0.27, 16);
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = 0.135;
  group.add(tip);

  // Barrel.
  addCyl(0.056, 0.06, 0.6, 0.55, silver, 24);
  addCyl(0.061, 0.045, 0.08, 0.27, silver, 24);
  addCyl(0.047, 0.033, 0.09, 0.88, silver, 24);

  // Grip rings.
  const ringCount = barrel === 'grip' ? 7 : barrel === 'heavy' ? 4 : barrel === 'iceman' ? 3 : 5;
  for (let i = 0; i < ringCount; i += 1) {
    const z = 0.36 + i * (0.44 / Math.max(1, ringCount - 1));
    addCyl(0.064, 0.064, barrel === 'grip' ? 0.026 : 0.034, z, darkMetal, 24);
  }
  // Accent band at the nose of the barrel.
  addCyl(0.063, 0.063, 0.045, 0.318, accentMat, 24);

  // Shaft.
  addCyl(0.023, 0.032, 0.38, 1.09, shaftMat, 18);
  addCyl(0.035, 0.035, 0.034, 0.92, darkMetal, 18);
  addCyl(0.03, 0.03, 0.024, 1.26, darkMetal, 18);

  // Flight (two crossed fins).
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.055, 0.045);
  shape.lineTo(0.4, 0.235);
  shape.lineTo(0.43, 0.18);
  shape.lineTo(0.33, 0.018);
  shape.lineTo(0.33, -0.018);
  shape.lineTo(0.43, -0.18);
  shape.lineTo(0.4, -0.235);
  shape.lineTo(0.055, -0.045);
  shape.closePath();

  const fGeo = new THREE.ShapeGeometry(shape);
  fGeo.rotateY(-Math.PI / 2); // local +X maps along +Z
  const f1 = new THREE.Mesh(fGeo, flightTop);
  f1.position.z = 1.27;
  group.add(f1);
  const f2 = new THREE.Mesh(fGeo, flightBottom);
  f2.position.z = 1.27;
  f2.rotation.z = Math.PI / 2;
  group.add(f2);

  // Flight stripe for a little depth.
  const stripe = new THREE.Shape();
  stripe.moveTo(0.16, 0.0);
  stripe.lineTo(0.4, 0.235);
  stripe.lineTo(0.36, 0.235);
  stripe.lineTo(0.12, 0.0);
  stripe.lineTo(0.36, -0.235);
  stripe.lineTo(0.4, -0.235);
  stripe.closePath();
  const sGeo = new THREE.ShapeGeometry(stripe);
  sGeo.rotateY(-Math.PI / 2);
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#0b0d12', transparent: true, opacity: 0.5, side: THREE.DoubleSide });
  const s1 = new THREE.Mesh(sGeo, stripeMat);
  s1.position.z = 1.272;
  group.add(s1);
  const s2 = new THREE.Mesh(sGeo, stripeMat);
  s2.position.z = 1.272;
  s2.rotation.z = Math.PI / 2;
  group.add(s2);

  return group;
}

export function disposeObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
}
