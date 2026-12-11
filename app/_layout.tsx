import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import FlashRemitSplash from '../components/FlashRemitSplash';

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [introFinished, setIntroFinished] = useState(false);

  useEffect(() => {
    const introTimer = setTimeout(() => setIntroFinished(true), 2700);
    return () => clearTimeout(introTimer);
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSignedIn(Boolean(data.session));
        setReady(true);
      }
    }).catch(() => {
      if (mounted) setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setSignedIn(Boolean(session));
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!ready || !introFinished) return;
    const publicRoute = pathname === '/' || pathname === '/login' || pathname === '/register' || pathname === '/admin/login';
    if (!signedIn && !publicRoute) router.replace(pathname.startsWith('/admin') ? '/admin/login' : '/login');
    else if (signedIn && (pathname === '/login' || pathname === '/register')) router.replace('/dashboard');
  }, [ready, introFinished, signedIn, pathname, router]);

  if (!ready || !introFinished) return <FlashRemitSplash />;

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FFFFFF' }, animation: 'slide_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }} />;
}
