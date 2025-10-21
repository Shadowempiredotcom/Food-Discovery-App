// Simple test runner to verify authentication functionality
// This can be used to manually test auth functions during development

import { AuthService } from '@/services/authService';

export class TestRunner {
  static async runAuthTests() {
    console.log('🧪 Running Authentication Tests...\n');

    // Test email validation
    console.log('📧 Testing Email Validation:');
    console.log('Valid email:', AuthService.validateEmail('test@example.com'));
    console.log('Invalid email:', AuthService.validateEmail('invalid-email'));
    console.log('');

    // Test password validation
    console.log('🔒 Testing Password Validation:');
    const strongPassword = AuthService.validatePassword('StrongPass123');
    console.log('Strong password:', strongPassword);
    
    const weakPassword = AuthService.validatePassword('weak');
    console.log('Weak password:', weakPassword);
    console.log('');

    // Test username validation format
    console.log('👤 Testing Username Format:');
    console.log('Valid username format: user123 ->', /^[a-zA-Z0-9_]+$/.test('user123'));
    console.log('Invalid username format: user@name ->', /^[a-zA-Z0-9_]+$/.test('user@name'));
    console.log('');

    console.log('✅ Authentication utility tests completed!');
  }

  static async testFormValidation() {
    console.log('📝 Testing Form Validation Logic...\n');

    const testCases = [
      {
        name: 'Valid Login Form',
        email: 'user@example.com',
        password: 'ValidPass123',
      },
      {
        name: 'Invalid Email',
        email: 'invalid-email',
        password: 'ValidPass123',
      },
      {
        name: 'Weak Password',
        email: 'user@example.com',
        password: 'weak',
      },
    ];

    testCases.forEach(testCase => {
      console.log(`Testing: ${testCase.name}`);
      
      const emailValid = AuthService.validateEmail(testCase.email);
      const passwordValid = AuthService.validatePassword(testCase.password);
      
      console.log(`  Email valid: ${emailValid}`);
      console.log(`  Password valid: ${passwordValid.isValid}`);
      if (!passwordValid.isValid) {
        console.log(`  Password errors: ${passwordValid.errors.join(', ')}`);
      }
      console.log('');
    });

    console.log('✅ Form validation tests completed!');
  }
}

// Export for use in development
export default TestRunner;