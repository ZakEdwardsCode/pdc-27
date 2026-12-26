import type { DartResult, DartRing, SideSummary, SideState, Target, TargetKind, VisitState } from '../types';

/** Clockwise from the top. */
export const BOARD_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5] as const;

/** Career ladder opponents: #15, #10, #5, #2, #1. */
export const ROUTE_OPPONENT_RANKS = [15, 10, 5, 2, 1];

/** Standard bristle board dimensions in millimetres from the centre. */
export const RING = {
  innerBull: 6.35,
  outerBull: 15.9,
  trebleInner: 99,
  trebleOuter: 107,
  doubleInner: 162,
  doubleOuter: 170,
  playRadius: 170,
  boardRadius: 225.5,
  numberRadius: 196,
} as const;

export type ThrowMode = 'match' | 'practice' | 'party';

let dartSeq = 0;
export function newDartId(): string {
  dartSeq += 1;
  return `d${dartSeq}`;
}

export function otherSide<T extends 'p1' | 'p2'>(side: T): T {
  return (side === 'p1' ? 'p2' : 'p1') as T;
}

/** Score any landing point on the board face. x is right, y is up, in millimetres. */
export function scoreFromPoint(x: number, y: number): DartResult {
  const r = Math.hypot(x, y);
  const id = newDartId();
  if (r <= RING.innerBull) {
    return { id, x, y, score: 50, ring: 'DB', number: 25, label: 'BULL 50' };
  }
  if (r <= RING.outerBull) {
    return { id, x, y, score: 25, ring: 'SB', number: 25, label: '25' };
  }
  if (r > RING.doubleOuter) {
    return { id, x, y, score: 0, ring: 'MISS', number: 0, label: 'MISS' };
  }
  let angle = (Math.atan2(x, y) * 180) / Math.PI;
  angle = ((angle % 360) + 360) % 360;
  const idx = Math.floor((angle + 9) / 18) % 20;
  const number = BOARD_ORDER[idx];
  if (r >= RING.trebleInner && r <= RING.trebleOuter) {
    return { id, x, y, score: number * 3, ring: 'T', number, label: `T${number}` };
  }
  if (r >= RING.doubleInner && r <= RING.doubleOuter) {
    return { id, x, y, score: number * 2, ring: 'D', number, label: `D${number}` };
  }
  return { id, x, y, score: number, ring: 'S', number, label: `S${number}` };
}

export function targetFromLabel(label: string): Target {
  if (label === 'DB') return { label, value: 50, kind: 'DB', number: 25 };
  if (label === 'SB') return { label, value: 25, kind: 'SB', number: 25 };
  const kind = label[0] as TargetKind;
  const number = Number(label.slice(1));
  const value = kind === 'T' ? number * 3 : kind === 'D' ? number * 2 : number;
  return { label, value, kind, number };
}

