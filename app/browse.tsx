import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AREA, ISSUES, SOURCES, STRETCHES } from '../src/data';
import { allowed, limitsFor, splitIssue } from '../src/plan';
import { usePlan, useStore } from '../src/store';
import { C, F } from '../src/theme';
import { Btn, Chip, Row, Seg, Slide, Txt, useToast } from '../src/ui';

type Tab = 'issues' | 'moves';
type Line = { key: string; head?: string; issue?: string; move?: string };

export default function Browse() {
  const { top, bottom } = useSafeAreaInsets();
  const { setDraft, lastPlan, put } = useStore();
  const plan = usePlan(lastPlan ?? undefined);
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('issues');
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const data = useMemo<Line[]>(() => {
    const q = query.trim().toLowerCase();
    if (tab === 'moves') return STRETCHES.filter((x) => (!area || x.areas.includes(area)) && (!q || `${x.name} ${x.areas.map((a) => AREA[a]).join(' ')}`.toLowerCase().includes(q))).map((x) => ({ key: x.id, move: x.id }));
    const found = ISSUES.filter((i) => !q || i.name.toLowerCase().includes(q) || i.match.test(q));
    return [...new Set(found.map((i) => i.group))].flatMap((g) => [{ key: g, head: g }, ...found.filter((i) => i.group === g).map((i) => ({ key: i.name, issue: i.name }))]);
  }, [tab, query, area]);

  const add = (id: string) => {
    if (!plan) return;
    if (!allowed(limitsFor(plan.issue, plan.limits))(id)) return toast('This one doesn’t fit the limits you set.');
    put({ ...plan, pool: [id, ...plan.pool] }); toast(`Added to ${plan.title}`, () => put(plan));
  };

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: C.paper }} contentContainerStyle={{ paddingTop: top + 6, paddingHorizontal: 20, paddingBottom: bottom + 24 }}
      data={data} keyExtractor={(x) => x.key} extraData={[open, plan]} initialNumToRender={10} windowSize={7} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 8 }}>
          <View><Btn label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ alignSelf: 'flex-start' }} /><Txt kind="h1">Browse</Txt></View>
          <Seg label="Show" options={[{ v: 'issues' as Tab, n: 'Issues' }, { v: 'moves' as Tab, n: 'Stretches' }]} value={tab} onChange={(v) => { setTab(v); setQuery(''); setOpen(null); }} />
          <TextInput accessibilityLabel="Search" value={query} onChangeText={setQuery} placeholder={tab === 'issues' ? 'Search issues' : 'Search stretches'} placeholderTextColor="#7d6e63" clearButtonMode="while-editing" autoCorrect={false} returnKeyType="search" style={s.search} />
          {tab === 'moves' && <Slide><Chip label="All" on={!area} onPress={() => setArea('')} />{Object.entries(AREA).map(([k, n]) => <Chip key={k} label={n} on={area === k} onPress={() => setArea(k)} />)}</Slide>}
          {tab === 'moves' && <Txt kind="mut">{data.length} {data.length === 1 ? 'stretch' : 'stretches'}</Txt>}
        </View>
      }
      ListEmptyComponent={<Txt>No match. Try a body part, such as hip or neck.</Txt>}
      renderItem={({ item }) => {
        if (item.head) return <Txt kind="h2" style={{ marginTop: 18, marginBottom: 8 }}>{item.head}</Txt>;
        if (item.issue) return <Pressable accessibilityRole="button" style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]} onPress={() => { setDraft({ ...splitIssue(item.issue!), said: '', editing: null }); router.push('/new'); }}><Txt style={{ fontFamily: F.m }}>{item.issue}</Txt></Pressable>;
        const x = STRETCHES.find((m) => m.id === item.move)!;
        return (
          <Row id={x.id} sub={x.areas.slice(0, 2).map((a) => AREA[a]).join(', ')} open={open === x.id} onToggle={() => setOpen(open === x.id ? null : x.id)}>
            {plan && (plan.pool.includes(x.id) ? <Txt kind="mut" style={{ marginTop: 8 }}>In {plan.title}</Txt> : <Btn label={`Add to ${plan.title}`} onPress={() => add(x.id)} textStyle={{ textDecorationLine: 'underline' }} />)}
          </Row>
        );
      }}
      ListFooterComponent={tab === 'moves' ? (
        <View style={{ marginTop: 24 }}>
          <Txt kind="h2">Where these come from</Txt>
          <Txt kind="mut" style={{ marginVertical: 6 }}>Stretches, rounds, hold times and limits draw on these sources and on common physiotherapy practice. A clinician has not reviewed this app.</Txt>
          {SOURCES.map(([n, u]) => <Pressable key={u} accessibilityRole="link" onPress={() => Linking.openURL(u)} style={s.line}><Txt>{n}</Txt></Pressable>)}
        </View>
      ) : undefined}
    />
  );
}
const s = StyleSheet.create({
  search: { minHeight: 50, borderRadius: 25, backgroundColor: C.soft, paddingHorizontal: 18, fontFamily: F.r, fontSize: 17, color: C.ink },
  line: { minHeight: 54, justifyContent: 'center', paddingVertical: 8, borderTopWidth: 1, borderColor: C.line },
});
