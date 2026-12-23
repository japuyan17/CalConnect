import { Link } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { AuthShell } from '@/components/AuthShell';
import { Button, ErrorText, Input, Text } from '@/components/ui';
import { fonts } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

export default function SignIn() {
  const { signIn } = useAuth();
  const { palette: p } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch {
      setError('Incorrect email or password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Peer tutoring from verified students who know the material."
      footer={
        <Text style={{ textAlign: 'center' }} tone="muted">
          New here? <Link href="/sign-up" style={{ color: p.accentText, fontFamily: fonts.bold }}>Create an account</Link>
        </Text>
      }
    >
      <Input label="School email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="oski@berkeley.edu" />
      <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <ErrorText message={error} />
      <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />
    </AuthShell>
  );
}
