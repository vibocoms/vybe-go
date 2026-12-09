# Vybe Go

Local Expo short-video app built with `newArchEnabled: false`.

## Run

```bash
npm install
npx expo start
```

## Android prebuild

```bash
npx expo prebuild --clean
npx expo run:android
```

The app ships with a local demo feed so it can run without cloud credentials. To enable real uploads and feed reads, create `.env` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`, then apply `supabase.sql` in Supabase.
