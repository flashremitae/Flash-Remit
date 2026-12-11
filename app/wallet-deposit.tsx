import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';

type Deposit={id:string;amount:number|string;deposit_method:string;payment_reference:string|null;status:string;created_at:string};
const allowed=['image/jpeg','image/png','image/webp','application/pdf'];
export default function WalletDeposit(){
 const router=useRouter();const [amount,setAmount]=useState('');const [method,setMethod]=useState('bank_transfer');const [reference,setReference]=useState('');const [file,setFile]=useState<DocumentPicker.DocumentPickerAsset|null>(null);const [rows,setRows]=useState<Deposit[]>([]);const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [notice,setNotice]=useState('');
 const load=useCallback(async()=>{setLoading(true);const {data:user}=await supabase.auth.getUser();if(!user.user){router.replace('/login');return;}const {data,error:e}=await supabase.from('deposit_requests').select('id,amount,deposit_method,payment_reference,status,created_at').eq('user_id',user.user.id).order('created_at',{ascending:false}).limit(20);if(e)setError(e.message);else setRows((data||[]) as Deposit[]);setLoading(false);},[router]);
 useEffect(()=>{load();},[load]);
 const pick=async()=>{setError('');const result=await DocumentPicker.getDocumentAsync({type:allowed,copyToCacheDirectory:true,multiple:false});if(result.canceled)return;const asset=result.assets[0];if(asset.size&&asset.size>10*1024*1024){setError('The receipt must be 10 MB or smaller.');return;}if(asset.mimeType&&!allowed.includes(asset.mimeType)){setError('Upload a PDF, JPG, PNG or WebP receipt.');return;}setFile(asset);};
 const submit=async()=>{const value=Number(amount);if(!Number.isFinite(value)||value<=0||Math.round(value*100)!==value*100){setError('Enter a valid deposit amount with up to two decimal places.');return;}if(!file){setError('Please attach your bank transfer or cash deposit receipt.');return;}setBusy(true);setError('');setNotice('');
  const {data:user}=await supabase.auth.getUser();if(!user.user){setBusy(false);router.replace('/login');return;}
  try{
   const mime=file.mimeType||'application/octet-stream';if(!allowed.includes(mime))throw new Error('Unsupported receipt file type.');
   const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path=user.user.id+'/'+Date.now()+'-'+safeName;
   let blob:Blob;
   if(file.file)blob=file.file;else{const response=await fetch(file.uri);blob=await response.blob();}
   const {error:uploadError}=await supabase.storage.from('flash-remit-deposits').upload(path,blob,{contentType:mime,upsert:false});
   if(uploadError)throw uploadError;
   const {error:insertError}=await supabase.from('deposit_requests').insert({user_id:user.user.id,amount:value,currency:'AED',deposit_method:method,payment_reference:reference.trim()||null,receipt_path:path,status:'pending'});
   if(insertError){await supabase.storage.from('flash-remit-deposits').remove([path]);throw insertError;}
   setNotice('Deposit request submitted. Your wallet will only be credited after an administrator confirms that the funds have actually arrived.');
   setAmount('');setReference('');setFile(null);await load();
  }catch(e:any){setError(e?.message||'Could not submit the deposit request.');}
  setBusy(false);
 };
 return <SafeAreaView style={s.page}><View style={s.nav}><Pressable onPress={()=>router.replace('/dashboard')}><Text style={s.link}>‹ Dashboard</Text></Pressable><Text style={s.logo}>FLASH REMIT</Text><View style={{width:65}}/></View><ScrollView contentContainerStyle={s.body}>
 <Text style={s.title}>Add money to your AED wallet</Text><Text style={s.intro}>Submit a bank transfer or cash deposit request with its receipt. This does not credit your wallet immediately.</Text>
 <View style={s.card}><Text style={s.label}>DEPOSIT METHOD</Text><View style={s.methods}>{[{key:'bank_transfer',label:'Bank transfer'},{key:'cash_deposit',label:'Cash deposit'}].map(x=><Pressable key={x.key} onPress={()=>setMethod(x.key)} style={[s.method,method===x.key&&s.methodActive]}><Text style={[s.methodText,method===x.key&&s.methodTextActive]}>{x.label}</Text></Pressable>)}</View>
 <Text style={s.instruction}>Use only the official deposit instructions provided by Flash Remit support. No bank account or cash-collection details are displayed here yet.</Text>
 <Text style={[s.label,{marginTop:18}]}>AMOUNT (AED)</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" style={s.input}/>
 <Text style={[s.label,{marginTop:12}]}>PAYMENT REFERENCE (OPTIONAL)</Text><TextInput value={reference} onChangeText={setReference} placeholder="Bank reference or receipt number" style={s.input}/>
 <Pressable style={s.upload} onPress={pick}><Text style={s.uploadText}>{file?'Receipt selected: '+file.name:'＋ Attach receipt (PDF, JPG, PNG, WebP)'}</Text></Pressable>
 <Text style={s.small}>Maximum file size 10 MB. Your receipt is stored in a private bucket.</Text>
 <Pressable style={[s.button,busy&&{opacity:.5}]} disabled={busy} onPress={submit}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Submit deposit request</Text>}</Pressable>
 </View>
 {error?<Text style={s.error}>{error}</Text>:null}{notice?<View style={s.success}><Text style={s.successText}>{notice}</Text></View>:null}
 <Text style={s.sectionTitle}>Your deposit requests</Text>{loading?<ActivityIndicator color="#596B80"/>:rows.length===0?<Text style={s.intro}>No deposit requests yet.</Text>:rows.map(r=><View key={r.id} style={s.row}><View style={{flex:1}}><Text style={s.rowTitle}>AED {Number(r.amount).toFixed(2)} · {r.deposit_method.replace('_',' ')}</Text><Text style={s.small}>{new Date(r.created_at).toLocaleString()}</Text></View><Text style={s.status}>{r.status.toUpperCase()}</Text></View>)}
 <Text style={s.notice}>Never upload card PINs, passwords or one-time passcodes. Flash Remit staff must verify the actual funds received before any wallet credit is posted.</Text>
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F5F6F7'},nav:{height:66,backgroundColor:'#fff',paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},link:{fontSize:12,color:'#596B80',fontWeight:'800'},logo:{fontSize:16,fontWeight:'900',color:'#17243A'},body:{width:'100%',maxWidth:680,alignSelf:'center',padding:22,paddingBottom:50},title:{fontSize:27,fontWeight:'900',color:'#17243A'},intro:{fontSize:12,lineHeight:18,color:'#687482',marginTop:8,marginBottom:14},card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E2E6EA',borderRadius:14,padding:16},label:{fontSize:10,color:'#687482',fontWeight:'900',letterSpacing:1},methods:{flexDirection:'row',gap:8,marginTop:9},method:{borderWidth:1,borderColor:'#DDE2E7',borderRadius:8,padding:10},methodActive:{backgroundColor:'#465565',borderColor:'#465565'},methodText:{fontSize:11,color:'#536170'},methodTextActive:{color:'#fff',fontWeight:'900'},instruction:{fontSize:11,lineHeight:17,color:'#687482',backgroundColor:'#F3F5F6',padding:11,borderRadius:8,marginTop:13},input:{height:48,borderWidth:1,borderColor:'#DCE1E6',borderRadius:8,paddingHorizontal:12,marginTop:7,color:'#26313B'},upload:{borderWidth:1,borderStyle:'dashed',borderColor:'#AEB8C2',borderRadius:9,padding:15,marginTop:16,alignItems:'center'},uploadText:{fontSize:11,color:'#465565',fontWeight:'800'},small:{fontSize:10,color:'#788391',marginTop:6},button:{height:46,backgroundColor:'#465565',borderRadius:8,alignItems:'center',justifyContent:'center',marginTop:18},buttonText:{fontSize:12,color:'#fff',fontWeight:'900'},error:{color:'#9B302B',fontSize:12,marginTop:12},success:{backgroundColor:'#E8F1EA',padding:12,borderRadius:9,marginTop:12},successText:{fontSize:11,color:'#315D40',lineHeight:17},sectionTitle:{fontSize:18,fontWeight:'900',color:'#26313B',marginTop:25,marginBottom:12},row:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E2E6EA',borderRadius:9,padding:13,marginBottom:8,flexDirection:'row',alignItems:'center'},rowTitle:{fontSize:12,fontWeight:'900',color:'#26313B'},status:{fontSize:9,fontWeight:'900',color:'#596B80'},notice:{fontSize:10,color:'#7A8794',lineHeight:16,marginTop:18}});
