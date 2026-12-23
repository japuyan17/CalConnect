import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, ErrorText, Group, Hero, ListRow, Loading, Row, Screen, Section, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { Subject } from '@/lib/types';
import { radius, space } from '@/theme';

type Status = { qualifications: { subjectId: string }[]; cooldowns: Record<string, number> };

const FACTS = [
  ['80%', 'to pass'],
  ['72h', 'retake wait'],
  ['12 mo', 'valid for'],
] as const;

export default function Vetting() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<Subject[] | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([api<Subject[]>('/subjects'), api<Status>('/vetting/status')])
      .then(([s, st]) => {
        setSubjects(s);
        setStatus(st);
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  useEffect(load, [load]);

  if (!subjects || !status) return error ? <Screen><ErrorText message={error} /></Screen> : <Loading />;

  return (
    <Screen>
      <Hero>
        <Text variant="title" tone="onDark">Become a verified tutor</Text>
        <Text tone="onDarkMuted">Pass a short timed check in each subject you want to teach. Students see a Verified badge on your profile.</Text>
        <Row style={{ marginTop: space.md, gap: space.md }}>
          {FACTS.map(([big, small]) => (
            <View key={small} style={{ flex: 1, padding: space.md, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.12)', gap: 2 }}>
              <Text variant="heading" tone="gold">{big}</Text>
              <Text variant="caption" tone="onDarkMuted">{small}</Text>
            </View>
          ))}
        </Row>
      </Hero>

      <Section title="Subjects">
        <Group>
          {subjects.map((s) => {
            const qualified = status.qualifications.some((q) => q.subjectId === s.id);
            const cooldown = status.cooldowns[s.id];
            const hours = cooldown ? Math.ceil((cooldown - Date.now()) / 3600000) : 0;
            return (
              <ListRow key={s.id}>
                <View style={{ flex: 1, gap: space.xs }}>
                  <Text variant="strong">{s.name}</Text>
                  <Text variant="caption" tone="muted">{s.description}</Text>
                  <Text variant="caption" tone="muted">{s.testLength} questions · {s.timeLimitMin} min</Text>
                </View>
                {qualified ? (
                  <Badge label="Qualified" tone="green" />
                ) : hours > 0 ? (
                  <Badge label={`Retry in ${hours}h`} tone="gray" />
                ) : (
                  <Button title="Start" size="sm" onPress={() => router.push({ pathname: '/vetting/[subjectId]', params: { subjectId: s.id } })} />
                )}
              </ListRow>
            );
          })}
        </Group>
      </Section>
    </Screen>
  );
}
