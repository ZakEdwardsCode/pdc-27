import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight, Check, Crosshair, Heart, Pause, Play, RotateCcw, Trophy, X,
} from 'lucide-react';
import type {
  DartResult, MatchConfig, MatchOutcome, MatchState, Player, Profile, Side,
} from '../types';
import {
  applyMatchDart, buildAiVisitPlan, createMatchState, nextAiTargetLabel, startNextLeg,
  type ApplyResult,
} from '../game/engine';
import {
  bestRoute, clamp, formatRoute, sideSummary, targetPoint,
} from '../game/rules';
import { getEquipmentMods, getVenue } from '../data/equipment';
import { audio } from '../game/audio';
import { resetXboxFocus, setNavSuppressed, useXbox } from '../game/xbox';
import { resolveMatchPlayers } from '../game/setup';
import { Dartboard3D, type DartboardHandle } from '../components/Dartboard3D';
import { Avatar } from '../components/Avatar';
import { Confetti, NationBadge } from '../components/Graphics';

type CSSVars = CSSProperties & Record<string, string | number>;

interface MatchScreenProps {
  config: MatchConfig;
  profile: Profile;
  onRecord: (outcome: MatchOutcome) => void;
  onExit: (to: 'home' | 'exhibition' | 'career') => void;
}

interface BannerState {
  id: number;
  title: string;
  subtitle: string;
  kicker: string;
  kind: '180' | 'leg' | 'nine';
}

const shortName = (player: Player) => player.name.split(' ').slice(-1)[0];

