import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight, BarChart3, Check, Crosshair, Keyboard, Play, RotateCcw, Target, Trophy,
} from 'lucide-react';
import type { DartResult, Profile } from '../types';
import { bestRoute, formatRoute, targetPoint } from '../game/rules';
import { audio } from '../game/audio';
import { Dartboard3D, type DartboardHandle } from '../components/Dartboard3D';
import { isXboxMode, resetXboxFocus, setNavSuppressed } from '../game/xbox';
import { Confetti } from '../components/Graphics';

type CSSVars = CSSProperties & Record<string, string | number>;
type LabTab = 'scoring' | 'checkout';
type Phase = 'idle' | 'playing' | 'between' | 'done';

interface PracticeScreenProps {
  profile: Profile;
  onRecord: (key: 'labAvg' | 'checkoutDrill', value: number) => void;
}

interface LabResult {
  kind: LabTab;
  display: string;
  extra: string;
  isRecord: boolean;
}

interface CheckoutHistoryEntry {
  target: number;
  success: boolean;
  darts: number;
  detail: string;
}

interface CheckoutRuntime {
  attemptIndex: number;
  successes: number;
  remaining: number;
  startRemaining: number;
  darts: DartResult[];
  history: CheckoutHistoryEntry[];
}

const CHECKOUT_POOL = [
  170, 167, 164, 161, 160, 158, 157, 156, 155, 154, 153, 152, 150, 148, 147, 146, 141, 136,
  132, 130, 128, 121, 116, 112, 110, 108, 104, 100, 98, 96, 92, 88, 85, 84, 80, 76, 72, 68,
  64, 60, 56, 50, 48, 42, 40, 36, 32, 24, 16, 8, 4, 2,
];

