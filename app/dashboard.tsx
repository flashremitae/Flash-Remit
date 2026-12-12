import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import { unregisterCustomerPushToken } from '../lib/pushNotifications';

type KycStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | '';
type Wallet = { id: string; currency: string; status: string };

export default function Dashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [kycStatus, setKycStatus] = useState<KycStatus>('');
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [loadError, setLoadError] = useState('');

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) {
      router.replace('/login');
      return;
    }
    const [profileResult, kycResult] = await Promise.all([
      supabase.from('profiles').select('full_name').eq('user_id', auth.user.id).maybeSingle(),
      supabase.from('kyc_applications').select('status').eq('user_id', auth.user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (profileResult.error) setLoadError(profileResult.error.message);
    if (kycResult.error) setLoadError(kycResult.error.message);
    setCustomerName(profileResult.data?.full_name || '');
    const status = (kycResult.data?.status || '') as KycStatus;
    setKycStatus(status);

    if (status === 'approved') {
      const { data: walletData, error: walletError } = await supabase.from('wallets')
        .select('id,currency,status').eq('user_id', auth.user.id).maybeSingle();
      if (walletError) setLoadError(walletError.message);
      setWallet(walletData || null);
      if (walletData) {
        const { data: entries, error: ledgerError } = await supabase.from('wallet_transactions')
          .select('entry_type,amount,status').eq('wallet_id', walletData.id).eq('status', 'posted');
        if (ledgerError) setLoadError(ledgerError.message);
        else {
          const total = (entries || []).reduce((sum, entry) => {
            const amount = Number(entry.amount) || 0;
            return sum + (entry.entry_type === 'deposit_credit' || entry.entry_type === 'refund_credit' || entry.entry_type === 'transfer_credit' ? amount : -amount);
          }, 0);
          setBalance(total);
        }
      } else setBalance(null);
    } else {
      setWallet(null);
      setBalance(null);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => { loadAccount(); }, [loadAccount]);
  useEffect(() => {
    let channel:any=null;let cancelled=false;
    const connect=async()=>{
      const {data}=await supabase.auth.getUser();if(cancelled||!data.user)return;
      channel=supabase.channel('customer-dashboard-live-'+data.user.id)
        .on('postgres_changes',{event:'*',schema:'public',table:'wallet_transactions'},()=>{loadAccount();})
        .on('postgres_changes',{event:'*',schema:'public',table:'kyc_applications',filter:'user_id=eq.'+data.user.id},()=>{loadAccount();})
        .subscribe();
    };
    connect();
    return()=>{cancelled=true;if(channel)supabase.removeChannel(channel);};
  },[loadAccount]);

  const signOut = async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) await unregisterCustomerPushToken(data.user.id);
    await supabase.auth.signOut(); router.replace('/');
  };
  const statusLabel = kycStatus ? kycStatus.replace('_', ' ').toUpperCase() : 'NOT SUBMITTED';

  return <SafeAreaView style={s.page}>
    <View style={s.nav}>
      <Text style={s.logo}>FLASH <Text style={{ color: '#596B80' }}>REMIT</Text></Text>
      <Pressable onPress={signOut}><Text style={s.link}>Sign out</Text></Pressable>
    </View>
    <ScrollView contentContainerStyle={s.body}>
      <View style={s.supportRow}>
        <View><Text style={s.kicker}>CUSTOMER AREA</Text><Text style={s.title}>Your dashboard</Text></View>
        <Pressable style={s.supportButton} onPress={() => router.push('/support')}><Text style={s.supportButtonText}>Support & complaints</Text></Pressable>
      </View>
      {customerName ? <Text style={s.welcome}>Welcome, {customerName}</Text> : null}
      <Pressable onPress={loadAccount} style={s.refresh}><Text style={s.refreshText}>{loading ? 'Refreshing account…' : 'Refresh account status'}</Text></Pressable>
      {loadError ? <View style={s.error}><Text style={s.errorText}>{loadError}</Text></View> : null}
      {loading ? <ActivityIndicator size="large" color="#596B80" style={{ marginTop: 28 }} /> : <>
        {kycStatus !== 'approved' ? <View style={s.statusCard}>
          <View style={s.statusTop}><Text style={s.cardTitle}>Identity verification</Text><Text style={[s.badge, s.badgeNeutral]}>{statusLabel}</Text></View>
          <Text style={s.desc}>{kycStatus === 'pending' || kycStatus === 'under_review' ? 'Your KYC application is awaiting review. Wallet funding and remittance features will appear after approval.' : kycStatus === 'rejected' ? 'Your KYC application was not approved. Please contact support for guidance before submitting updated information.' : 'Complete identity verification to unlock your AED wallet and remittance features.'}</Text>
          <Pressable style={s.primaryButton} onPress={() => router.push('/kyc')}><Text style={s.primaryText}>{kycStatus === 'pending' || kycStatus === 'under_review' ? 'View KYC application' : 'Complete KYC verification'}</Text></Pressable>
        </View> : null}

        {kycStatus === 'approved' ? <>
          <Text style={s.sectionTitle}>Your remittance account</Text>
          <View style={s.walletCard}>
            <Text style={s.walletLabel}>AED WALLET</Text>
            {wallet ? <>
              <Text style={s.balance}>{balance === null ? '—' : 'AED ' + balance.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
              <Text style={s.walletCaption}>Available ledger balance · {wallet.status.toUpperCase()}</Text>
            </> : <Text style={s.walletCaption}>Your KYC is approved. Your wallet is being prepared. Refresh shortly.</Text>}
          </View>
          <Text style={s.sectionTitle}>Account features</Text>
          <View style={s.featureGrid}>
            <Pressable style={s.featureCard} onPress={() => router.push('/wallet-deposit')}><Text style={s.featureIcon}>＋</Text><Text style={s.featureTitle}>Add money</Text><Text style={s.featureDesc}>Bank transfer and cash deposit requests</Text><Text style={s.featureSoon}>Open deposit options ›</Text></Pressable>
            <Pressable style={s.featureCard} onPress={() => router.push('/beneficiaries')}><Text style={s.featureIcon}>◎</Text><Text style={s.featureTitle}>Beneficiaries</Text><Text style={s.featureDesc}>Manage recipients for international transfers</Text><Text style={s.featureSoon}>Manage beneficiaries ›</Text></Pressable>
            <Pressable style={s.featureCard} onPress={() => router.push('/wallet-transfer')}><Text style={s.featureIcon}>⇄</Text><Text style={s.featureTitle}>Send money</Text><Text style={s.featureDesc}>Transfer AED to another eligible Flash Remit wallet by mobile number</Text><Text style={s.featureSoon}>Send to a Flash Remit wallet ›</Text></Pressable>
            <Pressable style={s.featureCard} onPress={() => router.push('/wallet-history')}><Text style={s.featureIcon}>▤</Text><Text style={s.featureTitle}>Transaction history</Text><Text style={s.featureDesc}>View wallet-to-wallet transfers and other wallet activity</Text><Text style={s.featureSoon}>View transaction history ›</Text></Pressable>
            <Pressable style={s.featureCard} onPress={() => router.push('/deposits')}><Text style={s.featureIcon}>＋</Text><Text style={s.featureTitle}>Deposits</Text><Text style={s.featureDesc}>Track bank and mobile payment deposit requests</Text><Text style={s.featureSoon}>View deposits ›</Text></Pressable>
            <Pressable style={s.featureCard} onPress={() => router.push('/remittance-history')}><Text style={s.featureIcon}>⇢</Text><Text style={s.featureTitle}>Remittance</Text><Text style={s.featureDesc}>View international money transfer records</Text><Text style={s.featureSoon}>View remittance ›</Text></Pressable>
            <Pressable style={s.featureCard} onPress={() => router.push('/refunds')}><Text style={s.featureIcon}>↶</Text><Text style={s.featureTitle}>Refunds</Text><Text style={s.featureDesc}>View refunded wallet transactions</Text><Text style={s.featureSoon}>View refunds ›</Text></Pressable>
          </View>
        </> : null}
      </>}
    </ScrollView>
    <View style={s.bottomTabs}>
      {[
        { label: 'Home', icon: '⌂', route: '/dashboard', active: true },
        { label: 'Recipients', icon: '◎', route: '/beneficiaries', active: false },
        { label: 'Activity', icon: '▤', route: '/remittance-history', active: false },
        { label: 'Support', icon: '?', route: '/support', active: false },
      ].map((tab) => (
        <Pressable key={tab.label} style={s.tabItem} onPress={() => router.replace(tab.route as never)} accessibilityRole="button" accessibilityLabel={tab.label}>
          <Text style={[s.tabIcon, tab.active && s.tabIconActive]}>{tab.icon}</Text>
          <Text style={[s.tabLabel, tab.active && s.tabLabelActive]}>{tab.label}</Text>
        </Pressable>
      ))}
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page:{flex:1,backgroundColor:Platform.OS==='android'?'#F5F0E6':'#F5F6F7'},
  bottomTabs:{height:66,backgroundColor:Platform.OS==='android'?'#101D2D':'#FFFFFF',borderTopWidth:1,borderTopColor:Platform.OS==='android'?'#25364B':'#E5E9ED',flexDirection:'row',alignItems:'center',justifyContent:'space-around',paddingBottom:4},
  tabItem:{flex:1,alignItems:'center',justifyContent:'center',gap:3},tabIcon:{fontSize:21,color:Platform.OS==='android'?'#AAB5C3':'#8793A0',fontWeight:'700'},tabIconActive:{color:'#D7A94B'},tabLabel:{fontSize:10,color:Platform.OS==='android'?'#AAB5C3':'#8793A0',fontWeight:'700'},tabLabelActive:{color:Platform.OS==='android'?'#FFFFFF':'#17283D'},
  nav:{height:76,backgroundColor:Platform.OS==='android'?'#101D2D':'#fff',paddingHorizontal:24,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  logo:{fontWeight:'900',fontSize:19,color:Platform.OS==='android'?'#FFFFFF':'#101B35'},link:{color:Platform.OS==='android'?'#D7A94B':'#596B80',fontWeight:'800'},
  body:{width:'100%',maxWidth:900,alignSelf:'center',padding:22,paddingBottom:48},
  kicker:{color:'#687482',fontSize:11,fontWeight:'900',letterSpacing:1.4},title:{fontSize:32,fontWeight:'900',color:'#14213D',marginTop:8},
  welcome:{fontSize:14,color:'#647084',marginTop:8},desc:{fontSize:13,lineHeight:21,color:'#647084',marginTop:10},
  supportRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12},
  supportButton:{paddingVertical:10,paddingHorizontal:13,borderRadius:8,borderWidth:1,borderColor:'#DDE2E7',backgroundColor:'#fff'},
  supportButtonText:{fontSize:11,color:'#475565',fontWeight:'800'},
  refresh:{alignSelf:'flex-start',marginTop:14,paddingVertical:7},refreshText:{fontSize:11,color:'#596B80',fontWeight:'800'},
  statusCard:{backgroundColor:Platform.OS==='android'?'#FFFFFF':'#fff',borderRadius:14,borderWidth:1,borderColor:Platform.OS==='android'?'#E7DDC8':'#E5E8EB',padding:20,marginTop:18},
  statusTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'},
  cardTitle:{fontSize:17,fontWeight:'900',color:'#26313B'},badge:{fontSize:10,fontWeight:'900',paddingVertical:6,paddingHorizontal:9,borderRadius:12,overflow:'hidden'},
  badgeGood:{backgroundColor:'#E8F1EA',color:'#315D40'},badgeNeutral:{backgroundColor:'#EEF0F2',color:'#536170'},
  primaryButton:{alignSelf:'flex-start',paddingVertical:11,paddingHorizontal:15,backgroundColor:Platform.OS==='android'?'#D7A94B':'#465565',borderRadius:8,marginTop:16},
  primaryText:{fontSize:11,color:'#fff',fontWeight:'800'},secondaryButton:{alignSelf:'flex-start',paddingVertical:10,paddingHorizontal:14,borderWidth:1,borderColor:'#DDE2E7',borderRadius:8,marginTop:14},
  secondaryText:{fontSize:11,color:'#475565',fontWeight:'800'},sectionTitle:{fontSize:18,fontWeight:'900',color:Platform.OS==='android'?'#17283D':'#26313B',marginTop:25,marginBottom:12},
  walletCard:{backgroundColor:Platform.OS==='android'?'#101D2D':'#29384A',borderRadius:14,padding:22},walletLabel:{fontSize:10,color:'#D4DCE5',fontWeight:'900',letterSpacing:1.3},
  balance:{fontSize:30,color:'#fff',fontWeight:'900',marginTop:12},walletCaption:{fontSize:11,color:'#D4DCE5',marginTop:7},
  featureGrid:{flexDirection:'row',flexWrap:'wrap',gap:12},featureCard:{backgroundColor:Platform.OS==='android'?'#FFFFFF':'#fff',borderWidth:1,borderColor:'#E5E8EB',borderRadius:12,padding:16,width:'48%',minWidth:145,flexGrow:1},
  featureIcon:{fontSize:22,color:'#596B80',fontWeight:'700'},featureTitle:{fontSize:14,color:'#26313B',fontWeight:'900',marginTop:10},
  featureDesc:{fontSize:11,color:'#647084',lineHeight:17,marginTop:6},featureSoon:{fontSize:9,color:'#7A8794',fontWeight:'800',marginTop:12},
  error:{padding:12,backgroundColor:'#FBEDEC',borderRadius:8,marginTop:10},errorText:{fontSize:11,color:'#9B302B'}
});