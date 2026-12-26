import type { Profile } from '../types';

export type PartyGameId = 'clock' | 'bobs27' | 'hunt';

export interface PartyGameDef {
  id: PartyGameId;
  index: string;
  title: string;
  subtitle: string;
  tagline: string;
  intro: string;
  rules: string[];
  accent: string;
  icon: 'clock' | 'bobs' | 'hunt';
  bestUnit: string;
  bestLabel: string;
}

export const PARTY_GAMES: PartyGameDef[] = [
  {
    id: 'clock',
    index: '01',
    title: 'Around the Clock',
    subtitle: 'The classic race from 1 to bull',
    tagline: '1 → 20 → BULL',
    intro: 'The oldest race in the pub. Hit every number from 1 to 20 in order, then finish on the bull. Any ring counts — singles, doubles or trebles.',
    rules: [
      'Targets go 1 → 20 in order, then the bull.',
      'Any ring of the target number counts as a hit.',
      'There are no turn changes: every dart is yours.',
      'Your timer starts on your first dart and stops on the bull.',
    ],
    accent: '#5fe3ff',
    icon: 'clock',
    bestUnit: 'FASTEST TIME',
    bestLabel: 'around the clock',
  },
  {
    id: 'bobs27',
    index: '02',
    title: "Bob's 27",
    subtitle: 'The cruellest practice game ever invented',
    tagline: 'D1 → D20 · START ON 27',
    intro: 'Start on 27 points, then throw three darts at D1, D2, D3 … all the way to D20. Every hit adds the double’s value. Every miss subtracts it.',
    rules: [
      'Start with 27 points.',
      'Throw 3 darts at each double, from D1 to D20.',
      'Each hit adds the double’s value (D1 = +2, D20 = +40).',
      'Each miss subtracts the same value. The score can go negative.',
    ],
    accent: '#ffc552',
    icon: 'bobs',
    bestUnit: 'HIGHEST SCORE',
    bestLabel: "Bob's 27",
  },
  {
    id: 'hunt',
    index: '03',
    title: '180 Hunt',
    subtitle: '27 darts. One target. Total focus.',
    tagline: '9 VISITS · ALL AT T20',
    intro: 'Nine visits, three darts each. Every dart is aimed at the treble 20. Count your T20 hits, chase maximums and see if you can beat your best.',
    rules: [
      '9 visits × 3 darts = 27 darts, all at T20.',
      'Each treble 20 adds 1 to your score.',
      'Three T20s in one visit is a 180.',
      'Your best score is the most T20s hit in 27 darts.',
    ],
    accent: '#d6ff3f',
    icon: 'hunt',
    bestUnit: 'MOST T20s',
    bestLabel: '180 hunt',
  },
];

export function getPartyGame(id: PartyGameId): PartyGameDef {
  return PARTY_GAMES.find((g) => g.id === id) ?? PARTY_GAMES[0];
}

export function formatClockTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const rest = safe - mins * 60;
  return `${mins}:${rest < 10 ? '0' : ''}${rest.toFixed(1)}`;
}

export function getPartyBest(best: Profile['best'], id: PartyGameId): number | null {
  if (id === 'clock') return best.clock;
  if (id === 'bobs27') return best.bobs27;
  return best.hunt;
}

export function formatPartyBest(best: Profile['best'], id: PartyGameId): string {
  const value = getPartyBest(best, id);
  if (value === null) return '—';
  return id === 'clock' ? formatClockTime(value) : String(value);
}
