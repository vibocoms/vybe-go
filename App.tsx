import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import ActivityScreen from './components/ActivityScreen';
import AuthScreen from './components/AuthScreen';
import DiscoverScreen from './components/DiscoverScreen';
import ViboFeed, { VideoItem } from './components/ViboFeed';
import ViboRecorder from './components/ViboRecorder';
import ProfileScreen from './components/ProfileScreen';
import { supabase } from './lib/supabase';
import { ensurePublicUser } from './lib/publicUser';

type Screen = 'feed' | 'discover' | 'activity' | 'profile';
type GuestAction = 'post' | 'comment' | 'save' | 'follow';
type AuthMode = 'login' | 'signup';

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
  const [authVisible, setAuthVisible] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [guestAction, setGuestAction] = useState<GuestAction | null>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }: { data: { session: Session | null } }) => {
      if (data.session?.user) await ensurePublicUser(data.session.user, typeof data.session.user.user_metadata?.username === 'string' ? data.session.user.user_metadata.username : undefined);
      if (mounted) { setUser(data.session?.user ?? null); setAuthLoading(false); }
    }).catch((error) => { console.warn('Session restore failed', error); if (mounted) setAuthLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setUser(session?.user ?? null);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchVideos = async () => {
      try {
        setFeedError(null);
        const { data, error } = await supabase.from('videos').select('*').order('created_at', { ascending: false }).limit(20);
        if (error) throw error;
        if (mounted) setVideos((data ?? []).filter((item) => typeof item?.video_url === 'string' && item.video_url.trim().length > 0).map((item) => ({ ...item, accent: '#FF6B35' })));
      } catch (error) {
        if (mounted) { setFeedError('Please check your connection and try again'); console.warn('Supabase feed load failed', error); }
      }
    };
    fetchVideos().catch((error) => console.warn('Feed startup failed', error));
    return () => { mounted = false; };
  }, []);

  if (authLoading) return <View style={styles.loading}><ActivityIndicator color="#FF6B35" size="large" /><Text style={styles.loadingText}>Loading Vybe Go…</Text></View>;
  if (authVisible) return <AuthScreen initialMode={authMode} onAuthenticated={() => setAuthVisible(false)} />;

  const onUploaded = (url: string) => {
    setVideos((current) => [{ id: `local-${Date.now()}`, video_url: url, caption: 'Just posted my vibe ✦', likes: 0, username: user?.user_metadata?.username || 'you', accent: '#FF6B35' }, ...current]);
    setScreen('feed');
  };
  const goTo = (next: Screen) => setScreen(next);
  const isFeed = screen === 'feed';
  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.warn('Logout failed', error);
    setUser(null);
    setVideos([]);
    setFeedError(null);
    setScreen('profile');
  };
  const openAuth = (mode: AuthMode) => {
    setGuestAction(null);
    setAuthMode(mode);
    setAuthVisible(true);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <View style={styles.content}>{screen === 'feed' ? <ViboFeed videos={videos} isAuthenticated={Boolean(user)} onRequireAuth={setGuestAction} onLogin={() => openAuth('login')} onCreateAccount={() => openAuth('signup')} /> : screen === 'discover' ? <DiscoverScreen videos={videos} onOpenFeed={() => goTo('feed')} /> : screen === 'activity' ? <ActivityScreen onOpenFeed={() => goTo('feed')} /> : <ProfileScreen videos={videos} user={user} onOpenFeed={() => goTo('feed')} onLogin={() => openAuth('login')} onCreateAccount={() => openAuth('signup')} onLogout={logout} />}</View>
      <View pointerEvents="box-none" style={styles.overlay}>
        {isFeed ? <>
          {feedError ? <Text style={[styles.feedError, { marginTop: insets.top + 12 }]}>{feedError}</Text> : null}
          <View style={[styles.brandRow, { paddingTop: insets.top + 16 }]}><View style={styles.brandMark}><Text style={styles.brandMarkText}>V</Text></View><Text style={styles.brand}>Vybe Go</Text><Pressable accessibilityRole="button" accessibilityLabel="Search" style={styles.search} hitSlop={12} onPress={() => goTo('discover')}><Text style={styles.searchText}>⌕</Text></Pressable></View>
          <View pointerEvents="auto" style={[styles.feedBottomArea, { bottom: Math.max(insets.bottom, 10) + 86 }]}><ViboRecorder user={user} isAuthenticated={Boolean(user)} onRequireAuth={() => setGuestAction('post')} onUploaded={onUploaded} /></View>
        </> : null}
        <View pointerEvents="auto" style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <NavButton label="Home" icon="⌂" active={screen === 'feed'} onPress={() => goTo('feed')} />
          <NavButton label="Discover" icon="◉" active={screen === 'discover'} onPress={() => goTo('discover')} />
          <NavButton label="Activity" icon="♡" active={screen === 'activity'} onPress={() => goTo('activity')} />
          <NavButton label="Profile" icon="●" active={screen === 'profile'} onPress={() => goTo('profile')} />
        </View>
      </View>
      <GuestPrompt action={guestAction} onClose={() => setGuestAction(null)} onLogin={() => openAuth('login')} onCreateAccount={() => openAuth('signup')} />
    </View>
  );
}

function GuestPrompt({ action, onClose, onLogin, onCreateAccount }: { action: GuestAction | null; onClose: () => void; onLogin: () => void; onCreateAccount: () => void }) {
  const labels: Record<GuestAction, string> = { post: 'post video', comment: 'comment', save: 'save favorites', follow: 'follow creators' };
  return <Modal transparent animationType="slide" visible={Boolean(action)} onRequestClose={onClose}><View style={styles.modalBackdrop}><View style={styles.guestSheet}><View style={styles.sheetHandle} /><Text style={styles.sheetTitle}>Login to {action ? labels[action] : 'continue'}</Text><Text style={styles.sheetText}>Create an account or log in to use this feature. You can keep watching as a guest.</Text><Pressable style={styles.sheetPrimary} onPress={onLogin}><Text style={styles.sheetPrimaryText}>Login</Text></Pressable><Pressable style={styles.sheetSecondary} onPress={onCreateAccount}><Text style={styles.sheetSecondaryText}>Create Account</Text></Pressable><Pressable style={styles.sheetGuest} onPress={onClose}><Text style={styles.sheetGuestText}>Continue as Guest</Text></Pressable></View></View></Modal>;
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
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.62)' },
  guestSheet: { backgroundColor: '#111111', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 34 },
  sheetHandle: { alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: '#555', marginBottom: 22 },
  sheetTitle: { color: '#FFF', fontSize: 23, fontWeight: '900' },
  sheetText: { color: '#A0A0A0', fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 18 },
  sheetPrimary: { backgroundColor: '#FF6B35', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  sheetPrimaryText: { color: '#000', fontWeight: '900' },
  sheetSecondary: { borderWidth: 1, borderColor: '#FF2E88', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  sheetSecondaryText: { color: '#FF2E88', fontWeight: '900' },
  sheetGuest: { paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  sheetGuestText: { color: '#A0A0A0', fontWeight: '800' },
});
