import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { registerCustomerPushToken, unregisterCustomerPushToken } from '../lib/pushNotifications';
import { Stack, usePathname, useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import FlashRemitSplash from '../components/FlashRemitSplash';

const WEB_SESSION_STARTED_AT = 'flash_remit_web_session_started_at';
const WEB_SESSION_MAX_AGE = 24 * 60 * 60 * 1000;

function isSessionWithinWebLimit(session: unknown) {
  if (!session) return false;
  if (Platform.OS !== 'web' || typeof window === 'undefined') return true;

  const stored = Number(window.localStorage.getItem(WEB_SESSION_STARTED_AT));
  if (!stored || !Number.isFinite(stored)) {
    window.localStorage.setItem(WEB_SESSION_STARTED_AT, String(Date.now()));
    return true;
  }
  if (Date.now() - stored >= WEB_SESSION_MAX_AGE) {
    window.localStorage.removeItem(WEB_SESSION_STARTED_AT);
    Promise.resolve().then(() => supabase.auth.signOut({ scope: 'local' }));
    return false;
  }
  return true;
}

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
        setSignedIn(isSessionWithinWebLimit(data.session));
        setReady(true);
      }
    }).catch(() => {
      if (mounted) setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (event === 'SIGNED_IN') {
          window.localStorage.setItem(WEB_SESSION_STARTED_AT, String(Date.now()));
        } else if (event === 'SIGNED_OUT') {
          window.localStorage.removeItem(WEB_SESSION_STARTED_AT);
        }
      }
      setSignedIn(isSessionWithinWebLimit(session));
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!signedIn || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const started = Number(window.localStorage.getItem(WEB_SESSION_STARTED_AT));
    const remaining = Math.max(0, WEB_SESSION_MAX_AGE - (Date.now() - started));
    const timer = setTimeout(() => {
      window.localStorage.removeItem(WEB_SESSION_STARTED_AT);
      supabase.auth.signOut({ scope: 'local' });
    }, remaining);
    return () => clearTimeout(timer);
  }, [signedIn]);

  useEffect(() => {
    if (!signedIn || Platform.OS === 'web' || Constants.expoConfig?.extra?.appVariant === 'admin') return;
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) registerCustomerPushToken(data.user.id).catch((error) => console.warn('Push registration failed:', error));
    });
    const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      const target = response.notification.request.content.data?.route;
      if (typeof target === 'string' && target.startsWith('/')) router.push(target as never);
    });
    return () => { active = false; responseListener.remove(); };
  }, [signedIn, router]);

  useEffect(() => {
    if (!ready || !introFinished) return;
    const isNative = Platform.OS !== 'web';
    const appVariant = Constants.expoConfig?.extra?.appVariant || 'customer';
    const isAdminRoute = pathname.startsWith('/admin');
    if (isNative && appVariant === 'admin' && !isAdminRoute) router.replace('/admin/login');
    else if (isNative && appVariant === 'customer' && isAdminRoute) router.replace('/login');
    else {
      const publicRoute = pathname === '/' || pathname === '/login' || pathname === '/register' || pathname === '/admin/login';
      if (!signedIn && !publicRoute) router.replace(pathname.startsWith('/admin') ? '/admin/login' : '/login');
      else if (signedIn && (pathname === '/login' || pathname === '/register')) router.replace('/dashboard');
    }
  }, [ready, introFinished, signedIn, pathname, router]);

  if (!ready || !introFinished) return <FlashRemitSplash />;

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FFFFFF' }, animation: 'slide_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }} />;
}
