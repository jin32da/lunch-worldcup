import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Chip, GhostButton, PrimaryButton } from '../components/Buttons';
import { ScreenHeader } from '../components/ScreenHeader';
import { clearFoodMapState, loadFoodMapState, saveFoodMapState } from '../storage/storage';
import { COLORS, FONTS } from '../theme';
import { FoodMapBuildingType, FoodMapPlace, FoodMapState } from '../types';

/* =====================================================================
   나만의 맛집지도 — pastel-hex-map.js (3D 6각 타일 맵) 연동 화면
   ---------------------------------------------------------------------
   · 모듈(약 820KB)은 이 화면에 들어올 때만 /vendor/pastel-hex-map.js 로
     동적 <script> 로드해 홈 첫 로딩 속도를 건드리지 않아요.
   · useBuiltInModal: false → 모듈 자체 입력창을 끄고, 타일 클릭은
     onTileClick 으로 받아 한끼결정 스타일(주아·고운돋움) 모달에서
     메뉴(필수)·식당·카페명(선택)·한줄평(선택)을 입력해요.
   · 화면을 나갈 때 destroy() 로 WebGL·이벤트·DOM 을 정리해요.
   ===================================================================== */

type MapExportState = {
  radius?: number;
  gender?: string;
  buildings?: { q: number; r: number; type?: string; label?: string | null }[];
};

type TileClickDetail = {
  q: number;
  r: number;
  tool?: string | null;
  building?: { type?: string; label?: string | null } | null;
};

type PastelHexMapInstance = {
  setRadius: (radius: number) => unknown;
  setGender: (gender: 'male' | 'female') => unknown;
  placeBuilding: (
    q: number,
    r: number,
    type: string,
    label?: string | null
  ) => { ok: boolean; reason?: string };
  removeBuilding: (q: number, r: number) => { ok: boolean; reason?: string };
  clearBuildings: () => unknown;
  exportState: () => MapExportState;
  importState: (state: unknown) => { ok: boolean; applied?: number };
  resetView: () => unknown;
  whenReady?: () => Promise<unknown>;
  destroy: () => unknown;
};

type PastelHexMapGlobal = {
  mount: (el: HTMLElement, options: Record<string, unknown>) => PastelHexMapInstance;
};

const MODULE_URL = '/vendor/pastel-hex-map.js';
/** 모듈 말풍선 라벨 최대 길이 (모듈 normalize 기준 60자) */
const LABEL_MAX = 60;

let modulePromise: Promise<PastelHexMapGlobal> | null = null;

/** 맛집지도 화면에 들어올 때만 모듈을 불러옵니다 (이미 불러왔으면 재사용). */
function loadPastelHexMap(): Promise<PastelHexMapGlobal> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('no_dom'));
  }
  const w = window as unknown as { PastelHexMap?: PastelHexMapGlobal };
  if (w.PastelHexMap) return Promise.resolve(w.PastelHexMap);
  if (modulePromise) return modulePromise;

  modulePromise = new Promise<PastelHexMapGlobal>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = MODULE_URL;
    script.async = true;
    script.setAttribute('data-pastel-hex-map-src', '1');
    script.onload = () => {
      if (w.PastelHexMap) resolve(w.PastelHexMap);
      else {
        modulePromise = null;
        reject(new Error('missing_global'));
      }
    };
    script.onerror = () => {
      modulePromise = null;
      reject(new Error('script_error'));
    };
    document.head.appendChild(script);
  });
  return modulePromise;
}

const EMPTY_MAP: FoodMapState = { version: 1, radius: 5, gender: 'male', places: [] };

/** 건물 모양 6종 — 지도 모듈의 3D 건물을 그대로 렌더링한 썸네일 (assets/buildings) */
const BUILDING_TYPES: {
  id: FoodMapBuildingType;
  label: string;
  hint: string;
  image: ImageSourcePropType;
}[] = [
  {
    id: 'korean1f',
    label: '한식',
    hint: '1층 · 기와',
    image: require('../../assets/buildings/korean1f.png'),
  },
  {
    id: 'bistro1f',
    label: '분식',
    hint: '1층 · 천막',
    image: require('../../assets/buildings/bistro1f.png'),
  },
  {
    id: 'cafe1f',
    label: '카페',
    hint: '1층 · 파라솔',
    image: require('../../assets/buildings/cafe1f.png'),
  },
  {
    id: 'brunch2f',
    label: '브런치',
    hint: '2층 · 테라스',
    image: require('../../assets/buildings/brunch2f.png'),
  },
  {
    id: 'grill2f',
    label: '고기',
    hint: '2층 · 연통',
    image: require('../../assets/buildings/grill2f.png'),
  },
  {
    id: 'rooftop2f',
    label: '루프탑',
    hint: '2층 · 옥상',
    image: require('../../assets/buildings/rooftop2f.png'),
  },
];

