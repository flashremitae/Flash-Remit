import React from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

export default function Dashboard(){
 const router=useRouter();
 const signOut=async()=>{await supabase.auth.signOut();router.replace('/');};
 return <SafeAreaView style={s.page}>
  <View style={s.nav}><Text style={s.logo}>FLASH <Text style={{color:'#1455E8'}}>REMIT</Text></Text><Pressable onPress={signOut}><Text style={s.link}>Sign out</Text></Pressable></View>
  <View style={s.body}><Text style={s.kicker}>CUSTOMER AREA</Text><Text style={s.title}>Your dashboard</Text>
   <Text style={s.desc}>Your account is signed in. Complete identity verification before wallet deposits and transfers become available.</Text>
   <View style={s.card}><Text style={s.cardTitle}>Next step: Complete your KYC</Text><Text style={s.desc}>Identity verification and approval are required before your AED wallet can be activated.</Text><Text style={s.note}>KYC application page is the next feature to be built.</Text></View>
  </View>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#F5F8FF'},nav:{height:76,backgroundColor:'#fff',paddingHorizontal:24,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 logo:{fontWeight:'900',fontSize:19,color:'#101B35'},link:{color:'#1455E8',fontWeight:'800'},body:{padding:26},
 kicker:{color:'#1455E8',fontSize:11,fontWeight:'900',letterSpacing:1.4},title:{fontSize:34,fontWeight:'900',color:'#14213D',marginTop:12},
 desc:{fontSize:14,lineHeight:22,color:'#647084',marginTop:12},card:{backgroundColor:'#fff',borderRadius:15,borderWidth:1,borderColor:'#E8EDF5',padding:22,marginTop:28},
 cardTitle:{fontSize:18,fontWeight:'900',color:'#14213D'},note:{fontSize:12,color:'#1455E8',fontWeight:'700',marginTop:18}
});
