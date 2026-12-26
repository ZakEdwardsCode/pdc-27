import type { Equipment, KitId, Loadout, VenueId, WalkOnThemeId } from '../types';

export type EquipType = 'barrel' | 'shaft' | 'flight' | 'point';

export interface EquipPart {
  id: string;
  type: EquipType;
  name: string;
  tagline: string;
  desc: string;
  price: number;
  /** Reduces reticle sway. */
  stability: number;
  /** Added to the timing-quality window. */
  window: number;
  /** Positive = faster ring cycle, negative = slower. */
  tempo: number;
  statLabel: string;
  statValue: string;
  weightGrams?: number;
}

export const BARRELS: EquipPart[] = [
  {
    id: 'nuke', type: 'barrel', name: 'Nuke 23g', tagline: 'Front-weighted 90% tungsten',
    desc: 'Fast, aggressive and low forgiveness. A quick ring cycle rewards brave timing.',
    price: 0, stability: -0.04, window: 0, tempo: 0.04, statLabel: 'BALANCE', statValue: 'FRONT', weightGrams: 23,
  },
  {
    id: 'iceman', type: 'barrel', name: 'Ice 24g', tagline: 'Neutral-balance 90% tungsten',
    desc: 'Smooth and repeatable. The honest all-rounder for any throw.',
    price: 0, stability: 0.04, window: 0, tempo: 0, statLabel: 'BALANCE', statValue: 'NEUTRAL', weightGrams: 24,
  },
  {
    id: 'grip', type: 'barrel', name: 'Grip 22g', tagline: 'Deep-cut ring grip',
    desc: 'A locked-in release with a bigger timing window. Built for consistency.',
    price: 350, stability: 0.08, window: 0.02, tempo: -0.02, statLabel: 'GRIP LEVEL', statValue: '4.5 / 5', weightGrams: 22,
  },
  {
    id: 'heavy', type: 'barrel', name: 'Heavy 26g', tagline: 'Heavy tungsten stopper',
    desc: 'Calm under pressure. Cuts sway and slows the ring, but times your arm.',
    price: 650, stability: 0.12, window: 0.01, tempo: -0.05, statLabel: 'GRIP LEVEL', statValue: '3.5 / 5', weightGrams: 26,
  },
];

export const SHAFTS: EquipPart[] = [
  {
    id: 'short', type: 'shaft', name: 'Short Shaft', tagline: 'Tight, fast rotation',
    desc: 'A snappier flight path with a little less sway.',
    price: 0, stability: 0.04, window: 0, tempo: 0.03, statLabel: 'LENGTH', statValue: '35 mm',
  },
  {
    id: 'medium', type: 'shaft', name: 'Medium Shaft', tagline: 'Tour standard',
    desc: 'The balanced default. No trade-offs.',
    price: 0, stability: 0, window: 0, tempo: 0, statLabel: 'LENGTH', statValue: '42 mm',
  },
  {
    id: 'long', type: 'shaft', name: 'Long Shaft', tagline: 'Wider release window',
    desc: 'More forgiveness on the pull-back, at the cost of a little drift.',
    price: 250, stability: -0.02, window: 0.025, tempo: -0.02, statLabel: 'LENGTH', statValue: '48 mm',
  },
];

export const FLIGHTS: EquipPart[] = [
  {
    id: 'standard', type: 'flight', name: 'AP27 Standard', tagline: 'All-round flight',
    desc: 'A dependable shape with a touch of stability.',
    price: 0, stability: 0.02, window: 0, tempo: 0, statLabel: 'SHAPE', statValue: 'STANDARD',
  },
  {
    id: 'slim', type: 'flight', name: 'Slim Aero', tagline: 'Low-drift profile',
    desc: 'Tighter grouping and less sway, but a stricter release.',
    price: 250, stability: 0.06, window: -0.012, tempo: 0, statLabel: 'SHAPE', statValue: 'SLIM',
  },
  {
    id: 'kite', type: 'flight', name: 'Kite Control', tagline: 'Forgiving silhouette',
    desc: 'A larger timing window for players who like to hold and focus.',
    price: 200, stability: 0, window: 0.02, tempo: 0, statLabel: 'SHAPE', statValue: 'KITE',
  },
];

export const POINTS: EquipPart[] = [
  {
    id: 'steel26', type: 'point', name: 'Steel Point 26mm', tagline: 'Classic needle',
    desc: 'A clean standard point. Reliable and sharp.',
    price: 0, stability: 0, window: 0, tempo: 0, statLabel: 'LENGTH', statValue: '26 mm',
  },
  {
    id: 'steel32', type: 'point', name: 'Steel Point 32mm', tagline: 'Longer steel',
    desc: 'Deeper board penetration with a small stability gain.',
    price: 0, stability: 0.03, window: 0, tempo: 0, statLabel: 'LENGTH', statValue: '32 mm',
  },
  {
    id: 'spiral', type: 'point', name: 'Spiral Grip 35mm', tagline: 'Finger-grip point',
    desc: 'A controlled release and calmer reticle. Recommended for big-stage nerves.',
    price: 300, stability: 0.05, window: 0.01, tempo: -0.02, statLabel: 'LENGTH', statValue: '35 mm',
  },
];

