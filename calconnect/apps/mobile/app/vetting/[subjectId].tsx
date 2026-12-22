import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Button, Chip, ErrorText, Loading, Screen, Text } from '@/components/ui';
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
        <Button title="Back" variant="ghost" onPress={() => router.back()} />
      </Screen>
    );
  }
  if (result) {
    return (
      <Screen>
        <Text variant="h1">{result.passed ? 'You qualified!' : result.late ? 'Time ran out' : 'Not this time'}</Text>
        <Text>You scored {result.score}% ({result.correct}/{result.total}). You need {result.threshold}%.</Text>
        <Text variant="small">
          {result.passed ? 'Students can now find and book you for this subject.' : 'Review the material and try again after the 72 hour cooldown.'}
        </Text>
        <Button title="Done" onPress={() => router.dismissTo('/(tabs)/profile')} />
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
      <Text variant="small">Question {index + 1} of {attempt.questions.length} · {mm}:{ss} left</Text>
      <Text variant="h2">{q.prompt}</Text>
      {q.choices.map((c, i) => (
        <Chip
          key={i}
          label={c}
          selected={answers[index] === i}
          onPress={() => setAnswers((a) => a.map((v, k) => (k === index ? i : v)))}
        />
      ))}
      <Button
        title={last ? 'Submit' : 'Next'}
        loading={busy}
        disabled={answers[index] === null}
        onPress={() => (last ? submit(answers) : setIndex(index + 1))}
      />
    </Screen>
  );
}
