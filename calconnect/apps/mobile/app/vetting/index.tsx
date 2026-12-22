import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, ErrorText, Loading, Row, Screen, Text } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { Subject } from '@/lib/types';

type Status = { qualifications: { subjectId: string; score: number; expiresAt: { _seconds: number } }[]; cooldowns: Record<string, number> };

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
      <Text>
        Every tutor passes a timed knowledge check for each subject they teach. You need 80% to qualify, and you can retake a failed check after 72 hours.
      </Text>
      {subjects.map((s) => {
        const qual = status.qualifications.find((q) => q.subjectId === s.id);
        const cooldown = status.cooldowns[s.id];
        const qualified = !!qual;
        const hours = cooldown ? Math.ceil((cooldown - Date.now()) / 3600000) : 0;
        return (
          <Card key={s.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="h2">{s.name}</Text>
              {qualified ? <Badge label="Qualified" tone="green" /> : null}
            </Row>
            <Text variant="small">{s.description}</Text>
            <Text variant="small">{s.testLength} questions · {s.timeLimitMin} minutes</Text>
            {!qualified ? (
              <Button
                title={hours > 0 ? `Retake available in ~${hours}h` : 'Start check'}
                disabled={hours > 0}
                onPress={() => router.push({ pathname: '/vetting/[subjectId]', params: { subjectId: s.id } })}
              />
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
