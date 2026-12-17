import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LIB } from '../../src/data';
import { Figure } from '../../src/Figure';
import { useAudioPlayer } from 'expo-audio';
import { moodFor, nextTrack, trackOf, volumeFor } from '../../src/music';
import { doneToday, doseText, howOften, minutes, perDay, session, splitIssue, type Plan } from '../../src/plan';
import { clock } from '../../src/reminderTimes';
import { usePlanScreen, useStore } from '../../src/store';
import { C, POS_COLOR } from '../../src/theme';
import { Btn, Chevron, MINS, Note, Seg, Txt, useToast, Week } from '../../src/ui';

export default function PlanSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plan, lost } = usePlanScreen(id);
  const { plans, put, remove, restore, setDraft, sound, setSound, music, setMusic, track, setTrack, pump, setPump } = useStore();
  // a short listen each time the track changes here
  const mood = moodFor(plan ?? {}), key = mood === 'pump' ? pump : track, choose = mood === 'pump' ? setPump : setTrack;
  const tune = trackOf(key, mood), preview = useAudioPlayer(tune.file), heard = useRef(false);
  useEffect(() => {
    if (!heard.current) return;
    preview.volume = volumeFor(mood); preview.seekTo(0).catch(() => {}); preview.play();
    const t = setTimeout(() => preview.pause(), 8000);
    return () => { clearTimeout(t); preview.pause(); };
  }, [key, preview]);
  const [before, setBefore] = useState<Plan | null>(null); // for undoing a removed stretch
  const toast = useToast();
  if (!plan) return lost ? <Redirect href="/" /> : null;
  const [, , , daily, advice] = plan.dose, mins = minutes(plan);

  const edit = () => { if (plan.when === 'desk') return router.push(`/desk?edit=${plan.id}`); if (plan.when) return router.push(`/activity?edit=${plan.id}`); setDraft({ ...splitIssue(plan.issue), said: '', mins: plan.mins, limits: plan.limits, editing: plan.id }); router.push('/new'); };
  const del = () => { const at = plans.indexOf(plan); router.dismissTo('/'); remove(plan.id); toast('Routine deleted', () => restore(plan, at)); };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={{ padding: 20, paddingTop: 10, paddingBottom: 40, gap: 18 }}>
      <View>
        <View style={s.bar}><Btn label="Done" onPress={() => router.back()} /><Btn label={plan.when === 'desk' ? 'Change setup' : plan.when ? 'Change activity' : 'Edit issue'} onPress={edit} /></View>
        <Txt kind="h1" style={{ fontSize: 38, lineHeight: 40 }}>{plan.title}</Txt>
        {!!plan.why && <Txt style={{ marginTop: 6 }}>{plan.why}</Txt>}
      </View>
      <Week plan={plan} />
      <Note><Txt kind="strong">{plan.when ? howOften(plan) : perDay(daily)}{!plan.when && daily > 1 ? `, ${Math.min(doneToday(plan), daily)} of ${daily} done today` : ''}.</Txt> {advice}{mins < plan.mins * 0.8 && plan.level >= 0 ? ` This plan tops out at ${mins} minutes. Add a session rather than more time.` : ''}{plan.level < 0 ? ' Eased off after your last check-in: fewer rounds, shorter holds.' : plan.level > 0 ? ' Stepped up: one more round on your key stretches.' : ''}</Note>
      <View><Txt kind="h3" style={{ marginBottom: 8 }}>Minutes each session</Txt><Seg label="Minutes each session" options={MINS} value={plan.mins} onChange={(m) => put({ ...plan, mins: m })} /></View>
      <View>
        <Pressable accessibilityRole="button" onPress={() => router.push(`/reminders/${plan.id}`)} style={s.line}>
          <Txt kind="h3" style={{ flex: 1 }}>Reminders</Txt><Txt kind="mut">{plan.reminders.length ? plan.reminders.map(clock).join(', ') : 'Off'}</Txt><View style={{ transform: [{ rotate: '-90deg' }] }}><Chevron open={false} /></View>
        </Pressable>
        <View style={s.line}><Txt kind="h3" style={{ flex: 1 }}>Music</Txt>{music && <Btn label={tune.name} a11y={`Track ${tune.name}, tap for the next one`} onPress={() => { choose(nextTrack(key, mood)); heard.current = true; }} />}<Btn label={music ? 'On' : 'Off'} a11y={`Music ${music ? 'on' : 'off'}`} onPress={() => setMusic(!music)} /></View>
        <View style={s.line}><Txt kind="h3" style={{ flex: 1 }}>Chimes</Txt><Btn label={sound ? 'On' : 'Off'} a11y={`Chimes ${sound ? 'on' : 'off'}`} onPress={() => setSound(!sound)} /></View>
      </View>
      <View>
        <View style={s.bar}><Txt kind="h2">Stretches</Txt>{before && <Btn label="Undo remove" onPress={() => { put(before); setBefore(null); }} />}</View>
        {session(plan).map((x) => (
          <View key={x.id} style={s.line}>
            <View style={[s.tile, { backgroundColor: POS_COLOR[LIB[x.id].pos] }]}><Figure id={x.id} /></View>
            <View style={{ flex: 1 }}><Txt kind="strong">{LIB[x.id].name}</Txt><Txt kind="mut">{doseText(x)}{x.key ? ' · key' : ''}</Txt></View>
            {plan.pool.length > 1 && <Btn label="Remove" a11y={`Remove ${LIB[x.id].name}`} textStyle={s.quiet} onPress={() => { setBefore(plan); put({ ...plan, pool: plan.pool.filter((y) => y !== x.id) }); }} />}
          </View>
        ))}
      </View>
      <Txt kind="mut">Keep every stretch at a mild pull. Stop if you feel sharp pain, numbness or dizziness.</Txt>
      <Btn label="Delete this routine" onPress={del} textStyle={{ color: '#b42a12' }} />
    </ScrollView>
  );
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  line: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderColor: C.line, paddingVertical: 6 },
  tile: { width: 66, height: 56, borderRadius: 16, padding: 5, overflow: 'hidden' },
  quiet: { color: C.mut, fontSize: 15 },
});
