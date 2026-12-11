import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

type Entry = { id:string; entry_type:string; amount:number|string; currency:string; status:string; description:string|null; created_at:string; reference_id:string };
export default function WalletHistory() {
 const router=useRouter(); const [rows,setRows]=useState<Entry[]>([]); const [busy,setBusy]=useState(true); const [error,setError]=useState('');
 const load=useCallback(async()=>{
  setBusy(true);setError('');
  const {data:userData}=await supabase.auth.getUser();
  if(!userData.user){router.replace('/login');return;}
  const {data:wallet,error:walletError}=await supabase.from('wallets').select('id').eq('user_id',userData.user.id).eq('currency','AED').maybeSingle();
  if(walletError||!wallet){setError(walletError?.message||'AED wallet not found.');setBusy(false);return;}
  const {data,error:queryError}=await supabase.from('wallet_transactions').select('id,entry_type,amount,currency,status,description,created_at,reference_id').eq('wallet_id',wallet.id).eq('status','posted').order('created_at',{ascending:false}).limit(100);
  if(queryError)setError(queryError.message);else setRows((data||[]) as Entry[]);
  setBusy(false);
 },[router]);
 useEffect(()=>{load();},[load]);
 const label=(t:string)=>({deposit_credit:'Deposit received',refund_credit:'Refund',transfer_debit:'Wallet transfer sent',transfer_credit:'Wallet transfer received',adjustment:'Account adjustment'}[t]||t);
 const positive=(t:string)=>['deposit_credit','refund_credit','transfer_credit'].includes(t);
 return <SafeAreaView style={s.page}>
  <View style={s.nav}><Pressable onPress={()=>router.replace('/dashboard')}><Text style={s.link}>‹ Dashboard</Text></Pressable><Text style={s.logo}>FLASH REMIT</Text><Pressable onPress={load}><Text style={s.link}>Refresh</Text></Pressable></View>
  <ScrollView contentContainerStyle={s.body}><Text style={s.title}>Transaction history</Text><Text style={s.intro}>Your posted AED wallet entries.</Text>
   {busy?<ActivityIndicator size="large" color="#596B80" style={{marginTop:30}}/>:error?<Text style={s.error}>{error}</Text>:rows.length===0?<View style={s.empty}><Text style={s.emptyTitle}>No transactions yet</Text><Text style={s.intro}>Your deposits and wallet transfers will appear here.</Text></View>:rows.map(row=><View key={row.id} style={s.row}>
    <View style={{flex:1}}><Text style={s.rowTitle}>{label(row.entry_type)}</Text><Text style={s.date}>{new Date(row.created_at).toLocaleString()}</Text><Text style={s.date}>{row.description||row.status.toUpperCase()}</Text></View>
    <Text style={[s.amount,{color:positive(row.entry_type)?'#315D40':'#26313B'}]}>{positive(row.entry_type)?'+':'−'} AED {Number(row.amount).toFixed(2)}</Text>
   </View>)}
  </ScrollView>
 </SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F5F6F7'},nav:{height:66,backgroundColor:'#fff',paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},link:{fontSize:12,color:'#596B80',fontWeight:'800'},logo:{fontSize:16,fontWeight:'900',color:'#17243A'},body:{width:'100%',maxWidth:760,alignSelf:'center',padding:22,paddingBottom:50},title:{fontSize:28,color:'#17243A',fontWeight:'900'},intro:{fontSize:12,color:'#687482',marginTop:8,marginBottom:16},row:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E4E8EB',borderRadius:10,padding:14,marginBottom:9,flexDirection:'row',alignItems:'center',gap:10},rowTitle:{fontSize:13,color:'#26313B',fontWeight:'900'},date:{fontSize:10,color:'#788391',marginTop:5},amount:{fontSize:13,fontWeight:'900'},empty:{backgroundColor:'#fff',padding:20,borderRadius:12},emptyTitle:{fontSize:16,fontWeight:'900',color:'#26313B'},error:{color:'#9B302B',fontSize:12}});
