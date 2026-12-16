// The Lock Screen and Dynamic Island view of a session. iOS draws it, so it can only use
// @expo/ui pieces and its own props: nothing declared outside the function is available.
import { Button, HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { activityBackgroundTint, background, buttonStyle, clipShape, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, monospacedDigit, multilineTextAlignment, padding, progressViewStyle, resizable, shapes, tint } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

export type SessionProps = {
  name: string; detail: string; color: string; picture: string; // file in the folder shared with the widget, or empty
  start: number; end: number; // milliseconds; iOS counts down between them by itself
  left: number; progress: number; // used while paused
  state: 'running' | 'paused' | 'done';
};

const SessionActivity = (p: SessionProps, env: LiveActivityEnvironment) => {
  'widget';
  const ink = '#14110f', soft = '#d8cfc8';
  /* the app was closed mid-session */
  const stopped = p.state === 'running' && !!env.isStale;
  const range = { lower: new Date(p.start), upper: new Date(p.end) };
  const clock = (size: number, width: number) =>
    p.state === 'running' && !stopped
      ? <Text timerInterval={range} countsDown modifiers={[font({ size, weight: 'heavy', design: 'rounded' }), monospacedDigit(), foregroundStyle(p.color), multilineTextAlignment('trailing'), frame({ width })]} />
      : <Text modifiers={[font({ size: p.state === 'paused' ? size : size * 0.6, weight: 'heavy', design: 'rounded' }), monospacedDigit(), foregroundStyle(p.color), multilineTextAlignment('trailing'), frame({ width, alignment: 'trailing' })]}>{p.state === 'paused' ? `0:${String(p.left).padStart(2, '0')}` : p.state === 'done' ? 'Done' : 'Open'}</Text>;
  const bar = p.state === 'running' && !stopped
    ? <ProgressView timerInterval={range} countsDown={false} modifiers={[progressViewStyle('linear'), tint(p.color), frame({ height: 6 })]} />
    : <ProgressView value={p.state === 'done' ? 1 : p.progress} modifiers={[progressViewStyle('linear'), tint(p.color), frame({ height: 6 })]} />;
  const words = (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ size: 20, weight: 'bold', design: 'rounded' }), foregroundStyle('#ffffff'), lineLimit(1), minimumScaleFactor(0.7)]}>{p.name}</Text>
      <Text modifiers={[font({ size: 15, weight: 'medium', design: 'rounded' }), foregroundStyle(soft), lineLimit(1), minimumScaleFactor(0.8)]}>{stopped ? 'Open YouStretch to carry on' : p.detail}</Text>
    </VStack>
  );
  const button = (target: string, label: string, bg: string, fg: string) => (
    <Button target={target} modifiers={[buttonStyle('plain')]}>
      <Text modifiers={[font({ size: 16, weight: 'bold', design: 'rounded' }), foregroundStyle(fg), frame({ maxWidth: Infinity, minHeight: 40 }), background(bg, shapes.capsule())]}>{label}</Text>
    </Button>
  );
  const buttons = p.state === 'done' || stopped ? null : (
    <HStack spacing={10}>
      {p.state === 'paused' ? button('toggle', 'Resume', p.color, ink) : button('toggle', 'Pause', p.color, ink)}
      {button('skip', 'Skip', '#3d3631', '#ffffff')}
    </HStack>
  );
  return {
    banner: (
      <VStack spacing={10} modifiers={[padding({ horizontal: 16, vertical: 14 }), activityBackgroundTint(ink)]}>
        <HStack spacing={12}>
          {p.picture ? <Image uiImage={p.picture} modifiers={[resizable(), frame({ width: 62, height: 52 }), clipShape('roundedRectangle', 13)]} /> : null}
          {words}
          <Spacer />
          {clock(38, 88)}
        </HStack>
        {bar}
        {buttons}
      </VStack>
    ),
    compactLeading: <Image systemName="figure.flexibility" color={p.color} size={15} />,
    compactTrailing: clock(15, 44),
    minimal: <Image systemName="figure.flexibility" color={p.color} size={14} />,
    expandedLeading: p.picture ? <Image uiImage={p.picture} modifiers={[resizable(), frame({ width: 58, height: 48 }), clipShape('roundedRectangle', 12)]} /> : <Image systemName="figure.flexibility" color={p.color} size={28} />,
    expandedCenter: words,
    expandedTrailing: clock(30, 70),
    expandedBottom: <VStack spacing={10} modifiers={[padding({ top: 8 })]}>{bar}{buttons}</VStack>,
  };
};

export default createLiveActivity<SessionProps>('SessionActivity', SessionActivity);
