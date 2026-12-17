import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { LIMITS } from '../src/data';
import { STOP } from '../src/data';
import { joinIssue, makePlan, STOP_MESSAGE } from '../src/plan';
import { syncReminders } from '../src/reminders';
import { BODY_GROUPS, COMMON, DAY, SPOTS } from '../src/spots';
import { useStore } from '../src/store';
import { C, F } from '../src/theme';
import { Btn, Chevron, Chip, Footer, Go, MINS, Note, Seg, Txt } from '../src/ui';

const MAX_TIGHT = 3, MAX_DAY = 2;
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const DAY_SET = new Set(DAY);

export default function New() {
  const { spot: key } = useLocalSearchParams<{ spot?: string }>();
  const spot = SPOTS.find((x) => x.key === key);
  const { plans, draft, setDraft, put, setLast } = useStore();
  const [error, setError] = useState(() => (STOP.test(draft.said) ? STOP_MESSAGE : ''));
  const [limitsOpen, setLimitsOpen] = useState(draft.limits.length > 0);
  const tightNow = draft.picked.filter((n) => !DAY_SET.has(n)), dayNow = draft.picked.filter((n) => DAY_SET.has(n));
  const shown = spot?.issues ?? COMMON;
  const [allOpen, setAllOpen] = useState(tightNow.some((n) => !shown.includes(n)));
  const scroll = useRef<ScrollViewInstance>(null);
  const old = plans.find((p) => p.id === draft.editing);

  // Tight areas come first so they lead the routine; when a list is full, the oldest pick drops off.
  const toggle = (n: string, list: string[], max: number) => {
    setError('');
    const next = list.includes(n) ? list.filter((x) => x !== n) : [...list, n].slice(-max);
    const tight = DAY_SET.has(n) ? tightNow : next, day = DAY_SET.has(n) ? next : dayNow;
    setDraft({ picked: [...tight, ...day] });
  };
  const build = () => {
    Keyboard.dismiss();
    const r = makePlan(joinIssue(draft.picked, draft.text), draft.mins, draft.limits, old, draft.said);
    if (!r.ok) { setError(r.message); scroll.current?.scrollTo({ y: 0, animated: true }); return; }
    const p = r.plan;
    put(p); setLast(p.id); setDraft({ text: '', said: '', picked: [], editing: null });
    if (p.reminders.length) syncReminders(p.id, p.title, p.reminders, p.remindDays);
    router.dismissTo(`/routine/${p.id}`);
  };
  const chips = (names: string[], list: string[], max: number) => (
    <View style={s.wrap}>{names.map((n) => <Chip key={n} label={n} on={list.includes(n)} onPress={() => toggle(n, list, max)} />)}</View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={50}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 18 }}>
        <View>
          <Btn label="Cancel" onPress={() => { setDraft({ text: '', said: '', picked: [], editing: null }); router.back(); }} style={{ alignSelf: 'flex-start' }} />
          <Txt kind="h1" style={{ fontSize: 38, lineHeight: 40 }}>{old ? 'Change your routine' : spot?.title ?? 'Tell me what’s tight'}</Txt>
        </View>
        {!!error && <View accessibilityLiveRegion="assertive"><Note>{error}</Note></View>}
        {!error && !!draft.said && <Note>{draft.picked.length
          ? <>From what you wrote, I picked <Txt kind="strong">{list(draft.picked)}</Txt>{draft.limits.length ? <>, working around <Txt kind="strong">{list(LIMITS.filter(([k]) => draft.limits.includes(k)).map(([, n]) => n.toLowerCase()))}</Txt></> : null}. Build now, or change anything below.</>
          : <>I couldn’t match “{draft.said.trim()}” to an area. Pick where it feels tight below.</>}</Note>}

        <View style={{ gap: 10 }}>
          <View><Txt kind="h3">Where does it feel tight?</Txt><Txt kind="mut">Pick up to {MAX_TIGHT}. The first one leads your routine.</Txt></View>
          {chips(shown, tightNow, MAX_TIGHT)}
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: allOpen }} onPress={() => setAllOpen(!allOpen)} style={s.more}>
            <Txt kind="strong">{spot ? 'Somewhere else too?' : 'Show every area'}</Txt><Chevron open={allOpen} />
          </Pressable>
          {allOpen && BODY_GROUPS.map(({ g, issues }) => {
            const rest = issues.filter((n) => !shown.includes(n));
            return rest.length ? <View key={g} style={{ gap: 8 }}><Txt kind="mut" style={{ fontFamily: F.b }}>{g}</Txt>{chips(rest, tightNow, MAX_TIGHT)}</View> : null;
          })}
        </View>

        <View style={{ gap: 10 }}>
          <View><Txt kind="h3">What does your day look like?</Txt><Txt kind="mut">Optional. We’ll add stretches for what your body does most.</Txt></View>
          {chips(DAY, dayNow, MAX_DAY)}
        </View>

        <View style={{ gap: 8 }}>
          <Txt kind="h3">Anything else?</Txt>
          <TextInput accessibilityLabel="Anything else, in your own words" multiline maxLength={600} value={draft.text} onChangeText={(text) => { setError(''); setDraft({ text }); }} placeholder="Optional: worse after long calls, left side only…" placeholderTextColor="#7d6e63" maxFontSizeMultiplier={1.4} style={s.input} />
        </View>

        <View><Txt kind="h3" style={{ marginBottom: 8 }}>Minutes each session</Txt><Seg label="Minutes each session" options={MINS} value={draft.mins} onChange={(mins) => setDraft({ mins })} /></View>
        <View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: limitsOpen }} onPress={() => setLimitsOpen(!limitsOpen)} style={s.more}>
            <Txt kind="h3">Anything to work around?{draft.limits.length ? ` (${draft.limits.length})` : ''}</Txt><Chevron open={limitsOpen} />
          </Pressable>
          {limitsOpen && <View style={s.wrap}>{LIMITS.map(([k, n]) => <Chip key={k} label={n} on={draft.limits.includes(k)} onPress={() => setDraft({ limits: draft.limits.includes(k) ? draft.limits.filter((x) => x !== k) : [...draft.limits, k] })} />)}</View>}
        </View>
      </ScrollView>
      <Footer><Go label={old ? 'Rebuild my routine' : 'Build my routine'} onPress={build} /></Footer>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { minHeight: 72, borderRadius: 20, backgroundColor: C.white, borderWidth: 1.5, borderColor: '#1d110c26', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, fontFamily: F.r, fontSize: 18, color: C.ink, textAlignVertical: 'top' },
  more: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
