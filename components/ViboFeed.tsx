import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../lib/supabase';
import CommentsModal from './CommentsModal';

export type VideoItem = { id: string; video_url: string; caption: string; likes?: number; username?: string; accent?: string };
export type GuestAction = 'post' | 'comment' | 'save' | 'follow';

type CardProps = { item: VideoItem; isActive: boolean; pageHeight: number; pageWidth: number; isAuthenticated: boolean; onRequireAuth: (action: GuestAction) => void; onLogin: () => void; onCreateAccount: () => void };

function VideoCard({ item, isActive, pageHeight, pageWidth, isAuthenticated, onRequireAuth, onLogin, onCreateAccount }: CardProps) {
  const player = useVideoPlayer(item.video_url, (p) => { p.loop = true; });
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [muted, setMuted] = useState(false);
  const [commentsVisible, setCommentsVisible] = useState(false);

  useEffect(() => { AsyncStorage.getItem('vybe-go-guest-likes').then((raw) => { if (raw && JSON.parse(raw).includes(item.id)) setLiked(true); }).catch(() => undefined); }, [item.id]);
  useEffect(() => { player.muted = muted; if (isActive) player.play(); else player.pause(); }, [isActive, muted, player]);
  const toggleLike = () => {
    const next = !liked;
    setLiked(next);
    AsyncStorage.getItem('vybe-go-guest-likes').then((raw) => {
      const ids: string[] = raw ? JSON.parse(raw) : [];
      const nextIds = next ? Array.from(new Set([...ids, item.id])) : ids.filter((id) => id !== item.id);
      return AsyncStorage.setItem('vybe-go-guest-likes', JSON.stringify(nextIds));
    }).catch(() => undefined);
  };
  const handleComment = async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.warn('[feed] comment auth check failed', error);
      Alert.alert('Comments', 'Please check your connection and try again');
      return;
    }
    if (!data.user) setCommentsVisible(true);
    else setCommentsVisible(true);
  };
  const handleShare = async () => {
    console.log('[feed] share pressed', item.id);
    try {
      const cleanLink = `https://vybe-go.app/vibe/${item.id}`;
      const message = item.caption ? `Check out this vibe on Vybe Go\n${item.caption}\n${cleanLink}` : `Check out this vibe on Vybe Go\n${cleanLink}`;
      await Share.share({ title: 'Share this vibe', message });
    } catch (error) {
      console.warn('[feed] share failed', error);
      Alert.alert('Share', "Couldn't share right now. Please try again");
    }
  };
  const closeComments = useCallback(() => setCommentsVisible(false), []);
  const requireCommentsAuth = useCallback(() => onRequireAuth('comment'), [onRequireAuth]);

  return <View style={[styles.card, { height: pageHeight, width: pageWidth }]}>
    <VideoView player={player} style={styles.video} contentFit="cover" nativeControls={false} />
    <LinearGradient colors={['rgba(6,5,15,0.55)', 'transparent', 'rgba(6,5,15,0.92)']} locations={[0, 0.38, 1]} style={StyleSheet.absoluteFill} />
    <View style={styles.topMeta}><View style={styles.liveDot} /><Text style={styles.liveText}>FOR YOU</Text><Text style={styles.following}>FOLLOWING</Text></View>
    <View style={styles.captionBlock}><View style={styles.userRow}><View style={[styles.avatar, { backgroundColor: item.accent || '#FF6B35' }]}><Text style={styles.avatarText}>{(item.username?.[0] || '?').toUpperCase()}</Text></View><Text style={styles.username}>@{item.username || 'Vybe Go'}</Text><Pressable onPress={() => { if (!isAuthenticated) onRequireAuth('follow'); }} style={styles.followButton}><Text style={styles.followButtonText}>Follow</Text></Pressable></View><Text style={styles.caption}>{item.caption || 'Share the moment.'}</Text><Text style={styles.sound}>♫ Original sound · Vybe Go</Text></View>
    <View style={styles.actions}>
      <Pressable onPress={toggleLike} style={styles.action}><Text style={[styles.actionIcon, liked && styles.liked]}>{liked ? '♥' : '♡'}</Text><Text style={styles.actionLabel}>{(item.likes || 0) + (liked ? 1 : 0)}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Comment" onPress={handleComment} style={styles.action}><Text style={styles.actionIcon}>◌</Text><Text style={styles.actionLabel}>Comment</Text></Pressable>
      <Pressable onPress={() => { if (!isAuthenticated) { onRequireAuth('save'); return; } setSaved(!saved); }} style={styles.action}><Text style={[styles.actionIcon, saved && styles.saved]}>{saved ? '★' : '☆'}</Text><Text style={styles.actionLabel}>Save</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={handleShare} style={styles.action}><Text style={styles.actionIcon}>↗</Text><Text style={styles.actionLabel}>Share</Text></Pressable>
      <Pressable onPress={() => setMuted(!muted)} style={[styles.action, styles.soundButton]}><Text style={styles.actionIcon}>{muted ? '⊘' : '◉'}</Text></Pressable>
    </View>
    <CommentsModal videoId={item.id} visible={commentsVisible} onClose={closeComments} onRequireAuth={requireCommentsAuth} onLogin={onLogin} onCreateAccount={onCreateAccount} />
  </View>;
}

