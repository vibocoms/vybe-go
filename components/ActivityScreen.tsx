import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function ActivityScreen({ onOpenFeed }: { onOpenFeed: () => void }) {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Activity</Text>
      <View style={styles.empty}>
        <View style={styles.icon}><Text style={styles.iconText}>♡</Text></View>
        <Text style={styles.emptyTitle}>No activity yet</Text>
        <Text style={styles.emptyText}>Likes, comments, and new followers will show up here.</Text>
        <Pressable onPress={onOpenFeed} style={styles.primary}><Text style={styles.primaryText}>Explore the feed</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000', paddingHorizontal: 20, paddingTop: 58 },
  title: { color: '#FFF', fontSize: 30, fontWeight: '900' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 90 },
  icon: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#111111', alignItems: 'center', justifyContent: 'center' },
  iconText: { color: '#FF6B35', fontSize: 37 },
  emptyTitle: { color: '#FFF', fontSize: 21, fontWeight: '900', marginTop: 18 },
  emptyText: { color: '#A0A0A0', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 280 },
  primary: { marginTop: 20, borderRadius: 14, backgroundColor: '#FF6B35', paddingHorizontal: 20, paddingVertical: 13 },
  primaryText: { color: '#000000', fontWeight: '900' },
});