export const EQUIP_GROUPS: Record<EquipType, EquipPart[]> = {
  barrel: BARRELS,
  shaft: SHAFTS,
  flight: FLIGHTS,
  point: POINTS,
};

export function getPart(type: EquipType, id: string): EquipPart {
  return EQUIP_GROUPS[type].find((p) => p.id === id) ?? EQUIP_GROUPS[type][0];
}

export interface EquipmentMods {
  stability: number;
  window: number;
  tempo: number;
  weight: number;
}

export function getEquipmentMods(eq: Equipment): EquipmentMods {
  const parts: EquipPart[] = [
    getPart('barrel', eq.barrel),
    getPart('shaft', eq.shaft),
    getPart('flight', eq.flight),
    getPart('point', eq.point),
  ];
  return {
    stability: parts.reduce((a, p) => a + p.stability, 0),
    window: parts.reduce((a, p) => a + p.window, 0),
    tempo: parts.reduce((a, p) => a + p.tempo, 0),
    weight: getPart('barrel', eq.barrel).weightGrams ?? 23,
  };
}

export const DEFAULT_EQUIPMENT: Equipment = {
  barrel: 'nuke', shaft: 'medium', flight: 'standard', point: 'steel32',
  colPrimary: '#d6ff3f', colSecondary: '#5fe3ff', colShaft: '#d7dbe2',
};

export interface KitDef {
  id: KitId;
  name: string;
  desc: string;
  price: number;
  swatches: [string, string];
}

export const KITS: KitDef[] = [
  { id: 'home', name: 'Home Colours', desc: 'Your created pro’s own shirt and trim on the biggest stage.', price: 0, swatches: ['#0c1b48', '#d6ff3f'] },
  { id: 'away', name: 'Away White', desc: 'A crisp alternate strip that stands out under the Ally Pally lights.', price: 300, swatches: ['#f1efe8', '#0c1b48'] },
  { id: 'blackout', name: 'Blackout Edition', desc: 'All-black stage kit with your neon trim. Pure menace.', price: 500, swatches: ['#0b0d12', '#d6ff3f'] },
];

export interface WalkOnThemeDef {
  id: WalkOnThemeId;
  name: string;
  mood: 'hype' | 'rock' | 'anthem' | 'cool' | 'classic';
  desc: string;
  price: number;
  bpm: number;
  icon: string;
  color: string;
}

export const WALK_ON_THEMES: WalkOnThemeDef[] = [
  { id: 'nuke', name: 'Electric Entry', mood: 'hype', desc: 'A slamming 126 BPM synth-bass entrance. Built for fireworks.', price: 0, bpm: 126, icon: '⚡', color: '#d6ff3f' },
  { id: 'ice', name: 'Cold Blooded', mood: 'cool', desc: 'Deep sub-bass and ice-cold plucks. Walk slow. Own the room.', price: 250, bpm: 112, icon: '❄', color: '#5fe3ff' },
  { id: 'thunder', name: 'Thunder Run', mood: 'rock', desc: 'Driving drums and distorted power chords for a heavyweight arrival.', price: 350, bpm: 108, icon: '🔥', color: '#ff7048' },
  { id: 'anthem', name: 'Stadium Roar', mood: 'anthem', desc: 'Clap-along drums, a huge lead line and eight thousand voices.', price: 300, bpm: 98, icon: '🏟', color: '#ffc552' },
  { id: 'classic', name: 'Brass Riot', mood: 'classic', desc: 'A brass-fuelled march with swagger. Old-school entrance energy.', price: 200, bpm: 120, icon: '🎺', color: '#bc8cff' },
];

export function getWalkOnTheme(id: string): WalkOnThemeDef {
  return WALK_ON_THEMES.find((t) => t.id === id) ?? WALK_ON_THEMES[0];
}

export interface VenueDef {
  id: VenueId;
  name: string;
  city: string;
  tagline: string;
  image: string;
  accent: string;
}

export const VENUES: VenueDef[] = [
  { id: 'ally-pally', name: 'Alexandra Palace', city: 'London', tagline: 'The home of the World Championship. 3,000 voices, one tiny board.', image: 'images/match-crowd.webp', accent: '#d6ff3f' },
  { id: 'winter-gardens', name: 'Winter Gardens', city: 'Blackpool', tagline: 'The Empress Ballroom. A cauldron of noise and darts heritage.', image: 'images/practice-lab.webp', accent: '#5fe3ff' },
  { id: 'crown', name: 'The Crown', city: 'Everytown', tagline: 'Warm beer, low ceiling, big opinions. Proper pub darts.', image: 'images/party-pub.webp', accent: '#ffc552' },
];

