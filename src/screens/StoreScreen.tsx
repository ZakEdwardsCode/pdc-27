import type { CSSProperties } from 'react';
import { useState } from 'react';
import {
  ArrowRight, Check, Coins, Crosshair, Lock, Minus, Music2, Shirt, ShoppingBag, Sparkles, Target, Wrench,
} from 'lucide-react';
import type { Loadout, Profile } from '../types';
import { STORE_ITEMS, getEquipmentMods, getPart, isItemOwned, type StoreItem } from '../data/equipment';

type CSSVars = CSSProperties & Record<string, string | number>;
type StoreFilter = 'all' | 'barrel' | 'shaft' | 'flight' | 'point' | 'kit' | 'walkon';

interface StoreScreenProps {
  profile: Profile;
  onBuy: (item: StoreItem) => void;
  onEquip: (item: StoreItem) => void;
}

const FILTERS: Array<{ id: StoreFilter; label: string }> = [
  { id: 'all', label: 'ALL ITEMS' },
  { id: 'barrel', label: 'BARRELS' },
  { id: 'shaft', label: 'SHAFTS' },
  { id: 'flight', label: 'FLIGHTS' },
  { id: 'point', label: 'POINTS' },
  { id: 'kit', label: 'KITS' },
  { id: 'walkon', label: 'WALK-ONS' },
];

const TYPE_LABEL: Record<StoreItem['type'], string> = {
  barrel: 'BARREL', shaft: 'SHAFT', flight: 'FLIGHT', point: 'POINT', kit: 'STAGE KIT', walkon: 'WALK-ON',
};

const TYPE_ICON: Record<StoreItem['type'], typeof Wrench> = {
  barrel: Wrench, shaft: Minus, flight: Target, point: Crosshair, kit: Shirt, walkon: Music2,
};

export function isEquipped(loadout: Loadout, item: StoreItem): boolean {
  if (item.type === 'kit') return loadout.kit === item.id;
  if (item.type === 'walkon') return loadout.walkOnTheme === item.id;
  return loadout.equipment[item.type] === item.id;
}