export function MatchScreen({ config, profile, onRecord, onExit }: MatchScreenProps) {
  const { p1, p2 } = useMemo(() => resolveMatchPlayers(config, profile), [config]);
  const p1Ref = useRef(p1);
  const p2Ref = useRef(p2);
  p1Ref.current = p1;
  p2Ref.current = p2;
  const venue = getVenue(config.venueId);
  const equipment = profile.loadout.equipment;
  const eqMods = getEquipmentMods(equipment);
  void eqMods;

  const [state, setState] = useState<MatchState>(() => createMatchState(
    { id: p1.id, name: p1.name, nickname: p1.nickname },
    { id: p2.id, name: p2.name, nickname: p2.nickname },
    config.startScore, config.setsToWin, config.legsToWin,
  ));
  const stateRef = useRef(state);
  const commit = (next: MatchState) => {
    stateRef.current = next;
    setState(next);
  };

  const [enabled, setEnabledState] = useState(false);
  const enabledRef = useRef(false);
  const setEnabled = (v: boolean) => {
    enabledRef.current = v;
    setEnabledState(v);
  };

  const [resetKey, setResetKey] = useState(0);
  const [ghost, setGhost] = useState<{ x: number; y: number; label: string } | null>(null);
  const [heartRate, setHeartRate] = useState(102);
  const [commentary, setCommentary] = useState(`First to the oche: ${p1.name}.`);
  const [log, setLog] = useState<string[]>([]);
  const [banner, setBanner] = useState<BannerState | null>(null);
  const [results, setResults] = useState<MatchOutcome | null>(null);
  const [paused, setPaused] = useState(false);
  const xbox = useXbox();

  const boardRef = useRef<DartboardHandle>(null);
  const timersRef = useRef<number[]>([]);
  const bannerTimer = useRef(0);
  const runToken = useRef(0);
  const recordedRef = useRef(false);
  const bannerSeq = useRef(0);

  const wait = (ms: number) => new Promise<void>((resolve) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      resolve();
    }, ms);
    timersRef.current.push(id);
  });

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const pushLog = (text: string) => {
    setLog((prev) => [text, ...prev].slice(0, 5));
  };

  const say = (text: string, addToLog = true) => {
    setCommentary(text);
    if (addToLog) pushLog(text);
  };

  const showBanner = (b: Omit<BannerState, 'id'>, autoHideMs?: number) => {
    bannerSeq.current += 1;
    const next = { ...b, id: bannerSeq.current };
    window.clearTimeout(bannerTimer.current);
    setBanner(next);
    if (autoHideMs) {
      bannerTimer.current = window.setTimeout(() => {
        setBanner((cur) => (cur && cur.id === next.id ? null : cur));
      }, autoHideMs);
    }
  };

  const updateHint = (s: MatchState) => {
    if (s.phase === 'throw' && s.current === 'p1') {
      const left = 3 - s.visit.darts.length;
      const route = bestRoute(s.visit.remaining, left);
      if (route) {
        const pt = targetPoint(route.targets[0].label);
        setGhost({ x: pt.x, y: pt.y, label: route.targets[0].label });
      } else {
        setGhost(null);
      }
    } else {
      setGhost(null);
    }
  };

  const buildOutcome = (s: MatchState): MatchOutcome => ({
    config,
    won: s.matchWinner === 'p1',
    p1Name: p1Ref.current.name,
    p2Name: p2Ref.current.name,
    p1Sets: s.p1.sets,
    p2Sets: s.p2.sets,
    p1: sideSummary(s.p1),
    p2: sideSummary(s.p2),
    nineDarterByP1: s.p1.nineDarter,
  });

  const showResults = (s: MatchState) => {
    setEnabled(false);
    setGhost(null);
    setBanner(null);
    window.clearTimeout(bannerTimer.current);
    const out = buildOutcome(s);
    recordedRef.current = false;
    setResults(out);
    if (out.won) {
      audio.fanfare(true);
      audio.cheer(1.6);
    } else {
      audio.ooh(1);
      audio.fanfare(false);
    }
  };

  const handleOutcome = (outcome: ApplyResult, side: Side, result: DartResult) => {
    const name = side === 'p1' ? p1Ref.current.name : p2Ref.current.name;
    const st = outcome.state;
    const sideState = st[side];
    const score = result.score;
    const evTypes = new Set(outcome.events.map((e) => e.type));

    if (outcome.bust) {
      say(`${name} busts! The score goes back to ${st.visit.startScore}.`);
      audio.bust();
      audio.ooh(0.45);
      return;
    }

    if (outcome.legWon) {
      const nineNow = sideState.legDarts === 9;
      const checkout = sideState.highestCheckout;
      if (nineNow) {
        showBanner({ kicker: 'PERFECT LEG', title: 'NINE-DARTER!', subtitle: `${name} · nine darts · +500 coins`, kind: 'nine' }, 2400);
        say(`NINE DARTS! ${name} writes a perfect leg into the history books!`);
        audio.cheer(1.9);
        return;
      }
      const title = outcome.setWon ? 'SET WON!' : 'LEG WON!';
      showBanner({
        kicker: outcome.setWon ? `SET ${sideState.sets} SEALED` : 'LEG COMPLETE',
        title,
        subtitle: `${name}${checkout >= 100 ? ` · ${checkout} checkout` : ''}`,
        kind: 'leg',
      });
      say(
        checkout >= 100
          ? `${name} takes out ${checkout} to win the ${outcome.setWon ? 'set' : 'leg'}!`
          : `${name} checks out to win the ${outcome.setWon ? 'set' : 'leg'}.`,
      );
      audio.cheer(outcome.setWon ? 1.5 : 1.05);
      return;
    }

    if (evTypes.has('180')) {
      showBanner({
        kicker: 'MAXIMUM',
        title: 'ONE HUNDRED AND EIGHTY!',
        subtitle: `${name} · maximum number ${sideState.count180}`,
        kind: '180',
      }, 1500);
      say(`ONE HUNDRED AND EIGHTY! ${name} brings the house down.`);
      audio.cheer(1.4);
    } else if (evTypes.has('140')) {
      say(`${name} slams in ${outcome.visitPoints}!`);
      audio.cheer(0.5);
    } else if (evTypes.has('100')) {
      say(`A ton-plus from ${name}: ${outcome.visitPoints}!`);
      audio.cheer(0.32);
    } else if (score === 0) {
      say(`${name} misses the board.`);
      audio.ooh(0.32);
    } else if (side === 'p2') {
      setCommentary(`${name}: ${result.label} for ${score}.`);
    }
  };

  // ------- turn flow ---------------------------------------------------------

  const runAiTurn = async (startState: MatchState, token: number): Promise<void> => {
    if (token !== runToken.current) return;
    setEnabled(false);
    await wait(850);
    if (token !== runToken.current) return;
    let s = startState;
    setCommentary(`${p2Ref.current.name} steps up to the oche.`);
    const plan = buildAiVisitPlan(s.visit, p2Ref.current, config.difficulty);
    for (const dart of plan) {
      if (token !== runToken.current) return;
      if (s.phase !== 'throw' || s.current !== 'p2') break;
      boardRef.current?.addDart(dart.result);
      await wait(370);
      if (token !== runToken.current) return;
      const outcome = applyMatchDart(s, 'p2', dart.result, dart.meta);
      s = outcome.state;
      commit(s);
      updateHint(s);
      handleOutcome(outcome, 'p2', dart.result);

      if (outcome.matchWon) {
        await wait(1100);
        if (token !== runToken.current) return;
        showResults(stateRef.current);
        return;
      }
      if (outcome.legWon) {
        await finishLegFlow(outcome.setWon, token);
        return;
      }
      await wait(outcome.bust ? 480 : 300);
    }
    if (token !== runToken.current) return;
    if (s.phase === 'throw' && s.current === 'p1') {
      await wait(420);
      if (token !== runToken.current) return;
      updateHint(stateRef.current);
      setCommentary(`${p1Ref.current.name} to throw.`);
      setEnabled(true);
    }
  };

  const finishLegFlow = async (setWon: boolean, token: number): Promise<void> => {
    setEnabled(false);
    await wait(setWon ? 2000 : 1550);
    if (token !== runToken.current) return;
    const ns = startNextLeg(stateRef.current);
    commit(ns);
    boardRef.current?.clear();
    setResetKey((k) => k + 1);
    updateHint(ns);
    setBanner(null);
    await wait(700);
    if (token !== runToken.current) return;
    if (ns.current === 'p1') {
      setCommentary(`${p1Ref.current.name} to throw.`);
      setEnabled(true);
    } else {
      await runAiTurn(ns, token);
    }
  };

  const handleUserDart = async (result: DartResult, token: number): Promise<void> => {
    const s0 = stateRef.current;
    if (s0.phase !== 'throw' || s0.current !== 'p1') return;
    const outcome = applyMatchDart(s0, 'p1', result);
    const s = outcome.state;
    commit(s);
    updateHint(s);
    handleOutcome(outcome, 'p1', result);

    if (outcome.matchWon) {
      await wait(1100);
      if (token !== runToken.current) return;
      showResults(stateRef.current);
      return;
    }
    if (outcome.legWon) {
      await finishLegFlow(outcome.setWon, token);
      return;
    }
    if (s.phase === 'throw' && s.current === 'p2') {
      await wait(560);
      if (token !== runToken.current) return;
      await runAiTurn(stateRef.current, token);
      return;
    }
    await wait(470);
    if (token !== runToken.current) return;
    updateHint(stateRef.current);
    setEnabled(true);
  };

  const onUserThrow = (result: DartResult) => {
    if (!enabledRef.current || paused || results) return;
    const s = stateRef.current;
    if (s.phase !== 'throw' || s.current !== 'p1') return;
    setEnabled(false);
    const token = runToken.current;
    void handleUserDart(result, token);
  };

  const beginMatch = () => {
    runToken.current += 1;
    const token = runToken.current;
    clearTimers();
    window.clearTimeout(bannerTimer.current);
    setEnabled(false);
    setResults(null);
    setPaused(false);
    setBanner(null);
    setGhost(null);
    setLog([]);
    recordedRef.current = false;
    setHeartRate(102);
    const s = createMatchState(
      { id: p1Ref.current.id, name: p1Ref.current.name, nickname: p1Ref.current.nickname },
      { id: p2Ref.current.id, name: p2Ref.current.name, nickname: p2Ref.current.nickname },
      config.startScore, config.setsToWin, config.legsToWin,
    );
    commit(s);
    boardRef.current?.clear();
    setResetKey((k) => k + 1);
    setCommentary(`First to the oche: ${p1Ref.current.name}.`);
    if (s.current === 'p1') {
      void wait(750).then(() => {
        if (token !== runToken.current) return;
        updateHint(stateRef.current);
        setEnabled(true);
      });
    } else {
      void runAiTurn(s, token);
    }
  };

  useEffect(() => {
    beginMatch();
    return () => {
      runToken.current += 1;
      clearTimers();
      window.clearTimeout(bannerTimer.current);
      audio.stopWalkOn();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------- pause / results ---------------------------------------------------

  const pauseMatch = () => {
    if (results) return;
    setPaused(true);
    runToken.current += 1;
    clearTimers();
    window.clearTimeout(bannerTimer.current);
    setEnabled(false);
  };

  const resumeMatch = () => {
    setPaused(false);
    setBanner((prev) => (prev && prev.kind === '180' ? null : prev));
    const token = runToken.current + 1;
    runToken.current = token;
    const s = stateRef.current;
    if (s.phase === 'leg_over') {
      void finishLegFlow(s.setJustWon, token);
      return;
    }
    if (s.phase === 'match_over') {
      showResults(s);
      return;
    }
    if (s.current === 'p1') {
      updateHint(s);
      void wait(420).then(() => {
        if (token !== runToken.current) return;
        setCommentary(`${p1Ref.current.name} to throw.`);
        setEnabled(true);
      });
    } else {
      void runAiTurn(s, token);
    }
  };

  const abandonMatch = () => {
    runToken.current += 1;
    clearTimers();
    audio.stopWalkOn();
    onExit(config.mode === 'career' ? 'career' : 'exhibition');
  };

  const handleResultAction = (action: 'rematch' | 'exhibition' | 'home' | 'career') => {
    if (results && !recordedRef.current) {
      recordedRef.current = true;
      onRecord(results);
    }
    if (action === 'rematch') {
      beginMatch();
      return;
    }
    onExit(action === 'career' ? 'career' : action);
  };

  // ------- Xbox / controller ---------------------------------------------------
  // While the oche is live the pad belongs to the board; in the pause and result
  // cards it drives the menu. Start or B pauses and resumes.
  useEffect(() => {
    setNavSuppressed(!paused && !results);
    return () => setNavSuppressed(false);
  }, [paused, results]);

  useEffect(() => {
    if (xbox.mode && (paused || results)) resetXboxFocus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, results, xbox.mode]);

  useEffect(() => {
    const onPadMenu = () => {
      if (results) return;
      if (paused) resumeMatch();
      else pauseMatch();
    };
    window.addEventListener('xbox-start', onPadMenu);
    window.addEventListener('xbox-back', onPadMenu);
    return () => {
      window.removeEventListener('xbox-start', onPadMenu);
      window.removeEventListener('xbox-back', onPadMenu);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, results]);

  // ------- derived display ---------------------------------------------------

  const s1 = sideSummary(state.p1);
  const s2 = sideSummary(state.p2);
  const activeTurn: Side | null = state.phase === 'throw' ? state.current : null;
  const activePlayer = activeTurn === 'p1' ? p1 : activeTurn === 'p2' ? p2 : null;
  const activeVisit = state.visit;
  const hintRoute = activeTurn === 'p1'
    ? formatRoute(activeVisit.remaining, 3 - activeVisit.darts.length)
    : activeTurn === 'p2'
      ? `AI · ${nextAiTargetLabel(activeVisit.remaining, 3 - activeVisit.darts.length)}`
      : '';
  const dartsLeftNow = 3 - activeVisit.darts.length;

  // Human-pressure estimate for heart rate and reticle sway.
  const pressure = (() => {
    if (results || state.phase === 'match_over') return 0;
    let p = 0.08;
    if (state.current === 'p1' && state.phase === 'throw') {
      if (state.visit.remaining <= 170) p += 0.26;
      if (state.visit.remaining <= 60) p += 0.14;
      if (state.visit.darts.length > 0) p += 0.07 * state.visit.darts.length;
      if (state.p2.score <= 170) p += 0.12;
    } else {
      if (state.p1.score <= 170) p += 0.22;
      p += 0.08;
    }
    if (state.p1.sets === config.setsToWin - 1 && state.p2.sets === config.setsToWin - 1) p += 0.16;
    if (state.legNumber >= 3) p += 0.12;
    return clamp(p, 0, 1);
  })();

  const setNumber = Math.min(config.setsToWin, state.p1.sets + state.p2.sets + 1);
  const stageTheme = config.venueId === 'crown' ? 'pub' : 'stage';
  const resultTitle = results
    ? config.mode === 'career' && results.won && config.roundName === 'World Final'
      ? 'WORLD CHAMPION'
      : results.won
        ? config.mode === 'career' ? 'INTO THE NEXT ROUND' : 'YOU WIN'
        : config.mode === 'career' ? 'KNOCKED OUT' : 'DEFEATED'
    : '';

  return (
    <div className={`match-screen ${results ? 'has-results' : ''}`} style={{ '--p1-accent': p1.accent, '--p2-accent': p2.accent } as CSSVars}>
      <header className="match-topbar">
        <button type="button" className="mt-menu-btn" onClick={pauseMatch} aria-label="Pause menu">
          <Pause size={15} /> MENU
        </button>
        <div className="mt-event">
          <span className="live-dot" /> {venue.name.toUpperCase()} <i>·</i> {config.eventName.toUpperCase()} <i>·</i> {config.roundName.toUpperCase()}
        </div>
        <div className="mt-format">FIRST TO {config.setsToWin} SET{config.setsToWin > 1 ? 'S' : ''} · 3 LEGS PER SET · {config.startScore} DOUBLE-OUT</div>
      </header>

      {/* ---------------- SCOREBOARD ---------------- */}
      <section className="scoreboard" aria-label="Scoreboard">
        <div className={`sb-side sb-p1 ${activeTurn === 'p1' ? 'is-active' : ''}`} style={{ '--accent': p1.accent } as CSSVars}>
          <div className="sb-avatar"><Avatar appearance={p1.appearance} accent={p1.accent} alt="" /></div>
          <div className="sb-id">
            <span className="sb-role">YOU · PLAYER 1</span>
            <div className="sb-name-row">
              <strong>{p1.name}</strong>
              <em>“{p1.nickname}”</em>
            </div>
            <div className="sb-meta">
              <NationBadge nation={p1.nation} />
              <span>AVG {s1.avg.toFixed(2)}</span>
              <span>CO {s1.dartsThrown ? `${s1.checkoutPct.toFixed(0)}%` : '—'}</span>
              <span>180s {s1.count180}</span>
            </div>
          </div>
          <div className="sb-legs">
            <div className="leg-dots">{[0, 1, 2].map((i) => <i key={i} className={i < state.p1.legs ? 'on' : ''} />)}</div>
            <span>LEGS</span>
          </div>
          <div className="sb-sets"><b>{state.p1.sets}</b><span>SETS</span></div>
          <div className="sb-remaining"><b>{String(state.p1.score).padStart(3, '0')}</b><span>REMAINING</span></div>
        </div>

        <div className="sb-center">
          <div className="sb-center-kicker">SET {setNumber}</div>
          <div className="sb-center-score"><span>{state.p1.sets}</span><em>:</em><span>{state.p2.sets}</span></div>
          <div className="sb-center-leg">LEG {state.legNumber}</div>
          <div className={`sb-turn-chip ${activeTurn === 'p1' ? 'is-you' : ''}`}>
            {activeTurn === 'p1' ? 'YOUR THROW' : activeTurn === 'p2' ? `${shortName(p2).toUpperCase()} THROWING` : state.phase === 'match_over' ? 'MATCH OVER' : 'LEG COMPLETE'}
          </div>
        </div>

        <div className={`sb-side sb-p2 ${activeTurn === 'p2' ? 'is-active' : ''}`} style={{ '--accent': p2.accent } as CSSVars}>
          <div className="sb-remaining"><b>{String(state.p2.score).padStart(3, '0')}</b><span>REMAINING</span></div>
          <div className="sb-sets"><b>{state.p2.sets}</b><span>SETS</span></div>
          <div className="sb-legs">
            <div className="leg-dots">{[0, 1, 2].map((i) => <i key={i} className={i < state.p2.legs ? 'on' : ''} />)}</div>
            <span>LEGS</span>
          </div>
          <div className="sb-id sb-id-right">
            <span className="sb-role">PLAYER 2 · AI</span>
            <div className="sb-name-row">
              <strong>{p2.name}</strong>
              <em>“{p2.nickname}”</em>
            </div>
            <div className="sb-meta">
              <span>180s {s2.count180}</span>
              <span>CO {s2.dartsThrown ? `${s2.checkoutPct.toFixed(0)}%` : '—'}</span>
              <span>AVG {s2.avg.toFixed(2)}</span>
              <NationBadge nation={p2.nation} />
            </div>
          </div>
          <div className="sb-avatar"><Avatar appearance={p2.appearance} accent={p2.accent} alt="" /></div>
        </div>
      </section>

      {/* ---------------- MAIN ---------------- */}
      <main className="match-main">
        <section className="board-stage" style={{ '--accent': activePlayer?.accent ?? p1.accent } as CSSVars}>
          <div className="board-stage-bg" style={{ backgroundImage: `url(${venue.image})` }} />
          <div className="board-stage-shade" />
          <div className="board-stage-lights" aria-hidden="true"><i /><i /><i /><i /></div>

          <div className="board-wrap">
            <Dartboard3D
              ref={boardRef}
              enabled={enabled && !paused && !results}
              onThrow={onUserThrow}
              resetKey={resetKey}
              composure={p1.composure}
              equipment={equipment}
              pressure={pressure}
              accent={p1.accent}
              ghostTarget={ghost}
              windowBonus={p1.windowBonus ?? 0}
              theme={stageTheme}
              onHeartRate={setHeartRate}
            />
            <div className="board-overlay-top">
              <div className={`turn-pill ${activeTurn === 'p1' ? 'is-you' : activeTurn === 'p2' ? 'is-ai' : ''}`}>
                {activeTurn === 'p1' ? <><Crosshair size={14} /> YOUR THROW</> : activeTurn === 'p2' ? <><span className="live-dot" /> {p2.name.toUpperCase()} AT THE OCHE</> : state.phase === 'match_over' ? 'MATCH OVER' : 'LEG COMPLETE'}
              </div>
              <div className="dart-pips" aria-label={`Dart ${Math.min(3, activeVisit.darts.length + 1)} of 3`}>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={i < activeVisit.darts.length ? 'is-used' : i === activeVisit.darts.length && state.phase === 'throw' ? 'is-next' : ''}>{i + 1}</span>
                ))}
                <small>DART {Math.min(3, activeVisit.darts.length + 1)}/3</small>
              </div>
            </div>
            <div className="board-overlay-bottom">
              <div className="board-score-tag">
                <span>{activePlayer ? `${activePlayer.name.toUpperCase()} · ${activeVisit.remaining} LEFT` : `${state.p1.name.toUpperCase()} vs ${state.p2.name.toUpperCase()}`}</span>
                {activeTurn === 'p1' && ghost && <b>TARGET · {ghost.label}</b>}
              </div>
            </div>
          </div>

          {banner && (
            <div className={`match-banner banner-${banner.kind}`} key={banner.id} aria-live="assertive">
              {(banner.kind === '180' || banner.kind === 'nine') && <Confetti count={banner.kind === 'nine' ? 70 : 36} />}
              <div className="mb-card">
                <div className="mb-kicker">{banner.kicker}</div>
                <h2>{banner.title}</h2>
                <p>{banner.subtitle}</p>
              </div>
            </div>
          )}
        </section>

        <aside className="match-side">
          <div className="side-head">
            <div>
              <div className="eyebrow">MATCH CENTRE</div>
              <h3>{venue.name}</h3>
            </div>
            <div className="hr-chip"><Heart size={14} /> <b>{heartRate}</b> <span>BPM</span></div>
          </div>

          <section className="side-card at-oche-card">
            <div className="sc-title">AT THE OCHE</div>
            <div className="at-oche-row">
              {activePlayer ? (
                <>
                  <div className="mini-avatar"><Avatar appearance={activePlayer.appearance} accent={activePlayer.accent} alt="" /></div>
                  <div className="at-oche-id">
                    <strong>{activePlayer.name}</strong>
                    <span>{activeTurn === 'p1' ? `You · ${activePlayer.nickname}` : `${activePlayer.nickname} · ${config.difficulty === 'elite' ? 'Elite AI' : 'Pro AI'}`}</span>
                  </div>
                </>
              ) : (
                <div className="at-oche-id">
                  <strong>{state.legWinner === 'p1' ? p1.name : state.legWinner === 'p2' ? p2.name : 'Next leg'}</strong>
                  <span>{state.phase === 'match_over' ? 'Match complete' : 'Leg complete'}</span>
                </div>
              )}
              <div className="oche-rem">
                <b>{activeTurn ? activeVisit.remaining : state.visit.remaining}</b>
                <span>{activeTurn ? 'LEFT' : 'LAST'}</span>
              </div>
            </div>
            <div className="visit-darts">
              {[0, 1, 2].map((i) => {
                const d = activeVisit.darts[i];
                return (
                  <div className={`vd ${d ? 'is-filled' : ''}`} key={i}>
                    {d ? <><b>{d.label}</b><span>{d.score}</span></> : <><b>—</b><span>{i + 1}</span></>}
                  </div>
                );
              })}
            </div>
            <div className="checkout-line">
              <span>{activeTurn === 'p2' ? 'AI TARGET' : activeTurn === 'p1' && activeVisit.remaining <= 170 ? `CHECKOUT · ${dartsLeftNow} DART${dartsLeftNow === 1 ? '' : 'S'}` : 'CHECKOUT ROUTE'}</span>
              <b>
                {activeTurn === 'p1'
                  ? (hintRoute || (activeVisit.remaining <= 170 ? 'No clean finish — set up a double' : `${activeVisit.remaining} left — score to set up`))
                  : activeTurn === 'p2'
                    ? hintRoute.replace('AI · ', '')
                    : '—'}
              </b>
            </div>
          </section>

          <section className="side-card">
            <div className="sc-title">MATCH STATS</div>
            <div className="stat-compare">
              <div className="sc-row sc-head">
                <span>{shortName(p1).toUpperCase()}</span><em>LIVE</em><span>{shortName(p2).toUpperCase()}</span>
              </div>
              <div className="sc-row"><span className={s1.avg >= s2.avg && s1.avg > 0 ? 'is-better' : ''}>{s1.avg.toFixed(2)}</span><em>3-DART AVG</em><span className={s2.avg > s1.avg ? 'is-better' : ''}>{s2.avg.toFixed(2)}</span></div>
              <div className="sc-row"><span className={s1.checkoutPct >= s2.checkoutPct && s1.checkoutPct > 0 ? 'is-better' : ''}>{s1.dartsThrown ? `${s1.checkoutPct.toFixed(1)}%` : '—'}</span><em>CHECKOUT</em><span className={s2.checkoutPct > s1.checkoutPct ? 'is-better' : ''}>{s2.dartsThrown ? `${s2.checkoutPct.toFixed(1)}%` : '—'}</span></div>
              <div className="sc-row"><span className={s1.count180 >= s2.count180 && s1.count180 > 0 ? 'is-better' : ''}>{s1.count180}</span><em>180s</em><span className={s2.count180 > s1.count180 ? 'is-better' : ''}>{s2.count180}</span></div>
              <div className="sc-row"><span className={s1.count140 >= s2.count140 && s1.count140 > 0 ? 'is-better' : ''}>{s1.count140}</span><em>140+</em><span className={s2.count140 > s1.count140 ? 'is-better' : ''}>{s2.count140}</span></div>
              <div className="sc-row"><span className={s1.bestVisit >= s2.bestVisit && s1.bestVisit > 0 ? 'is-better' : ''}>{s1.bestVisit || '—'}</span><em>BEST VISIT</em><span className={s2.bestVisit > s1.bestVisit ? 'is-better' : ''}>{s2.bestVisit || '—'}</span></div>
              <div className="sc-row"><span className={s1.highestCheckout >= s2.highestCheckout && s1.highestCheckout > 0 ? 'is-better' : ''}>{s1.highestCheckout || '—'}</span><em>HIGH CO</em><span className={s2.highestCheckout > s1.highestCheckout ? 'is-better' : ''}>{s2.highestCheckout || '—'}</span></div>
            </div>
          </section>

          <section className="side-card side-commentary">
            <div className="sc-title">COMMENTARY</div>
            <p className="comm-live">{commentary}</p>
            {log.length > 1 && (
              <ul className="comm-log">
                {log.slice(1, 4).map((line, i) => <li key={`${i}-${line}`}>{line}</li>)}
              </ul>
            )}
          </section>

          <div className={`side-controls ${xbox.mode ? 'is-pad' : ''}`}>
            <Crosshair size={13} /> <span>{xbox.mode ? 'XBOX PAD · STICK AIM · HOLD A FOCUS · RELEASE A THROW · START PAUSE' : xbox.padConnected ? 'GAMEPAD READY · STICK AIM · HOLD A FOCUS · RELEASE A THROW' : 'MOUSE / TOUCH OR ARROW KEYS + SPACE'}</span>
          </div>
        </aside>
      </main>

      {/* ---------------- PAUSE ---------------- */}
      {paused && !results && (
        <div className="modal-backdrop pause-backdrop" role="dialog" aria-modal="true" aria-label="Match paused">
          <div className="pause-card">
            <button type="button" className="icon-btn pause-close" onClick={resumeMatch} aria-label="Close pause menu" data-gp-back><X size={18} /></button>
            <div className="eyebrow">MATCH PAUSED</div>
            <h2>TAKE A BREATH.</h2>
            <p className="pause-score">
              {p1.name} <b>{state.p1.sets}</b> — <b>{state.p2.sets}</b> {p2.name}
              <small>Set {setNumber} · Leg {state.legNumber}</small>
            </p>
            <div className="pause-actions">
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={resumeMatch} data-gp-default><Play size={17} fill="currentColor" /> RESUME MATCH</button>
              <button type="button" className="btn btn-ghost btn-block" onClick={abandonMatch}>ABANDON MATCH · NO RESULT SAVED</button>
            </div>
            <small className="pause-note">Abandoning leaves your Road to Ally Pally exactly where it was, so you can replay the round.</small>
          </div>
        </div>
      )}

      {/* ---------------- RESULTS ---------------- */}
      {results && (
        <div className="results-overlay" role="dialog" aria-modal="true" aria-label="Match result">
          <div className="results-bg" style={{ backgroundImage: `url(images/match-crowd.webp)` }} />
          <div className="results-shade" />
          {results.won && <Confetti count={64} />}
          <div className={`results-card ${results.won ? 'is-win' : 'is-loss'}`}>
            <div className="results-top">
              <div className="eyebrow">{config.eventName.toUpperCase()} · {config.roundName.toUpperCase()}</div>
              <h2>{resultTitle}</h2>
              <div className="results-scoreline">
                <div className="rs-player">
                  <div className="rs-avatar"><Avatar appearance={p1.appearance} accent={p1.accent} alt="" /></div>
                  <strong>{p1.name}</strong>
                  <span>YOU</span>
                </div>
                <div className="rs-score">
                  <b>{results.p1Sets}</b><em>—</em><b>{results.p2Sets}</b>
                  <small>SETS</small>
                </div>
                <div className="rs-player">
                  <div className="rs-avatar"><Avatar appearance={p2.appearance} accent={p2.accent} alt="" /></div>
                  <strong>{p2.name}</strong>
                  <span>OPPONENT</span>
                </div>
              </div>
              {results.p1.nineDarter && (
                <div className="nine-badge"><Trophy size={15} /> NINE-DARTER · PERFECT LEG · +500 COINS</div>
              )}
            </div>

            <div className="results-stats">
              <div className="rs-row rs-head">
                <span>{shortName(p1).toUpperCase()}</span><em>MATCH STATS</em><span>{shortName(p2).toUpperCase()}</span>
              </div>
              {([
                ['3-DART AVG', results.p1.avg.toFixed(2), results.p2.avg.toFixed(2), results.p1.avg >= results.p2.avg],
                ['CHECKOUT %', `${results.p1.checkoutPct.toFixed(1)}%`, `${results.p2.checkoutPct.toFixed(1)}%`, results.p1.checkoutPct >= results.p2.checkoutPct],
                ['180s', String(results.p1.count180), String(results.p2.count180), results.p1.count180 >= results.p2.count180],
                ['140+ SCORES', String(results.p1.count140), String(results.p2.count140), results.p1.count140 >= results.p2.count140],
                ['HIGH CHECKOUT', results.p1.highestCheckout ? String(results.p1.highestCheckout) : '—', results.p2.highestCheckout ? String(results.p2.highestCheckout) : '—', results.p1.highestCheckout >= results.p2.highestCheckout],
                ['BEST VISIT', String(results.p1.bestVisit), String(results.p2.bestVisit), results.p1.bestVisit >= results.p2.bestVisit],
              ] as Array<[string, string, string, boolean]>).map(([label, a, b, p1Wins]) => (
                <div className="rs-row" key={label}>
                  <span className={p1Wins ? 'is-better' : ''}>{a}</span>
                  <em>{label}</em>
                  <span className={!p1Wins ? 'is-better' : ''}>{b}</span>
                </div>
              ))}
            </div>

            {config.mode === 'career' && (
              <div className="results-prize">
                {results.won
                  ? <><span>PRIZE MONEY EARNED</span><b>£{(config.prize ?? 0).toLocaleString()}</b></>
                  : <><span>ROAD TO ALLY PALLY</span><b>THE ROAD ENDS HERE — FOR NOW</b></>}
              </div>
            )}

            <div className="results-actions">
              {config.mode === 'career' ? (
                <button type="button" className="btn btn-primary btn-xl" onClick={() => handleResultAction('career')} data-gp-default>
                  {results.won && config.roundName === 'World Final' ? 'LIFT THE TROPHY' : results.won ? 'CONTINUE THE ROAD' : 'BACK TO CAREER'} <ArrowRight size={18} />
                </button>
              ) : (
                <>
                  <button type="button" className="btn btn-primary btn-lg" onClick={() => handleResultAction('rematch')} data-gp-default>
                    <RotateCcw size={17} /> REMATCH
                  </button>
                  <button type="button" className="btn btn-dark btn-lg" onClick={() => handleResultAction('exhibition')}>
                    CHANGE MATCH
                  </button>
                  <button type="button" className="btn btn-ghost btn-lg" onClick={() => handleResultAction('home')}>
                    MAIN MENU
                  </button>
                </>
              )}
            </div>
            <div className="results-note">
              {config.mode === 'career'
                ? results.won ? 'Your win, prize money and form are saved. The next opponent is waiting.' : 'Return to the career hub to begin a new Road to Ally Pally.'
                : 'Result saved to your record. Coins and XP are added when you leave this screen.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
