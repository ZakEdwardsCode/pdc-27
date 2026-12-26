/**
 * Lightweight engine + calibration checks. Run with: npm test
 * No test framework: a tiny assert helper keeps the project dependency-free.
 */
import { PLAYERS, CAREER_ROUNDS, getCareerOpponent } from '../data/players';
import type { DartResult, DartRing, MatchState, Player, Side } from '../types';
import {
  applyMatchDart, buildAiVisitPlan, createMatchState, simulateAiDart, startNextLeg,
} from './engine';
import {
  aiTargetFor, bestRoute, dartForLabel, formatRoute, RING, scoreFromPoint, targetPoint,
} from './rules';

let passed = 0;
const failures: string[] = [];

function ok(cond: boolean, msg: string): void {
  if (cond) passed += 1;
  else {
    failures.push(msg);
    console.error(`  ✗ ${msg}`);
  }
}
function eq(actual: unknown, expected: unknown, msg: string): void {
  ok(actual === expected, `${msg} (got ${String(actual)}, expected ${String(expected)})`);
}
function near(actual: number, expected: number, tol: number, msg: string): void {
  ok(Math.abs(actual - expected) <= tol, `${msg} (got ${actual.toFixed(2)}, expected ${expected} ±${tol})`);
}

function dart(label: string, ring: DartRing, number: number, score: number): DartResult {
  return { id: `t${Math.random()}`, x: 0, y: 0, score, ring, number, label };
}
const T20 = () => dart('T20', 'T', 20, 60);
const S20 = () => dart('S20', 'S', 20, 20);
const S10 = () => dart('S10', 'S', 10, 10);
const D20 = () => dart('D20', 'D', 20, 40);

// Deterministic RNG for repeatable calibration numbers.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
console.log('Board geometry');
// ---------------------------------------------------------------------------
eq(scoreFromPoint(0, 0).score, 50, 'centre is bull 50');
eq(scoreFromPoint(0, 10).score, 25, 'outer bull is 25');
eq(scoreFromPoint(0, RING.trebleInner + 1).label, 'T20', '103 mm straight up is T20');
eq(scoreFromPoint(0, 150).label, 'S20', '150 mm straight up is S20');
eq(scoreFromPoint(0, 166).label, 'D20', '166 mm straight up is D20');
eq(scoreFromPoint(0, 171).score, 0, 'outside the double ring is a miss');
eq(scoreFromPoint(0, 300).label, 'MISS', 'board wire/pull is a miss');
// Clockwise order from the top: 20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5.
const a1 = (18 * Math.PI) / 180;
eq(scoreFromPoint(103 * Math.sin(a1), 103 * Math.cos(a1)).label, 'T1', 'T1 sector position');
const a19 = (11 * 18 * Math.PI) / 180;
eq(scoreFromPoint(103 * Math.sin(a19), 103 * Math.cos(a19)).label, 'T19', 'T19 sector position');
const a6 = (5 * 18 * Math.PI) / 180;
eq(scoreFromPoint(103 * Math.sin(a6), 103 * Math.cos(a6)).label, 'T6', 'T6 sector position');

// Every dartForLabel target lands on the requested bed across many samples.
{
  const rng = mulberry32(7);
  const labels = ['T20', 'T19', 'T1', 'D20', 'D16', 'D1', 'S20', 'S5'];
  for (const label of labels) {
    let good = 0;
    for (let i = 0; i < 200; i += 1) {
      if (dartForLabel(label, rng).label === label) good += 1;
    }
    eq(good, 200, `dartForLabel(${label}) always lands on target`);
  }
  for (let i = 0; i < 100; i += 1) {
    eq(dartForLabel('DB', rng).score, 50, 'dartForLabel(DB) lands on bull 50');
    eq(dartForLabel('SB', rng).score, 25, 'dartForLabel(SB) lands on outer bull 25');
  }
  const p = targetPoint('T20');
  near(p.x, 0, 1e-9, 'T20 x is centred');
  near(p.y, 103, 1e-9, 'T20 y is 103 mm');
}

