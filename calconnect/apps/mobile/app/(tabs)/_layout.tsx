import { Tabs } from 'expo-router';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.berkeleyBlue },
        headerTintColor: colors.californiaGold,
        tabBarActiveTintColor: colors.berkeleyBlue,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { borderTopColor: colors.californiaGold },
        tabBarLabelStyle: { fontWeight: '700', fontSize: 12 },
        tabBarIconStyle: { display: 'none' },
        tabBarLabelPosition: 'beside-icon',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Find a tutor' }} />
      <Tabs.Screen name="sessions" options={{ title: 'Sessions' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
