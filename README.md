# FoodLoop - Social Food Discovery App

A mobile app where users can scroll, post, and discover food photos based on their location. Unlike Instagram or Google Maps, FoodLoop focuses only on food — letting people find nearby dishes and spots visually, without reviews or clutter.

## 🎯 Goal
To become the daily craving app — the first thing people open when they want to eat, chill, or explore nearby food.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (for iOS development) or Android Studio (for Android development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd foodloop
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Fill in your Supabase credentials and other configuration values in the `.env` file.

4. **Start the development server**
   ```bash
   npm start
   # or
   yarn start
   ```

5. **Run on device/simulator**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app on your device

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
├── constants/          # App constants and configuration
├── contexts/           # React contexts (Auth, Location)
├── hooks/              # Custom React hooks
├── navigation/         # Navigation configuration
├── screens/            # Screen components
├── services/           # API services and external integrations
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
└── test/               # Test setup and utilities
```

## 🛠️ Tech Stack

- **Frontend**: React Native with TypeScript
- **Navigation**: React Navigation
- **State Management**: React Query + Context API
- **Backend**: Supabase (Database, Auth, Storage)
- **Location**: Expo Location
- **Camera**: Expo Camera & Image Picker
- **Maps**: React Native Maps
- **Notifications**: Firebase Cloud Messaging
- **Analytics**: PostHog
- **Testing**: Jest + React Native Testing Library

## 📱 Features

### Core Features
- 📍 Location-based food discovery
- 📸 Photo sharing with location tagging
- 👥 Social interactions (likes, comments, follows)
- 🏪 Vendor profiles and business listings
- 🔍 Discovery feed with trending algorithm
- 💾 Save posts for later
- 🔔 Push notifications

### User Types
- **Regular Users**: Post food finds, discover nearby spots
- **Vendors**: Business profiles with menu highlights and contact info

## 🧪 Testing

Run the test suite:
```bash
npm test
# or
yarn test
```

Run tests in watch mode:
```bash
npm run test:watch
# or
yarn test:watch
```

## 📋 Development Tasks

This project follows a structured implementation plan. See `.kiro/specs/social-food-discovery/tasks.md` for the complete task list.

### Current Status
✅ Task 1: Project structure and core dependencies setup
⏳ Task 2: Authentication system (Next)

## 🔧 Configuration

### Supabase Setup
1. Create a new Supabase project
2. Set up the database schema (see design document)
3. Configure authentication providers
4. Add your Supabase URL and anon key to `.env`

### Cloudinary Setup (Optional)
1. Create a Cloudinary account
2. Set up upload presets
3. Add credentials to `.env`

## 📖 Documentation

- [Requirements Document](.kiro/specs/social-food-discovery/requirements.md)
- [Design Document](.kiro/specs/social-food-discovery/design.md)
- [Implementation Plan](.kiro/specs/social-food-discovery/tasks.md)

## 🤝 Contributing

1. Follow the task-based development approach
2. Implement one task at a time
3. Write tests for new functionality
4. Follow TypeScript best practices
5. Use the established project structure

## 📄 License

This project is licensed under the MIT License.