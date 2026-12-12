import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

type Props = { mode: 'login' | 'register' };
export default function AuthPage({ mode }: Props) {
  const router = useRouter();
  const isRegister = mode === 'register';
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState(false);

  const submit=async()=>{
    setMessage(''); setError(false);
    if(!isSupabaseConfigured){setError(true);setMessage('Supabase is not configured. Check the Vercel environment variables and redeploy.');return;}
    if(!email.trim()||!password||(isRegister&&!name.trim())){setError(true);setMessage('Please complete all required fields.');return;}
    if(password.length<6){setError(true);setMessage('Password must be at least 6 characters.');return;}
    setBusy(true);
    try {
      if(isRegister){
        const {data,error:authError}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim()}}});
        if(authError) throw authError;
        if(data.session) router.replace('/dashboard');
        else setMessage('Account created. Check your email for the confirmation link, then sign in.');
      } else {
        const {error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(authError) throw authError;
        router.replace('/dashboard');
      }
    } catch(e) {setError(true);setMessage(e instanceof Error?e.message:'Unable to complete your request.');}
    finally {setBusy(false);}
  };

  const isWeb = Platform.OS === 'web';
  return <SafeAreaView style={isWeb?s.webPage:s.page}><KeyboardAvoidingView style={isWeb?s.webCenter:s.center} behavior={Platform.OS==='ios'?'padding':undefined}>
    {isWeb&&<View style={s.webIntro}>
      <Text style={s.webEyebrow}>FLASH REMIT · UAE</Text>
      <Text style={s.webHeadline}>Your world is closer.</Text>
      <Text style={s.webDescription}>A clear, secure account experience for your international money-transfer journey.</Text>
      <View style={s.webPoints}><Text style={s.webPoint}>01  Account access and profile management</Text><Text style={s.webPoint}>02  Identity verification journey</Text><Text style={s.webPoint}>03  Transfer activity and customer support</Text></View>
    </View>}
    <View style={isWeb?s.webCard:s.card}>
      <Link href="/" style={[s.back,isWeb&&s.webBack]}>← Flash Remit</Link>
      <Text style={s.logo}>FLASH <Text style={{color:isWeb?'#D7A94B':'#1455E8'}}>REMIT</Text></Text>
      <Text style={s.title}>{isRegister?'Create your account':'Welcome back'}</Text>
      <Text style={s.sub}>{isRegister?'Register to begin your Flash Remit journey.':'Sign in to continue to your account.'}</Text>
      {isRegister&&<><Text style={s.label}>FULL NAME</Text><TextInput style={s.input} value={name} onChangeText={setName} placeholder="Your full name" autoCapitalize="words"/></>}
      <Text style={s.label}>EMAIL ADDRESS</Text>
      <TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}/>
      <Text style={s.label}>PASSWORD</Text>
      <TextInput style={s.input} value={password} onChangeText={setPassword} placeholder="At least 6 characters" secureTextEntry/>
      {!!message&&<View style={[s.message,error&&s.error]}><Text style={{color:error?'#9B2525':'#244A8F',fontSize:13,lineHeight:19}}>{message}</Text></View>}
      <Pressable style={[s.submit,busy&&{opacity:.65}]} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.submitText}>{isRegister?'Create Account':'Sign In'}</Text>}</Pressable>
      <View style={s.switch}><Text style={s.switchText}>{isRegister?'Already registered? ':'New to Flash Remit? '}</Text><Link href={isRegister?'/login':'/register'} style={s.link}>{isRegister?'Log in':'Create account'}</Link></View>
    </View>
  </KeyboardAvoidingView></SafeAreaView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#F5F8FF'},center:{flex:1,justifyContent:'center',alignItems:'center',padding:20},
 webPage:{flex:1,backgroundColor:'#101D2D'},webCenter:{flex:1,flexDirection:'row',justifyContent:'center',alignItems:'center',padding:32,gap:48,flexWrap:'wrap'},
 webIntro:{flex:1,minWidth:280,maxWidth:430,paddingVertical:28},webEyebrow:{fontSize:11,fontWeight:'900',letterSpacing:2,color:'#D7A94B'},webHeadline:{fontSize:42,lineHeight:49,fontWeight:'900',color:'#FFFFFF',marginTop:22},webDescription:{fontSize:15,lineHeight:25,color:'#B5C1CE',marginTop:15},webPoints:{gap:15,marginTop:34},webPoint:{fontSize:12,fontWeight:'700',color:'#DCE4EB',backgroundColor:'#1A3048',padding:14,borderRadius:10,overflow:'hidden'},
 webCard:{flex:1,minWidth:300,maxWidth:440,backgroundColor:'#FFFFFF',padding:30,borderRadius:18,borderWidth:1,borderColor:'#30465D'},
 webBack:{color:'#40566D'}, 
 card:{width:'100%',maxWidth:440,backgroundColor:'#fff',padding:28,borderRadius:18,borderWidth:1,borderColor:'#E8EDF5'},
 back:{color:'#1455E8',fontWeight:'700',marginBottom:26},logo:{fontSize:18,fontWeight:'900',color:'#101B35'},
 title:{fontSize:27,fontWeight:'900',color:'#14213D',marginTop:26},sub:{color:'#7B8799',fontSize:13,lineHeight:20,marginTop:8,marginBottom:18},
 label:{color:'#536078',fontSize:10,fontWeight:'900',letterSpacing:1,marginTop:15,marginBottom:8},
 input:{height:50,borderWidth:1,borderColor:'#DFE5EE',borderRadius:9,paddingHorizontal:13,color:'#17233D'},
 submit:{height:52,borderRadius:10,backgroundColor:'#1455E8',alignItems:'center',justifyContent:'center',marginTop:24},
 submitText:{color:'#fff',fontWeight:'900'},switch:{flexDirection:'row',justifyContent:'center',marginTop:22,flexWrap:'wrap'},
 switchText:{color:'#7B8799',fontSize:12},link:{color:'#1455E8',fontSize:12,fontWeight:'900'},
 message:{backgroundColor:'#EFF5FF',padding:12,borderRadius:8,marginTop:16},error:{backgroundColor:'#FFF0F0'}
});