export default function ViboFeed({ videos, isAuthenticated, onRequireAuth, onLogin, onCreateAccount }: { videos: VideoItem[]; isAuthenticated: boolean; onRequireAuth: (action: GuestAction) => void; onLogin: () => void; onCreateAccount: () => void }) {
  const { height, width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const safeVideos = videos.filter((item) => Boolean(item?.id && item?.video_url));
  if (safeVideos.length === 0) return <View style={styles.emptyState}><Text style={styles.emptyTitle}>No vibes yet</Text><Text style={styles.emptyText}>Post your first vibe to start the feed.</Text></View>;
  return <FlatList data={safeVideos} pagingEnabled snapToInterval={height} decelerationRate="fast" disableIntervalMomentum showsVerticalScrollIndicator={false} bounces={false} removeClippedSubviews contentContainerStyle={{ minHeight: height }} onMomentumScrollEnd={(e) => setActiveIndex(Math.round(e.nativeEvent.contentOffset.y / height))} renderItem={({ item, index }) => <VideoCard item={item} isActive={index === activeIndex} pageHeight={height} pageWidth={width} isAuthenticated={isAuthenticated} onRequireAuth={onRequireAuth} onLogin={onLogin} onCreateAccount={onCreateAccount} />} keyExtractor={(item) => item.id} getItemLayout={(_, index) => ({ length: height, offset: height * index, index })} />;
}

const styles = StyleSheet.create({ card: { backgroundColor: '#000000' }, video: { ...StyleSheet.absoluteFill }, topMeta: { position: 'absolute', top: 58, left: 22, right: 22, flexDirection: 'row', alignItems: 'center', gap: 10 }, liveDot: { width: 7, height: 7, borderRadius: 7, backgroundColor: '#FF6B35' }, liveText: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 1.2 }, following: { color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: '700', letterSpacing: 1.2, marginLeft: 10 }, captionBlock: { position: 'absolute', bottom: 102, left: 20, right: 86 }, userRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, avatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginRight: 9 }, avatarText: { color: '#000000', fontSize: 16, fontWeight: '900' }, username: { color: '#fff', fontSize: 15, fontWeight: '800' }, followButton: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.65)', borderRadius: 7, paddingHorizontal: 9, paddingVertical: 4, marginLeft: 10 }, followButtonText: { color: '#fff', fontSize: 11, fontWeight: '800' }, caption: { color: '#fff', fontSize: 17, lineHeight: 23, fontWeight: '600' }, sound: { color: 'rgba(255,255,255,0.74)', fontSize: 12, marginTop: 12 }, actions: { position: 'absolute', right: 16, bottom: 120, alignItems: 'center', gap: 14 }, action: { alignItems: 'center', minWidth: 44 }, actionIcon: { color: '#fff', fontSize: 30, lineHeight: 34, textShadowColor: 'rgba(0,0,0,0.3)', textShadowRadius: 5 }, liked: { color: '#FF2E88' }, saved: { color: '#FF6B35' }, actionLabel: { color: '#fff', fontSize: 10, fontWeight: '800', marginTop: 1 }, soundButton: { marginTop: 4 }, emptyState: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }, emptyTitle: { color: '#fff', fontSize: 24, fontWeight: '900' }, emptyText: { color: 'rgba(255,255,255,0.65)', fontSize: 14, marginTop: 8, textAlign: 'center' } });
