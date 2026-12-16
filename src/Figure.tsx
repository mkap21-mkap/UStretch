import { memo } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { LIB } from './data';
import { figure, type Ink } from './figures';
import { C, POS_COLOR, tint } from './theme';

export const Figure = memo(function Figure({ id, flip, bg = POS_COLOR[LIB[id].pos] }: { id: string; flip?: boolean; bg?: string }) {
  const ink: Record<Ink, string> = { near: C.ink, far: tint(bg, 0.52), prop: tint(bg, 0.3), hot: C.white, bg };
  return (
    <Svg width="100%" height="100%" viewBox="0 0 200 152" accessible={false}>
      <G transform={flip ? 'matrix(-1 0 0 1 200 0)' : undefined}>
        {figure(id).map((s, i) => {
          const t = s.rot ? `rotate(${s.rot.join(' ')})` : undefined;
          if (s.c) return <Circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.c[2]} fill={ink[s.f!]} transform={t} />;
          if (s.f) return <Path key={i} d={s.d} fill={ink[s.f]} transform={t} />;
          return <Path key={i} d={s.d} fill="none" stroke={ink[s.s!]} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" transform={t} />;
        })}
      </G>
    </Svg>
  );
});
