import { setAudioModeAsync, useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LIB } from '../../src/data';
import { Figure } from '../../src/Figure';
import { HowTo } from '../../src/HowTo';
import { onLockScreenButton, openLockScreen, type LockScreen, type Now } from '../../src/lockScreen';
import { moodFor, trackOf, volumeFor } from '../../src/music';
import { completed, isMoving, isWarmUp, REP, steps as stepsOf } from '../../src/plan';
import { advance, begin, type Phase } from '../../src/session';
import { usePlan, useStore } from '../../src/store';
import { C, F, POS_COLOR, tint } from '../../src/theme';
import { Bars, Btn, buzz, tap, Txt } from '../../src/ui';

const AWAY = 10 * 60_000; // how long a paused session waits behind a locked screen

export default function Play() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plan = usePlan(id);
  return plan ? <Player key={plan.id} id={plan.id} /> : <Redirect href="/" />;
}

function Player({ id }: { id: string }) {
  useKeepAwake();
  const plan = usePlan(id)!;
  const { put, sound, music, setMusic, track, pump } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  const small = useWindowDimensions().height < 740;
  const [steps] = useState(() => stepsOf(plan)); // fixed for the whole session
  const [phase, setPhase] = useState<Phase>(() => begin(steps, 0, true));
  const [paused, setPaused] = useState(false);
  const [turn, setTurn] = useState(0); // counts skips, so restarting a stretch also restarts the Lock Screen
  const [how, setHow] = useState(false); // reading the steps pauses the timer
  const showSteps = (on: boolean) => { setHow(on); setPaused(on); };
  const last = useRef(Date.now()), finished = useRef(false);
  const go = useAudioPlayer(require('../../assets/go.wav')), rest = useAudioPlayer(require('../../assets/rest.wav')), calm = useAudioPlayer(require('../../assets/calm.wav'));
  const lock = useRef<LockScreen | null>(null);

  const mood = moodFor(plan), tune = useAudioPlayer(trackOf(mood === 'pump' ? pump : track, mood).file);
  // iOS freezes an app once the phone locks, unless it is playing sound. Music keeps the session going;
  // with music off, a soft tone under the chimes does. With both off, locking pauses instead.
  const awake = sound || music;
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: awake })
      .then(() => { calm.loop = true; calm.volume = 0.12; if (sound && !music) calm.play(); else calm.pause(); }).catch(() => {});
  }, [sound, music, awake, calm]);
  useEffect(() => { tune.loop = true; tune.volume = volumeFor(mood); if (music && !paused) tune.play(); else tune.pause(); }, [music, paused, tune, mood]);
  const chime = (p: AudioPlayer) => { buzz(); if (sound) { p.seekTo(0).catch(() => {}); p.play(); } };

  const finish = () => { if (finished.current) return; finished.current = true; chime(rest); lock.current?.finish(plan.title); put(completed(plan)); router.replace(`/done/${id}`); };
  const jump = (n: number) => { if (how) showSteps(false); const i = phase.i + n; if (i >= steps.length) finish(); else { last.current = Date.now(); setPhase(begin(steps, Math.max(0, i), true)); setTurn((n) => n + 1); } };

  const tick = useRef(() => {});
  tick.current = () => {
    const now = Date.now(), r = advance(steps, phase, now - last.current);
    last.current = now;
    if (r.slept) return setPaused(true);
    if (r.finished) return finish();
    if (r.cues.length) chime(r.cues[r.cues.length - 1] === 'go' ? go : rest);
    setPhase(r.phase);
  };
  useEffect(() => {
    if (paused) return;
    last.current = Date.now();
    const t = setInterval(() => tick.current(), 100);
    return () => clearInterval(t);
  }, [paused]);
  // locked: carry on if music or chimes are on, otherwise pause. A session left paused for a while lets the phone rest.
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const watch = (st?: string | null) => {
      clearTimeout(wait);
      if (st === 'active') { if (sound && !music && !calm.playing) calm.play(); return; }
      if (!awake) setPaused(true);
      if (paused) wait = setTimeout(() => calm.pause(), AWAY);
    };
    if (AppState.currentState !== 'active') watch(AppState.currentState);
    const sub = AppState.addEventListener('change', watch);
    return () => { clearTimeout(wait); sub.remove(); };
  }, [sound, music, awake, paused, calm]);

  const step = steps[phase.i], l = LIB[step.id], bg = POS_COLOR[l.pos];
  const cue = phase.prep
    ? (step.round > 1 && !l.two ? 'Rest, then go again.' : `${l.steps[0]}. ${l.steps[1]}.`)
    : (isMoving(step.id) ? (isWarmUp(step.id) ? 'Keep moving, small at first, then bigger. ' : `About ${Math.round(step.hold / REP)} slow reps. `) : '') + l.cues.slice(1).join('. ') + '.';
  const status = [step.side, step.rounds > 1 ? `round ${step.round} of ${step.rounds}` : ''].filter(Boolean).join(', ');

  // The Lock Screen counts down by itself, so it only needs telling when something changes.
  const now: Now = {
    id: step.id, title: l.name, left: phase.left, length: phase.length, paused,
    detail: phase.prep ? (step.round > 1 && !l.two ? 'Rest, then go again' : `Get ready${step.side ? `, ${step.side.toLowerCase()}` : ''}`) : status ? status.charAt(0).toUpperCase() + status.slice(1) : `${phase.i + 1} of ${steps.length}`,
  };
  const latest = useRef(now);
  latest.current = now;
  useEffect(() => { const k = openLockScreen(steps.map((x) => x.id), latest.current); lock.current = k; return () => k.close(); }, [steps]);
  useEffect(() => { lock.current?.show(latest.current); }, [phase.i, phase.prep, paused, turn]);

  // swipe left to skip, right to go back, anywhere on the screen
  const swipe = useRef(jump);
  swipe.current = jump;
  useEffect(() => onLockScreenButton((target) => { if (target === 'skip') swipe.current(1); else if (target === 'toggle') setPaused((v) => !v); }), []);
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > 2 * Math.abs(g.dy),
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 60) { tap(); swipe.current(g.dx < 0 ? 1 : -1); } },
  }), []);

  if (how) return <HowTo key={step.id} id={step.id} dose={step} flip={step.side === 'Right side'} top={top} done="Carry on" onClose={() => showSteps(false)} />;
  return (
    <View style={{ flex: 1, backgroundColor: bg }} {...pan.panHandlers}>
      <View style={{ paddingTop: top + 8, paddingHorizontal: 20 }}>
        <Bars count={steps.length} at={phase.i} off={tint(bg, 0.16)} />
        <View style={s.bar}><Btn label="End" onPress={() => router.back()} /><Btn label={music ? 'Music on' : 'Music off'} a11y={`Music ${music ? 'on' : 'off'}`} onPress={() => setMusic(!music)} /><Btn label="How to" onPress={() => showSteps(true)} /></View>
        <Txt kind="h1" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: small ? 34 : 42, lineHeight: small ? 36 : 44 }}>{l.name}</Txt>
        <Txt style={{ fontSize: 19, minHeight: 26 }}>{status.charAt(0).toUpperCase() + status.slice(1)}</Txt>
      </View>
      <View style={s.figure}><Figure id={step.id} flip={step.side === 'Right side'} /></View>
      <View style={[s.panel, { height: small ? 290 : 350 }]}>
        <View pointerEvents="none" style={[s.fill, { height: `${phase.prep ? 0 : (1 - phase.left / phase.length) * 100}%` }]} />
        <Pressable accessibilityRole="button" accessibilityLabel={paused ? 'Resume' : 'Pause'} accessibilityHint={cue} onPress={() => { tap(); setPaused(!paused); }} style={s.press}>
          <Txt maxFontSizeMultiplier={1.2} style={s.cue}>{cue}</Txt>
          <Txt accessibilityRole="timer" maxFontSizeMultiplier={1} style={[s.num, small && { fontSize: 120, lineHeight: 120 }, paused && { opacity: 0.45 }]}>{Math.max(1, Math.ceil(phase.left / 1000))}</Txt>
        </Pressable>
        <View pointerEvents="box-none" style={[s.controls, { paddingBottom: Math.max(bottom, 16) }]}>
          <Btn label="Back" onPress={() => jump(-1)} style={s.side} textStyle={{ color: C.white }} />
          <View pointerEvents="none" style={{ flex: 1 }}><Txt kind="strong" style={{ color: C.white, textAlign: 'center' }}>{paused ? 'Tap to resume' : 'Tap to pause'}</Txt></View>
          <Btn label="Skip" onPress={() => jump(1)} style={[s.side, { alignItems: 'flex-end' }]} textStyle={{ color: C.white }} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  figure: { flex: 1, marginHorizontal: 30, marginTop: 4, marginBottom: 12 },
  panel: { backgroundColor: C.ink, borderTopLeftRadius: 44, borderTopRightRadius: 44, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#3f2d24' },
  press: { flex: 1, alignItems: 'center', paddingTop: 22, paddingHorizontal: 26 },
  cue: { color: C.white, fontSize: 18, textAlign: 'center', minHeight: 74 },
  num: { color: C.white, fontFamily: F.x, fontSize: 168, lineHeight: 166, letterSpacing: -7, fontVariant: ['tabular-nums'] },
  controls: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24 },
  side: { minWidth: 76, minHeight: 52 },
});
