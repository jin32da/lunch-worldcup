import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip, GhostButton, MapButton, PrimaryButton } from '../components/Buttons';
import { MenuArt } from '../components/MenuArt';
import { ScreenHeader } from '../components/ScreenHeader';
import { MENU } from '../data/menu';
import { TallyResult, tallyCodes } from '../logic/team';
import { COLORS, FONTS } from '../theme';
import { MenuItem, TeamSession } from '../types';
import { copyToClipboard } from '../utils/platform';

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

// 1) 팀 메인 화면
export function TeamHomeScreen({
  onCreateRoom,
  onJoinRoom,
  onOpenTally,
  onHome,
}: {
  onCreateRoom: () => void;
  onJoinRoom: (input: string) => void;
  onOpenTally: () => void;
  onHome: () => void;
}) {
  const [joinInput, setJoinInput] = useState('');

  return (
    <View style={styles.root}>
      <ScreenHeader title="👥 팀 같이 하기" backLabel="← 홈으로" onBack={onHome} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sub}>
          같은 후보 16개로 각자 월드컵을 하고,{'\n'}결과를 모아 팀 점심을 정해요.
        </Text>

        <View style={styles.step}>
          <Text style={styles.stepTitle}>① 방장: 방 만들기</Text>
          <Text style={styles.note}>
            후보 16개를 뽑아 방 코드를 만들어요. 코드를 팀 단톡방에 보내세요.
          </Text>
          <PrimaryButton label="방 만들기" compact onPress={onCreateRoom} />
        </View>

        <View style={styles.step}>
          <Text style={styles.stepTitle}>② 팀원: 방 참여하기</Text>
          <TextInput
            style={styles.textarea}
            multiline
            accessibilityLabel="방 코드 입력"
            placeholder="방장이 보낸 코드(또는 메시지)를 붙여 넣으세요"
            placeholderTextColor={COLORS.placeholderText}
            value={joinInput}
            onChangeText={setJoinInput}
            textAlignVertical="top"
          />
          <PrimaryButton label="참여하기" compact onPress={() => onJoinRoom(joinInput)} />
        </View>

        <View style={styles.step}>
          <Text style={styles.stepTitle}>③ 방장: 결과 집계하기</Text>
          <Text style={styles.note}>팀원들의 결과 코드를 모아서 한 번에 집계해요.</Text>
          <GhostButton label="집계하기" onPress={onOpenTally} style={{ marginTop: 8 }} />
        </View>
      </ScrollView>
    </View>
  );
}

// 2) 방장 초대 화면
export function TeamInviteScreen({
  session,
  onStartPlay,
  onBack,
  onToast,
}: {
  session: TeamSession;
  onStartPlay: () => void;
  onBack: () => void;
  onToast: (msg: string) => void;
}) {
  const upperCode = session.code.toUpperCase();
  const msg = `🍽️ 한끼결정 같이 해요!\n방 코드: ${upperCode}\n(한끼결정 앱 → 팀원과 같이 하기 → 방 참여하기에 붙여 넣으세요)`;

  return (
    <View style={styles.root}>
      <ScreenHeader title="방이 만들어졌어요" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sub}>이 후보 16개로 모두 같은 월드컵을 해요.</Text>

        <View style={styles.chips}>
          {session.list.map((m) => (
            <Chip key={m.n} label={`${m.e} ${m.n}`} small />
          ))}
        </View>

        <View style={styles.codeBox}>
          <Text style={styles.codeText} selectable>
            {upperCode}
          </Text>
        </View>

        <PrimaryButton
          label="📋 팀원에게 보낼 글 복사"
          style={{ marginTop: 8 }}
          onPress={async () => {
            const ok = await copyToClipboard(msg);
            if (ok) onToast('복사했어요 📋');
          }}
        />
        <GhostButton label="나도 시작하기" onPress={onStartPlay} />
      </ScrollView>
    </View>
  );
}

// 3) 팀원 참여 확인 화면
export function TeamJoinScreen({
  session,
  excl,
  onStartPlay,
  onBack,
}: {
  session: TeamSession;
  excl: Set<string>;
  onStartPlay: () => void;
  onBack: () => void;
}) {
  const bad = session.list.filter((m) => excl.has(m.n));

  return (
    <View style={styles.root}>
      <ScreenHeader title="방에 참여했어요" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sub}>후보 16개로 월드컵을 시작해요.</Text>

        <View style={styles.chips}>
          {session.list.map((m) => (
            <Chip key={m.n} label={`${m.e} ${m.n}`} small warn={excl.has(m.n)} />
          ))}
        </View>

        {bad.length > 0 && (
          <Text style={styles.warnNote}>
            🚫 내가 제외한 메뉴가 {bad.length}개 있어요 ({bad.map((m) => m.n).join(', ')}).{' '}
            대결에서 &quot;못 먹는 메뉴&quot;로 표시되니 다른 쪽을 골라 주세요.
          </Text>
        )}

        <PrimaryButton label="시작하기" onPress={onStartPlay} />
      </ScrollView>
    </View>
  );
}

