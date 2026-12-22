import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { Loading } from '@/components/ui';
import { colors } from '@/theme';

function Gate() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const parts = segments as string[];
  const top = parts[0];

  useEffect(() => {
    if (status === 'loading') return;
    const second = parts[1];
    const inAuth = top === '(auth)';
    const allowed =
      status === 'signed_out'
        ? inAuth && (second === 'sign-in' || second === 'sign-up')
        : status === 'needs_email'
          ? inAuth && second === 'verify-email'
          : status === 'needs_onboarding'
            ? top === 'onboarding'
            : !inAuth && top !== 'onboarding' && top !== undefined;
    if (allowed) return;
    const target = { signed_out: '/sign-in', needs_email: '/verify-email', needs_onboarding: '/onboarding', ready: '/(tabs)' }[status];
    router.replace(target as never);
  }, [status, top, parts, router]);

  if (status === 'loading') return <Loading />;

  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: colors.berkeleyBlue }, headerTintColor: colors.californiaGold, headerTitleStyle: { fontWeight: '700' } }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ title: 'Set up your profile', headerBackVisible: false }} />
      <Stack.Screen name="vetting/index" options={{ title: 'Become a tutor' }} />
      <Stack.Screen name="vetting/[subjectId]" options={{ title: 'Knowledge check', gestureEnabled: false }} />
      <Stack.Screen name="session/new" options={{ title: 'Request a session' }} />
      <Stack.Screen name="session/[id]" options={{ title: 'Session' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Gate />
    </AuthProvider>
  );
}
