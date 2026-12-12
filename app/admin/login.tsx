import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export default function AdminLogin() {
 const router=useRouter();
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState(false);
 const submit=async()=>{
  setMessage('');setError(false);
  if(!isSupabaseConfigured){setError(true);setMessage('Supabase is not configured.');return;}
  if(!email.trim()||!password){setError(true);setMessage('Enter your administrator email and password.');return;}
  setBusy(true);
  try{
   const {error:loginError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
   if(loginError) throw loginError;
   const {data:userData}=await supabase.auth.getUser();
   if(!userData.user) throw new Error('Unable to verify your account.');
   const {data:role,error:roleError}=await supabase.from('user_roles').select('role').eq('user_id',userData.user.id).maybeSingle();
   if(roleError||!role||!['super_admin','admin','compliance','operations','finance'].includes(role.role)){
    await supabase.auth.signOut();
    throw new Error('This account is not authorized for the admin portal. Contact the Super Admin.');
   }
   router.replace('/admin/dashboard');
  }catch(e){setError(true);setMessage(e instanceof Error?e.message:'Administrator sign-in failed.');}
  finally{setBusy(false);}
 };
 return <SafeAreaView style={s.page}><KeyboardAvoidingView style={s.center} behavior={Platform.OS==='ios'?'padding':undefined}>
  <View style={s.card}><Link href="/" style={s.back}>← Flash Remit website</Link>
   <View style={s.logoRow}><View style={s.logoMark}><Text style={s.logoMarkText}>F</Text></View><View><Text style={s.brand}>FLASH REMIT</Text><Text style={s.caption}>ADMINISTRATOR ACCESS</Text></View></View>
   <Text style={s.title}>Admin sign in</Text><Text style={s.sub}>Restricted access for authorized operations and compliance personnel.</Text>
   <Text style={s.label}>ADMIN EMAIL</Text><TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="admin@company.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}/>
   <Text style={s.label}>PASSWORD</Text><TextInput style={s.input} value={password} onChangeText={setPassword} placeholder="Your password" secureTextEntry/>
   {!!message&&<View style={[s.message,error&&s.error]}><Text style={{fontSize:12,color:error?'#9B2525':'#24549B',lineHeight:18}}>{message}</Text></View>}
   <Pressable style={[s.submit,busy&&{opacity:.65}]} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.submitText}>Secure sign in</Text>}</Pressable>
   <View style={s.secure}><Text style={s.secureText}>⬡  Protected by Supabase authentication and administrator role checks</Text></View>
  </View>
 </KeyboardAvoidingView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:Platform.OS === 'android' ? '#F6F1E7' : '#F3F6FC'},center:{flex:1,alignItems:'center',justifyContent:'center',padding:20},card:{width:'100%',maxWidth:460,backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',borderWidth:1,borderColor:'#E7ECF4',borderRadius:18,padding:29},back:{color:'#3269D6',fontSize:12,fontWeight:'800',marginBottom:28},logoRow:{flexDirection:'row',alignItems:'center',gap:11},logoMark:{width:38,height:38,borderRadius:11,backgroundColor:Platform.OS === 'android' ? '#C6A45A' : '#3474F6',alignItems:'center',justifyContent:'center'},logoMarkText:{fontSize:23,fontWeight:'900',color:Platform.OS === 'android' ? '#FFFFFF' : '#fff'},brand:{fontSize:15,fontWeight:'900',color:Platform.OS === 'android' ? '#101D35' : '#162641',letterSpacing:.8},caption:{fontSize:8,color:Platform.OS === 'android' ? '#A99566' : '#8290A5',fontWeight:'900',letterSpacing:1.4,marginTop:4},title:{fontSize:27,fontWeight:'900',color:Platform.OS === 'android' ? '#101D35' : '#172742',marginTop:30},sub:{fontSize:12,color:Platform.OS === 'android' ? '#7A756B' : '#7C899C',lineHeight:20,marginTop:8,marginBottom:17},label:{fontSize:9,color:Platform.OS === 'android' ? '#7A756B' : '#53627A',fontWeight:'900',letterSpacing:1,marginTop:15,marginBottom:8},input:{height:49,borderWidth:1,borderColor:Platform.OS === 'android' ? '#D9D0C2' : '#DFE5EE',borderRadius:9,paddingHorizontal:13,color:'#17233D'},submit:{height:51,backgroundColor:Platform.OS === 'android' ? '#101D35' : '#245FD8',borderRadius:9,alignItems:'center',justifyContent:'center',marginTop:24},submitText:{color:Platform.OS === 'android' ? '#FFFFFF' : '#fff',fontSize:12,fontWeight:'900'},message:{padding:12,borderRadius:8,backgroundColor:'#EDF4FF',marginTop:15},error:{backgroundColor:'#FFF0F0'},secure:{borderTopWidth:1,borderTopColor:Platform.OS === 'android' ? '#E7DFD1' : '#EDF0F5',marginTop:23,paddingTop:15},secureText:{fontSize:9,color:'#7F8DA2',lineHeight:16}});
