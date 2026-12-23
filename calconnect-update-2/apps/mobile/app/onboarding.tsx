import { useAuth } from '@/auth/AuthContext';
import { ProfileForm } from '@/components/ProfileForm';
import { Hero, Screen, Text } from '@/components/ui';
import { api } from '@/lib/api';

export default function Onboarding() {
  const { reloadMe } = useAuth();
  return (
    <Screen>
      <Hero>
        <Text variant="title" tone="onDark">Let's set up your profile</Text>
        <Text tone="onDarkMuted">Tell us how you like to learn so we can suggest tutors who fit you. You can change this any time.</Text>
      </Hero>
      <ProfileForm
        submitLabel="Save and continue"
        onSubmit={async (v) => {
          await api('/me', { method: 'PUT', body: v });
          await reloadMe();
        }}
      />
    </Screen>
  );
}
