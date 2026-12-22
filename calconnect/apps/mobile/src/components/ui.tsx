import { type ReactNode } from 'react';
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
import { colors, font, radius, space } from '@/theme';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const content = <View style={s.screenInner}>{children}</View>;
  return (
    <SafeAreaView style={s.screen} edges={['bottom', 'left', 'right']}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

export function Text({ variant = 'body', style, ...props }: TextProps & { variant?: 'h1' | 'h2' | 'body' | 'small' | 'label' }) {
  return <RNText {...props} style={[s.text, s[variant], style]} />;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off }}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [s.btn, s[`btn_${variant}`], off && s.btnOff, pressed && s.pressed, style]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.californiaGold : colors.berkeleyBlue} />
      ) : (
        <RNText style={[s.btnText, s[`btnText_${variant}`]]}>{title}</RNText>
      )}
    </Pressable>
  );
}

export function Input({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={s.field}>
      <Text variant="label">{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        {...props}
        style={[s.input, props.multiline && s.inputMulti, error ? s.inputError : null]}
      />
      {error ? <Text variant="small" style={{ color: colors.danger }}>{error}</Text> : null}
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  const body = <View style={[s.card, style]}>{children}</View>;
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && s.pressed}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[s.chip, selected && s.chipOn]}
    >
      <RNText style={[s.chipText, selected && s.chipTextOn]}>{label}</RNText>
    </Pressable>
  );
}

export function Badge({ label, tone = 'blue' }: { label: string; tone?: 'blue' | 'gold' | 'green' | 'red' | 'gray' }) {
  return (
    <View style={[s.badge, { backgroundColor: badgeBg[tone] }]}>
      <RNText style={[s.badgeText, { color: badgeFg[tone] }]}>{label}</RNText>
    </View>
  );
}

export function Row({ children, wrap, style }: { children: ReactNode; wrap?: boolean; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', gap: space.sm, alignItems: 'center', flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function ErrorText({ message }: { message: string | null }) {
  return message ? <Text style={{ color: colors.danger }} accessibilityRole="alert">{message}</Text> : null;
}

export function Loading() {
  return (
    <View style={{ padding: space.xl }}>
      <ActivityIndicator color={colors.berkeleyBlue} />
    </View>
  );
}

const badgeBg = { blue: '#E3ECF5', gold: '#FFF3D1', green: '#E1F1E2', red: '#FBE4E2', gray: '#ECE9E1' };
const badgeFg = { blue: colors.berkeleyBlue, gold: '#7A5200', green: colors.success, red: colors.danger, gray: colors.pacific };

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  screenInner: { padding: space.md, gap: space.md, width: '100%', maxWidth: 640, alignSelf: 'center' },
  text: { color: colors.text, fontSize: font.body },
  h1: { fontSize: font.h1, fontWeight: '800', color: colors.berkeleyBlue },
  h2: { fontSize: font.h2, fontWeight: '700', color: colors.berkeleyBlue },
  body: {},
  small: { fontSize: font.small, color: colors.muted },
  label: { fontSize: font.small, fontWeight: '700', color: colors.pacific, textTransform: 'uppercase', letterSpacing: 0.5 },
  btn: { minHeight: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  btn_primary: { backgroundColor: colors.berkeleyBlue },
  btn_secondary: { backgroundColor: colors.californiaGold },
  btn_danger: { backgroundColor: colors.danger },
  btn_ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.berkeleyBlue },
  btnOff: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  btnText: { fontSize: font.body, fontWeight: '700' },
  btnText_primary: { color: colors.white },
  btnText_secondary: { color: colors.berkeleyBlue },
  btnText_danger: { color: colors.white },
  btnText_ghost: { color: colors.berkeleyBlue },
  field: { gap: space.xs },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    paddingHorizontal: space.md,
    fontSize: font.body,
    color: colors.text,
  },
  inputMulti: { minHeight: 96, paddingTop: space.sm, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    gap: space.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.berkeleyBlue,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.berkeleyBlue },
  chipText: { color: colors.berkeleyBlue, fontWeight: '600' },
  chipTextOn: { color: colors.californiaGold },
  badge: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
});
