import React, { useState } from 'react';
import {ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

type Recipient = { recipient_name: string };
type TransferResult = { transfer_id: string; amount: number; currency: string; recipient_name: string; created_at: string };

function makeRequestId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

export default function WalletTransfer() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [requestId, setRequestId] = useState(makeRequestId());
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [result, setResult] = useState<TransferResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const lookup = async () => {
    setBusy(true); setError(''); setMessage(''); setRecipient(null); setResult(null);
    const { data, error: lookupError } = await supabase.rpc('lookup_wallet_recipient', { p_mobile_number: phone });
    setBusy(false);
    if (lookupError) { setError(lookupError.message); return; }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.recipient_name) { setError('No eligible Flash Remit wallet was found.'); return; }
    setRecipient(row);
    setMessage('Recipient found. Check the name carefully before sending.');
  };

  const send = async () => {
    const value = Number(amount);
    if (!recipient) { setError('Find and confirm a recipient first.'); return; }
    if (!Number.isFinite(value) || value <= 0 || Math.round(value * 100) !== value * 100) {
      setError('Enter an amount greater than zero with no more than two decimal places.'); return;
    }
    setBusy(true); setError(''); setMessage('');
    const { data, error: transferError } = await supabase.rpc('send_wallet_transfer', {
      p_mobile_number: phone,
      p_amount: value,
      p_request_id: requestId
    });
    setBusy(false);
    if (transferError) { setError(transferError.message); return; }
    const row = (Array.isArray(data) ? data[0] : data) as TransferResult | undefined;
    if (!row?.transfer_id) { setError('The transfer could not be confirmed. Refresh your history before retrying.'); return; }
    setResult(row);
    setRequestId(makeRequestId());
    setMessage('Your wallet transfer has been posted.');
  };

  return <SafeAreaView style={s.page}>
    <View style={s.nav}><Pressable onPress={() => router.replace('/dashboard')}><Text style={s.navLink}>‹ Dashboard</Text></Pressable><Text style={s.logo}>FLASH REMIT</Text><View style={{width:65}} /></View>
    <ScrollView contentContainerStyle={s.body}>
      <Text style={s.kicker}>AED WALLET</Text>
      <Text style={s.title}>Send to a Flash Remit wallet</Text>
      <Text style={s.intro}>Enter the recipient's UAE mobile number. The recipient must have an approved KYC application and an active AED wallet.</Text>
      {result ? <View style={s.success}>
        <Text style={s.successTitle}>Transfer successful</Text>
        <Text style={s.successAmount}>AED {Number(result.amount).toFixed(2)}</Text>
        <Text style={s.text}>Sent to {result.recipient_name}</Text>
        <Text style={s.small}>Reference: {result.transfer_id}</Text>
        <Pressable style={s.button} onPress={() => router.replace('/wallet-history')}><Text style={s.buttonText}>View transaction history</Text></Pressable>
        <Pressable style={s.secondary} onPress={() => router.replace('/dashboard')}><Text style={s.secondaryText}>Back to dashboard</Text></Pressable>
      </View> : <>
        <View style={s.card}>
          <Text style={s.label}>RECIPIENT MOBILE NUMBER</Text>
          <TextInput value={phone} onChangeText={v => {setPhone(v);setRecipient(null);}} placeholder="05XXXXXXXX or +9715XXXXXXXX" keyboardType="phone-pad" style={s.input} />
          <Pressable style={[s.button, busy && s.disabled]} disabled={busy || phone.trim().length < 8} onPress={lookup}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>Find recipient</Text>}
          </Pressable>
          {recipient ? <View style={s.recipient}><Text style={s.small}>RECIPIENT</Text><Text style={s.recipientName}>{recipient.recipient_name}</Text><Text style={s.small}>Confirm this is the person you intend to pay.</Text></View> : null}
          <Text style={[s.label,{marginTop:20}]}>AMOUNT (AED)</Text>
          <TextInput value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" style={s.input} />
          <Pressable style={[s.button, (!recipient || busy) && s.disabled]} disabled={!recipient || busy} onPress={send}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>Confirm and send</Text>}
          </Pressable>
        </View>
      </>}
      {error ? <View style={s.error}><Text style={s.errorText}>{error}</Text></View> : null}
      {message ? <Text style={s.message}>{message}</Text> : null}
      <Text style={s.notice}>Internal AED wallet transfers only. Mobile numbers are matched against the latest approved KYC record. Mobile ownership OTP verification is not yet enabled. Use test accounts and test balances only; do not use for live customer funds until UAE regulatory approval, phone verification, fraud controls and operational sign-off are complete.</Text>
    </ScrollView>
  </SafeAreaView>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:Platform.OS === 'android' ? '#F6F1E7' : '#F5F6F7'},nav:{height:66,backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 navLink:{color:Platform.OS === 'android' ? '#D6B66B' : '#596B80',fontWeight:'800',fontSize:12},logo:{fontWeight:'900',fontSize:16,color:Platform.OS === 'android' ? '#101D35' : '#17243A'},
 body:{width:'100%',maxWidth:620,alignSelf:'center',padding:22,paddingBottom:48},kicker:{fontSize:10,color:'#718092',fontWeight:'900',letterSpacing:1.5},
 title:{fontSize:28,color:Platform.OS === 'android' ? '#101D35' : '#17243A',fontWeight:'900',marginTop:8},intro:{fontSize:13,lineHeight:20,color:Platform.OS === 'android' ? '#7A756B' : '#647084',marginTop:10,marginBottom:20},
 card:{backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',borderColor:Platform.OS === 'android' ? '#E7DFD1' : '#E2E6EA',borderWidth:1,borderRadius:14,padding:18},label:{fontSize:10,color:Platform.OS === 'android' ? '#7A756B' : '#687482',fontWeight:'900',letterSpacing:1},
 input:{height:52,borderWidth:1,borderColor:Platform.OS === 'android' ? '#D9D0C2' : '#DCE1E6',borderRadius:9,paddingHorizontal:13,fontSize:15,color:Platform.OS === 'android' ? '#17243A' : '#26313B',marginTop:8,marginBottom:14,backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff'},
 button:{minHeight:46,backgroundColor:Platform.OS === 'android' ? '#101D35' : '#465565',borderRadius:9,alignItems:'center',justifyContent:'center',paddingHorizontal:16,marginTop:4},
 buttonText:{fontSize:12,color:Platform.OS === 'android' ? '#FFFFFF' : '#fff',fontWeight:'900'},disabled:{opacity:0.45},recipient:{backgroundColor:Platform.OS === 'android' ? '#F6F1E7' : '#F2F4F6',borderRadius:9,padding:13,marginTop:12},
 recipientName:{fontSize:20,fontWeight:'900',color:'#243347',marginTop:4,marginBottom:4},small:{fontSize:10,color:Platform.OS === 'android' ? '#7A756B' : '#778391',marginTop:5},
 error:{padding:12,backgroundColor:'#FBEDEC',borderRadius:9,marginTop:14},errorText:{fontSize:12,color:'#9B302B'},message:{fontSize:11,color:Platform.OS === 'android' ? '#55504A' : '#536170',marginTop:12},
 notice:{fontSize:10,color:'#7A8794',lineHeight:16,marginTop:22},success:{backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',borderWidth:1,borderColor:'#DDE6DE',borderRadius:14,padding:20},
 successTitle:{fontSize:19,color:'#315D40',fontWeight:'900'},successAmount:{fontSize:32,color:Platform.OS === 'android' ? '#101D35' : '#17243A',fontWeight:'900',marginTop:14},text:{fontSize:13,color:'#566273',marginTop:7},
 secondary:{alignItems:'center',padding:13,marginTop:5},secondaryText:{fontSize:12,color:Platform.OS === 'android' ? '#D6B66B' : '#596B80',fontWeight:'800'}
});