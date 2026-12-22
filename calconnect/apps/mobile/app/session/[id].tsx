import { useLocalSearchParams } from 'expo-router';
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { Badge, Button, Card, Chip, ErrorText, Input, Loading, Row, Screen, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { db } from '@/lib/firebase';
import { slotLabel, type SessionDoc } from '@/lib/types';
import { colors } from '@/theme';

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
  const chatOpen = s.status === 'accepted' || s.status === 'completed';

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
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="h2">{isTutor ? s.studentName : s.tutorName}</Text>
          <Badge label={s.status} tone={s.status === 'accepted' ? 'green' : s.status === 'requested' ? 'gold' : 'gray'} />
        </Row>
        <Text>{s.subjectId} · {s.date} · {slotLabel(s.slot)} · {s.mode === 'online' ? 'Online' : 'In person'}</Text>
        {s.note ? <Text variant="small">“{s.note}”</Text> : null}
      </Card>

      <ErrorText message={error} />
      {notice ? <Text style={{ color: colors.success }}>{notice}</Text> : null}

      {s.status === 'requested' && isTutor ? (
        <Row>
          <Button title="Accept" onPress={() => act('accept')} loading={busy} style={{ flex: 1 }} />
          <Button title="Decline" variant="ghost" onPress={() => act('decline')} disabled={busy} style={{ flex: 1 }} />
        </Row>
      ) : null}
      {(s.status === 'requested' && !isTutor) || s.status === 'accepted' ? <Button title="Cancel session" variant="ghost" onPress={() => act('cancel')} disabled={busy} /> : null}
      {s.status === 'accepted' && isTutor ? <Button title="Mark completed" variant="secondary" onPress={() => act('complete')} loading={busy} /> : null}

      {s.status === 'completed' && !isTutor && !s.reviewed && !notice ? (
        <Card>
          <Text variant="h2">How was your session?</Text>
          <Row>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={`${n}★`} selected={rating === n} onPress={() => setRating(n)} />)}</Row>
          <Button title="Submit review" onPress={review} disabled={!rating} loading={busy} />
        </Card>
      ) : null}

      {chatOpen ? (
        <Card>
          <Text variant="h2">Messages</Text>
          {messages.length === 0 ? <Text variant="small">Say hi and share what you want to cover.</Text> : null}
          {messages.map((m) => (
            <Text key={m.id} style={{ alignSelf: m.senderId === user.uid ? 'flex-end' : 'flex-start', backgroundColor: m.senderId === user.uid ? '#E3ECF5' : colors.surface, padding: 8, borderRadius: 12, maxWidth: '85%' }}>
              {m.text}
            </Text>
          ))}
          {s.status === 'accepted' ? (
            <>
              <Input label="Message" value={text} onChangeText={setText} maxLength={1000} />
              <Button title="Send" onPress={send} disabled={!text.trim()} />
            </>
          ) : null}
        </Card>
      ) : null}

      <Button title="Report a problem" variant="ghost" onPress={() => setShowReport(!showReport)} />
      {showReport ? <Row wrap>{REASONS.map(([v, l]) => <Chip key={v} label={l} onPress={() => report(v)} />)}</Row> : null}
    </Screen>
  );
}
