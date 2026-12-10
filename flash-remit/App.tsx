import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './lib/supabase';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const submit = async () => {
    if (!isSupabaseConfigured) {
      Alert.alert('Setup required', 'Add your Supabase publishable key to the .env file, then restart Expo.');
      return;
    }
    if (!email.trim() || password.length < 6) {
      Alert.alert('Check your details', 'Enter a valid email and a password with at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const result = isSignUp
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (isSignUp && !result.data.session) {
        Alert.alert('Check your email', 'Confirm your email address to finish creating your account.');
      }
    } catch (error) {
      Alert.alert('Unable to continue', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Sign out failed', error.message);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.logo}><Text style={styles.logoText}>F</Text></View>
          <Text style={styles.brand}>Flash Remit</Text>
          <Text style={styles.tagline}>Simple. Secure. Connected.</Text>

          {session ? (
            <View style={styles.panel}>
              <Text style={styles.heading}>You're signed in</Text>
              <Text style={styles.muted}>{session.user.email}</Text>
              <Text style={styles.note}>Your account is connected. Transfer features will be added after your supported send and receive countries are defined.</Text>
              <TouchableOpacity style={styles.button} onPress={signOut}>
                <Text style={styles.buttonText}>Sign out</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.panel}>
              <Text style={styles.heading}>{isSignUp ? 'Create your account' : 'Welcome back'}</Text>
              <Text style={styles.muted}>Sign in to continue to Flash Remit.</Text>
              {!isSupabaseConfigured && (
                <View style={styles.notice}>
                  <Text style={styles.noticeText}>Setup needed: add your Supabase publishable key to .env before using authentication.</Text>
                </View>
              )}
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor="#8A93A3"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
              />
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="At least 6 characters"
                placeholderTextColor="#8A93A3"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity style={styles.button} onPress={submit} disabled={loading}>
                {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{isSignUp ? 'Create account' : 'Sign in'}</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.switch} onPress={() => setIsSignUp(!isSignUp)}>
                <Text style={styles.switchText}>{isSignUp ? 'Already have an account? Sign in' : 'New to Flash Remit? Create an account'}</Text>
              </TouchableOpacity>
            </View>
          )}
          <Text style={styles.footer}>A development starter. No real-money transfers are enabled.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7FB' },
  flex: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 44, paddingBottom: 32 },
  logo: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#155EEF', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  logoText: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  brand: { fontSize: 30, fontWeight: '800', color: '#101828', textAlign: 'center' },
  tagline: { fontSize: 14, color: '#667085', textAlign: 'center', marginTop: 5, marginBottom: 30 },
  panel: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 22, shadowColor: '#101828', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  heading: { fontSize: 23, fontWeight: '750', color: '#101828', marginBottom: 6 },
  muted: { color: '#667085', fontSize: 14, marginBottom: 22 },
  label: { fontSize: 13, fontWeight: '650', color: '#344054', marginBottom: 7, marginTop: 12 },
  input: { height: 52, borderWidth: 1, borderColor: '#D0D5DD', borderRadius: 12, paddingHorizontal: 14, fontSize: 15, color: '#101828', backgroundColor: '#FFFFFF' },
  button: { height: 52, borderRadius: 12, backgroundColor: '#155EEF', alignItems: 'center', justifyContent: 'center', marginTop: 22 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  switch: { alignItems: 'center', marginTop: 18, paddingVertical: 5 },
  switchText: { color: '#155EEF', fontSize: 14, fontWeight: '600' },
  notice: { backgroundColor: '#FFF7E6', borderRadius: 10, padding: 12, marginBottom: 8 },
  noticeText: { color: '#8A4B08', fontSize: 13, lineHeight: 19 },
  note: { color: '#475467', fontSize: 14, lineHeight: 21, marginTop: 4 },
  footer: { color: '#98A2B3', textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 24, paddingHorizontal: 12 }
});
