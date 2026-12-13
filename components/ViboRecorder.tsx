import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { ensurePublicUser } from '../lib/publicUser';

export default function ViboRecorder({ user, isAuthenticated, onRequireAuth, onUploaded }: { user: User | null; isAuthenticated: boolean; onRequireAuth: () => void; onUploaded: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const pickVideo = async () => {
    if (!isAuthenticated) { onRequireAuth(); return; }
    try {
      const [libraryPermission, cameraPermission, microphonePermission] = await Promise.all([
        ImagePicker.requestMediaLibraryPermissionsAsync(),
        Camera.requestCameraPermissionsAsync(),
        Camera.requestMicrophonePermissionsAsync(),
      ]);
      if (!libraryPermission.granted) { Alert.alert('Gallery access needed', 'Allow Vybe Go to choose a video to post your vibe.'); return; }
      if (!cameraPermission.granted || !microphonePermission.granted) Alert.alert('Camera and microphone access needed', 'Allow camera and microphone access so Vybe Go can support video recording.');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: true, videoMaxDuration: 15, quality: 0.5 });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const uri = result.assets[0].uri;
      setUploading(true);
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      const currentUser = authData.user ?? user;
      if (!currentUser) throw new Error('Your session expired. Please log in again before posting.');
      const publicUserResult = await ensurePublicUser(currentUser, typeof currentUser.user_metadata?.username === 'string' ? currentUser.user_metadata.username : undefined);
      if (!publicUserResult.ok) console.warn('[upload] public.users upsert warning', publicUserResult.error);
      const response = await fetch(uri);
      if (!response.ok) throw new Error(`Could not read the selected video (HTTP ${response.status}).`);
      const arrayBuffer = await response.arrayBuffer();
      console.log('[upload] selected video', { userId: currentUser.id, uri, sizeBytes: arrayBuffer.byteLength });
      const fileName = `vibo_${Date.now()}.mp4`;
      const uploadResult = await supabase.storage.from('vybego-video').upload(fileName, arrayBuffer, { contentType: 'video/mp4', upsert: false });
      console.log('[upload] storage result', { fileName, error: uploadResult.error });
      if (uploadResult.error) throw uploadResult.error;
      const { data: urlData } = supabase.storage.from('vybego-video').getPublicUrl(fileName);
      const videoUrl = urlData?.publicUrl;
      console.log('[upload] public URL', { videoUrl });
      if (!videoUrl) throw new Error('Upload completed but no public video URL was returned.');
      const payload = { user_id: currentUser.id, video_url: videoUrl, caption: '' };
      console.log('[upload] videos insert payload', payload);
      const insertResult = await supabase.from('videos').insert(payload);
      console.log('[upload] videos insert result', { data: insertResult.data, error: insertResult.error });
      if (insertResult.error) throw insertResult.error;
      onUploaded(videoUrl);
      Alert.alert('Uploaded!', 'Your vibe is now in the feed.');
    } catch (e: unknown) {
      console.error('[upload] failed', e);
      Alert.alert('Upload failed', 'Please check your connection and try again');
    } finally { setUploading(false); }
  };
  return <Pressable onPress={pickVideo} style={styles.button} disabled={uploading}>{uploading ? <ActivityIndicator color="#000000" /> : <><View style={styles.plus}><Text style={styles.plusText}>+</Text></View><View><Text style={styles.buttonTitle}>Post your vibe</Text><Text style={styles.buttonSub}>Up to 15 seconds</Text></View></>}</Pressable>;
}
const styles = StyleSheet.create({ button: { height: 62, borderRadius: 20, backgroundColor: '#FF6B35', paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, shadowColor: '#FF6B35', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 5 }, plus: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' }, plusText: { color: '#FF6B35', fontSize: 25, lineHeight: 27, fontWeight: '500' }, buttonTitle: { color: '#000000', fontSize: 15, fontWeight: '900' }, buttonSub: { color: 'rgba(0,0,0,0.62)', fontSize: 11, fontWeight: '700', marginTop: 1 } });
