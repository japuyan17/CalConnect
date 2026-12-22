import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Badge, Card, Chip, ErrorText, Loading, Row, Screen, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { slotLabel, type Match, type Subject } from '@/lib/types';

export default function Find() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<Subject[] | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Subject[]>('/subjects').then(setSubjects).catch((e) => setError(errorMessage(e)));
  }, []);

  async function pick(s: Subject) {
    setSubject(s);
    setMatches(null);
    setError(null);
    setLoading(true);
    try {
      const res = await api<{ matches: Match[] }>('/matches', { body: { subjectId: s.id } });
      setMatches(res.matches);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  if (!subjects && !error) return <Loading />;

  return (
    <Screen>
      <Text variant="h2">What do you need help with?</Text>
      <Row wrap>
        {subjects?.map((s) => (
          <Chip key={s.id} label={s.courses[0] ? `${s.name} (${s.courses.join(', ')})` : s.name} selected={subject?.id === s.id} onPress={() => pick(s)} />
        ))}
      </Row>
      <ErrorText message={error} />
      {loading ? <Loading /> : null}
      {matches?.length === 0 ? <Text>No verified tutors for this subject yet. Check back soon.</Text> : null}
      {matches?.map((m) => (
        <Card
          key={m.tutorId}
          onPress={() =>
            router.push({
              pathname: '/session/new',
              params: { tutorId: m.tutorId, tutorName: m.displayName, subjectId: subject!.id, slots: m.sharedSlots.join(',') },
            })
          }
        >
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="h2">{m.displayName}</Text>
            <Badge label={`${Math.round(m.score * 100)}% match`} tone="gold" />
          </Row>
          <Row wrap>
            <Badge label="Knowledge verified" tone="green" />
            <Badge label={m.ratingCount ? `★ ${m.ratingAvg.toFixed(1)} (${m.ratingCount})` : 'New tutor'} tone="blue" />
            {m.sessionsCompleted ? <Badge label={`${m.sessionsCompleted} sessions`} tone="gray" /> : null}
          </Row>
          {m.bio ? <Text numberOfLines={3}>{m.bio}</Text> : null}
          <Text variant="small">
            {m.sharedSlots.length ? `Shared times: ${m.sharedSlots.slice(0, 4).map(slotLabel).join(', ')}${m.sharedSlots.length > 4 ? '…' : ''}` : 'No overlapping times yet'}
          </Text>
        </Card>
      ))}
    </Screen>
  );
}
