import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { LIMITS } from '../src/data';
import { makePlan } from '../src/plan';
import { syncReminders } from '../src/reminders';
import { COMMON, SPOTS } from '../src/spots';
import { useStore } from '../src/store';
import { C, F } from '../src/theme';
import { Btn, Chevron, Chip, Footer, Go, MINS, Note, Seg, Txt } from '../src/ui';

export default function New() {
  const { spot: key } = useLocalSearchParams<{ spot?: string }>();
  const spot = SPOTS.find((x) => x.key === key);
  const { plans, draft, setDraft, put, setLast } = useStore();
  const [error, setError] = useState('');
  const [limitsOpen, setLimitsOpen] = useState(draft.limits.length > 0);
  const scroll = useRef<ScrollViewInstance>(null);
  const old = plans.find((p) => p.id === draft.editing);

  const build = () => {
    Keyboard.dismiss();
    const r = makePlan(draft.text, draft.mins, draft.limits, old);
    if (!r.ok) { setError(r.message); scroll.current?.scrollTo({ y: 0, animated: true }); return; }
    const p = r.plan;
    put(p); setLast(p.id); setDraft({ text: '', editing: null });
    if (p.reminders.length) syncReminders(p.id, p.title, p.reminders, p.remindDays);
    router.dismissTo(`/routine/${p.id}`);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={50}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 18 }}>
        <View>
          <Btn label="Cancel" onPress={() => { setDraft({ text: '', editing: null }); router.back(); }} style={{ alignSelf: 'flex-start' }} />
          <Txt kind="h1" style={{ fontSize: 38, lineHeight: 40 }}>{old ? 'Change your routine' : spot?.title ?? 'Tell me what’s tight'}</Txt>
        </View>
        {!!error && <View accessibilityLiveRegion="assertive"><Note>{error}</Note></View>}
        <View style={s.wrap}>{(spot?.issues ?? COMMON).map((n) => <Chip key={n} label={n} on={draft.text === n} onPress={() => { setError(''); setDraft({ text: draft.text === n ? '' : n }); }} />)}</View>
        <TextInput accessibilityLabel="Your issue, in your own words" multiline maxLength={600} value={draft.text} onChangeText={(text) => { setError(''); setDraft({ text }); }} placeholder="Or say it your way: stiff neck, worse after long calls" placeholderTextColor="#7d6e63" maxFontSizeMultiplier={1.4} style={s.input} />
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
  input: { minHeight: 88, borderRadius: 20, backgroundColor: C.white, borderWidth: 1.5, borderColor: '#1d110c26', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 14, fontFamily: F.r, fontSize: 18, color: C.ink, textAlignVertical: 'top' },
  more: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
