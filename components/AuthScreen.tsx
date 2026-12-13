import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { ensurePublicUser } from '../lib/publicUser';

type Mode = 'login' | 'signup';

export default function AuthScreen({ onAuthenticated, initialMode = 'login' }: { onAuthenticated: () => void; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setMode(initialMode); setError(''); setWarning(''); }, [initialMode]);

  const submit = async () => {
    setError('');
    setWarning('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) { setError('Enter a valid email address.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const requestedUsername = username.trim().toLowerCase();
        const fallbackUsername = normalizedEmail.split('@')[0];
        const accountUsername = requestedUsername || fallbackUsername;
        if (requestedUsername && !/^[a-zA-Z0-9_]{3,20}$/.test(requestedUsername)) { setError('Username must be 3–20 letters, numbers, or underscores.'); return; }
        if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
        if (requestedUsername) {
          const { data: existing, error: lookupError } = await supabase.from('profiles').select('id').eq('username', requestedUsername).maybeSingle();
          if (lookupError) console.warn('[signup] username lookup failed', lookupError);
          if (existing) { setError('That username is already taken.'); return; }
        }
        const { data, error: signUpError } = await supabase.auth.signUp({ email: normalizedEmail, password, options: { data: { username: accountUsername } } });
        if (signUpError) {
          console.error('[signup] auth.signUp failed', signUpError);
          const raw = signUpError.message || '';
          setError(signUpError.code === 'user_already_exists' || raw.toLowerCase().includes('already registered') || raw.toLowerCase().includes('already been registered') ? 'Email already used, try Login' : 'Could not create your account. Please check your connection and try again');
          return;
        }
        if (!data.user) { setError('Could not create your account. Please check your connection and try again'); return; }
        const publicUserResult = await ensurePublicUser(data.user, accountUsername);
        if (!publicUserResult.ok) setWarning('Account created. Your profile will finish setting up when you return online.');
        const { error: profileError } = await supabase.from('profiles').upsert({ id: data.user.id, username: accountUsername, email: normalizedEmail, avatar_url: '', created_at: new Date().toISOString() }, { onConflict: 'id' });
        if (profileError) { console.warn('[signup] profiles upsert failed', profileError); setWarning((current) => `${current ? `${current}\n` : ''}Your account was created, but profile setup will finish when you return online.`); }
        if (!data.session) { setError('Account created. Check your email to confirm it, then log in.'); setMode('login'); return; }
        onAuthenticated();
        return;
      }
      const { data, error: loginError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (loginError) {
        console.error('[login] signInWithPassword failed', loginError);
        setError('Couldn\'t log in. Please check your details and try again');
        return;
      }
      if (!data.user) { setError('Couldn\'t log in. Please check your details and try again'); return; }
      const publicUserResult = await ensurePublicUser(data.user, typeof data.user.user_metadata?.username === 'string' ? data.user.user_metadata.username : undefined);
      if (!publicUserResult.ok) setWarning('Logged in. Your profile will finish setting up when you return online.');
      onAuthenticated();
    } catch (err: unknown) {
      console.error(`[${mode}] unexpected error`, err);
      setError(mode === 'login' ? 'Couldn\'t log in. Please check your details and try again' : 'Could not create your account. Please check your connection and try again');
    } finally { setBusy(false); }
  };

  return <View style={styles.screen}><View style={styles.logo}><Text style={styles.logoText}>V</Text></View><Text style={styles.title}>{mode === 'login' ? 'Welcome back.' : 'Join the vibe.'}</Text><Text style={styles.subtitle}>{mode === 'login' ? 'Log in to continue to Vybe Go.' : 'Create your Vybe Go account.'}</Text><View style={styles.form}>{mode === 'signup' ? <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="Username (optional)" placeholderTextColor="#8C879A" style={styles.input} /> : null}<TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" placeholder="Email" placeholderTextColor="#8C879A" style={styles.input} /><TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" placeholderTextColor="#8C879A" style={styles.input} />{mode === 'signup' ? <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="Confirm password" placeholderTextColor="#8C879A" style={styles.input} /> : null}{error ? <Text style={styles.error}>{error}</Text> : null}{warning ? <Text style={styles.warning}>{warning}</Text> : null}<Pressable onPress={submit} disabled={busy} style={[styles.primary, busy && styles.disabled]}><Text style={styles.primaryText}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</Text></Pressable></View><Pressable onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setWarning(''); }} style={styles.switch}><Text style={styles.switchText}>{mode === 'login' ? 'No account? ' : 'Already have an account? '}<Text style={styles.switchAccent}>{mode === 'login' ? 'Sign Up' : 'Login'}</Text></Text></Pressable></View>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#000000', paddingHorizontal: 24, justifyContent: 'center' }, logo: { width: 62, height: 62, borderRadius: 19, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', transform: [{ rotate: '-8deg' }] }, logoText: { color: '#000000', fontSize: 43, fontWeight: '900', transform: [{ rotate: '8deg' }] }, title: { color: '#FFF', fontSize: 32, fontWeight: '900', textAlign: 'center', marginTop: 24 }, subtitle: { color: '#A0A0A0', fontSize: 14, textAlign: 'center', marginTop: 8 }, form: { marginTop: 28 }, input: { height: 54, borderRadius: 14, backgroundColor: '#111111', color: '#FFF', paddingHorizontal: 16, marginTop: 12, fontSize: 15 }, error: { color: '#FF8F8F', fontSize: 13, lineHeight: 19, marginTop: 12 }, warning: { color: '#FFD166', fontSize: 13, lineHeight: 19, marginTop: 12 }, primary: { height: 54, borderRadius: 14, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center', marginTop: 18 }, disabled: { opacity: 0.55 }, primaryText: { color: '#000000', fontSize: 15, fontWeight: '900' }, switch: { alignSelf: 'center', marginTop: 25, padding: 8 }, switchText: { color: '#A0A0A0', fontSize: 14 }, switchAccent: { color: '#FF6B35', fontWeight: '900' } });
