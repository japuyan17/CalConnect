import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Avatar, Button, Card, Chip, ErrorText, Input, Row, Screen, Section, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { prettyDate, prettySubject } from '@/lib/format';
import { nextDatesForSlot, slotLabel } from '@/lib/types';
import { space } from '@/theme';

export default function NewSession() {
  const { tutorId, tutorName, subjectId, slots } = useLocalSearchParams<{ tutorId: string; tutorName: string; subjectId: string; slots: string }>();
  const router = useRouter();
  const options = slots ? slots.split(',').filter(Boolean) : [];
  const [slot, setSlot] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [mode, setMode] = useState<'online' | 'in_person'>('online');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!slot || !date) return;
    setBusy(true);
    setError(null);
    try {
      const { id } = await api<{ id: string }>('/sessions', { body: { tutorId, subjectId, slot, date, mode, note } });
      router.replace({ pathname: '/session/[id]', params: { id } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const summary = slot && date ? `${prettyDate(date)} · ${slotLabel(slot)} · ${mode === 'online' ? 'Online' : 'In person'}` : 'Choose a time and date below';

  return (
    <Screen>
      <Card>
        <Row style={{ gap: space.md }}>
          <Avatar name={tutorName ?? '?'} size={48} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Text variant="heading">{tutorName}</Text>
            <Text variant="caption" tone="muted">{prettySubject(subjectId ?? '')}</Text>
          </View>
        </Row>
        <Text variant="strong">{summary}</Text>
        <ErrorText message={error} />
        <Button title="Send request" variant="gold" onPress={submit} loading={busy} disabled={!slot || !date} />
      </Card>

      <Section title="Time">
        <Card>
          {options.length === 0 ? <Text tone="muted">You and this tutor have no overlapping times. Add more availability in your profile.</Text> : null}
          <Row wrap>{options.map((o) => <Chip key={o} label={slotLabel(o)} selected={slot === o} onPress={() => { setSlot(o); setDate(null); }} />)}</Row>
        </Card>
      </Section>

      {slot ? (
        <Section title="Date">
          <Card>
            <Row wrap>{nextDatesForSlot(slot).map((d) => <Chip key={d} label={prettyDate(d)} selected={date === d} onPress={() => setDate(d)} />)}</Row>
          </Card>
        </Section>
      ) : null}

      <Section title="Details">
        <Card>
          <Text variant="label">Format</Text>
          <Row>
            <Chip label="Online" selected={mode === 'online'} onPress={() => setMode('online')} />
            <Chip label="In person" selected={mode === 'in_person'} onPress={() => setMode('in_person')} />
          </Row>
          <Input label="What do you want to work on?" value={note} onChangeText={setNote} multiline maxLength={500} placeholder="e.g. recursion and tree problems" />
          <Text variant="caption" tone="muted">Meet in public campus spaces for in-person sessions.</Text>
        </Card>
      </Section>
    </Screen>
  );
}
