import { useRouter } from 'expo-router';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { Badge, Card, ErrorText, Loading, Row, Screen, Text } from '@/components/ui';
import { db } from '@/lib/firebase';
import { slotLabel, type SessionDoc } from '@/lib/types';

const tone = { requested: 'gold', accepted: 'green', declined: 'red', cancelled: 'gray', completed: 'blue' } as const;

export default function Sessions() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<SessionDoc[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'sessions'), where('participants', 'array-contains', user.uid), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SessionDoc, 'id'>) }))),
      () => setError('Could not load sessions'),
    );
  }, [user]);

  if (!items && !error) return <Loading />;

  return (
    <Screen>
      <ErrorText message={error} />
      {items?.length === 0 ? <Text>No sessions yet. Find a tutor to get started.</Text> : null}
      {items?.map((s) => (
        <Card key={s.id} onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700' }}>{s.studentId === user?.uid ? `With ${s.tutorName}` : `${s.studentName} requested`}</Text>
            <Badge label={s.status} tone={tone[s.status]} />
          </Row>
          <Text variant="small">{s.date} · {slotLabel(s.slot)} · {s.mode === 'online' ? 'Online' : 'In person'}</Text>
        </Card>
      ))}
    </Screen>
  );
}
