import { ExpoConfig, ConfigContext } from 'expo/config';
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Vybe Go',
  slug: 'vybe-go',
  version: '1.0.0',
  owner: 'epitometech',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  newArchEnabled: false,
  assetBundlePatterns: ['**/*'],
  icon: './assets/icon.png',
  splash: { image: './assets/icon.png', resizeMode: 'contain', backgroundColor: '#000000' },
  extra: {
    ...(config.extra ?? {}),
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  },
  android: {
    package: 'com.vybe.go.app',
    permissions: ['android.permission.CAMERA', 'android.permission.RECORD_AUDIO', 'android.permission.READ_MEDIA_VIDEO'],
    adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#000000' },
  },
  ios: {
    bundleIdentifier: 'com.vybe.go.app',
    infoPlist: {
      NSCameraUsageDescription: 'Vybe Go needs camera to record your vibes',
      NSMicrophoneUsageDescription: 'Vybe Go needs microphone for video sound',
      NSPhotoLibraryUsageDescription: 'Vybe Go needs gallery access to upload videos',
    },
  },
  plugins: [
    ['expo-image-picker', { photosPermission: 'Allow Vybe Go to access your videos', cameraPermission: 'Allow Vybe Go to record videos' }],
    'expo-video',
    'expo-file-system',
    ['expo-build-properties', { android: { minSdkVersion: 24, compileSdkVersion: 36, targetSdkVersion: 34, enableProguardInReleaseBuilds: true }, ios: { deploymentTarget: '16.4' } }],
  ],
} as ExpoConfig);
