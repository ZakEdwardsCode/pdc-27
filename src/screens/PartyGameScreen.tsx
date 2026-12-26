import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowLeft, ArrowRight, Check, Play, RotateCcw, Target, Trophy,
} from 'lucide-react';
import type { DartResult, Profile } from '../types';
import {
  formatClockTime, formatPartyBest, getPartyBest, getPartyGame,
  type PartyGameId,
} from '../data/party';
import { targetPoint } from '../game/rules';
import { audio } from '../game/audio';
import { Dartboard3D } from '../components/Dartboard3D';
import { setNavSuppressed } from '../game/xbox';
import { Confetti } from '../components/Graphics';
import { PARTY_ICONS } from './PartyScreen';

type CSSVars = CSSProperties & Record<string, string | number>;
type Phase = 'intro' | 'playing' | 'done';

interface PartyGameScreenProps {
  game: PartyGameId;
  profile: Profile;
  onRecord: (game: PartyGameId, score: number) => void;
  onExit: () => void;
}

interface LogEntry {
  label: string;
  note: string;
  good: boolean;
}

interface PartyRuntime {
  dartsThrown: number;
  log: LogEntry[];
  clockIndex: number;
  clockHits: number;
  bobsIndex: number;
  bobsDarts: number;
  bobsScore: number;
  bobsVisitHits: number;
  huntDart: number;
  huntT20: number;
  huntVisitT20: number;
  hunt180: number;
}

interface GameResult {
  value: number;
  display: string;
  extra: string;
  isRecord: boolean;
}

const CLOCK_TARGETS: number[] = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];

function initRuntime(): PartyRuntime {
  return {
    dartsThrown: 0, log: [],
    clockIndex: 0, clockHits: 0,
    bobsIndex: 0, bobsDarts: 0, bobsScore: 27, bobsVisitHits: 0,
    huntDart: 0, huntT20: 0, huntVisitT20: 0, hunt180: 0,
  };
}

