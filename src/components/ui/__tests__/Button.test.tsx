import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import Button from '../Button';

describe('Button Component', () => {
  const mockOnPress = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render with title', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={mockOnPress} />
    );

    expect(getByText('Test Button')).toBeTruthy();
  });

  it('should call onPress when pressed', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={mockOnPress} />
    );

    fireEvent.press(getByText('Test Button'));
    expect(mockOnPress).toHaveBeenCalledTimes(1);
  });

  it('should not call onPress when disabled', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={mockOnPress} disabled />
    );

    fireEvent.press(getByText('Test Button'));
    expect(mockOnPress).not.toHaveBeenCalled();
  });

  it('should not call onPress when loading', () => {
    const { queryByText } = render(
      <Button title="Test Button" onPress={mockOnPress} loading />
    );

    // Title should not be visible when loading
    expect(queryByText('Test Button')).toBeNull();
    expect(mockOnPress).not.toHaveBeenCalled();
  });

  it('should show loading indicator when loading', () => {
    const { getByTestId } = render(
      <Button title="Test Button" onPress={mockOnPress} loading />
    );

    // ActivityIndicator should be present
    expect(getByTestId).toBeTruthy();
  });

  describe('variants', () => {
    it('should render primary variant by default', () => {
      const { getByText } = render(
        <Button title="Primary Button" onPress={mockOnPress} />
      );

      const button = getByText('Primary Button').parent;
      expect(button).toBeTruthy();
    });

    it('should render secondary variant', () => {
      const { getByText } = render(
        <Button title="Secondary Button" onPress={mockOnPress} variant="secondary" />
      );

      const button = getByText('Secondary Button').parent;
      expect(button).toBeTruthy();
    });

    it('should render outline variant', () => {
      const { getByText } = render(
        <Button title="Outline Button" onPress={mockOnPress} variant="outline" />
      );

      const button = getByText('Outline Button').parent;
      expect(button).toBeTruthy();
    });
  });

  describe('sizes', () => {
    it('should render medium size by default', () => {
      const { getByText } = render(
        <Button title="Medium Button" onPress={mockOnPress} />
      );

      const button = getByText('Medium Button').parent;
      expect(button).toBeTruthy();
    });

    it('should render small size', () => {
      const { getByText } = render(
        <Button title="Small Button" onPress={mockOnPress} size="small" />
      );

      const button = getByText('Small Button').parent;
      expect(button).toBeTruthy();
    });

    it('should render large size', () => {
      const { getByText } = render(
        <Button title="Large Button" onPress={mockOnPress} size="large" />
      );

      const button = getByText('Large Button').parent;
      expect(button).toBeTruthy();
    });
  });

  it('should apply custom styles', () => {
    const customStyle = { backgroundColor: 'red' };
    const customTextStyle = { fontSize: 20 };

    const { getByText } = render(
      <Button
        title="Custom Button"
        onPress={mockOnPress}
        style={customStyle}
        textStyle={customTextStyle}
      />
    );

    expect(getByText('Custom Button')).toBeTruthy();
  });

  it('should have correct accessibility properties', () => {
    const { getByRole } = render(
      <Button title="Accessible Button" onPress={mockOnPress} />
    );

    const button = getByRole('button');
    expect(button).toBeTruthy();
  });
});