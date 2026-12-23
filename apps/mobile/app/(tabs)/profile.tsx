import { useRouter } from 'expo-router';
import { Alert, Platform, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { ProfileForm } from '@/components/ProfileForm';
import { Avatar, Badge, Button, Card, Row, Screen, Section, Text } from '@/components/ui';
import { api } from '@/lib/api';
import { prettySubject } from '@/lib/format';
import { space } from '@/theme';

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
      <Card>
        <Row style={{ gap: space.md }}>
          <Avatar name={me.displayName || me.email} size={56} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Text variant="heading">{me.displayName || 'Your profile'}</Text>
            <Text variant="caption" tone="muted">{me.email}</Text>
          </View>
        </Row>
        {me.qualifications.length ? (
          <Row wrap>
            {me.qualifications.map((q) => (
              <Badge key={q.subjectId} label={`${prettySubject(q.subjectId)} · ${Math.round(q.score * 100)}%`} tone="green" />
            ))}
          </Row>
        ) : (
          <Text variant="caption" tone="muted">Pass a short knowledge check to start tutoring a subject.</Text>
        )}
        <Button title="Take a knowledge check" variant="gold" onPress={() => router.push('/vetting')} />
      </Card>

      <ProfileForm
        initial={me as never}
        submitLabel="Save changes"
        actionPosition="top"
        onSubmit={async (v) => {
          await api('/me', { method: 'PUT', body: v });
          await reloadMe();
        }}
      />

      <Section title="Account">
        <Card>
          <Button title="Sign out" variant="tonal" onPress={signOut} />
          <Button title="Delete account" variant="danger" onPress={confirmDelete} />
        </Card>
      </Section>
    </Screen>
  );
}
