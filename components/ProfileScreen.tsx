import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { VideoItem } from './ViboFeed';

type ProfileVideo = VideoItem & { created_at?: string; thumbnail_url?: string | null };
type ProfileData = { username: string; videos: ProfileVideo[]; followers: number; following: number };

function ProfileVideoTile({ item, onPress }: { item: ProfileVideo; onPress: () => void }) {
  const player = useVideoPlayer(item.video_url, (video) => { video.loop = true; video.muted = true; video.play(); });
  return <Pressable accessibilityRole="button" accessibilityLabel="Play your vibe" onPress={onPress} style={styles.tile}>
    {item.thumbnail_url ? <Image source={{ uri: item.thumbnail_url }} style={styles.tileVideo} resizeMode="cover" /> : <VideoView player={player} style={styles.tileVideo} contentFit="cover" nativeControls={false} />}
    <View style={styles.tileShade}><Text style={styles.playIcon}>▶</Text></View>
  </Pressable>;
}

function ProfileVideoModal({ item, onClose }: { item: ProfileVideo | null; onClose: () => void }) {
  if (!item) return null;
  return <Modal visible animationType="fade" transparent onRequestClose={onClose}><View style={styles.playerBackdrop}><Pressable accessibilityRole="button" accessibilityLabel="Close video" onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable><ProfileVideoPlayer item={item} /></View></Modal>;
}

function ProfileVideoPlayer({ item }: { item: ProfileVideo }) {
  const player = useVideoPlayer(item.video_url, (video) => { video.loop = true; video.play(); });
  return <VideoView player={player} style={styles.fullVideo} contentFit="contain" nativeControls />;
}

