import { Link } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { AuthShell } from '@/components/AuthShell';
import { Button, ErrorText, Input, Text } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { fonts } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

export default function SignUp() {
  const { signUp } = useAuth();
  const { palette: p } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!/^[^@\s]+@[^@\s]+\.edu$/i.test(email.trim())) return setError('Use your school .edu email address.');
    if (password.length < 10) return setError('Use a password with at least 10 characters.');
    setBusy(true);
    setError(null);
    try {
      await signUp(email, password);
    } catch (e) {
      setError(errorMessage(e).replace('Firebase: ', ''));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="We verify every user with a school email, so you only meet real students from your campus."
      footer={
        <Text style={{ textAlign: 'center' }} tone="muted">
          Already have an account? <Link href="/sign-in" style={{ color: p.accentText, fontFamily: fonts.bold }}>Sign in</Link>
        </Text>
      }
    >
      <Input label="School email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="oski@berkeley.edu" />
      <Input label="Password (10+ characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <ErrorText message={error} />
      <Button title="Send verification email" onPress={submit} loading={busy} disabled={!email || !password} />
    </AuthShell>
  );
}
