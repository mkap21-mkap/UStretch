import DateTimePicker from '@react-native-community/datetimepicker';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Figure } from '../../src/Figure';
import type { Plan } from '../../src/plan';
import { allowReminders, syncReminders } from '../../src/reminders';
import { clock, DEFAULT_TIMES, EVERY_DAY, MAX_TIMES, nextTime } from '../../src/reminderTimes';
import { usePlanScreen, useStore } from '../../src/store';
import { C, POS_COLOR } from '../../src/theme';
import { Btn, Chip, DayPicker, Go, Txt } from '../../src/ui';

const asDate = (t: string) => { const d = new Date(); const [h, m] = t.split(':').map(Number); d.setHours(h, m, 0, 0); return d; };
const asTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Reminders() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plan, lost } = usePlanScreen(id);
  if (!plan) return lost ? <Redirect href="/" /> : null;
  return <Editor plan={plan} />;
}

function Editor({ plan }: { plan: Plan }) {
  const { put } = useStore();
  const { bottom } = useSafeAreaInsets();
  const small = useWindowDimensions().height < 740;
  const [times, setTimes] = useState(plan.reminders.length ? plan.reminders : DEFAULT_TIMES[plan.dose[3]]);
  const [days, setDays] = useState(plan.remindDays ?? EVERY_DAY);
  const [at, setAt] = useState(0);

  const store = (reminders: string[]) => { put({ ...plan, reminders, remindDays: days }); syncReminders(plan.id, plan.title, reminders, days); router.back(); };
  const save = async () => {
    if (await allowReminders()) return store([...new Set(times)].sort());
    if (Platform.OS === 'web') return store([...new Set(times)].sort());
    Alert.alert('Notifications are off', 'Turn them on for YouStretch in Settings, then save again.', [{ text: 'Not now', style: 'cancel' }, { text: 'Open Settings', onPress: () => { Linking.openSettings().catch(() => {}); } }]);
  };
  const change = (d?: Date) => { if (d) setTimes((a) => a.map((x, i) => (i === at ? asTime(d) : x))); };

  return (
    <View style={{ flex: 1, backgroundColor: POS_COLOR.stand }}>
      <View style={{ paddingHorizontal: 24, paddingTop: 10 }}>
        <Btn label="Cancel" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
        <Txt kind="h1" style={{ fontSize: 42, lineHeight: 43 }}>When should we nudge you?</Txt>
      </View>
      {small ? <View style={{ flexGrow: 1, height: 14 }} /> : <View style={{ flex: 1, minHeight: 60, marginHorizontal: 60, marginTop: 8 }}><Figure id="wallcalf" /></View>}
      <ScrollView style={{ flexGrow: 0, flexShrink: 1, backgroundColor: C.paper, borderTopLeftRadius: 36, borderTopRightRadius: 36 }} contentContainerStyle={{ padding: 20, gap: small ? 8 : 14, paddingBottom: 4 }}>
        <View style={s.wrap}>
          {times.map((t, i) => <Chip key={i} label={clock(t)} on={i === at} onPress={() => setAt(i)} />)}
          {times.length < MAX_TIMES && <Chip label="Add" onPress={() => { setTimes([...times, nextTime(times)]); setAt(times.length); }} />}
        </View>
        {Platform.OS === 'ios'
          ? <DateTimePicker key={at} mode="time" display="spinner" themeVariant="light" textColor={C.ink} value={asDate(times[at])} onValueChange={(_, d) => change(d)} style={{ height: 170 }} />
          : <View style={{ height: 170, justifyContent: 'center' }}><Txt kind="h1" style={{ textAlign: 'center' }}>{clock(times[at])}</Txt></View>}
        <DayPicker days={days} onToggle={(d) => { const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort(); if (next.length) setDays(next); }} />
        <View style={[s.wrap, { justifyContent: 'space-between' }]}>
          {times.length > 1 ? <Btn label="Remove this time" onPress={() => { setTimes(times.filter((_, i) => i !== at)); setAt(0); }} textStyle={s.quiet} /> : <View />}
          {plan.reminders.length > 0 && <Btn label="Turn off reminders" onPress={() => store([])} textStyle={s.quiet} />}
        </View>
      </ScrollView>
      <View style={{ backgroundColor: C.paper, paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(bottom, 16) }}><Go label="Save reminders" onPress={save} /></View>
    </View>
  );
}
const s = StyleSheet.create({ wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, quiet: { color: C.mut, fontSize: 15 } });
