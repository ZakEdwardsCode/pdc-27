import type { Profile } from '../types';
import { BASE_OWNED, DEFAULT_EQUIPMENT } from '../data/equipment';

const STORAGE_KEY = 'ap27_profile_v1';

export const XP_PER_LEVEL = 160;

export function levelInfo(xp: number): { level: number; into: number; need: number; pct: number } {
  const safe = Math.max(0, xp);
  const level = Math.floor(safe / XP_PER_LEVEL) + 1;
  const into = safe % XP_PER_LEVEL;
  return { level, into, need: XP_PER_LEVEL, pct: Math.round((into / XP_PER_LEVEL) * 100) };
}

export function defaultProfile(): Profile {
  return {
    name: 'Zak_27',
    xp: 0,
    coins: 500,
    owned: [...BASE_OWNED],
    loadout: {
      equipment: { ...DEFAULT_EQUIPMENT },
      kit: 'home',
      walkOnTheme: 'nuke',
    },
    career: {
      active: false,
      completed: false,
      eliminated: false,
      roundIndex: 0,
      wins: 0,
      prize: 0,
      pro: null,
      history: [],
    },
    stats: {
      matches: 0,
      wins: 0,
      darts: 0,
      totalScored: 0,
      count180: 0,
      bestAverage: 0,
      bestCheckout: 0,
      nineDarters: 0,
    },
    best: {
      clock: null,
      bobs27: 0,
      hunt: 0,
      labAvg: 0,
      checkoutDrill: 0,
    },
    settings: {
      sound: true,
      walkOns: true,
      difficulty: 'pro',
    },
  };
}

/** Merge loaded data with defaults so older saves never crash after an update. */
export function normaliseProfile(raw: unknown): Profile {
  const base = defaultProfile();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Profile>;
  const eq = (r.loadout && r.loadout.equipment) || base.loadout.equipment;
  const owned = Array.from(new Set([...BASE_OWNED, ...(Array.isArray(r.owned) ? r.owned : [])]));
  const career = { ...base.career, ...(r.career || {}) };
  return {
    ...base,
    ...r,
    owned,
    loadout: {
      equipment: { ...base.loadout.equipment, ...eq },
      kit: (r.loadout && r.loadout.kit) || base.loadout.kit,
      walkOnTheme: (r.loadout && r.loadout.walkOnTheme) || base.loadout.walkOnTheme,
    },
    career: {
      ...career,
      history: Array.isArray(career.history) ? career.history : [],
    },
    stats: { ...base.stats, ...(r.stats || {}) },
    best: { ...base.best, ...(r.best || {}) },
    settings: { ...base.settings, ...(r.settings || {}) },
  };
}

export function loadProfile(): Profile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProfile();
    return normaliseProfile(JSON.parse(raw));
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(profile: Profile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage can be blocked in private mode; the game still works for this session.
  }
}

export function resetProfile(): Profile {
  const fresh = defaultProfile();
  saveProfile(fresh);
  return fresh;
}
