import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import { supabase } from '../lib/supabase';

export default function ViboRecorder({ onUploaded }: { onUploaded: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const pickVideo = async () => {
    try {
      const [libraryPermission, cameraPermission, microphonePermission] = await Promise.all([
        ImagePicker.requestMediaLibraryPermissionsAsync(),
        Camera.requestCameraPermissionsAsync(),
        Camera.requestMicrophonePermissionsAsync(),
      ]);
      if (!libraryPermission.granted) { Alert.alert('Gallery access needed', 'Allow Vybe Go to choose a video to post your vibe.'); return; }
      if (!cameraPermission.granted || !microphonePermission.granted) {
        Alert.alert('Camera and microphone access needed', 'Allow camera and microphone access so Vybe Go can support video recording.');
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: true, videoMaxDuration: 15, quality: 0.5 });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const uri = result.assets[0].uri;
      if (!supabase) { onUploaded(uri); Alert.alert('Vibe ready', 'Supabase is not configured, so this demo keeps your selected video local.'); return; }
      setUploading(true);
      const fileName = `vibo_${Date.now()}.mp4`;
      const response = await fetch(uri);
      if (!response.ok) throw new Error('Could not read the selected video.');
      const arrayBuffer = await response.arrayBuffer();
      const { error } = await supabase.storage.from('vybego-video').upload(fileName, arrayBuffer, { contentType: 'video/mp4', upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from('vybego-video').getPublicUrl(fileName);
      if (!data?.publicUrl) throw new Error('Upload completed but no public video URL was returned.');
      onUploaded(data.publicUrl);
      Alert.alert('Uploaded!', 'Your vibe is now in the feed.');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Try again in a moment.';
      console.warn('Video selection/upload failed', e);
      Alert.alert('Upload failed', message);
    } finally {
      setUploading(false);
    }
  };
  return (
    <Pressable onPress={pickVideo} style={styles.button} disabled={uploading}>
      {uploading ? <ActivityIndicator color="#15131F" /> : <><View style={styles.plus}><Text style={styles.plusText}>+</Text></View><View><Text style={styles.buttonTitle}>Post your vibe</Text><Text style={styles.buttonSub}>Up to 15 seconds</Text></View></>}
    </Pressable>
  );
}
const styles = StyleSheet.create({ button: { height: 62, borderRadius: 20, backgroundColor: '#B7F34C', paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, shadowColor: '#B7F34C', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 5 }, plus: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#15131F', alignItems: 'center', justifyContent: 'center' }, plusText: { color: '#B7F34C', fontSize: 25, lineHeight: 27, fontWeight: '500' }, buttonTitle: { color: '#15131F', fontSize: 15, fontWeight: '900' }, buttonSub: { color: 'rgba(21,19,31,0.62)', fontSize: 11, fontWeight: '700', marginTop: 1 } });
