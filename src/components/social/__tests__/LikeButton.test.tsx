import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { LikeButton } from '../LikeButton';

describe('LikeButton', () => {
  const mockOnPress = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly when not liked', () => {
    const { getByTestId } = render(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
      />
    );

    // Should show outline heart when not liked
    expect(() => getByTestId('heart-outline')).not.toThrow();
  });

  it('renders correctly when liked', () => {
    const { getByTestId } = render(
      <LikeButton
        isLiked={true}
        likeCount={5}
        onPress={mockOnPress}
      />
    );

    // Should show filled heart when liked
    expect(() => getByTestId('heart')).not.toThrow();
  });

  it('displays like count correctly', () => {
    const { getByText } = render(
      <LikeButton
        isLiked={false}
        likeCount={42}
        onPress={mockOnPress}
      />
    );

    expect(getByText('42')).toBeTruthy();
  });

  it('formats large like counts correctly', () => {
    const { getByText } = render(
      <LikeButton
        isLiked={false}
        likeCount={1500}
        onPress={mockOnPress}
      />
    );

    expect(getByText('1.5K')).toBeTruthy();
  });

  it('hides count when showCount is false', () => {
    const { queryByText } = render(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
        showCount={false}
      />
    );

    expect(queryByText('5')).toBeNull();
  });

  it('hides count when likeCount is 0', () => {
    const { queryByText } = render(
      <LikeButton
        isLiked={false}
        likeCount={0}
        onPress={mockOnPress}
      />
    );

    expect(queryByText('0')).toBeNull();
  });

  it('calls onPress when pressed', () => {
    const { getByRole } = render(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
      />
    );

    const button = getByRole('button');
    fireEvent.press(button);

    expect(mockOnPress).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled prop is true', () => {
    const { getByRole } = render(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
        disabled={true}
      />
    );

    const button = getByRole('button');
    fireEvent.press(button);

    expect(mockOnPress).not.toHaveBeenCalled();
  });

  it('shows different colors for liked and unliked states', () => {
    const { rerender, getByTestId } = render(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
      />
    );

    // Check unliked state color (should be text color)
    let heartIcon = getByTestId('heart-outline');
    expect(heartIcon.props.color).not.toBe('#FF3B30'); // Not error color

    rerender(
      <LikeButton
        isLiked={true}
        likeCount={5}
        onPress={mockOnPress}
      />
    );

    // Check liked state color (should be error/red color)
    heartIcon = getByTestId('heart');
    expect(heartIcon.props.color).toBe('#FF3B30'); // Error color for liked state
  });

  it('renders different sizes correctly', () => {
    const { rerender, getByTestId } = render(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
        size="small"
      />
    );

    let heartIcon = getByTestId('heart-outline');
    expect(heartIcon.props.size).toBe(20);

    rerender(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
        size="large"
      />
    );

    heartIcon = getByTestId('heart-outline');
    expect(heartIcon.props.size).toBe(32);
  });

  it('prevents multiple presses during animation', async () => {
    const { getByRole } = render(
      <LikeButton
        isLiked={false}
        likeCount={5}
        onPress={mockOnPress}
      />
    );

    const button = getByRole('button');
    
    // Press multiple times quickly
    fireEvent.press(button);
    fireEvent.press(button);
    fireEvent.press(button);

    // Should only call onPress once due to animation prevention
    expect(mockOnPress).toHaveBeenCalledTimes(1);
  });
});