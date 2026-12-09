import { useEffect, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import ViboFeed, { VideoItem } from './components/ViboFeed';
import ViboRecorder from './components/ViboRecorder';
import { supabase } from './lib/supabase';

const demoVideos: VideoItem[] = [
  { id: 'demo-1', video_url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4', caption: 'Small moments. Big energy. Find your people and share the feeling.', likes: 1284, username: 'maya.moves', accent: '#B7F34C' },
  { id: 'demo-2', video_url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4', caption: 'POV: you said one more song and the sun came up.', likes: 876, username: 'jojo.vibes', accent: '#8B5CF6' },
  { id: 'demo-3', video_url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4', caption: 'Your sign to get outside and make today a little louder.', likes: 2421, username: 'the.weekend', accent: '#FFB86B' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const [videos, setVideos] = useState<VideoItem[]>(demoVideos);
  const [feedError, setFeedError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchVideos = async () => {
      if (!supabase) return;
      try {
        const { data, error } = await supabase.from('videos').select('*').order('created_at', { ascending: false }).limit(20);
        if (error) throw error;
        if (mounted && data) {
          setVideos(data
            .filter((item) => typeof item?.video_url === 'string' && item.video_url.trim().length > 0)
            .map((item) => ({ ...item, accent: '#B7F34C' })));
        }
      } catch (error) {
        if (mounted) {
          setFeedError('We could not load the latest vibes. Showing what is available offline.');
          console.warn('Supabase feed load failed', error);
        }
      }
    };
    fetchVideos().catch((error) => console.warn('Feed startup failed', error));
    return () => { mounted = false; };
  }, []);

  const onUploaded = (url: string) => setVideos((current) => [{ id: `local-${Date.now()}`, video_url: url, caption: 'Just posted my vibe ✦', likes: 0, username: 'you', accent: '#B7F34C' }, ...current]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ViboFeed videos={videos} />
      <View pointerEvents="box-none" style={styles.overlay}>
        {feedError ? <Text style={[styles.feedError, { marginTop: insets.top + 12 }]}>{feedError}</Text> : null}
        <View style={[styles.brandRow, { paddingTop: insets.top + 16 }]}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>V</Text></View>
          <Text style={styles.brand}>Vybe Go</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Search" style={styles.search} hitSlop={12} onPress={() => undefined}>
            <Text style={styles.searchText}>⌕</Text>
          </Pressable>
        </View>
        <View style={[styles.bottomArea, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <ViboRecorder onUploaded={onUploaded} />
          <View style={styles.nav}>
            <Pressable accessibilityRole="button" accessibilityLabel="Home" style={styles.navItem} onPress={() => undefined}>
              <Text style={[styles.navIcon, styles.active]}>⌂</Text><Text style={[styles.navLabel, styles.active]}>Home</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Discover" style={styles.navItem} onPress={() => undefined}>
              <Text style={styles.navIcon}>◉</Text><Text style={styles.navLabel}>Discover</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Activity" style={styles.navItem} onPress={() => undefined}>
              <Text style={styles.navIcon}>♡</Text><Text style={styles.navLabel}>Activity</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Profile" style={styles.navItem} onPress={() => undefined}>
              <Text style={styles.navIcon}>●</Text><Text style={styles.navLabel}>Profile</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#09080F' },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  feedError: { alignSelf: 'center', marginHorizontal: 24, color: '#fff', fontSize: 12, textAlign: 'center' },
  brandRow: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' },
  brandMark: { width: 29, height: 29, borderRadius: 9, backgroundColor: '#B7F34C', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  brandMarkText: { color: '#15131F', fontSize: 20, fontWeight: '900', transform: [{ rotate: '8deg' }] },
  brand: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: -0.5, marginLeft: 8 },
  search: { marginLeft: 'auto', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center' },
  searchText: { color: '#fff', fontSize: 27, lineHeight: 30 },
  bottomArea: { paddingHorizontal: 18 },
  nav: { minHeight: 64, marginTop: 14, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 2, minWidth: 64, minHeight: 54, paddingHorizontal: 8 },
  navIcon: { color: 'rgba(255,255,255,0.62)', fontSize: 23, lineHeight: 25 },
  navLabel: { color: 'rgba(255,255,255,0.62)', fontSize: 10, fontWeight: '700' },
  active: { color: '#B7F34C' },
});
