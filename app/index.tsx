import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { LIB } from '../src/data';
import { Figure } from '../src/Figure';
import { doneToday, minutes, type Plan } from '../src/plan';
import { SPOTS } from '../src/spots';
import { useStore } from '../src/store';
import { C, F, POS_COLOR } from '../src/theme';
import { Btn, tap, Txt } from '../src/ui';

const left = (p: Plan) => Math.max(0, p.dose[3] - doneToday(p));

export default function Home() {
  const { plans, setDraft, setLast } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  const small = useWindowDimensions().height < 740;
  const start = (spot?: string) => { tap(); setDraft({ text: '', editing: null }); router.push(spot ? `/new?spot=${spot}` : '/new'); };
  const open = (p: Plan) => { tap(); setLast(p.id); router.push(`/routine/${p.id}`); };
  const ordered = [...plans].sort((a, b) => Number(left(b) > 0) - Number(left(a) > 0));

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <View style={s.behind} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ paddingTop: top + 2, paddingHorizontal: 20, backgroundColor: C.red }}>
          <View style={s.bar}><Txt style={{ fontFamily: F.x, fontSize: 18 }}>YouStretch</Txt><Btn label="Browse" onPress={() => router.push('/browse')} /></View>
          <Txt kind="h1" style={[s.title, small && { fontSize: 46, lineHeight: 45 }]}>What’s tight today?</Txt>
          <View style={[s.sun, small && { height: 120 }]}><Figure id="sidebend" bg={C.sun} /></View>
        </View>
        <View style={s.sheet}>
          <View style={s.grid}>
            {SPOTS.map((x) => {
              const bg = POS_COLOR[LIB[x.figure].pos];
              return (
                <Pressable key={x.key} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => start(x.key)} style={({ pressed }) => [s.tile, { backgroundColor: bg }, pressed && { opacity: 0.7 }]}>
                  <View style={{ height: 72, width: '88%' }}><Figure id={x.figure} /></View>
                  <Txt kind="strong" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 16 }}>{x.name}</Txt>
                </Pressable>
              );
            })}
          </View>
          {ordered.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Open ${p.title}`} onPress={() => open(p)} style={s.row}>
              <View style={{ flex: 1 }}>
                <Txt kind="strong">{p.title}</Txt>
                <Txt kind="mut">{left(p) ? `${minutes(p)} min, ${left(p)} of ${p.dose[3]} left today` : 'Done for today'}</Txt>
              </View>
              <View style={[s.pill, !left(p) && { backgroundColor: 'transparent' }]}><Txt kind="strong">{left(p) ? 'Start' : 'Open'}</Txt></View>
            </Pressable>
          ))}
          <Txt kind="mut" style={{ textAlign: 'center', marginTop: 8 }}>General stretching guidance, not medical advice.</Txt>
        </View>
      </ScrollView>
      <View style={[s.foot, { paddingBottom: Math.max(bottom, 16) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Describe it in your own words" onPress={() => start()} style={({ pressed }) => [s.ask, pressed && { opacity: 0.8 }]}>
          <Txt style={{ flex: 1, color: C.white, fontSize: 18 }}>{plans.length ? 'Or describe something new' : 'Or describe it'}</Txt>
          <View style={s.arrow}><Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke={C.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  behind: { position: 'absolute', top: 0, left: 0, right: 0, height: 300, backgroundColor: C.red },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 56, lineHeight: 54 },
  sun: { marginTop: 12, marginBottom: -2, height: 184, backgroundColor: C.sun, borderTopLeftRadius: 176, borderTopRightRadius: 176, paddingTop: 14, paddingBottom: 26 },
  sheet: { flexGrow: 1, marginTop: -32, backgroundColor: C.paper, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 18, paddingHorizontal: 16, paddingBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  tile: { flexGrow: 1, flexBasis: '30%', height: 114, borderRadius: 22, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 6 },
  pill: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 22, backgroundColor: C.soft },
  foot: { paddingHorizontal: 16, paddingTop: 8, backgroundColor: C.paper },
  ask: { minHeight: 60, flexDirection: 'row', alignItems: 'center', borderRadius: 30, backgroundColor: C.ink, paddingLeft: 22, paddingRight: 7 },
  arrow: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' },
});
