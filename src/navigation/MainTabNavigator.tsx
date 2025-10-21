import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { MainTabParamList } from '@/types';
import { COLORS } from '@/constants';

// Placeholder screens - will be implemented in subsequent tasks
import NearbyFeedScreen from '@/screens/feed/NearbyFeedScreen';
import DiscoveryFeedScreen from '@/screens/feed/DiscoveryFeedScreen';
import CreatePostScreen from '@/screens/post/CreatePostScreen';
import ProfileStackNavigator from './ProfileStackNavigator';
import SettingsScreen from '@/screens/settings/SettingsScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'NearbyFeed':
              iconName = focused ? 'location' : 'location-outline';
              break;
            case 'DiscoveryFeed':
              iconName = focused ? 'compass' : 'compass-outline';
              break;
            case 'CreatePost':
              iconName = focused ? 'add-circle' : 'add-circle-outline';
              break;
            case 'Profile':
              iconName = focused ? 'person' : 'person-outline';
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.background,
          borderTopColor: COLORS.border,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="NearbyFeed" 
        component={NearbyFeedScreen}
        options={{ tabBarLabel: 'Nearby' }}
      />
      <Tab.Screen 
        name="DiscoveryFeed" 
        component={DiscoveryFeedScreen}
        options={{ tabBarLabel: 'Discover' }}
      />
      <Tab.Screen 
        name="CreatePost" 
        component={CreatePostScreen}
        options={{ tabBarLabel: 'Post' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileStackNavigator}
        options={{ tabBarLabel: 'Profile' }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ tabBarLabel: 'Settings' }}
      />
    </Tab.Navigator>
  );
}