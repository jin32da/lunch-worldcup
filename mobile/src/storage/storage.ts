import AsyncStorage from '@react-native-async-storage/async-storage';
import { MENU } from '../data/menu';
import {
  FoodMapBuildingType,
  FoodMapPlace,
  FoodMapState,
  LocationCache,
  LogEntry,
  TasteData,
} from '../types';

export const KEYS = {
  hist: 'lunchHist',
  excl: 'lunchExcl',
  log: 'lunchLog',
  taste: 'lunchTaste',
  loc: 'lunchLoc',
  teamRoom: 'teamRoom',
  teamMine: 'teamMine',
  foodMap: 'lunchFoodMap',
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

/* =====================================================================
   나만의 맛집지도 — pastel-hex-map.js 의 반경·캐릭터·타일 배치를 그대로 저장
   (지도 모듈의 exportState() 형태에 가게 이름·한줄평을 더해 둡니다)
   ===================================================================== */
const FOOD_MAP_TYPES: FoodMapBuildingType[] = [
  'korean1f',
  'bistro1f',
  'cafe1f',
  'brunch2f',
  'grill2f',
  'rooftop2f',
];

/** 2026-12-12 이전 저장값의 건물 키(4종) → 새 6종 */
const LEGACY_FOOD_MAP_TYPES: Record<string, FoodMapBuildingType> = {
  restaurant: 'korean1f',
  cafe: 'cafe1f',
  mart: 'bistro1f',
  commercial2f: 'rooftop2f',
};

function normalizeFoodMapType(value: unknown): FoodMapBuildingType {
  if (typeof value === 'string') {
    if (FOOD_MAP_TYPES.includes(value as FoodMapBuildingType)) {
      return value as FoodMapBuildingType;
    }
    const legacy = LEGACY_FOOD_MAP_TYPES[value];
    if (legacy) return legacy;
  }
  return 'korean1f';
}

/** 2026-12-11 이전 저장값(name·memo)을 함께 읽기 위한 형태 */
type StoredFoodMapPlace = Partial<FoodMapPlace> & { name?: unknown; memo?: unknown };

export async function loadFoodMapState(): Promise<FoodMapState | null> {
  const raw = await AsyncStorage.getItem(KEYS.foodMap);
  const saved = safeParse<Partial<FoodMapState> | null>(raw, null);
  if (!saved || typeof saved !== 'object' || !Array.isArray(saved.places)) return null;

  const places: FoodMapPlace[] = (saved.places as unknown as StoredFoodMapPlace[])
    .filter((p) => p && typeof p.q === 'number' && typeof p.r === 'number')
    .map((p) => {
      // 하위 호환: 예전 값은 name(가게 이름)·memo(한줄평)만 있어요.
      // 메뉴가 없던 시절의 이름은 그대로 대표 제목(menu)으로 이어받습니다.
      const legacyName = typeof p.name === 'string' ? p.name.trim() : '';
      const legacyMemo = typeof p.memo === 'string' ? p.memo.trim() : '';
      const menu = typeof p.menu === 'string' ? p.menu.trim() : '';
      const placeName = typeof p.placeName === 'string' ? p.placeName.trim() : '';
      const note = typeof p.note === 'string' ? p.note.trim() : '';
      return {
        q: Math.round(p.q as number),
        r: Math.round(p.r as number),
        type: normalizeFoodMapType(p.type),
        menu: menu || legacyName || '내 맛집',
        placeName,
        note: note || legacyMemo,
      };
    });

  return {
    version: 1,
    radius: typeof saved.radius === 'number' ? saved.radius : 5,
    gender: saved.gender === 'female' ? 'female' : 'male',
    places,
  };
}

export async function saveFoodMapState(state: FoodMapState): Promise<void> {
  await AsyncStorage.setItem(KEYS.foodMap, JSON.stringify(state));
}

export async function clearFoodMapState(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.foodMap);
}
