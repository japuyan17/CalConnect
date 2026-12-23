import { Tabs } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';

export default function TabsLayout() {
  return (
    <Tabs tabBar={() => null} screenOptions={{ header: () => <AppHeader /> }}>
      <Tabs.Screen name="index" options={{ title: 'Find tutors' }} />
      <Tabs.Screen name="sessions" options={{ title: 'Sessions' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