function pickCheckouts(): number[] {
  const pool = [...CHECKOUT_POOL];
  const out: number[] = [];
  while (out.length < 5 && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

function initCheckout(start: number): CheckoutRuntime {
  return { attemptIndex: 0, successes: 0, remaining: start, startRemaining: start, darts: [], history: [] };
}

function heatStyle(d?: DartResult): CSSProperties | undefined {
  if (!d) return undefined;
  if (d.score <= 0) return { background: 'rgba(255,91,107,.22)', borderColor: 'rgba(255,91,107,.55)', color: '#ff9aa5' };
  if (d.score >= 60) return { background: 'rgba(214,255,63,.9)', borderColor: 'rgba(214,255,63,.9)', color: '#0b0e14' };
  if (d.score >= 40) return { background: 'rgba(255,197,82,.62)', borderColor: 'rgba(255,197,82,.75)', color: '#fff' };
  if (d.score >= 20) return { background: 'rgba(95,227,255,.32)', borderColor: 'rgba(95,227,255,.5)', color: '#fff' };
  return { background: 'rgba(255,255,255,.08)', borderColor: 'rgba(255,255,255,.16)', color: '#e6e8ec' };
}

export function PracticeScreen({ profile, onRecord }: PracticeScreenProps) {
  const [tab, setTab] = useState<LabTab>('scoring');
  const [phase, setPhaseState] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [resetKey, setResetKey] = useState(0);
  const [result, setResult] = useState<LabResult | null>(null);
  const boardRef = useRef<DartboardHandle>(null);
  const timerRef = useRef(0);
  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = 0;
    }
  };
  useEffect(() => () => clearTimer(), []);

  // Xbox mode: pad throws while a drill is live; the highlight returns when the drill ends.
  useEffect(() => {
    setNavSuppressed(phase === 'playing' || phase === 'between');
    if (phase === 'done' && isXboxMode()) resetXboxFocus();
    return () => setNavSuppressed(false);
  }, [phase]);

  // ---------------- Scoring Lab state ----------------
  const [scoringDarts, setScoringDartsState] = useState<DartResult[]>([]);
  const scoringRef = useRef<DartResult[]>([]);
  const setScoringDarts = (next: DartResult[]) => {
    scoringRef.current = next;
    setScoringDartsState(next);
  };

  // ---------------- Checkout Lab state ----------------
  const [co, setCoState] = useState<CheckoutRuntime>(() => initCheckout(0));
  const coRef = useRef(co);
  const setCo = (next: CheckoutRuntime) => {
    coRef.current = next;
    setCoState(next);
  };
  const targetsRef = useRef<number[]>([]);

  const finishScoring = (finalDarts: DartResult[]) => {
    const total = finalDarts.reduce((a, d) => a + d.score, 0);
    const avg = Number(((total / finalDarts.length) * 3).toFixed(2));
    const visits = Array.from({ length: 10 }, (_, v) => finalDarts.slice(v * 3, v * 3 + 3));
    const bestVisit = Math.max(0, ...visits.map((v) => v.reduce((a, d) => a + d.score, 0)));
    const count180 = visits.filter((v) => v.reduce((a, d) => a + d.score, 0) === 180).length;
    const prev = profile.best.labAvg;
    const isRecord = avg > prev;
    setPhase('done');
    setResult({
      kind: 'scoring',
      display: avg.toFixed(2),
      extra: `10-visit average · best visit ${bestVisit}${count180 ? ` · ${count180} × 180` : ''}`,
      isRecord,
    });
    if (isRecord) { audio.fanfare(true); audio.cheer(1.1); } else { audio.cheer(0.6); }
    onRecord('labAvg', avg);
  };

  const finishCheckout = (successes: number) => {
    const prev = profile.best.checkoutDrill;
    const isRecord = successes > prev;
    setPhase('done');
    setResult({
      kind: 'checkout',
      display: `${successes} / 5`,
      extra: 'checkouts landed from five random finishes',
      isRecord,
    });
    if (isRecord) { audio.fanfare(true); audio.cheer(1.1); } else { audio.cheer(0.6); }
    onRecord('checkoutDrill', successes);
  };

  const advanceCheckout = () => {
    const cur = coRef.current;
    const nextIndex = cur.attemptIndex + 1;
    const targets = targetsRef.current;
    if (nextIndex >= targets.length) {
      finishCheckout(cur.successes);
      return;
    }
    const start = targets[nextIndex];
    setCo({
      attemptIndex: nextIndex,
      successes: cur.successes,
      remaining: start,
      startRemaining: start,
      darts: [],
      history: cur.history,
    });
    boardRef.current?.clear();
    setPhase('playing');
  };

  const handleScoringThrow = (d: DartResult) => {
    const next = [...scoringRef.current, d];
    setScoringDarts(next);
    if (next.length >= 30) finishScoring(next);
  };

  const handleCheckoutThrow = (d: DartResult) => {
    const cur = coRef.current;
    const before = cur.remaining;
    const nextRem = before - d.score;
    const hitDouble = d.ring === 'D' || d.ring === 'DB';
    const darts = [...cur.darts, d];
    let status: 'continue' | 'checkout' | 'bust' | 'exhausted' = 'continue';
    if (nextRem === 0) status = hitDouble ? 'checkout' : 'bust';
    else if (nextRem < 0 || nextRem === 1) status = 'bust';
    else if (darts.length >= 3) status = 'exhausted';

    if (status === 'continue') {
      setCo({ ...cur, remaining: nextRem, darts });
      return;
    }

    const success = status === 'checkout';
    const entry: CheckoutHistoryEntry = {
      target: cur.startRemaining,
      success,
      darts: darts.length,
      detail: success
        ? `Checked out in ${darts.length} dart${darts.length === 1 ? '' : 's'}`
        : status === 'bust' ? 'Bust' : 'No checkout in 3 darts',
    };
    setCo({
      ...cur,
      successes: cur.successes + (success ? 1 : 0),
      remaining: status === 'bust' ? before : nextRem,
      darts,
      history: [...cur.history, entry],
    });
    setPhase('between');
    if (success) audio.cheer(0.75);
    else if (status === 'bust') { audio.bust(); audio.ooh(0.35); } else audio.ooh(0.3);
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = 0;
      advanceCheckout();
    }, 850);
  };

  const handleThrow = (d: DartResult) => {
    if (phaseRef.current !== 'playing') return;
    if (tab === 'scoring') handleScoringThrow(d);
    else handleCheckoutThrow(d);
  };

  const selectTab = (next: LabTab) => {
    if (next === tab) return;
    clearTimer();
    setTab(next);
    setPhase('idle');
    setResult(null);
    setScoringDarts([]);
    setCo(initCheckout(0));
    setResetKey((k) => k + 1);
    audio.click();
  };

  const startScoring = () => {
    clearTimer();
    setResult(null);
    setScoringDarts([]);
    setResetKey((k) => k + 1);
    setPhase('playing');
    audio.click();
  };

  const startCheckout = () => {
    clearTimer();
    setResult(null);
    const targets = pickCheckouts();
    targetsRef.current = targets;
    setCo(initCheckout(targets[0]));
    setResetKey((k) => k + 1);
    setPhase('playing');
    audio.click();
  };

  const closeResult = () => setResult(null);

  // ---------------- derived: scoring ----------------
  const visits = Array.from({ length: 10 }, (_, v) => {
    const darts = scoringDarts.slice(v * 3, v * 3 + 3);
    return { darts, sum: darts.reduce((a, d) => a + d.score, 0), complete: darts.length === 3 };
  });
  const scTotal = scoringDarts.reduce((a, d) => a + d.score, 0);
  const liveAvg = scoringDarts.length ? (scTotal / scoringDarts.length) * 3 : 0;
  const scVisitIndex = Math.min(9, Math.floor(Math.min(scoringDarts.length, 30) / 3));
  const scDartsInVisit = scoringDarts.length >= 30 ? 3 : scoringDarts.length % 3;
  const completeVisits = visits.filter((v) => v.complete);
  const bestVisit = completeVisits.length ? Math.max(...completeVisits.map((v) => v.sum)) : 0;
  const sc180 = completeVisits.filter((v) => v.sum === 180).length;
  const sc140Plus = completeVisits.filter((v) => v.sum >= 140).length;
  const scT20 = scoringDarts.filter((d) => d.ring === 'T' && d.number === 20).length;
  const currentVisitDarts = visits[scVisitIndex].darts;

  // ---------------- derived: checkout ----------------
  const coAttempts = Math.max(1, targetsRef.current.length);
  const coDartsInVisit = co.darts.length;
  const coDartsLeft = Math.max(0, 3 - coDartsInVisit);
  const coRoute = phase === 'playing' ? bestRoute(co.remaining, coDartsLeft) : null;
  const coRouteText = phase === 'playing'
    ? (coRoute ? coRoute.targets.map((t) => t.label).join('  ·  ') : 'NO FINISH · SCORE')
    : '';
  const coGhost = (() => {
    if (phase !== 'playing' || !coRoute) return null;
    const label = coRoute.targets[0].label;
    const pt = targetPoint(label);
    return { x: pt.x, y: pt.y, label };
  })();

  const t20Point = targetPoint('T20');
  const labAccent = tab === 'scoring' ? '#ffc552' : '#5fe3ff';
  const labPressure = tab === 'scoring'
    ? 0.1
    : co.remaining <= 50 ? 0.32 : co.remaining <= 100 ? 0.24 : 0.18;
  const ghostTarget = tab === 'scoring'
    ? (phase === 'idle' || phase === 'playing' ? { x: t20Point.x, y: t20Point.y, label: 'T20' } : null)
    : coGhost;

  const overlayTopLeft = phase === 'idle'
    ? `${tab === 'scoring' ? 'SCORING LAB' : 'CHECKOUT LAB'} · READY`
    : phase === 'done'
      ? 'DRILL COMPLETE'
      : tab === 'scoring'
        ? `SCORING LAB · VISIT ${Math.min(10, scVisitIndex + 1)}/10`
        : `CHECKOUT LAB · ATTEMPT ${co.attemptIndex + 1}/${coAttempts}`;
  const overlayBottom = tab === 'scoring'
    ? `AIM T20 · VISIT ${Math.min(10, scVisitIndex + 1)} · ${scDartsInVisit}/3 DARTS`
    : phase === 'playing'
      ? `${co.remaining} LEFT · ${coRouteText}`
      : 'THREE DARTS TO CHECK OUT';

  return (
    <div className="practice-page" style={{ '--accent': labAccent } as CSSVars}>
      <div className="page-backdrop" style={{ backgroundImage: 'url(images/practice-lab.webp)' }} />
      <div className="page-backdrop-shade" />
      <div className="container page-inner">
        <header className="page-head">
          <div>
            <div className="eyebrow">PRACTICE LAB <ArrowRight size={12} /> NO PRESSURE, ALL REPETITION</div>
            <h1>SHARPEN YOUR <em>EDGE</em></h1>
            <p>Two focused drills, both scored live. Warm up, find your range and turn practice into trophies on the stage.</p>
          </div>
        </header>

        <div className="lab-tabs" role="tablist" aria-label="Practice drills">
          <button type="button" role="tab" aria-selected={tab === 'scoring'} className={`lab-tab ${tab === 'scoring' ? 'is-active' : ''}`} onClick={() => selectTab('scoring')}>
            <div className="lt-icon"><BarChart3 size={20} /></div>
            <div><b>SCORING LAB</b><span>10 visits · build your average · live heat map</span></div>
            <div className="lt-best"><span>BEST AVG</span><b>{profile.best.labAvg > 0 ? profile.best.labAvg.toFixed(2) : '—'}</b></div>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'checkout'} className={`lab-tab ${tab === 'checkout' ? 'is-active' : ''}`} onClick={() => selectTab('checkout')}>
            <div className="lt-icon"><Crosshair size={20} /></div>
            <div><b>CHECKOUT LAB</b><span>5 random finishes · 3 darts each · route hints</span></div>
            <div className="lt-best"><span>BEST DRILL</span><b>{profile.best.checkoutDrill} / 5</b></div>
          </button>
        </div>

        <div className="lab-layout">
          <section className="board-stage lab-board-stage">
            <div className="board-stage-bg" style={{ backgroundImage: 'url(images/practice-lab.webp)' }} />
            <div className="board-stage-shade" />
            <div className="board-stage-lights" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="board-wrap">
              <Dartboard3D
                ref={boardRef}
                enabled={phase === 'playing'}
                onThrow={handleThrow}
                resetKey={resetKey}
                composure={86}
                equipment={profile.loadout.equipment}
                pressure={labPressure}
                accent={labAccent}
                ghostTarget={ghostTarget}
                windowBonus={0.015}
                theme="pub"
              />
              <div className="board-overlay-top">
                <div className={`turn-pill ${phase === 'playing' ? 'is-you' : ''}`}>
                  <Target size={14} /> {overlayTopLeft}
                </div>
                <div className="dart-pips">
                  {[0, 1, 2].map((i) => {
                    const filled = tab === 'scoring'
                      ? i < scDartsInVisit
                      : phase === 'playing' && i < coDartsInVisit;
                    return <span key={i} className={filled ? 'is-used' : ''}>{i + 1}</span>;
                  })}
                  <small>DARTS</small>
                </div>
              </div>
              <div className="board-overlay-bottom">
                <div className="board-score-tag">
                  <span>{tab === 'scoring' ? 'SCORING LAB' : 'CHECKOUT LAB'}</span>
                  <b>{overlayBottom}</b>
                </div>
              </div>
            </div>
          </section>

          <aside className="lab-side">
            {tab === 'scoring' ? (
              <>
                <div className="lab-panel-head">
                  <div>
                    <div className="eyebrow">PRACTICE LAB · 10 VISITS</div>
                    <h3>SCORING LAB</h3>
                  </div>
                  <div className="lab-best-chip"><span>BEST AVG</span><b>{profile.best.labAvg > 0 ? profile.best.labAvg.toFixed(2) : '—'}</b></div>
                </div>

                {phase === 'idle' ? (
                  <div className="lab-intro">
                    <p>Ten visits. Three darts each. Score as heavily as you can and find out what your average really looks like under a little self-imposed pressure.</p>
                    <ul className="lab-rules">
                      <li><span>10 visits × 3 darts = 30 darts at the board.</span></li>
                      <li><span>Aim at treble 20 — every dart counts towards your score.</span></li>
                      <li><span>Your best visit and a live heat map show where the magic happened.</span></li>
                      <li><span>Your record is the best 10-visit average, saved on this device.</span></li>
                    </ul>
                    <button type="button" className="btn btn-primary btn-xl btn-block" onClick={startScoring} data-gp-default>
                      <Play size={18} fill="currentColor" /> START SCORING LAB
                    </button>
                    <div className="lab-hint"><Keyboard size={14} /> Hold to focus with the mouse or touch. Arrow keys + Space also work.</div>
                  </div>
                ) : (
                  <>
                    <div className="lab-stats-grid">
                      <div className="lab-stat lab-stat-big">
                        <span>LIVE AVERAGE</span>
                        <b>{liveAvg.toFixed(2)}</b>
                        <small>{scoringDarts.length} / 30 darts</small>
                      </div>
                      <div className="lab-stat"><span>VISIT</span><b>{Math.min(10, scVisitIndex + 1)}<small> / 10</small></b></div>
                      <div className="lab-stat"><span>BEST VISIT</span><b>{bestVisit || '—'}</b></div>
                      <div className="lab-stat"><span>T20 HITS</span><b>{scT20}</b></div>
                      <div className="lab-stat"><span>180s</span><b>{sc180}</b></div>
                      <div className="lab-stat"><span>140+</span><b>{sc140Plus}</b></div>
                    </div>

                    <div className="lab-current-visit">
                      <span>VISIT {Math.min(10, scVisitIndex + 1)} · DART {Math.min(3, scDartsInVisit + (phase === 'done' ? 0 : 1))}/3</span>
                      <div className="visit-darts">
                        {[0, 1, 2].map((i) => {
                          const d = currentVisitDarts[i];
                          return (
                            <div className={`vd ${d ? 'is-filled' : ''}`} key={i}>
                              {d ? <><b>{d.label}</b><span>{d.score}</span></> : <><b>—</b><span>{i + 1}</span></>}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <section className="heat-card">
                      <div className="sc-title">HEAT MAP <span>10 VISITS · 30 DARTS</span></div>
                      <div className="heat-legend">
                        <span><i style={{ background: 'rgba(255,255,255,.1)' }} /> quiet</span>
                        <span><i style={{ background: 'rgba(95,227,255,.6)' }} /> solid</span>
                        <span><i style={{ background: 'rgba(255,197,82,.8)' }} /> hot</span>
                        <span><i style={{ background: '#d6ff3f' }} /> on fire</span>
                      </div>
                      <div className="heat-grid">
                        {visits.map((v, vi) => (
                          <div className={`heat-row ${vi === scVisitIndex && phase === 'playing' ? 'is-current' : ''}`} key={vi}>
                            <span className="heat-visit">V{vi + 1}</span>
                            {[0, 1, 2].map((di) => {
                              const d = v.darts[di];
                              return (
                                <i key={di} className={`heat-cell ${d ? 'is-filled' : ''}`} style={heatStyle(d)}>
                                  {d ? d.score : '—'}
                                </i>
                              );
                            })}
                            <b className="heat-sum">{(v.complete || (v.darts.length > 0 && vi === scVisitIndex)) ? v.sum : ''}</b>
                          </div>
                        ))}
                      </div>
                    </section>

                    {phase === 'done' && (
                      <button type="button" className="btn btn-primary btn-lg btn-block" onClick={startScoring}>
                        <RotateCcw size={16} /> GO AGAIN
                      </button>
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                <div className="lab-panel-head">
                  <div>
                    <div className="eyebrow">PRACTICE LAB · 5 FINISHES</div>
                    <h3>CHECKOUT LAB</h3>
                  </div>
                  <div className="lab-best-chip"><span>BEST DRILL</span><b>{profile.best.checkoutDrill} / 5</b></div>
                </div>

                {phase === 'idle' ? (
                  <div className="lab-intro">
                    <p>Five random finishes, drawn from the toughest outs on tour. You get three darts at each. Hit the double and move on. The route hint is there if you need it — the pressure is real.</p>
                    <ul className="lab-rules">
                      <li><span>5 attempts, 3 darts each, random finishes between 2 and 170.</span></li>
                      <li><span>A clean double-out scores 1 point. Bust or run out of darts and you move on.</span></li>
                      <li><span>The checkout route updates after every dart.</span></li>
                      <li><span>Your record is the most finishes landed out of 5.</span></li>
                    </ul>
                    <button type="button" className="btn btn-primary btn-xl btn-block" onClick={startCheckout} data-gp-default>
                      <Play size={18} fill="currentColor" /> START CHECKOUT LAB
                    </button>
                    <div className="lab-hint"><Keyboard size={14} /> Hit the double to check out. 0 without a double, or 1 left, is a bust.</div>
                  </div>
                ) : (
                  <>
                    <section className="lab-checkout-card">
                      <div className="lcc-left">
                        <span>CHECKOUT</span>
                        <b>{phase === 'done' ? '—' : co.startRemaining}</b>
                        <small>ATTEMPT {Math.min(coAttempts, co.attemptIndex + 1)} OF {coAttempts}</small>
                      </div>
                      <div className="lcc-right">
                        <span>REMAINING</span>
                        <b className="lcc-remaining">{phase === 'done' ? '0' : co.remaining}</b>
                        <small>{co.successes} CHECKED OUT</small>
                      </div>
                    </section>

                    <section className="side-card lab-route-card">
                      <div className="sc-title">SUGGESTED ROUTE</div>
                      <p className="lab-route-text">
                        {phase === 'done' ? 'Drill complete.' : phase === 'between' ? 'Next finish coming up…' : (coRouteText || 'NO FINISH · SCORE')}
                      </p>
                      <div className="visit-darts">
                        {[0, 1, 2].map((i) => {
                          const d = co.darts[i];
                          return (
                            <div className={`vd ${d ? 'is-filled' : ''}`} key={i}>
                              {d ? <><b>{d.label}</b><span>{d.score}</span></> : <><b>—</b><span>{i + 1}</span></>}
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <section className="side-card">
                      <div className="sc-title">ATTEMPTS <span>{coAttempts} FINISHES</span></div>
                      <div className="co-attempt-list">
                        {Array.from({ length: coAttempts }, (_, i) => {
                          const h = co.history[i];
                          const active = i === co.attemptIndex && !h;
                          return (
                            <div className={`co-attempt ${h ? (h.success ? 'is-win' : 'is-fail') : active ? 'is-current' : ''}`} key={i}>
                              <span className="co-num">{h ? (h.success ? <Check size={14} strokeWidth={3} /> : '×') : i + 1}</span>
                              <div className="co-info">
                                <b>{h ? `${h.target} · ${h.detail}` : active ? `${co.startRemaining} · on the oche` : 'Waiting'}</b>
                                <small>{h ? `${h.darts} dart${h.darts === 1 ? '' : 's'}` : active ? `${co.darts.length}/3 darts` : 'Best of 3 darts'}</small>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {phase === 'done' && (
                      <button type="button" className="btn btn-primary btn-lg btn-block" onClick={startCheckout}>
                        <RotateCcw size={16} /> GO AGAIN
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </aside>
        </div>
      </div>

      {result && (
        <div className="modal-backdrop party-modal-backdrop" role="dialog" aria-modal="true" aria-label="Practice drill result">
          <div className="party-modal is-done">
            {result.isRecord && <Confetti count={40} />}
            <div className="pm-icon">{result.kind === 'scoring' ? <BarChart3 size={30} /> : <Trophy size={30} />}</div>
            <div className="eyebrow">{result.kind === 'scoring' ? 'SCORING LAB' : 'CHECKOUT LAB'} · COMPLETE</div>
            <h2>{result.isRecord ? 'NEW LAB RECORD!' : 'DRILL COMPLETE'}</h2>
            <div className="pm-result">
              <b>{result.display}</b>
              <span>{result.extra}</span>
            </div>
            <p className="pm-lead small">
              {result.isRecord
                ? 'Saved to this device as your new personal best.'
                : result.kind === 'scoring'
                  ? `Your best scoring average remains ${profile.best.labAvg.toFixed(2)}.`
                  : `Your best checkout drill remains ${profile.best.checkoutDrill} / 5.`}
            </p>
            <div className="pm-actions">
              <button type="button" className="btn btn-primary btn-xl btn-block" onClick={result.kind === 'scoring' ? startScoring : startCheckout}>
                <RotateCcw size={17} /> GO AGAIN
              </button>
              <button type="button" className="btn btn-dark btn-block" onClick={closeResult}>BACK TO LAB</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
