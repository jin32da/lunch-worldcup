import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Toast } from './src/components/Toast';
import { MAX_EXCL } from './src/data/menu';
import { makeResultCode, makeRoomCode, parseRoom } from './src/logic/team';
import {
  applyRatingToTaste,
  buildPool,
  buildSlotPool,
  buildWinReasons,
  getPendingRating,
} from './src/logic/tournament';
import { INITIAL_WEATHER, fetchWeather } from './src/logic/weather';
import { DuelScreen } from './src/screens/DuelScreen';
import { FoodMapScreen } from './src/screens/FoodMapScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { IntroScreen } from './src/screens/IntroScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ShareCardScreen } from './src/screens/ShareCardScreen';
import { SlotMachineScreen } from './src/screens/SlotMachineScreen';
import { TasteScreen } from './src/screens/TasteScreen';
import {
  TeamFinishScreen,
  TeamHomeScreen,
  TeamInviteScreen,
  TeamJoinScreen,
  TeamTallyScreen,
} from './src/screens/TeamScreens';
import { WinScreen } from './src/screens/WinScreen';
import {
  EMPTY_TASTE,
  clearTasteAndLog,
  loadFoodMapState,
  loadInitialState,
  saveExcl,
  saveHist,
  saveLog,
  saveTaste,
  saveTeamMine,
  saveTeamRoom,
} from './src/storage/storage';
import { COLORS, FONTS } from './src/theme';
import { openNaverMapNearby } from './src/utils/naverMap';
import {
  LogEntry,
  MenuItem,
  Mood,
  ScreenName,
  ShareCardParams,
  TasteData,
  TeamSession,
  WeatherMode,
  WeatherState,
} from './src/types';

