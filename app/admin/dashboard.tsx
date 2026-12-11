import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';

const sections = [
  { key: 'overview', label: 'Overview', mark: '◫' },
  { key: 'customers', label: 'Customers', mark: '◎' },
  { key: 'kyc', label: 'KYC review', mark: '▤' },
  { key: 'deposits', label: 'Deposit review', mark: '⇩' },
  { key: 'wallets', label: 'Wallets & ledger', mark: '▣' },
  { key: 'transfers', label: 'Transfers', mark: '⇄' },
  { key: 'beneficiaries', label: 'Beneficiaries', mark: '♙' },
  { key: 'reports', label: 'Reports', mark: '▥' },
  { key: 'settings', label: 'Settings', mark: '⚙' },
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

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { router.replace('/admin/login'); return; }
      const { data: role, error } = await supabase.from('user_roles')
        .select('role').eq('user_id', userData.user.id).maybeSingle();
      if (!alive) return;
      setAdminEmail(userData.user.email || '');
      setAllowed(!error && Boolean(role && ['super_admin', 'admin', 'compliance', 'operations', 'finance'].includes(role.role)));
      setChecking(false);
    })();
    return () => { alive = false; };
  }, [router]);

  const signOut = async () => { await supabase.auth.signOut(); router.replace('/admin/login'); };
  const current = sections.find(item => item.key === active)!;

  if (checking) return <View style={s.loading}><ActivityIndicator color="#596B80" size="large"/><Text style={s.muted}>Checking administrator access…</Text></View>;
  if (!allowed) return <SafeAreaView style={s.denied}><View style={s.deniedCard}>
    <Text style={s.brand}>FLASH <Text style={{color:'#596B80'}}>REMIT</Text></Text>
    <Text style={s.deniedTitle}>Administrator access required</Text>
    <Text style={s.muted}>This account does not have an assigned administrator role. Customer accounts cannot access the admin workspace.</Text>
    <Pressable style={s.primaryBtn} onPress={signOut}><Text style={s.primaryText}>Sign out</Text></Pressable>
  </View></SafeAreaView>;

  return <SafeAreaView style={s.app}>
    {!compact && <View style={s.sidebar}>
      <View style={s.brandWrap}><View style={s.logoMark}><Text style={s.logoMarkText}>F</Text></View><View><Text style={s.brandSide}>FLASH REMIT</Text><Text style={s.sideCaption}>ADMIN CONSOLE</Text></View></View>
      <Text style={s.menuCaption}>WORKSPACE</Text>
      {sections.slice(0, 8).map(item => <Pressable key={item.key} onPress={() => setActive(item.key)} style={[s.navItem, active === item.key && s.navActive]}>
        <Text style={[s.navMark, active === item.key && s.navTextActive]}>{item.mark}</Text><Text style={[s.navLabel, active === item.key && s.navTextActive]}>{item.label}</Text>
        {active === item.key && <View style={s.activeRail}/>}
      </Pressable>)}
      <Text style={[s.menuCaption,{marginTop:26}]}>ADMINISTRATION</Text>
      {sections.slice(8).map(item => <Pressable key={item.key} onPress={() => setActive(item.key)} style={[s.navItem, active === item.key && s.navActive]}>
        <Text style={[s.navMark, active === item.key && s.navTextActive]}>{item.mark}</Text><Text style={[s.navLabel, active === item.key && s.navTextActive]}>{item.label}</Text>
      </Pressable>)}
      <View style={s.sideBottom}><View style={s.secureDot}/><Text style={s.secureText}>Secure admin workspace</Text><Text style={s.sideVersion}>FLASH REMIT • OPERATIONS</Text></View>
    </View>}
    <View style={s.main}>
      <View style={s.topbar}>
        {compact ? <Text style={s.brand}>FLASH <Text style={{color:'#596B80'}}>REMIT</Text></Text> : <View><Text style={s.breadcrumb}>ADMINISTRATION  /  {current.label.toUpperCase()}</Text><Text style={s.topTitle}>Operations workspace</Text></View>}
        <View style={s.topRight}><View style={s.avatar}><Text style={s.avatarText}>{adminEmail.slice(0,1).toUpperCase() || 'A'}</Text></View><View style={s.accountText}><Text style={s.accountName}>Administrator</Text><Text style={s.accountEmail}>{adminEmail}</Text></View><Pressable onPress={signOut} style={s.signOut}><Text style={s.signOutText}>Sign out</Text></Pressable></View>
      </View>
      {compact && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.mobileNav} contentContainerStyle={{paddingHorizontal:16,gap:8}}>
        {sections.map(item=><Pressable key={item.key} onPress={()=>setActive(item.key)} style={[s.mobileNavItem,active===item.key&&s.mobileNavActive]}><Text style={[s.mobileNavText,active===item.key&&{color:'#fff'}]}>{item.label}</Text></Pressable>)}
      </ScrollView>}
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.headingRow}><View><Text style={s.eyebrow}>FLASH REMIT • UAE OPERATIONS</Text><Text style={s.pageTitle}>{current.label}</Text><Text style={s.pageSub}>{active==='overview'?'A clear view of compliance, deposits and transfer operations.':'Manage '+current.label.toLowerCase()+' in the Flash Remit operations workspace.'}</Text></View><View style={s.livePill}><View style={s.liveDot}/><Text style={s.liveText}>ADMIN AREA</Text></View></View>
        {active === 'overview' ? <>
          <View style={s.notice}><Text style={s.noticeIcon}>i</Text><View style={{flex:1}}><Text style={s.noticeTitle}>Operational data is not connected yet</Text><Text style={s.noticeText}>This redesigned workspace is in place. Live customer, KYC, deposit and transfer figures will appear after the secure admin data policies and review workflows are implemented. No sample financial figures are shown.</Text></View></View>
          <View style={s.statsGrid}>
            {[
              ['Customers','—','Registered accounts'],
              ['KYC pending','—','Awaiting compliance review'],
              ['Deposits pending','—','Awaiting funds verification'],
              ['Transfers','—','Awaiting operations'],
            ].map(([label,value,caption])=><View key={label} style={s.statCard}><Text style={s.statLabel}>{label}</Text><Text style={s.statValue}>{value}</Text><Text style={s.statCaption}>{caption}</Text></View>)}
          </View>
          <View style={s.panel}><View style={s.panelHead}><View><Text style={s.panelTitle}>Priority work queue</Text><Text style={s.panelSub}>Review actions will appear here when workflows are connected.</Text></View><Text style={s.panelTag}>NOT CONNECTED</Text></View>
            {[['Identity verification','KYC submissions and document checks','kyc'],['Deposit verification','Match customer receipts against cleared funds','deposits'],['Transfer operations','Monitor approved partner payout status','transfers']].map(([title,desc,key])=><Pressable key={key} onPress={()=>setActive(key as SectionKey)} style={s.queueRow}><View style={s.queueIcon}><Text style={s.queueIconText}>{key==='kyc'?'ID':key==='deposits'?'AED':'↗'}</Text></View><View style={{flex:1}}><Text style={s.queueTitle}>{title}</Text><Text style={s.queueDesc}>{desc}</Text></View><Text style={s.queueArrow}>›</Text></Pressable>)}
          </View>
          <View style={s.bottomGrid}><View style={s.panel}><Text style={s.panelTitle}>Control principles</Text><Text style={s.panelSub}>Every sensitive action must be authorized and auditable.</Text><Text style={s.bullet}>• KYC approval before wallet activation</Text><Text style={s.bullet}>• Verify cleared funds before crediting deposits</Text><Text style={s.bullet}>• Record all ledger changes with references</Text></View><View style={s.panel}><Text style={s.panelTitle}>Security status</Text><View style={s.securityRow}><View style={s.secureDot}/><Text style={s.securityText}>Role check enabled for this workspace</Text></View><Text style={s.panelSub}>Administrative data access and action permissions still need to be connected.</Text></View></View>
        </> : <View style={s.panel}><Text style={s.panelTitle}>{current.label} module</Text><Text style={s.panelSub}>The redesigned navigation and workspace are ready. This module's live data, filters, detail views and authorized actions will be connected in the next implementation stage.</Text><View style={s.moduleLine}><Text style={s.moduleLineText}>No customer or financial records are exposed in this placeholder.</Text></View></View>}
        <Text style={s.footer}>FLASH REMIT ADMIN CONSOLE  •  ACCESS CONTROLLED  •  UAE</Text>
      </ScrollView>
    </View>
  </SafeAreaView>;
}

