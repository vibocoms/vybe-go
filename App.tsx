import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import ActivityScreen from './components/ActivityScreen';
import AuthScreen from './components/AuthScreen';
import DiscoverScreen from './components/DiscoverScreen';
import ViboFeed, { VideoItem } from './components/ViboFeed';
import ViboRecorder from './components/ViboRecorder';
import ProfileScreen from './components/ProfileScreen';
import { supabase } from './lib/supabase';

type Screen = 'feed' | 'discover' | 'activity' | 'profile';

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState<Screen>('feed');
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return; }
    let mounted = true;
    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (mounted) { setUser(data.session?.user ?? null); setAuthLoading(false); }
    }).catch((error) => { console.warn('Session restore failed', error); if (mounted) setAuthLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setUser(session?.user ?? null);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let mounted = true;
    const client = supabase;
    if (!user || !client) { setVideos([]); return () => { mounted = false; }; }
    const fetchVideos = async () => {
      try {
        const { data, error } = await client.from('videos').select('*').order('created_at', { ascending: false }).limit(20);
        if (error) throw error;
        if (mounted) setVideos((data ?? []).filter((item) => typeof item?.video_url === 'string' && item.video_url.trim().length > 0).map((item) => ({ ...item, accent: '#FF6B35' })));
      } catch (error) {
        if (mounted) { setFeedError('We could not load the latest vibes. Try again later.'); console.warn('Supabase feed load failed', error); }
      }
    };
    fetchVideos().catch((error) => console.warn('Feed startup failed', error));
    return () => { mounted = false; };
  }, [user]);

  if (authLoading) return <View style={styles.loading}><ActivityIndicator color="#FF6B35" size="large" /><Text style={styles.loadingText}>Loading Vybe Go…</Text></View>;
  if (!user) return <AuthScreen onAuthenticated={() => setScreen('feed')} />;

  const onUploaded = (url: string) => {
    setVideos((current) => [{ id: `local-${Date.now()}`, video_url: url, caption: 'Just posted my vibe ✦', likes: 0, username: 'you', accent: '#FF6B35' }, ...current]);
    setScreen('feed');
  };
  const goTo = (next: Screen) => setScreen(next);
  const isFeed = screen === 'feed';
  const logout = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) console.warn('Logout failed', error);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <View style={styles.content}>{screen === 'feed' ? <ViboFeed videos={videos} /> : screen === 'discover' ? <DiscoverScreen videos={videos} onOpenFeed={() => goTo('feed')} /> : screen === 'activity' ? <ActivityScreen onOpenFeed={() => goTo('feed')} /> : <ProfileScreen videos={videos} user={user} onOpenFeed={() => goTo('feed')} onLogout={logout} />}</View>
      <View pointerEvents="box-none" style={styles.overlay}>
        {isFeed ? <>
          {feedError ? <Text style={[styles.feedError, { marginTop: insets.top + 12 }]}>{feedError}</Text> : null}
          <View style={[styles.brandRow, { paddingTop: insets.top + 16 }]}><View style={styles.brandMark}><Text style={styles.brandMarkText}>V</Text></View><Text style={styles.brand}>Vybe Go</Text><Pressable accessibilityRole="button" accessibilityLabel="Search" style={styles.search} hitSlop={12} onPress={() => goTo('discover')}><Text style={styles.searchText}>⌕</Text></Pressable></View>
          <View pointerEvents="auto" style={[styles.feedBottomArea, { bottom: Math.max(insets.bottom, 10) + 86 }]}><ViboRecorder onUploaded={onUploaded} /></View>
        </> : null}
        <View pointerEvents="auto" style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <NavButton label="Home" icon="⌂" active={screen === 'feed'} onPress={() => goTo('feed')} />
          <NavButton label="Discover" icon="◉" active={screen === 'discover'} onPress={() => goTo('discover')} />
          <NavButton label="Activity" icon="♡" active={screen === 'activity'} onPress={() => goTo('activity')} />
          <NavButton label="Profile" icon="●" active={screen === 'profile'} onPress={() => goTo('profile')} />
        </View>
      </View>
    </View>
  );
}

function NavButton({ label, icon, active, onPress }: { label: string; icon: string; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onPress} hitSlop={6} style={styles.navItem}><Text style={[styles.navIcon, active && styles.active]}>{icon}</Text><Text style={[styles.navLabel, active && styles.active]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  loading: { flex: 1, backgroundColor: '#000000', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#A0A0A0', marginTop: 12, fontSize: 14 },
  content: { ...StyleSheet.absoluteFill },
  overlay: { ...StyleSheet.absoluteFill, zIndex: 50, elevation: 50, justifyContent: 'space-between' },
  feedError: { alignSelf: 'center', marginHorizontal: 24, color: '#FFF', fontSize: 12, textAlign: 'center', zIndex: 60 },
  brandRow: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', zIndex: 60 },
  brandMark: { width: 29, height: 29, borderRadius: 9, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  brandMarkText: { color: '#000000', fontSize: 20, fontWeight: '900', transform: [{ rotate: '8deg' }] },
  brand: { color: '#FFF', fontSize: 20, fontWeight: '900', letterSpacing: -0.5, marginLeft: 8 },
  search: { marginLeft: 'auto', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center' },
  searchText: { color: '#FFF', fontSize: 27, lineHeight: 30 },
  feedBottomArea: { position: 'absolute', left: 18, right: 18, zIndex: 60, elevation: 60 },
  bottomBar: { minHeight: 72, paddingHorizontal: 18, marginTop: 14, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', zIndex: 100, elevation: 100, backgroundColor: 'rgba(9,8,15,0.94)' },
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 2, minWidth: 70, minHeight: 58, paddingHorizontal: 10 },
  navIcon: { color: 'rgba(255,255,255,0.62)', fontSize: 23, lineHeight: 25 },
  navLabel: { color: 'rgba(255,255,255,0.62)', fontSize: 10, fontWeight: '700' },
  active: { color: '#FF6B35' },
});
