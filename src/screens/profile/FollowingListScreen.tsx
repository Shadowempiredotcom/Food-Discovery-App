import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useFollowing, useFollowRelationship } from '@/hooks/useUserProfile';
import { useAuth } from '@/hooks/useAuth';
import Button from '@/components/ui/Button';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';
import { UserProfile, ProfileStackParamList } from '@/types';

type FollowingListRouteProp = RouteProp<ProfileStackParamList, 'FollowingList'>;

interface FollowingItemProps {
  user: UserProfile;
  onPress: (userId: string) => void;
  isOwnList: boolean;
}

function FollowingItem({ user, onPress, isOwnList }: FollowingItemProps) {
  const { user: currentUser } = useAuth();
  const { isFollowing, toggleFollow, isToggling } = useFollowRelationship(user.id);
  const isCurrentUser = currentUser?.id === user.id;

  return (
    <TouchableOpacity 
      style={styles.userItem} 
      onPress={() => onPress(user.id)}
    >
      <View style={styles.userInfo}>
        {user.avatar_url ? (
          <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={20} color={COLORS.textSecondary} />
          </View>
        )}
        
        <View style={styles.userDetails}>
          <View style={styles.nameContainer}>
            <Text style={styles.displayName}>{user.display_name}</Text>
            {user.user_type === 'vendor' && (
              <View style={styles.vendorBadge}>
                <Ionicons name="business" size={10} color={COLORS.background} />
              </View>
            )}
          </View>
          <Text style={styles.username}>@{user.username}</Text>
        </View>
      </View>

      {!isCurrentUser && !isOwnList && (
        <Button
          title={isFollowing ? 'Following' : 'Follow'}
          onPress={toggleFollow}
          loading={isToggling}
          variant={isFollowing ? 'outline' : 'primary'}
          size="small"
        />
      )}
    </TouchableOpacity>
  );
}

export default function FollowingListScreen() {
  const route = useRoute<FollowingListRouteProp>();
  const navigation = useNavigation();
  const { user: currentUser } = useAuth();
  const { userId } = route.params;
  
  const [refreshing, setRefreshing] = useState(false);
  const { following, isLoading, refetch } = useFollowing(userId);
  
  const isOwnList = currentUser?.id === userId;

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleUserPress = (selectedUserId: string) => {
    // Navigation will be handled when profile stack is properly integrated
    console.log('Navigate to user profile:', selectedUserId);
  };

  const renderFollowing = ({ item }: { item: UserProfile }) => (
    <FollowingItem 
      user={item} 
      onPress={handleUserPress} 
      isOwnList={isOwnList}
    />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="people-outline" size={64} color={COLORS.textSecondary} />
      <Text style={styles.emptyTitle}>
        {isOwnList ? 'Not Following Anyone Yet' : 'Not Following Anyone'}
      </Text>
      <Text style={styles.emptyMessage}>
        {isOwnList 
          ? 'Discover food lovers and businesses to follow and see their posts in your feed.'
          : 'This user isn\'t following anyone yet.'
        }
      </Text>
      
      {isOwnList && (
        <Button
          title="Discover People"
          onPress={() => navigation.navigate('DiscoveryFeed' as never)}
          style={styles.discoverButton}
        />
      )}
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="arrow-back" size={24} color={COLORS.text} />
      </TouchableOpacity>
      
      <Text style={styles.headerTitle}>Following</Text>
      
      <View style={styles.headerSpacer} />
    </View>
  );

  if (isLoading && !following) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading following...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      
      <FlatList
        data={following || []}
        renderItem={renderFollowing}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={following?.length === 0 ? styles.emptyList : undefined}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.sm,
    marginLeft: -SPACING.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40, // Same width as back button for centering
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
  },
  list: {
    flex: 1,
  },
  emptyList: {
    flex: 1,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userDetails: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  displayName: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
  },
  vendorBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    width: 12,
    height: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SPACING.xs,
  },
  username: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptyMessage: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  discoverButton: {
    marginTop: SPACING.md,
  },
});