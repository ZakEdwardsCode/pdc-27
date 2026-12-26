import type { CSSProperties } from 'react';
import {
  ArrowRight, Crosshair, Download, Gamepad2, Play, Sparkles, Target, Trophy, Wrench, Zap,
} from 'lucide-react';
import type { Profile } from '../types';
import { DATA_SNAPSHOT, PLAYERS } from '../data/players';
import { levelInfo } from '../game/storage';
import { Avatar } from '../components/Avatar';
import { HeroBoard, NationBadge, TrophyGraphic } from '../components/Graphics';
import { PlayerCard } from '../components/PlayerCard';
import { useXbox } from '../game/xbox';

type CSSVars = CSSProperties & Record<string, string | number>;

interface HomeScreenProps {
  profile: Profile;
  onQuickMatch: () => void;
  onPlayCareer: () => void;
  onOpenExhibition: () => void;
  onNavigate: (screen: 'exhibition' | 'career' | 'party' | 'practice' | 'customize' | 'store') => void;
  onFeaturePlayer: (id: string) => void;
}

export function HomeScreen({ profile, onQuickMatch, onPlayCareer, onOpenExhibition, onNavigate, onFeaturePlayer }: HomeScreenProps) {
  const lvl = levelInfo(profile.xp);
  const xbox = useXbox();
  const littler = PLAYERS[0];
  const vanVeen = PLAYERS[1];
  const winPct = profile.stats.matches ? Math.round((profile.stats.wins / profile.stats.matches) * 100) : 0;
  const playerAvg = profile.stats.darts ? ((profile.stats.totalScored / profile.stats.darts) * 3).toFixed(2) : '—';
  const topSix = PLAYERS.slice(0, 6);
  const career = profile.career;
  const careerCta = career.active
    ? `CONTINUE · ${career.history.length + 1 >= 5 ? 'WORLD FINAL' : ['LAST 32', 'LAST 16', 'QUARTER-FINAL', 'SEMI-FINAL', 'WORLD FINAL'][career.roundIndex]}`
    : 'START THE ROAD';

  return (
    <div className="home">
      {/* ---------------- HERO ---------------- */}
      <section className="hero">
        <div className="hero-bg" style={{ backgroundImage: 'url(images/match-crowd.webp)' }} />
        <div className="hero-shade" />
        <div className="hero-beam hero-beam-a" />
        <div className="hero-beam hero-beam-b" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="live-dot" /> UNOFFICIAL FAN GAME · 2026/27 SEASON DATA
            </div>
            <h1 className="hero-title">
              <span>ALLEY PALLY</span>
              <em>27</em>
            </h1>
            <p className="hero-lead">
              Real pros. Real 2026 stats. A 3D board that punishes panic. Take on the best in the world
              and see if you can average a ton when it actually matters.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={onQuickMatch} data-gp-default>
                <Play size={18} fill="currentColor" /> PLAY A MATCH
              </button>
              <button type="button" className="btn btn-dark btn-lg" onClick={onPlayCareer}>
                <Trophy size={18} /> {careerCta}
              </button>
            </div>
            <div className="hero-proof">
              <div>
                <b>20</b>
                <span>REAL PROS</span>
              </div>
              <div>
                <b>101.60</b>
                <span>LITTLER 2026 AVG</span>
              </div>
              <div>
                <b>1,127</b>
                <span>180s · 2026 WORLDS</span>
              </div>
              <div>
                <b>170</b>
                <span>MAX CHECKOUT</span>
              </div>
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-art-glow" />
            <HeroBoard className="hero-board" />
            <div className="hero-float-card hero-float-top" style={{ '--accent': littler.accent } as CSSVars}>
              <div className="hfc-avatar">
                <Avatar appearance={littler.appearance} accent={littler.accent} alt="Luke Littler illustration" />
              </div>
              <div className="hfc-body">
                <span className="hfc-kicker">WORLD #1 · <NationBadge nation="ENG" showCode={false} /></span>
                <strong>Luke Littler</strong>
                <span className="hfc-nick">“The Nuke”</span>
                <div className="hfc-stats">
                  <span><b>97</b> OVR</span>
                  <span><b>101.60</b> AVG</span>
                  <span><b>45.4%</b> CO</span>
                </div>
              </div>
            </div>
            <div className="hero-float-card hero-float-bottom">
              <div className="hfb-icon"><Crosshair size={18} /></div>
              <div>
                <strong>100+ averages are earned.</strong>
                <span>{xbox.mode ? 'Left stick aims. Hold A to focus. Release A as the two rings meet. Every dart is live.' : 'Aim with the mouse. Hold to focus. Release as the two rings meet. Every dart is live.'}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="hero-strip">
          <div className="container hero-strip-inner">
            <span className="strip-label">TONIGHT AT THE PALACE</span>
            <span className="strip-matchup">
              <b>Luke Littler</b> <i>vs</i> <b>Gian van Veen</b>
            </span>
            <span className="strip-meta">2026 Final rematch · 106.02 vs 99.94</span>
            <button type="button" className="strip-cta" onClick={onQuickMatch}>
              REPLAY IT <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* ---------------- MODES ---------------- */}
      <section className="section modes-section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">GAME MODES</div>
              <h2 className="section-title">PICK YOUR OCHE</h2>
            </div>
            <div className="section-side">
              <div className="lvl-chip">
                <span>LVL {lvl.level}</span>
                <div className="lvl-track"><i style={{ width: `${lvl.pct}%` }} /></div>
                <b>{lvl.into}/{lvl.need} XP</b>
              </div>
              <button type="button" className="text-link" onClick={() => onNavigate('exhibition')}>
                ALL MODES <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="mode-grid">
            <button
              type="button"
              className="mode-card mode-featured"
              onClick={onPlayCareer}
              style={{ '--card-img': 'url(images/practice-lab.webp)' } as CSSVars}
            >
              <div className="mode-bg" />
              <div className="mode-topline">
                <span className="badge badge-lime">FEATURED</span>
                <span className="mode-number">01</span>
              </div>
              <div className="mode-trophy"><TrophyGraphic /></div>
              <div className="mode-content">
                <div className="mode-icon"><Trophy size={18} /></div>
                <h3>ROAD TO ALLY PALLY</h3>
                <p>
                  Create your pro, survive five sudden-death rounds at Alexandra Palace and take down
                  the world number one in the final.
                </p>
                <div className="mode-meta">
                  <span>{career.active ? `WIN ${career.wins} · £${career.prize.toLocaleString()}` : 'CAREER MODE'}</span>
                  <span className="mode-go">{career.active ? 'CONTINUE' : 'BEGIN'} <ArrowRight size={15} /></span>
                </div>
              </div>
            </button>

            <button
              type="button"
              className="mode-card"
              onClick={onOpenExhibition}
              style={{ '--card-img': 'url(images/match-crowd.webp)', '--accent': '#5fe3ff' } as CSSVars}
            >
              <div className="mode-bg" />
              <div className="mode-topline">
                <span className="badge">HEAD TO HEAD</span>
                <span className="mode-number">02</span>
              </div>
              <div className="mode-icon"><Crosshair size={18} /></div>
              <div className="mode-content">
                <h3>EXHIBITION</h3>
                <p>Pick any two of the 20 real pros. Best of 1 to 7 sets. Choose your arena.</p>
                <div className="mode-meta"><span>QUICK MATCH</span><span className="mode-go">PLAY <ArrowRight size={15} /></span></div>
              </div>
            </button>

            <button
              type="button"
              className="mode-card"
              onClick={() => onNavigate('party')}
              style={{ '--card-img': 'url(images/party-pub.webp)', '--accent': '#ffc552' } as CSSVars}
            >
              <div className="mode-bg" />
              <div className="mode-topline">
                <span className="badge">MINIGAMES</span>
                <span className="mode-number">03</span>
              </div>
              <div className="mode-icon"><Gamepad2 size={18} /></div>
              <div className="mode-content">
                <h3>PUB &amp; PARTY HUB</h3>
                <p>Around the Clock, Bob’s 27 and the 180 Hunt. Three pub classics, no hiding place.</p>
                <div className="mode-meta"><span>3 GAMES</span><span className="mode-go">PLAY <ArrowRight size={15} /></span></div>
              </div>
            </button>

            <button
              type="button"
              className="mode-card"
              onClick={() => onNavigate('practice')}
              style={{ '--card-img': 'url(images/practice-lab.webp)', '--accent': '#3ce38a' } as CSSVars}
            >
              <div className="mode-bg" />
              <div className="mode-topline">
                <span className="badge">TRAINING</span>
                <span className="mode-number">04</span>
              </div>
              <div className="mode-icon"><Target size={18} /></div>
              <div className="mode-content">
                <h3>PRACTICE LAB</h3>
                <p>Ten-visit scoring test with a heatmap, or five clutch checkouts from 40 to 170.</p>
                <div className="mode-meta"><span>2 DRILLS</span><span className="mode-go">TRAIN <ArrowRight size={15} /></span></div>
              </div>
            </button>

            <button
              type="button"
              className="mode-card"
              onClick={() => onNavigate('customize')}
              style={{ '--card-img': 'url(images/dart-lab.webp)', '--accent': '#d6ff3f' } as CSSVars}
            >
              <div className="mode-bg" />
              <div className="mode-topline">
                <span className="badge">EQUIPMENT</span>
                <span className="mode-number">05</span>
              </div>
              <div className="mode-icon"><Wrench size={18} /></div>
              <div className="mode-content">
                <h3>DART LAB</h3>
                <p>Build a dart from barrel, shaft, flight and point. Change how it feels in your hand.</p>
                <div className="mode-meta"><span>CUSTOMIZE</span><span className="mode-go">BUILD <ArrowRight size={15} /></span></div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* ---------------- FORM GUIDE ---------------- */}
      <section className="section form-section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">FORM GUIDE · 2026 SEASON</div>
              <h2 className="section-title">THE MEN TO BEAT</h2>
            </div>
            <p className="section-desc">
              Stats are real: last 12 months to {DATA_SNAPSHOT}. Tap a player to pick them in Exhibition.
            </p>
          </div>
          <div className="form-grid">
            {topSix.map((p, i) => (
              <div className="form-slot" key={p.id} style={{ '--accent': p.accent, '--delay': `${i * 50}ms` } as CSSVars}>
                <PlayerCard player={p} onClick={() => onFeaturePlayer(p.id)} />
              </div>
            ))}
          </div>
          <div className="ticker-band">
            <div className="ticker-item"><b>101.60</b><span>Littler’s 12-month average</span></div>
            <div className="ticker-item"><b>49.8%</b><span>Littler’s treble-20 rate</span></div>
            <div className="ticker-item"><b>46.8%</b><span>Van Veen checkout rate</span></div>
            <div className="ticker-item"><b>114.05</b><span>Worlds match average record (MVG, 2017)</span></div>
            <div className="ticker-item"><b>1,127</b><span>180s at the 2026 World Championship</span></div>
          </div>
        </div>
      </section>

      {/* ---------------- YOUR RECORD ---------------- */}
      <section className="section record-section">
        <div className="container record-grid">
          <div className="record-panel">
            <div className="eyebrow">YOUR RECORD</div>
            <h2 className="section-title">THE HONEST TRUTH</h2>
            <div className="record-stats">
              <div><b>{profile.stats.matches}</b><span>MATCHES</span></div>
              <div><b>{winPct}%</b><span>WIN RATE</span></div>
              <div><b>{playerAvg}</b><span>YOUR AVG</span></div>
              <div><b>{profile.stats.count180}</b><span>180s HIT</span></div>
              <div><b>{profile.stats.bestAverage ? profile.stats.bestAverage.toFixed(2) : '—'}</b><span>BEST MATCH AVG</span></div>
              <div><b>{profile.stats.nineDarters}</b><span>NINE-DARTERS</span></div>
            </div>
            <p className="record-note">
              Every match, party game and training drill is saved on this device. Coin rewards: wins, 180s,
              nine-darters and personal bests.
            </p>
            <div className="record-actions">
              <button type="button" className="btn btn-dark" onClick={() => onNavigate('store')}>
                <Sparkles size={16} /> VISIT THE STORE
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onNavigate('customize')}>
                CUSTOMIZE HUB <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="record-promo"
            onClick={() => onNavigate('exhibition')}
            style={{ '--card-img': 'url(images/match-crowd.webp)' } as CSSVars}
          >
            <div className="record-promo-bg" />
            <div className="record-promo-content">
              <div className="eyebrow">TONIGHT’S HEADLINER</div>
              <div className="promo-duel">
                <div className="promo-player">
                  <Avatar appearance={littler.appearance} accent={littler.accent} alt="Luke Littler illustration" />
                  <div><strong>LITTLER</strong><span>101.60 AVG</span></div>
                </div>
                <span className="promo-vs">VS</span>
                <div className="promo-player">
                  <Avatar appearance={vanVeen.appearance} accent={vanVeen.accent} alt="Gian van Veen illustration" />
                  <div><strong>VAN VEEN</strong><span>96.57 AVG</span></div>
                </div>
              </div>
              <div className="promo-bottom">
                <span>World #1 vs World #2 · best of 5 sets</span>
                <span className="btn btn-primary btn-sm">ENTER MATCH <ArrowRight size={14} /></span>
              </div>
            </div>
          </button>
        </div>
      </section>

      <footer className="home-footer">
        <div className="container home-footer-inner">
          <div>
            <strong>ALLEY PALLY 27</strong> · An unofficial fan-made darts game. Not affiliated with, endorsed by or
            connected to the PDC, EA Sports or any player. Player names and statistics are used for identification
            and commentary; all artwork is original illustration.
          </div>
          <div className="footer-meta">
            <span>Data snapshot: {DATA_SNAPSHOT} · LiveDarts / OcheData / PDC</span>
            <span>Original synth walk-on audio · No licensed tracks</span>
            <span>On Xbox: open this page in Edge and press A on your pad · Phone: just tap</span>
            <a
              className="footer-download"
              href="download/Alley-Pally-27-Offline.html"
              download="Alley-Pally-27-Offline.html"
            >
              <Download size={14} /> DOWNLOAD THE WHOLE GAME · ONE FILE · PLAYS OFFLINE
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
