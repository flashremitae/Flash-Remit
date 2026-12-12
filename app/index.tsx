import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View, Pressable, TextInput, useWindowDimensions, Animated, Linking, Platform, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const routes = [
  { code: 'INR', country: 'India', flag: '🇮🇳', note: 'Popular route' },
  { code: 'PKR', country: 'Pakistan', flag: '🇵🇰', note: 'Popular route' },
  { code: 'NPR', country: 'Nepal', flag: '🇳🇵', note: 'Popular route' },
  { code: 'CNY', country: 'China', flag: '🇨🇳', note: 'Asia Pacific' },
  { code: 'BDT', country: 'Bangladesh', flag: '🇧🇩', note: 'Asia Pacific' },
  { code: 'LKR', country: 'Sri Lanka', flag: '🇱🇰', note: 'Asia Pacific' },
  { code: 'VND', country: 'Vietnam', flag: '🇻🇳', note: 'Asia Pacific' },
  { code: 'THB', country: 'Thailand', flag: '🇹🇭', note: 'Asia Pacific' },
  { code: 'MYR', country: 'Malaysia', flag: '🇲🇾', note: 'Asia Pacific' },
  { code: 'SGD', country: 'Singapore', flag: '🇸🇬', note: 'Asia Pacific' },
  { code: 'EUR', country: 'Euro destinations', flag: '🇪🇺', note: 'Europe' },
  { code: 'GBP', country: 'United Kingdom', flag: '🇬🇧', note: 'Europe' },
  { code: 'USD', country: 'United States', flag: '🇺🇸', note: 'North America' },
  { code: 'CAD', country: 'Canada', flag: '🇨🇦', note: 'North America' },
  { code: 'AUD', country: 'Australia', flag: '🇦🇺', note: 'Asia Pacific' },
  { code: 'EGP', country: 'Egypt', flag: '🇪🇬', note: 'Additional route' },
  { code: 'ZAR', country: 'South Africa', flag: '🇿🇦', note: 'Additional route' },
];

function NativeWelcome() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) router.replace('/dashboard');
      else setChecking(false);
    }).catch(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, [router]);

  if (checking) {
    return <SafeAreaView style={nativeStyles.loading}><ActivityIndicator size="large" color="#D7A94B" /></SafeAreaView>;
  }

  return <SafeAreaView style={nativeStyles.page}>
    <View style={nativeStyles.top}>
      <View style={nativeStyles.logoMark}><Text style={nativeStyles.logoBolt}>↗</Text></View>
      <Text style={nativeStyles.logo}>FLASH <Text style={nativeStyles.logoGold}>REMIT</Text></Text>
      <Text style={nativeStyles.origin}>UAE  ·  INTERNATIONAL MONEY TRANSFERS</Text>
    </View>
    <View style={nativeStyles.hero}>
      <View style={nativeStyles.orbitOuter}><View style={nativeStyles.orbitInner}><Text style={nativeStyles.globe}>◎</Text><View style={nativeStyles.globeDot} /></View></View>
      <Text style={nativeStyles.title}>Your money.{ '\n' }Your world.</Text>
      <Text style={nativeStyles.subtitle}>A simpler way to manage international money transfers from the UAE.</Text>
    </View>
    <View style={nativeStyles.features}>
      <View style={nativeStyles.feature}><Text style={nativeStyles.featureIcon}>↗</Text><View style={nativeStyles.featureCopy}><Text style={nativeStyles.featureTitle}>Send with confidence</Text><Text style={nativeStyles.featureDesc}>Prepare transfers to supported destinations.</Text></View></View>
      <View style={nativeStyles.feature}><Text style={nativeStyles.featureIcon}>◈</Text><View style={nativeStyles.featureCopy}><Text style={nativeStyles.featureTitle}>Track your activity</Text><Text style={nativeStyles.featureDesc}>Review requests and account updates in one place.</Text></View></View>
      <View style={nativeStyles.feature}><Text style={nativeStyles.featureIcon}>⌑</Text><View style={nativeStyles.featureCopy}><Text style={nativeStyles.featureTitle}>Support when you need it</Text><Text style={nativeStyles.featureDesc}>Contact the Flash Remit team from your account.</Text></View></View>
    </View>
    <View style={nativeStyles.actions}>
      <Pressable accessibilityRole="button" onPress={() => router.push('/register')} style={nativeStyles.primary}><Text style={nativeStyles.primaryText}>Create your account</Text><Text style={nativeStyles.primaryArrow}>→</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.push('/login')} style={nativeStyles.secondary}><Text style={nativeStyles.secondaryText}>I already have an account</Text></Pressable>
    </View>
    <Text style={nativeStyles.foot}>FLASH REMIT  ·  UAE</Text>
  </SafeAreaView>;
}