/** Ideal point in millimetres for a named target (T20, S5, D16, SB, DB). */
export function targetPoint(label: string): { x: number; y: number } {
  const t = targetFromLabel(label);
  if (t.kind === 'DB') return { x: 0, y: 0 };
  if (t.kind === 'SB') return { x: 0, y: 11 };
  const idx = BOARD_ORDER.indexOf(t.number as (typeof BOARD_ORDER)[number]);
  const angle = ((idx < 0 ? 0 : idx) * 18 * Math.PI) / 180;
  const r = t.kind === 'T' ? 103 : t.kind === 'D' ? 166 : 136;
  return { x: r * Math.sin(angle), y: r * Math.cos(angle) };
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function gaussian(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function polarPoint(r: number, angleDeg: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: r * Math.sin(a), y: r * Math.cos(a) };
}

/** Produce a physically consistent dart for a named target, with natural scatter. */
export function dartForLabel(label: string, rng: () => number = Math.random): DartResult {
  if (label === 'MISS') {
    const a = rng() * 360;
    const p = polarPoint(174 + rng() * 34, a);
    return scoreFromPoint(p.x, p.y);
  }
  const t = targetFromLabel(label);
  let x = 0;
  let y = 0;
  if (t.kind === 'DB') {
    const a = rng() * Math.PI * 2;
    const r = rng() * 4.2;
    x = Math.cos(a) * r;
    y = Math.sin(a) * r;
  } else if (t.kind === 'SB') {
    const a = rng() * Math.PI * 2;
    const r = 9 + rng() * 3.8;
    x = Math.cos(a) * r;
    y = Math.sin(a) * r;
  } else {
    const idx = Math.max(0, BOARD_ORDER.indexOf(t.number as (typeof BOARD_ORDER)[number]));
    const centreAngle = idx * 18;
    const reach = t.kind === 'T' ? 103 : t.kind === 'D' ? 166 : 136;
    const spread = t.kind === 'S' ? 15 : 2.2;
    const p = polarPoint(reach + (rng() * 2 - 1) * spread, centreAngle + (rng() * 2 - 1) * 5.2);
    x = p.x;
    y = p.y;
    // Guard against rare edge cases: walk back to the exact bed if scoring disagrees.
    const test = scoreFromPoint(x, y);
    if (test.label !== label) {
      const exact = targetPoint(label);
      return scoreFromPoint(exact.x, exact.y);
    }
  }
  return scoreFromPoint(x, y);
}

export function neighbourNumber(n: number, dir: 1 | -1): number {
  const idx = BOARD_ORDER.indexOf(n as (typeof BOARD_ORDER)[number]);
  if (idx < 0) return n;
  return BOARD_ORDER[(idx + dir + 20) % 20];
}

// ---------------------------------------------------------------------------
// Checkout solver
// ---------------------------------------------------------------------------

const FIRST_COST: Record<string, number> = {
  T20: 0, T19: 0.3, T18: 0.5, T17: 0.8, T16: 1.1, T15: 1.3, T14: 1.5, T13: 1.8,
  T12: 2.0, T11: 2.3, T10: 2.6, T9: 2.9, T8: 3.2, T7: 3.5, T6: 3.8, T5: 4.1,
  T4: 4.4, T3: 4.7, T2: 5.0, T1: 5.3,
  S20: 1.8, S19: 2.0, S18: 2.2, S17: 2.4, S16: 2.6, S15: 2.8, S14: 3.0, S13: 3.2,
  S12: 3.4, S11: 3.6, S10: 3.8, S9: 4.0, S8: 4.2, S7: 4.4, S6: 4.6, S5: 4.8,
  S4: 5.0, S3: 5.2, S2: 5.4, S1: 5.6,
};

const LEAVE_COST: Record<number, number> = {
  32: 0, 40: 0.4, 36: 0.8, 20: 1.2, 24: 1.4, 16: 1.6, 8: 1.8, 12: 2.0, 4: 2.6,
  // 2 (D1) is a bogey leave: a single 1 leaves 1 and the leg is dead. Avoid it unless forced.
  2: 20.0, 18: 2.6, 10: 2.8, 6: 3.0, 14: 3.1, 22: 3.3, 26: 3.4, 28: 3.5, 30: 3.6,
  34: 3.7, 50: 3.8, 38: 4.0,
};

const SETUP_TARGETS: Target[] = [
  ...Array.from({ length: 20 }, (_, i) => targetFromLabel(`T${20 - i}`)),
  ...Array.from({ length: 20 }, (_, i) => targetFromLabel(`S${20 - i}`)),
];

export interface RouteResult {
  targets: Target[];
  cost: number;
}

function finishTarget(rem: number): Target | null {
  if (rem === 50) return targetFromLabel('DB');
  if (rem >= 2 && rem <= 40 && rem % 2 === 0) return targetFromLabel(`D${rem / 2}`);
  return null;
}

/** Best double-out route using at most `dartsLeft` darts (max 3). */
export function bestRoute(remaining: number, dartsLeft: number): RouteResult | null {
  if (remaining <= 0 || dartsLeft <= 0 || remaining > 170) return null;
  const memo = new Map<string, RouteResult | null>();
  const solve = (rem: number, left: number): RouteResult | null => {
    const key = `${rem}:${left}`;
    if (memo.has(key)) return memo.get(key) ?? null;
    let best: RouteResult | null = null;
    if (rem <= 170) {
      const direct = finishTarget(rem);
      if (direct) best = { targets: [direct], cost: LEAVE_COST[rem] ?? 6 };
    }
    if (left > 1) {
      for (const t of SETUP_TARGETS) {
        const next = rem - t.value;
        if (next < 2 || next > 170) continue;
        const rest = solve(next, left - 1);
        if (!rest) continue;
        const cost = (FIRST_COST[t.label] ?? 6) + (t.kind === 'S' ? 0.6 : 0) + rest.cost;
        if (!best || cost < best.cost) best = { targets: [t, ...rest.targets], cost };
      }
    }
    memo.set(key, best);
    return best;
  };
  return solve(remaining, Math.min(3, dartsLeft));
}

export interface AiDecision {
  target: Target;
  isFinish: boolean;
  route: RouteResult | null;
}

/** Choose the next AI target: follow the best checkout route if one exists, else set up. */
export function aiTargetFor(remaining: number, dartsLeft: number): AiDecision {
  const route = bestRoute(remaining, dartsLeft);
  if (route) {
    return { target: route.targets[0], isFinish: route.targets.length === 1, route };
  }
  // 1 is the bogey number: nothing can finish it, so the leg is effectively lost.
  if (remaining === 1) return { target: targetFromLabel('S1'), isFinish: false, route: null };
  let label = 'S1';
  if (remaining > 1) {
    // Preferred leaves, best first. With the last dart of a visit, never pick a single
    // whose miss (itself or a neighbour) would leave the bogey number 1.
    const leaves = [40, 32, 50, 36, 24, 20, 16, 8, 4, 12, 18, 10, 6, 14, 2, 22, 26, 28, 30, 34, 38];
    const bogeySingle = remaining - 1;
    const safe = (t: number): boolean => {
      if (dartsLeft > 1) return true;
      if (t === bogeySingle) return false;
      if (bogeySingle >= 1 && bogeySingle <= 20) {
        if (neighbourNumber(t, 1) === bogeySingle || neighbourNumber(t, -1) === bogeySingle) return false;
      }
      return true;
    };
    let chosen: number | null = null;
    for (const leave of leaves) {
      const t = remaining - leave;
      if (t < 1 || t > 20) continue;
      if (!safe(t)) continue;
      chosen = t;
      break;
    }
    if (chosen === null && dartsLeft === 1) {
      for (let t = 20; t >= 1; t -= 1) {
        if (remaining - t >= 2 && remaining - t <= 20 && safe(t)) { chosen = t; break; }
      }
    }
    if (chosen !== null) label = `S${chosen}`;
    else if (remaining > 60) label = 'T20';
    else if (remaining <= 20) label = `S${remaining - 2 >= 1 ? remaining - 2 : 1}`;
    else label = 'S20';
  }
  return { target: targetFromLabel(label), isFinish: false, route: null };
}

export function formatRoute(remaining: number, dartsLeft: number): string {
  const route = bestRoute(remaining, dartsLeft);
  if (!route) return remaining <= 170 ? 'SET UP' : '';
  return route.targets.map((t) => t.label).join('  ·  ');
}

export function sideSummary(side: SideState): SideSummary {
  return {
    avg: side.dartsThrown ? Number(((side.totalScored / side.dartsThrown) * 3).toFixed(2)) : 0,
    checkoutPct: side.checkoutAttempts ? Number(((side.doublesHit / side.checkoutAttempts) * 100).toFixed(1)) : 0,
    count180: side.count180,
    count140: side.count140,
    count100: side.count100,
    highestCheckout: side.highestCheckout,
    bestVisit: side.bestVisit,
    dartsThrown: side.dartsThrown,
    totalScored: side.totalScored,
    doublesHit: side.doublesHit,
    checkoutAttempts: side.checkoutAttempts,
    nineDarter: side.nineDarter,
  };
}

export function newVisit(startScore: number): VisitState {
  return { darts: [], startScore, remaining: startScore, ended: false, bust: false };
}

export { clamp };