function MainApp() {
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<ScreenName>('intro');

  // Persisted data
  const [hist, setHist] = useState<string[]>([]);
  const [excl, setExcl] = useState<Set<string>>(new Set());
  const [log, setLog] = useState<LogEntry[]>([]);
  const [taste, setTaste] = useState<TasteData>(EMPTY_TASTE);
  const [teamRoom, setTeamRoom] = useState<string | null>(null);
  const [teamMine, setTeamMine] = useState<string | null>(null);
  /** 저장된 맛집 수 — 내 취향 화면의 🗺️ 나만의 맛집지도 배지 */
  const [foodMapCount, setFoodMapCount] = useState(0);

  // Home context
  const [picked, setPicked] = useState<Set<Mood>>(new Set());
  const [weather, setWeather] = useState<WeatherState>(INITIAL_WEATHER);
  const [wMode, setWMode] = useState<WeatherMode>('auto');

  // Tournament & Slot state
  const [pool, setPool] = useState<MenuItem[]>([]);
  const [slotPool, setSlotPool] = useState<MenuItem[]>([]);
  const [nextRound, setNextRound] = useState<MenuItem[]>([]);
  const [matchIdx, setMatchIdx] = useState(0);
  const [winner, setWinner] = useState<MenuItem | null>(null);
  const [winReasons, setWinReasons] = useState<string[]>([]);

  // Team state
  const [teamSession, setTeamSession] = useState<TeamSession | null>(null);
  const [teamResultCode, setTeamResultCode] = useState('');
  const [tallyPrefill, setTallyPrefill] = useState('');
  const [tallyAutoRun, setTallyAutoRun] = useState(false);

  // Share card
  const [shareParams, setShareParams] = useState<ShareCardParams | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 위치 권한은 사용자가 직접 요청할 때만 물어봐요.
  const [locating, setLocating] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  useEffect(() => {
    let active = true;
    loadInitialState()
      .then((data) => {
        if (!active) return;
        setHist(data.hist);
        setExcl(new Set(data.excl));
        setLog(data.log);
        setTaste(data.taste);
        setTeamRoom(data.teamRoom);
        setTeamMine(data.teamMine);
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });
    fetchWeather().then((w) => {
      if (active) setWeather(w);
    });
    return () => {
      active = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // 맛집지도에 다녀오거나 저장하면 배지 숫자를 다시 읽어요.
  useEffect(() => {
    if (screen !== 'taste') return;
    let active = true;
    loadFoodMapState()
      .then((state) => {
        if (active) setFoodMapCount(state?.places.length ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [screen]);

  // 뒤로가기 공통 처리 (웹 히스토리 · 안드로이드 하드웨어 백)
  const canShowScreen = useCallback(
    (target: ScreenName): boolean => {
      switch (target) {
        case 'shareCard':
          return Boolean(shareParams);
        case 'win':
          return Boolean(winner);
        case 'teamFinish':
          return Boolean(winner) && Boolean(teamSession);
        case 'teamInvite':
        case 'teamJoin':
          return Boolean(teamSession);
        case 'duel':
          return Boolean(pool[matchIdx] && pool[matchIdx + 1]);
        case 'slot':
          return slotPool.length > 0;
        default:
          return true;
      }
    },
    [shareParams, winner, teamSession, pool, matchIdx, slotPool.length]
  );

  /** 앱 안에서 한 단계 뒤로 (웹 히스토리를 쓸 수 없을 때의 처리) */
  const stepBackInApp = useCallback((): boolean => {
    if (screen === 'intro' || screen === 'home') return false;
    if (screen === 'shareCard' && shareParams) {
      setScreen(shareParams.returnTo);
      return true;
    }
    // 나만의 맛집지도는 '내 취향' 안에 있어요 → 뒤로 가면 내 취향으로
    if (screen === 'foodMap') {
      setScreen('taste');
      return true;
    }
    if (
      screen === 'teamInvite' ||
      screen === 'teamJoin' ||
      screen === 'teamTally' ||
      (screen === 'duel' && teamSession)
    ) {
      setScreen('teamHome');
      return true;
    }
    setTeamSession(null);
    setScreen('home');
    return true;
  }, [screen, shareParams, teamSession]);

  // 웹: 화면 전환을 브라우저 히스토리에 쌓아 뒀다가,
  // 뒤로가기(앱인토스 네비게이션 바 · iOS 스와이프 · 안드로이드 백)로 이전 화면에 돌아가요.
  const navDepthRef = useRef(0);
  const historyReadyRef = useRef(false);
  // `다시 하기`처럼 이전 화면을 남기면 안 되는 전환은 새 항목을 쌓지 않고 덮어써요.
  const navReplaceRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      if (navReplaceRef.current) {
        navReplaceRef.current = false;
        window.history.replaceState({ lw: screen, d: navDepthRef.current }, '');
        return;
      }
      const cur = window.history.state as { lw?: ScreenName; d?: number } | null;
      if (cur && cur.lw === screen) {
        navDepthRef.current = cur.d ?? 0;
        return;
      }
      if (!historyReadyRef.current || !cur || cur.lw === 'intro') {
        historyReadyRef.current = true;
        navDepthRef.current = 0;
        window.history.replaceState({ lw: screen, d: 0 }, '');
        return;
      }
      const d = navDepthRef.current + 1;
      navDepthRef.current = d;
      window.history.pushState({ lw: screen, d }, '');
    } catch {
      // 히스토리를 쓸 수 없는 환경에서는 화면 전환만 유지해요.
    }
  }, [screen]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onPopState = (event: PopStateEvent) => {
      const next = (event.state as { lw?: ScreenName; d?: number } | null) ?? null;
      // 첫 화면보다 더 뒤로 간 경우(=미니앱 종료)는 그대로 둬요.
      if (!next || !next.lw) return;
      navDepthRef.current = next.d ?? 0;
      const target = next.lw;
      setScreen(canShowScreen(target) ? target : 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [canShowScreen]);

  // Android hardware back button handling
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => stepBackInApp());
    return () => sub.remove();
  }, [stepBackInApp]);

  const pending = useMemo(() => getPendingRating(log), [log]);
  const ratedCount = useMemo(
    () => log.filter((x) => x.r === 1 || x.r === -1).length,
    [log]
  );

  const goHome = useCallback(() => {
    setTeamSession(null);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && navDepthRef.current > 0) {
      try {
        // 첫 화면(홈)까지 히스토리를 되감아요. 뒤로가기 한 번이면 앱을 나갈 수 있게요.
        window.history.go(-navDepthRef.current);
        return;
      } catch {
        // 실패하면 일반 화면 전환
      }
    }
    setScreen('home');
  }, []);

  const goBack = useCallback(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.history.back();
        return;
      } catch {
        // 히스토리를 쓸 수 없으면 인앱 처리
      }
    }
    stepBackInApp();
  }, [stepBackInApp]);

  const handleToggleMood = (mood: Mood) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(mood)) next.delete(mood);
      else next.add(mood);
      return next;
    });
  };

  const handleRate = (r: -1 | 0 | 1) => {
    const last = log[log.length - 1];
    if (!last || last.r !== undefined) return;
    const nextLog = [...log.slice(0, -1), { ...last, r }];
    setLog(nextLog);
    saveLog(nextLog);

    if (r !== 0) {
      const nextTaste = applyRatingToTaste(taste, last.n, r);
      setTaste(nextTaste);
      saveTaste(nextTaste);
      showToast(
        r > 0 ? `${last.n}, 취향에 반영했어요 😋` : `${last.n}, 당분간 덜 나오게 할게요`
      );
    }
  };

  const handleToggleExcl = (name: string) => {
    const next = new Set(excl);
    if (next.has(name)) {
      next.delete(name);
    } else {
      if (next.size >= MAX_EXCL) {
        showToast(`최대 ${MAX_EXCL}개까지 제외할 수 있어요 (16강을 만들려면 16개가 남아야 해요)`);
        return;
      }
      next.add(name);
    }
    setExcl(next);
    saveExcl([...next]);
  };

  const handleClearExcl = () => {
    const empty = new Set<string>();
    setExcl(empty);
    saveExcl([]);
  };

  const handleResetTaste = () => {
    setTaste(EMPTY_TASTE);
    setLog([]);
    clearTasteAndLog();
    showToast('취향 기록을 지웠어요');
  };

  const startSolo = () => {
    // 우승 화면에서 `다시 하기`를 눌렀다면 이전 우승·대결 화면을 히스토리에 남기지 않아요.
    if (Platform.OS === 'web' && screen === 'win') navReplaceRef.current = true;
    const nextPool = buildPool({ excl, hist, taste, picked, weather, wMode });
    setTeamSession(null);
    setPool(nextPool);
    setNextRound([]);
    setMatchIdx(0);
    setScreen('duel');
  };

  const openSlot = () => {
    const nextSlot = buildSlotPool({ excl, hist, taste, picked, weather, wMode });
    setTeamSession(null);
    setSlotPool(nextSlot);
    setScreen('slot');
  };

  const refreshSlot = () => {
    const nextSlot = buildSlotPool({ excl, hist, taste, picked, weather, wMode });
    setSlotPool(nextSlot);
    showToast('새로운 15개 후보를 뽑았어요 🎲');
  };

  const finishSolo = (w: MenuItem) => {
    const nextHist = [...hist, w.n].slice(-20);
    setHist(nextHist);
    saveHist(nextHist);

    const closedLog = log.map((x) => (x.r === undefined ? { ...x, r: 0 as const } : x));
    const nextLog: LogEntry[] = [...closedLog, { n: w.n, d: Date.now() }].slice(-100);
    setLog(nextLog);
    saveLog(nextLog);

    const reasons = buildWinReasons({ winner: w, taste, picked, weather, wMode });
    setWinner(w);
    setWinReasons(reasons);
    // 결승 대결 화면은 결과 화면으로 대체해요. (대결 → 우승 → 대결 → 우승 누적 방지)
    if (screen === 'duel') navReplaceRef.current = true;
    setScreen('win');
  };

  const finishTeam = (w: MenuItem, session: TeamSession) => {
    const code = makeResultCode(session.code, w, session.lose);
    setTeamMine(code);
    saveTeamMine(code);
    setWinner(w);
    setTeamResultCode(code);
    setScreen('teamFinish');
  };

  const handlePickDuel = (winItem: MenuItem, loseItem: MenuItem) => {
    let updatedSession = teamSession;
    if (teamSession) {
      const roundSize = pool.length;
      updatedSession = {
        ...teamSession,
        lose: {
          ...teamSession.lose,
          [roundSize]: [...(teamSession.lose[roundSize] || []), loseItem],
        },
      };
      setTeamSession(updatedSession);
    }

    const updatedNext = [...nextRound, winItem];
    const nextIdx = matchIdx + 2;

    if (nextIdx >= pool.length) {
      if (updatedNext.length === 1) {
        if (updatedSession) finishTeam(updatedNext[0], updatedSession);
        else finishSolo(updatedNext[0]);
        return;
      }
      setPool(updatedNext);
      setNextRound([]);
      setMatchIdx(0);
    } else {
      setNextRound(updatedNext);
      setMatchIdx(nextIdx);
    }
  };

  // Team actions
  const handleCreateRoom = () => {
    const list = buildPool({ excl, hist, taste, picked, weather, wMode });
    const code = makeRoomCode(list);
    setTeamSession({ code, list, lose: {}, host: true });
    setTeamRoom(code);
    saveTeamRoom(code);
    setScreen('teamInvite');
  };

  const handleJoinRoom = (input: string) => {
    const parsed = parseRoom(input);
    if (!parsed.ok) {
      showToast(
        parsed.err === 'len'
          ? '메뉴 목록이 달라서 참여할 수 없어요. 방장과 같은 버전의 앱을 쓰세요.'
          : '방 코드를 찾지 못했어요. 코드를 다시 확인해 주세요.'
      );
      return;
    }
    setTeamSession({ code: parsed.code, list: parsed.list, lose: {}, host: false });
    setTeamRoom(parsed.code);
    saveTeamRoom(parsed.code);
    setScreen('teamJoin');
  };

  const startTeamPlay = () => {
    if (!teamSession) return;
    setTeamSession({ ...teamSession, lose: {} });
    setPool([...teamSession.list]);
    setNextRound([]);
    setMatchIdx(0);
    setScreen('duel');
  };

  const handleFindNearby = useCallback(
    async (menu: MenuItem) => {
      const ok = await openNaverMapNearby(menu.n);
      if (!ok) showToast('네이버 지도를 열지 못했어요');
    },
    [showToast]
  );

  // 위치 권한은 이 버튼을 눌렀을 때만 요청해요. (첫 진입 시 권한 팝업이 자동으로 뜨지 않게)
  const handleUseMyLocation = useCallback(async () => {
    if (locating) return;
    setLocating(true);
    try {
      const next = await fetchWeather(true);
      setWeather(next);
      showToast(
        next.place === '현재 위치'
          ? '지금 있는 곳 날씨로 맞췄어요 📍'
          : '위치를 확인하지 못해 서울 기준으로 보여 드려요'
      );
    } finally {
      setLocating(false);
    }
  }, [locating, showToast]);

  const openTally = (prefill = '') => {
    const startText = prefill || (teamMine ? teamMine.toUpperCase() : '');
    setTallyPrefill(startText);
    setTallyAutoRun(Boolean(prefill));
    setScreen('teamTally');
  };

  if (!ready) {
    return (
      <View style={styles.boot}>
        <Image
          source={require('./assets/logo.png')}
          style={styles.bootLogo}
          resizeMode="cover"
        />
        <Text style={styles.bootTitle}>한끼결정</Text>
        <Text style={styles.bootSub}>오늘의 점심을 준비하고 있어요</Text>
        <ActivityIndicator size="small" color={COLORS.primary} style={styles.bootSpinner} />
      </View>
    );
  }

  const isIntro = screen === 'intro';

  return (
    <View style={styles.outer}>
      <StatusBar style={isIntro ? 'light' : 'dark'} />
      {isIntro ? (
        <View style={styles.introContainer}>
          <IntroScreen onStart={goHome} />
        </View>
      ) : (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          {screen === 'home' && (
          <HomeScreen
            picked={picked}
            onToggleMood={handleToggleMood}
            weather={weather}
            wMode={wMode}
            onChangeWMode={setWMode}
            pending={pending}
            onRate={handleRate}
            hist={hist}
            exclCount={excl.size}
            ratedCount={ratedCount}
            onStart={startSolo}
            onOpenSlot={openSlot}
            onOpenTeam={() => setScreen('teamHome')}
            onOpenSettings={() => setScreen('settings')}
            onOpenTaste={() => setScreen('taste')}
            onUseMyLocation={handleUseMyLocation}
            locating={locating}
          />
        )}

        {screen === 'duel' && pool[matchIdx] && pool[matchIdx + 1] && (
          <DuelScreen
            poolLength={pool.length}
            matchIndex={matchIdx}
            left={pool[matchIdx]}
            right={pool[matchIdx + 1]}
            isTeam={Boolean(teamSession)}
            excl={excl}
            onPick={handlePickDuel}
            onExit={goBack}
          />
        )}

        {screen === 'slot' && (
          <SlotMachineScreen
            candidates={slotPool}
            getReasons={(w) => buildWinReasons({ winner: w, taste, picked, weather, wMode })}
            onConfirmWinner={finishSolo}
            onFindNearby={handleFindNearby}
            onRefreshCandidates={refreshSlot}
            onBack={goBack}
          />
        )}

        {screen === 'win' && winner && (
          <WinScreen
            winner={winner}
            reasons={winReasons}
            onShareCard={() => {
              setShareParams({
                menu: winner,
                title: '오늘의 점심 우승!',
                reasons: winReasons,
                returnTo: 'home',
              });
              setScreen('shareCard');
            }}
            onFindNearby={() => handleFindNearby(winner)}
            onAgain={startSolo}
            onHome={goHome}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            excl={excl}
            onToggle={handleToggleExcl}
            onClearAll={handleClearExcl}
            onDone={goHome}
            onBack={goBack}
          />
        )}

        {screen === 'taste' && (
          <TasteScreen
            taste={taste}
            foodMapCount={foodMapCount}
            onOpenFoodMap={() => setScreen('foodMap')}
            onBack={goBack}
            onReset={handleResetTaste}
          />
        )}

        {screen === 'foodMap' && <FoodMapScreen onBack={goBack} onToast={showToast} />}

        {screen === 'shareCard' && shareParams && (
          <ShareCardScreen
            params={shareParams}
            onBack={goBack}
            onToast={showToast}
          />
        )}

        {screen === 'teamHome' && (
          <TeamHomeScreen
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onOpenTally={() => openTally('')}
            onHome={goHome}
          />
        )}

        {screen === 'teamInvite' && teamSession && (
          <TeamInviteScreen
            session={teamSession}
            onStartPlay={startTeamPlay}
            onBack={goBack}
            onToast={showToast}
          />
        )}

        {screen === 'teamJoin' && teamSession && (
          <TeamJoinScreen
            session={teamSession}
            excl={excl}
            onStartPlay={startTeamPlay}
            onBack={goBack}
          />
        )}

        {screen === 'teamFinish' && winner && teamSession && (
          <TeamFinishScreen
            winner={winner}
            resultCode={teamResultCode}
            isHost={teamSession.host}
            onOpenTally={(prefill) => openTally(prefill)}
            onHome={goHome}
            onBack={goBack}
            onToast={showToast}
          />
        )}

        {screen === 'teamTally' && (
          <TeamTallyScreen
            initialText={tallyPrefill}
            autoRun={tallyAutoRun}
            roomCode={teamRoom}
            onShareTeamCard={(menu, reasons) => {
              setShareParams({
                menu,
                title: '오늘 팀 점심은!',
                reasons,
                returnTo: 'teamHome',
              });
              setScreen('shareCard');
            }}
            onFindNearby={handleFindNearby}
            onBack={goBack}
          />
        )}
        </SafeAreaView>
      )}

      <Toast message={toastMsg} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
  },
  introContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  boot: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bootLogo: {
    width: 76,
    height: 76,
    borderRadius: 20,
  },
  bootTitle: {
    marginTop: 18,
    color: COLORS.text,
    fontSize: 18,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  bootSub: {
    marginTop: 6,
    color: COLORS.subText,
    fontSize: 14,
    fontFamily: FONTS.body,
    fontWeight: '400',
  },
  bootSpinner: {
    marginTop: 28,
  },
});
