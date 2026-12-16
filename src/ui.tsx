import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LIB } from './data';
import { Figure } from './Figure';
import { dayKey, daysAgo, walkthrough, type Plan } from './plan';
import { C, F, POS_COLOR } from './theme';

export const tap = () => { if (Platform.OS === 'ios') Haptics.selectionAsync().catch(() => {}); };
export const buzz = () => { if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };

type Kind = 'body' | 'strong' | 'mut' | 'h1' | 'h2' | 'h3';
export function Txt({ kind = 'body', style, ...p }: TextProps & { kind?: Kind }) {
  const head = kind === 'h1' || kind === 'h2' || kind === 'h3';
  return <Text maxFontSizeMultiplier={kind === 'h1' ? 1.2 : 1.5} accessibilityRole={head ? 'header' : undefined} {...p} style={[s.body, s[kind], style]} />;
}

export function Btn({ label, onPress, style, textStyle, a11y, disabled }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>; a11y?: string; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} disabled={disabled} hitSlop={6} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s.btn, style, pressed && s.pressed]}>
      <Txt kind="strong" style={textStyle}>{label}</Txt>
    </Pressable>
  );
}
export const Go = ({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) => <Btn label={label} onPress={onPress} style={[s.go, style]} textStyle={s.goText} />;

export function Footer({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <View style={[s.footer, { paddingBottom: Math.max(bottom, 16) }]}>{children}</View>;
}

export function Seg<V extends string | number>({ options, value, onChange, label }: { options: { v: V; n: string }[]; value: V | null; onChange: (v: V) => void; label: string }) {
  return (
    <View style={s.seg} accessibilityLabel={label}>
      {options.map(({ v, n }) => (
        <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => { tap(); onChange(v); }} style={[s.segItem, v === value && s.segOn]}>
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[s.body, { fontFamily: v === value ? F.b : F.m }]}>{n}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export const MINS = [5, 10, 15, 25].map((v) => ({ v, n: `${v} min` }));

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={on === undefined ? undefined : { selected: on }} onPress={() => { tap(); onPress(); }} style={[s.chip, on && { backgroundColor: C.ink }]}>
      <Text maxFontSizeMultiplier={1.4} style={[s.body, { fontFamily: F.m, fontSize: 16 }, on && { color: C.white }]}>{label}</Text>
    </Pressable>
  );
}
export const Slide = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={s.slide} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{children}</ScrollView>
);

export const Note = ({ children }: { children: ReactNode }) => <View style={s.note}><Txt style={{ fontSize: 16 }}>{children}</Txt></View>;

export const Chevron = ({ open }: { open: boolean }) => <View style={[s.chev, open ? { transform: [{ rotate: '225deg' }], marginTop: 6 } : null]} />;

const low = (t: string) => t[0].toLowerCase() + t.slice(1);
export function Steps({ id, dose }: { id: string; dose?: { hold: number; rounds: number } }) {
  const l = LIB[id];
  return (
    <View style={{ gap: 8 }}>
      <Txt kind="h3">Step by step</Txt>
      {walkthrough(id, dose).map((c, i) => <View key={i} style={{ flexDirection: 'row', gap: 10 }}><Txt kind="strong" style={{ minWidth: 14 }}>{i + 1}</Txt><Txt style={{ flex: 1 }}>{c}.</Txt></View>)}
      <Txt><Txt kind="strong">You should feel it: </Txt>{low(l.feel)}.</Txt>
      <Txt><Txt kind="strong">Avoid: </Txt>{low(l.avoid)}.</Txt>
      <Txt kind="mut">Easier: {low(l.easier)}.</Txt>
    </View>
  );
}

export function Row({ id, sub, dose, open, onToggle, children }: { id: string; sub: string; dose?: { hold: number; rounds: number }; open: boolean; onToggle: () => void; children?: ReactNode }) {
  const l = LIB[id], bg = POS_COLOR[l.pos];
  return (
    <View style={s.row}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${l.name}, ${sub}`} onPress={() => { tap(); onToggle(); }} style={s.rowHead}>
        <View style={[s.tile, { backgroundColor: bg }]}><Figure id={id} /></View>
        <View style={{ flex: 1 }}><Txt kind="h3">{l.name}</Txt><Txt kind="mut">{sub}</Txt></View>
        <Chevron open={open} />
      </Pressable>
      {open && (
        <View style={{ paddingBottom: 18 }}>
          <View style={[s.big, { backgroundColor: bg }]}><Figure id={id} /></View>
          <Steps id={id} dose={dose} />
          {children}
        </View>
      )}
    </View>
  );
}

/** Thin progress bars across the top of a screen. */
export const Bars = ({ count, at, color = C.ink, off }: { count: number; at: number; color?: string; off: string }) => (
  <View accessible={false} style={{ flexDirection: 'row', gap: count > 20 ? 2 : 4 }}>{Array.from({ length: count }, (_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= at ? color : off }} />)}</View>
);

export function DayPicker({ days, onToggle }: { days: number[]; onToggle: (d: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((n, d) => (
        <Pressable key={n} accessibilityRole="button" accessibilityLabel={n} accessibilityState={{ selected: days.includes(d) }} onPress={() => { tap(); onToggle(d); }} style={[s.dayBtn, days.includes(d) && { backgroundColor: C.red }]}>
          <Txt kind="strong" maxFontSizeMultiplier={1.1} style={{ fontSize: 16 }}>{n[0]}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

export function Week({ plan }: { plan: Plan }) {
  const days = [6, 5, 4, 3, 2, 1, 0].map((i) => ({ i, d: daysAgo(i), on: plan.days.includes(dayKey(daysAgo(i))) }));
  return (
    <View accessible accessibilityLabel={`${days.filter((d) => d.on).length} of the last 7 days done`} style={{ flexDirection: 'row', gap: 8 }}>
      {days.map(({ i, d, on }) => (
        <View key={i} style={{ flex: 1, alignItems: 'center' }}>
          <View style={[s.day, on && { backgroundColor: C.red }]} />
          <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={[s.body, s.mut, { fontSize: 14 }]}>{i ? 'SMTWTFS'[d.getDay()] : 'Today'}</Text>
        </View>
      ))}
    </View>
  );
}

type Action = { label: string; run: () => void };
type Show = (message: string, action?: (() => void) | Action) => void; // a bare function is an undo
const ToastCtx = createContext<Show>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<{ message: string; action?: Action } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { bottom } = useSafeAreaInsets();
  const show = useCallback<Show>((message, a) => { clearTimeout(timer.current); setT({ message, action: typeof a === 'function' ? { label: 'Undo', run: a } : a }); timer.current = setTimeout(() => setT(null), 6000); }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t && (
        <View accessibilityLiveRegion="polite" style={[s.toast, { bottom: bottom + 92 }]}>
          <Txt style={{ color: C.white, flexShrink: 1 }}>{t.message}</Txt>
          {t.action && <Btn label={t.action.label} onPress={() => { t.action!.run(); setT(null); }} textStyle={{ color: C.sun, fontFamily: F.b }} />}
        </View>
      )}
    </ToastCtx.Provider>
  );
}

const s = StyleSheet.create({
  body: { fontFamily: F.r, fontSize: 17, lineHeight: 24, color: C.ink },
  strong: { fontFamily: F.b },
  mut: { color: C.mut, fontSize: 15, lineHeight: 21 },
  h1: { fontFamily: F.x, fontSize: 44, lineHeight: 46, letterSpacing: -0.8 },
  h2: { fontFamily: F.b, fontSize: 20, lineHeight: 25 },
  h3: { fontFamily: F.b, fontSize: 18, lineHeight: 22 },
  btn: { minHeight: 44, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  go: { minHeight: 64, borderRadius: 32, backgroundColor: C.ink, alignItems: 'center', paddingHorizontal: 20 },
  goText: { color: C.white, fontSize: 20 },
  footer: { paddingHorizontal: 20, paddingTop: 10, backgroundColor: C.paper },
  seg: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 26, padding: 4 },
  segItem: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  segOn: { backgroundColor: C.white, boxShadow: '0 1px 3px rgba(29,17,12,0.2)' },
  chip: { minHeight: 44, justifyContent: 'center', backgroundColor: C.soft, borderRadius: 22, paddingHorizontal: 16 },
  slide: { marginHorizontal: -20, flexGrow: 0 },
  note: { backgroundColor: C.note, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16 },
  chev: { width: 10, height: 10, borderRightWidth: 2, borderBottomWidth: 2, borderColor: C.ink, transform: [{ rotate: '45deg' }], marginRight: 4, marginTop: -4 },
  row: { borderTopWidth: StyleSheet.hairlineWidth * 2, borderColor: C.line },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  tile: { width: 78, height: 66, borderRadius: 18, padding: 6, overflow: 'hidden' },
  big: { height: 210, borderRadius: 22, padding: 14, marginBottom: 12, overflow: 'hidden' },
  dayBtn: { flex: 1, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: C.soft },
  day: { height: 10, alignSelf: 'stretch', borderRadius: 5, backgroundColor: C.soft, marginBottom: 5 },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '92%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: C.ink, borderRadius: 26, paddingHorizontal: 18, paddingVertical: 4 },
});
