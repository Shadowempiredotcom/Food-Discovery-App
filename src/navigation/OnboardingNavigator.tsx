import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Placeholder screen - will be implemented in app navigation task
import OnboardingScreen from '@/screens/onboarding/OnboardingScreen';

const Stack = createStackNavigator();

export default function OnboardingNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={OnboardingScreen} />
    </Stack.Navigator>
  );
}