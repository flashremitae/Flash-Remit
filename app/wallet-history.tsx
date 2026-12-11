import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

type Entry = { id:string; entry_type:string; amount:number|string; currency:string; status:string; description:string|null; created_at:string; reference_id:string|null };
type Deposit = { id:string; amount:number|string; currency:string; deposit_method:string; payment_reference:string|null; status:string; created_at:string; admin_notes:string|null };
type TabKey = 'remittance'|'deposits'|'local'|'refunds';

const tabs: {key:TabKey;label:string}[] = [
 {key:'remittance',label:'Remittance'},
 {key:'deposits',label:'Deposits'},
 {key:'local',label:'Local transfers'},
 {key:'refunds',label:'Refunds'},
];

export default function WalletHistory() {
 const router=useRouter();
 const [rows,setRows]=useState<Entry[]>([]);
 const [deposits,setDeposits]=useState<Deposit[]>([]);
 const [activeTab,setActiveTab]=useState<TabKey>('remittance');
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState('');

 const load=useCallback(async()=>{
  setBusy(true);setError('');
  const {data:userData,error:userError}=await supabase.auth.getUser();
  if(userError||!userData.user){router.replace('/login');return;}
  const {data:wallet,error:walletError}=await supabase.from('wallets').select('id').eq('user_id',userData.user.id).eq('currency','AED').maybeSingle();
  if(walletError||!wallet){setError(walletError?.message||'AED wallet not found.');setBusy(false);return;}
  const [ledgerResult,depositResult]=await Promise.all([
   supabase.from('wallet_transactions').select('id,entry_type,amount,currency,status,description,created_at,reference_id').eq('wallet_id',wallet.id).order('created_at',{ascending:false}).limit(200),
   supabase.from('deposit_requests').select('id,amount,currency,deposit_method,payment_reference,status,created_at,admin_notes').eq('user_id',userData.user.id).order('created_at',{ascending:false}).limit(100)
  ]);
  if(ledgerResult.error)setError(ledgerResult.error.message);
  else setRows((ledgerResult.data||[]) as Entry[]);
  if(depositResult.error)setError(current=>current?current+' · '+depositResult.error!.message:depositResult.error!.message);
  else setDeposits((depositResult.data||[]) as Deposit[]);
  setBusy(false);
 },[router]);

 useEffect(()=>{load();},[load]);

 const localRows=useMemo(()=>rows.filter(row=>['transfer_debit','transfer_credit'].includes(row.entry_type)),[rows]);
 const refundRows=useMemo(()=>rows.filter(row=>row.entry_type==='refund_credit'),[rows]);
 const visibleCount=(key:TabKey)=>key==='deposits'?deposits.length:key==='local'?localRows.length:key==='refunds'?refundRows.length:0;
 const money=(amount:number|string,currency='AED')=>currency+' '+Number(amount).toLocaleString('en-AE',{minimumFractionDigits:2,maximumFractionDigits:2});
 const date=(value:string)=>new Date(value).toLocaleString();
 const entryTitle=(row:Entry)=>row.entry_type==='transfer_debit'?'Local transfer sent':row.entry_type==='transfer_credit'?'Local transfer received':'Refund';
 const isCredit=(row:Entry)=>row.entry_type==='transfer_credit'||row.entry_type==='refund_credit';

 const renderEntry=(row:Entry)=><View key={row.id} style={s.row}>
  <View style={s.rowMain}><Text style={s.rowTitle}>{entryTitle(row)}</Text><Text style={s.date}>{date(row.created_at)}</Text><Text style={s.date}>{row.description||'Wallet transaction'}</Text><Text style={s.status}>{row.status.toUpperCase()}</Text></View>
  <Text style={[s.amount,{color:isCredit(row)?'#315D40':'#26313B'}]}>{isCredit(row)?'+':'−'} {money(row.amount,row.currency)}</Text>
 </View>;

 const renderDeposit=(row:Deposit)=><View key={row.id} style={s.row}>
  <View style={s.rowMain}><Text style={s.rowTitle}>{row.deposit_method==='bank_transfer'?'Bank transfer deposit':'Cash deposit'}</Text><Text style={s.date}>{date(row.created_at)}</Text><Text style={s.date}>Reference: {row.payment_reference||'Not provided'}</Text><Text style={[s.status,row.status==='approved'?s.statusGood:row.status==='rejected'?s.statusBad:s.statusPending]}>{row.status.replace('_',' ').toUpperCase()}</Text>{row.admin_notes?<Text style={s.date}>Admin note: {row.admin_notes}</Text>:null}</View>
  <Text style={s.amount}>{money(row.amount,row.currency)}</Text>
 </View>;

 const empty=(heading:string,body:string)=><View style={s.empty}><Text style={s.emptyTitle}>{heading}</Text><Text style={s.emptyText}>{body}</Text></View>;

 return <SafeAreaView style={s.page}>
  <View style={s.nav}><Pressable onPress={()=>router.replace('/dashboard')}><Text style={s.link}>‹ Dashboard</Text></Pressable><Text style={s.logo}>FLASH REMIT</Text><Pressable onPress={load}><Text style={s.link}>Refresh</Text></Pressable></View>
  <ScrollView contentContainerStyle={s.body}>
   <Text style={s.title}>Transaction history</Text>
   <Text style={s.intro}>Your AED wallet activity, organised by transaction type.</Text>
   <View style={s.tabs}>{tabs.map(tab=><Pressable key={tab.key} onPress={()=>setActiveTab(tab.key)} style={[s.tab,activeTab===tab.key&&s.tabActive]}><Text style={[s.tabText,activeTab===tab.key&&s.tabTextActive]}>{tab.label}</Text>{tab.key!=='remittance'?<Text style={[s.tabCount,activeTab===tab.key&&s.tabCountActive]}>{visibleCount(tab.key)}</Text>:null}</Pressable>)}</View>
   {busy?<ActivityIndicator size="large" color="#596B80" style={{marginTop:30}}/>:error?<Text style={s.error}>{error}</Text>:<>
    {activeTab==='remittance'?empty('No remittances yet','International remittance records will appear here when an approved payout partner is connected and remittance transfers are enabled.')}
    {activeTab==='deposits'?deposits.length?deposits.map(renderDeposit):empty('No deposits yet','Your bank transfer and cash deposit requests will appear here, including their review status.')}
    {activeTab==='local'?localRows.length?localRows.map(renderEntry):empty('No local transfers yet','AED transfers sent to or received from other Flash Remit wallets will appear here.')}
    {activeTab==='refunds'?refundRows.length?refundRows.map(renderEntry):empty('No refunds yet','Any wallet refunds credited to your account will appear here separately.')}
   </>:null}
  </ScrollView>
 </SafeAreaView>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#F5F6F7'},
 nav:{height:66,backgroundColor:'#fff',paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 link:{fontSize:12,color:'#596B80',fontWeight:'800'},logo:{fontSize:16,fontWeight:'900',color:'#17243A'},
 body:{width:'100%',maxWidth:820,alignSelf:'center',padding:22,paddingBottom:50},
 title:{fontSize:28,color:'#17243A',fontWeight:'900'},intro:{fontSize:12,color:'#687482',marginTop:8,marginBottom:18,lineHeight:19},
 tabs:{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:18},
 tab:{minHeight:40,paddingHorizontal:12,paddingVertical:10,borderRadius:9,borderWidth:1,borderColor:'#DDE3E7',backgroundColor:'#fff',flexDirection:'row',alignItems:'center',gap:7},
 tabActive:{backgroundColor:'#29384A',borderColor:'#29384A'},tabText:{fontSize:11,fontWeight:'800',color:'#596777'},tabTextActive:{color:'#fff'},
 tabCount:{fontSize:9,fontWeight:'900',color:'#697887',backgroundColor:'#EEF1F3',paddingHorizontal:6,paddingVertical:3,borderRadius:8},tabCountActive:{color:'#29384A',backgroundColor:'#fff'},
 row:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E4E8EB',borderRadius:10,padding:14,marginBottom:9,flexDirection:'row',alignItems:'center',gap:10},
 rowMain:{flex:1},rowTitle:{fontSize:13,color:'#26313B',fontWeight:'900'},date:{fontSize:10,color:'#788391',marginTop:5},status:{fontSize:9,fontWeight:'900',color:'#667583',marginTop:7},statusGood:{color:'#315D40'},statusBad:{color:'#9B302B'},statusPending:{color:'#8A6A32'},
 amount:{fontSize:12,fontWeight:'900',color:'#26313B',textAlign:'right'},empty:{backgroundColor:'#fff',padding:22,borderRadius:12,borderWidth:1,borderColor:'#E4E8EB'},emptyTitle:{fontSize:16,fontWeight:'900',color:'#26313B'},emptyText:{fontSize:12,lineHeight:19,color:'#687482',marginTop:7},error:{color:'#9B302B',fontSize:12}
});