/** 예전 저장값(4종) → 새 6종 (지도 모듈도 같은 규칙으로 정규화해요) */
const LEGACY_BUILDING_TYPES: Record<string, FoodMapBuildingType> = {
  restaurant: 'korean1f',
  cafe: 'cafe1f',
  mart: 'bistro1f',
  commercial2f: 'rooftop2f',
};

const RADIUS_OPTS: { value: number; label: string }[] = [
  { value: 3, label: '좁게 37' },
  { value: 5, label: '기본 91' },
  { value: 7, label: '넓게 169' },
];

/** 지도 건물 색 점 (모듈의 파스텔 팔레트와 같은 톤) */
const TYPE_DOT: Record<FoodMapBuildingType, string> = {
  korean1f: '#b06c3e',
  bistro1f: '#e4705f',
  cafe1f: '#f2b49f',
  brunch2f: '#8fa98d',
  grill2f: '#c9553c',
  rooftop2f: '#6faf97',
};

interface EditorState {
  mode: 'new' | 'edit';
  q: number;
  r: number;
  type: FoodMapBuildingType;
  menu: string;
  placeName: string;
  note: string;
}

/** 말풍선 한 줄 라벨 — 메뉴가 대표, 식당·카페명과 한줄평은 뒤에 붙여요. */
function bubbleLabel(menu: string, placeName: string, note: string): string {
  const text = [menu, placeName, note]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' · ');
  return text.length > LABEL_MAX ? `${text.slice(0, LABEL_MAX - 1)}…` : text;
}

function normalizeBuildingType(value: unknown): FoodMapBuildingType {
  if (typeof value === 'string') {
    if (BUILDING_TYPES.some((t) => t.id === value)) return value as FoodMapBuildingType;
    const legacy = LEGACY_BUILDING_TYPES[value];
    if (legacy) return legacy;
  }
  return 'korean1f';
}

function toModuleState(state: FoodMapState) {
  return {
    version: 1,
    radius: state.radius,
    gender: state.gender,
    tool: null,
    buildings: state.places.map((p) => ({
      q: p.q,
      r: p.r,
      type: p.type,
      label: bubbleLabel(p.menu, p.placeName, p.note),
    })),
  };
}

/** 모듈의 exportState() 를 앱 상태로 되돌립니다 (메뉴·식당명·한줄평은 이전 값을 이어받아요). */
function mergeFromModule(exported: MapExportState | null, prevPlaces: FoodMapPlace[]): FoodMapState {
  const prev = new Map(prevPlaces.map((p) => [`${p.q},${p.r}`, p]));
  const seen = new Set<string>();
  const places: FoodMapPlace[] = [];

  (exported?.buildings ?? []).forEach((b) => {
    if (!b || typeof b.q !== 'number' || typeof b.r !== 'number') return;
    const key = `${b.q},${b.r}`;
    if (seen.has(key)) return;
    seen.add(key);
    const old = prev.get(key);
    const label = typeof b.label === 'string' && b.label ? b.label : '';
    places.push({
      q: b.q,
      r: b.r,
      type: b.type ? normalizeBuildingType(b.type) : old?.type ?? 'korean1f',
      menu: old?.menu ?? (label || '내 맛집'),
      placeName: old?.placeName ?? '',
      note: old?.note ?? '',
    });
  });

  const radius = typeof exported?.radius === 'number' ? exported.radius : 5;
  return {
    version: 1,
    radius,
    gender: exported?.gender === 'female' ? 'female' : 'male',
    places,
  };
}

interface Props {
  onBack: () => void;
  onToast: (message: string) => void;
}