// 4) 팀 개인 선택 완료 화면
export function TeamFinishScreen({
  winner,
  resultCode,
  isHost,
  onOpenTally,
  onHome,
  onBack,
  onToast,
}: {
  winner: MenuItem;
  resultCode: string;
  isHost: boolean;
  onOpenTally: (prefill: string) => void;
  onHome: () => void;
  onBack: () => void;
  onToast: (msg: string) => void;
}) {
  const upper = resultCode.toUpperCase();

  return (
    <View style={styles.root}>
      <ScreenHeader title="내 선택 결과 👥" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.winScroll} showsVerticalScrollIndicator={false}>
        <View style={{ marginVertical: 10 }}>
          <MenuArt menu={winner} big />
        </View>
        <Text style={styles.winName}>{winner.n}</Text>
        <Text style={styles.sub}>내 우승 메뉴예요. 팀 결과는 집계 후에 정해져요.</Text>

        <View style={[styles.step, { width: '100%' }]}>
          <Text style={styles.stepTitle}>내 결과 코드</Text>
          <View style={styles.codeBox}>
            <Text style={styles.codeText} selectable>
              {upper}
            </Text>
          </View>
          <Text style={styles.note}>방장에게 이 코드를 보내 주세요.</Text>
        </View>

        <PrimaryButton
          label="📋 결과 코드 복사"
          style={{ width: '100%' }}
          onPress={async () => {
            const ok = await copyToClipboard(`🍽️ 내 한끼결정 결과 코드: ${upper}`);
            if (ok) onToast('복사했어요 📋');
          }}
        />
        {isHost && (
          <GhostButton
            label="결과 집계하기"
            style={{ width: '100%' }}
            onPress={() => onOpenTally(upper)}
          />
        )}
        <GhostButton label="홈으로" style={{ width: '100%' }} onPress={onHome} />
      </ScrollView>
    </View>
  );
}

