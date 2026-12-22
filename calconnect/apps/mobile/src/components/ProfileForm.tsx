import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { colors, radius, space } from '@/theme';
import { DAYS, DAY_LABELS, HOURS, type Me, type Questionnaire } from '@/lib/types';
import { Button, Chip, ErrorText, Input, Row, Text } from './ui';

export type ProfileValues = Pick<Me, 'displayName' | 'bio' | 'wantsToTutor' | 'availability'> & {
  questionnaire: Questionnaire;
};

const DEFAULT_Q: Questionnaire = {
  learningStyle: 'visual',
  sessionMode: 'either',
  structure: 3,
  pace: 3,
  energy: 3,
  feedback: 3,
};

const STYLES: [Questionnaire['learningStyle'], string][] = [
  ['visual', 'Diagrams'],
  ['verbal', 'Talking it out'],
  ['hands_on', 'Hands-on practice'],
  ['examples', 'Worked examples'],
];
const MODES: [Questionnaire['sessionMode'], string][] = [
  ['online', 'Online'],
  ['in_person', 'In person'],
  ['either', 'Either'],
];
const SCALES: { key: 'structure' | 'pace' | 'energy' | 'feedback'; left: string; right: string }[] = [
  { key: 'structure', left: 'Free-flowing', right: 'Planned agenda' },
  { key: 'pace', left: 'Slow and thorough', right: 'Fast and efficient' },
  { key: 'energy', left: 'Calm', right: 'Energetic' },
  { key: 'feedback', left: 'Gentle', right: 'Direct' },
];

export function ProfileForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<ProfileValues>;
  submitLabel: string;
  onSubmit: (v: ProfileValues) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.displayName ?? '');
  const [bio, setBio] = useState(initial?.bio ?? '');
  const [wantsToTutor, setWantsToTutor] = useState(initial?.wantsToTutor ?? false);
  const [q, setQ] = useState<Questionnaire>(initial?.questionnaire ?? DEFAULT_Q);
  const [slots, setSlots] = useState<Set<string>>(new Set(initial?.availability ?? []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (slot: string) =>
    setSlots((prev) => {
      const next = new Set(prev);
      if (!next.delete(slot)) next.add(slot);
      return next;
    });

  async function submit() {
    if (!name.trim()) return setError('Add a display name (first name is fine).');
    if (slots.size === 0) return setError('Pick at least one time you are available.');
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ displayName: name.trim(), bio: bio.trim(), wantsToTutor, questionnaire: q, availability: [...slots] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: space.md }}>
      <Input label="Display name" value={name} onChangeText={setName} maxLength={60} placeholder="First name or nickname" />
      <Input label="About you" value={bio} onChangeText={setBio} multiline maxLength={500} placeholder="Major, year, what you enjoy about the subject" />

      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700' }}>I want to tutor too</Text>
          <Text variant="small">You will take a short knowledge test per subject first.</Text>
        </View>
        <Switch value={wantsToTutor} onValueChange={setWantsToTutor} trackColor={{ true: colors.berkeleyBlue }} thumbColor={colors.californiaGold} />
      </Row>

      <Text variant="label">How you learn best</Text>
      <Row wrap>{STYLES.map(([v, l]) => <Chip key={v} label={l} selected={q.learningStyle === v} onPress={() => setQ({ ...q, learningStyle: v })} />)}</Row>

      <Text variant="label">Session format</Text>
      <Row wrap>{MODES.map(([v, l]) => <Chip key={v} label={l} selected={q.sessionMode === v} onPress={() => setQ({ ...q, sessionMode: v })} />)}</Row>

      {SCALES.map(({ key, left, right }) => (
        <View key={key} style={{ gap: space.xs }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="small">{left}</Text>
            <Text variant="small">{right}</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`${left} to ${right}: ${n}`}
                accessibilityState={{ selected: q[key] === n }}
                onPress={() => setQ({ ...q, [key]: n })}
                style={[st.dot, q[key] === n && st.dotOn]}
              >
                <Text style={{ color: q[key] === n ? colors.californiaGold : colors.berkeleyBlue, fontWeight: '700' }}>{n}</Text>
              </Pressable>
            ))}
          </Row>
        </View>
      ))}

      <Text variant="label">When are you free? (tap to toggle)</Text>
      <View style={{ flexDirection: 'row', gap: 2 }}>
        <View style={{ width: 40 }} />
        {DAY_LABELS.map((d) => (
          <Text key={d} variant="small" style={{ flex: 1, textAlign: 'center' }}>{d}</Text>
        ))}
      </View>
      {HOURS.map((h) => (
        <View key={h} style={{ flexDirection: 'row', gap: 2 }}>
          <Text variant="small" style={{ width: 40 }}>{`${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'a' : 'p'}`}</Text>
          {DAYS.map((d) => {
            const slot = `${d}-${h}`;
            const on = slots.has(slot);
            return (
              <Pressable
                key={slot}
                accessibilityRole="checkbox"
                accessibilityLabel={`${d} ${h}:00`}
                accessibilityState={{ checked: on }}
                onPress={() => toggle(slot)}
                style={[st.cell, on && st.cellOn]}
              />
            );
          })}
        </View>
      ))}

      <ErrorText message={error} />
      <Button title={submitLabel} onPress={submit} loading={busy} />
    </View>
  );
}

const st = StyleSheet.create({
  dot: { width: 48, height: 48, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.berkeleyBlue, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  dotOn: { backgroundColor: colors.berkeleyBlue },
  cell: { flex: 1, height: 28, borderRadius: 4, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  cellOn: { backgroundColor: colors.californiaGold, borderColor: colors.medalist },
});
