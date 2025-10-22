import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { FeedProvider } from '../contexts/FeedContext';
import FeedMainScreen from '../screens/feed/FeedMainScreen';
import NearbyFeedScreen from '../screens/feed/NearbyFeedScreen';
import DiscoveryFeedScreen from '../screens/feed/DiscoveryFeedScreen';
import PostDetailScreen from '../screens/post/PostDetailScreen';
import CommentsScreen from '../screens/post/CommentsScreen';

export type FeedStackParamList = {
  FeedMain: undefined;
  NearbyFeed: undefined;
  DiscoveryFeed: undefined;
  PostDetail: { postId: string };
  Comments: { postId: string };
};

const Stack = createStackNavigator<FeedStackParamList>();

export default function FeedStackNavigator() {
  return (
    <FeedProvider>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: 'transparent' },
        }}
      >
        <Stack.Screen 
          name="FeedMain" 
          component={FeedMainScreen}
        />
        <Stack.Screen 
          name="NearbyFeed" 
          component={NearbyFeedScreen}
        />
        <Stack.Screen 
          name="DiscoveryFeed" 
          component={DiscoveryFeedScreen}
        />
        <Stack.Screen 
          name="PostDetail" 
          component={PostDetailScreen}
          options={{
            presentation: 'modal',
            cardStyle: { backgroundColor: 'rgba(0,0,0,0.5)' },
          }}
        />
        <Stack.Screen 
          name="Comments" 
          component={CommentsScreen}
          options={{
            presentation: 'modal',
            cardStyle: { backgroundColor: 'rgba(0,0,0,0.5)' },
          }}
        />
      </Stack.Navigator>
    </FeedProvider>
  );
}