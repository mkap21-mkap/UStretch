import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { LIB } from '../../src/data';
import { HowTo } from '../../src/HowTo';

export default function HowToScreen() {
  const { id, hold, rounds } = useLocalSearchParams<{ id: string; hold?: string; rounds?: string }>();
  if (!LIB[id]) return <Redirect href="/" />;
  return <HowTo id={id} dose={Number(hold) && Number(rounds) ? { hold: Number(hold), rounds: Number(rounds) } : undefined} top={8} done="Got it" onClose={() => router.back()} />;
}
