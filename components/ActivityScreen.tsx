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
  screen: { flex: 1, backgroundColor: '#09080F', paddingHorizontal: 20, paddingTop: 58 },
  title: { color: '#FFF', fontSize: 30, fontWeight: '900' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 90 },
  icon: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#1B1825', alignItems: 'center', justifyContent: 'center' },
  iconText: { color: '#B7F34C', fontSize: 37 },
  emptyTitle: { color: '#FFF', fontSize: 21, fontWeight: '900', marginTop: 18 },
  emptyText: { color: '#A7A0B4', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 280 },
  primary: { marginTop: 20, borderRadius: 14, backgroundColor: '#B7F34C', paddingHorizontal: 20, paddingVertical: 13 },
  primaryText: { color: '#15131F', fontWeight: '900' },
});
