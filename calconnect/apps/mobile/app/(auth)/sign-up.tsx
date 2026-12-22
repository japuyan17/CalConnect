import { Link } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { Button, ErrorText, Input, Screen, Text } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { colors } from '@/theme';

export default function SignUp() {
  const { signUp } = useAuth();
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
    <Screen>
      <Text variant="h1" style={{ paddingTop: 48 }}>Create your account</Text>
      <Text style={{ color: colors.pacific }}>
        We verify every user with a school email so you only meet real students from your campus.
      </Text>
      <Input label="School email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="oski@berkeley.edu" />
      <Input label="Password (10+ characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <ErrorText message={error} />
      <Button title="Send verification email" onPress={submit} loading={busy} />
      <Link href="/sign-in" style={{ color: colors.berkeleyBlue, fontWeight: '700', textAlign: 'center' }}>
        Already have an account? Sign in
      </Link>
    </Screen>
  );
}
