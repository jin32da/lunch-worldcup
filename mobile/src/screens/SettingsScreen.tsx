import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, GhostButton, PrimaryButton } from '../components/Buttons';
import { CATEGORIES, MAX_EXCL, MENU } from '../data/menu';
import { COLORS } from '../theme';

interface Props {
  excl: Set<string>;
  onToggle: (name: string) => void;
  onClearAll: () => void;
  onDone: () => void;
}

export function SettingsScreen({ excl, onToggle, onClearAll, onDone }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <Text style={styles.h1}>제외할 음식</Text>
      <Text style={styles.sub}>
        못 먹거나 싫은 음식을 눌러 주세요.{'\n'}제외한 음식은 월드컵에 나오지 않아요. ({excl.size} /
        최대 {MAX_EXCL}개)
      </Text>

      {CATEGORIES.map((c) => (
        <View key={c} style={styles.group}>
          <Text style={styles.grpTitle}>{c}</Text>
          <View style={styles.chips}>
            {MENU.filter((m) => m.c === c).map((m) => (
              <Chip
                key={m.n}
                label={`${m.e} ${m.n}`}
                small
                excluded={excl.has(m.n)}
                onPress={() => onToggle(m.n)}
              />
            ))}
          </View>
        </View>
      ))}

      <PrimaryButton label="완료" onPress={onDone} />
      <GhostButton label="모두 해제" onPress={onClearAll} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  h1: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 6,
  },
  sub: {
    fontSize: 14,
    color: COLORS.subText,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
    lineHeight: 20,
  },
  group: {
    marginTop: 14,
  },
  grpTitle: {
    fontWeight: '700',
    fontSize: 15,
    color: COLORS.subText,
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
