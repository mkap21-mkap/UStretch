// Warm-up before, or cool-down after, a workout, practice or game.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ACTIVITIES, LIMITS } from '../src/data';
import { makeActivityPlan } from '../src/plan';
import { syncReminders } from '../src/reminders';
import { useStore } from '../src/store';
import { C } from '../src/theme';
import { Btn, Chevron, Chip, Footer, Go, Note, Seg, Txt } from '../src/ui';

const WHEN = [{ v: 'pre' as const, n: 'Before' }, { v: 'post' as const, n: 'After' }];
const MINS = [5, 10, 15].map((v) => ({ v, n: `${v} min` }));

export default function Activity() {
  const q = useLocalSearchParams<{ when?: string; act?: string; edit?: string }>();
  const { plans, put, setLast } = useStore();
  const old = plans.find((p) => p.id === q.edit);
  const [when, setWhen] = useState<'pre' | 'post'>(old?.when === 'post' || (!old && q.when === 'post') ? 'post' : 'pre');
  const [act, setAct] = useState<string | null>(old?.activity ?? q.act ?? null);
  const [mins, setMins] = useState(old?.mins ?? 10);
  const [limits, setLimits] = useState<string[]>(old?.limits ?? []);
  const [limitsOpen, setLimitsOpen] = useState(limits.length > 0);
  const [error, setError] = useState('');

  const build = () => {
    const r = makeActivityPlan(act ?? '', when, mins, limits, old);
    if (!r.ok) return setError(r.message);
    put(r.plan); setLast(r.plan.id);
    if (r.plan.reminders.length) syncReminders(r.plan.id, r.plan.title, r.plan.reminders, r.plan.remindDays);
    router.dismissTo(`/routine/${r.plan.id}`);
  };
  const group = (g: string) => (
    <View key={g} style={{ gap: 8 }}>
      <Txt kind="mut" style={{ fontSize: 15 }}>{g}</Txt>
      <View style={s.wrap}>{ACTIVITIES.filter((a) => a.group === g).map((a) => <Chip key={a.key} label={a.name} on={act === a.key} onPress={() => { setError(''); setAct(a.key); }} />)}</View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 20 }}>
        <View>
          <Btn label="Cancel" onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
          <Txt kind="h1" style={{ fontSize: 38, lineHeight: 40 }}>{when === 'pre' ? 'Warm up' : 'Cool down'}</Txt>
          <Txt kind="mut" style={{ marginTop: 4 }}>{when === 'pre'
            ? 'Moving stretches that get your body ready. No long holds, so you keep your power.'
            : 'Easy, longer holds while you’re still warm, to help you loosen off.'}</Txt>
        </View>
        {!!error && <View accessibilityLiveRegion="assertive"><Note>{error}</Note></View>}
        <View><Txt kind="h3" style={{ marginBottom: 8 }}>Before or after?</Txt><Seg label="Before or after" options={WHEN} value={when} onChange={setWhen} /></View>
        <View style={{ gap: 12 }}>
          <Txt kind="h3">What are you doing?</Txt>
          {group('Workouts')}
          {group('Sports')}
        </View>
        <View><Txt kind="h3" style={{ marginBottom: 8 }}>How long?</Txt><Seg label="How long" options={MINS} value={mins} onChange={setMins} /></View>
        <View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: limitsOpen }} onPress={() => setLimitsOpen(!limitsOpen)} style={s.more}>
            <Txt kind="h3">Anything to work around?{limits.length ? ` (${limits.length})` : ''}</Txt><Chevron open={limitsOpen} />
          </Pressable>
          {limitsOpen && <View style={s.wrap}>{LIMITS.map(([k, n]) => <Chip key={k} label={n} on={limits.includes(k)} onPress={() => setLimits(limits.includes(k) ? limits.filter((x) => x !== k) : [...limits, k])} />)}</View>}
        </View>
      </ScrollView>
      <Footer><Go label={old ? 'Rebuild it' : when === 'pre' ? 'Build my warm-up' : 'Build my cool-down'} onPress={build} /></Footer>
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  more: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
