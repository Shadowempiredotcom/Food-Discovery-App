import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING } from '../../constants';
import { PostList } from '../../components/post';
import { SavedPostsFilter, useSavedPosts } from '../../hooks/useSavedPosts';
import { SavedPostWithPost } from '../../services/savedPostsService';
import { useAuth } from '../../hooks/useAuth';

const FILTER_OPTIONS: { key: SavedPostsFilter; label: string; icon: string; description: string }[] = [
  { key: 'all', label: 'All Saved', icon: 'bookmark-outline', description: 'All your saved posts' },
  { key: 'vendors', label: 'Restaurants', icon: 'storefront-outline', description: 'From food businesses' },
  { key: 'foodies', label: 'Community', icon: 'people-outline', description: 'From food lovers' },
];

export default function SavedPostsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const {
    state,
    loadSavedPosts,
    loadMoreSavedPosts,
    removeSavedPost,
    bulkRemoveSavedPosts,
    searchSavedPosts,
    setFilter,
    clearSearch,
    refreshStats,
    clearError,
    currentFilter,
    searchQuery,
  } = useSavedPosts();

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [localSearchQuery, setLocalSearchQuery] = useState('');

  // Load saved posts when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (user) {
        loadSavedPosts(true);
        refreshStats();
      }
    }, [user, loadSavedPosts, refreshStats])
  );

  const handleRefresh = useCallback(async () => {
    await loadSavedPosts(true);
    await refreshStats();
  }, [loadSavedPosts, refreshStats]);

  const handleLoadMore = useCallback(async () => {
    await loadMoreSavedPosts();
  }, [loadMoreSavedPosts]);

  const handleFilterChange = useCallback((filter: SavedPostsFilter) => {
    setFilter(filter);
    setIsSelectionMode(false);
    setSelectedPosts(new Set());
  }, [setFilter]);

  const handleSearch = useCallback(async () => {
    if (localSearchQuery.trim()) {
      await searchSavedPosts(localSearchQuery.trim());
      setShowSearchModal(false);
    }
  }, [localSearchQuery, searchSavedPosts]);

  const handleClearSearch = useCallback(() => {
    setLocalSearchQuery('');
    clearSearch();
    setShowSearchModal(false);
  }, [clearSearch]);

  const handlePostPress = useCallback((postId: string) => {
    if (isSelectionMode) {
      togglePostSelection(postId);
    } else {
      navigation.navigate('PostDetail' as never, { postId } as never);
    }
  }, [isSelectionMode, navigation]);

  const handleLongPress = useCallback((postId: string) => {
    if (!isSelectionMode) {
      setIsSelectionMode(true);
      setSelectedPosts(new Set([postId]));
    }
  }, [isSelectionMode]);

  const togglePostSelection = useCallback((postId: string) => {
    setSelectedPosts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    const availablePosts = state.posts.filter(sp => sp.post !== null);
    setSelectedPosts(new Set(availablePosts.map(sp => sp.post_id)));
  }, [state.posts]);

  const handleDeselectAll = useCallback(() => {
    setSelectedPosts(new Set());
  }, []);

  const handleRemoveSelected = useCallback(async () => {
    if (selectedPosts.size === 0) return;

    Alert.alert(
      'Remove Saved Posts',
      `Are you sure you want to remove ${selectedPosts.size} saved post${selectedPosts.size > 1 ? 's' : ''}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await bulkRemoveSavedPosts(Array.from(selectedPosts));
              if (success) {
                setIsSelectionMode(false);
                setSelectedPosts(new Set());
                await refreshStats();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to remove saved posts. Please try again.');
            }
          },
        },
      ]
    );
  }, [selectedPosts, bulkRemoveSavedPosts, refreshStats]);

  const handleRemoveSingle = useCallback(async (postId: string) => {
    Alert.alert(
      'Remove Saved Post',
      'Are you sure you want to remove this post from your saved collection?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await removeSavedPost(postId);
              if (success) {
                await refreshStats();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to remove saved post. Please try again.');
            }
          },
        },
      ]
    );
  }, [removeSavedPost, refreshStats]);

  const exitSelectionMode = useCallback(() => {
    setIsSelectionMode(false);
    setSelectedPosts(new Set());
  }, []);

  const transformSavedPostsToFoodPosts = useCallback(() => {
    return state.posts.map(savedPost => {
      if (savedPost.post) {
        return {
          ...savedPost.post,
          // Add selection state for UI
          isSelected: selectedPosts.has(savedPost.post_id),
        };
      } else {
        // Handle deleted posts
        return {
          id: savedPost.post_id,
          author_id: '',
          author: {
            id: '',
            email: '',
            username: 'deleted_user',
            display_name: 'Deleted User',
            avatar_url: null,
            user_type: 'regular' as const,
            created_at: '',
            updated_at: '',
            follower_count: 0,
            following_count: 0,
            posts_count: 0,
          },
          image_url: '',
          caption: 'This post is no longer available',
          location_tag: undefined,
          created_at: savedPost.created_at,
          updated_at: savedPost.created_at,
          like_count: 0,
          comment_count: 0,
          is_liked: false,
          is_saved: true,
          cloudinary_public_id: null,
          cloudinary_url: null,
          isDeleted: true,
          isSelected: selectedPosts.has(savedPost.post_id),
        };
      }
    });
  }, [state.posts, selectedPosts]);

  const getEmptyMessage = () => {
    if (searchQuery) {
      return `No saved posts found for "${searchQuery}". Try a different search term.`;
    }

    switch (currentFilter) {
      case 'vendors':
        return 'No saved posts from restaurants yet. Save some posts from food businesses to see them here!';
      case 'foodies':
        return 'No saved posts from the community yet. Save some posts from food lovers to see them here!';
      default:
        return 'No saved posts yet. Start saving posts you love to build your collection!';
    }
  };

  const getEmptyTitle = () => {
    if (searchQuery) {
      return 'No Results Found';
    }

    switch (currentFilter) {
      case 'vendors':
        return 'No Restaurant Posts';
      case 'foodies':
        return 'No Community Posts';
      default:
        return 'No Saved Posts';
    }
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>
          {isSelectionMode ? `${selectedPosts.size} Selected` : 'Saved Posts'}
        </Text>

        <View style={styles.headerActions}>
          {!isSelectionMode && (
            <>
              <TouchableOpacity
                onPress={() => setShowSearchModal(true)}
                style={styles.headerButton}
              >
                <Ionicons name="search-outline" size={24} color={COLORS.text} />
              </TouchableOpacity>
              
              {state.posts.length > 0 && (
                <TouchableOpacity
                  onPress={() => setIsSelectionMode(true)}
                  style={styles.headerButton}
                >
                  <Ionicons name="checkmark-circle-outline" size={24} color={COLORS.text} />
                </TouchableOpacity>
              )}
            </>
          )}
          
          {isSelectionMode && (
            <TouchableOpacity
              onPress={exitSelectionMode}
              style={styles.headerButton}
            >
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Stats */}
      {state.stats && !isSelectionMode && (
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>
            {state.stats.totalSaved} saved • {state.stats.vendorPosts} restaurants • {state.stats.regularPosts} community
            {state.stats.deletedPosts > 0 && ` • ${state.stats.deletedPosts} unavailable`}
          </Text>
        </View>
      )}

      {/* Selection Actions */}
      {isSelectionMode && (
        <View style={styles.selectionActions}>
          <View style={styles.selectionButtons}>
            <TouchableOpacity
              onPress={selectedPosts.size === state.posts.filter(sp => sp.post !== null).length ? handleDeselectAll : handleSelectAll}
              style={styles.selectionButton}
            >
              <Text style={styles.selectionButtonText}>
                {selectedPosts.size === state.posts.filter(sp => sp.post !== null).length ? 'Deselect All' : 'Select All'}
              </Text>
            </TouchableOpacity>
            
            {selectedPosts.size > 0 && (
              <TouchableOpacity
                onPress={handleRemoveSelected}
                style={[styles.selectionButton, styles.removeButton]}
              >
                <Ionicons name="trash-outline" size={16} color={COLORS.background} />
                <Text style={[styles.selectionButtonText, styles.removeButtonText]}>
                  Remove ({selectedPosts.size})
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );

  const renderFilters = () => {
    if (isSelectionMode || searchQuery) return null;

    return (
      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScrollContent}
        >
          {FILTER_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.filterTab,
                currentFilter === option.key && styles.filterTabActive,
              ]}
              onPress={() => handleFilterChange(option.key)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={option.icon as any}
                size={18}
                color={currentFilter === option.key ? COLORS.background : COLORS.textSecondary}
              />
              <View style={styles.filterTabTextContainer}>
                <Text
                  style={[
                    styles.filterTabText,
                    currentFilter === option.key && styles.filterTabTextActive,
                  ]}
                >
                  {option.label}
                </Text>
                <Text
                  style={[
                    styles.filterTabDescription,
                    currentFilter === option.key && styles.filterTabDescriptionActive,
                  ]}
                >
                  {option.description}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderSearchModal = () => (
    <Modal
      visible={showSearchModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.searchModal}>
        <View style={styles.searchHeader}>
          <TouchableOpacity
            onPress={() => setShowSearchModal(false)}
            style={styles.searchCloseButton}
          >
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          
          <Text style={styles.searchTitle}>Search Saved Posts</Text>
          
          <TouchableOpacity
            onPress={handleSearch}
            style={styles.searchButton}
            disabled={!localSearchQuery.trim()}
          >
            <Text style={[
              styles.searchButtonText,
              !localSearchQuery.trim() && styles.searchButtonTextDisabled
            ]}>
              Search
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchInputContainer}>
          <Ionicons name="search-outline" size={20} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by caption, location, or author..."
            value={localSearchQuery}
            onChangeText={setLocalSearchQuery}
            onSubmitEditing={handleSearch}
            autoFocus
            returnKeyType="search"
          />
          {localSearchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setLocalSearchQuery('')}
              style={styles.searchClearButton}
            >
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {searchQuery && (
          <View style={styles.currentSearchContainer}>
            <Text style={styles.currentSearchLabel}>Current search:</Text>
            <View style={styles.currentSearchTag}>
              <Text style={styles.currentSearchText}>{searchQuery}</Text>
              <TouchableOpacity
                onPress={handleClearSearch}
                style={styles.currentSearchClear}
              >
                <Ionicons name="close" size={16} color={COLORS.background} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      {renderFilters()}
      
      <PostList
        posts={transformSavedPostsToFoodPosts()}
        isLoading={state.isLoading}
        isRefreshing={state.isRefreshing}
        hasMore={state.hasMore}
        error={state.error}
        onRefresh={handleRefresh}
        onLoadMore={handleLoadMore}
        onPostPress={handlePostPress}
        onLongPress={handleLongPress}
        onSave={handleRemoveSingle}
        onRetry={() => clearError()}
        emptyTitle={getEmptyTitle()}
        emptyMessage={getEmptyMessage()}
        emptyIcon="bookmark-outline"
        refreshControl={
          <RefreshControl
            refreshing={state.isRefreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        selectionMode={isSelectionMode}
        selectedPosts={selectedPosts}
        useSavedPostCard={true}
      />

      {renderSearchModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSizes.xl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: SPACING.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: SPACING.xs,
    marginLeft: SPACING.sm,
  },
  statsContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  statsText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  selectionActions: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  selectionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  removeButton: {
    backgroundColor: COLORS.error,
  },
  selectionButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
  },
  removeButtonText: {
    color: COLORS.background,
    marginLeft: SPACING.xs,
  },
  filtersContainer: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filtersScrollContent: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    minWidth: 120,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
  },
  filterTabTextContainer: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  filterTabText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
  },
  filterTabTextActive: {
    color: COLORS.background,
  },
  filterTabDescription: {
    fontSize: TYPOGRAPHY.fontSizes.xs,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  filterTabDescriptionActive: {
    color: COLORS.background + 'CC',
  },
  searchModal: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchCloseButton: {
    padding: SPACING.xs,
  },
  searchTitle: {
    fontSize: TYPOGRAPHY.fontSizes.lg,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
    color: COLORS.text,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: SPACING.md,
  },
  searchButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  searchButtonText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.primary,
  },
  searchButtonTextDisabled: {
    color: COLORS.textSecondary,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.text,
    marginLeft: SPACING.sm,
  },
  searchClearButton: {
    padding: SPACING.xs,
  },
  currentSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  currentSearchLabel: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.textSecondary,
    marginRight: SPACING.sm,
  },
  currentSearchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 16,
  },
  currentSearchText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    color: COLORS.background,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
  },
  currentSearchClear: {
    marginLeft: SPACING.xs,
    padding: 2,
  },
});