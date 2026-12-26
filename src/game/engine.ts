import type {
  DartResult,
  MatchState,
  Player,
  Side,
  SideState,
  VisitState,
} from '../types';
import {
  aiTargetFor,
  clamp,
  dartForLabel,
  neighbourNumber,
  newVisit,
  otherSide,
  targetFromLabel,
} from './rules';

export function newSideState(id: string, name: string, nickname: string, startScore: number): SideState {
  return {
    id, name, nickname,
    score: startScore,
    sets: 0, legs: 0,
    dartsThrown: 0, totalScored: 0,
    doublesHit: 0, checkoutAttempts: 0,
    count180: 0, count140: 0, count100: 0,
    highestCheckout: 0, bestVisit: 0,
    legDarts: 0, legPoints: 0,
    nineDarter: false,
  };
}

export function createMatchState(
  p1: { id: string; name: string; nickname: string },
  p2: { id: string; name: string; nickname: string },
  startScore: number,
  setsToWin: number,
  legsToWin: number,
): MatchState {
  return {
    p1: newSideState(p1.id, p1.name, p1.nickname, startScore),
    p2: newSideState(p2.id, p2.name, p2.nickname, startScore),
    current: 'p1',
    legStarter: 'p1',
    visit: newVisit(startScore),
    legNumber: 1,
    phase: 'throw',
    setJustWon: false,
    nextStarter: 'p2',
    setsToWin,
    legsToWin,
    startScore,
  };
}

export interface MatchEvent {
  type: '180' | '140' | '100' | 'checkout' | 'bust' | 'leg';
  text: string;
}

export interface ApplyResult {
  state: MatchState;
  legWon: boolean;
  setWon: boolean;
  matchWon: boolean;
  bust: boolean;
  events: MatchEvent[];
  visitPoints: number;
}

