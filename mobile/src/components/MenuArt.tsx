import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { MENU_IMAGES } from '../data/menuImages';
import { MenuItem } from '../types';

interface Props {
  menu: MenuItem;
  big?: boolean;
  size?: number;
}

export function MenuArt({ menu, big = false, size }: Props) {
  const [failed, setFailed] = useState(false);
  const src = MENU_IMAGES[menu.n];
  const dim = size ?? (big ? 200 : 128);
  const radius = big ? 30 : 22;

  if (src && !failed) {
    return (
      <Image
        source={src}
        style={{ width: dim, height: dim, borderRadius: radius }}
        resizeMode="cover"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <View style={[styles.emoWrap, { width: dim, height: dim }]}>
      <Text style={{ fontSize: big ? 104 : 72 }}>{menu.e}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  emoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
