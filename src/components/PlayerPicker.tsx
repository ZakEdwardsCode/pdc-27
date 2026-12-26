import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { NationCode } from '../types';
import { DATA_SNAPSHOT, NATION_NAMES, PLAYERS } from '../data/players';
import { PlayerCard, PlayerDetail } from './PlayerCard';

const NATIONS: Array<'ALL' | NationCode> = ['ALL', 'ENG', 'NED', 'WAL', 'SCO', 'NIR', 'GER'];

type SortKey = 'rank' | 'ovr' | 'avg' | 'checkout';

interface PlayerPickerProps {
  side: 'p1' | 'p2';
  currentId: string;
  otherId: string;
  onConfirm: (id: string) => void;
  onClose: () => void;
}

export function PlayerPicker({ side, currentId, otherId, onConfirm, onClose }: PlayerPickerProps) {
  const [selectedId, setSelectedId] = useState(currentId);
  const [nation, setNation] = useState<'ALL' | NationCode>('ALL');
  const [sort, setSort] = useState<SortKey>('rank');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
    };
  }, [onClose]);

  const selected = PLAYERS.find((p) => p.id === selectedId) ?? PLAYERS[0];

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PLAYERS.filter((p) => {
      if (nation !== 'ALL' && p.nation !== nation) return false;
      if (q && !`${p.name} ${p.nickname}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (sort === 'rank') return a.rank - b.rank;
      if (sort === 'ovr') return b.overall - a.overall || a.rank - b.rank;
      if (sort === 'avg') return b.avg - a.avg;
      return b.checkout - a.checkout;
    });
  }, [nation, query, sort]);

  const blockedByOther = selectedId === otherId;
  const sideLabel = side === 'p1' ? 'PLAYER 1 · YOUR PRO' : 'PLAYER 2 · OPPONENT';

  return (
    <div className="modal-backdrop picker-backdrop" role="dialog" aria-modal="true" aria-label="Select player">
      <div className="picker-modal">
        <header className="picker-head">
          <div>
            <div className="eyebrow">EXHIBITION <ArrowRight size={12} /> SELECT PLAYER</div>
            <h2>{sideLabel}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close player select" data-gp-back>
            <X size={20} />
          </button>
        </header>

        <div className="picker-layout">
          <aside className="picker-detail">
            <PlayerDetail
              player={selected}
              ctaLabel={blockedByOther ? 'Already in this match' : `Select ${selected.name.split(' ').slice(-1)[0]} for ${side === 'p1' ? 'Player 1' : 'Player 2'}`}
              onCta={() => {
                if (!blockedByOther) onConfirm(selected.id);
              }}
              ctaDisabled={blockedByOther}
            />
          </aside>

          <section className="picker-browser">
            <div className="picker-tools">
              <div className="search-box">
                <Search size={16} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search player or nickname"
                  aria-label="Search players"
                />
              </div>
              <div className="filter-pills" role="group" aria-label="Filter by nation">
                {NATIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`filter-pill ${nation === n ? 'is-active' : ''}`}
                    onClick={() => setNation(n)}
                    title={n === 'ALL' ? 'All nations' : NATION_NAMES[n]}
                  >
                    {n === 'ALL' ? 'All' : n}
                  </button>
                ))}
              </div>
              <div className="sort-row">
                <span className="sort-label">SORT BY</span>
                {([
                  ['rank', 'Order of Merit'],
                  ['ovr', 'Overall'],
                  ['avg', '3-dart avg'],
                  ['checkout', 'Checkout %'],
                ] as Array<[SortKey, string]>).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-pill ${sort === key ? 'is-active' : ''}`}
                    onClick={() => setSort(key)}
                  >
                    {label}
                  </button>
                ))}
                <span className="picker-count">{list.length} / {PLAYERS.length} PLAYERS</span>
              </div>
            </div>

            <div className="picker-grid">
              {list.map((p) => (
                <PlayerCard
                  key={p.id}
                  player={p}
                  selected={p.id === selectedId}
                  onClick={() => setSelectedId(p.id)}
                  disabled={p.id === otherId}
                  note={p.id === otherId ? 'IN MATCH' : undefined}
                />
              ))}
              {list.length === 0 && (
                <div className="picker-empty">
                  <p>No player matches “{query}”.</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setQuery(''); setNation('ALL'); }}>
                    Clear filters
                  </button>
                </div>
              )}
            </div>
            <p className="data-note">
              Real 2026 stats: last 12 months to {DATA_SNAPSHOT} (3-dart average, checkout %, T20 rate, 180s per match). OVR and attribute bars are game ratings.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
