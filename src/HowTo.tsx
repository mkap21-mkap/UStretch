import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LIB } from './data';
import { Figure } from './Figure';
import { walkthrough } from './plan';
import { C, POS_COLOR } from './theme';
import { Bars, Btn, Txt } from './ui';

/** One step at a time, with the picture above. */
export function HowTo({ id, dose, flip, top = 0, done, onClose }: { id: string; dose?: { hold: number; rounds: number }; flip?: boolean; top?: number; done: string; onClose: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const [at, setAt] = useState(0);
  const l = LIB[id], steps = walkthrough(id, dose), last = at === steps.length - 1;
  return (
    <View style={{ flex: 1, backgroundColor: POS_COLOR[l.pos], paddingTop: top }}>
      <View style={s.bar}><Txt kind="h1" numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontSize: 26, lineHeight: 30 }}>{l.name}</Txt><Btn label="Close" onPress={onClose} /></View>
      <View style={{ flex: 1, minHeight: 110, marginHorizontal: 28, marginVertical: 8 }}><Figure id={id} flip={flip} /></View>
      <View style={[s.sheet, { paddingBottom: Math.max(bottom, 16) }]}>
        <Bars count={steps.length} at={at} color={C.red} off="#eadfc9" />
        <ScrollView style={{ flexGrow: 0, height: 226 }} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
          <Txt kind="mut">Step {at + 1} of {steps.length}</Txt>
          <Txt accessibilityLiveRegion="polite" kind="h1" style={{ fontSize: 30, lineHeight: 34, letterSpacing: -0.4 }}>{steps[at]}.</Txt>
          <Txt><Txt kind="strong">Feel it: </Txt>{l.feel[0].toLowerCase() + l.feel.slice(1)}.</Txt>
          <Txt><Txt kind="strong">Avoid: </Txt>{l.avoid[0].toLowerCase() + l.avoid.slice(1)}.</Txt>
          <Txt kind="mut">Easier: {l.easier[0].toLowerCase() + l.easier.slice(1)}.</Txt>
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn label="Back" disabled={at === 0} onPress={() => setAt(at - 1)} style={[s.btn, { flex: 1, backgroundColor: C.soft }, at === 0 && { opacity: 0.4 }]} />
          <Btn label={last ? done : 'Next step'} onPress={() => (last ? onClose() : setAt(at + 1))} style={[s.btn, { flex: 2, backgroundColor: C.ink }]} textStyle={{ color: C.white, fontSize: 20 }} />
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingTop: 8 },
  sheet: { backgroundColor: C.paper, borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingTop: 22, paddingHorizontal: 24 },
  btn: { minHeight: 64, borderRadius: 32, alignItems: 'center' },
});
