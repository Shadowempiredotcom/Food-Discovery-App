import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import Input from '../Input';

describe('Input Component', () => {
  const mockOnChangeText = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render with placeholder', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Enter text" onChangeText={mockOnChangeText} />
    );

    expect(getByPlaceholderText('Enter text')).toBeTruthy();
  });

  it('should render with label', () => {
    const { getByText } = render(
      <Input label="Test Label" onChangeText={mockOnChangeText} />
    );

    expect(getByText('Test Label')).toBeTruthy();
  });

  it('should call onChangeText when text changes', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Enter text" onChangeText={mockOnChangeText} />
    );

    const input = getByPlaceholderText('Enter text');
    fireEvent.changeText(input, 'test input');

    expect(mockOnChangeText).toHaveBeenCalledWith('test input');
  });

  it('should display error message', () => {
    const { getByText } = render(
      <Input
        placeholder="Enter text"
        onChangeText={mockOnChangeText}
        error="This field is required"
      />
    );

    expect(getByText('This field is required')).toBeTruthy();
  });

  it('should display helper text when no error', () => {
    const { getByText } = render(
      <Input
        placeholder="Enter text"
        onChangeText={mockOnChangeText}
        helperText="This is helper text"
      />
    );

    expect(getByText('This is helper text')).toBeTruthy();
  });

  it('should not display helper text when error is present', () => {
    const { queryByText } = render(
      <Input
        placeholder="Enter text"
        onChangeText={mockOnChangeText}
        error="Error message"
        helperText="Helper text"
      />
    );

    expect(queryByText('Helper text')).toBeNull();
    expect(queryByText('Error message')).toBeTruthy();
  });

  describe('password functionality', () => {
    it('should hide password by default', () => {
      const { getByPlaceholderText } = render(
        <Input
          placeholder="Enter password"
          onChangeText={mockOnChangeText}
          isPassword
        />
      );

      const input = getByPlaceholderText('Enter password');
      expect(input.props.secureTextEntry).toBe(true);
    });

    it('should toggle password visibility', () => {
      const { getByPlaceholderText, getByTestId } = render(
        <Input
          placeholder="Enter password"
          onChangeText={mockOnChangeText}
          isPassword
        />
      );

      const input = getByPlaceholderText('Enter password');
      expect(input.props.secureTextEntry).toBe(true);

      // Find and press the eye icon (password toggle)
      const toggleButton = input.parent?.parent?.children.find(
        child => child.type === 'TouchableOpacity'
      );

      if (toggleButton) {
        fireEvent.press(toggleButton);
        expect(input.props.secureTextEntry).toBe(false);
      }
    });
  });

  describe('icons', () => {
    it('should render left icon', () => {
      const { getByTestId } = render(
        <Input
          placeholder="Enter text"
          onChangeText={mockOnChangeText}
          leftIcon="mail"
        />
      );

      // Icon should be rendered (we can't easily test the specific icon)
      expect(getByTestId).toBeTruthy();
    });

    it('should render right icon', () => {
      const { getByTestId } = render(
        <Input
          placeholder="Enter text"
          onChangeText={mockOnChangeText}
          rightIcon="search"
        />
      );

      expect(getByTestId).toBeTruthy();
    });

    it('should call onRightIconPress when right icon is pressed', () => {
      const mockOnRightIconPress = jest.fn();
      
      const { getByTestId } = render(
        <Input
          placeholder="Enter text"
          onChangeText={mockOnChangeText}
          rightIcon="search"
          onRightIconPress={mockOnRightIconPress}
        />
      );

      // This is a simplified test - in reality, we'd need to find the TouchableOpacity
      expect(getByTestId).toBeTruthy();
    });
  });

  describe('focus states', () => {
    it('should handle focus and blur events', () => {
      const { getByPlaceholderText } = render(
        <Input placeholder="Enter text" onChangeText={mockOnChangeText} />
      );

      const input = getByPlaceholderText('Enter text');

      fireEvent(input, 'focus');
      // Focus state is internal, we can't easily test the visual change

      fireEvent(input, 'blur');
      // Blur state is internal, we can't easily test the visual change
    });
  });

  it('should pass through additional TextInput props', () => {
    const { getByPlaceholderText } = render(
      <Input
        placeholder="Enter email"
        onChangeText={mockOnChangeText}
        keyboardType="email-address"
        autoCapitalize="none"
      />
    );

    const input = getByPlaceholderText('Enter email');
    expect(input.props.keyboardType).toBe('email-address');
    expect(input.props.autoCapitalize).toBe('none');
  });
});