export function StoreScreen({ profile, onBuy, onEquip }: StoreScreenProps) {
  const [filter, setFilter] = useState<StoreFilter>('all');
  const items = filter === 'all' ? STORE_ITEMS : STORE_ITEMS.filter((i) => i.type === filter);
  const ownedInStore = STORE_ITEMS.filter((i) => isItemOwned(profile.owned, i.type, i.id)).length;
  const mods = getEquipmentMods(profile.loadout.equipment);

  return (
    <div className="store-page">
      <div className="page-backdrop" style={{ backgroundImage: 'url(images/dart-lab.webp)' }} />
      <div className="page-backdrop-shade" />
      <div className="container page-inner">
        <header className="page-head">
          <div>
            <div className="eyebrow">STORE <ArrowRight size={12} /> GEAR &amp; COSMETICS</div>
            <h1>KIT UP FOR <em>THE PALACE</em></h1>
            <p>Spend your coins on barrels, shafts, flights, points, stage kits and walk-on themes. Every item is unlocked permanently on this device.</p>
          </div>
          <div className="store-wallet">
            <div className="sw-coin"><Coins size={22} /></div>
            <div>
              <span>YOUR BALANCE</span>
              <b>{profile.coins.toLocaleString()} <small>COINS</small></b>
            </div>
            <div className="sw-owned">
              <span>STORE UNLOCKS</span>
              <b>{ownedInStore} / {STORE_ITEMS.length}</b>
            </div>
          </div>
        </header>

        <div className="store-strip">
          <div><Sparkles size={16} /> <span>Win a match: <b>+160 coins</b></span></div>
          <div><span>Loss: <b>+40 coins</b></span></div>
          <div><span>Each 180: <b>+25 coins</b></span></div>
          <div><span>Nine-darter: <b>+500 coins</b></span></div>
          <div><span>Career wins pay a <b>round bonus</b></span></div>
          <div className="store-strip-mod"><Wrench size={14} /> Active dart: sway {mods.stability >= 0 ? `−${Math.round(mods.stability * 100)}%` : `+${Math.round(-mods.stability * 100)}%`} · window {mods.window >= 0 ? '+' : ''}{mods.window.toFixed(3)} · tempo {mods.tempo >= 0 ? '+' : ''}{Math.round(mods.tempo * 100)}%</div>
        </div>

        <div className="store-tabs" role="tablist" aria-label="Store categories">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={`filter-pill ${filter === f.id ? 'is-active' : ''}`} onClick={() => setFilter(f.id)}>
              {f.label}
              {f.id !== 'all' && <span>{STORE_ITEMS.filter((i) => i.type === f.id).length}</span>}
            </button>
          ))}
        </div>

        <div className="store-grid">
          {items.map((item) => {
            const owned = isItemOwned(profile.owned, item.type, item.id);
            const equipped = isEquipped(profile.loadout, item);
            const affordable = profile.coins >= item.price;
            const Icon = TYPE_ICON[item.type];
            const part = item.type !== 'kit' && item.type !== 'walkon' ? getPart(item.type, item.id) : null;
            return (
              <article key={item.key} className={`store-card ${owned ? 'is-owned' : ''} ${equipped ? 'is-equipped' : ''}`} style={{ '--accent': item.swatches?.[1] ?? 'var(--lime)' } as CSSVars}>
                <div className="store-card-top">
                  <div className="sc-icon"><Icon size={24} /></div>
                  <div className="sc-type"><Icon size={12} /> {TYPE_LABEL[item.type]}</div>
                  {equipped ? (
                    <span className="sc-badge is-equipped"><Check size={12} strokeWidth={3} /> EQUIPPED</span>
                  ) : owned ? (
                    <span className="sc-badge is-owned"><Check size={12} strokeWidth={3} /> OWNED</span>
                  ) : (
                    <span className="sc-badge is-locked"><Lock size={12} /> LOCKED</span>
                  )}
                </div>
                <div className="store-card-art">
                  <span className="sca-glyph">{item.icon}</span>
                  {item.swatches && (
                    <div className="sca-swatches">
                      <i style={{ background: item.swatches[0] }} /><i style={{ background: item.swatches[1] }} />
                    </div>
                  )}
                  {part && part.weightGrams && <em>{part.weightGrams} g</em>}
                </div>
                <div className="store-card-body">
                  <h3>{item.name}</h3>
                  <div className="sc-tagline">{item.tagline}</div>
                  <p>{item.desc}</p>
                  <div className="sc-effects">
                    {item.effects.map((e) => <span key={e}>{e}</span>)}
                  </div>
                </div>
                <div className="store-card-foot">
                  {equipped ? (
                    <button type="button" className="btn btn-dark btn-block" disabled><Check size={15} /> EQUIPPED</button>
                  ) : owned ? (
                    <button type="button" className="btn btn-primary btn-block" onClick={() => onEquip(item)}><Check size={15} /> EQUIP</button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-block" onClick={() => onBuy(item)} disabled={!affordable}>
                      {affordable ? <><ShoppingBag size={15} /> BUY &amp; EQUIP · {item.price.toLocaleString()}</> : <><Lock size={15} /> NEED {(item.price - profile.coins).toLocaleString()} MORE</>}
                    </button>
                  )}
                  {!owned && (
                    <div className="sc-price"><Coins size={13} /> <b>{item.price.toLocaleString()}</b> coins</div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="store-note">
          <Shirt size={18} />
          <p><b>Already in your bag:</b> the starter Nuke and Ice barrels, short and medium shafts, standard flights, 26 mm and 32 mm steel points, the Home Colours kit and the Electric Entry walk-on. Equip them free in the Customize Hub. All purchases and coins are saved in this browser.</p>
        </div>
      </div>
    </div>
  );
}
