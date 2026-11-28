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
  | 'teamTally';
