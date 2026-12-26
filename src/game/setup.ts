import type { MatchConfig, Player, Profile } from '../types';
import { buildCustomPlayer, getPlayer } from '../data/players';
import { kitColours } from '../data/equipment';

/** Resolve the two Player objects for a match, including a career custom pro. */
export function resolveMatchPlayers(config: MatchConfig, profile: Profile): { p1: Player; p2: Player } {
  const p1 = config.mode === 'career' && config.p1Custom
    ? buildCustomPlayer(config.p1Custom, profile.career.wins, kitColours(config.p1Custom, profile.loadout.kit))
    : getPlayer(config.p1Id);
  const p2 = getPlayer(config.p2Id);
  return { p1, p2 };
}
