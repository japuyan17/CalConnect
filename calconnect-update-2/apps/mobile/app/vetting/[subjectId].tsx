import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Card, ErrorText, Hero, Loading, Option, ProgressBar, Row, Screen, Text } from '@/components/ui';
import { space } from '@/theme';
import { api, errorMessage } from '@/lib/api';

type Attempt = { attemptId: string; expiresAt: number; questions: { prompt: string; choices: string[] }[] };
type Result = { passed: boolean; late: boolean; score: number; correct: number; total: number; threshold: number };

export default function Take() {
  const { subjectId } = useLocalSearchParams<{ subjectId: string }>();
  const router = useRouter();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    api<Attempt>('/vetting/start', { body: { subjectId } })
      .then((a) => {
        setAttempt(a);
        setAnswers(a.questions.map(() => null));
      })
      .catch((e) => setError(errorMessage(e)));
  }, [subjectId]);

  async function submit(final: (number | null)[]) {
    if (!attempt || submitted.current) return;
    submitted.current = true;
    setBusy(true);
    try {
      setResult(await api<Result>('/vetting/submit', { body: { attemptId: attempt.attemptId, answers: final } }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!attempt || result) return;
    const tick = () => {
      const remaining = Math.max(0, Math.round((attempt.expiresAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) void submit(answers);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  });

  if (error) {
    return (
      <Screen>
        <ErrorText message={error} />
        <Button title="Back" variant="tonal" onPress={() => router.back()} />
      </Screen>
    );
  }
  if (result) {
    return (
      <Screen>
        <Hero>
          <Text variant="title" tone="onDark">{result.passed ? 'You qualified!' : result.late ? 'Time ran out' : 'Not this time'}</Text>
          <Text tone="onDarkMuted">
            You scored {result.score}% ({result.correct}/{result.total}). You need {result.threshold}%.
          </Text>
        </Hero>
        <Card>
          <Text tone="muted">
            {result.passed ? 'Students can now find and book you for this subject.' : 'Review the material and try again after the 72 hour cooldown.'}
          </Text>
          <Button title="Done" variant={result.passed ? 'gold' : 'primary'} onPress={() => router.dismissTo('/(tabs)/profile')} />
        </Card>
      </Screen>
    );
  }
  if (!attempt) return <Loading />;

  const q = attempt.questions[index]!;
  const last = index === attempt.questions.length - 1;
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <Screen>
      <View style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="label">Question {index + 1} of {attempt.questions.length}</Text>
          <Badge label={`${mm}:${ss}`} tone={left < 60 ? 'red' : 'gold'} />
        </Row>
        <ProgressBar value={(index + 1) / attempt.questions.length} />
      </View>
      <Card>
        <Text variant="heading">{q.prompt}</Text>
      </Card>
      <View style={{ gap: space.md }}>
        {q.choices.map((c, i) => (
          <Option key={i} label={c} selected={answers[index] === i} onPress={() => setAnswers((a) => a.map((v, k) => (k === index ? i : v)))} />
        ))}
      </View>
      <Button
        title={last ? 'Submit' : 'Next'}
        variant={last ? 'gold' : 'primary'}
        loading={busy}
        disabled={answers[index] === null}
        onPress={() => (last ? submit(answers) : setIndex(index + 1))}
      />
    </Screen>
  );
}
