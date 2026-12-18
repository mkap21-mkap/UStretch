import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { doneToday, findActivity, readParts, readWhen, type Plan } from './plan';
import { STOP } from './data';
import { readWords } from './spots';
import { useStore } from './store';
import { C, F } from './theme';
import { tap } from './ui';

export const left = (p: Plan) => Math.max(0, p.dose[3] - doneToday(p));

/** Opens the builder for a body part, or with words typed on the home screen. */
export function useStart() {
  const { setDraft, setLast } = useStore();
  return {
    start: (spot?: string, text = '') => {
      tap();
      // "warm up before soccer" goes straight to a warm-up for that sport
      const when = text ? readWhen(text) : null, act = text ? findActivity(text) : undefined;
      if (when && act && !STOP.test(text)) { const parts = act.key === 'lift' ? readParts(text) : []; router.push(`/activity?when=${when}&act=${act.key}${parts.length ? `&parts=${parts.join(',')}` : ''}`); return; }
      // words typed here pre-pick the builder's choices; anything not recognised stays as their own words
      const r = text ? readWords(text) : { picked: [], limits: [] };
      setDraft({ said: text, picked: r.picked, limits: r.limits, text: r.picked.length ? '' : text, editing: null }); router.push(spot ? `/new?spot=${spot}` : '/new'); },
    open: (p: Plan) => { tap(); setLast(p.id); router.push(`/routine/${p.id}`); },
  };
}

export const Arrow = ({ color = C.ink, size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
export const Search = ({ color = C.mut }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24"><Circle cx={11} cy={11} r={7} fill="none" stroke={color} strokeWidth={2.4} /><Path d="M20 20l-4-4" stroke={color} strokeWidth={2.4} strokeLinecap="round" /></Svg>
);
export const Chev = ({ color = C.mut }) => (
  <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M9 5l7 7-7 7" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);

/** A real text field: type here, press the arrow or return, and the builder opens with your words filled in. */
export function Describe({ dark, style, placeholder = 'Describe it: stiff neck after work…' }: { dark?: boolean; style?: StyleProp<ViewStyle>; placeholder?: string }) {
  const [text, setText] = useState('');
  const { start } = useStart();
  const ready = text.trim().length > 0;
  const send = () => { if (ready) { start(undefined, text.trim()); setText(''); } };
  return (
    <View style={[s.field, dark && s.dark, style]}>
      <Search color={dark ? '#ffffffaa' : C.mut} />
      <TextInput value={text} onChangeText={setText} onSubmitEditing={send} returnKeyType="go" placeholder={placeholder} placeholderTextColor={dark ? '#ffffff99' : '#8a7b70'} accessibilityLabel="Describe what feels tight" style={[s.input, dark && { color: C.white }]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Build from what I typed" disabled={!ready} onPress={send} style={[s.send, !ready && { opacity: 0.35 }]}><Arrow /></Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  field: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, backgroundColor: C.white, borderWidth: 1.5, borderColor: '#1d110c1f', paddingLeft: 14, paddingRight: 6 },
  dark: { backgroundColor: '#ffffff1f', borderColor: '#ffffff40' },
  input: { flex: 1, fontFamily: F.r, fontSize: 17, color: C.ink, paddingVertical: 12, outlineStyle: 'none' } as any,
  send: { width: 42, height: 42, borderRadius: 12, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' },
});
