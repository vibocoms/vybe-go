import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { VideoItem } from './ViboFeed';

export default function DiscoverScreen({ videos, onOpenFeed }: { videos: VideoItem[]; onOpenFeed: () => void }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('For you');
  const categories = ['For you', 'Trending', 'Music', 'Comedy', 'Dance'];
  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return videos.filter((video) => !normalized || `${video.username ?? ''} ${video.caption ?? ''}`.toLowerCase().includes(normalized));
  }, [query, videos]);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Discover</Text>
      <TextInput value={query} onChangeText={setQuery} placeholder="Search people and vibes" placeholderTextColor="#8C879A" style={styles.search} returnKeyType="search" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
        {categories.map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipSelected]}><Text style={[styles.chipText, category === item && styles.chipTextSelected]}>{item}</Text></Pressable>)}
      </ScrollView>
      {results.length === 0 ? (
        <View style={styles.empty}><Text style={styles.emptyTitle}>Nothing to discover yet</Text><Text style={styles.emptyText}>New vibes will appear here as people post.</Text><Pressable onPress={onOpenFeed} style={styles.primary}><Text style={styles.primaryText}>Back to feed</Text></Pressable></View>
      ) : (
        <ScrollView contentContainerStyle={styles.results}>{results.map((video) => <Pressable key={video.id} onPress={onOpenFeed} style={styles.result}><View style={[styles.resultAvatar, { backgroundColor: video.accent || '#FF6B35' }]}><Text style={styles.resultAvatarText}>{(video.username?.[0] || 'V').toUpperCase()}</Text></View><View style={styles.resultCopy}><Text style={styles.resultUser}>@{video.username || 'Vybe Go'}</Text><Text style={styles.resultCaption} numberOfLines={2}>{video.caption || 'Share the moment.'}</Text></View><Text style={styles.chevron}>›</Text></Pressable>)}</ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000', paddingHorizontal: 20, paddingTop: 58 },
  title: { color: '#FFF', fontSize: 30, fontWeight: '900' },
  search: { height: 48, marginTop: 20, borderRadius: 14, paddingHorizontal: 16, backgroundColor: '#111111', color: '#FFF', fontSize: 15 },
  categories: { gap: 10, paddingVertical: 18 },
  chip: { borderRadius: 20, borderWidth: 1, borderColor: '#333333', paddingHorizontal: 15, paddingVertical: 9 },
  chipSelected: { backgroundColor: '#FF6B35', borderColor: '#FF6B35' },
  chipText: { color: '#A0A0A0', fontSize: 13, fontWeight: '700' },
  chipTextSelected: { color: '#000000' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 90 },
  emptyTitle: { color: '#FFF', fontSize: 21, fontWeight: '900' },
  emptyText: { color: '#A0A0A0', fontSize: 14, textAlign: 'center', marginTop: 8 },
  primary: { marginTop: 20, borderRadius: 14, backgroundColor: '#FF6B35', paddingHorizontal: 20, paddingVertical: 13 },
  primaryText: { color: '#000000', fontWeight: '900' },
  results: { paddingBottom: 120 },
  result: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#222222' },
  resultAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  resultAvatarText: { color: '#000000', fontSize: 18, fontWeight: '900' },
  resultCopy: { flex: 1, marginLeft: 12 },
  resultUser: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  resultCaption: { color: '#A0A0A0', fontSize: 13, marginTop: 3 },
  chevron: { color: '#FF6B35', fontSize: 28, paddingLeft: 10 },
});
