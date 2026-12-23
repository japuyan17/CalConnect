import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text as RNText, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, fonts, layout, space, type } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { Card, GoldBar, Rings, Text, ThemeToggle } from './ui';

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { palette: p } = useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: p.bg }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={{ overflow: 'hidden' }}>
        <LinearGradient colors={p.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <Rings />
        <View style={[st.hero, { paddingTop: insets.top + space.xl }]}>
          <View style={st.topRow}>
            <RNText style={st.brand}>
              Cal<RNText style={{ color: brand.californiaGold }}>Connect</RNText>
            </RNText>
            <ThemeToggle />
          </View>
          <Text variant="title" tone="onDark">{title}</Text>
          <Text tone="onDarkMuted">{subtitle}</Text>
        </View>
        <GoldBar height={4} />
      </View>
      <View style={st.body}>
        <Card>{children}</Card>
        {footer}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', paddingHorizontal: space.lg, paddingBottom: space.xxl + space.xl, gap: space.sm },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.lg },
  brand: { fontFamily: fonts.displayBold, fontSize: 24, color: '#FFFFFF', letterSpacing: -0.3 },
  body: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', padding: space.lg, gap: space.lg, marginTop: -space.xl },
});
