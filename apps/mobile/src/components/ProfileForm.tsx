import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { DAYS, DAY_LABELS, HOURS, type Me, type Questionnaire } from '@/lib/types';
import { brand, fonts, radius, space } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { Button, Card, Chip, ErrorText, Input, Row, Section, Text } from './ui';

export type ProfileValues = Pick<Me, 'displayName' | 'bio' | 'wantsToTutor' | 'availability'> & {
  questionnaire: Questionnaire;
};

const DEFAULT_Q: Questionnaire = { learningStyle: 'visual', sessionMode: 'either', structure: 3, pace: 3, energy: 3, feedback: 3 };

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

const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'a' : 'p'}`;

export function ProfileForm({
  initial,
  submitLabel,
  actionPosition = 'bottom',
  onSubmit,
}: {
  initial?: Partial<ProfileValues>;
  submitLabel: string;
  actionPosition?: 'top' | 'bottom';
  onSubmit: (v: ProfileValues) => Promise<void>;
}) {
  const { palette: p } = useTheme();
  const [name, setName] = useState(initial?.displayName ?? '');
  const [bio, setBio] = useState(initial?.bio ?? '');
  const [wantsToTutor, setWantsToTutor] = useState(initial?.wantsToTutor ?? false);
  const [q, setQ] = useState<Questionnaire>(initial?.questionnaire ?? DEFAULT_Q);
  const [slots, setSlots] = useState<Set<string>>(new Set(initial?.availability ?? []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const toggle = (slot: string) => {
    setSaved(false);
    setSlots((prev) => {
      const next = new Set(prev);
      if (!next.delete(slot)) next.add(slot);
      return next;
    });
  };

  async function submit() {
    if (!name.trim()) return setError('Add a display name (first name is fine).');
    if (slots.size === 0) return setError('Pick at least one time you are available.');
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ displayName: name.trim(), bio: bio.trim(), wantsToTutor, questionnaire: q, availability: [...slots] });
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  const action = (
    <View style={{ gap: space.sm }}>
      <Button title={saved ? 'Saved ✓' : submitLabel} onPress={submit} loading={busy} />
      <ErrorText message={error} />
    </View>
  );

  return (
    <View style={{ gap: space.xl }}>
      {actionPosition === 'top' ? action : null}

      <Section title="Basics">
        <Card>
          <Input label="Display name" value={name} onChangeText={(v) => { setSaved(false); setName(v); }} maxLength={60} placeholder="First name or nickname" />
          <Input label="About you" value={bio} onChangeText={(v) => { setSaved(false); setBio(v); }} multiline maxLength={500} placeholder="Major, year, what you enjoy about the subject" />
        </Card>
      </Section>

      <Section title="Tutoring">
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1, gap: space.xs }}>
              <Text variant="strong">I want to tutor too</Text>
              <Text variant="caption" tone="muted">You take a short knowledge check for each subject first.</Text>
            </View>
            <Switch value={wantsToTutor} onValueChange={(v) => { setSaved(false); setWantsToTutor(v); }} trackColor={{ true: p.primary }} thumbColor={brand.californiaGold} />
          </Row>
        </Card>
      </Section>

      <Section title="How you learn">
        <Card>
          <Text variant="label">Learning style</Text>
          <Row wrap>{STYLES.map(([v, l]) => <Chip key={v} label={l} selected={q.learningStyle === v} onPress={() => { setSaved(false); setQ({ ...q, learningStyle: v }); }} />)}</Row>
          <Text variant="label" style={{ marginTop: space.sm }}>Session format</Text>
          <Row wrap>{MODES.map(([v, l]) => <Chip key={v} label={l} selected={q.sessionMode === v} onPress={() => { setSaved(false); setQ({ ...q, sessionMode: v }); }} />)}</Row>
        </Card>
        <Card>
          {SCALES.map(({ key, left, right }) => (
            <View key={key} style={{ gap: space.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="caption" tone="muted">{left}</Text>
                <Text variant="caption" tone="muted">{right}</Text>
              </Row>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n}
                    accessibilityRole="radio"
                    accessibilityLabel={`${left} to ${right}: ${n}`}
                    accessibilityState={{ selected: q[key] === n }}
                    onPress={() => { setSaved(false); setQ({ ...q, [key]: n }); }}
                    style={[st.step, { backgroundColor: q[key] === n ? p.chipOn : p.tonal }]}
                  >
                    <Text style={{ fontFamily: fonts.bold, color: q[key] === n ? p.chipOnText : p.tonalText }}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </Card>
      </Section>

      <Section title="Availability">
        <Card>
          <Text variant="caption" tone="muted">Tap the hours you are usually free. Tutors and students are matched on overlap.</Text>
          <View style={{ flexDirection: 'row', gap: 3 }}>
            <View style={{ width: 28 }} />
            {DAY_LABELS.map((d) => (
              <Text key={d} variant="caption" tone="muted" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.semibold }}>{d.slice(0, 1)}</Text>
            ))}
          </View>
          {HOURS.map((h) => (
            <View key={h} style={{ flexDirection: 'row', gap: 3, alignItems: 'center' }}>
              <Text variant="caption" tone="muted" style={{ width: 28 }}>{hourLabel(h)}</Text>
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
                    style={[st.cell, { backgroundColor: on ? brand.californiaGold : p.tonal }]}
                  />
                );
              })}
            </View>
          ))}
        </Card>
      </Section>

      {actionPosition === 'bottom' ? action : null}
    </View>
  );
}

const st = StyleSheet.create({
  step: { flex: 1, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  cell: { flex: 1, height: 30, borderRadius: 8 },
});
