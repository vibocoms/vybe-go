import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../lib/supabase';

type Mode = 'login' | 'signup';

export default function AuthScreen({ onAuthenticated, initialMode = 'login' }: { onAuthenticated: () => void; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setMode(initialMode); setError(''); }, [initialMode]);

  const submit = async () => {
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) { setError('Enter a valid email address.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (mode === 'signup') {
      const normalizedUsername = username.trim().toLowerCase();
      if (!/^[a-zA-Z0-9_]{3,20}$/.test(normalizedUsername)) { setError('Username must be 3–20 letters, numbers, or underscores.'); return; }
      if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
      setBusy(true);
      try {
        const { data: existing, error: lookupError } = await supabase.from('profiles').select('id').eq('username', normalizedUsername).maybeSingle();
        if (lookupError) throw lookupError;
        if (existing) { setError('That username is already taken.'); return; }
        const { data, error: signUpError } = await supabase.auth.signUp({ email: normalizedEmail, password, options: { data: { username: normalizedUsername } } });
        if (signUpError) throw signUpError;
        if (!data.user) throw new Error('Account could not be created.');
        const { error: userRowError } = await supabase.from('users').insert({ id: data.user.id, username: normalizedUsername });
        if (userRowError) throw userRowError;
        const { error: profileError } = await supabase.from('profiles').insert({ id: data.user.id, username: normalizedUsername, email: normalizedEmail, avatar_url: '', created_at: new Date().toISOString() });
        if (profileError) {
          await supabase.auth.signOut();
          throw profileError;
        }
        if (!data.session) { setError('Account created. Check your email to confirm it, then log in.'); setMode('login'); return; }
        onAuthenticated();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not create your account.';
        setError(message.toLowerCase().includes('already registered') ? 'That email is already in use.' : message);
      } finally { setBusy(false); }
      return;
    }
    setBusy(true);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (loginError) throw loginError;
      onAuthenticated();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not log in.';
      setError(message.toLowerCase().includes('invalid login credentials') ? 'Email or password is incorrect.' : message);
    } finally { setBusy(false); }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.logo}><Text style={styles.logoText}>V</Text></View>
      <Text style={styles.title}>{mode === 'login' ? 'Welcome back.' : 'Join the vibe.'}</Text>
      <Text style={styles.subtitle}>{mode === 'login' ? 'Log in to continue to Vybe Go.' : 'Create your Vybe Go account.'}</Text>
      <View style={styles.form}>
        {mode === 'signup' ? <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="Username" placeholderTextColor="#8C879A" style={styles.input} /> : null}
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" placeholder="Email" placeholderTextColor="#8C879A" style={styles.input} />
        <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" placeholderTextColor="#8C879A" style={styles.input} />
        {mode === 'signup' ? <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="Confirm password" placeholderTextColor="#8C879A" style={styles.input} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable onPress={submit} disabled={busy} style={[styles.primary, busy && styles.disabled]}><Text style={styles.primaryText}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</Text></Pressable>
      </View>
      <Pressable onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }} style={styles.switch}><Text style={styles.switchText}>{mode === 'login' ? 'No account? ' : 'Already have an account? '}<Text style={styles.switchAccent}>{mode === 'login' ? 'Sign Up' : 'Login'}</Text></Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000', paddingHorizontal: 24, justifyContent: 'center' },
  logo: { width: 62, height: 62, borderRadius: 19, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', transform: [{ rotate: '-8deg' }] },
  logoText: { color: '#000000', fontSize: 43, fontWeight: '900', transform: [{ rotate: '8deg' }] },
  title: { color: '#FFF', fontSize: 32, fontWeight: '900', textAlign: 'center', marginTop: 24 },
  subtitle: { color: '#A0A0A0', fontSize: 14, textAlign: 'center', marginTop: 8 },
  form: { marginTop: 28 },
  input: { height: 54, borderRadius: 14, backgroundColor: '#111111', color: '#FFF', paddingHorizontal: 16, marginTop: 12, fontSize: 15 },
  error: { color: '#FF8F8F', fontSize: 13, lineHeight: 19, marginTop: 12 },
  primary: { height: 54, borderRadius: 14, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  disabled: { opacity: 0.55 },
  primaryText: { color: '#000000', fontSize: 15, fontWeight: '900' },
  switch: { alignSelf: 'center', marginTop: 25, padding: 8 },
  switchText: { color: '#A0A0A0', fontSize: 14 },
  switchAccent: { color: '#FF6B35', fontWeight: '900' },
});
