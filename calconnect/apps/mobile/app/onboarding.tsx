import { useAuth } from '@/auth/AuthContext';
import { ProfileForm } from '@/components/ProfileForm';
import { Screen, Text } from '@/components/ui';
import { api } from '@/lib/api';

export default function Onboarding() {
  const { reloadMe } = useAuth();
  return (
    <Screen>
      <Text>Tell us how you like to learn so we can suggest tutors who fit you. You can change this any time.</Text>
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
