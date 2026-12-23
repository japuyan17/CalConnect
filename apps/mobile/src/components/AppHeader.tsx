import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text as RNText, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/AuthContext';
import { brand, fonts, gradients, layout, radius, space, type } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { GoldBar, ThemeToggle } from './ui';

const NAV = [
  { label: 'Find tutors', href: '/' },
  { label: 'Sessions', href: '/sessions' },
  { label: 'Profile', href: '/profile' },
] as const;

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuth();
  const { palette: p } = useTheme();

  return (
    <View style={{ backgroundColor: p.headerBg, paddingTop: insets.top }}>
      <View style={st.inner}>
        <View style={st.topRow}>
          <RNText style={st.brand}>
            Cal<RNText style={{ color: brand.californiaGold }}>Connect</RNText>
          </RNText>
          <View style={st.actions}>
            <ThemeToggle />
            <Pressable accessibilityRole="button" onPress={() => void signOut()} hitSlop={8}>
              <RNText style={st.signOut}>Sign out</RNText>
            </Pressable>
          </View>
        </View>
        <View style={st.nav}>
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Pressable
                key={item.href}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => router.navigate(item.href as never)}
                style={st.pill}
              >
                {active ? (
                  <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                ) : null}
                <RNText style={[st.pillText, active && { color: brand.berkeleyBlue, fontFamily: fonts.bold }]}>{item.label}</RNText>
              </Pressable>
            );
          })}
        </View>
      </View>
      <GoldBar />
    </View>
  );
}

const st = StyleSheet.create({
  inner: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.lg, gap: space.md },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  brand: { fontFamily: fonts.displayBold, fontSize: 22, color: '#FFFFFF', letterSpacing: -0.3 },
  signOut: { fontFamily: fonts.semibold, fontSize: type.caption, color: '#C9D8E8' },
  nav: { flexDirection: 'row', gap: space.sm },
  pill: { minHeight: 36, paddingHorizontal: space.lg, borderRadius: radius.pill, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.10)' },
  pillText: { fontFamily: fonts.semibold, fontSize: type.caption + 1, color: '#FFFFFF' },
});
