// Option A, "Calm": cream page, one search-style field at the top, white cards with a figure each.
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

export default function HomeA() {
  const { plans } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  const { start, open } = useStart();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: bottom + 24 }}>
      <View style={s.bar}>
        <Txt style={{ fontFamily: F.x, fontSize: 20 }}><Txt style={{ fontFamily: F.x, fontSize: 20, color: C.red }}>U</Txt>Stretch</Txt>
        <Pressable onPress={() => router.push('/browse')} hitSlop={8}><Txt kind="strong" style={{ color: C.red }}>Browse all</Txt></Pressable>
      </View>
      <Txt kind="h1" style={s.title}>What’s tight today?</Txt>
      <Describe style={{ marginTop: 16 }} />
      {plans.length > 0 && <>
        <Txt style={s.label}>YOUR ROUTINES</Txt>
        <View style={s.group}>
          {plans.map((p, i) => (
            <Pressable key={p.id} onPress={() => open(p)} style={[s.row, i > 0 && s.sep]}>
              <View style={{ flex: 1 }}><Txt kind="strong" style={{ fontSize: 17 }}>{p.title}</Txt><Txt kind="mut">{left(p) ? `${minutes(p)} min · ${left(p)} of ${p.dose[3]} left today` : 'Done for today'}</Txt></View>
              <View style={[s.start, !left(p) && { backgroundColor: C.soft }]}><Txt kind="strong" style={{ color: left(p) ? C.white : C.ink }}>{left(p) ? 'Start' : 'Open'}</Txt></View>
            </Pressable>
          ))}
        </View>
      </>}
      <Txt style={s.label}>OR PICK AN AREA</Txt>
      <View style={s.grid}>
        {SPOTS.map((x) => (
          <Pressable key={x.key} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => start(x.key)} style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}>
            <View style={s.pic}><Figure id={x.figure} bg={C.soft} /></View>
            <View style={s.cardFoot}><View style={{ flex: 1 }}><Txt kind="strong" style={{ fontSize: 17 }}>{x.name}</Txt><Txt kind="mut" style={{ fontSize: 13 }}>{x.issues.length} issues</Txt></View><Chev /></View>
          </Pressable>
        ))}
      </View>
      <Txt kind="mut" style={{ textAlign: 'center', marginTop: 20, fontSize: 13 }}>General stretching guidance, not medical advice.</Txt>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { fontSize: 36, lineHeight: 40, marginTop: 14 },
  label: { fontFamily: F.b, fontSize: 13, letterSpacing: 1, color: C.mut, marginTop: 26, marginBottom: 10 },
  group: { backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: '#1d110c14', paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70 },
  sep: { borderTopWidth: 1, borderTopColor: '#1d110c14' },
  start: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 20, backgroundColor: C.red },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { flexBasis: '47%', flexGrow: 1, backgroundColor: C.white, borderRadius: 18, borderWidth: 1, borderColor: '#1d110c14', overflow: 'hidden' },
  pic: { height: 96, backgroundColor: C.soft, paddingTop: 8 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10 },
});