export default function ProfileScreen({ videos: _feedVideos, user, onOpenFeed, onLogin, onCreateAccount, onLogout }: { videos: VideoItem[]; user: User | null; onOpenFeed: () => void; onLogin: () => void; onCreateAccount: () => void; onLogout: () => void }) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<ProfileVideo | null>(null);

  useEffect(() => {
    let active = true;
    setSelectedVideo(null);
    setError('');
    setProfile(null);
    if (!user) { setLoading(false); return () => { active = false; }; }
    setLoading(true);
    const loadProfile = async () => {
      try {
        const [userResult, profileResult, videosResult, followersResult, followingResult] = await Promise.all([
          supabase.from('users').select('username').eq('id', user.id).maybeSingle(),
          supabase.from('profiles').select('username').eq('id', user.id).maybeSingle(),
          supabase.from('videos').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', user.id),
          supabase.from('follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', user.id),
        ]);
        if (videosResult.error) throw videosResult.error;
        const profileVideos = (videosResult.data || []).filter((item) => typeof item?.video_url === 'string' && item.video_url.trim().length > 0).map((item) => ({ ...item, accent: '#FF6B35' }));
        console.log('[profile] videos loaded', { userId: user.id, rowCount: videosResult.data?.length || 0, playableCount: profileVideos.length, videoIds: profileVideos.map((item) => item.id) });
        if (active) setProfile({ username: userResult.data?.username || profileResult.data?.username || 'Profile', videos: profileVideos, followers: followersResult.count || 0, following: followingResult.count || 0 });
        if (userResult.error) console.warn('[profile] public.users query failed', userResult.error);
        if (profileResult.error) console.warn('[profile] profiles query failed', profileResult.error);
        if (followersResult.error) console.warn('[profile] followers count failed', followersResult.error);
        if (followingResult.error) console.warn('[profile] following count failed', followingResult.error);
      } catch (loadError) {
        console.error('[profile] load failed', loadError);
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load your profile.');
      } finally { if (active) setLoading(false); }
    };
    loadProfile().catch((loadError) => console.error('[profile] unexpected load failure', loadError));
    return () => { active = false; };
  }, [user?.id]);

  if (!user) return <View style={styles.screen}><View style={styles.header}><Text style={styles.title}>Profile</Text><Text style={styles.settings}>⚙</Text></View><View style={styles.guestContent}><View style={styles.guestAvatar}><Text style={styles.guestAvatarText}>V</Text></View><Text style={styles.guestTitle}>Continue as Guest</Text><Text style={styles.guestText}>Watch, search, and like vibes without an account. Log in when you want to post, comment, save, or follow.</Text><Pressable accessibilityRole="button" onPress={onLogin} style={styles.primary}><Text style={styles.primaryText}>Login</Text></Pressable><Pressable accessibilityRole="button" onPress={onCreateAccount} style={styles.secondary}><Text style={styles.secondaryText}>Create Account</Text></Pressable><Pressable accessibilityRole="button" onPress={onOpenFeed} style={styles.guestLink}><Text style={styles.guestLinkText}>Continue as Guest</Text></Pressable></View></View>;

  const username = profile?.username || 'Profile';
  const profileVideos = profile?.videos || [];
  return <View style={styles.screen}><ScrollView style={styles.profileScroll} contentContainerStyle={styles.profileContent} showsVerticalScrollIndicator={false}><View style={styles.header}><Text style={styles.title}>Profile</Text><Pressable accessibilityRole="button" onPress={() => undefined} hitSlop={12}><Text style={styles.settings}>⚙</Text></Pressable></View><View style={styles.profileRow}><View style={styles.avatar}><Text style={styles.avatarText}>{username[0]?.toUpperCase() || 'V'}</Text></View><View style={styles.profileCopy}><Text style={styles.name}>{username}</Text></View></View><View style={styles.stats}><View><Text style={styles.statValue}>{profileVideos.length}</Text><Text style={styles.statLabel}>Vibes</Text></View><View><Text style={styles.statValue}>{profile?.followers || 0}</Text><Text style={styles.statLabel}>Followers</Text></View><View><Text style={styles.statValue}>{profile?.following || 0}</Text><Text style={styles.statLabel}>Following</Text></View></View><Pressable accessibilityRole="button" onPress={onLogout} style={styles.logout}><Text style={styles.logoutText}>Log out</Text></Pressable><View style={styles.divider} /><Text style={styles.sectionTitle}>Your vibes</Text>{loading ? <View style={styles.center}><ActivityIndicator color="#FF6B35" /><Text style={styles.emptyText}>Loading your vibes…</Text></View> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text></View> : profileVideos.length === 0 ? <View style={styles.empty}><Text style={styles.emptyTitle}>No vibes yet</Text><Text style={styles.emptyText}>Post a vibe and it will appear here.</Text><Pressable onPress={onOpenFeed} style={styles.primary}><Text style={styles.primaryText}>Post a vibe</Text></Pressable></View> : <View style={styles.grid}>{profileVideos.map((item) => <ProfileVideoTile key={item.id} item={item} onPress={() => setSelectedVideo(item)} />)}</View>}</ScrollView><ProfileVideoModal item={selectedVideo} onClose={() => setSelectedVideo(null)} /></View>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#000000', paddingHorizontal: 20, paddingTop: 58 }, profileScroll: { flex: 1 }, profileContent: { paddingBottom: 120 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { color: '#FFF', fontSize: 30, fontWeight: '900' }, settings: { color: '#FFF', fontSize: 24 }, guestContent: { alignItems: 'center', paddingTop: 120, paddingHorizontal: 12 }, guestAvatar: { width: 82, height: 82, borderRadius: 41, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' }, guestAvatarText: { color: '#000', fontSize: 36, fontWeight: '900' }, guestTitle: { color: '#FFF', fontSize: 24, fontWeight: '900', marginTop: 22 }, guestText: { color: '#A0A0A0', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10, marginBottom: 24 }, primary: { width: '100%', marginTop: 20, borderRadius: 14, backgroundColor: '#FF6B35', paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center' }, primaryText: { color: '#000000', fontWeight: '900' }, secondary: { width: '100%', marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: '#FF2E88', paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center' }, secondaryText: { color: '#FF2E88', fontWeight: '900' }, guestLink: { padding: 16 }, guestLinkText: { color: '#A0A0A0', fontWeight: '800' }, profileRow: { flexDirection: 'row', alignItems: 'center', marginTop: 28 }, avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#000000', fontSize: 30, fontWeight: '900' }, profileCopy: { marginLeft: 16, flex: 1 }, name: { color: '#FFF', fontSize: 20, fontWeight: '900' }, stats: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 26 }, statValue: { color: '#FFF', fontSize: 19, fontWeight: '900', textAlign: 'center' }, statLabel: { color: '#A0A0A0', fontSize: 12, marginTop: 4, textAlign: 'center' }, logout: { alignSelf: 'center', marginTop: 20, borderWidth: 1, borderColor: '#FF6B7A', borderRadius: 12, paddingHorizontal: 22, paddingVertical: 10 }, logoutText: { color: '#FF8F9A', fontSize: 14, fontWeight: '800' }, divider: { height: 1, backgroundColor: '#222222', marginTop: 25 }, sectionTitle: { color: '#FFF', fontSize: 18, fontWeight: '900', marginTop: 18 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 16, minHeight: 150 }, tile: { width: '32.4%', height: 150, backgroundColor: '#111111', overflow: 'hidden' }, tileVideo: { ...StyleSheet.absoluteFill }, tileShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.18)', alignItems: 'center', justifyContent: 'center' }, playIcon: { color: '#FFF', fontSize: 24, textShadowColor: '#000', textShadowRadius: 4 }, empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }, center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }, emptyTitle: { color: '#FFF', fontSize: 21, fontWeight: '900' }, emptyText: { color: '#A0A0A0', fontSize: 14, marginTop: 8 }, error: { color: '#FF8F8F', textAlign: 'center' }, playerBackdrop: { flex: 1, backgroundColor: '#000', justifyContent: 'center' }, fullVideo: { width: '100%', height: '75%' }, closeButton: { position: 'absolute', top: 50, right: 20, zIndex: 2, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }, closeText: { color: '#FFF', fontSize: 32, lineHeight: 34 } });