const nativeStyles = StyleSheet.create({
  loading:{flex:1,backgroundColor:'#101D2D',alignItems:'center',justifyContent:'center'},
  page:{flex:1,backgroundColor:'#101D2D',paddingHorizontal:25,paddingTop:18,paddingBottom:18,justifyContent:'space-between'},
  top:{alignItems:'center',paddingTop:12},
  logoMark:{width:38,height:38,borderRadius:13,backgroundColor:'#D7A94B',alignItems:'center',justifyContent:'center',marginBottom:9},
  logoBolt:{fontSize:24,fontWeight:'900',color:'#101D2D'},
  logo:{fontSize:19,fontWeight:'900',letterSpacing:2,color:'#FFFFFF'},
  logoGold:{color:'#D7A94B'},
  origin:{fontSize:8,fontWeight:'800',letterSpacing:1.6,color:'#93A3B5',marginTop:8},
  hero:{alignItems:'center',paddingVertical:10},
  orbitOuter:{width:142,height:142,borderRadius:71,borderWidth:1,borderColor:'#38516A',alignItems:'center',justifyContent:'center',marginBottom:25},
  orbitInner:{width:112,height:112,borderRadius:56,borderWidth:1,borderColor:'#D7A94B',backgroundColor:'#172A40',alignItems:'center',justifyContent:'center'},
  globe:{fontSize:76,color:'#6DA9D8',fontWeight:'300',lineHeight:88},
  globeDot:{position:'absolute',right:15,top:16,width:10,height:10,borderRadius:5,backgroundColor:'#D7A94B'},
  title:{fontSize:36,lineHeight:42,fontWeight:'900',color:'#FFFFFF',textAlign:'center',letterSpacing:-1},
  subtitle:{fontSize:14,lineHeight:22,color:'#B3C0CE',textAlign:'center',marginTop:13,maxWidth:310},
  features:{gap:13,paddingVertical:8},
  feature:{flexDirection:'row',alignItems:'center',gap:14,backgroundColor:'#172A40',borderRadius:15,padding:14,borderWidth:1,borderColor:'#263D55'},
  featureIcon:{width:38,height:38,borderRadius:12,backgroundColor:'#263D55',color:'#D7A94B',fontSize:22,textAlign:'center',textAlignVertical:'center',overflow:'hidden'},
  featureCopy:{flex:1},
  featureTitle:{fontSize:13,fontWeight:'800',color:'#FFFFFF'},
  featureDesc:{fontSize:11,lineHeight:16,color:'#9EAFBF',marginTop:3},
  actions:{gap:10,paddingTop:8},
  primary:{height:54,borderRadius:15,backgroundColor:'#D7A94B',flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:18},
  primaryText:{fontSize:14,fontWeight:'900',color:'#142235'},
  primaryArrow:{position:'absolute',right:19,fontSize:20,fontWeight:'800',color:'#142235'},
  secondary:{height:50,borderRadius:15,borderWidth:1,borderColor:'#53677C',alignItems:'center',justifyContent:'center'},
  secondaryText:{fontSize:13,fontWeight:'800',color:'#FFFFFF'},
  foot:{fontSize:9,fontWeight:'800',letterSpacing:2,color:'#71859A',textAlign:'center',paddingTop:8}
});

