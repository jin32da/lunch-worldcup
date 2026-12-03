import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { COLD, RAINF, SOUP } from '../data/menu';
import { loadLocCache, saveLocCache } from '../storage/storage';
import { LocationCache, MenuItem, WeatherKind, WeatherMode, WeatherState } from '../types';

export const INITIAL_WEATHER: WeatherState = {
  kind: null,
  temp: null,
  what: '비',
  place: '',
  failed: false,
};

export function effKind(weather: WeatherState, wMode: WeatherMode): WeatherKind | null {
  return wMode === 'auto' ? weather.kind : wMode;
}

export function classifyWeather(
  temp: number,
  code: number,
  precip: number
): { kind: WeatherKind; what: string } {
  const snow = [71, 72, 73, 74, 75, 77, 85, 86].includes(code);
  const rain =
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    (code >= 95 && code <= 99) ||
    precip > 0.1;
  if (snow || rain) return { kind: 'rain', what: snow ? '눈' : '비' };
  if (temp <= 5) return { kind: 'cold', what: '' };
  if (temp <= 12) return { kind: 'cool', what: '' };
  if (temp >= 26) return { kind: 'hot', what: '' };
  return { kind: 'mild', what: '' };
}

/** 위치 정보를 쓸 수 없을 때 쓰는 기본 좌표(서울)예요. */
export const DEFAULT_LOCATION: LocationCache = {
  lat: 37.5665,
  lon: 126.978,
  place: '서울 기준',
  t: 0,
};

async function resolveLocation(requestLocation: boolean): Promise<LocationCache> {
  const cached = await loadLocCache();
  if (cached) return cached;

  // 앱을 열자마자 위치 권한 팝업이 뜨지 않도록, 사용자가 직접 요청했을 때만 물어봐요.
  if (!requestLocation) return DEFAULT_LOCATION;

  let loc: LocationCache | null = null;
  try {
    if (Platform.OS === 'web') {
      loc = await new Promise<LocationCache | null>((res) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) return res(null);
        navigator.geolocation.getCurrentPosition(
          (p) =>
            res({
              lat: p.coords.latitude,
              lon: p.coords.longitude,
              place: '현재 위치',
              t: Date.now(),
            }),
          () => res(null),
          { timeout: 6000, maximumAge: 3600000 }
        );
      });
    } else {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<null>((res) => setTimeout(() => res(null), 6000)),
        ]);
        if (pos) {
          loc = {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            place: '현재 위치',
            t: Date.now(),
          };
        }
      }
    }
  } catch {
    loc = null;
  }

  if (loc) {
    await saveLocCache(loc);
    return loc;
  }

  return DEFAULT_LOCATION;
}

/**
 * 오늘 날씨를 가져와요.
 *
 * @param requestLocation true면 위치 권한을 요청해서 현재 위치 기준으로 조회해요.
 *   첫 진입에서는 false로 호출해 권한 팝업이 자동으로 뜨지 않게 하고, 저장된 위치가 없으면
 *   서울 기준으로 보여 줘요.
 */
export async function fetchWeather(requestLocation = false): Promise<WeatherState> {
  try {
    const loc = await resolveLocation(requestLocation);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,precipitation,weather_code&timezone=auto`;
    const res = await fetch(url);
    const json = await res.json();
    const cur = json.current;
    const k = classifyWeather(cur.temperature_2m, cur.weather_code, cur.precipitation);
    return {
      kind: k.kind,
      what: k.what,
      temp: Math.round(cur.temperature_2m),
      place: loc.place,
      failed: false,
    };
  } catch {
    return {
      kind: null,
      temp: null,
      what: '비',
      place: '',
      failed: true,
    };
  }
}

export function ctxBonus(m: MenuItem, weather: WeatherState, wMode: WeatherMode): number {
  const k = effKind(weather, wMode);
  if (k === 'rain') return (SOUP.has(m.n) ? 6 : 0) + (RAINF.has(m.n) ? 6 : 0);
  if (k === 'cold') return SOUP.has(m.n) ? 8 : 0;
  if (k === 'cool') return SOUP.has(m.n) ? 4 : 0;
  if (k === 'hot') return (COLD.has(m.n) ? 8 : 0) - (SOUP.has(m.n) ? 2 : 0);
  return 0;
}

export function lateLunch(): boolean {
  const h = new Date().getHours();
  return h >= 14 && h < 17;
}

export function isFriday(): boolean {
  return new Date().getDay() === 5;
}

export function timeBonus(m: MenuItem): number {
  return (lateLunch() && m.t.includes('가볍게') ? 3 : 0) + (isFriday() && m.t.includes('든든하게') ? 2 : 0);
}

export function ctxLabel(weather: WeatherState, wMode: WeatherMode): string {
  const k = effKind(weather, wMode);
  if (!k) {
    return weather.failed
      ? '날씨를 불러오지 못했어요. 아래에서 직접 골라 주세요.'
      : '날씨 확인 중…';
  }
  const w = weather.what || '비';
  const labels: Record<WeatherKind, string> = {
    rain: `☔ ${w} 오는 날: 국물·전·튀김 메뉴 가점`,
    cold: '🥶 추운 날: 국물 메뉴 가점',
    cool: '🧥 쌀쌀한 날: 국물 메뉴 약간 가점',
    hot: '🥵 더운 날: 시원한 메뉴 가점',
    mild: '🙂 무난한 날씨: 날씨 가점 없음',
  };
  return labels[k];
}

export function ctxReasons(w: MenuItem, weather: WeatherState, wMode: WeatherMode): string[] {
  const k = effKind(weather, wMode);
  const r: string[] = [];
  if (k === 'rain' && (SOUP.has(w.n) || RAINF.has(w.n))) {
    r.push(`${weather.what || '비'} 오는 날씨에 어울리는 메뉴예요`);
  }
  if (k === 'cold' && SOUP.has(w.n)) r.push('추운 날 따뜻한 국물 메뉴예요');
  if (k === 'cool' && SOUP.has(w.n)) r.push('쌀쌀한 날 따뜻한 국물 메뉴예요');
  if (k === 'hot' && COLD.has(w.n)) r.push('더운 날 시원한 메뉴예요');
  if (lateLunch() && w.t.includes('가볍게')) r.push('늦은 점심이라 가벼운 메뉴예요');
  if (isFriday() && w.t.includes('든든하게')) r.push('금요일이라 든든한 메뉴예요');
  return r;
}
