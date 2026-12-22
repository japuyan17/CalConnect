import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { Button, ErrorText, Screen, Text } from '@/components/ui';
import { errorMessage } from '@/lib/api';

export default function VerifyEmail() {
  const { user, checkVerification, resendVerification, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<void>, ok?: string) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await fn();
      if (ok) setMessage(ok);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text variant="h1" style={{ paddingTop: 48 }}>Check your inbox</Text>
      <Text>
        We sent a verification link to <Text style={{ fontWeight: '700' }}>{user?.email}</Text>. Open it, then come back and tap the button below.
      </Text>
      <Button title="I've verified my email" onPress={() => run(checkVerification)} loading={busy} />
      <Button title="Resend email" variant="ghost" onPress={() => run(resendVerification, 'Verification email sent.')} disabled={busy} />
      <Button title="Use a different account" variant="ghost" onPress={() => run(signOut)} disabled={busy} />
      {message ? <Text style={{ color: '#2E7D32' }}>{message}</Text> : null}
      <ErrorText message={error} />
    </Screen>
  );
}
