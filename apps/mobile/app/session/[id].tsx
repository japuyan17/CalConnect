import { useLocalSearchParams } from 'expo-router';
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { Avatar, Badge, Button, Card, Chip, ErrorText, Input, Loading, Row, Screen, Section, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { db } from '@/lib/firebase';
import { prettyDate, prettySubject } from '@/lib/format';
import { slotLabel, type SessionDoc } from '@/lib/types';
import { fonts, radius, space } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

type Message = { id: string; senderId: string; text: string };
const REASONS = [
  ['harassment', 'Harassment'],
  ['unqualified', 'Not knowledgeable'],
  ['no_show', 'No show'],
  ['impersonation', 'Impersonation'],
  ['other', 'Other'],
] as const;

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { palette: p } = useTheme();
  const [s, setS] = useState<SessionDoc | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [rating, setRating] = useState(0);
  const [showReport, setShowReport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => onSnapshot(doc(db, 'sessions', id), (d) => d.exists() && setS({ id: d.id, ...(d.data() as Omit<SessionDoc, 'id'>) }), () => setError('Could not load session')), [id]);

  useEffect(() => {
    const q = query(collection(db, 'sessions', id, 'messages'), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => setMessages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Message, 'id'>) }))), () => {});
  }, [id]);

  if (!s || !user) return error ? <Screen><ErrorText message={error} /></Screen> : <Loading />;

  const isTutor = s.tutorId === user.uid;
  const other = isTutor ? s.studentId : s.tutorId;
  const otherName = isTutor ? s.studentName : s.tutorName;
  const chatOpen = s.status === 'accepted' || s.status === 'completed';
  const statusTone = s.status === 'accepted' ? 'green' : s.status === 'requested' ? 'gold' : s.status === 'completed' ? 'blue' : 'gray';

  async function act(action: string) {
    setBusy(true);
    setError(null);
    try {
      await api(`/sessions/${id}/${action}`, { method: 'POST', body: {} });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    const t = text.trim();
    if (!t) return;
    setText('');
    try {
      await addDoc(collection(db, 'sessions', id, 'messages'), { senderId: user!.uid, text: t, createdAt: serverTimestamp() });
    } catch {
      setError('Message could not be sent');
    }
  }

  async function review() {
    setBusy(true);
    try {
      await api(`/sessions/${id}/review`, { body: { rating } });
      setNotice('Thanks for your review!');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function report(reason: string) {
    try {
      await api('/reports', { body: { targetUid: other, sessionId: id, reason } });
      setShowReport(false);
      setNotice('Report sent. Our team will review it.');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Screen>
      <Card>
        <Row style={{ gap: space.md }}>
          <Avatar name={otherName} size={48} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Text variant="heading">{otherName}</Text>
            <Text variant="caption" tone="muted">{prettySubject(s.subjectId)}</Text>
          </View>
          <Badge label={s.status} tone={statusTone} />
        </Row>
        <Text variant="strong">{prettyDate(s.date)} · {slotLabel(s.slot)} · {s.mode === 'online' ? 'Online' : 'In person'}</Text>
        {s.note ? <Text variant="caption" tone="muted">“{s.note}”</Text> : null}

        {s.status === 'requested' && isTutor ? (
          <Row>
            <Button title="Accept" onPress={() => act('accept')} loading={busy} style={{ flex: 1 }} />
            <Button title="Decline" variant="tonal" onPress={() => act('decline')} disabled={busy} style={{ flex: 1 }} />
          </Row>
        ) : null}
        {s.status === 'accepted' && isTutor ? <Button title="Mark completed" variant="gold" onPress={() => act('complete')} loading={busy} /> : null}
        {(s.status === 'requested' && !isTutor) || s.status === 'accepted' ? (
          <Button title="Cancel session" variant="tonal" size="sm" onPress={() => act('cancel')} disabled={busy} style={{ alignSelf: 'flex-start' }} />
        ) : null}
        <ErrorText message={error} />
        {notice ? <Text style={{ color: p.success, fontFamily: fonts.semibold }}>{notice}</Text> : null}
      </Card>

      {s.status === 'completed' && !isTutor && !s.reviewed && !notice ? (
        <Section title="How was your session?">
          <Card>
            <Row wrap>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={`${n}★`} selected={rating === n} onPress={() => setRating(n)} />)}</Row>
            <Button title="Submit review" variant="gold" onPress={review} disabled={!rating} loading={busy} />
          </Card>
        </Section>
      ) : null}

      {chatOpen ? (
        <Section title="Messages">
          <Card>
            {messages.length === 0 ? <Text variant="caption" tone="muted">Say hi and share what you want to cover.</Text> : null}
            {messages.map((m) => {
              const mine = m.senderId === user.uid;
              return (
                <View
                  key={m.id}
                  style={{
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    backgroundColor: mine ? p.primary : p.tonal,
                    paddingVertical: space.sm,
                    paddingHorizontal: space.md,
                    borderRadius: radius.md,
                    maxWidth: '85%',
                  }}
                >
                  <Text style={{ color: mine ? p.onPrimary : p.tonalText }}>{m.text}</Text>
                </View>
              );
            })}
            {s.status === 'accepted' ? (
              <>
                <Input label="Message" value={text} onChangeText={setText} maxLength={1000} />
                <Button title="Send" onPress={send} disabled={!text.trim()} />
              </>
            ) : null}
          </Card>
        </Section>
      ) : null}

      <Section>
        <Button title="Report a problem" variant="ghost" size="sm" onPress={() => setShowReport(!showReport)} style={{ alignSelf: 'flex-start' }} />
        {showReport ? <Row wrap>{REASONS.map(([v, l]) => <Chip key={v} label={l} onPress={() => report(v)} />)}</Row> : null}
      </Section>
    </Screen>
  );
}
