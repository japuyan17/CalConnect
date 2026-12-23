import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { AuthShell } from '@/components/AuthShell';
import { Button, ErrorText, Row, Text } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { fonts } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

export default function VerifyEmail() {
  const { user, checkVerification, resendVerification, signOut } = useAuth();
  const { palette: p } = useTheme();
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
    <AuthShell title="Check your inbox" subtitle="One quick step to confirm you are a student at your school.">
      <Button title="I've verified my email" onPress={() => run(checkVerification)} loading={busy} />
      <ErrorText message={error} />
      {message ? <Text style={{ color: p.success, fontFamily: fonts.semibold }}>{message}</Text> : null}
      <Text>
        We sent a verification link to <Text variant="strong">{user?.email}</Text>. Open it, then come back and tap the button above.
      </Text>
      <Row wrap>
        <Button title="Resend email" variant="tonal" size="sm" onPress={() => run(resendVerification, 'Verification email sent.')} disabled={busy} />
        <Button title="Use a different account" variant="ghost" size="sm" onPress={() => run(signOut)} disabled={busy} />
      </Row>
    </AuthShell>
  );
}
