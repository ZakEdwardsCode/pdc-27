import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowRight, ChevronsRight, Music2 } from 'lucide-react';
import type { MatchConfig, Player, Profile } from '../types';
import { getVenue, getWalkOnTheme } from '../data/equipment';
import { audio } from '../game/audio';
import { Avatar } from '../components/Avatar';
import { NationBadge } from '../components/Graphics';

type CSSVars = CSSProperties & Record<string, string | number>;

interface WalkOnScreenProps {
  config: MatchConfig;
  p1: Player;
  p2: Player;
  profile: Profile;
  onEnter: () => void;
}

export function WalkOnScreen({ config, p1, p2, profile, onEnter }: WalkOnScreenProps) {
  const [step, setStep] = useState(0);
  const venue = getVenue(config.venueId);
  const doneRef = useRef(false);
  const enterRef = useRef(onEnter);
  enterRef.current = onEnter;
  const customTheme = getWalkOnTheme(profile.loadout.walkOnTheme);
  const p1Mood = p1.isCustom ? customTheme.mood : p1.walkOn.mood;
  const p2Mood = p2.walkOn.mood;
  const p1Song = p1.isCustom ? `${customTheme.name} (${customTheme.bpm} BPM original mix)` : `“${p1.walkOn.song}” — ${p1.walkOn.artist}`;
  const p2Song = `“${p2.walkOn.song}” — ${p2.walkOn.artist}`;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    audio.stopWalkOn();
    enterRef.current();
  };

  useEffect(() => {
    if (step === 0) {
      audio.startWalkOn(p1Mood);
    } else if (step === 1) {
      audio.startWalkOn(p2Mood);
    } else {
      audio.startWalkOn(p1Mood);
      audio.cheer(1.25);
    }
    const delay = step === 2 ? 3000 : 2300;
    const id = window.setTimeout(() => {
      if (doneRef.current) return;
      if (step === 2) finish();
      else setStep((s) => s + 1);
    }, delay);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    return () => audio.stopWalkOn();
  }, []);

  // Controller: B or Esc skips the entrance straight to the oche.
  useEffect(() => {
    const skip = () => finish();
    window.addEventListener('xbox-back', skip);
    return () => window.removeEventListener('xbox-back', skip);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sparks = Array.from({ length: 26 }, (_, i) => ({
    left: i % 2 === 0 ? 4 + (i * 5) % 18 : 78 + (i * 7) % 18,
    delay: ((i * 7) % 20) / 10,
    dur: 1.2 + ((i * 3) % 10) / 10,
    drift: ((i * 13) % 80) - 40,
  }));

  return (
    <div
      className={`walkon step-${step}`}
      style={{ '--accent': p1.accent, '--accent2': p2.accent, '--p2-accent': p2.accent } as CSSVars}
    >
      <div className="walkon-bg" style={{ backgroundImage: `url(${venue.id === 'crown' ? 'images/party-pub.webp' : 'images/match-crowd.webp'})` }} />
      <div className="walkon-shade" />
      <div className="walkon-beams" aria-hidden="true">
        <i /><i /><i /><i /><i /><i />
      </div>
      <div className="walkon-sparks" aria-hidden="true">
        {sparks.map((s, i) => (
          <span
            key={i}
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.dur}s`,
              '--drift': `${s.drift}px`,
            } as CSSVars}
          />
        ))}
      </div>

      <header className="walkon-top">
        <div className="walkon-live"><span className="live-dot" /> WALK-ON · LIVE FROM {venue.name.toUpperCase()}</div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={finish}>
          SKIP INTRO <ChevronsRight size={16} />
        </button>
      </header>

      <main className="walkon-stage">
        <section className={`walkon-player wp-left ${step >= 0 ? 'is-in' : ''} ${step >= 1 ? 'is-side' : ''}`}>
          <div className="wp-ghost-number">01</div>
          <div className="wp-art">
            <div className="wp-art-glow" />
            <Avatar appearance={p1.appearance} accent={p1.accent} alt={`${p1.name} illustration`} />
          </div>
          <div className="wp-info">
            <div className="wp-role">PLAYER 1 · YOUR PRO</div>
            <h1 className="wp-name">{p1.name}</h1>
            <div className="wp-nick">“{p1.nickname}”</div>
            <div className="wp-tags">
              <NationBadge nation={p1.nation} />
              <span>WORLD #{p1.rank}</span>
              <span>OVR {p1.overall}</span>
            </div>
            <div className="wp-stats">
              <div><b>{p1.avg.toFixed(2)}</b><span>3-DART AVG</span></div>
              <div><b>{p1.checkout.toFixed(1)}%</b><span>CHECKOUT</span></div>
              <div><b>{p1.max180sPerMatch.toFixed(1)}</b><span>180s / MATCH</span></div>
            </div>
            <div className="wp-music">
              <Music2 size={17} />
              <div>
                <span>WALK-ON TRACK</span>
                <b>{p1Song}</b>
              </div>
              <div className="wp-eq" aria-hidden="true"><i /><i /><i /><i /></div>
            </div>
          </div>
        </section>

        <div className={`walkon-vs ${step >= 2 ? 'is-in' : ''}`} aria-hidden={step < 2}>
          <div className="wv-ring"><span>VS</span></div>
          <small>{config.roundName}</small>
        </div>

        <section className={`walkon-player wp-right ${step >= 1 ? 'is-in' : ''}`}>
          <div className="wp-ghost-number">02</div>
          <div className="wp-art">
            <div className="wp-art-glow" />
            <Avatar appearance={p2.appearance} accent={p2.accent} alt={`${p2.name} illustration`} />
          </div>
          <div className="wp-info">
            <div className="wp-role">PLAYER 2 · OPPONENT</div>
            <h1 className="wp-name">{p2.name}</h1>
            <div className="wp-nick">“{p2.nickname}”</div>
            <div className="wp-tags">
              <NationBadge nation={p2.nation} />
              <span>WORLD #{p2.rank}</span>
              <span>OVR {p2.overall}</span>
            </div>
            <div className="wp-stats">
              <div><b>{p2.avg.toFixed(2)}</b><span>3-DART AVG</span></div>
              <div><b>{p2.checkout.toFixed(1)}%</b><span>CHECKOUT</span></div>
              <div><b>{p2.max180sPerMatch.toFixed(1)}</b><span>180s / MATCH</span></div>
            </div>
            <div className="wp-music">
              <Music2 size={17} />
              <div>
                <span>WALK-ON TRACK</span>
                <b>{p2Song}</b>
              </div>
              <div className="wp-eq" aria-hidden="true"><i /><i /><i /><i /></div>
            </div>
          </div>
        </section>
      </main>

      <footer className="walkon-bottom">
        <div className="walkon-progress"><span style={{ width: `${((step + 1) / 3) * 100}%` }} /></div>
        <div className="walkon-event">
          <b>{config.eventName.toUpperCase()}</b>
          <span>{config.roundName} · {venue.name.toUpperCase()}, {venue.city.toUpperCase()} · BEST OF {config.setsToWin * 2 - 1} SETS</span>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => (step >= 2 ? finish() : setStep((s) => s + 1))} data-gp-default>
          {step >= 2 ? 'TAKE TO THE OCHE' : step === 0 ? 'NEXT PLAYER' : 'FACE-OFF'} <ArrowRight size={18} />
        </button>
      </footer>
      <div className="walkon-synth-note">Original synth entrance mix · not the licensed track</div>
    </div>
  );
}
