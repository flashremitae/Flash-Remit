import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

const sections = [
  { key: 'overview', label: 'Overview', mark: '◫' },
  { key: 'notifications', label: 'Notifications', mark: '♢' },
  { key: 'customers', label: 'Customers', mark: '◎' },
  { key: 'kyc', label: 'KYC review', mark: '▤' },
  { key: 'deposits', label: 'Deposit review', mark: '⇩' },
  { key: 'addFunds', label: 'Add funds reviews', mark: '＋' },
  { key: 'wallets', label: 'Wallets & ledger', mark: '▣' },
  { key: 'transfers', label: 'Wallet transfers', mark: '⇄' },
  { key: 'remittances', label: 'Remittance requests', mark: '⇢' },
  { key: 'cancellations', label: 'Cancellation requests', mark: '↶' },
  { key: 'refunds', label: 'Refund processing', mark: '₹' },
  { key: 'beneficiaries', label: 'Beneficiaries', mark: '♙' },
  { key: 'reports', label: 'Reports', mark: '▥' },
  { key: 'settings', label: 'Settings', mark: '⚙' },
  { key: 'support', label: 'Support inbox', mark: '✉' },
  { key: 'admins', label: 'Admin access', mark: '⬡' },
] as const;

type SectionKey = typeof sections[number]['key'];