export function FoodMapScreen({ onBack, onToast }: Props) {
  const [mapState, setMapState] = useState<FoodMapState>(EMPTY_MAP);
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const hostRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const mapRef = useRef<PastelHexMapInstance | null>(null);
  const placesRef = useRef<FoodMapPlace[]>([]);
  const loadedRef = useRef(false);
  const tileClickRef = useRef<(detail: TileClickDetail) => void>(() => {});
  const mapChangeRef = useRef<(exported: MapExportState) => void>(() => {});
  const [reloadKey, setReloadKey] = useState(0);

  const handleMapChange = useCallback((exported: MapExportState) => {
    const next = mergeFromModule(exported, placesRef.current);
    placesRef.current = next.places;
    setMapState(next);
  }, []);

  const handleTileClick = useCallback(
    (detail: TileClickDetail) => {
      if (!detail || typeof detail.q !== 'number' || typeof detail.r !== 'number') return;
      // (0, 0) 은 레고 캐릭터가 서 있는 자리예요.
      if (detail.q === 0 && detail.r === 0) {
        onToast('여기는 내 캐릭터 자리예요 🙂');
        return;
      }
      const existing = placesRef.current.find((p) => p.q === detail.q && p.r === detail.r);
      if (existing) {
        setEditor({
          mode: 'edit',
          q: existing.q,
          r: existing.r,
          type: existing.type,
          menu: existing.menu,
          placeName: existing.placeName,
          note: existing.note,
        });
        return;
      }
      const buildingType = detail.building?.type;
      setEditor({
        mode: 'new',
        q: detail.q,
        r: detail.r,
        type: normalizeBuildingType(buildingType),
        menu: '',
        placeName: '',
        note: '',
      });
    },
    [onToast]
  );

  // 지도 콜백은 모듈이 붙은 뒤에도 최신 핸들러를 보도록 참조를 갱신해요.
  useEffect(() => {
    tileClickRef.current = handleTileClick;
    mapChangeRef.current = handleMapChange;
  });

  /* 웹에서만 지도를 붙입니다 — 네이티브는 WebView 래퍼가 필요해요. */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let disposed = false;
    let instance: PastelHexMapInstance | null = null;
    let readyTimer: ReturnType<typeof setTimeout> | null = null;

    const boot = async () => {
      let stored: FoodMapState | null = null;
      try {
        stored = await loadFoodMapState();
      } catch {
        stored = null;
      }
      if (disposed) return;

      const initial = stored ?? EMPTY_MAP;
      placesRef.current = initial.places;
      setMapState(initial);
      loadedRef.current = true;

      const node = hostRef.current as unknown as HTMLElement | null;
      if (!node || typeof node.appendChild !== 'function') {
        setLoadFailed(true);
        return;
      }

      try {
        const api = await loadPastelHexMap();
        if (disposed) return;

        instance = api.mount(node, {
          radius: initial.radius,
          gender: initial.gender,
          tool: null,
          showHud: false,
          useBuiltInModal: false,
          initialState: toModuleState(initial),
          onTileClick: (d: TileClickDetail) => tileClickRef.current(d),
          onChange: (s: MapExportState) => mapChangeRef.current(s),
        });
        mapRef.current = instance;
        setLoadFailed(false);

        readyTimer = setTimeout(() => {
          if (!disposed) setReady(true);
        }, 6000);
        if (instance.whenReady) {
          instance.whenReady().then(() => {
            if (disposed) return;
            if (readyTimer) clearTimeout(readyTimer);
            setReady(true);
          });
        } else {
          setReady(true);
        }
      } catch {
        if (!disposed) setLoadFailed(true);
      }
    };

    boot();

    return () => {
      disposed = true;
      if (readyTimer) clearTimeout(readyTimer);
      const target = instance ?? mapRef.current;
      mapRef.current = null;
      if (target) {
        try {
          target.destroy();
        } catch {
          // 이미 정리된 경우는 무시해요.
        }
      }
    };
  }, [reloadKey]);

  /* 지도 상태가 바뀔 때마다 기기에 저장 (빈 지도면 저장값을 지워요) */
  useEffect(() => {
    if (!loadedRef.current) return;
    if (mapState.places.length === 0) {
      clearFoodMapState().catch(() => {});
      return;
    }
    saveFoodMapState(mapState).catch(() => {});
  }, [mapState]);

  const saveEditor = useCallback(() => {
    if (!editor) return;
    const menu = editor.menu.trim();
    if (!menu) {
      onToast('메뉴를 적어 주세요');
      return;
    }

    // 모듈 onChange 가 메뉴·식당명·한줄평을 이어받도록 먼저 반영해 둡니다.
    const place: FoodMapPlace = {
      q: editor.q,
      r: editor.r,
      type: editor.type,
      menu: menu.slice(0, 24),
      placeName: editor.placeName.trim().slice(0, 24),
      note: editor.note.trim().slice(0, 40),
    };
    const nextPlaces = [
      ...placesRef.current.filter((p) => !(p.q === editor.q && p.r === editor.r)),
      place,
    ];
    placesRef.current = nextPlaces;
    setMapState((prev) => ({ ...prev, places: nextPlaces }));

    const map = mapRef.current;
    if (map) {
      const result = map.placeBuilding(
        editor.q,
        editor.r,
        editor.type,
        bubbleLabel(place.menu, place.placeName, place.note)
      );
      if (!result.ok) onToast('이 타일에는 놓을 수 없어요');
    }

    setEditor(null);
    onToast(editor.mode === 'new' ? `${place.menu}, 지도에 놓았어요 🗺️` : `${place.menu}, 저장했어요`);
  }, [editor, onToast]);

  const deletePlace = useCallback(() => {
    if (!editor) return;
    mapRef.current?.removeBuilding(editor.q, editor.r);
    setEditor(null);
    onToast('맛집을 지웠어요');
  }, [editor, onToast]);

  const changeRadius = useCallback((radius: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.setRadius(radius);
  }, []);

  const clearAll = useCallback(() => {
    mapRef.current?.clearBuildings();
    placesRef.current = [];
    setMapState((prev) => ({ ...prev, places: [] }));
    setConfirmClear(false);
    onToast('지도를 비웠어요');
  }, [onToast]);

  const retry = useCallback(() => {
    setLoadFailed(false);
    setReady(false);
    setReloadKey((n) => n + 1);
  }, []);

  if (Platform.OS !== 'web') {
    return (
      <View style={styles.root}>
        <ScreenHeader title="🗺️ 나만의 맛집지도" onBack={onBack} />
        <View style={styles.fallbackCard}>
          <Text style={styles.fallbackEmoji}>🗺️</Text>
          <Text style={styles.fallbackTitle}>3D 맛집지도는 웹에서 열려요</Text>
          <Text style={styles.fallbackBody}>
            이 화면은 3D(WebGL) 지도라서 앱인토스·웹에서는 그대로 열려요.{'\n'}
            일반 iOS·Android 앱 빌드에서는 WebView로 감싸면 같은 지도를 쓸 수 있어요.
          </Text>
        </View>
      </View>
    );
  }

  const count = mapState.places.length;

  return (
    <View style={styles.root}>
      <ScreenHeader
        title="🗺️ 나만의 맛집지도"
        onBack={onBack}
        rightLabel={count > 0 ? '전체 비우기' : undefined}
        onRight={count > 0 ? () => setConfirmClear(true) : undefined}
      />

      <Text style={styles.sub}>
        타일을 누르면 가게를 놓고, 다시 누르면 고칠 수 있어요.
      </Text>

      <View style={styles.mapWrap}>
        <View ref={hostRef} style={styles.mapHost} />
        {ready && count === 0 ? (
          <View style={styles.mapHint} pointerEvents="none">
            <Text style={styles.mapHintText}>타일을 눌러 첫 맛집을 놓아 보세요</Text>
          </View>
        ) : null}
        {!ready && !loadFailed ? (
          <View style={styles.mapLayer} pointerEvents="none">
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.mapLayerText}>지도를 그리고 있어요…</Text>
          </View>
        ) : null}
        {loadFailed ? (
          <View style={styles.mapLayer}>
            <Text style={styles.mapLayerText}>지도를 불러오지 못했어요</Text>
            <Pressable
              accessibilityRole="button"
              onPress={retry}
              style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.retryText}>다시 시도</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={styles.toolRow}>
        <Text style={styles.toolLabel}>지도 크기</Text>
        {RADIUS_OPTS.map((opt) => (
          <Chip
            key={opt.value}
            small
            label={opt.label}
            active={mapState.radius === opt.value}
            onPress={() => changeRadius(opt.value)}
          />
        ))}
      </View>

      {count > 0 ? (
        <View style={styles.listWrap}>
          <Text style={styles.listTitle}>저장된 맛집 {count}곳</Text>
          <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
            {mapState.places.map((place) => (
              <Pressable
                key={`${place.q},${place.r}`}
                accessibilityRole="button"
                onPress={() =>
                  setEditor({
                    mode: 'edit',
                    q: place.q,
                    r: place.r,
                    type: place.type,
                    menu: place.menu,
                    placeName: place.placeName,
                    note: place.note,
                  })
                }
                style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}
              >
                <View style={[styles.listDot, { backgroundColor: TYPE_DOT[place.type] }]} />
                <View style={styles.listMain}>
                  <Text style={styles.listName} numberOfLines={1}>
                    {place.menu}
                  </Text>
                  <Text style={styles.listMemo} numberOfLines={1}>
                    {[place.placeName, place.note].filter(Boolean).join(' · ') ||
                      `타일 (${place.q}, ${place.r})`}
                  </Text>
                </View>
                <Text style={styles.listEdit}>수정</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {editor ? (
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={styles.sheetTitle}>
              {editor.mode === 'new' ? '맛집 등록' : '맛집 수정'}
            </Text>
            <Text style={styles.sheetSub}>타일 ({editor.q}, {editor.r})</Text>

            <Text style={styles.fieldLabel}>건물 모양</Text>
            <View style={styles.typeGrid}>
              {BUILDING_TYPES.map((t) => {
                const active = editor.type === t.id;
                return (
                  <Pressable
                    key={t.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${t.label} 건물 (${t.hint})`}
                    onPress={() => setEditor({ ...editor, type: t.id })}
                    style={({ pressed }) => [
                      styles.typeCard,
                      active && styles.typeCardActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.typeThumbWrap, active && styles.typeThumbWrapActive]}>
                      <Image source={t.image} style={styles.typeThumb} resizeMode="contain" />
                    </View>
                    <Text style={[styles.typeCardLabel, active && styles.typeCardLabelActive]}>
                      {t.label}
                    </Text>
                    <Text style={styles.typeCardHint}>{t.hint}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>메뉴 (필수)</Text>
            <TextInput
              value={editor.menu}
              onChangeText={(text) => setEditor({ ...editor, menu: text })}
              placeholder="예: 순대국"
              placeholderTextColor={COLORS.placeholderText}
              maxLength={24}
              style={styles.input}
              accessibilityLabel="메뉴 (필수)"
            />
            {!editor.menu.trim() ? (
              <Text style={styles.fieldHint}>메뉴를 적으면 저장할 수 있어요</Text>
            ) : null}

            <Text style={styles.fieldLabel}>식당·카페명 (선택)</Text>
            <TextInput
              value={editor.placeName}
              onChangeText={(text) => setEditor({ ...editor, placeName: text })}
              placeholder="예: 김가네"
              placeholderTextColor={COLORS.placeholderText}
              maxLength={24}
              style={styles.input}
              accessibilityLabel="식당·카페명 (선택)"
            />

            <Text style={styles.fieldLabel}>한줄평 (선택)</Text>
            <TextInput
              value={editor.note}
              onChangeText={(text) => setEditor({ ...editor, note: text })}
              placeholder="예: 국물이 진해요 · 12:00~21:00"
              placeholderTextColor={COLORS.placeholderText}
              maxLength={40}
              multiline
              style={[styles.input, styles.inputMulti]}
              accessibilityLabel="한줄평"
            />

            <PrimaryButton
              label={editor.mode === 'new' ? '지도에 놓기' : '저장'}
              onPress={saveEditor}
              compact
              disabled={!editor.menu.trim()}
            />
            <View style={styles.sheetRow}>
              {editor.mode === 'edit' ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={deletePlace}
                  style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.deleteText}>삭제</Text>
                </Pressable>
              ) : null}
              <GhostButton
                label="취소"
                onPress={() => setEditor(null)}
                style={styles.cancelBtn}
              />
            </View>
            </ScrollView>
          </View>
        </View>
      ) : null}

      {confirmClear ? (
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>지도를 비울까요?</Text>
            <Text style={styles.confirmBody}>저장한 맛집 {count}곳이 모두 사라져요.</Text>
            <View style={styles.sheetRow}>
              <GhostButton
                label="취소"
                onPress={() => setConfirmClear(false)}
                style={styles.cancelBtn}
              />
              <Pressable
                accessibilityRole="button"
                onPress={clearAll}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  styles.deleteSolid,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.deleteSolidText}>비우기</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  sub: {
    fontSize: 13,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 2,
    marginBottom: 10,
  },
  mapWrap: {
    flex: 1,
    minHeight: 300,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#faf7f2',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mapHost: {
    flex: 1,
  },
  mapHint: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  mapHintText: {
    fontSize: 12.5,
    fontFamily: FONTS.body,
    color: COLORS.subText,
  },
  mapLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(250, 247, 242, 0.92)',
  },
  mapLayerText: {
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.subText,
  },
  retryBtn: {
    marginTop: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
  },
  retryText: {
    fontSize: 14,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: '#ffffff',
  },
  toolRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  toolLabel: {
    fontSize: 13,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    marginRight: 2,
  },
  overlay: {
    position: 'absolute',
    top: -12,
    left: -20,
    right: -20,
    bottom: 0,
    backgroundColor: 'rgba(25, 31, 40, 0.45)',
    justifyContent: 'flex-end',
    paddingTop: 12,
    paddingHorizontal: 12,
    zIndex: 20,
    elevation: 20,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    paddingBottom: 22,
    maxHeight: '92%',
  },
  listWrap: {
    flexShrink: 0,
    paddingBottom: 10,
  },
  listTitle: {
    fontSize: 13,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.subText,
    marginBottom: 6,
  },
  listScroll: {
    flexShrink: 0,
    maxHeight: 216,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  listDot: {
    width: 10,
    height: 10,
    borderRadius: 4,
  },
  listMain: {
    flex: 1,
    minWidth: 0,
  },
  listName: {
    fontSize: 14,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
  },
  listMemo: {
    fontSize: 12,
    fontFamily: FONTS.body,
    color: COLORS.mutedText,
    marginTop: 1,
  },
  listEdit: {
    fontSize: 12,
    fontFamily: FONTS.body,
    color: COLORS.primary,
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    textAlign: 'center',
  },
  sheetSub: {
    fontSize: 12,
    fontFamily: FONTS.body,
    color: COLORS.mutedText,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    marginTop: 10,
    marginBottom: 6,
  },
  fieldHint: {
    fontSize: 12,
    fontFamily: FONTS.body,
    color: COLORS.mutedText,
    marginTop: 5,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeCard: {
    width: '31.5%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  typeCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#eef4ff',
  },
  typeThumbWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: '#faf7f2',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  typeThumbWrapActive: {
    backgroundColor: '#e4eefc',
  },
  typeThumb: {
    width: '94%',
    height: '94%',
  },
  typeCardLabel: {
    marginTop: 4,
    fontSize: 13,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
  },
  typeCardLabelActive: {
    color: COLORS.primary,
  },
  typeCardHint: {
    fontSize: 10.5,
    fontFamily: FONTS.body,
    color: COLORS.mutedText,
    marginTop: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    fontSize: 15,
    fontFamily: FONTS.body,
    fontWeight: '400',
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  inputMulti: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  sheetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  cancelBtn: {
    flex: 1,
    marginTop: 0,
  },
  deleteBtn: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    fontSize: 15,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.danger,
  },
  deleteSolid: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.danger,
  },
  deleteSolidText: {
    fontSize: 15,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: '#ffffff',
  },
  pressed: {
    opacity: 0.8,
  },
  confirmBody: {
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    marginTop: 8,
  },
  fallbackCard: {
    marginTop: 24,
    padding: 20,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  fallbackEmoji: {
    fontSize: 40,
  },
  fallbackTitle: {
    marginTop: 10,
    fontSize: 17,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
  },
  fallbackBody: {
    marginTop: 8,
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    lineHeight: 21,
  },
});
