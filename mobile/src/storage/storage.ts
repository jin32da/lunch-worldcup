import AsyncStorage from '@react-native-async-storage/async-storage';
import { MENU } from '../data/menu';
import { LocationCache, LogEntry, TasteData } from '../types';

export const KEYS = {
  hist: 'lunchHist',
  excl: 'lunchExcl',
  log: 'lunchLog',
  taste: 'lunchTaste',
  loc: 'lunchLoc',
  teamRoom: 'teamRoom',
  teamMine: 'teamMine',
} as const;

export interface PersistedState {
  hist: string[];
  excl: string[];
  log: LogEntry[];
  taste: TasteData;
  teamRoom: string | null;
  teamMine: string | null;
}

export const EMPTY_TASTE: TasteData = { m: {}, c: {}, t: {} };

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function loadInitialState(): Promise<PersistedState> {
  const pairs = await AsyncStorage.multiGet([
    KEYS.hist,
    KEYS.excl,
    KEYS.log,
    KEYS.taste,
    KEYS.teamRoom,
    KEYS.teamMine,
  ]);
  const map = Object.fromEntries(pairs);
  const validNames = new Set(MENU.map((m) => m.n));

  const hist = safeParse<string[]>(map[KEYS.hist], []);
  const excl = safeParse<string[]>(map[KEYS.excl], []).filter((n) => validNames.has(n));
  const log = safeParse<LogEntry[]>(map[KEYS.log], []);
  const rawTaste = safeParse<Partial<TasteData>>(map[KEYS.taste], {});
  const taste: TasteData = {
    m: rawTaste.m ?? {},
    c: rawTaste.c ?? {},
    t: rawTaste.t ?? {},
  };

  return {
    hist,
    excl,
    log,
    taste,
    teamRoom: map[KEYS.teamRoom] || null,
    teamMine: map[KEYS.teamMine] || null,
  };
}

export async function saveHist(list: string[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.hist, JSON.stringify(list.slice(-20)));
}

export async function saveExcl(list: string[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.excl, JSON.stringify(list));
}

export async function saveLog(list: LogEntry[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.log, JSON.stringify(list.slice(-100)));
}

export async function saveTaste(taste: TasteData): Promise<void> {
  await AsyncStorage.setItem(KEYS.taste, JSON.stringify(taste));
}

export async function clearTasteAndLog(): Promise<void> {
  await AsyncStorage.multiRemove([KEYS.taste, KEYS.log]);
}

export async function loadLocCache(): Promise<LocationCache | null> {
  const raw = await AsyncStorage.getItem(KEYS.loc);
  const loc = safeParse<LocationCache | null>(raw, null);
  if (!loc || Date.now() - loc.t > 12 * 3600 * 1000) return null;
  return loc;
}

export async function saveLocCache(loc: LocationCache): Promise<void> {
  await AsyncStorage.setItem(KEYS.loc, JSON.stringify(loc));
}

export async function saveTeamRoom(code: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.teamRoom, code);
}

export async function saveTeamMine(code: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.teamMine, code);
}