export function PartyGameScreen({ game, profile, onRecord, onExit }: PartyGameScreenProps) {
  const def = getPartyGame(game);
  const Icon = PARTY_ICONS[def.icon];
  const [phase, setPhaseState] = useState<Phase>('intro');
  const phaseRef = useRef<Phase>('intro');
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [rt, setRtState] = useState<PartyRuntime>(() => initRuntime());
  const rtRef = useRef(rt);
  rtRef.current = rt;
  const setRt = (next: PartyRuntime) => {
    rtRef.current = next;
    setRtState(next);
  };
  const [resetKey, setResetKey] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const startRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  // Reset everything when the selected game changes.
  useEffect(() => {
    finishedRef.current = false;
    startRef.current = null;
    setElapsed(0);
    setResult(null);
    setRt(initRuntime());
    setPhase('intro');
    setResetKey((k) => k + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);

  // Xbox mode: the pad throws while the challenge is live; menus work again on the cards.
  useEffect(() => {
    setNavSuppressed(phase === 'playing');
    return () => setNavSuppressed(false);
  }, [phase]);

  // Live timer for Around the Clock.
  useEffect(() => {
    if (phase !== 'playing' || game !== 'clock') return;
    const id = window.setInterval(() => {
      if (startRef.current !== null) {
        setElapsed((performance.now() - startRef.current) / 1000);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, game]);

  const startGame = () => {
    finishedRef.current = false;
    startRef.current = null;
    setElapsed(0);
    setResult(null);
    setRt(initRuntime());
    setResetKey((k) => k + 1);
    setPhase('playing');
    audio.click();
  };

  const finishGame = (value: number, display: string, extra: string) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const prev = getPartyBest(profile.best, game);
    const isRecord = prev === null || (game === 'clock' ? value < prev : value > prev);
    setPhase('done');
    setResult({ value, display, extra, isRecord });
    if (isRecord) {
      audio.fanfare(true);
      audio.cheer(1.2);
    } else {
      audio.cheer(0.75);
    }
    onRecord(game, value);
  };

  const onThrow = (d: DartResult) => {
    if (phaseRef.current !== 'playing') return;
    const now = performance.now();
    const cur = rtRef.current;
    let next: PartyRuntime = {
      ...cur,
      dartsThrown: cur.dartsThrown + 1,
      log: cur.log,
    };

    if (game === 'clock') {
      if (startRef.current === null) startRef.current = now;
      const target = CLOCK_TARGETS[Math.min(cur.clockIndex, CLOCK_TARGETS.length - 1)];
      const hit = target === 25
        ? d.ring === 'SB' || d.ring === 'DB'
        : d.ring !== 'MISS' && d.number === target;
      next.log = [{ label: d.label, note: hit ? 'HIT' : `NEED ${target === 25 ? 'BULL' : target}`, good: hit }, ...cur.log].slice(0, 6);
      if (hit) {
        next.clockIndex = cur.clockIndex + 1;
        next.clockHits = cur.clockHits + 1;
        if (next.clockIndex >= CLOCK_TARGETS.length) {
          const secs = Math.max(0.1, (now - (startRef.current ?? now)) / 1000);
          setRt(next);
          setElapsed(secs);
          finishGame(Number(secs.toFixed(1)), formatClockTime(secs), `${next.dartsThrown} darts · 21 targets`);
          return;
        }
      }
      setRt(next);
      return;
    }

    if (game === 'bobs27') {
      const n = cur.bobsIndex + 1;
      const hit = d.ring === 'D' && d.number === n;
      const delta = hit ? 2 * n : -2 * n;
      next.bobsScore = cur.bobsScore + delta;
      next.bobsDarts = cur.bobsDarts + 1;
      next.bobsVisitHits = cur.bobsVisitHits + (hit ? 1 : 0);
      next.log = [{ label: d.label, note: `D${n} · ${delta > 0 ? '+' : ''}${delta}`, good: hit }, ...cur.log].slice(0, 6);
      if (next.bobsDarts >= 3) {
        const nextIndex = cur.bobsIndex + 1;
        if (nextIndex >= 20) {
          setRt(next);
          finishGame(next.bobsScore, String(next.bobsScore), `${next.dartsThrown} darts · started on 27`);
          return;
        }
        next.bobsIndex = nextIndex;
        next.bobsDarts = 0;
        next.bobsVisitHits = 0;
      }
      setRt(next);
      return;
    }

    // 180 Hunt
    const isT20 = d.ring === 'T' && d.number === 20;
    const dartInVisit = (cur.huntDart % 3) + 1;
    next.huntDart = cur.huntDart + 1;
    next.huntT20 = cur.huntT20 + (isT20 ? 1 : 0);
    next.huntVisitT20 = cur.huntVisitT20 + (isT20 ? 1 : 0);
    let note = isT20 ? 'T20 · HIT' : 'MISSED T20';
    let good = isT20;
    if (dartInVisit === 3) {
      if (next.huntVisitT20 === 3) {
        next.hunt180 = cur.hunt180 + 1;
        note = '180!';
        good = true;
      }
      next.huntVisitT20 = 0;
    }
    next.log = [{ label: d.label, note, good }, ...cur.log].slice(0, 6);
    if (next.huntDart >= 27) {
      setRt(next);
      finishGame(next.huntT20, `${next.huntT20} T20s`, `${next.hunt180} × 180 · ${next.dartsThrown} darts`);
      return;
    }
    setRt(next);
  };

  // ---------------- derived display ----------------
  const clockTarget = CLOCK_TARGETS[Math.min(rt.clockIndex, CLOCK_TARGETS.length - 1)];
  const clockCleared = rt.clockIndex >= CLOCK_TARGETS.length;
  const clockTargetLabel = clockCleared ? 'DONE' : clockTarget === 25 ? 'BULL' : String(clockTarget);
  const bobsTarget = Math.min(20, rt.bobsIndex + 1);
  const huntVisit = Math.floor(rt.huntDart / 3); // 0..9 (9 = all done)

  const ghost = (() => {
    if (game === 'clock') {
      if (clockTarget === 25) return { x: 0, y: 0, label: 'BULL' };
      const pt = targetPoint(`S${clockTarget}`);
      return { x: pt.x, y: pt.y, label: String(clockTarget) };
    }
    if (game === 'bobs27') {
      const pt = targetPoint(`D${bobsTarget}`);
      return { x: pt.x, y: pt.y, label: `D${bobsTarget}` };
    }
    const pt = targetPoint('T20');
    return { x: pt.x, y: pt.y, label: 'T20' };
  })();

  const aimText = game === 'clock'
    ? (clockCleared ? 'CLOCK CLEARED' : `HIT ${clockTargetLabel}`)
    : game === 'bobs27' ? `AIM · D${bobsTarget}` : 'AIM · T20';

  const hudMini = game === 'clock'
    ? (clockCleared ? 'COMPLETE' : `TARGET ${clockTargetLabel}`)
    : game === 'bobs27' ? `D${bobsTarget} · SCORE ${rt.bobsScore}` : `VISIT ${Math.min(9, huntVisit + 1)}/9 · ${rt.huntT20} T20s`;

  const clockDisplay = phase === 'done' && result ? result.display : formatClockTime(elapsed);

  return (
    <div className="party-game-screen" style={{ '--accent': def.accent } as CSSVars}>
      <header className="match-topbar">
        <button type="button" className="mt-menu-btn" onClick={onExit} aria-label="Back to party hub">
          <ArrowLeft size={15} /> HUB
        </button>
        <div className="mt-event">
          <span className="live-dot" /> PUB &amp; PARTY HUB <i>·</i> {def.title.toUpperCase()}
        </div>
        <div className="mt-format">{def.tagline}</div>
      </header>

      <main className="party-game-main">
        <section className="board-stage party-board-stage">
          <div className="board-stage-bg" style={{ backgroundImage: 'url(images/party-pub.webp)' }} />
          <div className="board-stage-shade" />
          <div className="board-stage-lights" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="board-wrap">
            <Dartboard3D
              enabled={phase === 'playing'}
              onThrow={onThrow}
              resetKey={resetKey}
              composure={86}
              equipment={profile.loadout.equipment}
              pressure={game === 'clock' ? 0.08 : game === 'bobs27' ? 0.12 : 0.16}
              accent={def.accent}
              ghostTarget={phase === 'intro' ? null : ghost}
              windowBonus={0.015}
              theme="pub"
            />
            <div className="board-overlay-top">
              <div className={`turn-pill ${phase === 'playing' ? 'is-you' : ''}`}>
                <Target size={14} /> {phase === 'playing' ? aimText : def.title.toUpperCase()}
              </div>
              <div className="dart-pips">
                <span className={phase === 'playing' ? 'is-used' : ''}>{rt.dartsThrown}</span>
                <small>DARTS THROWN</small>
              </div>
            </div>
            <div className="board-overlay-bottom">
              <div className="board-score-tag">
                <span>{def.title.toUpperCase()}</span>
                <b>{hudMini}</b>
              </div>
            </div>
          </div>
        </section>

        <aside className="party-game-side">
          <div className="party-side-head">
            <div className="party-side-icon"><Icon size={22} /></div>
            <div>
              <div className="eyebrow">PUB &amp; PARTY HUB</div>
              <h3>{def.title}</h3>
            </div>
          </div>

          {game === 'clock' && (
            <>
              <section className="party-stat-card">
                <span>TIME {phase !== 'playing' && phase !== 'done' ? '· READY' : ''}</span>
                <b className="pstat-big">{clockDisplay}</b>
                <small>PERSONAL BEST · {formatPartyBest(profile.best, 'clock')}</small>
              </section>
              <section className="party-stat-card">
                <span>CURRENT TARGET</span>
                <div className="pstat-target">{clockTargetLabel}</div>
                <div className="pstat-line"><span>Targets cleared</span><b>{rt.clockIndex} / 21</b></div>
                <div className="progress-bar"><i style={{ width: `${(rt.clockIndex / CLOCK_TARGETS.length) * 100}%` }} /></div>
                <small>Any ring counts. Finish on the bull.</small>
              </section>
              <section className="side-card">
                <div className="sc-title">THE CLOCK</div>
                <div className="clock-grid">
                  {CLOCK_TARGETS.map((t, i) => (
                    <span key={t} className={i < rt.clockIndex ? 'is-done' : i === rt.clockIndex && !clockCleared ? 'is-current' : ''}>
                      {t === 25 ? 'B' : t}
                    </span>
                  ))}
                </div>
              </section>
            </>
          )}

          {game === 'bobs27' && (
            <>
              <section className="party-stat-card">
                <span>SCORE</span>
                <b className="pstat-big">{rt.bobsScore}</b>
                <small>PERSONAL BEST · {formatPartyBest(profile.best, 'bobs27')} · STARTED ON 27</small>
              </section>
              <section className="party-stat-card">
                <span>CURRENT DOUBLE</span>
                <div className="pstat-target">D{bobsTarget}</div>
                <div className="pstat-line"><span>Double {bobsTarget} of 20</span><b>{rt.bobsVisitHits} / {rt.bobsDarts} hit</b></div>
                <div className="dart-pips party-pips">
                  {[0, 1, 2].map((i) => <span key={i} className={i < rt.bobsDarts ? 'is-used' : i === rt.bobsDarts ? 'is-next' : ''}>{i + 1}</span>)}
                  <small>DART {Math.min(3, rt.bobsDarts + 1)}/3</small>
                </div>
                <small>Hit = +{2 * bobsTarget} · Miss = −{2 * bobsTarget}</small>
              </section>
              <section className="side-card">
                <div className="sc-title">DOUBLE RUN</div>
                <div className="clock-grid doubles-grid">
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                    <span key={n} className={n < bobsTarget || (n === bobsTarget && rt.bobsDarts >= 3 && rt.bobsIndex === 19) ? 'is-done' : n === bobsTarget ? 'is-current' : ''}>{n}</span>
                  ))}
                </div>
              </section>
            </>
          )}

          {game === 'hunt' && (
            <>
              <section className="party-stat-card">
                <span>TREBLE 20s HIT</span>
                <b className="pstat-big">{rt.huntT20}</b>
                <small>PERSONAL BEST · {formatPartyBest(profile.best, 'hunt')} · {rt.hunt180} × 180 SO FAR</small>
              </section>
              <section className="party-stat-card">
                <span>THE HUNT</span>
                <div className="pstat-target">T20</div>
                <div className="pstat-line"><span>Visit {Math.min(9, huntVisit + 1)} of 9</span><b>{Math.min(27, rt.huntDart)} / 27 darts</b></div>
                <div className="progress-bar"><i style={{ width: `${(Math.min(27, rt.huntDart) / 27) * 100}%` }} /></div>
                <small>3 darts per visit. Every dart at treble 20.</small>
              </section>
              <section className="side-card">
                <div className="sc-title">NINE VISITS</div>
                <div className="hunt-visits">
                  {Array.from({ length: 9 }, (_, i) => (
                    <span key={i} className={rt.huntDart >= (i + 1) * 3 ? 'is-done' : huntVisit === i ? 'is-current' : ''}>
                      {rt.huntDart >= (i + 1) * 3 ? <Check size={13} /> : i + 1}
                    </span>
                  ))}
                </div>
              </section>
            </>
          )}

          <section className="side-card side-commentary">
            <div className="sc-title">LAST DARTS</div>
            {rt.log.length === 0 ? (
              <p className="comm-live">{def.rules[0]}</p>
            ) : (
              <ul className="party-log">
                {rt.log.map((l, i) => (
                  <li key={`${i}-${l.label}-${l.note}`} className={l.good ? 'is-good' : ''}>
                    <b>{l.label}</b><span>{l.note}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </main>

      {/* ---------------- INTRO ---------------- */}
      {phase === 'intro' && (
        <div className="modal-backdrop party-modal-backdrop" role="dialog" aria-modal="true" aria-label={`${def.title} rules`}>
          <div className="party-modal">
            <div className="pm-icon"><Icon size={30} /></div>
            <div className="eyebrow">PUB &amp; PARTY HUB · {def.tagline}</div>
            <h2>{def.title}</h2>
            <p className="pm-lead">{def.intro}</p>
            <ul className="pm-rules">
              {def.rules.map((rule) => <li key={rule}><span>{rule}</span></li>)}
            </ul>
            <div className="pm-best">
              <span>YOUR PERSONAL BEST</span>
              <b>{formatPartyBest(profile.best, game)}</b>
              <small>{def.bestUnit}</small>
            </div>
            <div className="pm-actions">
              <button type="button" className="btn btn-primary btn-xl btn-block" onClick={startGame} data-gp-default>
                <Play size={18} fill="currentColor" /> START CHALLENGE
              </button>
              <button type="button" className="btn btn-ghost btn-block" onClick={onExit} data-gp-back>BACK TO HUB</button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- RESULT ---------------- */}
      {phase === 'done' && result && (
        <div className="modal-backdrop party-modal-backdrop" role="dialog" aria-modal="true" aria-label={`${def.title} result`}>
          <div className="party-modal is-done">
            {result.isRecord && <Confetti count={46} />}
            <div className="pm-icon"><Trophy size={30} /></div>
            <div className="eyebrow">{def.title.toUpperCase()} · COMPLETE</div>
            <h2>{result.isRecord ? 'NEW PERSONAL BEST!' : 'CHALLENGE COMPLETE'}</h2>
            <div className="pm-result">
              <b>{result.display}</b>
              <span>{result.extra}</span>
            </div>
            <p className="pm-lead small">
              {result.isRecord
                ? `Saved to this device as your new ${def.bestLabel} record.`
                : `Your best remains ${formatPartyBest(profile.best, game)}. Go again and chase it down.`}
            </p>
            <div className="pm-actions">
              <button type="button" className="btn btn-primary btn-xl btn-block" onClick={startGame} data-gp-default>
                <RotateCcw size={17} /> PLAY AGAIN
              </button>
              <button type="button" className="btn btn-dark btn-block" onClick={onExit} data-gp-back>
                BACK TO HUB <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
