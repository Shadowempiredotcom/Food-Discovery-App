import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { PostCard } from '../PostCard';
import { FoodPost } from '../../../types';

// Mock hooks
jest.mock('../../../hooks/useFoodPostImage', () => ({
  useFoodPostImage: () => ({
    foodPostUrl: 'https://example.com/optimized-image.jpg',
    thumbnailUrl: 'https://example.com/thumbnail.jpg',
  }),
}));

jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'test-user-id', user_type: 'regular' },
  }),
}));

describe('PostCard', () => {
  const mockPost: FoodPost = {
    id: 'test-post-id',
    author_id: 'test-author-id',
    author: {
      id: 'test-author-id',
      email: 'test@example.com',
      username: 'testuser',
      display_name: 'Test User',
      avatar_url: 'https://example.com/avatar.jpg',
      user_type: 'regular',
      created_at: '2023-01-01T00:00:00Z',
      updated_at: '2023-01-01T00:00:00Z',
      follower_count: 10,
      following_count: 5,
      posts_count: 3,
    },
    image_url: 'https://example.com/image.jpg',
    caption: 'Delicious food!',
    location_tag: {
      latitude: 40.7128,
      longitude: -74.0060,
      address: 'New York, NY',
      venue_name: 'Test Restaurant',
    },
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
    like_count: 5,
    comment_count: 2,
    is_liked: false,
    is_saved: false,
  };

  const mockCallbacks = {
    onLike: jest.fn(),
    onComment: jest.fn(),
    onSave: jest.fn(),
    onShare: jest.fn(),
    onAuthorPress: jest.fn(),
    onLocationPress: jest.fn(),
    onImagePress: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders post information correctly', () => {
    const { getByText } = render(
      <PostCard post={mockPost} {...mockCallbacks} />
    );

    expect(getByText('Test User')).toBeTruthy();
    expect(getByText('@testuser')).toBeTruthy();
    expect(getByText('Delicious food!')).toBeTruthy();
    expect(getByText('5')).toBeTruthy(); // Like count
    expect(getByText('2')).toBeTruthy(); // Comment count
  });

  it('shows vendor badge for vendor users', () => {
    const vendorPost = {
      ...mockPost,
      author: {
        ...mockPost.author,
        user_type: 'vendor' as const,
      },
    };

    const { getByTestId } = render(
      <PostCard post={vendorPost} {...mockCallbacks} />
    );

    // Check for storefront icon (vendor badge)
    expect(() => getByTestId('storefront')).not.toThrow();
  });

  it('calls onLike when like button is pressed', () => {
    const { getByTestId } = render(
      <PostCard post={mockPost} {...mockCallbacks} />
    );

    const likeButton = getByTestId('like-button') || getByText('5').parent;
    fireEvent.press(likeButton);

    expect(mockCallbacks.onLike).toHaveBeenCalledWith('test-post-id');
  });

  it('calls onAuthorPress when author info is pressed', () => {
    const { getByText } = render(
      <PostCard post={mockPost} {...mockCallbacks} />
    );

    const authorName = getByText('Test User');
    fireEvent.press(authorName);

    expect(mockCallbacks.onAuthorPress).toHaveBeenCalledWith('test-author-id');
  });

  it('calls onLocationPress when location is pressed', () => {
    const { getByText } = render(
      <PostCard post={mockPost} {...mockCallbacks} />
    );

    const locationText = getByText('Test Restaurant');
    fireEvent.press(locationText);

    expect(mockCallbacks.onLocationPress).toHaveBeenCalledWith(40.7128, -74.0060);
  });

  it('shows liked state correctly', () => {
    const likedPost = {
      ...mockPost,
      is_liked: true,
    };

    const { getByTestId } = render(
      <PostCard post={likedPost} {...mockCallbacks} />
    );

    // Should show filled heart icon when liked
    expect(() => getByTestId('heart')).not.toThrow();
  });

  it('shows saved state correctly', () => {
    const savedPost = {
      ...mockPost,
      is_saved: true,
    };

    const { getByTestId } = render(
      <PostCard post={savedPost} {...mockCallbacks} />
    );

    // Should show filled bookmark icon when saved
    expect(() => getByTestId('bookmark')).not.toThrow();
  });

  it('hides actions when showActions is false', () => {
    const { queryByTestId } = render(
      <PostCard post={mockPost} {...mockCallbacks} showActions={false} />
    );

    // Action buttons should not be present
    expect(queryByTestId('like-button')).toBeNull();
    expect(queryByTestId('comment-button')).toBeNull();
    expect(queryByTestId('save-button')).toBeNull();
  });

  it('handles posts without location', () => {
    const postWithoutLocation = {
      ...mockPost,
      location_tag: undefined,
    };

    const { queryByText } = render(
      <PostCard post={postWithoutLocation} {...mockCallbacks} />
    );

    expect(queryByText('Test Restaurant')).toBeNull();
  });

  it('handles posts without caption', () => {
    const postWithoutCaption = {
      ...mockPost,
      caption: undefined,
    };

    const { queryByText } = render(
      <PostCard post={postWithoutCaption} {...mockCallbacks} />
    );

    expect(queryByText('Delicious food!')).toBeNull();
  });

  it('formats large numbers correctly', () => {
    const popularPost = {
      ...mockPost,
      like_count: 1500,
      comment_count: 250,
    };

    const { getByText } = render(
      <PostCard post={popularPost} {...mockCallbacks} />
    );

    expect(getByText('1.5K')).toBeTruthy(); // Like count formatted
    expect(getByText('250')).toBeTruthy(); // Comment count
  });
});