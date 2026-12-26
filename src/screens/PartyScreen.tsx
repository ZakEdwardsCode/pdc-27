import type { CSSProperties } from 'react';
import { ArrowRight, Dices, Flame, Play, Timer, Trophy, Users } from 'lucide-react';
import type { Profile } from '../types';
import {
  PARTY_GAMES, formatPartyBest, type PartyGameDef, type PartyGameId,
} from '../data/party';

type CSSVars = CSSProperties & Record<string, string | number>;

interface PartyScreenProps {
  profile: Profile;
  onPlay: (game: PartyGameId) => void;
}

export const PARTY_ICONS: Record<PartyGameDef['icon'], typeof Timer> = {
  clock: Timer,
  bobs: Dices,
  hunt: Flame,
};

export function PartyScreen({ profile, onPlay }: PartyScreenProps) {
  return (
    <div className="party-page">
      <div className="page-backdrop" style={{ backgroundImage: 'url(images/party-pub.webp)' }} />
      <div className="page-backdrop-shade" />
      <div className="container page-inner">
        <header className="page-head">
          <div>
            <div className="eyebrow">PUB & PARTY HUB <ArrowRight size={12} /> SOLO CHALLENGES</div>
            <h1>DON’T THROW <em>ALONE</em></h1>
            <p>Three pub-classic challenges. No opponent, no excuses — just you, the board and your personal best. Every record saves on this device.</p>
          </div>
        </header>

        <div className="party-best-strip">
          {PARTY_GAMES.map((g) => {
            const Icon = PARTY_ICONS[g.icon];
            return (
              <div className="pbs-tile" key={g.id} style={{ '--accent': g.accent } as CSSVars}>
                <div className="pbs-icon"><Icon size={18} /></div>
                <div>
                  <span>{g.title.toUpperCase()}</span>
                  <small>{g.bestUnit}</small>
                </div>
                <b>{formatPartyBest(profile.best, g.id)}</b>
              </div>
            );
          })}
        </div>

        <div className="party-grid">
          {PARTY_GAMES.map((g) => {
            const Icon = PARTY_ICONS[g.icon];
            return (
              <article className="party-card" key={g.id} style={{ '--accent': g.accent } as CSSVars}>
                <div className="pc-glow" />
                <div className="pc-top">
                  <div className="pc-icon"><Icon size={26} /></div>
                  <span className="pc-index">{g.index}</span>
                </div>
                <div className="pc-tag">{g.tagline}</div>
                <h2>{g.title}</h2>
                <div className="pc-sub">{g.subtitle}</div>
                <p className="pc-intro">{g.intro}</p>
                <ul className="pc-rules">
                  {g.rules.slice(0, 3).map((rule) => <li key={rule}>{rule}</li>)}
                </ul>
                <div className="pc-foot">
                  <div className="pc-best">
                    <span>YOUR BEST</span>
                    <b>{formatPartyBest(profile.best, g.id)}</b>
                    <small>{g.bestUnit}</small>
                  </div>
                  <button type="button" className="btn btn-primary btn-lg" onClick={() => onPlay(g.id)}>
                    <Play size={16} fill="currentColor" /> PLAY
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="party-note-card">
          <Users size={22} />
          <div>
            <b>PARTY MODE ETIQUETTE</b>
            <p>Pass the device, winner picks the next tune, loser buys the next round. All three challenges are single-player and saved on this device — perfect for settling arguments at the oche.</p>
          </div>
          <div className="pnc-stat"><Trophy size={16} /> <span>RECORDS SAVED AUTOMATICALLY</span></div>
        </div>
      </div>
    </div>
  );
}