// ---------------------------------------------------------------------------
console.log('Checkout solver');
// ---------------------------------------------------------------------------
eq(bestRoute(170, 3)?.targets.map((t) => t.label).join(' '), 'T20 T20 DB', '170 route is T20 T20 DB');
eq(bestRoute(170, 2), null, '170 cannot be finished in 2 darts');
eq(bestRoute(167, 3)?.targets.map((t) => t.label).join(' '), 'T20 T19 DB', '167 route is T20 T19 DB');
eq(bestRoute(50, 1)?.targets[0].label, 'DB', '50 finishes on bull');
eq(bestRoute(40, 1)?.targets[0].label, 'D20', '40 finishes on D20');
eq(bestRoute(32, 3)?.targets.map((t) => t.label).join(' '), 'D16', '32 takes D16 immediately');
eq(bestRoute(3, 1), null, '3 cannot be finished in 1 dart');
eq(bestRoute(2, 1)?.targets[0].label, 'D1', '2 finishes on D1');
eq(bestRoute(1, 3), null, '1 is impossible');
eq(bestRoute(171, 3), null, '171 is impossible');
eq(bestRoute(501, 3), null, '501 is impossible in one visit');
eq(aiTargetFor(501, 3).target.label, 'T20', 'AI opens on T20');
eq(aiTargetFor(41, 3).route?.targets.map((t) => t.label).join(' '), 'T11 D4', 'AI finishes 41 with T11 D4');
eq(aiTargetFor(44, 3).route?.targets.map((t) => t.label).join(' '), 'T12 D4', 'AI finishes 44 with T12 D4');
{
  const r110 = aiTargetFor(110, 3).route;
  const last110 = r110 ? r110.targets[r110.targets.length - 1] : null;
  ok(last110 !== null && (last110.kind === 'D' || last110.kind === 'DB'), '110 route ends on a double');
  ok(r110 !== null && r110.targets.reduce((sum, t) => sum + t.value, 0) === 110, '110 route adds up to 110');
}
// The solver avoids D1 (leaving 2) when a better leave exists.
{
  const r25 = bestRoute(25, 2);
  const last25 = r25 ? r25.targets[r25.targets.length - 1].label : '';
  ok(last25 !== 'D1', 'solver avoids a D1 route from 25 when possible');
  const r13 = bestRoute(13, 2);
  ok(r13 !== null && r13.targets[r13.targets.length - 1].label !== 'D1', 'solver avoids D1 from 13');
}
eq(aiTargetFor(50, 1).target.label, 'DB', 'AI goes for bull with one dart');
ok(formatRoute(170, 3).includes('DB'), 'route text shows finish');

// ---------------------------------------------------------------------------
console.log('Leg, bust, checkout and stats');
// ---------------------------------------------------------------------------
{
  let state = createMatchState(
    { id: 'p1', name: 'One', nickname: 'A' },
    { id: 'p2', name: 'Two', nickname: 'B' },
    501, 2, 3,
  );
  // Test helper: start a fresh visit for the given side at their current score.
  const takeTurn = (s: MatchState, side: Side, remaining: number): MatchState => ({
    ...s, current: side, visit: { darts: [], startScore: remaining, remaining, ended: false, bust: false },
  });

  // Visit 1: 180
  let out = applyMatchDart(state, 'p1', T20());
  state = out.state;
  state = applyMatchDart(state, 'p1', T20()).state;
  out = applyMatchDart(state, 'p1', T20());
  state = out.state;
  eq(state.current, 'p2', 'turn passes after three darts');
  eq(state.p1.count180, 1, '180 counted once');
  eq(state.p1.count140, 0, '180 is not also a 140');
  eq(state.p1.count100, 0, '180 is not also a ton');
  ok(out.events.some((e) => e.type === '180'), '180 event emitted');
  eq(out.visitPoints, 180, '180 visit points');
  eq(state.p1.score, 321, 'score drops to 321');

  // Visit 2 (p1): T20 T20 S20 = 140
  state = takeTurn(state, 'p1', state.p1.score);
  state = applyMatchDart(state, 'p1', T20()).state;
  state = applyMatchDart(state, 'p1', T20()).state;
  out = applyMatchDart(state, 'p1', S20());
  state = out.state;
  eq(state.p1.count140, 1, '140+ visit counted');
  eq(state.p1.count100, 0, '140 is not also a ton');
  eq(state.p1.score, 181, 'score is 181');

  // Visit 3: T20 S20 S20 = 100
  state = takeTurn(state, 'p1', state.p1.score);
  state = applyMatchDart(state, 'p1', T20()).state;
  state = applyMatchDart(state, 'p1', S20()).state;
  out = applyMatchDart(state, 'p1', S20());
  state = out.state;
  eq(state.p1.count100, 1, 'ton counted');
  eq(state.p1.score, 81, 'score is 81');
  eq(state.p1.dartsThrown, 9, 'nine darts thrown');
  eq(state.p1.totalScored, 420, '420 total scored');
  near((state.p1.totalScored / state.p1.dartsThrown) * 3, 140, 1e-9, 'average is 140');
  eq(state.p1.bestVisit, 180, 'best visit is 180');

  // Visit 4: from 81, T20 → 21, S19 → 2, then S10 busts.
  state = takeTurn(state, 'p1', state.p1.score);
  state = applyMatchDart(state, 'p1', T20()).state;
  eq(state.p1.checkoutAttempts, 0, 'no checkout attempt at 181');
  out = applyMatchDart(state, 'p1', dart('S19', 'S', 19, 19)); // 21 → 2, not a clean double leave yet
  state = out.state;
  eq(state.p1.score, 2, 'leaves 2');
  eq(state.p1.checkoutAttempts, 0, 'no attempt yet at 2 remaining (dart was thrown at 21)');
  out = applyMatchDart(state, 'p1', S10()); // 2 → -8 → BUST
  state = out.state;
  ok(out.bust, 'going below zero is a bust');
  eq(state.p1.score, 81, 'bust restores the visit start score');
  eq(state.p1.totalScored, 420, 'bust visit scores nothing overall');
  eq(state.p1.legPoints, 420, 'bust visit scores nothing in the leg');
  eq(state.p1.dartsThrown, 12, 'bust darts still count as thrown');
  eq(out.visitPoints, 0, 'bust visit reports 0 points');
  eq(state.current, 'p2', 'turn passes after a bust');
}

