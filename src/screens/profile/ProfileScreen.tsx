import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/hooks/useAuth';
import { useUserProfile, useVendorProfile, useFollowRelationship, useUserStats } from '@/hooks/useUserProfile';
import Button from '@/components/ui/Button';
import VendorProfileInfo from '@/components/profile/VendorProfileInfo';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';
import { MainTabParamList } from '@/types';

type ProfileScreenRouteProp = RouteProp<MainTabParamList, 'Profile'>;

export default function ProfileScreen() {
  const route = useRoute<ProfileScreenRouteProp>();
  const navigation = useNavigation();
  const { user: currentUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const userId = route.params?.userId || currentUser?.id;
  const isOwnProfile = !route.params?.userId || route.params?.userId === currentUser?.id;

  const { profile, isLoading, refetch } = useUserProfile(userId);
  const { vendorProfile, refetch: refetchVendor } = useVendorProfile(userId);
  const { stats, refetch: refetchStats } = useUserStats(userId || '');
  const { isFollowing, toggleFollow, isToggling } = useFollowRelationship(userId || '');

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetch(), 
      refetchStats(),
      profile?.user_type === 'vendor' ? refetchVendor() : Promise.resolve()
    ]);
    setRefreshing(false);
  };

  const handleEditProfile = () => {
    navigation.navigate('EditProfile' as never);
  };

  const handleFollowersPress = () => {
    // Navigation will be handled when profile stack is properly integrated
    console.log('Navigate to followers list');
  };

  const handleFollowingPress = () => {
    // Navigation will be handled when profile stack is properly integrated
    console.log('Navigate to following list');
  };

  const handleSavedPostsPress = () => {
    navigation.navigate('SavedPosts' as never);
  };

  if (isLoading && !profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="person-circle-outline" size={64} color={COLORS.textSecondary} />
          <Text style={styles.errorTitle}>Profile Not Found</Text>
          <Text style={styles.errorMessage}>This user profile could not be loaded.</Text>
          <Button title="Go Back" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          {!isOwnProfile && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.text} />
            </TouchableOpacity>
          )}
          
          {isOwnProfile && (
            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => navigation.navigate('Settings' as never)}
            >
              <Ionicons name="settings-outline" size={24} color={COLORS.text} />
            </TouchableOpacity>
          )}
        </View>

        {/* Profile Info */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            {profile.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={48} color={COLORS.textSecondary} />
              </View>
            )}
            
            {profile.user_type === 'vendor' && (
              <View style={styles.vendorBadge}>
                <Ionicons name="business" size={16} color={COLORS.background} />
              </View>
            )}
          </View>

          <Text style={styles.displayName}>{profile.display_name}</Text>
          <Text style={styles.username}>@{profile.username}</Text>

          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats?.posts_count || 0}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            
            <TouchableOpacity style={styles.statItem} onPress={handleFollowersPress}>
              <Text style={styles.statNumber}>{stats?.followers_count || 0}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.statItem} onPress={handleFollowingPress}>
              <Text style={styles.statNumber}>{stats?.following_count || 0}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </TouchableOpacity>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            {isOwnProfile ? (
              <>
                <Button
                  title="Edit Profile"
                  onPress={handleEditProfile}
                  variant="outline"
                  style={styles.actionButton}
                />
                <Button
                  title="Saved Posts"
                  onPress={handleSavedPostsPress}
                  variant="outline"
                  style={styles.actionButton}
                />
              </>
            ) : (
              <Button
                title={isFollowing ? 'Following' : 'Follow'}
                onPress={toggleFollow}
                loading={isToggling}
                variant={isFollowing ? 'outline' : 'primary'}
                style={styles.followButton}
              />
            )}
          </View>
        </View>

        {/* Vendor Profile Information */}
        {profile?.user_type === 'vendor' && vendorProfile && (
          <VendorProfileInfo 
            vendorProfile={vendorProfile}
            isOwnProfile={isOwnProfile}
            onEditPress={() => console.log('Edit vendor profile')}
          />
        )}

        {/* Posts Grid Placeholder */}
        <View style={styles.postsSection}>
          <View style={styles.postsHeader}>
            <Text style={styles.postsTitle}>Posts</Text>
            <Ionicons name="grid-outline" size={20} color={COLORS.text} />
          </View>
          
          <View style={styles.postsGrid}>
            {/* Placeholder for posts - will be implemented in post management tasks */}
            <View style={styles.emptyPosts}>
              <Ionicons name="camera-outline" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyPostsText}>
                {isOwnProfile ? 'Share your first food photo!' : 'No posts yet'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorTitle: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  errorMessage: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backButton: {
    padding: SPACING.sm,
  },
  settingsButton: {
    padding: SPACING.sm,
    marginLeft: 'auto',
  },
  profileSection: {
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vendorBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  displayName: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  username: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: SPACING.lg,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
  },
  statLabel: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  actionButtons: {
    flexDirection: 'row',
    width: '100%',
    gap: SPACING.md,
  },
  actionButton: {
    flex: 1,
  },
  followButton: {
    flex: 1,
  },
  postsSection: {
    paddingHorizontal: SPACING.lg,
  },
  postsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  postsTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  postsGrid: {
    minHeight: 200,
  },
  emptyPosts: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyPostsText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
});