const s=StyleSheet.create({
 app:{flex:1,flexDirection:'row',backgroundColor:'#F5F6F7'},loading:{flex:1,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:'#F5F6F7'},muted:{color:'#718096',fontSize:14,lineHeight:22},
 sidebar:{width:258,backgroundColor:'#252B33',paddingHorizontal:17,paddingTop:25,paddingBottom:18},
 brandWrap:{flexDirection:'row',alignItems:'center',gap:11,paddingHorizontal:7,marginBottom:40},logoMark:{width:38,height:38,borderRadius:11,backgroundColor:'#596B80',alignItems:'center',justifyContent:'center'},logoMarkText:{fontSize:23,fontWeight:'900',color:'#fff'},brandSide:{fontSize:14,fontWeight:'900',letterSpacing:1,color:'#fff'},sideCaption:{fontSize:9,fontWeight:'800',letterSpacing:1.6,color:'#8291AB',marginTop:4},
 menuCaption:{fontSize:9,fontWeight:'900',letterSpacing:1.5,color:'#71819C',paddingHorizontal:11,marginBottom:10},navItem:{height:44,borderRadius:9,flexDirection:'row',alignItems:'center',paddingHorizontal:11,marginBottom:4,gap:12,position:'relative'},navActive:{backgroundColor:'#394653'},navMark:{fontSize:17,color:'#93A3BE',width:19,textAlign:'center'},navLabel:{fontSize:12,color:'#B8C4D7',fontWeight:'600'},navTextActive:{color:'#fff',fontWeight:'800'},activeRail:{position:'absolute',right:0,top:10,bottom:10,width:3,backgroundColor:'#AAB4BF',borderRadius:3},
 sideBottom:{marginTop:'auto',padding:13,borderTopWidth:1,borderTopColor:'#2A3B57'},secureDot:{width:7,height:7,borderRadius:5,backgroundColor:'#42C99A',marginRight:7},secureText:{fontSize:10,color:'#C7D2E3',fontWeight:'700',marginTop:-10,marginLeft:14},sideVersion:{fontSize:8,color:'#71819C',letterSpacing:1,marginTop:12},
 main:{flex:1,minWidth:0},topbar:{height:82,backgroundColor:'#fff',borderBottomWidth:1,borderBottomColor:'#E9EEF5',paddingHorizontal:30,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},breadcrumb:{fontSize:9,color:'#8491A5',fontWeight:'800',letterSpacing:1.3},topTitle:{fontSize:16,fontWeight:'800',color:'#1A2943',marginTop:5},topRight:{flexDirection:'row',alignItems:'center',gap:10},avatar:{width:34,height:34,borderRadius:18,backgroundColor:'#EEF0F2',alignItems:'center',justifyContent:'center'},avatarText:{color:'#596B80',fontWeight:'900'},accountText:{maxWidth:190},accountName:{fontSize:11,color:'#20304B',fontWeight:'800'},accountEmail:{fontSize:9,color:'#8591A3',marginTop:3},signOut:{paddingVertical:9,paddingHorizontal:13,borderWidth:1,borderColor:'#E1E7F0',borderRadius:8,marginLeft:8},signOutText:{fontSize:10,fontWeight:'800',color:'#46546A'},
 mobileNav:{maxHeight:54,backgroundColor:'#fff'},mobileNavItem:{paddingVertical:10,paddingHorizontal:14,borderRadius:8,backgroundColor:'#F1F2F3',alignSelf:'center'},mobileNavActive:{backgroundColor:'#596B80'},mobileNavText:{fontSize:11,color:'#536178',fontWeight:'700'},
 content:{paddingHorizontal:30,paddingTop:30,paddingBottom:45,maxWidth:1500,width:'100%',alignSelf:'center'},headingRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:24},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.5,color:'#596B80'},pageTitle:{fontSize:29,fontWeight:'900',color:'#182742',marginTop:7},pageSub:{fontSize:12,color:'#7B879A',marginTop:6,lineHeight:19},livePill:{flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:11,paddingVertical:8,borderRadius:20,backgroundColor:'#F0F2F4'},liveDot:{width:6,height:6,borderRadius:4,backgroundColor:'#758394'},liveText:{fontSize:8,color:'#536273',fontWeight:'900',letterSpacing:1},
 notice:{backgroundColor:'#F3F4F5',borderWidth:1,borderColor:'#E4E6E8',borderRadius:12,padding:16,flexDirection:'row',gap:12,marginBottom:18},noticeIcon:{width:22,height:22,borderRadius:11,backgroundColor:'#E4E6E8',textAlign:'center',textAlignVertical:'center',color:'#596B80',fontWeight:'900'},noticeTitle:{fontSize:12,fontWeight:'900',color:'#394653'},noticeText:{fontSize:11,color:'#68727D',lineHeight:18,marginTop:4},
 statsGrid:{flexDirection:'row',flexWrap:'wrap',gap:14,marginBottom:18},statCard:{flexGrow:1,flexBasis:190,minWidth:145,backgroundColor:'#fff',borderWidth:1,borderColor:'#E8EDF4',borderRadius:12,padding:17},statLabel:{fontSize:10,fontWeight:'800',color:'#69768B'},statValue:{fontSize:29,fontWeight:'900',color:'#1B2B48',marginTop:13},statCaption:{fontSize:9,color:'#8A95A6',marginTop:5},
 panel:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E8EDF4',borderRadius:12,padding:19,marginBottom:16},panelHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},panelTitle:{fontSize:14,fontWeight:'900',color:'#1B2B48'},panelSub:{fontSize:10,color:'#8792A3',lineHeight:17,marginTop:5},panelTag:{fontSize:8,fontWeight:'900',letterSpacing:.8,color:'#6D6D68',backgroundColor:'#F2F2F0',paddingHorizontal:9,paddingVertical:6,borderRadius:12},
 queueRow:{minHeight:66,flexDirection:'row',alignItems:'center',gap:12,borderTopWidth:1,borderTopColor:'#EFF2F6',marginTop:12,paddingTop:12},queueIcon:{width:34,height:34,borderRadius:9,backgroundColor:'#F1F2F3',alignItems:'center',justifyContent:'center'},queueIconText:{fontSize:10,fontWeight:'900',color:'#596B80'},queueTitle:{fontSize:11,fontWeight:'800',color:'#283750'},queueDesc:{fontSize:9,color:'#8792A3',marginTop:4},queueArrow:{fontSize:22,color:'#9AA5B5'},
 bottomGrid:{flexDirection:'row',flexWrap:'wrap',gap:14},bullet:{fontSize:10,color:'#65738A',marginTop:13},securityRow:{flexDirection:'row',alignItems:'center',marginTop:16},securityText:{fontSize:10,color:'#53647B',fontWeight:'700'},moduleLine:{backgroundColor:'#F6F8FC',padding:13,borderRadius:8,marginTop:18},moduleLineText:{fontSize:10,color:'#718096'},
 footer:{textAlign:'center',fontSize:8,color:'#9AA5B5',letterSpacing:1,marginTop:12},
 denied:{flex:1,backgroundColor:'#F5F6F7',alignItems:'center',justifyContent:'center',padding:22},deniedCard:{width:'100%',maxWidth:440,backgroundColor:'#fff',padding:28,borderRadius:16,borderWidth:1,borderColor:'#E7ECF4'},brand:{fontSize:18,fontWeight:'900',color:'#14223D'},deniedTitle:{fontSize:23,fontWeight:'900',color:'#172742',marginTop:30,marginBottom:10},primaryBtn:{backgroundColor:'#596B80',borderRadius:9,padding:14,alignItems:'center',marginTop:22},primaryText:{color:'#fff',fontWeight:'900',fontSize:12}
});
