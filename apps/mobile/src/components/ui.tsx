import { LinearGradient } from 'expo-linear-gradient';
import { Children, useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { initials } from '@/lib/format';
import { brand, fonts, gradients, layout, radius, space, type, type Palette } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

function makeStyles(p: Palette) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: p.bg },
    screenInner: { padding: space.lg, paddingBottom: space.xxl, gap: space.xl, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },

    card: {
      backgroundColor: p.card,
      borderRadius: radius.lg,
      padding: space.lg,
      gap: space.md,
      borderWidth: p.scheme === 'dark' ? 1 : 0,
      borderColor: p.cardBorder,
      boxShadow: p.shadow,
    },
    divider: { height: 1, backgroundColor: p.border, marginHorizontal: space.lg },
    listRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
    pressed: { opacity: 0.85 },

    btn: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: radius.md },
    btnMd: { minHeight: 48, paddingHorizontal: space.xl },
    btnSm: { minHeight: 36, paddingHorizontal: space.lg, borderRadius: radius.pill },
    btn_primary: { backgroundColor: p.primary },
    btn_gold: { backgroundColor: brand.californiaGold },
    btn_tonal: { backgroundColor: p.tonal },
    btn_danger: { backgroundColor: p.dangerBg },
    btn_ghost: { backgroundColor: 'transparent' },
    btnOff: { opacity: 0.45 },
    btnText: { fontFamily: fonts.bold, fontSize: type.body },
    btnText_primary: { color: p.onPrimary },
    btnText_gold: { color: brand.berkeleyBlue },
    btnText_tonal: { color: p.tonalText },
    btnText_danger: { color: p.danger },
    btnText_ghost: { color: p.accentText },

    input: {
      minHeight: 48,
      borderWidth: 1.5,
      borderColor: p.border,
      borderRadius: radius.md,
      backgroundColor: p.inputBg,
      paddingHorizontal: space.lg,
      fontFamily: fonts.body,
      fontSize: type.body,
      color: p.text,
    },
    inputMulti: { minHeight: 96, paddingTop: space.md, textAlignVertical: 'top' },
    inputFocus: { borderColor: p.focus },
    inputError: { borderColor: p.danger },
    errorBox: { backgroundColor: p.dangerBg, borderRadius: radius.sm, padding: space.md },

    chip: { minHeight: 40, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: p.tonal, alignItems: 'center', justifyContent: 'center' },
    chipOn: { backgroundColor: p.chipOn },
    chipText: { color: p.tonalText, fontFamily: fonts.semibold, fontSize: type.body },
    chipTextOn: { color: p.chipOnText },

    option: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: p.border,
      backgroundColor: p.card,
    },
    optionOn: { borderColor: p.focus, backgroundColor: p.tonal },
    optionText: { flex: 1, fontFamily: fonts.body, fontSize: type.body, color: p.text },
    radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: p.muted, alignItems: 'center', justifyContent: 'center' },
    radioOn: { borderColor: p.focus },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: brand.californiaGold },

    badge: { paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.pill, alignSelf: 'flex-start' },
    badgeText: { fontFamily: fonts.bold, fontSize: 12 },
  });
}

export function useStyles() {
  const { palette } = useTheme();
  return useMemo(() => makeStyles(palette), [palette]);
}

type Tone = 'default' | 'muted' | 'accent' | 'onDark' | 'onDarkMuted' | 'gold' | 'danger';

export function Text({
  variant = 'body',
  tone = 'default',
  style,
  ...props
}: TextProps & { variant?: 'title' | 'heading' | 'body' | 'strong' | 'caption' | 'label'; tone?: Tone }) {
  const { palette: p } = useTheme();
  const heading = variant === 'title' || variant === 'heading';
  const color = {
    default: heading ? p.heading : p.text,
    muted: p.muted,
    accent: p.accentText,
    onDark: '#FFFFFF',
    onDarkMuted: '#C9D8E8',
    gold: brand.californiaGold,
    danger: p.danger,
  }[tone];
  const base = {
    title: { fontFamily: fonts.displayBold, fontSize: type.title, lineHeight: 36, letterSpacing: -0.3 },
    heading: { fontFamily: fonts.display, fontSize: type.heading, lineHeight: 26 },
    body: { fontFamily: fonts.body, fontSize: type.body, lineHeight: 22 },
    strong: { fontFamily: fonts.semibold, fontSize: type.body, lineHeight: 22 },
    caption: { fontFamily: fonts.body, fontSize: type.caption, lineHeight: 18 },
    label: { fontFamily: fonts.semibold, fontSize: type.caption, lineHeight: 18 },
  }[variant];
  return <RNText {...props} style={[base, { color: variant === 'label' && tone === 'default' ? p.muted : color }, style]} />;
}

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const s = useStyles();
  const content = <View style={s.screenInner}>{children}</View>;
  return (
    <SafeAreaView style={s.screen} edges={['bottom', 'left', 'right']}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

export function Section({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      {title || action ? (
        <Row style={{ justifyContent: 'space-between', minHeight: 28 }}>
          {title ? <Text variant="heading">{title}</Text> : <View />}
          {action}
        </Row>
      ) : null}
      {children}
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  const s = useStyles();
  const body = <View style={[s.card, style]}>{children}</View>;
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && s.pressed}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Group({ children }: { children: ReactNode }) {
  const s = useStyles();
  const items = Children.toArray(children);
  return (
    <View style={[s.card, { padding: 0, gap: 0, overflow: 'hidden' }]}>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 ? <View style={s.divider} /> : null}
          {child}
        </View>
      ))}
    </View>
  );
}