export function getVenue(id: VenueId): VenueDef {
  return VENUES.find((v) => v.id === id) ?? VENUES[0];
}

export const BASE_OWNED: string[] = [
  'barrel:nuke', 'barrel:iceman',
  'shaft:short', 'shaft:medium',
  'flight:standard',
  'point:steel26', 'point:steel32',
  'kit:home', 'walkon:nuke',
];

export function itemKey(type: EquipType | 'kit' | 'walkon', id: string): string {
  return `${type}:${id}`;
}

export interface StoreItem {
  key: string;
  type: EquipType | 'kit' | 'walkon';
  id: string;
  name: string;
  tagline: string;
  desc: string;
  price: number;
  icon: string;
  effects: string[];
  swatches?: [string, string];
}

function modEffects(p: EquipPart): string[] {
  const out: string[] = [];
  if (p.stability) out.push(`${p.stability > 0 ? '-' : '+'}${Math.round(Math.abs(p.stability) * 100)}% sway`);
  if (p.window) out.push(`${p.window > 0 ? '+' : ''}${p.window.toFixed(3)} window`);
  if (p.tempo) out.push(`${p.tempo > 0 ? '+' : ''}${Math.round(p.tempo * 100)}% ring speed`);
  return out.length ? out : ['Balanced'];
}

export const STORE_ITEMS: StoreItem[] = [
  ...BARRELS.filter((p) => p.price > 0).map((p) => ({ key: itemKey('barrel', p.id), type: 'barrel' as const, id: p.id, name: p.name, tagline: p.tagline, desc: p.desc, price: p.price, icon: '◎', effects: modEffects(p) })),
  ...SHAFTS.filter((p) => p.price > 0).map((p) => ({ key: itemKey('shaft', p.id), type: 'shaft' as const, id: p.id, name: p.name, tagline: p.tagline, desc: p.desc, price: p.price, icon: '━', effects: modEffects(p) })),
  ...FLIGHTS.filter((p) => p.price > 0).map((p) => ({ key: itemKey('flight', p.id), type: 'flight' as const, id: p.id, name: p.name, tagline: p.tagline, desc: p.desc, price: p.price, icon: '◈', effects: modEffects(p) })),
  ...POINTS.filter((p) => p.price > 0).map((p) => ({ key: itemKey('point', p.id), type: 'point' as const, id: p.id, name: p.name, tagline: p.tagline, desc: p.desc, price: p.price, icon: '➤', effects: modEffects(p) })),
  ...KITS.filter((k) => k.price > 0).map((k) => ({ key: itemKey('kit', k.id), type: 'kit' as const, id: k.id, name: k.name, tagline: 'Player kit', desc: k.desc, price: k.price, icon: '◉', effects: ['Cosmetic'], swatches: k.swatches })),
  ...WALK_ON_THEMES.filter((w) => w.price > 0).map((w) => ({ key: itemKey('walkon', w.id), type: 'walkon' as const, id: w.id, name: w.name, tagline: 'Walk-on entrance', desc: w.desc, price: w.price, icon: w.icon, effects: [`${w.bpm} BPM`, 'Original synth'] })),
];

export const COLOUR_SWATCHES: Record<'primary' | 'secondary' | 'shaft', string[]> = {
  primary: ['#d6ff3f', '#5fe3ff', '#ff5b6b', '#ffc552', '#3ce38a', '#a78bfa', '#f5f5f2', '#111318'],
  secondary: ['#5fe3ff', '#d6ff3f', '#ff5b6b', '#ffc552', '#3ce38a', '#a78bfa', '#f5f5f2', '#111318'],
  shaft: ['#d7dbe2', '#111318', '#d6ff3f', '#5fe3ff', '#ffc552', '#ff5b6b'],
};

export function isItemOwned(owned: string[], type: EquipType | 'kit' | 'walkon', id: string): boolean {
  return BASE_OWNED.includes(itemKey(type, id)) || owned.includes(itemKey(type, id));
}

export function isLoadoutOwned(owned: string[], loadout: Loadout): boolean {
  const eq = loadout.equipment;
  return (
    isItemOwned(owned, 'barrel', eq.barrel) &&
    isItemOwned(owned, 'shaft', eq.shaft) &&
    isItemOwned(owned, 'flight', eq.flight) &&
    isItemOwned(owned, 'point', eq.point) &&
    isItemOwned(owned, 'kit', loadout.kit) &&
    isItemOwned(owned, 'walkon', loadout.walkOnTheme)
  );
}

export function kitColours(pro: { shirt: string; shirtTrim: string }, kit: KitId): { shirt: string; trim: string } {
  if (kit === 'away') return { shirt: '#f1efe8', trim: pro.shirt };
  if (kit === 'blackout') return { shirt: '#0b0d12', trim: pro.shirtTrim };
  return { shirt: pro.shirt, trim: pro.shirtTrim };
}
