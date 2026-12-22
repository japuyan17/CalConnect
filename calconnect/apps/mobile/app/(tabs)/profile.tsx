import { useRouter } from 'expo-router';
import { Alert, Platform } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { ProfileForm } from '@/components/ProfileForm';
import { Badge, Button, Card, Row, Screen, Text } from '@/components/ui';
import { api } from '@/lib/api';

export default function Profile() {
  const { me, signOut, reloadMe } = useAuth();
  const router = useRouter();
  if (!me) return null;

  function confirmDelete() {
    const run = async () => {
      await api('/me', { method: 'DELETE' });
      await signOut();
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Permanently delete your account and data?')) void run();
    } else {
      Alert.alert('Delete account', 'This permanently deletes your account and data.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void run() },
      ]);
    }
  }

  return (
    <Screen>
      <Text variant="small">{me.email}</Text>
      <Card>
        <Text variant="h2">Tutoring</Text>
        {me.qualifications.length ? (
          <Row wrap>{me.qualifications.map((q) => <Badge key={q.subjectId} label={`${q.subjectId} · ${Math.round(q.score * 100)}%`} tone="green" />)}</Row>
        ) : (
          <Text variant="small">Pass a short knowledge check to start tutoring a subject.</Text>
        )}
        <Button title="Take a knowledge check" variant="secondary" onPress={() => router.push('/vetting')} />
      </Card>
      <ProfileForm
        initial={me as never}
        submitLabel="Save changes"
        onSubmit={async (v) => {
          await api('/me', { method: 'PUT', body: v });
          await reloadMe();
        }}
      />
      <Button title="Sign out" variant="ghost" onPress={signOut} />
      <Button title="Delete account" variant="danger" onPress={confirmDelete} />
    </Screen>
  );
}
