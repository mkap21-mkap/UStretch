// Option B, "Poster, refined": a shorter red header with a real text field in it, then a clean list of body areas.
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Figure } from '../../src/Figure';
import { minutes } from '../../src/plan';
import { SPOTS } from '../../src/spots';
import { useStore } from '../../src/store';
import { C, F } from '../../src/theme';
import { Txt } from '../../src/ui';
import { Chev, Describe, left, useStart } from './shared';

export default function HomeB() {
  const { plans } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  const { start, open } = useStart();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={{ paddingBottom: bottom + 24 }}>
      <View style={[s.head, { paddingTop: top + 8 }]}>
        <View style={s.bar}><Txt style={{ fontFamily: F.x, fontSize: 20, color: C.white }}>UStretch</Txt><Pressable onPress={() => router.push('/browse')} hitSlop={8} style={s.ghost}><Txt kind="strong" style={{ color: C.white }}>Browse</Txt></Pressable></View>
        <Txt kind="h1" style={s.title}>What’s tight today?</Txt>
        <Describe dark style={{ marginTop: 16 }} placeholder="Describe it in your own words" />
      </View>
      <View style={{ paddingHorizontal: 16 }}>
        {plans.map((p) => (
          <Pressable key={p.id} onPress={() => open(p)} style={s.today}>
            <View style={{ flex: 1 }}><Txt style={s.kicker}>{left(p) ? 'UP NEXT' : 'DONE TODAY'}</Txt><Txt kind="h3" style={{ fontSize: 20 }}>{p.title}</Txt><Txt kind="mut">{minutes(p)} min · {left(p)} of {p.dose[3]} sessions left</Txt></View>
            <View style={s.play}><Txt kind="strong">{left(p) ? 'Start' : 'Open'}</Txt></View>
          </Pressable>
        ))}
        <Txt style={s.label}>Pick an area</Txt>
        <View style={s.list}>
          {SPOTS.map((x, i) => (
            <Pressable key={x.key} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => start(x.key)} style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { backgroundColor: C.soft }]}>
              <View style={s.thumb}><Figure id={x.figure} bg={C.note} /></View>
              <View style={{ flex: 1 }}><Txt kind="strong" style={{ fontSize: 18 }}>{x.name}</Txt><Txt kind="mut" numberOfLines={1} style={{ fontSize: 14 }}>{x.issues.slice(0, 3).map((n, i) => (i ? n.toLowerCase() : n)).join(', ')}</Txt></View>
              <Chev />
            </Pressable>
          ))}
        </View>
        <Txt kind="mut" style={{ textAlign: 'center', marginTop: 18, fontSize: 13 }}>General stretching guidance, not medical advice.</Txt>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  head: { backgroundColor: C.red, paddingHorizontal: 20, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  ghost: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: '#ffffff26' },
  title: { fontSize: 40, lineHeight: 42, marginTop: 10, color: C.white },
  today: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, padding: 16, borderRadius: 20, backgroundColor: C.sun },
  kicker: { fontFamily: F.b, fontSize: 12, letterSpacing: 1, marginBottom: 2 },
  play: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 22, backgroundColor: C.white },
  label: { fontFamily: F.b, fontSize: 20, marginTop: 24, marginBottom: 10, marginLeft: 4 },
  list: { backgroundColor: C.white, borderRadius: 20, borderWidth: 1, borderColor: '#1d110c14', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingHorizontal: 12 },
  sep: { borderTopWidth: 1, borderTopColor: '#1d110c14' },
  thumb: { width: 64, height: 54, borderRadius: 14, backgroundColor: C.note, overflow: 'hidden', paddingTop: 2 },
});