export default function HomePage() {
  if (Platform.OS !== 'web') return <NativeWelcome />;
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const [amount, setAmount] = useState('1000');
  const [selectedCurrency, setSelectedCurrency] = useState('INR');
  const [fxRates, setFxRates] = useState<Record<string, number>>({});
  const [fxDate, setFxDate] = useState('');
  const [fxStatus, setFxStatus] = useState<'loading'|'ready'|'unavailable'>('loading');
  const tickerX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    fetch('https://api.frankfurter.dev/v2/rates?base=AED&quotes=INR,PKR,NPR,CNY,BDT,LKR,VND,THB,MYR,SGD,EUR,GBP,USD,CAD,AUD,EGP,ZAR')
      .then(response => { if (!response.ok) throw new Error('Rates unavailable'); return response.json(); })
      .then((rows: Array<{quote:string;rate:number;date:string}>) => {
        if (!active) return;
        const next: Record<string, number> = {};
        rows.forEach(row => { if (row.quote && Number.isFinite(row.rate)) next[row.quote] = row.rate; });
        if (!Object.keys(next).length) throw new Error('No rates returned');
        setFxRates(next);
        setFxDate(rows.reduce((latest,row)=>row.date>latest?row.date:latest,''));
        setFxStatus('ready');
      })
      .catch(() => { if (active) setFxStatus('unavailable'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const animation = Animated.loop(Animated.timing(tickerX, { toValue: -2346, duration: 36000, useNativeDriver: true }));
    animation.start();
    return () => animation.stop();
  }, [tickerX]);

  const tickerItems = [...routes, ...routes];
  const formatRate = (code:string) => fxRates[code] == null ? '—' : fxRates[code].toLocaleString('en-US',{maximumFractionDigits:4});

  return <SafeAreaView style={s.page}>
    <StatusBar style="dark" />
    <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <View style={s.navOuter}>
        <View style={[s.nav, { maxWidth: 1200 }]}>
          <Link href="/" asChild><Pressable style={s.brandLockup}><Image source={require('../assets/flash-remit-icon.png')} style={s.brandLogoImage} resizeMode="contain"/><Text style={s.logo}>FLASH <Text style={s.logoAccent}>REMIT</Text></Text></Pressable></Link>
          <View style={s.navActions}>
            <Link href="/web-destinations" asChild><Pressable><Text style={s.login}>Destinations</Text></Pressable></Link>
            <Link href="/login" asChild><Pressable><Text style={s.login}>Log in</Text></Pressable></Link>
            <Link href="/register" asChild><Pressable style={s.smallBtn}><Text style={s.btnText}>Get Started</Text></Pressable></Link>
          </View>
        </View>
      </View>

      <View style={s.tickerBar}>
        <View style={s.tickerHeading}><View style={s.tickerDot}/><Text style={s.tickerHeadingText}>AED MARKET RATES</Text></View>
        <View style={s.tickerViewport}>
          <Animated.View style={[s.tickerTrack,{transform:[{translateX:tickerX}]}]}>
            {tickerItems.map((route,index)=><View key={route.code+'-'+index} style={s.tickerItem}>
              <Text style={s.tickerPair}>AED/{route.code}</Text><Text style={s.tickerValue}>{formatRate(route.code)}</Text>
            </View>)}
          </Animated.View>
        </View>
        <View style={s.tickerMeta}><Text style={s.tickerMetaText}>{fxStatus==='loading'?'Loading reference rates':fxStatus==='unavailable'?'Rates temporarily unavailable':'Reference rates · '+fxDate}</Text></View>
      </View>

      <View style={s.heroWrap}>
        <View style={[s.hero, { maxWidth: 1200, flexDirection: desktop ? 'row' : 'column' }]}>
          <View style={[s.heroCopy, desktop ? { flex: 1 } : { width: '100%' }]}>
            <View style={s.eyebrowPill}><View style={s.liveDot}/><Text style={s.eyebrow}>BUILT FOR UAE RESIDENTS</Text></View>
            <Text style={s.title}>Your world is closer with <Text style={s.titleAccent}>Flash Remit.</Text></Text>
            <Text style={s.desc}>A simpler way to prepare international money transfers from the UAE. Explore popular destinations, create your account and follow a clear transfer journey.</Text>
            <View style={s.actions}>
              <Link href="/register" asChild><Pressable style={s.primary}><Text style={s.btnText}>Create free account  →</Text></Pressable></Link>
              <Link href="/login" asChild><Pressable style={s.secondary}><Text style={s.login}>Sign in</Text></Pressable></Link>
            </View>
            <View style={s.trustLine}><Text style={s.trustIcon}>✓</Text><Text style={s.trustText}>UAE dirham starting currency</Text><Text style={s.trustDot}>·</Text><Text style={s.trustText}>Clear fees before a confirmed transfer</Text></View>
          </View>

          <View style={[s.quoteCard, desktop ? { width: 420 } : { width: '100%' }]}>
            <View style={s.quoteTop}><View><Text style={s.cardEyebrow}>TRANSFER PLANNER</Text><Text style={s.cardTitle}>Start with AED</Text></View><View style={s.aedBadge}><Text style={s.aedBadgeText}>AED ↗</Text></View></View>
            <Text style={s.label}>YOU SEND</Text>
            <View style={s.amountField}><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="1,000" placeholderTextColor="#9AA5B5" style={s.amountInput}/><View style={s.currencyTag}><Text style={s.currencyTagText}>AED</Text></View></View>
            <View style={s.quoteDivider}><View style={s.line}/><View style={s.arrowCircle}><Text style={s.arrow}>↓</Text></View><View style={s.line}/></View>
            <Text style={s.label}>CHOOSE A DESTINATION CURRENCY</Text>
            <View style={s.currencyGrid}>
              {routes.map(route => <Pressable key={route.code} onPress={()=>setSelectedCurrency(route.code)} style={[s.currencyTile,selectedCurrency===route.code&&s.currencyTileSelected]}>
                <View style={s.tileTop}><Text style={s.flag}>{route.flag}</Text><Text style={s.routeCode}>{route.code}</Text></View>
                <Text style={s.country}>{route.country}</Text>
                <Text style={s.ratePending}>{fxRates[route.code] == null ? 'Rate unavailable' : '1 AED = '+formatRate(route.code)+' '+route.code}</Text>
              </Pressable>)}
            </View>
            <View style={s.calculatedResult}>
              <View><Text style={s.resultLabel}>INDICATIVE RECIPIENT AMOUNT</Text><Text style={s.resultAmount}>{Number.isFinite(Number(amount))&&amount.trim()!==''&&fxRates[selectedCurrency]!=null?(Math.max(0,Number(amount))*fxRates[selectedCurrency]).toLocaleString('en-US',{maximumFractionDigits:2})+' '+selectedCurrency:'—'}</Text></View>
              <Text style={s.resultCurrency}>{selectedCurrency}</Text>
            </View>
            <View style={s.notice}><Text style={s.noticeMark}>i</Text><Text style={s.noticeText}>Exchange rates and recipient amounts are confirmed with the transfer provider before you send. These are indicative daily reference rates, not guaranteed customer transfer quotes.</Text></View>
            <Link href="/register" asChild><Pressable style={s.cardCta}><Text style={s.cardCtaText}>Get started  →</Text></Pressable></Link>
          </View>
        </View>
      </View>

      <View style={s.destinationSection}>
        <View style={s.sectionInner}>
          <Text style={s.sectionEyebrow}>EXPLORE DESTINATIONS</Text>
          <Text style={s.sectionTitle}>Discover the countries connected to your world.</Text>
          <Text style={s.sectionDesc}>Explore country profiles with capital cities, population, currency, available remittance reporting, local regions and well-known places to visit.</Text>
          <View style={s.destinationGrid}>
            {[
              ['IN','🇮🇳','India','INR'],['PK','🇵🇰','Pakistan','PKR'],['NP','🇳🇵','Nepal','NPR'],['CN','🇨🇳','China','CNY'],
              ['BD','🇧🇩','Bangladesh','BDT'],['LK','🇱🇰','Sri Lanka','LKR'],['VN','🇻🇳','Vietnam','VND'],['TH','🇹🇭','Thailand','THB'],
              ['MY','🇲🇾','Malaysia','MYR'],['SG','🇸🇬','Singapore','SGD'],['EG','🇪🇬','Egypt','EGP'],['GB','🇬🇧','United Kingdom','GBP'],
              ['US','🇺🇸','United States','USD'],['CA','🇨🇦','Canada','CAD'],['AU','🇦🇺','Australia','AUD'],['ES','🇪🇸','Spain','EUR'],
              ['IT','🇮🇹','Italy','EUR'],['FR','🇫🇷','France','EUR'],['DE','🇩🇪','Germany','EUR'],['NL','🇳🇱','Netherlands','EUR']
            ].map(country=><Link key={country[0]} href={'/web-country/'+country[0]} asChild><Pressable style={s.destinationCard}>
              <Text style={s.destinationFlag}>{country[1]}</Text><View style={s.destinationCopy}><Text style={s.destinationName}>{country[2]}</Text><Text style={s.destinationCurrency}>{country[3]} · Explore country</Text></View><Text style={s.destinationArrow}>›</Text>
            </Pressable></Link>)}
          </View>
        </View>
      </View>

      <View style={s.routesSection}>
        <View style={s.sectionInner}>
          <Text style={s.sectionEyebrow}>POPULAR CURRENCY ROUTES</Text>
          <Text style={s.sectionTitle}>Send from AED to the places that matter.</Text>
          <Text style={s.sectionDesc}>Indicative AED reference rates for destination currencies. Final transfer rates and fees are confirmed at checkout.</Text>
          <View style={s.routeList}>
            {routes.map((route,index)=><View key={route.code} style={s.routeRow}>
              <View style={s.routeLeft}><Text style={s.routeFlag}>{route.flag}</Text><View><Text style={s.routeCountry}>{route.country}</Text><Text style={s.routeSub}>{route.note}</Text></View></View>
              <View style={s.routeRight}><Text style={s.routeFrom}>AED</Text><Text style={s.routeArrow}>→</Text><Text style={s.routeTo}>{route.code}</Text></View>
            </View>)}
          </View>
        </View>
      </View>

      <View style={s.stepsSection}>
        <View style={s.sectionInner}>
          <Text style={s.sectionEyebrow}>A CLEARER JOURNEY</Text>
          <Text style={s.sectionTitle}>A few simple steps to get started.</Text>
          <View style={s.steps}>
            {[
              ['01','Create your account','Register securely with your email address.'],
              ['02','Complete verification','Submit your details for compliance review.'],
              ['03','Prepare your transfer','Review available funding and transfer options when enabled.'],
            ].map(step=><View key={step[0]} style={s.stepCard}><Text style={s.stepNo}>{step[0]}</Text><Text style={s.stepTitle}>{step[1]}</Text><Text style={s.stepDesc}>{step[2]}</Text></View>)}
          </View>
        </View>
      </View>

      <View style={s.trustSection}>
        <View style={s.sectionInner}>
          <Text style={s.sectionEyebrow}>CLARITY AT EVERY STEP</Text>
          <Text style={s.sectionTitle}>Know what to expect before you proceed.</Text>
          <View style={s.trustGrid}>
            <View style={s.trustCard}><Text style={s.trustCardIcon}>◈</Text><Text style={s.trustCardTitle}>Account verification</Text><Text style={s.trustCardDesc}>Complete identity checks and follow the review status from your account.</Text></View>
            <View style={s.trustCard}><Text style={s.trustCardIcon}>⇄</Text><Text style={s.trustCardTitle}>Clear transfer details</Text><Text style={s.trustCardDesc}>Review the provider-confirmed exchange rate, fees and recipient amount before a transfer is accepted.</Text></View>
            <View style={s.trustCard}><Text style={s.trustCardIcon}>⌑</Text><Text style={s.trustCardTitle}>Help when needed</Text><Text style={s.trustCardDesc}>Contact support for account questions, transfer enquiries or complaints.</Text></View>
          </View>
          <Text style={s.trustDisclaimer}>Flash Remit displays destination and reference information for discovery. A destination listing or indicative exchange rate is not confirmation that a payout route is live. Transfer availability depends on operational readiness, provider confirmation and applicable regulatory requirements.</Text>
        </View>
      </View>

      <View style={s.bottomCta}><Text style={s.bottomTitle}>Ready to get started?</Text><Text style={s.bottomDesc}>Create your Flash Remit account and begin your verification journey.</Text><Link href="/register" asChild><Pressable style={s.bottomButton}><Text style={s.bottomButtonText}>Create an account  →</Text></Pressable></Link></View>
      <View style={s.footer}><View style={s.footerInner}><Text style={s.footerLogo}>FLASH REMIT</Text><Text style={s.footerText}>Flash Remit is designed for customers sending money from the UAE. Exchange rates, fees, delivery times and payout availability are subject to live provider quotes, operational readiness and applicable regulatory approvals. Displayed routes do not mean that transfers are currently enabled. This website does not execute a transfer. Market reference data provided by <Text onPress={()=>Linking.openURL('https://frankfurter.dev/')} style={{textDecorationLine:'underline'}}>Frankfurter</Text>; rates are indicative and may be delayed.</Text><Text style={s.copyright}>© 2026 Flash Remit. All rights reserved.</Text></View></View>
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page:{flex:1,backgroundColor:'#fff'},scroll:{flexGrow:1},
  tickerBar:{height:48,backgroundColor:'#142438',flexDirection:'row',alignItems:'center',overflow:'hidden'},
  tickerHeading:{height:48,paddingHorizontal:14,backgroundColor:'#20364D',flexDirection:'row',alignItems:'center',gap:7,zIndex:2},
  tickerDot:{width:7,height:7,borderRadius:4,backgroundColor:'#63C59B'},tickerHeadingText:{fontSize:9,fontWeight:'900',letterSpacing:1,color:'#fff'},
  tickerViewport:{height:48,flex:1,overflow:'hidden',justifyContent:'center'},tickerTrack:{height:48,flexDirection:'row',alignItems:'center',width:4692},
  tickerItem:{height:48,minWidth:138,paddingHorizontal:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,borderRightWidth:1,borderRightColor:'#33485C'},
  tickerPair:{fontSize:10,fontWeight:'800',color:'#D4DEE7'},tickerValue:{fontSize:11,fontWeight:'900',color:'#fff',fontVariant:['tabular-nums']},
  tickerMeta:{position:'absolute',right:0,bottom:0,backgroundColor:'#142438',paddingHorizontal:7,paddingVertical:2,zIndex:3},tickerMetaText:{fontSize:7,color:'#AEBBC7'},
  navOuter:{backgroundColor:'#fff',borderBottomWidth:1,borderBottomColor:'#E9EDF2'},
  nav:{width:'100%',alignSelf:'center',minHeight:78,paddingHorizontal:24,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  brandLockup:{flexDirection:'row',alignItems:'center',gap:9},brandLogoImage:{width:36,height:36},logo:{fontSize:21,fontWeight:'900',letterSpacing:-.7,color:'#14243B'},logoAccent:{color:'#54718D'},
  navActions:{flexDirection:'row',alignItems:'center',gap:22},login:{color:'#26384D',fontWeight:'700',fontSize:14},
  smallBtn:{backgroundColor:'#263B52',paddingVertical:12,paddingHorizontal:19,borderRadius:9},btnText:{color:'#fff',fontWeight:'800',fontSize:14},
  heroWrap:{backgroundColor:'#F3F6F8',paddingHorizontal:24},hero:{width:'100%',alignSelf:'center',paddingTop:62,paddingBottom:68,gap:46,alignItems:'center'},
  heroCopy:{justifyContent:'center',paddingVertical:18},eyebrowPill:{flexDirection:'row',alignItems:'center',gap:9,alignSelf:'flex-start',backgroundColor:'#E5ECEF',paddingHorizontal:12,paddingVertical:8,borderRadius:30},
  liveDot:{width:7,height:7,borderRadius:4,backgroundColor:'#3B8A72'},eyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1.5,color:'#486477'},
  title:{fontSize:desktopFont(54),lineHeight:61,fontWeight:'900',letterSpacing:-1.6,color:'#17283D',marginTop:23,maxWidth:610},
  titleAccent:{color:'#557C8C'},desc:{fontSize:16,lineHeight:27,color:'#687789',maxWidth:570,marginTop:18},
  actions:{flexDirection:'row',flexWrap:'wrap',gap:12,marginTop:28},primary:{backgroundColor:'#263B52',paddingHorizontal:22,paddingVertical:16,borderRadius:10},
  secondary:{backgroundColor:'#fff',paddingHorizontal:22,paddingVertical:16,borderRadius:10,borderWidth:1,borderColor:'#D9E1E7'},
  trustLine:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8,marginTop:25},trustIcon:{color:'#347B67',fontWeight:'900'},trustText:{color:'#728090',fontSize:11,fontWeight:'600'},trustDot:{color:'#AAB4BD'},
  quoteCard:{backgroundColor:'#fff',borderRadius:22,padding:24,borderWidth:1,borderColor:'#E4E9ED',shadowColor:'#17283D',shadowOpacity:.07,shadowRadius:24,shadowOffset:{width:0,height:10},elevation:3},
  quoteTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:24},cardEyebrow:{fontSize:10,letterSpacing:1.5,fontWeight:'900',color:'#8794A1'},cardTitle:{fontSize:23,fontWeight:'900',color:'#17283D',marginTop:5},
  aedBadge:{backgroundColor:'#EEF3F5',paddingHorizontal:12,paddingVertical:9,borderRadius:9},aedBadgeText:{fontSize:12,fontWeight:'900',color:'#486477'},
  label:{fontSize:10,letterSpacing:1.3,fontWeight:'900',color:'#788695',marginBottom:9},amountField:{minHeight:62,borderWidth:1,borderColor:'#DDE4E9',borderRadius:12,flexDirection:'row',alignItems:'center',paddingHorizontal:14},
  amountInput:{flex:1,fontSize:25,fontWeight:'800',color:'#1B2B40',paddingVertical:10},currencyTag:{backgroundColor:'#EDF2F5',paddingHorizontal:13,paddingVertical:9,borderRadius:8},currencyTagText:{fontWeight:'900',color:'#43596D'},
  quoteDivider:{flexDirection:'row',alignItems:'center',gap:12,marginVertical:17},line:{height:1,flex:1,backgroundColor:'#E8EDF0'},arrowCircle:{width:30,height:30,borderRadius:15,backgroundColor:'#F0F4F6',alignItems:'center',justifyContent:'center'},arrow:{fontSize:17,color:'#526A7E'},
  currencyGrid:{flexDirection:'row',flexWrap:'wrap',gap:9},currencyTile:{width:'31.5%',minWidth:90,flexGrow:1,backgroundColor:'#F7F9FA',borderWidth:1,borderColor:'#E8EDF0',borderRadius:11,padding:10},currencyTileSelected:{borderColor:'#6C8796',backgroundColor:'#EEF3F5',borderWidth:2},
  calculatedResult:{marginTop:16,padding:16,borderRadius:12,backgroundColor:'#24394F',flexDirection:'row',alignItems:'center',justifyContent:'space-between'},resultLabel:{fontSize:9,fontWeight:'900',letterSpacing:1,color:'#C5D0DA'},resultAmount:{fontSize:23,fontWeight:'900',color:'#fff',marginTop:6},resultCurrency:{fontSize:13,fontWeight:'900',color:'#E0B95D'},
  tileTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},flag:{fontSize:17},routeCode:{fontSize:12,fontWeight:'900',color:'#263B52'},country:{fontSize:11,fontWeight:'700',color:'#34465A',marginTop:8},ratePending:{fontSize:9,color:'#8B97A2',marginTop:5},
  notice:{flexDirection:'row',gap:9,backgroundColor:'#F5F7F8',padding:12,borderRadius:10,marginTop:17},noticeMark:{width:17,height:17,borderRadius:9,overflow:'hidden',textAlign:'center',fontSize:11,fontWeight:'900',color:'#fff',backgroundColor:'#8294A2'},noticeText:{flex:1,fontSize:10,lineHeight:16,color:'#788593'},
  cardCta:{backgroundColor:'#263B52',borderRadius:10,paddingVertical:14,alignItems:'center',marginTop:16},cardCtaText:{color:'#fff',fontWeight:'900',fontSize:13},
  destinationSection:{paddingHorizontal:24,paddingVertical:62,backgroundColor:'#F5F7F8'},
  destinationGrid:{flexDirection:'row',flexWrap:'wrap',gap:11,marginTop:27},
  destinationCard:{width:'23.5%',minWidth:190,flexGrow:1,backgroundColor:'#fff',borderWidth:1,borderColor:'#E5EAEE',borderRadius:12,padding:14,flexDirection:'row',alignItems:'center',gap:11},
  destinationFlag:{fontSize:26},destinationCopy:{flex:1},destinationName:{fontSize:13,fontWeight:'900',color:'#26384D'},destinationCurrency:{fontSize:10,color:'#87939E',marginTop:4},destinationArrow:{fontSize:23,color:'#7890A1'},
  trustSection:{paddingHorizontal:24,paddingVertical:62,backgroundColor:'#fff'},
  trustGrid:{flexDirection:'row',flexWrap:'wrap',gap:13,marginTop:27},
  trustCard:{flex:1,minWidth:220,backgroundColor:'#F6F8F9',borderWidth:1,borderColor:'#E6EBEF',borderRadius:14,padding:20},
  trustCardIcon:{fontSize:24,color:'#6C8796'},trustCardTitle:{fontSize:15,fontWeight:'900',color:'#26384D',marginTop:14},trustCardDesc:{fontSize:12,lineHeight:20,color:'#71808E',marginTop:8},
  trustDisclaimer:{fontSize:11,lineHeight:18,color:'#7D8994',marginTop:20,backgroundColor:'#F5F7F8',padding:14,borderRadius:10},
  routesSection:{paddingHorizontal:24,paddingVertical:65,backgroundColor:'#fff'},sectionInner:{width:'100%',maxWidth:1050,alignSelf:'center'},sectionEyebrow:{fontSize:10,letterSpacing:1.6,fontWeight:'900',color:'#698293'},sectionTitle:{fontSize:31,lineHeight:39,fontWeight:'900',color:'#17283D',marginTop:12,maxWidth:700},sectionDesc:{fontSize:14,color:'#7B8793',marginTop:9,lineHeight:22},
  routeList:{flexDirection:'row',flexWrap:'wrap',gap:12,marginTop:28},routeRow:{width:'48%',minWidth:260,flexGrow:1,borderWidth:1,borderColor:'#E8EDF0',borderRadius:13,padding:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  routeLeft:{flexDirection:'row',alignItems:'center',gap:12},routeFlag:{fontSize:25},routeCountry:{fontWeight:'800',fontSize:13,color:'#26384D'},routeSub:{fontSize:10,color:'#8A96A1',marginTop:4},
  routeRight:{flexDirection:'row',alignItems:'center',gap:7},routeFrom:{fontSize:11,fontWeight:'800',color:'#83909B'},routeArrow:{fontSize:14,color:'#A4AFB8'},routeTo:{fontSize:12,fontWeight:'900',color:'#486477'},
  stepsSection:{backgroundColor:'#F5F7F8',paddingHorizontal:24,paddingVertical:62},steps:{flexDirection:'row',flexWrap:'wrap',gap:14,marginTop:27},
  stepCard:{flex:1,minWidth:220,backgroundColor:'#fff',borderWidth:1,borderColor:'#E8EDF0',borderRadius:14,padding:20},stepNo:{fontSize:12,fontWeight:'900',color:'#6C8796'},stepTitle:{fontSize:16,fontWeight:'900',color:'#26384D',marginTop:18},stepDesc:{fontSize:12,lineHeight:20,color:'#7D8994',marginTop:8},
  bottomCta:{backgroundColor:'#24394F',paddingHorizontal:24,paddingVertical:55,alignItems:'center'},bottomTitle:{fontSize:30,fontWeight:'900',color:'#fff',textAlign:'center'},bottomDesc:{fontSize:13,color:'#D2DCE4',marginTop:10,textAlign:'center'},bottomButton:{backgroundColor:'#fff',paddingHorizontal:22,paddingVertical:14,borderRadius:9,marginTop:23},bottomButtonText:{color:'#263B52',fontWeight:'900',fontSize:13},
  footer:{backgroundColor:'#142438',paddingHorizontal:24,paddingVertical:30},footerInner:{width:'100%',maxWidth:1050,alignSelf:'center'},footerLogo:{fontSize:17,fontWeight:'900',color:'#fff'},footerText:{fontSize:11,lineHeight:18,color:'#B0BDCA',marginTop:12,maxWidth:850},copyright:{fontSize:10,color:'#8091A2',marginTop:20}
});

function desktopFont(size:number){return size;}