/** Apply one dart to the current leg/turn. Handles busts, checkouts, legs, sets and the match. */
export function applyMatchDart(
  state: MatchState,
  side: Side,
  result: DartResult,
  meta?: { atDouble?: boolean },
): ApplyResult {
  const active = state[side] as SideState;
  const v = state.visit;
  const before = v.remaining;
  const hitDouble = result.ring === 'D' || result.ring === 'DB';
  const s: SideState = { ...active };
  const visit: VisitState = { ...v, darts: [...v.darts, result] };
  const events: MatchEvent[] = [];

  s.dartsThrown += 1;
  s.totalScored += result.score;
  s.legDarts += 1;
  s.legPoints += result.score;

  // Real checkout % counts darts thrown at a double. AI passes this explicitly; for the
  // human we infer it when throwing at a clean double or bull finish.
  const cleanFinish = before === 50 || (before >= 2 && before <= 40 && before % 2 === 0);
  const atDouble = meta?.atDouble ?? cleanFinish;
  if (atDouble) s.checkoutAttempts += 1;

  const nextRem = before - result.score;

  // 180s, 140+ and ton-plus scores are visit totals, counted when the visit ends.
  const countVisit = (points: number): void => {
    if (visit.darts.length === 3 && points === 180) {
      s.count180 += 1;
      events.push({ type: '180', text: 'ONE HUNDRED AND EIGHTY!' });
    } else if (points >= 140) {
      s.count140 += 1;
      events.push({ type: '140', text: 'A BIG 140+ SCORE' });
    } else if (points >= 100) {
      s.count100 += 1;
      events.push({ type: '100', text: 'A TON-PLUS SCORE' });
    }
  };

  // ---- BUST: below zero, or zero without a double ----
  if (nextRem < 0 || (nextRem === 0 && !hitDouble)) {
    // A bust visit scores nothing: remove every point scored in this visit.
    const scoredThisVisit = v.startScore - before + result.score;
    s.totalScored = Math.max(0, s.totalScored - scoredThisVisit);
    s.legPoints = Math.max(0, s.legPoints - scoredThisVisit);
    s.score = v.startScore;
    visit.remaining = v.startScore;
    visit.ended = true;
    visit.bust = true;
    s.bestVisit = Math.max(s.bestVisit, 0);
    events.push({ type: 'bust', text: 'BUST!' });
    // The next visit belongs to the opponent, so it starts on the opponent's score.
    const next = otherSide(side);
    return {
      state: {
        ...state,
        p1: side === 'p1' ? s : state.p1,
        p2: side === 'p2' ? s : state.p2,
        visit: newVisit(state[next].score),
        current: next,
      },
      legWon: false, setWon: false, matchWon: false, bust: true, events, visitPoints: 0,
    };
  }

  // ---- CHECKOUT: exact zero on a double or bull ----
  if (nextRem === 0) {
    visit.remaining = 0;
    visit.ended = true;
    s.score = 0;
    s.legs += 1;
    if (hitDouble) s.doublesHit += 1;
    const finish = v.startScore;
    if (finish > s.highestCheckout) s.highestCheckout = finish;
    const visitPoints = finish;
    s.bestVisit = Math.max(s.bestVisit, visitPoints);
    if (s.legDarts === 9) s.nineDarter = true;
    countVisit(visitPoints);
    events.push({
      type: 'checkout',
      text: finish >= 100 ? `A ${finish} CHECKOUT!` : 'CHECKED OUT!',
    });

    let setWon = false;
    let matchWon = false;
    if (s.legs >= state.legsToWin) {
      s.sets += 1;
      s.legs = 0;
      setWon = true;
      if (s.sets >= state.setsToWin) matchWon = true;
    }
    events.push({ type: 'leg', text: setWon ? 'SET WON!' : 'LEG WON!' });
    const newState: MatchState = {
      ...state,
      p1: side === 'p1' ? s : state.p1,
      p2: side === 'p2' ? s : state.p2,
      visit,
      legWinner: side,
      matchWinner: matchWon ? side : undefined,
      setJustWon: setWon,
      nextStarter: otherSide(state.legStarter),
      phase: matchWon ? 'match_over' : 'leg_over',
      current: side,
    };
    return { state: newState, legWon: true, setWon, matchWon, bust: false, events, visitPoints };
  }

  // ---- Normal scoring dart ----
  visit.remaining = nextRem;
  s.score = nextRem;
  let newState: MatchState = {
    ...state,
    p1: side === 'p1' ? s : state.p1,
    p2: side === 'p2' ? s : state.p2,
    visit,
    current: side,
  };
  let visitPoints = 0;
  if (visit.darts.length >= 3) {
    visitPoints = v.startScore - nextRem;
    s.bestVisit = Math.max(s.bestVisit, visitPoints);
    countVisit(visitPoints);
    visit.ended = true;
    // The next visit belongs to the opponent, so it starts on the opponent's score.
    const next = otherSide(side);
    newState = {
      ...newState,
      p1: side === 'p1' ? s : state.p1,
      p2: side === 'p2' ? s : state.p2,
      visit: newVisit(state[next].score),
      current: next,
    };
  }
  return { state: newState, legWon: false, setWon: false, matchWon: false, bust: false, events, visitPoints };
}

/** Reset board scores and start the next leg (also handles the first leg of a new set). */
export function startNextLeg(state: MatchState): MatchState {
  if (state.phase !== 'leg_over') return state;
  const p1: SideState = { ...state.p1, score: state.startScore, legDarts: 0, legPoints: 0 };
  const p2: SideState = { ...state.p2, score: state.startScore, legDarts: 0, legPoints: 0 };
  const starter = state.nextStarter;
  return {
    ...state,
    p1, p2,
    current: starter,
    legStarter: starter,
    visit: newVisit(state.startScore),
    legNumber: state.setJustWon ? 1 : state.legNumber + 1,
    phase: 'throw',
    legWinner: undefined,
    setJustWon: false,
  };
}

// ---------------------------------------------------------------------------
// AI simulation
// ---------------------------------------------------------------------------

const STRONG_DOUBLES = new Set([20, 16, 18, 12, 10, 8, 4, 2]);
const MID_DOUBLES = new Set([19, 17, 15, 13, 11, 9, 7, 6, 5, 3]);

