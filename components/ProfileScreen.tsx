import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { VideoItem } from './ViboFeed';

export default function ProfileScreen({ videos, onOpenFeed }: { videos: VideoItem[]; onOpenFeed: () => void }) {
  return (
    <View style={styles.screen}>
      <View style={styles.header}><Text style={styles.title}>Profile</Text><Pressable accessibilityRole="button" onPress={() => undefined} hitSlop={12}><Text style={styles.settings}>⚙</Text></Pressable></View>
      <View style={styles.profileRow}><View style={styles.avatar}><Text style={styles.avatarText}>V</Text></View><View style={styles.profileCopy}><Text style={styles.name}>Vybe Go</Text><Text style={styles.handle}>@yourvibe</Text></View></View>
      <View style={styles.stats}><View><Text style={styles.statValue}>{videos.length}</Text><Text style={styles.statLabel}>Vibes</Text></View><View><Text style={styles.statValue}>0</Text><Text style={styles.statLabel}>Followers</Text></View><View><Text style={styles.statValue}>0</Text><Text style={styles.statLabel}>Following</Text></View></View>
      <View style={styles.divider} />
      {videos.length === 0 ? <View style={styles.empty}><Text style={styles.emptyTitle}>Your profile is ready</Text><Text style={styles.emptyText}>Post a vibe and it will appear here.</Text><Pressable onPress={onOpenFeed} style={styles.primary}><Text style={styles.primaryText}>Post a vibe</Text></Pressable></View> : <Text style={styles.sectionTitle}>Your vibes</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#09080F', paddingHorizontal: 20, paddingTop: 58 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: '#FFF', fontSize: 30, fontWeight: '900' },
  settings: { color: '#FFF', fontSize: 24 },
  profileRow: { flexDirection: 'row', alignItems: 'center', marginTop: 28 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#B7F34C', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#15131F', fontSize: 30, fontWeight: '900' },
  profileCopy: { marginLeft: 16 },
  name: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  handle: { color: '#A7A0B4', fontSize: 14, marginTop: 5 },
  stats: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 26 },
  statValue: { color: '#FFF', fontSize: 19, fontWeight: '900', textAlign: 'center' },
  statLabel: { color: '#A7A0B4', fontSize: 12, marginTop: 4, textAlign: 'center' },
  divider: { height: 1, backgroundColor: '#241F30', marginTop: 25 },
  sectionTitle: { color: '#FFF', fontSize: 17, fontWeight: '800', marginTop: 22 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 90 },
  emptyTitle: { color: '#FFF', fontSize: 21, fontWeight: '900' },
  emptyText: { color: '#A7A0B4', fontSize: 14, marginTop: 8 },
  primary: { marginTop: 20, borderRadius: 14, backgroundColor: '#B7F34C', paddingHorizontal: 20, paddingVertical: 13 },
  primaryText: { color: '#15131F', fontWeight: '900' },
});
