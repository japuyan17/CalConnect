import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { Button, ErrorText, Input, Screen, Text } from '@/components/ui';
import { colors } from '@/theme';

export default function SignIn() {
  const { signIn } = useAuth();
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
    <Screen>
      <View style={{ paddingTop: 48, gap: 4 }}>
        <Text variant="h1">CalConnect</Text>
        <Text style={{ color: colors.pacific }}>Peer tutoring from verified students who know the material.</Text>
      </View>
      <Input label="School email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="oski@berkeley.edu" />
      <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <ErrorText message={error} />
      <Button title="Sign in" onPress={submit} loading={busy} disabled={!email || !password} />
      <Link href="/sign-up" style={{ color: colors.berkeleyBlue, fontWeight: '700', textAlign: 'center' }}>
        New here? Create an account
      </Link>
    </Screen>
  );
}