function doubleFactor(n: number): number {
  if (STRONG_DOUBLES.has(n)) return 1.04;
  if (MID_DOUBLES.has(n)) return 0.93;
  return 0.8;
}

export interface AiDartPlan {
  result: DartResult;
  meta: { atDouble: boolean };
  target: string;
}

/**
 * Simulate a single AI dart at a target chosen from the real player's scoring/finishing profile.
 *
 * `aiScoring` / `aiDouble` are per-player model rates fitted so that full simulated legs
 * match the player's real 12-month average and checkout %. They start from the real t20 and
 * checkout stats (see AI_CALIBRATION in data/players.ts).
 */
export function simulateAiDart(
  player: Player,
  remaining: number,
  dartsLeft: number,
  difficulty: 'pro' | 'elite',
  rng: () => number = Math.random,
): AiDartPlan {
  const decision = aiTargetFor(remaining, dartsLeft);
  const target = decision.target;
  const elite = difficulty === 'elite';
  let label: string;
  let atDouble = false;

  if (target.kind === 'D' || target.kind === 'DB') {
    atDouble = true;
    const baseDouble = player.aiDouble ?? player.checkout / 100;
    let p = baseDouble * (elite ? 1.05 : 1);
    if (target.kind === 'DB') p *= 0.55;
    else p *= doubleFactor(target.number);
    p = clamp(p, 0.05, 0.92);
    if (rng() < p) {
      label = target.label;
    } else if (target.kind === 'DB') {
      label = rng() < 0.62 ? 'SB' : 'MISS';
    } else {
      const r = rng();
      if (r < 0.56) label = `S${target.number}`;
      else if (r < 0.8) label = `S${neighbourNumber(target.number, rng() < 0.5 ? 1 : -1)}`;
      else label = 'MISS';
    }
  } else if (target.kind === 'T') {
    // A miss at a treble usually drops into the same number's single bed (82%).
    const baseScoring = player.aiScoring ?? player.t20 / 100 + 0.06;
    const p = clamp(baseScoring * (target.number === 20 ? 1 : 0.93) * (elite ? 1.04 : 1), 0.15, 0.92);
    if (rng() < p) {
      label = target.label;
    } else {
      const r = rng();
      const n = target.number;
      if (r < 0.82) label = `S${n}`;
      else if (r < 0.885) label = `S${neighbourNumber(n, -1)}`;
      else if (r < 0.95) label = `S${neighbourNumber(n, 1)}`;
      else label = 'MISS';
    }
  } else {
    const p = clamp(0.86 + (player.overall - 85) * 0.008 + (elite ? 0.03 : 0), 0.82, 0.96);
    if (rng() < p) {
      label = target.label;
    } else {
      const r = rng();
      const n = target.number;
      label = r < 0.55 ? `S${neighbourNumber(n, -1)}` : r < 0.9 ? `S${neighbourNumber(n, 1)}` : 'MISS';
    }
  }

  return { result: dartForLabel(label, rng), meta: { atDouble }, target: target.label };
}

/** Build a full AI visit (up to 3 darts, stopping on a checkout or bust). */
export function buildAiVisitPlan(
  visit: VisitState,
  player: Player,
  difficulty: 'pro' | 'elite',
  rng: () => number = Math.random,
): AiDartPlan[] {
  const plan: AiDartPlan[] = [];
  let remaining = visit.remaining;
  const already = visit.darts.length;
  for (let i = already; i < 3; i += 1) {
    if (remaining <= 0) break;
    const dart = simulateAiDart(player, remaining, 3 - i, difficulty, rng);
    plan.push(dart);
    const next = remaining - dart.result.score;
    if (next <= 0) break; // checkout or bust ends the visit
    remaining = next;
  }
  return plan;
}

/** For the HUD: target label for the AI's current dart. */
export function nextAiTargetLabel(remaining: number, dartsLeft: number): string {
  return aiTargetFor(remaining, dartsLeft).target.label;
}

export { targetFromLabel };
