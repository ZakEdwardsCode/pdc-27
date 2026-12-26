export type NationCode = 'ENG' | 'NED' | 'WAL' | 'SCO' | 'NIR' | 'GER';
export type HairStyle = 'quiff' | 'short' | 'buzz' | 'curly' | 'long' | 'bald';
export type BeardStyle = 'none' | 'stubble' | 'full' | 'goatee';

export interface Appearance {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  beard: BeardStyle;
  glasses?: boolean;
  shirt: string;
  shirtTrim: string;
}

export interface WalkOn {
  song: string;
  artist: string;
  mood: 'hype' | 'rock' | 'anthem' | 'cool' | 'classic';
}

export interface PlayerAttrs {
  scoring: number;
  finishing: number;
  pressure: number;
  consistency: number;
}

export interface Player {
  id: string;
  name: string;
  nickname: string;
  nation: NationCode;
  rank: number;
  age: number;
  dob: string;
  /** Real 3-dart average over the last 12 months (to 23 Dec 2026). */
  avg: number;
  /** Real checkout percentage over the last 12 months. */
  checkout: number;
  /** Real treble-20 hit rate (% of darts at the 20). */
  t20: number;
  winRate: number;
  highCheckout: number;
  max180sPerMatch: number;
  walkOn: WalkOn;
  dartsUsed: string;
  titles: string;
  bio: string;
  form: Array<'W' | 'L'>;
  /** Game rating, not an official rating. */
  overall: number;
  /** Game composure rating: controls sway under pressure. */
  composure: number;
  attrs: PlayerAttrs;
  appearance: Appearance;
  accent: string;
  isCustom?: boolean;
  customTheme?: string;
  windowBonus?: number;
  /** Calibrated AI model rates (fitted so AI legs reproduce the real average and checkout %). */
  aiScoring?: number;
  aiDouble?: number;
}

export type Archetype = 'sharpshooter' | 'finisher' | 'iceman';

export interface CreatedPro {
  name: string;
  nickname: string;
  nation: NationCode;
  archetype: Archetype;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  beard: BeardStyle;
  shirt: string;
  shirtTrim: string;
}

export interface Equipment {
  barrel: string;
  shaft: string;
  flight: string;
  point: string;
  colPrimary: string;
  colSecondary: string;
  colShaft: string;
}

export type KitId = 'home' | 'away' | 'blackout';
export type WalkOnThemeId = 'nuke' | 'ice' | 'thunder' | 'anthem' | 'classic';

export interface Loadout {
  equipment: Equipment;
  kit: KitId;
  walkOnTheme: WalkOnThemeId;
}

export type DartRing = 'S' | 'D' | 'T' | 'SB' | 'DB' | 'MISS';

export interface DartResult {
  id: string;
  x: number;
  y: number;
  score: number;
  ring: DartRing;
  number: number;
  label: string;
}

export type TargetKind = 'T' | 'S' | 'D' | 'DB' | 'SB';

export interface Target {
  label: string;
  value: number;
  kind: TargetKind;
  number: number;
}

export interface SideState {
  id: string;
  name: string;
  nickname: string;
  score: number;
  sets: number;
  legs: number;
  dartsThrown: number;
  totalScored: number;
  doublesHit: number;
  checkoutAttempts: number;
  count180: number;
  count140: number;
  count100: number;
  highestCheckout: number;
  bestVisit: number;
  legDarts: number;
  legPoints: number;
  nineDarter: boolean;
}

export interface VisitState {
  darts: DartResult[];
  startScore: number;
  remaining: number;
  ended: boolean;
  bust: boolean;
}

export type Side = 'p1' | 'p2';

export interface MatchState {
  p1: SideState;
  p2: SideState;
  current: Side;
  legStarter: Side;
  visit: VisitState;
  legNumber: number;
  phase: 'throw' | 'leg_over' | 'match_over';
  legWinner?: Side;
  matchWinner?: Side;
  setJustWon: boolean;
  nextStarter: Side;
  setsToWin: number;
  legsToWin: number;
  startScore: number;
}

export interface SideSummary {
  avg: number;
  checkoutPct: number;
  count180: number;
  count140: number;
  count100: number;
  highestCheckout: number;
  bestVisit: number;
  dartsThrown: number;
  totalScored: number;
  doublesHit: number;
  checkoutAttempts: number;
  nineDarter: boolean;
}

export type VenueId = 'ally-pally' | 'winter-gardens' | 'crown';

export interface MatchConfig {
  mode: 'exhibition' | 'career';
  p1Id: string;
  p2Id: string;
  setsToWin: number;
  legsToWin: number;
  startScore: number;
  venueId: VenueId;
  eventName: string;
  roundName: string;
  difficulty: 'pro' | 'elite';
  p1Custom?: CreatedPro;
  careerRoundIndex?: number;
  prize?: number;
}

export interface MatchOutcome {
  config: MatchConfig;
  won: boolean;
  p1Name: string;
  p2Name: string;
  p1Sets: number;
  p2Sets: number;
  p1: SideSummary;
  p2: SideSummary;
  nineDarterByP1: boolean;
}

export interface CareerHistoryEntry {
  round: string;
  opponentId: string;
  opponentName: string;
  won: boolean;
  score: string;
  avg: number;
}

export interface CareerState {
  active: boolean;
  completed: boolean;
  eliminated: boolean;
  roundIndex: number;
  wins: number;
  prize: number;
  pro: CreatedPro | null;
  history: CareerHistoryEntry[];
}

export interface ProfileStats {
  matches: number;
  wins: number;
  darts: number;
  totalScored: number;
  count180: number;
  bestAverage: number;
  bestCheckout: number;
  nineDarters: number;
}

export interface Profile {
  name: string;
  xp: number;
  coins: number;
  owned: string[];
  loadout: Loadout;
  career: CareerState;
  stats: ProfileStats;
  best: {
    clock: number | null;
    bobs27: number;
    hunt: number;
    labAvg: number;
    checkoutDrill: number;
  };
  settings: {
    sound: boolean;
    walkOns: boolean;
    difficulty: 'pro' | 'elite';
  };
}
