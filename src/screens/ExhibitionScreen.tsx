import type { CSSProperties } from 'react';
import { useState } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Crosshair, Shuffle, SlidersHorizontal, Sparkles, Target, Wrench,
} from 'lucide-react';
import type { MatchConfig, Player, Profile, VenueId } from '../types';
import { PLAYERS, PLAYERS_BY_ID } from '../data/players';
import { VENUES, getEquipmentMods, getPart, getWalkOnTheme } from '../data/equipment';
import { Avatar } from '../components/Avatar';
import { NationBadge } from '../components/Graphics';
import { RatingBar } from '../components/PlayerCard';
import { PlayerPicker } from '../components/PlayerPicker';

type CSSVars = CSSProperties & Record<string, string | number>;

interface ExhibitionScreenProps {
  profile: Profile;
  initialP1Id?: string;
  onStart: (config: MatchConfig) => void;
  onBackToHome: () => void;
  onGoCustomize: () => void;
}

const FORMATS: Array<{ sets: number; title: string; sub: string }> = [
  { sets: 1, title: 'Quick', sub: 'One set · first to 3 legs' },
  { sets: 2, title: 'Best of 3', sub: 'First to 2 sets' },
  { sets: 3, title: 'Best of 5', sub: 'First to 3 sets' },
  { sets: 4, title: 'Best of 7', sub: 'First to 4 sets' },
];

function randomDistinct(exclude?: string): string {
  const pool = PLAYERS.filter((p) => p.id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)].id;
}

function ExPlayerPanel({
  player, side, onPick, role, note,
}: { player: Player; side: 'left' | 'right'; onPick: () => void; role: string; note: string }) {
  const style = { '--accent': player.accent } as CSSVars;
  return (
    <article className={`ex-player ex-${side}`} style={style}>
      <div className="ex-player-glow" />
      <div className="ex-player-art">
        <Avatar appearance={player.appearance} accent={player.accent} alt={`${player.name} illustration`} />
      </div>
      <div className="ex-player-info">
        <div className="ex-role">{role}</div>
        <div className="ex-name-row">
          <div>
            <h2>{player.name}</h2>
            <div className="ex-nick">“{player.nickname}”</div>
          </div>
          <div className="ex-ovr"><b>{player.overall}</b><span>OVR</span></div>
        </div>
        <div className="ex-tags">
          <NationBadge nation={player.nation} />
          <span>WORLD #{player.rank}</span>
          <span>{player.age} YRS</span>
          <span>{player.dartsUsed}</span>
        </div>
        <div className="ex-stat-strip">
          <div><b>{player.avg.toFixed(2)}</b><span>3-DART AVG</span></div>
          <div><b>{player.checkout.toFixed(1)}%</b><span>CHECKOUT</span></div>
          <div><b>{player.max180sPerMatch.toFixed(1)}</b><span>180s / MATCH</span></div>
          <div><b>{player.t20.toFixed(1)}%</b><span>T20 RATE</span></div>
        </div>
        <div className="ex-ratings">
          <RatingBar label="Scoring" value={player.attrs.scoring} accent={player.accent} />
          <RatingBar label="Finishing" value={player.attrs.finishing} accent={player.accent} />
          <RatingBar label="Pressure" value={player.attrs.pressure} accent={player.accent} />
          <RatingBar label="Consistency" value={player.attrs.consistency} accent={player.accent} />
        </div>
        <p className="ex-note">{note}</p>
        <button type="button" className="btn btn-ghost btn-block ex-pick-btn" onClick={onPick}>
          CHANGE PLAYER <ChevronRight size={16} />
        </button>
      </div>
    </article>
  );
}

