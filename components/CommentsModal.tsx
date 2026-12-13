import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

type CommentRecord = {
  id: string;
  user_id: string;
  text: string;
  created_at: string;
  username?: string;
  avatar_url?: string | null;
};

type Props = {
  videoId: string;
  visible: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onLogin: () => void;
  onCreateAccount: () => void;
};

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function CommentsModal({ videoId, visible, onClose, onRequireAuth, onLogin, onCreateAccount }: Props) {
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [authPrompt, setAuthPrompt] = useState(false);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: sessionData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!sessionData.user) {
        onRequireAuth();
        onClose();
        return;
      }

      const { data, error: commentsError } = await supabase
        .from('comments')
        .select('id, user_id, text, created_at')
        .eq('video_id', videoId)
        .order('created_at', { ascending: false });
      if (commentsError) throw commentsError;

      const rows = (data || []) as CommentRecord[];
      const userIds = Array.from(new Set(rows.map((row) => row.user_id).filter(Boolean)));
      let usersById: Record<string, { username?: string; avatar_url?: string | null }> = {};
      if (userIds.length > 0) {
        const { data: users, error: usersError } = await supabase
          .from('users')
          .select('id, username, avatar_url')
          .in('id', userIds);
        if (usersError) console.warn('[comments] user metadata load failed', usersError);
        usersById = Object.fromEntries((users || []).map((user) => [user.id, user]));
      }
      setComments(rows.map((row) => ({ ...row, ...usersById[row.user_id] })));
    } catch (loadError) {
      console.log('COMMENT LOAD ERROR', loadError);
      setError("Couldn't load comments. Please check your connection and try again");
    } finally {
      setLoading(false);
    }
  }, [onClose, onRequireAuth, videoId]);

  useEffect(() => {
    if (visible) {
      setText('');
      void loadComments();
    }
  }, [loadComments, visible]);

  const sendComment = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    try {
      const { data: sessionData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!sessionData.user) {
        setAuthPrompt(true);
        return;
      }
      const { error: insertError } = await supabase.from('comments').insert({
        video_id: videoId,
        user_id: sessionData.user.id,
        text: trimmed,
      });
      if (insertError) throw insertError;
      setText('');
      await loadComments();
    } catch (sendError) {
      console.log('COMMENT INSERT ERROR', sendError);
      setError("Couldn't post comment. Please check your connection and try again");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Comments</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close comments" onPress={onClose} style={styles.close}><Text style={styles.closeText}>×</Text></Pressable>
          </View>
          {authPrompt ? <View style={styles.authPrompt}><Text style={styles.authTitle}>Login to comment</Text><Text style={styles.authSubtitle}>Create an account or login to join the conversation</Text><Pressable accessibilityRole="button" onPress={() => { onClose(); onCreateAccount(); }} style={styles.authPrimary}><Text style={styles.authPrimaryText}>Create Account</Text></Pressable><Pressable accessibilityRole="button" onPress={() => { onClose(); onLogin(); }} style={styles.authSecondary}><Text style={styles.authSecondaryText}>Login</Text></Pressable></View> : null}
          {!authPrompt && error ? <Text style={styles.error}>{error}</Text> : null}
          {!authPrompt && (loading ? <View style={styles.center}><ActivityIndicator color="#FF6B35" /></View> : comments.length === 0 ? <View style={styles.empty}><Text style={styles.emptyText}>No comments yet. Be the first!</Text></View> : <FlatList data={comments} keyExtractor={(item) => item.id} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list} renderItem={({ item }) => <View style={styles.commentRow}><View style={styles.avatar}>{item.avatar_url ? <Image source={{ uri: item.avatar_url }} style={styles.avatarImage} /> : <Text style={styles.avatarText}>{(item.username?.[0] || '?').toUpperCase()}</Text>}</View><View style={styles.commentBody}><View style={styles.meta}><Text style={styles.username}>{item.username || 'Vybe Go user'}</Text><Text style={styles.time}>{formatTime(item.created_at)}</Text></View><Text style={styles.commentText}>{item.text}</Text></View></View>} />)}
          {!authPrompt && <View style={styles.composer}><TextInput value={text} onChangeText={setText} placeholder="Add a comment..." placeholderTextColor="#8C879A" style={styles.input} multiline maxLength={500} returnKeyType="send" onSubmitEditing={sendComment} /><Pressable accessibilityRole="button" accessibilityLabel="Send comment" onPress={sendComment} disabled={!text.trim() || sending} style={[styles.send, (!text.trim() || sending) && styles.disabled]}><Text style={styles.sendText}>{sending ? '...' : 'Send'}</Text></Pressable></View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: { height: '78%', backgroundColor: '#111111', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#2A2A2A' },
  title: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#222', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#FFF', fontSize: 28, lineHeight: 30 },
  error: { color: '#FFB4B4', fontSize: 13, lineHeight: 18, paddingVertical: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#A0A0A0', fontSize: 14 },
  list: { paddingVertical: 12 },
  commentRow: { flexDirection: 'row', paddingVertical: 9 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginRight: 10 },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { color: '#000', fontWeight: '900' },
  commentBody: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  username: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  time: { color: '#777', fontSize: 11 },
  commentText: { color: '#DDD', fontSize: 14, lineHeight: 19, marginTop: 3 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: '#2A2A2A', paddingTop: 10 },
  input: { flex: 1, minHeight: 44, maxHeight: 100, borderRadius: 14, backgroundColor: '#1D1D1D', color: '#FFF', paddingHorizontal: 13, paddingVertical: 11, marginRight: 8 },
  send: { minHeight: 44, borderRadius: 14, backgroundColor: '#FF6B35', paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#000', fontWeight: '900' },
  disabled: { opacity: 0.45 },
  authPrompt: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  authTitle: { color: '#FFF', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  authSubtitle: { color: '#A0A0A0', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 10, marginBottom: 22 },
  authPrimary: { width: '100%', borderRadius: 14, backgroundColor: '#FF6B35', paddingVertical: 14, alignItems: 'center' },
  authPrimaryText: { color: '#000', fontWeight: '900' },
  authSecondary: { width: '100%', borderRadius: 14, borderWidth: 1, borderColor: '#FF2E88', paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  authSecondaryText: { color: '#FF2E88', fontWeight: '900' },
});