// Bust on a non-double zero, and checkout on a double.
{
  let state = createMatchState(
    { id: 'p1', name: 'One', nickname: 'A' },
    { id: 'p2', name: 'Two', nickname: 'B' },
    40, 2, 3,
  );
  state = applyMatchDart(state, 'p1', S10()).state;
  state = applyMatchDart(state, 'p1', S20()).state;
  const bust = applyMatchDart(state, 'p1', S10());
  ok(bust.bust, 'zero without a double is a bust');
  eq(bust.state.p1.score, 40, 'score resets after bust');
  eq(bust.state.current, 'p2', 'turn passes');

  let s2 = { ...bust.state, current: 'p2' as Side };
  s2 = applyMatchDart(s2, 'p2', S20()).state;
  const win = applyMatchDart(s2, 'p2', dart('D10', 'D', 10, 20));
  ok(win.legWon, 'D10 from 20 checks out the leg');
  eq(win.state.p2.legs, 1, 'leg counted');
  eq(win.state.p2.doublesHit, 1, 'double hit counted');
  eq(win.state.p2.checkoutAttempts, 2, 'both darts thrown at a double count as attempts');
  eq(win.state.p2.highestCheckout, 40, 'highest checkout is the full visit finish (40)');
  eq(win.state.phase, 'leg_over', 'phase is leg_over');
  eq(win.state.legWinner, 'p2', 'leg winner set');
  eq(win.state.nextStarter, 'p2', 'the player who did not start the leg starts the next one');

  const next = startNextLeg(win.state);
  eq(next.phase, 'throw', 'next leg starts');
  eq(next.legNumber, 2, 'leg number increments');
  eq(next.current, 'p2', 'next starter throws first');
  eq(next.p2.score, 40, 'scores reset for the new leg');
}

// Each new visit must start on the next player's own remaining score, not the thrower's.
{
  let st = createMatchState(
    { id: 'p1', name: 'One', nickname: 'A' },
    { id: 'p2', name: 'Two', nickname: 'B' },
    501, 2, 3,
  );
  st = applyMatchDart(st, 'p1', S20()).state;
  st = applyMatchDart(st, 'p1', S20()).state;
  st = applyMatchDart(st, 'p1', S20()).state;
  eq(st.p1.score, 441, 'p1 has 441 after 60');
  eq(st.current, 'p2', 'p2 is next after the p1 visit');
  eq(st.visit.remaining, 501, 'p2 visit starts on p2 score (501)');
  st = applyMatchDart(st, 'p2', S20()).state;
  st = applyMatchDart(st, 'p2', S20()).state;
  st = applyMatchDart(st, 'p2', S20()).state;
  eq(st.p2.score, 441, 'p2 has 441 after 60');
  eq(st.current, 'p1', 'p1 is next after the p2 visit');
  eq(st.visit.remaining, 441, 'p1 visit starts on p1 score (441), not p2 score (381)');
  // A bust hands the next visit over on the opponent's score too.
  st = applyMatchDart(st, 'p1', T20()).state;
  st = applyMatchDart(st, 'p1', T20()).state;
  st = applyMatchDart(st, 'p1', dart('T20', 'T', 20, 60)).state; // 441-180 = 261 fine
  eq(st.visit.remaining, 441, 'next visit uses p2 score (441)');
}