export function ExhibitionScreen({ profile, initialP1Id, onStart, onBackToHome, onGoCustomize }: ExhibitionScreenProps) {
  const validInitial = initialP1Id && PLAYERS_BY_ID[initialP1Id] ? initialP1Id : 'littler';
  const [p1Id, setP1Id] = useState(validInitial);
  const [p2Id, setP2Id] = useState(validInitial === 'van-veen' ? 'littler' : 'van-veen');
  const [pickerSide, setPickerSide] = useState<'p1' | 'p2' | null>(null);
  const [sets, setSets] = useState(2);
  const [venueId, setVenueId] = useState<VenueId>('ally-pally');
  const [difficulty, setDifficulty] = useState<'pro' | 'elite'>(profile.settings.difficulty);
  const [startScore, setStartScore] = useState(501);

  const p1 = PLAYERS_BY_ID[p1Id] ?? PLAYERS[0];
  const p2 = PLAYERS_BY_ID[p2Id] ?? PLAYERS[1];
  const venue = VENUES.find((v) => v.id === venueId) ?? VENUES[0];
  const eq = profile.loadout.equipment;
  const mods = getEquipmentMods(eq);
  const theme = getWalkOnTheme(profile.loadout.walkOnTheme);

  const swap = () => {
    setP1Id(p2Id);
    setP2Id(p1Id);
  };

  const randomise = () => {
    const a = randomDistinct();
    const b = randomDistinct(a);
    setP1Id(a);
    setP2Id(b);
  };

  const handlePick = (id: string) => {
    if (pickerSide === 'p1') {
      setP1Id(id);
      if (id === p2Id) setP2Id(p1Id);
    } else if (pickerSide === 'p2') {
      setP2Id(id);
      if (id === p1Id) setP1Id(p2Id);
    }
    setPickerSide(null);
  };

  const start = () => {
    const config: MatchConfig = {
      mode: 'exhibition',
      p1Id,
      p2Id,
      setsToWin: sets,
      legsToWin: 3,
      startScore,
      venueId,
      eventName: venueId === 'ally-pally' ? 'World Championship Exhibition' : venueId === 'winter-gardens' ? 'World Matchplay Exhibition' : 'Pub Exhibition',
      roundName: sets === 1 ? 'One-Set Shootout' : `Best of ${sets * 2 - 1} Sets`,
      difficulty,
      prize: 0,
    };
    onStart(config);
  };

  const selectedFormat = FORMATS.find((f) => f.sets === sets) ?? FORMATS[1];

  return (
    <div className="exhibition-page">
      <div className="page-backdrop" style={{ backgroundImage: 'url(images/match-crowd.webp)' }} />
      <div className="page-backdrop-shade" />
      <div className="container page-inner">
        <header className="page-head">
          <div>
            <button type="button" className="crumb-link" onClick={onBackToHome}><ArrowLeft size={14} /> HUB</button>
            <div className="eyebrow">EXHIBITION <ArrowRight size={12} /> MATCH SETUP</div>
            <h1>BUILD THE <em>HEADLINER</em></h1>
            <p>Pick two real pros, choose the stage and settle it on the board. You throw every dart for Player 1.</p>
          </div>
          <div className="page-head-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={swap}><Shuffle size={15} /> SWAP</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={randomise}><Sparkles size={15} /> RANDOMISE</button>
          </div>
        </header>

        <div className="ex-matchup">
          <ExPlayerPanel
            player={p1}
            side="left"
            role="PLAYER 1 · YOU"
            note="Aim with your mouse or touch. Hold to focus, release when the rings meet. Your darts and composure change how steady the hand feels."
            onPick={() => setPickerSide('p1')}
          />

          <div className="ex-versus">
            <div className="ex-versus-event">
              <span>{configVenueCity(venueId)}</span>
              <b>{sets === 1 ? 'ONE SET' : `BEST OF ${sets * 2 - 1}`}</b>
              <small>FIRST TO 3 LEGS · {startScore} · DOUBLE OUT</small>
            </div>
            <div className="ex-vs-orb">
              <span>VS</span>
              <i />
            </div>
            <div className="ex-versus-format">
              <Target size={15} />
              <span>{selectedFormat.sub}</span>
            </div>
          </div>

          <ExPlayerPanel
            player={p2}
            side="right"
            role="PLAYER 2 · AI"
            note="The AI plays from real 2026 stats: its scoring comes from treble-20 rate, its finishing from checkout percentage. Pro = real numbers. Elite = a small boost."
            onPick={() => setPickerSide('p2')}
          />
        </div>

        <div className="ex-options">
          <section className="option-panel">
            <div className="option-title"><SlidersHorizontal size={16} /> MATCH FORMAT</div>
            <div className="format-grid">
              {FORMATS.map((f) => (
                <button
                  key={f.sets}
                  type="button"
                  className={`choice-card ${sets === f.sets ? 'is-active' : ''}`}
                  onClick={() => setSets(f.sets)}
                >
                  <b>{f.title}</b>
                  <span>{f.sub}</span>
                  {sets === f.sets && <i className="choice-check"><Check size={12} strokeWidth={3} /></i>}
                </button>
              ))}
            </div>

            <div className="option-row">
              <div>
                <div className="option-label">START SCORE</div>
                <div className="segmented">
                  {[501, 301].map((s) => (
                    <button key={s} type="button" className={startScore === s ? 'is-active' : ''} onClick={() => setStartScore(s)}>{s}</button>
                  ))}
                </div>
              </div>
              <div>
                <div className="option-label">AI DIFFICULTY</div>
                <div className="segmented">
                  <button type="button" className={difficulty === 'pro' ? 'is-active' : ''} onClick={() => setDifficulty('pro')}>PRO · REAL STATS</button>
                  <button type="button" className={difficulty === 'elite' ? 'is-active' : ''} onClick={() => setDifficulty('elite')}>ELITE · +4%</button>
                </div>
              </div>
            </div>
            <p className="option-help">
              Pro is already hard: the AI uses each player’s real 2026 treble-20 and checkout rates. Matches are not scripted — form and luck swing both ways.
            </p>
          </section>

          <section className="option-panel">
            <div className="option-title"><Crosshair size={16} /> CHOOSE YOUR ARENA</div>
            <div className="venue-grid">
              {VENUES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`venue-card ${venueId === v.id ? 'is-active' : ''}`}
                  style={{ '--venue-img': `url(${v.image})`, '--accent': v.accent } as CSSVars}
                  onClick={() => setVenueId(v.id)}
                >
                  <div className="venue-bg" />
                  <div className="venue-copy">
                    <b>{v.name}</b>
                    <span>{v.city}</span>
                  </div>
                  {venueId === v.id && <i className="choice-check"><Check size={12} strokeWidth={3} /></i>}
                </button>
              ))}
            </div>
            <p className="option-help">{venue.tagline}</p>
          </section>

          <section className="option-panel option-setup">
            <div className="option-title"><Wrench size={16} /> YOUR SETUP</div>
            <div className="setup-gauges">
              <div>
                <span>SWAY</span>
                <b>{mods.stability >= 0 ? '-' : '+'}{Math.round(Math.abs(mods.stability) * 100)}%</b>
                <small>{mods.stability >= 0 ? 'Calmer hand' : 'More movement'}</small>
              </div>
              <div>
                <span>RELEASE WINDOW</span>
                <b>{mods.window >= 0 ? '+' : ''}{mods.window.toFixed(3)}</b>
                <small>{mods.window >= 0 ? 'More forgiving' : 'Stricter timing'}</small>
              </div>
              <div>
                <span>RING TEMPO</span>
                <b>{mods.tempo >= 0 ? '+' : ''}{Math.round(mods.tempo * 100)}%</b>
                <small>{mods.tempo >= 0 ? 'Faster cycle' : 'Slower cycle'}</small>
              </div>
            </div>
            <div className="setup-line">
              <span><b>{getPart('barrel', eq.barrel).name}</b> barrel</span>
              <span>{getPart('shaft', eq.shaft).name}</span>
              <span>{getPart('flight', eq.flight).name}</span>
              <span>{getPart('point', eq.point).name}</span>
            </div>
            <div className="setup-line">
              <span>Entrance: <b>{theme.icon} {theme.name}</b></span>
              <span>{profile.settings.walkOns ? 'Walk-on intro ON' : 'Walk-on intro OFF'}</span>
            </div>
            <button type="button" className="text-link" onClick={onGoCustomize}>OPEN DART LAB <ArrowRight size={14} /></button>
          </section>
        </div>

        <div className="ex-start-bar">
          <div className="ex-start-info">
            <div className="ex-start-kicker">READY AT THE OCHE</div>
            <div className="ex-start-names">
              <b>{p1.name}</b> <span>vs</span> <b>{p2.name}</b>
              <small>{configVenueCity(venueId)} · {selectedFormat.title} · {startScore} · {difficulty === 'pro' ? 'Pro AI' : 'Elite AI'}</small>
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-xl" onClick={start} data-gp-default>
            WALK TO THE OCHE <ArrowRight size={19} />
          </button>
        </div>
      </div>

      {pickerSide && (
        <PlayerPicker
          side={pickerSide}
          currentId={pickerSide === 'p1' ? p1Id : p2Id}
          otherId={pickerSide === 'p1' ? p2Id : p1Id}
          onConfirm={handlePick}
          onClose={() => setPickerSide(null)}
        />
      )}
    </div>
  );
}

function configVenueCity(id: VenueId): string {
  return VENUES.find((v) => v.id === id)?.name.toUpperCase() ?? 'ALEXANDRA PALACE';
}
