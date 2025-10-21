import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/hooks/useAuth';
import { 
  useEmailValidation, 
  usePasswordValidation, 
  useUsernameValidation 
} from '@/hooks/useAuthValidation';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { COLORS, TYPOGRAPHY, SPACING } from '@/constants';
import { RegisterCredentials } from '@/types';

export default function RegisterScreen() {
  const navigation = useNavigation();
  const { signUp } = useAuth();
  const { validateEmail } = useEmailValidation();
  const { validatePassword } = usePasswordValidation();
  const { validateUsername } = useUsernameValidation();

  const [formData, setFormData] = useState<RegisterCredentials>({
    email: '',
    password: '',
    username: '',
    display_name: '',
    user_type: 'regular',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Partial<RegisterCredentials & { confirmPassword: string }>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (field: keyof RegisterCredentials | 'confirmPassword', value: string) => {
    if (field === 'confirmPassword') {
      setConfirmPassword(value);
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = async (): Promise<boolean> => {
    const newErrors: Partial<RegisterCredentials & { confirmPassword: string }> = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else {
      validateEmail(formData.email);
    }

    // Username validation
    if (!formData.username) {
      newErrors.username = 'Username is required';
    } else {
      await validateUsername(formData.username);
    }

    // Display name validation
    if (!formData.display_name) {
      newErrors.display_name = 'Display name is required';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      validatePassword(formData.password);
    }

    // Confirm password validation
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (confirmPassword !== formData.password) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    const isValid = await validateForm();
    if (!isValid) {
      return;
    }

    setIsLoading(true);
    
    try {
      const result = await signUp(formData);
      
      if (!result.success) {
        Alert.alert('Registration Failed', result.error || 'An unexpected error occurred');
      } else if (result.message) {
        Alert.alert('Registration Successful', result.message);
      }
      // Navigation will be handled by AuthContext/AppNavigator
    } catch (error) {
      Alert.alert('Registration Failed', 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = () => {
    navigation.navigate('Login' as never);
  };

  const toggleUserType = () => {
    setFormData(prev => ({
      ...prev,
      user_type: prev.user_type === 'regular' ? 'vendor' : 'regular'
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.title}>Join FoodLoop</Text>
            <Text style={styles.subtitle}>Create your account to start discovering amazing food</Text>
          </View>

          <View style={styles.form}>
            <Input
              label="Email"
              placeholder="Enter your email"
              value={formData.email}
              onChangeText={(value) => handleInputChange('email', value)}
              error={errors.email}
              leftIcon="mail"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />

            <Input
              label="Username"
              placeholder="Choose a username"
              value={formData.username}
              onChangeText={(value) => handleInputChange('username', value)}
              error={errors.username}
              leftIcon="person"
              autoCapitalize="none"
              autoComplete="username"
            />

            <Input
              label="Display Name"
              placeholder="Your display name"
              value={formData.display_name}
              onChangeText={(value) => handleInputChange('display_name', value)}
              error={errors.display_name}
              leftIcon="person-circle"
              autoComplete="name"
            />

            <Input
              label="Password"
              placeholder="Create a password"
              value={formData.password}
              onChangeText={(value) => handleInputChange('password', value)}
              error={errors.password}
              leftIcon="lock-closed"
              isPassword
              autoComplete="new-password"
            />

            <Input
              label="Confirm Password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChangeText={(value) => handleInputChange('confirmPassword', value)}
              error={errors.confirmPassword}
              leftIcon="lock-closed"
              isPassword
              autoComplete="new-password"
            />

            <View style={styles.userTypeContainer}>
              <Text style={styles.userTypeLabel}>Account Type</Text>
              <TouchableOpacity
                style={styles.userTypeToggle}
                onPress={toggleUserType}
              >
                <View style={[
                  styles.userTypeOption,
                  formData.user_type === 'regular' && styles.userTypeOptionActive
                ]}>
                  <Text style={[
                    styles.userTypeText,
                    formData.user_type === 'regular' && styles.userTypeTextActive
                  ]}>
                    Food Lover
                  </Text>
                </View>
                <View style={[
                  styles.userTypeOption,
                  formData.user_type === 'vendor' && styles.userTypeOptionActive
                ]}>
                  <Text style={[
                    styles.userTypeText,
                    formData.user_type === 'vendor' && styles.userTypeTextActive
                  ]}>
                    Food Business
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            <Button
              title="Create Account"
              onPress={handleRegister}
              loading={isLoading}
              style={styles.registerButton}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={handleSignIn}>
              <Text style={styles.signInText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: TYPOGRAPHY.fontSizes.xxxl,
    fontWeight: TYPOGRAPHY.fontWeights.bold,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  form: {
    marginBottom: SPACING.xl,
  },
  userTypeContainer: {
    marginBottom: SPACING.lg,
  },
  userTypeLabel: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  userTypeToggle: {
    flexDirection: 'row',
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    padding: 4,
  },
  userTypeOption: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 6,
    alignItems: 'center',
  },
  userTypeOptionActive: {
    backgroundColor: COLORS.primary,
  },
  userTypeText: {
    fontSize: TYPOGRAPHY.fontSizes.sm,
    fontWeight: TYPOGRAPHY.fontWeights.medium,
    color: COLORS.textSecondary,
  },
  userTypeTextActive: {
    color: COLORS.background,
  },
  registerButton: {
    marginTop: SPACING.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.textSecondary,
  },
  signInText: {
    fontSize: TYPOGRAPHY.fontSizes.md,
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.fontWeights.semibold,
  },
});