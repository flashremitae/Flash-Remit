
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { isSupabaseConfigured, supabase } from './lib/supabase';

type AuthMode = 'signin' | 'signup';

export default function App() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 850;

  const [mode, setMode] = useState<AuthMode>('signin');
  const [showAuth, setShowAuth] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [amount, setAmount] = useState('500');

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUserEmail(data.session?.user.email ?? null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserEmail(session?.user.email ?? null);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const openAuth = (selectedMode: AuthMode) => {
    setMode(selectedMode);
    setMessage('');
    setShowAuth(true);
  };

  const handleAuth = async () => {
    setMessage('');

    if (!isSupabaseConfigured) {
      setMessage(
        'Authentication is not configured yet. Add your Supabase publishable key to your app environment variables.'
      );
      return;
    }

    if (!email.trim() || !password) {
      setMessage('Please enter your email and password.');
      return;
    }

    if (password.length < 6) {
      setMessage('Your password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage('Your account has been created successfully.');
        } else {
          setMessage(
            'Account created. Please check your email for a confirmation link.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
        setMessage('You are signed in successfully.');
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Something went wrong.';
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(error.message);
    else setMessage('You have signed out.');
  };

  const scrollToAuth = () => {
    openAuth('signin');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* NAVIGATION */}
        <View style={styles.navOuter}>
          <View style={[styles.nav, { maxWidth: 1180 }]}>
            <Pressable
              style={styles.logoArea}
              onPress={() => setShowAuth(false)}
            >
              <View style={styles.logoIcon}>
                <Text style={styles.logoArrow}>F</Text>
              </View>
              <Text style={styles.logoText}>
                FLASH<Text style={styles.logoAccent}> REMIT</Text>
              </Text>
            </Pressable>

            {isDesktop && (
              <View style={styles.navLinks}>
                <Pressable onPress={() => setShowAuth(false)}>
                  <Text style={styles.navLinkActive}>Home</Text>
                </Pressable>
                <Pressable onPress={scrollToAuth}>
                  <Text style={styles.navLink}>Send Money</Text>
                </Pressable>
                <Pressable onPress={() => setMessage('Exchange rates will be displayed when a transfer partner is connected.')}>
                  <Text style={styles.navLink}>Exchange Rates</Text>
                </Pressable>
                <Pressable onPress={() => setMessage('Flash Remit is designed to make international transfers simple and convenient.')}>
                  <Text style={styles.navLink}>About</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.navActions}>
              {userEmail ? (
                <Pressable style={styles.outlineButton} onPress={handleSignOut}>
                  <Text style={styles.outlineButtonText}>Sign Out</Text>
                </Pressable>
              ) : (
                <>
                  <Pressable
                    onPress={() => openAuth('signin')}
                    style={styles.loginButton}
                  >
                    <Text style={styles.loginText}>Log in</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => openAuth('signup')}
                    style={styles.smallPrimaryButton}
                  >
                    <Text style={styles.smallPrimaryText}>Get Started</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </View>

        {/* HERO */}
        <View style={styles.heroBackground}>
          <View style={[styles.hero, { maxWidth: 1180 }]}>
            <View style={[styles.heroContent, !isDesktop && { width: '100%' }]}>
              <View style={styles.eyebrow}>
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrowText}>
                  INTERNATIONAL MONEY TRANSFERS
                </Text>
              </View>

              <Text style={styles.heroTitle}>
                Your money.{'\n'}
                <Text style={styles.heroBlue}>Across borders.</Text>
                {'\n'}Made simple.
              </Text>

              <Text style={styles.heroDescription}>
                A simpler way to manage international money transfers.
                Experience a clear, convenient journey from start to finish.
              </Text>

              <View style={styles.heroButtons}>
                <Pressable
                  style={styles.primaryButton}
                  onPress={() => openAuth('signup')}
                >
                  <Text style={styles.primaryButtonText}>
                    Create an account  →
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => openAuth('signin')}
                >
                  <Text style={styles.secondaryButtonText}>I have an account</Text>
                </Pressable>
              </View>

              <View style={styles.heroNote}>
                <Text style={styles.heroNoteText}>
                  Simple account access. Clear transfer information.
                </Text>
              </View>
            </View>

            {/* TRANSFER PREVIEW */}
            <View style={styles.previewColumn}>
              <View style={styles.transferCard}>
                <View style={styles.cardTopRow}>
                  <View>
                    <Text style={styles.cardEyebrow}>TRANSFER PREVIEW</Text>
                    <Text style={styles.cardTitle}>Plan your transfer</Text>
                  </View>
                  <View style={styles.cardIcon}>
                    <Text style={styles.cardIconText}>↗</Text>
                  </View>
                </View>

                <Text style={styles.inputLabel}>YOU SEND</Text>
                <View style={styles.amountBox}>
                  <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                    style={styles.amountInput}
                    placeholder="500"
                    placeholderTextColor="#A0A9B8"
                  />
                  <View style={styles.currencyPill}>
                    <Text style={styles.currencyText}>AED</Text>
                    <Text style={styles.currencyArrow}>⌄</Text>
                  </View>
                </View>

                <View style={styles.transferDivider}>
                  <View style={styles.dividerLine} />
                  <View style={styles.transferIcon}>
                    <Text style={styles.transferIconText}>↓</Text>
                  </View>
                  <View style={styles.dividerLine} />
                </View>

                <Text style={styles.inputLabel}>RECIPIENT GETS</Text>
                <View style={styles.recipientBox}>
                  <View>
                    <Text style={styles.recipientPlaceholder}>
                      Final amount shown after a live quote
                    </Text>
                    <Text style={styles.recipientCurrency}>
                      Currency depends on destination
                    </Text>
                  </View>
                </View>

                <View style={styles.quoteNotice}>
                  <Text style={styles.noticeIcon}>ⓘ</Text>
                  <Text style={styles.quoteNoticeText}>
                    Live exchange rates, fees and payout options will be
                    available after transfer partner integration.
                  </Text>
                </View>

                <Pressable
                  style={styles.cardButton}
                  onPress={() => openAuth('signup')}
                >
                  <Text style={styles.cardButtonText}>Get started →</Text>
                </Pressable>

                <Text style={styles.cardDisclaimer}>
                  Preview only. No money is transferred on this screen.
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* TRUST STRIP */}
        <View style={styles.trustStrip}>
          <View style={[styles.trustInner, { maxWidth: 1180 }]}>
            <View style={styles.trustItem}>
              <Text style={styles.trustSymbol}>01</Text>
              <Text style={styles.trustText}>Simple account setup</Text>
            </View>
            <View style={styles.trustItem}>
              <Text style={styles.trustSymbol}>02</Text>
              <Text style={styles.trustText}>Clear transfer information</Text>
            </View>
            <View style={styles.trustItem}>
              <Text style={styles.trustSymbol}>03</Text>
              <Text style={styles.trustText}>Designed for convenience</Text>
            </View>
          </View>
        </View>

        {/* FEATURES */}
        <View style={styles.featuresSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionEyebrow}>WHY FLASH REMIT</Text>
            <Text style={styles.sectionTitle}>
              Moving money should feel simple.
            </Text>
            <Text style={styles.sectionDescription}>
              A straightforward experience designed around the things that
              matter when sending money internationally.
            </Text>
          </View>

          <View style={[styles.featureGrid, { maxWidth: 1180 }]}>
            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureIconText}>↗</Text>
              </View>
              <Text style={styles.featureTitle}>Easy to use</Text>
              <Text style={styles.featureDescription}>
                A clean and simple experience to help you navigate your
                transfer journey.
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureIconText}>◎</Text>
              </View>
              <Text style={styles.featureTitle}>Clear information</Text>
              <Text style={styles.featureDescription}>
                See important transfer details before proceeding with a
                supported transfer.
              </Text>
            </View>

            <View style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureIconText}>◇</Text>
              </View>
              <Text style={styles.featureTitle}>Built to grow</Text>
              <Text style={styles.featureDescription}>
                Designed to support additional currencies and payout
                destinations as integrations become available.
              </Text>
            </View>
          </View>
        </View>

        {/* AUTH SECTION */}
        {showAuth && (
          <View style={styles.authSection}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <View style={styles.authCard}>
                <Pressable
                  style={styles.closeAuth}
                  onPress={() => setShowAuth(false)}
                >
                  <Text style={styles.closeAuthText}>✕</Text>
                </Pressable>

                <View style={styles.authLogo}>
                  <Text style={styles.authLogoText}>F</Text>
                </View>

                <Text style={styles.authTitle}>
                  {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                </Text>

                <Text style={styles.authSubtitle}>
                  {mode === 'signin'
                    ? 'Sign in to continue to Flash Remit.'
                    : 'Join Flash Remit and get started.'}
                </Text>

                {mode === 'signup' && (
                  <>
                    <Text style={styles.formLabel}>FULL NAME</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="Enter your full name"
                      placeholderTextColor="#98A2B3"
                      value={fullName}
                      onChangeText={setFullName}
                      autoCapitalize="words"
                    />
                  </>
                )}

                <Text style={styles.formLabel}>EMAIL ADDRESS</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="you@example.com"
                  placeholderTextColor="#98A2B3"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Text style={styles.formLabel}>PASSWORD</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="At least 6 characters"
                  placeholderTextColor="#98A2B3"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />

                {message ? (
                  <View style={styles.messageBox}>
                    <Text style={styles.messageText}>{message}</Text>
                  </View>
                ) : null}

                <Pressable
                  style={[
                    styles.authSubmit,
                    loading && styles.disabledButton,
                  ]}
                  onPress={handleAuth}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.authSubmitText}>
                      {mode === 'signin' ? 'Sign In' : 'Create Account'}
                    </Text>
                  )}
                </Pressable>

                <View style={styles.authSwitch}>
                  <Text style={styles.authSwitchText}>
                    {mode === 'signin'
                      ? "Don't have an account? "
                      : 'Already have an account? '}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setMode(mode === 'signin' ? 'signup' : 'signin');
                      setMessage('');
                    }}
                  >
                    <Text style={styles.authSwitchLink}>
                      {mode === 'signin' ? 'Sign up' : 'Log in'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        )}

        {/* SIGNED IN STATUS */}
        {userEmail && (
          <View style={styles.signedInBar}>
            <Text style={styles.signedInText}>
              Signed in as {userEmail}
            </Text>
          </View>
        )}

        {/* BOTTOM CTA */}
        <View style={styles.bottomCta}>
          <Text style={styles.bottomCtaEyebrow}>YOUR NEXT STEP STARTS HERE</Text>
          <Text style={styles.bottomCtaTitle}>
            Make your next move with Flash Remit.
          </Text>
          <Text style={styles.bottomCtaDescription}>
            Create your account and get ready for a simpler transfer
            experience.
          </Text>
          <Pressable
            style={styles.bottomCtaButton}
            onPress={() => openAuth('signup')}
          >
            <Text style={styles.bottomCtaButtonText}>Get Started →</Text>
          </Pressable>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <View style={styles.footerTop}>
            <View style={styles.footerBrand}>
              <Text style={styles.footerLogo}>
                FLASH<Text style={styles.logoAccent}> REMIT</Text>
              </Text>
              <Text style={styles.footerDescription}>
                A simpler way to think about international money transfers.
              </Text>
            </View>

            <View style={styles.footerLinks}>
              <Pressable onPress={() => openAuth('signin')}>
                <Text style={styles.footerLink}>Sign In</Text>
              </Pressable>
              <Pressable onPress={() => openAuth('signup')}>
                <Text style={styles.footerLink}>Create Account</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.footerDivider} />

          <Text style={styles.footerLegal}>
            © {new Date().getFullYear()} Flash Remit. All rights reserved.
          </Text>
          <Text style={styles.footerDisclaimer}>
            Transfer services, exchange rates and payout availability are
            subject to partner availability, applicable laws and regulatory
            requirements. This website preview does not execute transfers.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
  },
  navOuter: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
  },
  nav: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 24,
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  logoArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#1455E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoArrow: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '900',
  },
  logoText: {
    color: '#101B35',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  logoAccent: {
    color: '#1455E8',
  },
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 30,
  },
  navLink: {
    color: '#647084',
    fontSize: 14,
    fontWeight: '600',
  },
  navLinkActive: {
    color: '#1455E8',
    fontSize: 14,
    fontWeight: '800',
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  loginButton: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  loginText: {
    color: '#17233D',
    fontWeight: '700',
    fontSize: 14,
  },
  smallPrimaryButton: {
    backgroundColor: '#1455E8',
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 19,
  },
  smallPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: '#DCE3EE',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  outlineButtonText: {
    color: '#17233D',
    fontWeight: '700',
  },
  heroBackground: {
    backgroundColor: '#F5F8FF',
    paddingHorizontal: 24,
    paddingVertical: 75,
  },
  hero: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 45,
  },
  heroContent: {
    flex: 1,
    minWidth: 290,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 24,
  },
  eyebrowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1455E8',
  },
  eyebrowText: {
    color: '#1455E8',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: '#101B35',
    fontSize: 54,
    lineHeight: 62,
    fontWeight: '900',
    letterSpacing: -2.5,
  },
  heroBlue: {
    color: '#1455E8',
  },
  heroDescription: {
    color: '#647084',
    fontSize: 16,
    lineHeight: 27,
    marginTop: 22,
    maxWidth: 480,
  },
  heroButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 30,
  },
  primaryButton: {
    backgroundColor: '#1455E8',
    paddingHorizontal: 23,
    paddingVertical: 17,
    borderRadius: 11,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4F1',
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 17,
    borderRadius: 11,
  },
  secondaryButtonText: {
    color: '#17233D',
    fontWeight: '700',
    fontSize: 14,
  },
  heroNote: {
    marginTop: 25,
  },
  heroNoteText: {
    color: '#7B8799',
    fontSize: 12,
  },
  previewColumn: {
    flex: 1,
    minWidth: 290,
    maxWidth: 440,
    width: '100%',
  },
  transferCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 25,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    shadowColor: '#13264B',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.08,
    shadowRadius: 25,
    elevation: 5,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 27,
  },
  cardEyebrow: {
    color: '#8490A3',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  cardTitle: {
    color: '#14213D',
    fontSize: 21,
    fontWeight: '900',
    marginTop: 6,
  },
  cardIcon: {
    width: 42,
    height: 42,
    backgroundColor: '#EAF0FF',
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconText: {
    color: '#1455E8',
    fontSize: 24,
    fontWeight: '800',
  },
  inputLabel: {
    color: '#778397',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F7F9FC',
    borderWidth: 1,
    borderColor: '#E8EDF4',
    borderRadius: 12,
    paddingHorizontal: 15,
    minHeight: 67,
  },
  amountInput: {
    flex: 1,
    color: '#14213D',
    fontSize: 25,
    fontWeight: '900',
    paddingVertical: 12,
  },
  currencyPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EAF2',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    gap: 9,
  },
  currencyText: {
    color: '#17233D',
    fontSize: 13,
    fontWeight: '900',
  },
  currencyArrow: {
    color: '#7A8699',
    fontSize: 13,
  },
  transferDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 17,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E9EDF3',
  },
  transferIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transferIconText: {
    color: '#1455E8',
    fontSize: 17,
    fontWeight: '900',
  },
  recipientBox: {
    backgroundColor: '#F7F9FC',
    borderWidth: 1,
    borderColor: '#E8EDF4',
    borderRadius: 12,
    padding: 16,
    minHeight: 68,
    justifyContent: 'center',
  },
  recipientPlaceholder: {
    color: '#35435C',
    fontWeight: '700',
    fontSize: 13,
  },
  recipientCurrency: {
    color: '#8994A5',
    fontSize: 11,
    marginTop: 5,
  },
  quoteNotice: {
    flexDirection: 'row',
    gap: 9,
    backgroundColor: '#F0F5FF',
    padding: 12,
    borderRadius: 10,
    marginTop: 17,
  },
  noticeIcon: {
    color: '#1455E8',
    fontSize: 15,
  },
  quoteNoticeText: {
    flex: 1,
    color: '#53637E',
    fontSize: 11,
    lineHeight: 17,
  },
  cardButton: {
    backgroundColor: '#1455E8',
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 10,
    marginTop: 19,
  },
  cardButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  cardDisclaimer: {
    color: '#9AA3B1',
    textAlign: 'center',
    fontSize: 10,
    marginTop: 12,
  },
  trustStrip: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F5',
    paddingHorizontal: 24,
    paddingVertical: 27,
  },
  trustInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: 18,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  trustSymbol: {
    color: '#1455E8',
    fontWeight: '900',
    fontSize: 13,
  },
  trustText: {
    color: '#47546A',
    fontSize: 12,
    fontWeight: '700',
  },
  featuresSection: {
    paddingHorizontal: 24,
    paddingVertical: 85,
    backgroundColor: '#FFFFFF',
  },
  sectionHeader: {
    alignItems: 'center',
    marginBottom: 42,
  },
  sectionEyebrow: {
    color: '#1455E8',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.6,
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#14213D',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1.2,
    textAlign: 'center',
  },
  sectionDescription: {
    color: '#748096',
    fontSize: 14,
    lineHeight: 23,
    maxWidth: 540,
    textAlign: 'center',
    marginTop: 14,
  },
  featureGrid: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },
  featureCard: {
    flex: 1,
    minWidth: 230,
    backgroundColor: '#F8FAFE',
    borderColor: '#EDF1F7',
    borderWidth: 1,
    borderRadius: 17,
    padding: 25,
  },
  featureIcon: {
    width: 46,
    height: 46,
    backgroundColor: '#EAF0FF',
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 21,
  },
  featureIconText: {
    color: '#1455E8',
    fontSize: 25,
    fontWeight: '800',
  },
  featureTitle: {
    color: '#17233D',
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 10,
  },
  featureDescription: {
    color: '#748096',
    fontSize: 13,
    lineHeight: 22,
  },
  authSection: {
    backgroundColor: '#F4F7FC',
    paddingHorizontal: 20,
    paddingVertical: 55,
    alignItems: 'center',
  },
  authCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    shadowColor: '#10234A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 20,
    elevation: 4,
  },
  closeAuth: {
    alignSelf: 'flex-end',
    padding: 5,
  },
  closeAuthText: {
    color: '#7A8799',
    fontSize: 18,
  },
  authLogo: {
    width: 46,
    height: 46,
    backgroundColor: '#1455E8',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  authLogoText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 25,
  },
  authTitle: {
    color: '#14213D',
    fontSize: 27,
    fontWeight: '900',
  },
  authSubtitle: {
    color: '#7B8799',
    fontSize: 13,
    marginTop: 9,
    marginBottom: 27,
    lineHeight: 20,
  },
  formLabel: {
    color: '#536078',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 9,
    marginTop: 15,
  },
  formInput: {
    height: 51,
    borderWidth: 1,
    borderColor: '#DFE5EE',
    backgroundColor: '#FBFCFE',
    borderRadius: 9,
    paddingHorizontal: 14,
    color: '#17233D',
    fontSize: 14,
  },
  messageBox: {
    backgroundColor: '#EFF5FF',
    borderRadius: 9,
    padding: 12,
    marginTop: 17,
  },
  messageText: {
    color: '#244A8F',
    fontSize: 12,
    lineHeight: 18,
  },
  authSubmit: {
    height: 52,
    borderRadius: 10,
    backgroundColor: '#1455E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 23,
  },
  disabledButton: {
    opacity: 0.65,
  },
  authSubmitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  authSwitch: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },
  authSwitchText: {
    color: '#7B8799',
    fontSize: 12,
  },
  authSwitchLink: {
    color: '#1455E8',
    fontSize: 12,
    fontWeight: '900',
  },
  signedInBar: {
    backgroundColor: '#EFF5FF',
    padding: 15,
    alignItems: 'center',
  },
  signedInText: {
    color: '#244A8F',
    fontSize: 13,
    fontWeight: '700',
  },
  bottomCta: {
    backgroundColor: '#102044',
    paddingHorizontal: 24,
    paddingVertical: 72,
    alignItems: 'center',
  },
  bottomCtaEyebrow: {
    color: '#91B2FF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  bottomCtaTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    textAlign: 'center',
    maxWidth: 650,
    marginTop: 16,
  },
  bottomCtaDescription: {
    color: '#C0CBE0',
    fontSize: 14,
    lineHeight: 23,
    textAlign: 'center',
    maxWidth: 500,
    marginTop: 14,
  },
  bottomCtaButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 25,
    paddingVertical: 16,
    borderRadius: 10,
    marginTop: 27,
  },
  bottomCtaButtonText: {
    color: '#1455E8',
    fontWeight: '900',
    fontSize: 14,
  },
  footer: {
    backgroundColor: '#0B1730',
    paddingHorizontal: 25,
    paddingTop: 45,
    paddingBottom: 30,
  },
  footerTop: {
    maxWidth: 1180,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 25,
  },
  footerBrand: {
    maxWidth: 320,
  },
  footerLogo: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
  },
  footerDescription: {
    color: '#A5B1C6',
    fontSize: 12,
    lineHeight: 20,
    marginTop: 13,
  },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 22,
    alignItems: 'center',
  },
  footerLink: {
    color: '#D6DEED',
    fontSize: 12,
    fontWeight: '700',
  },
  footerDivider: {
    height: 1,
    backgroundColor: '#263653',
    marginTop: 35,
    marginBottom: 22,
  },
  footerLegal: {
    color: '#A5B1C6',
    fontSize: 11,
    textAlign: 'center',
  },
  footerDisclaimer: {
    color: '#77869F',
    fontSize: 10,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 760,
    alignSelf: 'center',
    marginTop: 12,
  },
});