// Nine-darter, set and match completion.
{
  let state = createMatchState(
    { id: 'p1', name: 'One', nickname: 'A' },
    { id: 'p2', name: 'Two', nickname: 'B' },
    501, 1, 1,
  );
  // Visits 1 and 2: 180 + 180 (p2's turns in between are skipped for this test).
  let finalOut = applyMatchDart(state, 'p1', T20());
  for (let i = 1; i < 6; i += 1) {
    // Start p1's next visit on p1's own score whenever a visit ends.
    state = finalOut.state.visit.darts.length === 0
      ? { ...finalOut.state, current: 'p1', visit: { darts: [], startScore: finalOut.state.p1.score, remaining: finalOut.state.p1.score, ended: false, bust: false } }
      : { ...finalOut.state, current: 'p1' };
    finalOut = applyMatchDart(state, 'p1', T20());
  }
  eq(finalOut.state.p1.score, 141, '141 left after two 180s');
  eq(finalOut.state.p1.legDarts, 6, 'six darts thrown');
  // Visit 3 starts on 141: T20, T19, D12.
  state = { ...finalOut.state, current: 'p1', visit: { darts: [], startScore: 141, remaining: 141, ended: false, bust: false } };
  finalOut = applyMatchDart(state, 'p1', dart('T20', 'T', 20, 60));
  state = { ...finalOut.state, current: 'p1' };
  finalOut = applyMatchDart(state, 'p1', dart('T19', 'T', 19, 57));
  state = { ...finalOut.state, current: 'p1' };
  finalOut = applyMatchDart(state, 'p1', dart('D12', 'D', 12, 24));
  // 6×T20 + T20 + T19 + D12 = 501
  ok(finalOut.matchWon, 'nine-darter completes the match');
  eq(finalOut.state.p1.nineDarter, true, 'nine-darter flagged');
  eq(finalOut.state.p1.sets, 1, 'set awarded');
  eq(finalOut.state.p1.legs, 0, 'legs reset after set');
  eq(finalOut.state.phase, 'match_over', 'phase is match_over');
  eq(finalOut.state.matchWinner, 'p1', 'match winner set');
  eq(finalOut.state.p1.highestCheckout, 141, '141 checkout logged');
  eq(finalOut.state.p1.checkoutAttempts, 1, 'one checkout attempt in the nine-darter visit');
}

// ---------------------------------------------------------------------------
console.log('Career ladder + data sanity');
// ---------------------------------------------------------------------------
eq(PLAYERS.length, 20, '20 real pros in the roster');
eq(getCareerOpponent(0).rank, 15, 'career round 1 is vs #15');
eq(getCareerOpponent(1).rank, 10, 'career round 2 is vs #10');
eq(getCareerOpponent(2).rank, 5, 'career QF is vs #5');
eq(getCareerOpponent(3).rank, 2, 'career SF is vs #2');
eq(getCareerOpponent(4).rank, 1, 'career final is vs #1');
ok(CAREER_ROUNDS[4].setsToWin === 4, 'final is first to 4 sets');
for (const p of PLAYERS) {
  ok(p.avg >= 90 && p.avg <= 104, `${p.name} average is realistic (${p.avg})`);
  ok(p.checkout >= 30 && p.checkout <= 50, `${p.name} checkout % is realistic (${p.checkout})`);
  ok(p.t20 >= 35 && p.t20 <= 52, `${p.name} T20 % is realistic (${p.t20})`);
  ok(p.overall >= 70 && p.overall <= 99, `${p.name} overall rating in range`);
}
eq(new Set(PLAYERS.map((p) => p.id)).size, 20, 'player IDs unique');
eq(new Set(PLAYERS.map((p) => p.rank)).size, 20, 'ranks 1–20 unique');

