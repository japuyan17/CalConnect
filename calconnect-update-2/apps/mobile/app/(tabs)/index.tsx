import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Avatar, Badge, Card, Chip, ErrorText, Group, ListRow, Loading, Row, Screen, Section, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { slotLabel, type Match, type Subject } from '@/lib/types';
import { space } from '@/theme';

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
      <Section title="What do you need help with?">
        <Card>
          <Row wrap>
            {subjects?.map((s) => (
              <Chip key={s.id} label={s.courses[0] ? `${s.name} · ${s.courses[0]}` : s.name} selected={subject?.id === s.id} onPress={() => pick(s)} />
            ))}
          </Row>
        </Card>
      </Section>

      <ErrorText message={error} />
      {!subject && !error ? <Text tone="muted">Pick a subject to see verified tutors ranked for you.</Text> : null}
      {loading ? <Loading /> : null}

      {matches ? (
        <Section title={matches.length ? 'Top matches' : subject?.name}>
          {matches.length === 0 ? (
            <Card>
              <Text>No verified tutors for this subject yet. Check back soon.</Text>
            </Card>
          ) : (
            <Group>
              {matches.map((m) => (
                <ListRow
                  key={m.tutorId}
                  onPress={() =>
                    router.push({
                      pathname: '/session/new',
                      params: { tutorId: m.tutorId, tutorName: m.displayName, subjectId: subject!.id, slots: m.sharedSlots.join(',') },
                    })
                  }
                >
                  <Avatar name={m.displayName} size={48} />
                  <View style={{ flex: 1, gap: space.xs }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text variant="strong">{m.displayName}</Text>
                      <Badge label={`${Math.round(m.score * 100)}% match`} tone="gold" />
                    </Row>
                    <Row wrap>
                      <Badge label="Verified" tone="green" />
                      <Badge label={m.ratingCount ? `★ ${m.ratingAvg.toFixed(1)} (${m.ratingCount})` : 'New tutor'} tone="blue" />
                    </Row>
                    {m.bio ? <Text variant="caption" tone="muted" numberOfLines={2}>{m.bio}</Text> : null}
                    <Text variant="caption" tone="muted">
                      {m.sharedSlots.length ? `Shared: ${m.sharedSlots.slice(0, 3).map(slotLabel).join(', ')}${m.sharedSlots.length > 3 ? ` +${m.sharedSlots.length - 3}` : ''}` : 'No overlapping times yet'}
                    </Text>
                  </View>
                </ListRow>
              ))}
            </Group>
          )}
        </Section>
      ) : null}
    </Screen>
  );
}
