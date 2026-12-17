import { Gabarito_400Regular } from '@expo-google-fonts/gabarito/400Regular';
import { Gabarito_500Medium } from '@expo-google-fonts/gabarito/500Medium';
import { Gabarito_700Bold } from '@expo-google-fonts/gabarito/700Bold';
import { Gabarito_900Black } from '@expo-google-fonts/gabarito/900Black';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { clearLockScreen } from '../src/lockScreen';
import { StoreProvider, useStore } from '../src/store';
import { C } from '../src/theme';
import { ToastProvider } from '../src/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Screens() {
  const [fonts, fontError] = useFonts({ Gabarito_400Regular, Gabarito_500Medium, Gabarito_700Bold, Gabarito_900Black });
  const { ready, plans } = useStore();
  const show = ready && (fonts || !!fontError);
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);

  // a session can't survive the app being closed, so clear anything left on the Lock Screen
  useEffect(() => clearLockScreen(), []);

  // tapping a reminder opens its routine
  useEffect(() => {
    if (!show || Platform.OS === 'web') return;
    const open = (r: Notifications.NotificationResponse | null) => {
      const id = r?.notification.request.content.data?.plan;
      if (typeof id === 'string' && plans.some((p) => p.id === id)) { Notifications.clearLastNotificationResponse(); router.push(`/routine/${id}`); }
    };
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [show, plans]);

  if (!show) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.paper } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="browse" />
      <Stack.Screen name="routine/[id]" />
      <Stack.Screen name="new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="activity" options={{ presentation: 'modal' }} />
      <Stack.Screen name="desk" options={{ presentation: 'modal' }} />
      <Stack.Screen name="plan/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="howto/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="reminders/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="play/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      <Stack.Screen name="done/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' }} />
    </Stack>
  );
}

export default function Layout() {
  return <StoreProvider><ToastProvider><StatusBar style="dark" /><Screens /></ToastProvider></StoreProvider>;
}
