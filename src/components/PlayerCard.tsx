import type { CSSProperties } from 'react';
import { Check, Music2, Target, Trophy } from 'lucide-react';
import type { Player } from '../types';
import { Avatar } from './Avatar';
import { NationBadge } from './Graphics';
import { NATION_NAMES } from '../data/players';

type CSSVars = CSSProperties & Record<string, string | number>;

export function RatingBar({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="rating-bar">
      <div className="rating-bar-head">
        <span>{label}</span>
        <b>{value}</b>
      </div>
      <div className="rating-track">
        <span style={{ width: `${Math.max(4, Math.min(100, value))}%`, background: accent }} />
      </div>
    </div>
  );
}

interface PlayerCardProps {
  player: Player;
  selected?: boolean;
  onClick?: () => void;
  variant?: 'grid' | 'mini' | 'hero';
  disabled?: boolean;
  note?: string;
  className?: string;
}

export function PlayerCard({ player, selected, onClick, variant = 'grid', disabled, note, className = '' }: PlayerCardProps) {
  const style = { '--accent': player.accent } as CSSVars;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      className={`player-card pc-${variant} ${selected ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''} ${className}`}
      style={style}
      aria-pressed={onClick ? Boolean(selected) : undefined}
    >
      <span className="pc-glow" aria-hidden="true" />
      <div className="pc-art">
        <Avatar appearance={player.appearance} accent={player.accent} alt={`${player.name} illustration`} />
      </div>
      <div className="pc-topline">
        <span className="pc-rank">#{player.rank}</span>
        {note ? <span className="pc-note">{note}</span> : <span className="pc-nation-mini"><NationBadge nation={player.nation} showCode={false} /></span>}
      </div>
      <div className="pc-ovr">
        <b>{player.overall}</b>
        <span>OVR</span>
      </div>
      {selected && (
        <span className="pc-selected-tick" aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
      )}
      <div className="pc-meta">
        <strong className="pc-name">{player.name}</strong>
        <span className="pc-nick">“{player.nickname}”</span>
        <div className="pc-stats">
          <span><b>{player.avg.toFixed(1)}</b> AVG</span>
          <span><b>{player.checkout.toFixed(0)}%</b> CO</span>
          {variant === 'mini' && <span><b>#{player.rank}</b> WORLD</span>}
        </div>
      </div>
    </Tag>
  );
}

interface PlayerDetailProps {
  player: Player;
  accent?: string;
  ctaLabel?: string;
  onCta?: () => void;
  ctaDisabled?: boolean;
  compact?: boolean;
}

export function PlayerDetail({ player, accent, ctaLabel, onCta, ctaDisabled, compact }: PlayerDetailProps) {
  const style = { '--accent': accent ?? player.accent } as CSSVars;
  return (
    <div className={`player-detail ${compact ? 'is-compact' : ''}`} style={style}>
      <div className="pd-art">
        <Avatar appearance={player.appearance} accent={accent ?? player.accent} alt={`${player.name} illustration`} />
        <div className="pd-art-fade" />
        <div className="pd-ovr">
          <b>{player.overall}</b>
          <span>OVERALL</span>
        </div>
      </div>
      <div className="pd-body">
        <div className="pd-kicker">
          <NationBadge nation={player.nation} />
          <span>WORLD #{player.rank}</span>
          <span>AGE {player.age}</span>
        </div>
        <h2 className="pd-name">{player.name}</h2>
        <div className="pd-nick">“{player.nickname}”</div>
        <div className="pd-stat-row">
          <div><b>{player.avg.toFixed(2)}</b><span>3-DART AVG</span></div>
          <div><b>{player.checkout.toFixed(1)}%</b><span>CHECKOUT</span></div>
          <div><b>{player.max180sPerMatch.toFixed(1)}</b><span>180s / MATCH</span></div>
        </div>
        <div className="pd-ratings">
          <RatingBar label="Scoring" value={player.attrs.scoring} accent={player.accent} />
          <RatingBar label="Finishing" value={player.attrs.finishing} accent={player.accent} />
          <RatingBar label="Pressure" value={player.attrs.pressure} accent={player.accent} />
          <RatingBar label="Consistency" value={player.attrs.consistency} accent={player.accent} />
        </div>
        {!compact && (
          <>
            <p className="pd-bio">{player.bio}</p>
            <div className="pd-facts">
              <div><Trophy size={14} /><span>{player.titles}</span></div>
              <div><Target size={14} /><span>{player.dartsUsed} · {player.t20.toFixed(1)}% T20 rate</span></div>
              <div><Music2 size={14} /><span>“{player.walkOn.song}” — {player.walkOn.artist}</span></div>
            </div>
          </>
        )}
        {ctaLabel && onCta && (
          <button type="button" className="btn btn-primary btn-block" onClick={onCta} disabled={ctaDisabled}>
            {ctaLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function playerMetaLine(player: Player): string {
  return `World #${player.rank} · ${NATION_NAMES[player.nation]} · ${player.avg.toFixed(1)} avg`;
}
