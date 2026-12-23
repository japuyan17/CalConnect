import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { Loading } from '@/components/ui';
import { fonts } from '@/theme';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';

function Gate() {
  const { status } = useAuth();
  const { palette: p } = useTheme();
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
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: p.headerBg },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontFamily: fonts.displayBold, fontSize: 18 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: p.bg },
      }}
    >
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

function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts({ Fraunces_600SemiBold, Fraunces_700Bold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  if (!loaded && !error) return <Loading />;
  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Head>
        <title>CalConnect | Peer tutoring from verified students</title>
        <meta name="description" content="Find verified student tutors who know the material and match how you learn." />
      </Head>
      <StatusBar style="light" />
      <FontGate>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </FontGate>
    </ThemeProvider>
  );
}
