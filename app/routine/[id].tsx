import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LIB } from '../../src/data';
import { Figure } from '../../src/Figure';
import { deskBreak, doseText, howOften, minutes, session, swapFor, type Item } from '../../src/plan';
import { usePlanScreen, useStore } from '../../src/store';
import { C, POS_COLOR } from '../../src/theme';
import { Bars, Btn, Footer, Go, Txt, useToast } from '../../src/ui';

const GAP = 12;
type Card = { key: string; item?: Item };

export default function Routine() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plan, lost } = usePlanScreen(id);
  const { put } = useStore();
  const { top } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const list = useRef<FlatList<Card>>(null);
  const toast = useToast();
  if (!plan) return lost ? <Redirect href="/" /> : null;

  const w = Math.min(width - 66, 420), small = height < 740;
  const cards: Card[] = [...(plan.note ? [{ key: 'note' }] : []), ...session(plan).map((item) => ({ key: item.id, item }))];
  const now = Math.min(at, cards.length - 1);
  const swap = (from: string) => {
    const to = swapFor(plan, from);
    if (!to) return toast('Nothing else fits this spot and your limits.');
    put({ ...plan, pool: plan.pool.map((x) => (x === from ? to : x)) });
    toast(`Now ${LIB[to].name}`, () => put(plan));
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <View style={{ paddingTop: top + 4, paddingHorizontal: 20 }}>
        <View style={s.bar}><Btn label="Home" onPress={() => router.dismissTo('/')} /><Btn label="Plan and reminders" onPress={() => router.push(`/plan/${plan.id}`)} /></View>
        <Bars count={cards.length} at={now} off="#e3d7c1" />
        <View style={[s.bar, { marginTop: 10 }]}><Txt kind="h2" numberOfLines={2} style={{ flex: 1, fontSize: 22 }}>{plan.when === 'desk' ? `Desk break: ${deskBreak(plan).name.toLowerCase()}` : plan.title}</Txt><Txt kind="mut">{howOften(plan)}</Txt></View>
      </View>
      <FlatList
        ref={list} data={cards} keyExtractor={(x) => x.key} horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1, marginTop: 12 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: GAP }} snapToInterval={w + GAP} decelerationRate="fast" scrollEventThrottle={32}
        onScroll={(e) => { const i = Math.max(0, Math.round(e.nativeEvent.contentOffset.x / (w + GAP))); if (i !== at) setAt(i); }}
        renderItem={({ item: { item }, index }) => {
          const where = `${index + 1} of ${cards.length}`;
          if (!item) return (
            <View style={[s.card, { width: w, backgroundColor: C.note, justifyContent: 'center' }]}>
              <Txt kind="h1" style={{ fontSize: 34, lineHeight: 36 }}>Before you start</Txt><Txt style={{ fontSize: 19, lineHeight: 27 }}>{plan.note}</Txt>
            </View>
          );
          const l = LIB[item.id];
          return (
            <View style={[s.card, { width: w, backgroundColor: POS_COLOR[l.pos] }]}>
              <View style={{ flex: 1, minHeight: 90 }}><Figure id={item.id} /></View>
              <Txt kind="h1" numberOfLines={2} adjustsFontSizeToFit accessibilityLabel={`${l.name}, ${where}`} style={{ fontSize: small ? 30 : 36, lineHeight: small ? 32 : 38 }}>{l.name}</Txt>
              <Txt kind="strong" style={{ fontSize: 19 }}>{doseText(item)}</Txt>
              {!small && <Txt>Feel it {l.feel[0].toLowerCase() + l.feel.slice(1)}.</Txt>}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                <Btn label="How to" a11y={`How to do ${l.name}`} style={s.white} onPress={() => router.push(`/howto/${item.id}?hold=${item.hold}&rounds=${item.rounds}`)} />
                <Btn label="Swap" a11y={`Swap ${l.name}`} style={s.white} onPress={() => swap(item.id)} />
              </View>
            </View>
          );
        }}
      />
      <Footer><Go label={`Start, ${minutes(plan)} min`} onPress={() => router.push(`/play/${plan.id}`)} /></Footer>
    </View>
  );
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  card: { height: '100%', borderRadius: 34, padding: 20, gap: 8, overflow: 'hidden' },
  white: { flex: 1, minHeight: 50, borderRadius: 25, backgroundColor: C.white, alignItems: 'center' },
});