export function ListRow({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  const s = useStyles();
  const { palette: p } = useTheme();
  const body = <View style={s.listRow}>{children}</View>;
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && { backgroundColor: p.tonal }}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Row({ children, wrap, style }: { children: ReactNode; wrap?: boolean; style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: 'row', gap: space.sm, alignItems: 'center', flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>
      {children}
    </View>
  );
}

export function Rings() {
  const ring = (size: number, right: number, top: number, alpha: number) => ({
    position: 'absolute' as const,
    right,
    top,
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 2,
    borderColor: `rgba(253,181,21,${alpha})`,
  });
  return (
    <>
      <View pointerEvents="none" style={ring(190, -60, -80, 0.55)} />
      <View pointerEvents="none" style={ring(120, -30, -48, 0.35)} />
    </>
  );
}

export function GoldBar({ height = 3 }: { height?: number }) {
  return <LinearGradient colors={gradients.metallic} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height }} />;
}

export function Hero({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { palette: p } = useTheme();
  return (
    <View style={[{ borderRadius: radius.lg, overflow: 'hidden' }, style]}>
      <LinearGradient colors={p.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Rings />
      <GoldBar height={4} />
      <View style={{ padding: space.xl, gap: space.sm }}>{children}</View>
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'gold' | 'tonal' | 'danger' | 'ghost';
  size?: 'md' | 'sm';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const s = useStyles();
  const { palette: p } = useTheme();
  const off = disabled || loading;
  const spinner = variant === 'primary' ? brand.californiaGold : p.accentText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [s.btn, size === 'sm' ? s.btnSm : s.btnMd, s[`btn_${variant}`], off && s.btnOff, pressed && s.pressed, style]}
    >
      {variant === 'gold' ? (
        <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      ) : null}
      {loading ? (
        <ActivityIndicator color={spinner} />
      ) : (
        <RNText style={[s.btnText, size === 'sm' && { fontSize: type.caption }, s[`btnText_${variant}`]]}>{title}</RNText>
      )}
    </Pressable>
  );
}

export function Input({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  const s = useStyles();
  const { palette: p } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="label">{label}</Text>
      <TextInput
        placeholderTextColor={p.muted}
        accessibilityLabel={label}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[s.input, props.multiline && s.inputMulti, focused && s.inputFocus, error ? s.inputError : null]}
      />
      {error ? <Text variant="caption" tone="danger">{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [s.chip, selected && s.chipOn, pressed && s.pressed]}
    >
      <RNText style={[s.chipText, selected && s.chipTextOn]}>{label}</RNText>
    </Pressable>
  );
}

export function Option({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [s.option, selected && s.optionOn, pressed && s.pressed]}
    >
      <View style={[s.radio, selected && s.radioOn]}>{selected ? <View style={s.radioDot} /> : null}</View>
      <RNText style={[s.optionText, selected && { fontFamily: fonts.semibold }]}>{label}</RNText>
    </Pressable>
  );
}

export function Badge({ label, tone = 'blue' }: { label: string; tone?: 'blue' | 'gold' | 'green' | 'red' | 'gray' }) {
  const s = useStyles();
  const { palette: p } = useTheme();
  const colors = {
    blue: [p.tonal, p.tonalText],
    gold: [p.goldSoft, p.goldSoftText],
    green: [p.successBg, p.success],
    red: [p.dangerBg, p.danger],
    gray: [p.grayBg, p.grayText],
  }[tone];
  return (
    <View style={[s.badge, { backgroundColor: colors[0] }]}>
      <RNText style={[s.badgeText, { color: colors[1] }]}>{label}</RNText>
    </View>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const { palette: p } = useTheme();
  const pick = p.avatars[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % p.avatars.length]!;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient colors={pick.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <RNText style={{ fontFamily: fonts.bold, fontSize: size * 0.38, color: pick.fg }}>{initials(name)}</RNText>
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const { palette: p } = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: p.tonalStrong, overflow: 'hidden' }}>
      <LinearGradient
        colors={gradients.gold}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ height: 8, width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </View>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  const s = useStyles();
  return message ? (
    <View style={s.errorBox} accessibilityRole="alert">
      <Text variant="caption" tone="danger" style={{ fontFamily: fonts.semibold }}>{message}</Text>
    </View>
  ) : null;
}

export function Loading() {
  const { palette: p } = useTheme();
  return (
    <View style={{ flex: 1, padding: space.xxl, alignItems: 'center', justifyContent: 'center', backgroundColor: p.bg }}>
      <ActivityIndicator color={p.accentText} />
    </View>
  );
}

export function ThemeToggle() {
  const { scheme, toggle } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={scheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      onPress={toggle}
      hitSlop={8}
    >
      <RNText style={{ fontFamily: fonts.semibold, fontSize: type.caption, color: '#C9D8E8' }}>{scheme === 'dark' ? 'Light mode' : 'Dark mode'}</RNText>
    </Pressable>
  );
}
