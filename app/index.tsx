import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function HomePage() {
  return <SafeAreaView style={s.page}>
    <StatusBar style="dark" />
    <ScrollView contentContainerStyle={s.scroll}>
      <View style={s.nav}>
        <Text style={s.logo}>FLASH <Text style={{color:'#1455E8'}}>REMIT</Text></Text>
        <View style={s.navActions}>
          <Link href="/login" asChild><Pressable><Text style={s.login}>Log in</Text></Pressable></Link>
          <Link href="/register" asChild><Pressable style={s.smallBtn}><Text style={s.btnText}>Get Started</Text></Pressable></Link>
        </View>
      </View>
      <View style={s.hero}>
        <Text style={s.eyebrow}>INTERNATIONAL MONEY TRANSFERS</Text>
        <Text style={s.title}>Your money.\n<Text style={{color:'#1455E8'}}>Across borders.</Text>\nMade simple.</Text>
        <Text style={s.desc}>A simpler way to manage international money transfers from the UAE. Create an account to begin your customer journey.</Text>
        <View style={s.actions}>
          <Link href="/register" asChild><Pressable style={s.primary}><Text style={s.btnText}>Create an account →</Text></Pressable></Link>
          <Link href="/login" asChild><Pressable style={s.secondary}><Text style={s.login}>I have an account</Text></Pressable></Link>
        </View>
        <View style={s.preview}><Text style={s.previewTitle}>Plan your transfer</Text><Text style={s.previewText}>Live exchange rates and recipient amounts will appear here after an approved transfer partner is integrated.</Text></View>
      </View>
      <View style={s.footer}><Text style={s.footerTitle}>FLASH REMIT</Text><Text style={s.footerText}>Transfer services, rates and payout availability are subject to partner availability, applicable laws and regulatory requirements. This website does not execute transfers.</Text></View>
    </ScrollView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#fff'},scroll:{flexGrow:1},
 nav:{minHeight:78,paddingHorizontal:24,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#EEF1F5'},
 logo:{fontSize:20,fontWeight:'900',color:'#101B35'},navActions:{flexDirection:'row',alignItems:'center',gap:20},
 login:{color:'#17233D',fontWeight:'700'},smallBtn:{backgroundColor:'#1455E8',paddingVertical:12,paddingHorizontal:18,borderRadius:9},
 btnText:{color:'#fff',fontWeight:'800'},hero:{backgroundColor:'#F5F8FF',paddingHorizontal:28,paddingVertical:72,alignItems:'flex-start'},
 eyebrow:{color:'#1455E8',fontSize:11,fontWeight:'900',letterSpacing:1.5},title:{fontSize:48,lineHeight:57,fontWeight:'900',color:'#101B35',marginTop:22},
 desc:{fontSize:16,lineHeight:26,color:'#647084',maxWidth:550,marginTop:18},actions:{flexDirection:'row',flexWrap:'wrap',gap:12,marginTop:28},
 primary:{backgroundColor:'#1455E8',paddingHorizontal:22,paddingVertical:16,borderRadius:10},secondary:{backgroundColor:'#fff',paddingHorizontal:22,paddingVertical:16,borderRadius:10,borderWidth:1,borderColor:'#DCE4F1'},
 preview:{backgroundColor:'#fff',borderRadius:16,borderWidth:1,borderColor:'#E8EDF5',padding:22,marginTop:46,maxWidth:440,width:'100%'},
 previewTitle:{fontSize:19,fontWeight:'900',color:'#14213D'},previewText:{color:'#647084',fontSize:13,lineHeight:21,marginTop:8},
 footer:{backgroundColor:'#0B1730',padding:30},footerTitle:{color:'#fff',fontWeight:'900',fontSize:18},footerText:{color:'#A5B1C6',fontSize:12,lineHeight:19,marginTop:10}
});
