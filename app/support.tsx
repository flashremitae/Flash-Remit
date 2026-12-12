import React, { useCallback, useEffect, useState } from 'react';
import {ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

const categories = [
 ['account','Account access'],['kyc','Identity verification (KYC)'],['deposit','Cash / bank deposit'],
 ['wallet','AED wallet'],['transfer','Money transfer'],['beneficiary','Beneficiary'],['technical','Website / technical'],['other','Other']
] as const;
type Ticket = { id:string; subject:string; category:string; description:string; status:string; created_at:string; staff_reply?:string|null; staff_replied_at?:string|null };

export default function CustomerSupport(){
 const router=useRouter();
 const [category,setCategory]=useState<string>('account');
 const [subject,setSubject]=useState('');
 const [description,setDescription]=useState('');
 const [tickets,setTickets]=useState<Ticket[]>([]);
 const [loading,setLoading]=useState(true);
 const [sending,setSending]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState(false);
 const load=useCallback(async()=>{
  setLoading(true);
  const {data:user}=await supabase.auth.getUser();
  if(!user.user){router.replace('/login');return;}
  const {data,error:loadError}=await supabase.from('support_tickets').select('id,subject,category,description,status,created_at').eq('user_id',user.user.id).order('created_at',{ascending:false});
  if(loadError){setError(true);setMessage('Unable to load your support requests right now.');}
  else setTickets((data||[]) as Ticket[]);
  setLoading(false);
 },[router]);
 useEffect(()=>{load();},[load]);
 const submit=async()=>{
  setMessage('');setError(false);
  if(subject.trim().length<4||description.trim().length<10){setError(true);setMessage('Please enter a subject (at least 4 characters) and explain the issue (at least 10 characters).');return;}
  setSending(true);
  const {data:user}=await supabase.auth.getUser();
  if(!user.user){setSending(false);router.replace('/login');return;}
  const {error:submitError}=await supabase.from('support_tickets').insert({user_id:user.user.id,subject:subject.trim(),category,description:description.trim(),status:'open'});
  if(submitError){setError(true);setMessage(submitError.message);}
  else{setSubject('');setDescription('');setMessage('Your complaint has been submitted. Keep the request status for your records.');await load();}
  setSending(false);
 };
 const signOut=async()=>{await supabase.auth.signOut();router.replace('/');};
 return <SafeAreaView style={s.page}>
  <View style={s.nav}><Pressable onPress={()=>router.replace('/dashboard')}><Text style={s.back}>← Dashboard</Text></Pressable><Text style={s.logo}>FLASH REMIT</Text><Pressable onPress={signOut}><Text style={s.back}>Sign out</Text></Pressable></View>
  <ScrollView contentContainerStyle={s.body}>
   <Text style={s.kicker}>CUSTOMER CARE</Text><Text style={s.title}>Support & complaints</Text>
   <Text style={s.intro}>Tell us what happened and our support team can review your request. Your submissions are private to your account.</Text>
   <View style={s.card}>
    <Text style={s.sectionTitle}>Register a complaint or issue</Text>
    <Text style={s.label}>ISSUE CATEGORY</Text>
    <View style={s.categories}>{categories.map(([key,label])=><Pressable key={key} onPress={()=>setCategory(key)} style={[s.category,category===key&&s.categorySelected]}><Text style={[s.categoryText,category===key&&s.categoryTextSelected]}>{label}</Text></Pressable>)}</View>
    <Text style={s.label}>SUBJECT</Text><TextInput value={subject} onChangeText={setSubject} placeholder="Briefly describe the issue" style={s.input} maxLength={140}/>
    <Text style={s.label}>DETAILS</Text><TextInput value={description} onChangeText={setDescription} placeholder="Explain what happened and what help you need…" style={[s.input,s.textarea]} multiline textAlignVertical="top" maxLength={5000}/>
    {!!message&&<View style={[s.message,error&&s.messageError]}><Text style={s.messageText}>{message}</Text></View>}
    <Pressable onPress={submit} disabled={sending} style={[s.submit,sending&&{opacity:.6}]}>{sending?<ActivityIndicator color="#fff"/>:<Text style={s.submitText}>Submit complaint</Text>}</Pressable>
   </View>
   <View style={s.card}><View style={s.listHead}><Text style={s.sectionTitle}>My support requests</Text><Pressable onPress={load}><Text style={s.refresh}>Refresh</Text></Pressable></View>
    {loading?<ActivityIndicator color="#66717E"/>:tickets.length===0?<Text style={s.empty}>You haven't submitted any support requests yet.</Text>:tickets.map(ticket=><View key={ticket.id} style={s.ticket}><View style={s.ticketTop}><Text style={s.ticketSubject}>{ticket.subject}</Text><Text style={s.status}>{ticket.status.replace('_',' ')}</Text></View><Text style={s.ticketMeta}>{categories.find(x=>x[0]===ticket.category)?.[1]||ticket.category} · {new Date(ticket.created_at).toLocaleDateString()}</Text><Text style={s.ticketDesc}>{ticket.description}</Text>{ticket.staff_reply?<View style={s.message}><Text style={s.label}>REPLY FROM FLASH REMIT</Text><Text style={s.messageText}>{ticket.staff_reply}</Text>{ticket.staff_replied_at?<Text style={s.ticketMeta}>Replied {new Date(ticket.staff_replied_at).toLocaleString()}</Text>:null}</View>:null}</View>)}
   </View>
   <Text style={s.foot}>For urgent safety or account-security concerns, do not share passwords or one-time verification codes in a complaint.</Text>
  </ScrollView>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:Platform.OS === 'android' ? '#F6F1E7' : '#F5F6F7'},nav:{height:68,backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',borderBottomWidth:1,borderBottomColor:'#E7E9EC',paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},back:{fontSize:12,color:'#596574',fontWeight:'700'},logo:{fontSize:16,fontWeight:'900',color:'#252B33',letterSpacing:.5},
 body:{width:'100%',maxWidth:850,alignSelf:'center',padding:22,paddingBottom:50},kicker:{fontSize:10,fontWeight:'800',letterSpacing:1.3,color:Platform.OS === 'android' ? '#7A756B' : '#687482'},title:{fontSize:30,fontWeight:'800',color:'#252B33',marginTop:8},intro:{fontSize:14,lineHeight:22,color:'#6D7782',marginTop:9,marginBottom:22},
 card:{backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',borderWidth:1,borderColor:'#E5E8EB',borderRadius:12,padding:20,marginBottom:16},sectionTitle:{fontSize:17,fontWeight:'800',color:'#252B33'},label:{fontSize:10,fontWeight:'800',letterSpacing:.9,color:'#5F6974',marginTop:20,marginBottom:9},categories:{flexDirection:'row',flexWrap:'wrap',gap:8},category:{paddingVertical:9,paddingHorizontal:11,borderRadius:7,borderWidth:1,borderColor:'#E0E4E8',backgroundColor:'#FAFAFA'},categorySelected:{backgroundColor:'#E9ECEF',borderColor:'#AEB7C0'},categoryText:{fontSize:11,color:'#596574',fontWeight:'600'},categoryTextSelected:{color:Platform.OS === 'android' ? '#17243A' : '#26313B',fontWeight:'800'},
 input:{minHeight:46,borderWidth:1,borderColor:'#DDE1E5',borderRadius:8,paddingHorizontal:12,paddingVertical:11,fontSize:13,color:Platform.OS === 'android' ? '#17243A' : '#26313B',backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff'},textarea:{minHeight:130,paddingTop:12},submit:{height:48,backgroundColor:Platform.OS === 'android' ? '#101D35' : '#465565',borderRadius:8,alignItems:'center',justifyContent:'center',marginTop:18},submitText:{fontSize:12,fontWeight:'800',color:Platform.OS === 'android' ? '#FFFFFF' : '#fff'},message:{backgroundColor:'#EEF1F3',borderRadius:8,padding:12,marginTop:14},messageError:{backgroundColor:'#F5EEEE'},messageText:{fontSize:12,color:'#4F5A65',lineHeight:18},
 listHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},refresh:{fontSize:11,color:'#596574',fontWeight:'800'},empty:{fontSize:12,color:'#89929B',marginTop:16},ticket:{borderTopWidth:1,borderTopColor:'#ECEEF0',paddingTop:14,marginTop:14},ticketTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},ticketSubject:{fontSize:13,fontWeight:'800',color:'#303943',flex:1},status:{fontSize:10,color:'#596574',backgroundColor:'#EEF0F2',paddingHorizontal:8,paddingVertical:5,borderRadius:6,textTransform:'capitalize'},ticketMeta:{fontSize:10,color:'#89929B',marginTop:6},ticketDesc:{fontSize:12,color:'#69737D',lineHeight:18,marginTop:8},foot:{fontSize:10,color:'#8A929A',lineHeight:16,textAlign:'center',paddingHorizontal:10}
});
