// Home, "Today first": the routine you have left today is the big card; body areas below; a real text field at the bottom, in thumb reach.
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Figure } from '../src/Figure';
import { deskBreak, doneToday, minutes, session } from '../src/plan';
import { SPOTS } from '../src/spots';
import { useStore } from '../src/store';
import { C, F } from '../src/theme';
import { Txt } from '../src/ui';
import { Arrow, Describe, left, useStart } from '../src/home';

const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

export default function Home() {
  const { plans } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  const { start, open } = useStart();
  const small = useWindowDimensions().height < 740;
  const daily = plans.filter((p) => !p.when), acts = plans.filter((p) => p.when === 'pre' || p.when === 'post'), desk = plans.find((p) => p.when === 'desk');
  const [first, ...rest] = [...daily].sort((a, b) => Number(left(b) > 0) - Number(left(a) > 0));
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: 16 }}>
        <View style={s.bar}><Txt style={{ fontFamily: F.x, fontSize: 20 }}>UStretch</Txt><Pressable onPress={() => router.push('/browse')} hitSlop={8}><Txt kind="strong">Browse</Txt></Pressable></View>
        <Txt kind="mut" style={{ marginTop: small ? 6 : 14, fontSize: 17 }}>{hello()}</Txt>
        <Txt kind="h1" style={[s.title, small && { fontSize: 27, lineHeight: 31 }]}>{first ? (left(first) ? 'Ready for today’s stretch?' : 'Nice work today') : 'Let’s build your first routine'}</Txt>
        <Pressable accessibilityRole="button" accessibilityLabel={first ? `Open ${first.title}` : 'Build your first routine'} onPress={() => (first ? open(first) : start())} style={({ pressed }) => [s.hero, pressed && { opacity: 0.85 }]}>
          <View style={[s.heroPic, small && { height: 96 }]}><Figure id={first ? session(first)[0]?.id ?? first.pool[0] : 'sidebend'} bg={C.sun} /></View>
          <View style={{ padding: 18, gap: 4 }}>
            <Txt style={s.kicker}>{first ? (left(first) ? `${left(first)} OF ${first.dose[3]} SESSIONS LEFT TODAY` : 'DONE FOR TODAY') : 'ABOUT 2 MINUTES TO SET UP'}</Txt>
            <Txt kind="h2" style={{ color: C.white, fontSize: 26 }}>{first ? first.title : 'Tell us what feels tight'}</Txt>
            <View style={s.heroFoot}><Txt style={{ color: '#ffffffcc', fontSize: 16 }}>{first ? `${minutes(first)} minutes · ${session(first).length} stretches` : 'Pick an area below or describe it'}</Txt><View style={s.go}><Arrow /></View></View>
          </View>
        </Pressable>
        {rest.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Open ${p.title}`} onPress={() => open(p)} style={s.row}><View style={{ flex: 1 }}><Txt kind="strong">{p.title}</Txt><Txt kind="mut">{left(p) ? `${minutes(p)} min, ${left(p)} of ${p.dose[3]} left today` : 'Done for today'}</Txt></View><Txt kind="strong" style={{ color: C.red }}>{left(p) ? 'Start' : 'Open'}</Txt></Pressable>
        ))}
        <Txt kind="h3" style={{ marginTop: 26, marginBottom: 12, fontSize: 20 }}>For your day</Txt>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={desk ? 'Start a desk break' : 'Set up desk breaks'} onPress={() => (desk ? open(desk) : router.push('/desk'))} style={({ pressed }) => [s.tile, pressed && { opacity: 0.8 }]}>
            <View style={s.tilePic}><Figure id="desklean" bg={C.note} /></View>
            <View style={{ padding: 12 }}>
              <Txt kind="strong" style={{ fontSize: 17 }}>Desk breaks</Txt>
              <Txt kind="mut" style={{ fontSize: 14 }}>{desk ? (left(desk) ? `${doneToday(desk)} of ${desk.dose[3]} today · next: ${deskBreak(desk).name.toLowerCase()}` : 'All done today') : 'Short stretches through your workday'}</Txt>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Warm up or cool down for a workout or game" onPress={() => router.push('/activity?when=pre')} style={({ pressed }) => [s.tile, pressed && { opacity: 0.8 }]}>
            <View style={s.tilePic}><Figure id="legswingfront" bg={C.note} /></View>
            <View style={{ padding: 12 }}>
              <Txt kind="strong" style={{ fontSize: 17 }}>Workouts and games</Txt>
              <Txt kind="mut" style={{ fontSize: 14 }}>Warm up before, cool down after</Txt>
            </View>
          </Pressable>
        </View>
        {acts.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Open ${p.title}`} onPress={() => open(p)} style={s.row}><View style={{ flex: 1 }}><Txt kind="strong">{p.title}</Txt><Txt kind="mut">{minutes(p)} min · {p.when === 'pre' ? 'warm-up' : 'cool-down'}</Txt></View><Txt kind="strong" style={{ color: C.red }}>Start</Txt></Pressable>
        ))}
        <Txt kind="h3" style={{ marginTop: 26, marginBottom: 12, fontSize: 20 }}>{first ? 'Something else tight?' : 'Where does it feel tight?'}</Txt>
        <View style={s.grid}>
          {SPOTS.map((x) => (
            <Pressable key={x.key} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => start(x.key)} style={({ pressed }) => [s.spot, pressed && { opacity: 0.7 }]}>
              <View style={s.spotPic}><Figure id={x.figure} bg={C.soft} /></View>
              <Txt kind="strong" style={{ fontSize: 15 }}>{x.name}</Txt>
            </Pressable>
          ))}
        </View>
      <Txt kind="mut" style={{ textAlign: 'center', marginTop: 18, fontSize: 13 }}>General stretching guidance, not medical advice.</Txt>
      </ScrollView>
      <View style={[s.foot, { paddingBottom: Math.max(bottom, 14) }]}><Describe placeholder="Or describe it in your own words" /></View>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { fontSize: 32, lineHeight: 36, marginTop: 2 },
  hero: { marginTop: 18, borderRadius: 26, backgroundColor: C.ink, overflow: 'hidden' },
  heroPic: { height: 150, backgroundColor: C.sun, paddingTop: 10 },
  kicker: { fontFamily: F.b, fontSize: 12, letterSpacing: 1, color: C.sun },
  heroFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  go: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderBottomWidth: 1, borderBottomColor: '#1d110c14' },
  tile: { flex: 1, borderRadius: 20, backgroundColor: C.white, borderWidth: 1, borderColor: '#1d110c14', overflow: 'hidden' },
  tilePic: { height: 84, backgroundColor: C.note, paddingTop: 6 },
  sport: { marginTop: 22, padding: 16, borderRadius: 22, backgroundColor: C.white, borderWidth: 1, borderColor: '#1d110c14', gap: 2 },
  half: { flex: 1, minHeight: 64, borderRadius: 16, paddingHorizontal: 16, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  spot: { flexBasis: '30%', flexGrow: 1, alignItems: 'center', gap: 6, paddingBottom: 10, overflow: 'hidden', borderRadius: 18, backgroundColor: C.white, borderWidth: 1, borderColor: '#1d110c14' },
  spotPic: { height: 72, width: '100%', backgroundColor: C.soft, paddingTop: 4 },
  foot: { paddingHorizontal: 16, paddingTop: 10, backgroundColor: C.paper, borderTopWidth: 1, borderTopColor: '#1d110c14' },
});