// 5) 방장 결과 집계 화면
export function TeamTallyScreen({
  initialText,
  autoRun,
  roomCode,
  onShareTeamCard,
  onFindNearby,
  onBack,
}: {
  initialText: string;
  autoRun: boolean;
  roomCode: string | null;
  onShareTeamCard: (menu: MenuItem, reasons: string[]) => void;
  onFindNearby: (menu: MenuItem) => void;
  onBack: () => void;
}) {
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState<TallyResult | null>(null);
  const [randomPick, setRandomPick] = useState<MenuItem | null>(null);

  const run = (src = text) => {
    setRandomPick(null);
    setResult(tallyCodes(src, roomCode));
  };

  useEffect(() => {
    if (autoRun && initialText) {
      setResult(tallyCodes(initialText, roomCode));
    }
  }, [autoRun, initialText, roomCode]);

  const soloTop = result && result.top.length === 1 ? MENU[result.top[0]] : null;

  return (
    <View style={styles.root}>
      <ScreenHeader title="결과 집계" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sub}>
          팀원들이 보낸 결과 코드를 한 줄에 하나씩 붙여 넣으세요.{'\n'}(내 코드는 미리 들어 있어요.
          중복해서 붙이지 마세요.)
        </Text>

        <TextInput
          style={[styles.textarea, { minHeight: 105 }]}
          multiline
          accessibilityLabel="팀원 결과 코드 입력"
          placeholder="LR... 코드를 한 줄에 하나씩"
          placeholderTextColor={COLORS.placeholderText}
          value={text}
          onChangeText={setText}
          textAlignVertical="top"
        />

        <PrimaryButton label="집계하기" onPress={() => run()} />

        {result && result.validCount === 0 && (
          <Text style={[styles.sub, { marginTop: 18 }]}>
            집계할 결과 코드가 없어요.
            {result.totalFound > 0 ? '\n(다른 방의 코드는 빼고 계산해요)' : ''}
          </Text>
        )}

        {result && result.validCount > 0 && (
          <View style={styles.tallyOut}>
            <Text style={styles.round}>참여 {result.validCount}명 · 팀 점심 결과</Text>

            {soloTop ? (
              <View style={styles.tallyWin}>
                <View style={{ marginVertical: 10 }}>
                  <MenuArt menu={soloTop} big />
                </View>
                <Text style={styles.winName}>{soloTop.n}</Text>
                <Text style={styles.sub}>{soloTop.c} · 오늘 팀 점심은 이거예요! 🎉</Text>
                <PrimaryButton
                  label="🖼️ 팀 결과 카드 만들기"
                  style={{ width: '100%', marginTop: 4 }}
                  onPress={() =>
                    onShareTeamCard(soloTop, [
                      `${result.validCount}명이 함께 정했어요`,
                      `총 ${result.score[result.top[0]]}점 · 1위 ${result.wins[result.top[0]] || 0}표`,
                    ])
                  }
                />
                <MapButton
                  label={`📍 주변 ${soloTop.n} 맛집 찾기 (네이버 지도)`}
                  style={{ width: '100%' }}
                  onPress={() => onFindNearby(soloTop)}
                />
              </View>
            ) : (
              <View style={styles.tallyWin}>
                <Text style={[styles.winName, { marginTop: 8 }]}>동점이에요 🤝</Text>
                <Text style={styles.sub}>
                  {result.top.map((i) => `${MENU[i].e} ${MENU[i].n}`).join(' · ')}
                </Text>
                <PrimaryButton
                  label="🎲 동점 메뉴 중 랜덤으로 정하기"
                  style={{ width: '100%', marginTop: 4 }}
                  onPress={() => {
                    const chosen = MENU[result.top[Math.floor(Math.random() * result.top.length)]];
                    setRandomPick(chosen);
                  }}
                />
                {randomPick && (
                  <View style={styles.randomBox}>
                    <MenuArt menu={randomPick} big />
                    <Text style={styles.winName}>{randomPick.n}</Text>
                    <Text style={styles.sub}>랜덤으로 뽑았어요 🎉</Text>
                    <PrimaryButton
                      label="🖼️ 팀 결과 카드 만들기"
                      style={{ width: '100%', marginTop: 4 }}
                      onPress={() =>
                        onShareTeamCard(randomPick, [
                          `${result.validCount}명이 함께 정했어요`,
                          '동점 후 랜덤 추첨으로 확정!',
                        ])
                      }
                    />
                    <MapButton
                      label={`📍 주변 ${randomPick.n} 맛집 찾기 (네이버 지도)`}
                      style={{ width: '100%' }}
                      onPress={() => onFindNearby(randomPick)}
                    />
                  </View>
                )}
              </View>
            )}

            <Text style={styles.grp}>전체 순위 (우승 3점 · 준우승 2점 · 4강 1점)</Text>
            {result.rank.slice(0, 8).map((id, k) => (
              <View key={id} style={styles.row}>
                <Text style={styles.rowName}>
                  {k + 1}. {MENU[id].e} {MENU[id].n}
                </Text>
                <Text style={styles.rowScore}>
                  {result.score[id]}점{' '}
                  <Text style={styles.rowWins}>(1위 {result.wins[id] || 0}표)</Text>
                </Text>
              </View>
            ))}

            {result.excludedCount > 0 && (
              <Text style={styles.note}>다른 방의 코드 {result.excludedCount}개는 제외했어요.</Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  winScroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 28,
  },
  sub: {
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 20,
  },
  step: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginVertical: 7,
  },
  stepTitle: {
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 6,
  },
  note: {
    color: COLORS.subText,
    fontSize: 13,
    fontFamily: FONTS.body,
    lineHeight: 18,
  },
  warnNote: {
    color: COLORS.danger,
    fontSize: 13,
    fontFamily: FONTS.body,
    marginTop: 12,
    lineHeight: 19,
  },
  textarea: {
    width: '100%',
    minHeight: 86,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 12,
    fontSize: 13,
    fontFamily: MONO,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  codeBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.accent,
    borderRadius: 14,
    padding: 14,
    marginVertical: 10,
    alignItems: 'center',
  },
  codeText: {
    fontFamily: MONO,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  round: {
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 20,
    color: COLORS.text,
    textAlign: 'center',
  },
  winName: {
    fontSize: 30,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    textAlign: 'center',
  },
  tallyOut: {
    marginTop: 20,
  },
  tallyWin: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
  },
  randomBox: {
    marginTop: 16,
    alignItems: 'center',
    width: '100%',
  },
  grp: {
    marginTop: 14,
    marginBottom: 8,
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 14,
    color: COLORS.subText,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginVertical: 4,
  },
  rowName: {
    fontSize: 15,
    fontFamily: FONTS.body,
    color: COLORS.text,
  },
  rowScore: {
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 15,
    color: COLORS.up,
  },
  rowWins: {
    fontFamily: FONTS.body,
    fontWeight: '400',
    fontSize: 12,
    color: COLORS.subText,
  },
});
