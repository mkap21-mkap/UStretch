// Desk breaks: a few short, rotating stretch breaks spread across the workday, with reminders.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { DESK_BREAKS, LIMITS } from '../src/data';
import { deskTimes, makeDeskPlan } from '../src/plan';
import { allowReminders, syncReminders } from '../src/reminders';
import { clock } from '../src/reminderTimes';
import { useStore } from '../src/store';
import { C } from '../src/theme';
import { Btn, Chevron, Chip, DayPicker, Footer, Go, Note, Seg, Txt } from '../src/ui';

const COUNT = [3, 4, 5, 6].map((v) => ({ v, n: `${v}` }));
const START = [7, 8, 9, 10].map((v) => ({ v, n: `${v} AM` }));
const END = [16, 17, 18, 19].map((v) => ({ v, n: `${v - 12} PM` }));
const MINS = [2, 3, 5].map((v) => ({ v, n: `${v} min` }));

export default function Desk() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { plans, put, setLast } = useStore();
  const old = plans.find((p) => p.id === edit) ?? plans.find((p) => p.when === 'desk');
  const [count, setCount] = useState(old?.dose[3] ?? 5);
  const [start, setStart] = useState(old?.hours?.[0] ?? 9);
  const [end, setEnd] = useState(old?.hours?.[1] ?? 17);
  const [mins, setMins] = useState(old?.mins ?? 3);
  const [days, setDays] = useState(old?.remindDays ?? [1, 2, 3, 4, 5]);
  const [limits, setLimits] = useState<string[]>(old?.limits ?? []);
  const [limitsOpen, setLimitsOpen] = useState(limits.length > 0);
  const [error, setError] = useState('');

  const build = async () => {
    const r = makeDeskPlan(count, [start, end], mins, [...days].sort(), limits, old);
    if (!r.ok) return setError(r.message);
    await allowReminders(); // the reminders are the point here, so ask now; the breaks still work without them
    put(r.plan); setLast(r.plan.id);
    syncReminders(r.plan.id, 'Desk break: a few minutes to loosen up', r.plan.reminders, r.plan.remindDays);
    router.dismissTo(`/routine/${r.plan.id}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 20 }}>
        <View>
          <Btn label="Cancel" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
          <Txt kind="h1" style={{ fontSize: 38, lineHeight: 40 }}>Desk breaks</Txt>
          <Txt kind="mut" style={{ marginTop: 4 }}>A few minutes at a time, right at your desk. Each break works a different area, so by the end of the day you’ve covered it all.</Txt>
        </View>
        {!!error && <View accessibilityLiveRegion="assertive"><Note>{error}</Note></View>}
        <View><Txt kind="h3" style={{ marginBottom: 8 }}>Breaks a day</Txt><Seg label="Breaks a day" options={COUNT} value={count} onChange={setCount} /></View>
        <View style={{ gap: 8 }}>
          <Txt kind="h3">Your workday</Txt>
          <Txt kind="mut">Starts</Txt><Seg label="Start of your workday" options={START} value={start} onChange={setStart} />
          <Txt kind="mut">Ends</Txt><Seg label="End of your workday" options={END} value={end} onChange={setEnd} />
          <Txt kind="mut">Reminders at {deskTimes(count, start, end).map(clock).join(', ')}.</Txt>
        </View>
        <View style={{ gap: 8 }}><Txt kind="h3">Which days?</Txt><DayPicker days={days} onToggle={(d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])} /></View>
        <View><Txt kind="h3" style={{ marginBottom: 8 }}>Each break</Txt><Seg label="Each break" options={MINS} value={mins} onChange={setMins} /></View>
        <View style={{ gap: 6 }}>
          <Txt kind="h3">What the breaks cover</Txt>
          <Txt kind="mut">{DESK_BREAKS.map((b) => b.name.toLowerCase()).join(' · ')}</Txt>
        </View>
        <View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: limitsOpen }} onPress={() => setLimitsOpen(!limitsOpen)} style={s.more}>
            <Txt kind="h3">Anything to work around?{limits.length ? ` (${limits.length})` : ''}</Txt><Chevron open={limitsOpen} />
          </Pressable>
          {limitsOpen && <View style={s.wrap}>{LIMITS.map(([k, n]) => <Chip key={k} label={n} on={limits.includes(k)} onPress={() => setLimits(limits.includes(k) ? limits.filter((x) => x !== k) : [...limits, k])} />)}</View>}
        </View>
      </ScrollView>
      <Footer><Go label={old ? 'Save desk breaks' : 'Start desk breaks'} onPress={build} /></Footer>
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  more: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
