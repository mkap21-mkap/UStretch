import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Figure } from '../../src/Figure';
import { checkIn, dayKey, doneToday, streak, type Feel } from '../../src/plan';
import { usePlan, useStore } from '../../src/store';
import { C } from '../../src/theme';
import { Btn, Footer, Go, Note, Seg, Txt, Week } from '../../src/ui';

const FEELS: { v: Feel; n: string }[] = [{ v: 'Looser', n: 'Looser' }, { v: 'Same', n: 'Same' }, { v: 'Worse', n: 'Worse' }];

export default function Done() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plan = usePlan(id);
  const { put } = useStore();
  const { top } = useSafeAreaInsets();
  if (!plan) return <Redirect href="/" />;
  const n = streak(plan), daily = plan.dose[3], done = doneToday(plan), feel = plan.feel?.date === dayKey() ? plan.feel.value : null;
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <ScrollView contentContainerStyle={[s.in, { paddingTop: top + 20 }]}>
        <View style={s.disc}><Figure id="overreach" bg={C.sun} /></View>
        <Txt kind="h1" style={{ textAlign: 'center' }}>{done < daily ? `${plan.when === 'desk' ? 'Break' : 'Session'} ${done} of ${daily} done` : n > 1 ? `${n} days in a row` : 'Done for today'}</Txt>
        <View style={{ marginVertical: 26 }}><Week plan={plan} /></View>
        <Txt kind="h2" style={{ textAlign: 'center', marginBottom: 12 }}>How does it feel now?</Txt>
        <Seg label="How does it feel now" options={FEELS} value={feel} onChange={(v) => put(checkIn(plan, v))} />
        {feel === 'Worse' && <View style={{ marginTop: 14 }}><Note>Rest until it settles. Your next session has fewer rounds and shorter holds. If it stays worse, or you notice numbness or weakness, see a clinician.</Note></View>}
        {plan.level > 0 && <View style={{ marginTop: 14 }}><Note>You’ve kept this up and it’s helping, so your key stretches get one more round.</Note></View>}
        {!plan.reminders.length && <Btn label="Set a reminder" onPress={() => router.push(`/reminders/${plan.id}`)} style={{ alignSelf: 'center', marginTop: 14 }} textStyle={{ textDecorationLine: 'underline' }} />}
      </ScrollView>
      <Footer><Go label="Back to routine" onPress={() => router.dismissTo(`/routine/${plan.id}`)} /></Footer>
    </View>
  );
}
const s = StyleSheet.create({
  in: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 20 },
  disc: { width: 200, height: 200, borderRadius: 100, backgroundColor: C.sun, alignSelf: 'center', padding: 24, marginBottom: 24 },
});