// ---------------------------------------------------------------------------
console.log('AI calibration');
// ---------------------------------------------------------------------------
interface Calibration { legs: number; avg: number; checkoutPct: number; t20Pct: number; }
/** Let both sides be the same AI player and play `legs` legs with alternating turns. */
function simulateLegs(player: Player, legs: number, difficulty: 'pro' | 'elite', seed: number): Calibration {
  const rng = mulberry32(seed);
  let state = createMatchState(
    { id: 'a', name: player.name, nickname: player.nickname },
    { id: 'b', name: player.name, nickname: player.nickname },
    501, 99, 99,
  );
  let done = 0;
  let guard = 0;
  let bogeys = 0;
  while (done < legs && guard < 200000) {
    guard += 1;
    const side = state.current;
    if (state.visit.remaining === 1) {
      // Bogey number: this player cannot finish the leg (real darts rule), so end the
      // deadlocked mirror leg and carry on. In a real match the opponent finishes.
      bogeys += 1;
      done += 1;
      state = startNextLeg({ ...state, phase: 'leg_over', nextStarter: side, legStarter: side === 'p1' ? 'p2' : 'p1' });
      continue;
    }
    const plan = buildAiVisitPlan(state.visit, player, difficulty, rng);
    for (const d of plan) {
      const out = applyMatchDart(state, side, d.result, d.meta);
      state = out.state;
      if (out.legWon) {
        done += 1;
        state = startNextLeg(state);
        break;
      }
    }
  }
  // Both sides play the same player, so combine p1 and p2 stats.
  const darts = state.p1.dartsThrown + state.p2.dartsThrown;
  const scored = state.p1.totalScored + state.p2.totalScored;
  const att = state.p1.checkoutAttempts + state.p2.checkoutAttempts;
  const hit = state.p1.doublesHit + state.p2.doublesHit;
  return {
    legs: done,
    avg: darts ? (scored / darts) * 3 : 0,
    checkoutPct: att ? (hit / att) * 100 : 0,
    t20Pct: bogeys,
  };
}

const LEGS = 100;
const tolerance: Array<[string, number, number, 'pro' | 'elite']> = [
  ['littler', 2.5, 6.0, 'pro'],
  ['van-veen', 2.5, 6.0, 'pro'],
  ['price', 2.5, 6.0, 'pro'],
  ['bunting', 2.5, 6.0, 'pro'],
  ['wattimena', 2.5, 6.0, 'pro'],
  ['littler', 6.0, 6.5, 'elite'],
];
console.log('  player            diff   avg (real)     checkout% (real)   bogeys  legs');
for (const [id, avgTol, coTol, diff] of tolerance) {
  const p = PLAYERS.find((x) => x.id === id)!;
  const seed = diff === 'elite' ? 101 + p.rank : 41 + p.rank;
  const r = simulateLegs(p, LEGS, diff, seed);
  console.log(
    `  ${p.name.padEnd(18)}${diff.padEnd(6)} ${r.avg.toFixed(2).padStart(6)} (${p.avg.toFixed(2)})   ` +
    `${r.checkoutPct.toFixed(1).padStart(5)}% (${p.checkout.toFixed(1)}%)   ${String(r.t20Pct).padStart(3)}     ${r.legs}`,
  );
  ok(r.legs === LEGS, `${p.name} (${diff}) completes ${LEGS} legs`);
  near(r.avg, p.avg, avgTol, `${p.name} (${diff}) simulated average matches real 12-month average`);
  near(r.checkoutPct, p.checkout, coTol, `${p.name} (${diff}) simulated checkout % matches real rate`);
}

// Every ranked pro has a calibration entry.
for (const p of PLAYERS) {
  ok(typeof p.aiScoring === 'number' && p.aiScoring > 0.35 && p.aiScoring < 0.7, `${p.name} has a calibrated scoring rate`);
  ok(typeof p.aiDouble === 'number' && p.aiDouble > 0.3 && p.aiDouble < 0.6, `${p.name} has a calibrated double rate`);
}

// Elite should be clearly stronger than pro for the same player.
{
  const p = PLAYERS[0];
  const pro = simulateLegs(p, 200, 'pro', 9001);
  const elite = simulateLegs(p, 200, 'elite', 9001);
  console.log(`  Littler 200 legs: pro avg ${pro.avg.toFixed(2)} / ${pro.checkoutPct.toFixed(1)}%  ·  elite avg ${elite.avg.toFixed(2)} / ${elite.checkoutPct.toFixed(1)}%`);
  ok(elite.avg > pro.avg + 1.5, 'elite difficulty raises the average');
  ok(elite.checkoutPct > pro.checkoutPct + 1, 'elite difficulty raises the checkout rate');
  ok(pro.avg > 97 && pro.avg < 105, 'Littler pro average sits in the elite 100-ish band');
  ok(elite.avg > 100 && elite.avg < 112, 'elite Littler is around tour-best scoring');
}

// ---------------------------------------------------------------------------
if (failures.length) {
  console.error(`\nFAILED ${failures.length} check(s), passed ${passed}.`);
  throw new Error(`Engine checks failed: ${failures.length}`);
} else {
  console.log(`\nAll ${passed} engine checks passed.`);
}
