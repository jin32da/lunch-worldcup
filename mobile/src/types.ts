export type Mood = '든든하게' | '가볍게' | '매콤하게' | '혼밥';

export type Category = '한식' | '중식' | '일식' | '양식' | '분식' | '아시안';

export interface MenuItem {
  n: string;
  e: string;
  c: Category;
  t: Mood[];
  img: string;
}

export type WeatherKind = 'rain' | 'cold' | 'cool' | 'hot' | 'mild';
export type WeatherMode = 'auto' | 'rain' | 'cold' | 'hot' | 'mild';

export interface WeatherState {
  kind: WeatherKind | null;
  temp: number | null;
  what: string;
  place: string;
  failed: boolean;
}

export interface LocationCache {
  lat: number;
  lon: number;
  place: string;
  t: number;
}

export interface LogEntry {
  n: string;
  d: number;
  r?: -1 | 0 | 1;
}

export interface TasteData {
  m: Record<string, number>;
  c: Record<string, number>;
  t: Record<string, number>;
}

export interface TeamSession {
  code: string;
  list: MenuItem[];
  lose: Record<number, MenuItem[]>;
  host: boolean;
}

export interface ShareCardParams {
  menu: MenuItem;
  title: string;
  reasons: string[];
  returnTo: 'home' | 'teamHome';
}

/** 나만의 맛집지도 — pastel-hex-map.js 지도에 놓는 건물 모양 6종 (단층 3 + 2층 3) */
export type FoodMapBuildingType =
  | 'korean1f'
  | 'bistro1f'
  | 'cafe1f'
  | 'brunch2f'
  | 'grill2f'
  | 'rooftop2f';

export interface FoodMapPlace {
  /** 6각 타일 축 좌표 (q, r) */
  q: number;
  r: number;
  /** 건물 모양 */
  type: FoodMapBuildingType;
  /** 메뉴 (필수) — 지도 말풍선·저장 목록의 대표 제목 */
  menu: string;
  /** 식당·카페명 (선택) */
  placeName: string;
  /** 한줄평 (선택) */
  note: string;
}

export interface FoodMapState {
  version: 1;
  /** 3 = 37타일 · 5 = 91타일 · 7 = 169타일 */
  radius: number;
  gender: 'male' | 'female';
  places: FoodMapPlace[];
}

export type ScreenName =
  | 'intro'
  | 'home'
  | 'duel'
  | 'slot'
  | 'win'
  | 'settings'
  | 'taste'
  | 'shareCard'
  | 'teamHome'
  | 'teamInvite'
  | 'teamJoin'
  | 'teamFinish'
  | 'teamTally'
  | 'foodMap';
