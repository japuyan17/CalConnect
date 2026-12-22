import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Button, Chip, ErrorText, Input, Row, Screen, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { nextDatesForSlot, slotLabel } from '@/lib/types';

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

  return (
    <Screen>
      <Text variant="h2">Session with {tutorName}</Text>
      {options.length === 0 ? <Text>You and this tutor have no overlapping times. Add more availability in your profile.</Text> : null}
      <Text variant="label">Time</Text>
      <Row wrap>{options.map((o) => <Chip key={o} label={slotLabel(o)} selected={slot === o} onPress={() => { setSlot(o); setDate(null); }} />)}</Row>
      {slot ? (
        <>
          <Text variant="label">Date</Text>
          <Row wrap>{nextDatesForSlot(slot).map((d) => <Chip key={d} label={d} selected={date === d} onPress={() => setDate(d)} />)}</Row>
        </>
      ) : null}
      <Text variant="label">Format</Text>
      <Row>
        <Chip label="Online" selected={mode === 'online'} onPress={() => setMode('online')} />
        <Chip label="In person" selected={mode === 'in_person'} onPress={() => setMode('in_person')} />
      </Row>
      <Input label="What do you want to work on?" value={note} onChangeText={setNote} multiline maxLength={500} placeholder="e.g. recursion and tree problems" />
      <Text variant="small">Meet in public campus spaces for in-person sessions.</Text>
      <ErrorText message={error} />
      <Button title="Send request" onPress={submit} loading={busy} disabled={!slot || !date} />
    </Screen>
  );
}