export default function AdminDashboard() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 850;
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [active, setActive] = useState<SectionKey>('overview');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminRole, setAdminRole] = useState('');
  const [metrics, setMetrics] = useState({ customers: '—', kyc: '—', deposits: '—', transfers: '—' });
  const [notifications, setNotifications] = useState<any[]>([]);
  const unreadNotifications = notifications.filter(item => !item.is_read).length;
  const [kycRows, setKycRows] = useState<any[]>([]);
  const [kycLoading, setKycLoading] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [reviewBusy, setReviewBusy] = useState('');
  const [dataError, setDataError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [moduleRows, setModuleRows] = useState<any[]>([]);
  const [moduleLoading, setModuleLoading] = useState(false);
  const [moduleBusy, setModuleBusy] = useState('');
  const [depositNotes, setDepositNotes] = useState<Record<string,string>>({});
  const [depositConfirmed, setDepositConfirmed] = useState<Record<string,boolean>>({});
  const [cancellationPayoutConfirmed, setCancellationPayoutConfirmed] = useState<Record<string,boolean>>({});
  const [supportReplies, setSupportReplies] = useState<Record<string,string>>({});
  const [remittanceInputs, setRemittanceInputs] = useState<Record<string,{fee:string;rate:string;recipient:string;reference:string;notes:string}>>({});
  const [remittancePool,setRemittancePool] = useState({admin_pool_balance:0,holding_balance:0});


  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { router.replace('/admin/login'); return; }
      const { data: role, error } = await supabase.from('user_roles')
        .select('role').eq('user_id', userData.user.id).maybeSingle();
      if (!alive) return;
      setAdminEmail(userData.user.email || '');
      setAdminRole(role?.role || '');
      setAllowed(!error && Boolean(role && ['super_admin', 'admin', 'compliance', 'operations', 'finance'].includes(role.role)));
      setChecking(false);
    })();
    return () => { alive = false; };
  }, [router]);

  const signOut = async () => { await supabase.auth.signOut(); router.replace('/admin/login'); };
  const sendCustomerPush = async (userId: string, title: string, body: string, eventType: string, recordId: string, route: string) => {
    const { error } = await supabase.functions.invoke('send-customer-push', { body: { user_id: userId, title, body, event_type: eventType, related_record_id: recordId, route } });
    if (error) setDataError('Status saved, but the customer push notification could not be sent. Check the push function configuration.');
  };
  const loadNotifications = async () => {
    const { data, error } = await supabase.from('admin_notifications').select('id,event_type,title,body,is_read,created_at,related_record_id').order('created_at', { ascending: false }).limit(100);
    if (error) setDataError(error.message); else setNotifications(data || []);
  };
  const markNotificationRead = async (id: string) => {
    const { error } = await supabase.from('admin_notifications').update({ is_read: true }).eq('id', id);
    if (error) setDataError(error.message);
    else setNotifications(rows => rows.map(row => row.id === id ? { ...row, is_read: true } : row));
  };
  const openNotification = async (item: any) => {
    await markNotificationRead(item.id);
    setActive(item.event_type === 'kyc_submitted' ? 'kyc' : item.event_type === 'support_submitted' ? 'support' : item.event_type === 'remittance_submitted' ? 'remittances' : 'deposits');
  };
  const loadOverview = async () => {
    setRefreshing(true); setDataError('');
    const [customers, kyc, deposits, transfers, notices] = await Promise.all([
      supabase.from('profiles').select('user_id', { count: 'exact', head: true }),
      supabase.from('kyc_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('deposit_requests').select('id', { count: 'exact', head: true }).in('status', ['pending', 'under_review']),
      supabase.from('wallet_transfers').select('id', { count: 'exact', head: true }),
      supabase.from('admin_notifications').select('id,event_type,title,body,is_read,created_at,related_record_id').order('created_at', { ascending: false }).limit(6)
    ]);
    const err = customers.error || kyc.error || deposits.error || transfers.error || notices.error;
    if (err) setDataError(err.message);
    setMetrics({ customers: customers.error ? '!' : String(customers.count ?? 0), kyc: kyc.error ? '!' : String(kyc.count ?? 0), deposits: deposits.error ? '!' : String(deposits.count ?? 0), transfers: transfers.error ? '!' : String(transfers.count ?? 0) });
    setNotifications(notices.data || []);
    setRefreshing(false);
  };
  const loadKyc = async () => {
    setKycLoading(true); setDataError('');
    const { data, error } = await supabase.from('kyc_applications')
      .select('id,user_id,legal_name,email,mobile_number,date_of_birth,nationality,emirates_id_number,emirates_id_issue_date,emirates_id_expiry_date,employer_name,monthly_salary_aed,status,admin_notes,submitted_at,created_at')
      .order('created_at', { ascending: false }).limit(50);
    if (error) setDataError(error.message);
    setKycRows(data || []); setKycLoading(false);
  };
  const reviewKyc = async (id: string, status: 'under_review' | 'approved' | 'rejected') => {
    setReviewBusy(id); setDataError('');
    const { error } = await supabase.from('kyc_applications').update({
      status, admin_notes: (notes[id] || '').trim() || null,
      reviewed_at: status === 'under_review' ? null : new Date().toISOString()
    }).eq('id', id);
    if (error) setDataError(error.message);
    else {
      setKycRows(rows => rows.map(row => row.id === id ? { ...row, status, admin_notes: (notes[id] || '').trim() || null } : row));
      await loadOverview();
      const application = kycRows.find(row => row.id === id);
      if (application && status !== 'under_review') await sendCustomerPush(application.user_id, status === 'approved' ? 'Identity verification approved' : 'Identity verification update', status === 'approved' ? 'Your Flash Remit identity verification has been approved.' : 'Your Flash Remit identity verification needs attention. Please open the app for details.', 'kyc_' + status, id, '/dashboard');
    }
    setReviewBusy('');
  };

  const loadModule = async (section: SectionKey) => {
    setModuleLoading(true); setDataError('');
    const queries: Record<string, any> = {
      customers: supabase.from('profiles').select('*').order('created_at',{ascending:false}).limit(100),
      deposits: supabase.from('deposit_requests').select('*').order('created_at',{ascending:false}).limit(100),
      addFunds: supabase.from('deposit_requests').select('*').order('created_at',{ascending:false}).limit(100),
      wallets: supabase.from('wallets').select('*').order('created_at',{ascending:false}).limit(100),
      transfers: supabase.from('wallet_transfers').select('*').order('created_at',{ascending:false}).limit(100),
      remittances: supabase.from('remittance_requests').select('*,beneficiaries(recipient_name,country_name,payout_method,bank_name,bank_account_reference,iban,mobile_number)').order('created_at',{ascending:false}).limit(100),
      cancellations: supabase.from('remittance_cancellation_requests').select('*,remittance_requests(amount_aed,status,payout_currency,user_id)').order('created_at',{ascending:false}).limit(100),
      refunds: supabase.from('refund_requests').select('*,remittance_requests(amount_aed,status,payout_currency,user_id)').order('created_at',{ascending:false}).limit(100),
      beneficiaries: supabase.from('beneficiaries').select('*').order('created_at',{ascending:false}).limit(100),
      reports: supabase.from('wallet_transactions').select('*').order('created_at',{ascending:false}).limit(100),
      support: supabase.from('support_tickets').select('*').order('created_at',{ascending:false}).limit(100),
      admins: supabase.from('user_roles').select('*').order('created_at',{ascending:false}).limit(100)
    };
    const query = queries[section];
    if (!query) { setModuleRows([]); setModuleLoading(false); return; }
    const {data,error}=await query;
    if(error)setDataError(error.message);
    setModuleRows(data||[]);
    if(section==='remittances'){const {data:pool,error:poolError}=await supabase.rpc('admin_get_remittance_pool_balances');if(poolError)setDataError(poolError.message);else if(pool?.[0])setRemittancePool({admin_pool_balance:Number(pool[0].admin_pool_balance||0),holding_balance:Number(pool[0].holding_balance||0)});}
    setModuleLoading(false);
  };

  const updateTicket = async (id: string, status: 'in_review'|'resolved'|'closed') => {
    setModuleBusy(id); setDataError('');
    const {error}=await supabase.from('support_tickets').update({status}).eq('id',id);
    if(error)setDataError(error.message); else await loadModule('support');
    setModuleBusy('');
  };
  const sendSupportReply = async (id: string) => {
    const reply = (supportReplies[id] || '').trim();
    if (reply.length < 2) { setDataError('Enter a reply of at least 2 characters.'); return; }
    setModuleBusy(id); setDataError('');
    const {error}=await supabase.from('support_tickets').update({staff_reply:reply}).eq('id',id);
    if(error) setDataError(error.message);
    else {
      setSupportReplies(old=>({...old,[id]:''}));
      const {error: emailError}=await supabase.functions.invoke('notify-support-reply',{body:{ticket_id:id}});
      if(emailError) setDataError('Reply saved, but the email alert was not sent. Email provider setup is still required.');
      await loadModule('support');
    }
    setModuleBusy('');
  };

  const reviewDeposit = async (id: string, decision: 'under_review'|'approved'|'rejected') => {
    if (decision === 'approved' && !depositConfirmed[id]) {
      setDataError('Tick the cleared-funds confirmation before approving this deposit.');
      return;
    }
    setModuleBusy(id); setDataError('');
    const {error}=await supabase.rpc('admin_review_deposit',{
      p_deposit_id:id,p_decision:decision,p_notes:(depositNotes[id]||'').trim()||null,
      p_confirmed_funds:decision==='approved' && depositConfirmed[id]===true
    });
    if(error)setDataError(error.message); else {
      setDepositConfirmed(old=>({...old,[id]:false}));
      const deposit = moduleRows.find(row => row.id === id);
      await loadModule('deposits'); await loadOverview();
      if (deposit && decision !== 'under_review') await sendCustomerPush(deposit.user_id, decision === 'approved' ? 'Deposit approved' : 'Deposit not approved', decision === 'approved' ? 'Your deposit has been verified and your wallet has been credited.' : 'Your deposit request was not approved. Open the app to review the details.', 'deposit_' + decision, id, '/wallet-history');
    }
    setModuleBusy('');
  };

  const processRemittance = async (id: string, action: 'process'|'reject'|'complete'|'fail'|'refund') => {
    const values = remittanceInputs[id] || {fee:'0',rate:'',recipient:'',reference:'',notes:''};
    if (action === 'process' && (!values.rate || !values.recipient || Number(values.fee) < 0 || Number(values.rate) <= 0 || Number(values.recipient) <= 0)) { setDataError('Enter a valid processing fee, exchange rate and recipient amount.'); return; }
    if (action === 'complete' && !values.reference.trim()) { setDataError('Enter the Remitly reference before completing the payout.'); return; }
    setModuleBusy(id); setDataError('');
    const {error}=await supabase.rpc('admin_process_remittance',{p_request_id:id,p_action:action,p_fee_aed:Number(values.fee||0),p_exchange_rate:values.rate?Number(values.rate):null,p_recipient_amount:values.recipient?Number(values.recipient):null,p_remittance_reference:values.reference.trim()||null,p_notes:values.notes.trim()||null});
    if(error)setDataError(error.message); else {
      const {error:emailError}=await supabase.functions.invoke('notify-remittance-status',{body:{request_id:id}});
      if(emailError)setDataError('Remittance status saved, but the customer email could not be sent. Check Resend configuration and function logs.');
      const remittance = moduleRows.find(row => row.id === id);
      await loadModule('remittances'); await loadOverview();
      if (remittance) {
        const pushCopy: Record<string, {title:string;body:string}> = {
          process: { title: 'Remittance processing', body: 'Your remittance is now being processed.' },
          reject: { title: 'Remittance rejected', body: 'Your remittance was rejected and the eligible amount has been returned to your wallet.' },
          complete: { title: 'Remittance completed', body: 'Your remittance payout has been marked completed.' },
          fail: { title: 'Remittance update', body: 'Your remittance payout could not be completed. Please check the app for the next steps.' },
          refund: { title: 'Refund processed', body: 'Your remittance refund has been credited to your Flash Remit wallet.' },
        };
        const copy = pushCopy[action];
        await sendCustomerPush(remittance.user_id, copy.title, copy.body, 'remittance_' + action, id, '/remittance-history');
      }
    }
    setModuleBusy('');
  };

  const reviewCancellation = async (row: any, decision: 'approved'|'rejected') => {
    const confirmed = cancellationPayoutConfirmed[row.id] === true;
    if (decision === 'approved' && row.remittance_requests?.status === 'processing' && !confirmed) { setDataError('Confirm the external payout has not been sent before approving cancellation.'); return; }
    setModuleBusy(row.id); setDataError('');
    const { error } = await supabase.rpc('admin_review_remittance_cancellation', { p_cancellation_id: row.id, p_decision: decision, p_notes: (depositNotes[row.id] || '').trim() || null, p_confirm_payout_not_sent: confirmed });
    if (error) setDataError(error.message);
    else {
      await sendCustomerPush(row.user_id, decision === 'approved' ? 'Transfer cancellation approved' : 'Transfer cancellation declined', decision === 'approved' ? 'Your cancellation request was approved and the eligible amount was returned to your wallet.' : 'Your cancellation request was declined. Open the app for details.', 'cancellation_' + decision, row.remittance_request_id, '/remittance-history');
      await loadModule('cancellations');
    }
    setModuleBusy('');
  };
  const processRefundRequest = async (row: any, decision: 'approved'|'rejected') => {
    setModuleBusy(row.id); setDataError('');
    const { error } = await supabase.rpc('admin_process_refund', { p_refund_request_id: row.id, p_decision: decision, p_notes: (depositNotes[row.id] || '').trim() || null });
    if (error) setDataError(error.message);
    else {
      await sendCustomerPush(row.user_id, decision === 'approved' ? 'Refund processed' : 'Refund request declined', decision === 'approved' ? 'Your refund has been credited to your Flash Remit wallet.' : 'Your refund request was declined. Open the app for details.', 'refund_request_' + decision, row.remittance_request_id, '/refunds');
      await loadModule('refunds');
    }
    setModuleBusy('');
  };

  const openDepositReceipt = async (path: string) => {
    const {data,error}=await supabase.storage.from('flash-remit-deposits').createSignedUrl(path,60);
    if(error){setDataError(error.message);return;}
    if(data?.signedUrl) await Linking.openURL(data.signedUrl);
  };
  useEffect(() => {
    if (!allowed) return;
    if (active === 'overview') loadOverview();
    if (active === 'notifications') loadNotifications();
    if (active === 'kyc') loadKyc();
    if (['customers','deposits','addFunds','wallets','transfers','remittances','cancellations','refunds','beneficiaries','reports','support','admins'].includes(active)) loadModule(active);
  }, [allowed, active]);
  useEffect(() => {
    if (!allowed) return;
    const channel = supabase.channel('flash-remit-admin-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_notifications' }, () => { loadOverview(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deposit_requests' }, () => { if (['deposits','addFunds'].includes(active)) loadModule(active); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'support_tickets' }, () => { if (active === 'support') loadModule('support'); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'remittance_requests' }, () => { if (['remittances','cancellations','refunds'].includes(active)) loadModule(active); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'remittance_cancellation_requests' }, () => { if (active === 'cancellations') loadModule('cancellations'); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'refund_requests' }, () => { if (active === 'refunds') loadModule('refunds'); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [allowed, active]);
  const current = sections.find(item => item.key === active)!;

  if (checking) return <View style={s.loading}><ActivityIndicator color="#596B80" size="large"/><Text style={s.muted}>Checking administrator access…</Text></View>;
  if (!allowed) return <SafeAreaView style={s.denied}><View style={s.deniedCard}>
    <Text style={s.brand}>FLASH <Text style={{color:Platform.OS==='android'?'#D7A94B':'#596B80'}}>REMIT</Text></Text>
    <Text style={s.deniedTitle}>Administrator access required</Text>
    <Text style={s.muted}>This account does not have an assigned administrator role. Customer accounts cannot access the admin workspace.</Text>
    <Pressable style={s.primaryBtn} onPress={signOut}><Text style={s.primaryText}>Sign out</Text></Pressable>
  </View></SafeAreaView>;

  return <SafeAreaView style={s.app}>
    {!compact && <View style={s.sidebar}>
      <View style={s.brandWrap}><Image source={require('../../assets/flash-remit-icon.png')} style={s.adminBrandLogo} resizeMode="contain"/><View><Text style={s.brandSide}>FLASH REMIT</Text><Text style={s.sideCaption}>ADMIN CONSOLE</Text></View></View>
      <Text style={s.menuCaption}>WORKSPACE</Text>
      {sections.filter(item => item.key !== 'support' || ['super_admin','admin','operations'].includes(adminRole)).slice(0, 8).map(item => <Pressable key={item.key} onPress={() => setActive(item.key)} style={[s.navItem, active === item.key && s.navActive]}>
        <Text style={[s.navMark, active === item.key && s.navTextActive]}>{item.mark}</Text><Text style={[s.navLabel, active === item.key && s.navTextActive]}>{item.label}{item.key === 'notifications' && unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}</Text>
        {active === item.key && <View style={s.activeRail}/>}
      </Pressable>)}
      <Text style={[s.menuCaption,{marginTop:26}]}>ADMINISTRATION</Text>
      {sections.filter(item => item.key !== 'support' || ['super_admin','admin','operations'].includes(adminRole)).slice(8).map(item => <Pressable key={item.key} onPress={() => setActive(item.key)} style={[s.navItem, active === item.key && s.navActive]}>
        <Text style={[s.navMark, active === item.key && s.navTextActive]}>{item.mark}</Text><Text style={[s.navLabel, active === item.key && s.navTextActive]}>{item.label}</Text>
      </Pressable>)}
      <View style={s.sideBottom}><View style={s.secureDot}/><Text style={s.secureText}>Secure admin workspace</Text><Text style={s.sideVersion}>FLASH REMIT • OPERATIONS</Text></View>
    </View>}
    <View style={s.main}>
      <View style={s.topbar}>
        {compact ? <View style={s.compactBrand}><Image source={require('../../assets/flash-remit-icon.png')} style={s.compactBrandLogo} resizeMode="contain"/><Text style={s.brand}>FLASH <Text style={{color:'#596B80'}}>REMIT</Text></Text></View> : <View><Text style={s.breadcrumb}>ADMINISTRATION  /  {current.label.toUpperCase()}</Text><Text style={s.topTitle}>Operations workspace</Text></View>}
        <View style={s.topRight}><View style={s.avatar}><Text style={s.avatarText}>{adminEmail.slice(0,1).toUpperCase() || 'A'}</Text></View><View style={s.accountText}><Text style={s.accountName}>Administrator</Text><Text style={s.accountEmail}>{adminEmail}</Text></View><Pressable onPress={signOut} style={s.signOut}><Text style={s.signOutText}>Sign out</Text></Pressable></View>
      </View>
      {Platform.OS !== 'android' && compact && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.mobileNav} contentContainerStyle={{paddingHorizontal:16,gap:8}}>
        {sections.filter(item => item.key !== 'support' || ['super_admin','admin','operations'].includes(adminRole)).map(item=><Pressable key={item.key} onPress={()=>setActive(item.key)} style={[s.mobileNavItem,active===item.key&&s.mobileNavActive]}><Text style={[s.mobileNavText,active===item.key&&{color:'#fff'}]}>{item.label}{item.key === 'notifications' && unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}</Text></Pressable>)}
      </ScrollView>}
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.headingRow}><View><Text style={s.eyebrow}>FLASH REMIT • UAE OPERATIONS</Text><Text style={s.pageTitle}>{current.label}</Text><Text style={s.pageSub}>{active==='overview'?'A clear view of compliance, deposits and transfer operations.':'Manage '+current.label.toLowerCase()+' in the Flash Remit operations workspace.'}</Text></View><View style={s.livePill}><View style={s.liveDot}/><Text style={s.liveText}>ADMIN AREA</Text></View></View>
        {dataError ? <View style={s.errorBox}><Text style={s.errorText}>{dataError}</Text></View> : null}
        {active === 'overview' ? <>
          <View style={s.panelHead}><Text style={s.panelTitle}>Live operational summary</Text><Pressable onPress={loadOverview} style={s.refreshBtn}><Text style={s.refreshText}>{refreshing ? 'Refreshing…' : 'Refresh'}</Text></Pressable></View>
          <View style={s.statsGrid}>
            {[
              ['Customers',metrics.customers,'Registered customer profiles'],
              ['KYC pending',metrics.kyc,'Awaiting compliance review'],
              ['Deposits pending',metrics.deposits,'Awaiting funds verification'],
              ['Wallet transfers',metrics.transfers,'Internal AED wallet transfers'],
            ].map(([label,value,caption])=><View key={label} style={s.statCard}><Text style={s.statLabel}>{label}</Text><Text style={s.statValue}>{value}</Text><Text style={s.statCaption}>{caption}</Text></View>)}
          </View>
          <View style={s.panel}><Text style={s.panelTitle}>Admin notifications</Text><Text style={s.panelSub}>Recent events recorded by the database.</Text>
            {notifications.length ? notifications.slice(0,6).map(n=><Pressable key={n.id} onPress={()=>openNotification(n)} style={s.notificationRow}><View style={s.panelHead}><Text style={s.queueTitle}>{n.title}</Text><Text style={s.statusText}>{n.is_read ? 'READ' : 'NEW'}</Text></View><Text style={s.queueDesc}>{n.body}</Text><Text style={s.dateText}>{new Date(n.created_at).toLocaleString()}</Text></Pressable>) : <Text style={s.panelSub}>No notifications have been recorded yet.</Text>}
            <Pressable onPress={()=>setActive('notifications')} style={[s.refreshBtn,{alignSelf:'flex-start',marginTop:10}]}><Text style={s.refreshText}>Open all notifications</Text></Pressable>
          </View>
          <View style={s.panel}><Text style={s.panelTitle}>Priority work queue</Text>
            {[['Identity verification','Open customer KYC submissions','kyc'],['Deposit verification','View pending deposit requests','deposits']].map(([title,desc,key])=><Pressable key={key} onPress={()=>setActive(key as SectionKey)} style={s.queueRow}><View style={s.queueIcon}><Text style={s.queueIconText}>{key==='kyc'?'ID':'AED'}</Text></View><View style={{flex:1}}><Text style={s.queueTitle}>{title}</Text><Text style={s.queueDesc}>{desc}</Text></View><Text style={s.queueArrow}>›</Text></Pressable>)}
          </View>
        </> : active === 'notifications' ? <View style={s.panel}>
          <View style={s.panelHead}><View><Text style={s.panelTitle}>Notification inbox</Text><Text style={s.panelSub}>{unreadNotifications} unread · New deposit and KYC submissions appear here automatically.</Text></View><Pressable onPress={loadNotifications} style={s.refreshBtn}><Text style={s.refreshText}>Refresh</Text></Pressable></View>
          {notifications.length ? notifications.map(item=><View key={item.id} style={s.notificationRow}>
            <Pressable onPress={()=>openNotification(item)}><View style={s.panelHead}><Text style={s.queueTitle}>{item.title}</Text><Text style={s.statusText}>{item.is_read ? 'READ' : 'NEW'}</Text></View><Text style={s.queueDesc}>{item.body}</Text><Text style={s.dateText}>{new Date(item.created_at).toLocaleString()}</Text></Pressable>
            {!item.is_read && <Pressable onPress={()=>markNotificationRead(item.id)} style={[s.refreshBtn,{alignSelf:'flex-start',marginTop:9}]}><Text style={s.refreshText}>Mark as read</Text></Pressable>}
          </View>) : <Text style={s.panelSub}>No notifications yet. New customer deposit and KYC submissions will appear here.</Text>}
        </View> : active === 'kyc' ? <View style={s.panel}>
          <View style={s.panelHead}><View><Text style={s.panelTitle}>Customer KYC applications</Text><Text style={s.panelSub}>Latest 50 applications. Only authorized compliance roles can change a decision.</Text></View><Pressable onPress={loadKyc} style={s.refreshBtn}><Text style={s.refreshText}>{kycLoading ? 'Loading…' : 'Refresh'}</Text></Pressable></View>
          {kycLoading ? <ActivityIndicator color="#596B80" style={{margin:20}}/> : kycRows.length ? kycRows.map(row=><View key={row.id} style={s.kycCard}>
            <View style={s.panelHead}><Text style={s.queueTitle}>{row.legal_name || 'Name not supplied'}</Text><Text style={s.statusText}>{String(row.status || '').toUpperCase()}</Text></View>
            <Text style={s.queueDesc}>{row.email || 'No email'}  •  {row.mobile_number || 'No mobile'}</Text>\n            <Text style={s.detailText}>Date of birth: {row.date_of_birth || '—'}  |  Nationality: {row.nationality || '—'}</Text>
            <Text style={s.detailText}>Emirates ID: {row.emirates_id_number || row.document_reference || '—'}</Text>
            <Text style={s.detailText}>Issue: {row.emirates_id_issue_date || '—'}  |  Expiry: {row.emirates_id_expiry_date || '—'}</Text>
            <Text style={s.detailText}>Employer: {row.employer_name || '—'}  |  Monthly salary: {row.monthly_salary_aed ? 'AED '+row.monthly_salary_aed : '—'}</Text>
            <Text style={s.detailText}>Submitted: {row.submitted_at || row.created_at ? new Date(row.submitted_at || row.created_at).toLocaleString() : '—'}</Text>
            <TextInput value={notes[row.id] ?? row.admin_notes ?? ''} onChangeText={value=>setNotes(old=>({...old,[row.id]:value}))} placeholder="Internal review notes" multiline style={s.notesInput}/>
            {['super_admin','admin','compliance'].includes(adminRole) ? <View style={s.actionRow}>
              <Pressable disabled={reviewBusy===row.id} onPress={()=>reviewKyc(row.id,'under_review')} style={s.secondaryAction}><Text style={s.secondaryActionText}>Mark reviewing</Text></Pressable>
              <Pressable disabled={reviewBusy===row.id} onPress={()=>reviewKyc(row.id,'rejected')} style={s.rejectAction}><Text style={s.rejectActionText}>Reject</Text></Pressable>
              <Pressable disabled={reviewBusy===row.id} onPress={()=>reviewKyc(row.id,'approved')} style={s.approveAction}><Text style={s.approveActionText}>{reviewBusy===row.id?'Saving…':'Approve'}</Text></Pressable>
            </View> : <Text style={s.panelSub}>Your role can view applications but cannot approve or reject them.</Text>}
          </View>) : <Text style={s.panelSub}>No KYC applications found.</Text>}
        </View> : active === 'remittances' ? <View style={s.panel}>
          <View style={s.panelHead}><View><Text style={s.panelTitle}>International remittance requests</Text><Text style={s.panelSub}>Customer wallets are debited at submission. Pending funds remain in holding; the admin pool is credited only when payout is confirmed complete.</Text></View><Pressable onPress={()=>loadModule('remittances')} style={s.refreshBtn}><Text style={s.refreshText}>{moduleLoading?'Loading…':'Refresh'}</Text></Pressable></View>
          {<View style={s.statsGrid}><View style={s.statCard}><Text style={s.statLabel}>ADMIN POOL BALANCE</Text><Text style={s.statValue}>AED {remittancePool.admin_pool_balance.toLocaleString('en-AE',{minimumFractionDigits:2,maximumFractionDigits:2})}</Text><Text style={s.statCaption}>Completed remittances credited to the pool</Text></View><View style={s.statCard}><Text style={s.statLabel}>FUNDS IN HOLDING</Text><Text style={s.statValue}>AED {remittancePool.holding_balance.toLocaleString('en-AE',{minimumFractionDigits:2,maximumFractionDigits:2})}</Text><Text style={s.statCaption}>Customer debits awaiting completion or refund</Text></View></View>}
          {moduleLoading ? <ActivityIndicator color="#596B80" style={{margin:20}}/> : moduleRows.length ? moduleRows.map(row=>{
            const v=remittanceInputs[row.id]||{fee:String(row.fee_aed??0),rate:String(row.exchange_rate??''),recipient:String(row.recipient_amount??''),reference:row.remittance_reference||'',notes:row.admin_notes||''};
            const set=(key:string,value:string)=>setRemittanceInputs(old=>({...old,[row.id]:{...(old[row.id]||v),[key]:value}}));
            return <View key={row.id} style={s.recordRow}>
              <View style={s.panelHead}><Text style={s.queueTitle}>AED {Number(row.amount_aed).toFixed(2)} request</Text><Text style={s.statusText}>{String(row.status).toUpperCase()}</Text></View>
              <Text style={s.queueDesc}>Customer: {row.user_id} · Beneficiary: {row.beneficiaries?.recipient_name || row.beneficiary_id} · {row.beneficiaries?.country_name || ''}</Text>
              <Text style={s.detailText}>Transfer: AED {Number(row.amount_aed||0).toFixed(2)} · Fee: AED {Number(row.fee_aed||0).toFixed(2)} · Total collected: AED {Number(row.total_payable_aed||0).toFixed(2)}</Text>
              <Text style={s.detailText}>Payout currency: {row.payout_currency} · Quoted rate: {row.exchange_rate||'—'} · Estimated recipient amount: {row.recipient_amount?Number(row.recipient_amount).toFixed(2):'—'} {row.payout_currency} · Submitted: {new Date(row.created_at).toLocaleString()}</Text>
              {['pending','processing'].includes(row.status) ? <>
                <Text style={s.detailText}>Customer fee locked at submission: AED {Number(row.fee_aed||0).toFixed(2)} (includes VAT where applicable).</Text>
                <TextInput value={v.rate} onChangeText={x=>set('rate',x)} placeholder="Actual Remitly exchange rate" keyboardType="decimal-pad" style={s.notesInput}/>
                <TextInput value={v.recipient} onChangeText={x=>set('recipient',x)} placeholder={`Recipient amount (${row.payout_currency})`} keyboardType="decimal-pad" style={s.notesInput}/>
                <TextInput value={v.reference} onChangeText={x=>set('reference',x)} placeholder="Remitly transaction reference" style={s.notesInput}/>
                <TextInput value={v.notes} onChangeText={x=>set('notes',x)} placeholder="Internal processing notes" multiline style={s.notesInput}/>
                <View style={s.actionRow}>
                  {row.status==='pending' ? <>
                    <Pressable disabled={moduleBusy===row.id} onPress={()=>processRemittance(row.id,'reject')} style={s.rejectAction}><Text style={s.rejectActionText}>Reject & refund</Text></Pressable>
                    <Pressable disabled={moduleBusy===row.id} onPress={()=>processRemittance(row.id,'process')} style={s.approveAction}><Text style={s.approveActionText}>{moduleBusy===row.id?'Saving…':'Approve for processing'}</Text></Pressable>
                  </> : <>
                    <Pressable disabled={moduleBusy===row.id} onPress={()=>processRemittance(row.id,'fail')} style={s.rejectAction}><Text style={s.rejectActionText}>Mark failed</Text></Pressable>
                    <Pressable disabled={moduleBusy===row.id} onPress={()=>processRemittance(row.id,'complete')} style={s.approveAction}><Text style={s.approveActionText}>{moduleBusy===row.id?'Saving…':'Confirm payout completed'}</Text></Pressable>
                  </>}
                </View>
              </> : row.status==='failed' ? <>
                <Text style={s.detailText}>Payout marked failed. Refund must be separately confirmed by an authorized administrator.</Text>
                <TextInput value={v.notes} onChangeText={x=>set('notes',x)} placeholder="Refund notes" multiline style={s.notesInput}/>
                <Pressable disabled={moduleBusy===row.id} onPress={()=>processRemittance(row.id,'refund')} style={s.approveAction}><Text style={s.approveActionText}>Refund AED wallet</Text></Pressable>
              </> : <Text style={s.detailText}>Fee: AED {Number(row.fee_aed).toFixed(2)} · Rate: {row.exchange_rate||'—'} · Recipient receives: {row.recipient_amount?Number(row.recipient_amount).toFixed(2):'—'} {row.payout_currency} · Remitly ref: {row.remittance_reference||'—'}{row.wallet_debit_transaction_id?' · Wallet debit recorded':''}{row.wallet_refund_transaction_id?' · Wallet refund recorded':''}</Text>}
            </View>;
          }) : <Text style={s.panelSub}>No international remittance requests yet.</Text>}
        </View>
        : active === 'cancellations' || active === 'refunds' ? <View style={s.panel}>
          <View style={s.panelHead}><View><Text style={s.panelTitle}>{current.label}</Text><Text style={s.panelSub}>Customer requests are reviewed with a reason and a recorded administrator decision.</Text></View><Pressable onPress={()=>loadModule(active)} style={s.refreshBtn}><Text style={s.refreshText}>{moduleLoading?'Loading…':'Refresh'}</Text></Pressable></View>
          {moduleLoading ? <ActivityIndicator color="#596B80" style={{margin:20}}/> : moduleRows.length ? moduleRows.map(row=><View key={row.id} style={s.recordRow}>
            <View style={s.panelHead}><Text style={s.queueTitle}>AED {Number(row.remittance_requests?.amount_aed||0).toFixed(2)} · {row.remittance_request_id.slice(0,8)}</Text><Text style={s.statusText}>{String(row.status).toUpperCase()}</Text></View>
            <Text style={s.detailText}>Customer: {row.user_id} · Remittance status: {row.remittance_requests?.status || '—'} · Submitted: {new Date(row.created_at).toLocaleString()}</Text>
            <Text style={s.detailText}>Customer reason: {row.reason}</Text>
            <TextInput value={depositNotes[row.id]||''} onChangeText={v=>setDepositNotes(old=>({...old,[row.id]:v}))} placeholder="Administrator decision notes" multiline style={s.notesInput}/>
            {row.status === 'pending' ? <>
              {active === 'cancellations' && row.remittance_requests?.status === 'processing' ? <Pressable onPress={()=>setCancellationPayoutConfirmed(old=>({...old,[row.id]:!old[row.id]}))} style={s.confirmRow}><Text style={s.confirmMark}>{cancellationPayoutConfirmed[row.id]?'☑':'☐'}</Text><Text style={s.detailText}>I confirm the external payout has not been sent.</Text></Pressable> : null}
              <View style={s.actionRow}>
                <Pressable disabled={moduleBusy===row.id} onPress={()=>active==='cancellations'?reviewCancellation(row,'rejected'):processRefundRequest(row,'rejected')} style={s.rejectAction}><Text style={s.rejectActionText}>Reject request</Text></Pressable>
                <Pressable disabled={moduleBusy===row.id || (active==='cancellations' && row.remittance_requests?.status==='processing' && !cancellationPayoutConfirmed[row.id])} onPress={()=>active==='cancellations'?reviewCancellation(row,'approved'):processRefundRequest(row,'approved')} style={s.approveAction}><Text style={s.approveActionText}>{moduleBusy===row.id?'Saving…':active==='cancellations'?'Approve & refund':'Approve & process refund'}</Text></Pressable>
              </View>
            </> : <Text style={s.detailText}>Reviewed: {row.reviewed_at ? new Date(row.reviewed_at).toLocaleString() : '—'} · Notes: {row.admin_notes || '—'}</Text>}
          </View>) : <Text style={s.panelSub}>No {active==='cancellations'?'cancellation':'refund'} requests yet.</Text>}
        </View>
        : active === 'deposits' || active === 'addFunds' || active === 'transfers' ? <View style={s.panel}>
          <View style={s.panelHead}><View><Text style={s.panelTitle}>{current.label}</Text><Text style={s.panelSub}>{active==='transfers'?'Internal AED wallet transfers recorded in the ledger. These are not international payouts.':active==='addFunds'?'Review customer add-funds requests and credit only after confirming cleared funds.':'Review deposit evidence and credit only after independently confirming cleared funds.'}</Text></View><Pressable onPress={()=>loadModule(active)} style={s.refreshBtn}><Text style={s.refreshText}>{moduleLoading?'Loading…':'Refresh'}</Text></Pressable></View>
          {moduleLoading ? <ActivityIndicator color="#596B80" style={{margin:20}}/> : moduleRows.length ? moduleRows.map(row=><View key={row.id} style={s.recordRow}>
            {active!=='transfers' ? <>
              <View style={s.panelHead}><Text style={s.queueTitle}>AED {Number(row.amount).toLocaleString('en-AE',{minimumFractionDigits:2})}</Text><Text style={s.statusText}>{String(row.status).toUpperCase()}</Text></View>
              <Text style={s.queueDesc}>{row.payment_option || row.deposit_method.replace('_',' ')} · Customer: {row.user_id}</Text>
              <Text style={s.detailText}>Payment reference: {row.payment_reference||'—'} · Submitted: {new Date(row.created_at).toLocaleString()}</Text>
              <Pressable onPress={()=>openDepositReceipt(row.receipt_path)} style={s.refreshBtn}><Text style={s.refreshText}>View private receipt</Text></Pressable>
              {['pending','under_review'].includes(row.status) ? <>
                <TextInput value={depositNotes[row.id]||''} onChangeText={v=>setDepositNotes(old=>({...old,[row.id]:v}))} placeholder="Internal review notes" multiline style={s.notesInput}/>
                <Pressable onPress={()=>setDepositConfirmed(old=>({...old,[row.id]:!old[row.id]}))} style={s.confirmRow}><Text style={s.confirmMark}>{depositConfirmed[row.id]?'☑':'☐'}</Text><Text style={s.detailText}>I independently confirm cleared funds have actually arrived.</Text></Pressable>
                <View style={s.actionRow}>
                  <Pressable disabled={moduleBusy===row.id} onPress={()=>reviewDeposit(row.id,'under_review')} style={s.secondaryAction}><Text style={s.secondaryActionText}>Mark reviewing</Text></Pressable>
                  <Pressable disabled={moduleBusy===row.id} onPress={()=>reviewDeposit(row.id,'rejected')} style={s.rejectAction}><Text style={s.rejectActionText}>Reject</Text></Pressable>
                  <Pressable disabled={moduleBusy===row.id||!depositConfirmed[row.id]} onPress={()=>reviewDeposit(row.id,'approved')} style={[s.approveAction,(!depositConfirmed[row.id]||moduleBusy===row.id)&&{opacity:.4}]}><Text style={s.approveActionText}>{moduleBusy===row.id?'Saving…':'Approve & credit wallet'}</Text></Pressable>
                </View>
              </> : <Text style={s.panelSub}>Reviewed. Wallet credit transaction: {row.wallet_transaction_id||'—'}</Text>}
            </> : <>
              <View style={s.panelHead}><Text style={s.queueTitle}>AED {Number(row.amount).toFixed(2)} internal transfer</Text><Text style={s.statusText}>{String(row.status).toUpperCase()}</Text></View>
              <Text style={s.detailText}>Sender: {row.sender_user_id}</Text><Text style={s.detailText}>Recipient: {row.recipient_user_id}</Text><Text style={s.detailText}>Reference: {row.id} · {new Date(row.created_at).toLocaleString()}</Text>
            </>}
          </View>) : <Text style={s.panelSub}>No records found.</Text>}
        </View>
        : active === 'settings' ? <View style={s.panel}><Text style={s.panelTitle}>Platform settings</Text><Text style={s.panelSub}>No live FX provider, payout partner or regulatory configuration is enabled. Configure these only after partner and regulatory approvals.</Text><View style={s.moduleLine}><Text style={s.moduleLineText}>Transfers and exchange-rate execution are deliberately disabled.</Text></View></View>
        : <View style={s.panel}>
          <View style={s.panelHead}><View><Text style={s.panelTitle}>{current.label}</Text><Text style={s.panelSub}>Live records from Supabase. Showing up to 100 latest rows.</Text></View><Pressable onPress={()=>loadModule(active)} style={s.refreshBtn}><Text style={s.refreshText}>{moduleLoading?'Loading…':'Refresh'}</Text></Pressable></View>
          {moduleLoading ? <ActivityIndicator color="#596B80" style={{margin:20}}/> : moduleRows.length ? moduleRows.map(row=><View key={row.id || row.user_id} style={s.recordRow}>
            {active === 'customers' ? <>
              <Text style={s.queueTitle}>{row.full_name || 'Customer name not supplied'}</Text><Text style={s.queueDesc}>Customer ID: {row.user_id}</Text><Text style={s.detailText}>Mobile: {row.phone || '—'}  •  Joined: {row.created_at ? new Date(row.created_at).toLocaleDateString() : '—'}</Text>
            </> : active === 'wallets' ? <>
              <View style={s.panelHead}><Text style={s.queueTitle}>{row.currency} wallet</Text><Text style={s.statusText}>{String(row.status).toUpperCase()}</Text></View><Text style={s.queueDesc}>Customer: {row.user_id}</Text><Text style={s.detailText}>Wallet ID: {row.id}  •  Created: {new Date(row.created_at).toLocaleDateString()}</Text>
            </> : active === 'reports' ? <>
              <View style={s.panelHead}><Text style={s.queueTitle}>{row.entry_type.replace('_',' ').toUpperCase()} · {row.currency} {Number(row.amount).toFixed(2)}</Text><Text style={s.statusText}>{String(row.status).toUpperCase()}</Text></View><Text style={s.queueDesc}>Customer: {row.user_id}</Text><Text style={s.detailText}>{row.description || 'Ledger entry'}  •  {new Date(row.created_at).toLocaleString()}</Text><Text style={s.detailText}>Reference: {row.reference_type || '—'} / {row.reference_id || '—'}</Text>
            </> : active === 'beneficiaries' ? <>
              <Text style={s.queueTitle}>{row.recipient_name}</Text><Text style={s.queueDesc}>{row.country_name} ({row.country_code}) · {row.payout_currency}</Text><Text style={s.detailText}>Method: {row.payout_method.replace('_',' ')}  •  Bank: {row.bank_name || '—'}</Text><Text style={s.detailText}>Customer: {row.user_id}</Text>
            </> : active === 'support' ? <>
              <View style={s.panelHead}><Text style={s.queueTitle}>{row.subject}</Text><Text style={s.statusText}>{String(row.status).toUpperCase()}</Text></View>
              <Text style={s.queueDesc}>{row.category} · Customer: {row.user_id} · Submitted: {new Date(row.created_at).toLocaleString()}</Text>
              <Text style={s.detailText}>{row.description}</Text>
              {row.staff_reply ? <View style={s.moduleLine}><Text style={s.moduleLineText}>LATEST STAFF REPLY · {row.staff_replied_at ? new Date(row.staff_replied_at).toLocaleString() : ''}</Text><Text style={s.detailText}>{row.staff_reply}</Text></View> : <Text style={s.panelSub}>No staff reply has been sent yet.</Text>}
              <TextInput value={supportReplies[row.id] ?? ''} onChangeText={value=>setSupportReplies(old=>({...old,[row.id]:value}))} placeholder="Write a reply visible to the customer" multiline style={s.notesInput}/>
              <View style={s.actionRow}><Pressable disabled={moduleBusy===row.id} onPress={()=>sendSupportReply(row.id)} style={s.approveAction}><Text style={s.approveActionText}>{moduleBusy===row.id?'Sending…':'Send reply'}</Text></Pressable>{(['in_review','resolved','closed'] as const).map(status=><Pressable key={status} disabled={moduleBusy===row.id} onPress={()=>updateTicket(row.id,status)} style={s.secondaryAction}><Text style={s.secondaryActionText}>{status.replace('_',' ')}</Text></Pressable>)}</View>
            </> : <Text style={s.detailText}>{JSON.stringify(row)}</Text>}
          </View>) : <Text style={s.panelSub}>No records found in this section yet.</Text>}
        </View>}
        <Text style={s.footer}>FLASH REMIT ADMIN CONSOLE  •  ACCESS CONTROLLED  •  UAE</Text>
      </ScrollView>
      {Platform.OS === 'android' && compact && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.mobileNav} contentContainerStyle={{paddingHorizontal:10,gap:7,alignItems:'center'}}>
        {sections.filter(item => item.key !== 'support' || ['super_admin','admin','operations'].includes(adminRole)).map(item=><Pressable key={item.key} onPress={()=>setActive(item.key)} style={[s.mobileNavItem,active===item.key&&s.mobileNavActive]}><Text style={[s.mobileNavText,active===item.key&&{color:'#17283D'}]}>{item.label}</Text></Pressable>)}
      </ScrollView>}
    </View>
  </SafeAreaView>;
}

const s=StyleSheet.create({
 recordRow:{borderTopWidth:1,borderTopColor:'#E9EDF1',paddingTop:14,marginTop:14},
 app:{flex:1,flexDirection:'row',backgroundColor:Platform.OS==='android'?'#F7F4EC':'#F5F6F7'},loading:{flex:1,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:Platform.OS==='android'?'#F7F4EC':'#F5F6F7'},muted:{color:'#718096',fontSize:14,lineHeight:22},
 sidebar:{width:258,backgroundColor:Platform.OS==='android'?'#101D2D':'#252B33',paddingHorizontal:17,paddingTop:25,paddingBottom:18},
 brandWrap:{flexDirection:'row',alignItems:'center',gap:11,paddingHorizontal:7,marginBottom:40},adminBrandLogo:{width:42,height:42},compactBrand:{flexDirection:'row',alignItems:'center',gap:8},compactBrandLogo:{width:30,height:30},brandSide:{fontSize:14,fontWeight:'900',letterSpacing:1,color:'#FFFFFF'},sideCaption:{fontSize:9,fontWeight:'800',letterSpacing:1.6,color:'#8291AB',marginTop:4},
 menuCaption:{fontSize:9,fontWeight:'900',letterSpacing:1.5,color:'#71819C',paddingHorizontal:11,marginBottom:10},navItem:{height:44,borderRadius:9,flexDirection:'row',alignItems:'center',paddingHorizontal:11,marginBottom:4,gap:12,position:'relative'},navActive:{backgroundColor:Platform.OS==='android'?'#263B52':'#394653'},navMark:{fontSize:17,color:'#93A3BE',width:19,textAlign:'center'},navLabel:{fontSize:12,color:'#B8C4D7',fontWeight:'600'},navTextActive:{color:'#FFFFFF',fontWeight:'800'},activeRail:{position:'absolute',right:0,top:10,bottom:10,width:3,backgroundColor:'#AAB4BF',borderRadius:3},
 sideBottom:{marginTop:'auto',padding:13,borderTopWidth:1,borderTopColor:'#2A3B57'},secureDot:{width:7,height:7,borderRadius:5,backgroundColor:'#42C99A',marginRight:7},secureText:{fontSize:10,color:'#C7D2E3',fontWeight:'700',marginTop:-10,marginLeft:14},sideVersion:{fontSize:8,color:'#71819C',letterSpacing:1,marginTop:12},
 main:{flex:1,minWidth:0},topbar:{height:82,backgroundColor:Platform.OS==='android'?'#101D2D':'#fff',borderBottomWidth:1,borderBottomColor:'#E9EEF5',paddingHorizontal:30,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},breadcrumb:{fontSize:9,color:'#8491A5',fontWeight:'800',letterSpacing:1.3},topTitle:{fontSize:16,fontWeight:'800',color:'#1A2943',marginTop:5},topRight:{flexDirection:'row',alignItems:'center',gap:10},avatar:{width:34,height:34,borderRadius:18,backgroundColor:'#EEF0F2',alignItems:'center',justifyContent:'center'},avatarText:{color:Platform.OS==='android'?'#D7A94B':'#596B80',fontWeight:'900'},accountText:{maxWidth:190},accountName:{fontSize:11,color:Platform.OS==='android'?'#FFFFFF':'#20304B',fontWeight:'800'},accountEmail:{fontSize:9,color:Platform.OS==='android'?'#C2CBD6':'#8591A3',marginTop:3},signOut:{paddingVertical:9,paddingHorizontal:13,borderWidth:1,borderColor:Platform.OS==='android'?'#526176':'#E1E7F0',borderRadius:8,marginLeft:8},signOutText:{fontSize:10,fontWeight:'800',color:Platform.OS==='android'?'#D7A94B':'#46546A'},
 mobileNav:{height:58,maxHeight:58,backgroundColor:Platform.OS==='android'?'#101D2D':'#fff',borderTopWidth:1,borderTopColor:'#29394D'},mobileNavItem:{paddingVertical:10,paddingHorizontal:12,borderRadius:8,backgroundColor:Platform.OS==='android'?'#26384D':'#F1F2F3',alignSelf:'center'},mobileNavActive:{backgroundColor:Platform.OS==='android'?'#D7A94B':'#596B80'},mobileNavText:{fontSize:10,color:Platform.OS==='android'?'#D5DCE5':'#536178',fontWeight:'700'},
 content:{paddingHorizontal:Platform.OS==='web'?30:18,paddingTop:Platform.OS==='web'?30:20,paddingBottom:45,maxWidth:1500,width:'100%',alignSelf:'center'},headingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:24},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.5,color:Platform.OS==='android'?'#D7A94B':'#596B80'},pageTitle:{fontSize:29,fontWeight:'900',color:Platform.OS==='android'?'#17283D':'#182742',marginTop:7},pageSub:{fontSize:12,color:'#7B879A',marginTop:6,lineHeight:19},livePill:{flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:11,paddingVertical:8,borderRadius:20,backgroundColor:'#F0F2F4'},liveDot:{width:6,height:6,borderRadius:4,backgroundColor:'#758394'},liveText:{fontSize:8,color:'#536273',fontWeight:'900',letterSpacing:1},
 notice:{backgroundColor:'#F3F4F5',borderWidth:1,borderColor:'#E4E6E8',borderRadius:12,padding:16,flexDirection:'row',gap:12,marginBottom:18},noticeIcon:{width:22,height:22,borderRadius:11,backgroundColor:'#E4E6E8',textAlign:'center',textAlignVertical:'center',color:Platform.OS==='android'?'#D7A94B':'#596B80',fontWeight:'900'},noticeTitle:{fontSize:12,fontWeight:'900',color:'#394653'},noticeText:{fontSize:11,color:'#68727D',lineHeight:18,marginTop:4},
 statsGrid:{flexDirection:'row',flexWrap:'wrap',gap:14,marginBottom:18},statCard:{flexGrow:1,flexBasis:190,minWidth:145,backgroundColor:Platform.OS==='android'?'#FFFFFF':'#fff',borderWidth:1,borderColor:Platform.OS==='android'?'#E7DDC8':'#E8EDF4',borderRadius:12,padding:17},statLabel:{fontSize:10,fontWeight:'800',color:'#69768B'},statValue:{fontSize:29,fontWeight:'900',color:Platform.OS==='android'?'#17283D':'#1B2B48',marginTop:13},statCaption:{fontSize:9,color:'#8A95A6',marginTop:5},
 panel:{backgroundColor:Platform.OS==='android'?'#FFFFFF':'#fff',borderWidth:1,borderColor:Platform.OS==='android'?'#E7DDC8':'#E8EDF4',borderRadius:12,padding:19,marginBottom:16},panelHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},panelTitle:{fontSize:14,fontWeight:'900',color:Platform.OS==='android'?'#17283D':'#1B2B48'},panelSub:{fontSize:10,color:'#8792A3',lineHeight:17,marginTop:5},panelTag:{fontSize:8,fontWeight:'900',letterSpacing:.8,color:'#6D6D68',backgroundColor:'#F2F2F0',paddingHorizontal:9,paddingVertical:6,borderRadius:12},
 queueRow:{minHeight:66,flexDirection:'row',alignItems:'center',gap:12,borderTopWidth:1,borderTopColor:'#EFF2F6',marginTop:12,paddingTop:12},queueIcon:{width:34,height:34,borderRadius:9,backgroundColor:Platform.OS==='android'?'#F1E8D8':'#F1F2F3',alignItems:'center',justifyContent:'center'},queueIconText:{fontSize:10,fontWeight:'900',color:Platform.OS==='android'?'#D7A94B':'#596B80'},queueTitle:{fontSize:11,fontWeight:'800',color:'#283750'},queueDesc:{fontSize:9,color:'#8792A3',marginTop:4},queueArrow:{fontSize:22,color:'#9AA5B5'},
 bottomGrid:{flexDirection:'row',flexWrap:'wrap',gap:14},bullet:{fontSize:10,color:'#65738A',marginTop:13},securityRow:{flexDirection:'row',alignItems:'center',marginTop:16},securityText:{fontSize:10,color:'#53647B',fontWeight:'700'},moduleLine:{backgroundColor:'#F6F8FC',padding:13,borderRadius:8,marginTop:18},moduleLineText:{fontSize:10,color:'#718096'},
 errorBox:{backgroundColor:'#FFF1F0',borderColor:'#F1C7C4',borderWidth:1,borderRadius:8,padding:12,marginBottom:14},errorText:{fontSize:11,color:'#9B302B'},refreshBtn:{paddingVertical:8,paddingHorizontal:12,borderWidth:1,borderColor:'#D9E0E7',borderRadius:8},refreshText:{fontSize:10,color:'#46546A',fontWeight:'800'},notificationRow:{paddingVertical:12,borderTopWidth:1,borderTopColor:'#EFF2F6'},dateText:{fontSize:9,color:'#8A95A6',marginTop:5},kycCard:{borderTopWidth:1,borderTopColor:'#E9EDF1',paddingTop:16,marginTop:16},statusText:{fontSize:9,fontWeight:'900',color:Platform.OS==='android'?'#D7A94B':'#596B80'},detailText:{fontSize:10,color:'#586579',marginTop:7,lineHeight:16},notesInput:{borderWidth:1,borderColor:'#DDE3E9',borderRadius:8,padding:10,minHeight:64,marginTop:12,textAlignVertical:'top',fontSize:11,color:'#283750'},actionRow:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:12},secondaryAction:{padding:10,borderRadius:7,backgroundColor:'#EEF1F4'},secondaryActionText:{fontSize:10,fontWeight:'800',color:'#46546A'},rejectAction:{padding:10,borderRadius:7,backgroundColor:'#FBEDEC'},rejectActionText:{fontSize:10,fontWeight:'800',color:'#9B302B'},approveAction:{padding:10,borderRadius:7,backgroundColor:'#E9F2EC'},approveActionText:{fontSize:10,fontWeight:'800',color:'#315D40'},
 confirmRow:{flexDirection:'row',alignItems:'center',gap:8,marginTop:12,paddingVertical:6},confirmMark:{fontSize:18,color:Platform.OS==='android'?'#D7A94B':'#596B80',fontWeight:'800'},
 footer:{textAlign:'center',fontSize:8,color:'#9AA5B5',letterSpacing:1,marginTop:12},
 denied:{flex:1,backgroundColor:Platform.OS==='android'?'#F7F4EC':'#F5F6F7',alignItems:'center',justifyContent:'center',padding:22},deniedCard:{width:'100%',maxWidth:440,backgroundColor:Platform.OS==='android'?'#FFFFFF':'#fff',padding:28,borderRadius:16,borderWidth:1,borderColor:'#E7ECF4'},brand:{fontSize:18,fontWeight:'900',color:Platform.OS==='android'?'#FFFFFF':'#14223D'},deniedTitle:{fontSize:23,fontWeight:'900',color:'#172742',marginTop:30,marginBottom:10},primaryBtn:{backgroundColor:Platform.OS==='android'?'#D7A94B':'#596B80',borderRadius:9,padding:14,alignItems:'center',marginTop:22},primaryText:{color:'#FFFFFF',fontWeight:'900',fontSize:12}
});
