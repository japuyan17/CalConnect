import { useRouter } from 'expo-router';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { Badge, Card, ErrorText, Group, ListRow, Loading, Screen, Section, Text } from '@/components/ui';
import { dateParts, prettySubject } from '@/lib/format';
import { db } from '@/lib/firebase';
import { slotLabel, type SessionDoc } from '@/lib/types';
import { fonts, radius, space } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

const tone = { requested: 'gold', accepted: 'green', declined: 'red', cancelled: 'gray', completed: 'blue' } as const;

function DateTile({ date }: { date: string }) {
  const { palette: p } = useTheme();
  const { month, day } = dateParts(date);
  return (
    <View style={[st.tile, { backgroundColor: p.tonal }]}>
      <Text variant="caption" style={{ color: p.goldSoftText, fontFamily: fonts.bold, textTransform: 'uppercase' }}>{month}</Text>
      <Text variant="heading" style={{ color: p.tonalText }}>{day}</Text>
    </View>
  );
}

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

  const groups = useMemo(() => {
    const all = items ?? [];
    const uid = user?.uid;
    return [
      { title: 'Needs your response', rows: all.filter((x) => x.status === 'requested' && x.tutorId === uid) },
      { title: 'Upcoming', rows: all.filter((x) => x.status === 'accepted' || (x.status === 'requested' && x.studentId === uid)) },
      { title: 'History', rows: all.filter((x) => ['declined', 'cancelled', 'completed'].includes(x.status)) },
    ].filter((g) => g.rows.length);
  }, [items, user]);

  if (!items && !error) return <Loading />;

  const open = (id: string) => router.push({ pathname: '/session/[id]', params: { id } });

  return (
    <Screen>
      <ErrorText message={error} />
      {items?.length === 0 ? (
        <Card>
          <Text variant="heading">No sessions yet</Text>
          <Text tone="muted">Find a tutor to book your first session.</Text>
        </Card>
      ) : null}
      {groups.map((g) => (
        <Section key={g.title} title={g.title}>
          <Group>
            {g.rows.map((x) => {
              const mine = x.studentId === user?.uid;
              return (
                <ListRow key={x.id} onPress={() => open(x.id)}>
                  <DateTile date={x.date} />
                  <View style={{ flex: 1, gap: space.xs }}>
                    <Text variant="strong">{mine ? x.tutorName : x.studentName}</Text>
                    <Text variant="caption" tone="muted">
                      {prettySubject(x.subjectId)} · {slotLabel(x.slot)} · {x.mode === 'online' ? 'Online' : 'In person'}
                    </Text>
                  </View>
                  <Badge label={x.status === 'requested' && mine ? 'awaiting reply' : x.status} tone={tone[x.status]} />
                </ListRow>
              );
            })}
          </Group>
        </Section>
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  tile: { width: 52, height: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
