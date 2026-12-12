import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,SafeAreaView,ScrollView,StyleSheet,Text,TextInput,View, Platform } from 'react-native';
import {useRouter} from 'expo-router';
import {supabase} from '../lib/supabase';

export default function KycApplication(){
 const router=useRouter();
 const [email,setEmail]=useState('');
 const [name,setName]=useState('');
 const [mobile,setMobile]=useState('');
 const [dob,setDob]=useState('');
 const [nationality,setNationality]=useState('');
 const [idNumber,setIdNumber]=useState('');
 const [issue,setIssue]=useState('');
 const [expiry,setExpiry]=useState('');
 const [employer,setEmployer]=useState('');
 const [salary,setSalary]=useState('');
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('');
 const [checking,setChecking]=useState(true);
 const [notice,setNotice]=useState('');
 const [bad,setBad]=useState(false);
 useEffect(()=>{(async()=>{const {data}=await supabase.auth.getUser();if(!data.user){router.replace('/login');setChecking(false);return;}setEmail(data.user.email||'');const {data:existing}=await supabase.from('kyc_applications').select('legal_name,status,date_of_birth,nationality').eq('user_id',data.user.id).order('created_at',{ascending:false}).limit(1).maybeSingle();if(existing){setName(existing.legal_name||'');setDob(existing.date_of_birth||'');setNationality(existing.nationality||'');setStatus(existing.status||'');if(existing.status==='approved')router.replace('/dashboard');}setChecking(false);})();},[router]);
 const formatEmiratesId=(value:string)=>{const digits=value.replace(/\D/g,'').slice(0,15);const parts=[digits.slice(0,3),digits.slice(3,7),digits.slice(7,14),digits.slice(14,15)].filter(Boolean);return parts.join('-');};
 const submit=async()=>{
  setNotice('');setBad(false);
  if(!name.trim()||!email.trim()||!mobile.trim()||!/^784-\d{4}-\d{7}-\d$/.test(formatEmiratesId(idNumber))||!issue||!expiry||!employer.trim()||!salary.trim()){setBad(true);setNotice('Please complete all fields, including date of birth and nationality. Enter the Emirates ID in the format 784-1234-5678912-3.');return;}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(issue)||!/^\d{4}-\d{2}-\d{2}$/.test(expiry)||expiry<=issue){setBad(true);setNotice('Enter valid dates in YYYY-MM-DD format. Expiry must be after issue date.');return;}
  const amount=Number(salary);if(!Number.isFinite(amount)||amount<=0){setBad(true);setNotice('Enter a valid monthly salary in AED.');return;}
  setBusy(true);
  const {data}=await supabase.auth.getUser();
  if(!data.user){setBusy(false);router.replace('/login');return;}
  const {error}=await supabase.from('kyc_applications').insert({user_id:data.user.id,legal_name:name.trim(),email:email.trim(),mobile_number:mobile.trim(),date_of_birth:dob,nationality:nationality.trim(),document_type:'emirates_id',document_reference:idNumber.replace(/\D/g,''),emirates_id_number:idNumber.replace(/\D/g,''),emirates_id_issue_date:issue,emirates_id_expiry_date:expiry,employer_name:employer.trim(),monthly_salary_aed:amount,status:'pending'});
  if(error){setBad(true);setNotice(error.message);}else{setStatus('pending');setNotice('Your KYC details have been submitted for administrator review.');}
  setBusy(false);
 };
 const field=(label:string,value:string,set:(v:string)=>void,placeholder:string,keyboardType:any='default')=><><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={set} placeholder={placeholder} keyboardType={keyboardType} style={s.input}/></>;
 if(checking) return <SafeAreaView style={s.page}><ActivityIndicator size="large" color="#596B80" style={{marginTop:80}}/></SafeAreaView>;
 return <SafeAreaView style={s.page}><View style={s.nav}><Pressable onPress={()=>router.replace('/dashboard')}><Text style={s.navText}>← Dashboard</Text></Pressable><Text style={s.brand}>FLASH REMIT</Text><View/></View>
 <ScrollView contentContainerStyle={s.body}><Text style={s.kicker}>IDENTITY & COMPLIANCE</Text><Text style={s.title}>KYC verification</Text><Text style={s.intro}>Complete your details for review. You do not need to upload Emirates ID images at this stage. An administrator will review the information you submit.</Text>
 {status!==''&&<View style={s.status}><Text style={s.statusTitle}>Current application: {status.replace('_',' ').toUpperCase()}</Text><Text style={s.hint}>Your submitted details are subject to administrator verification.</Text></View>}
 {status==='approved' ? <View style={s.card}><Text style={s.section}>KYC approved</Text><Text style={s.intro}>Your identity verification has been approved. You do not need to submit another application. Return to your dashboard to view your AED wallet and account features.</Text><Pressable style={s.submit} onPress={()=>router.replace('/dashboard')}><Text style={s.submitText}>Return to dashboard</Text></Pressable></View> : (status==='pending'||status==='under_review') ? <View style={s.card}><Text style={s.section}>Application under review</Text><Text style={s.intro}>Your application has already been submitted. Please wait for the administrator's decision. You do not need to submit it again.</Text><Pressable style={s.submit} onPress={()=>router.replace('/dashboard')}><Text style={s.submitText}>Return to dashboard</Text></Pressable></View> : <View style={s.card}><Text style={s.section}>Personal information</Text>
 {field('FULL NAME AS ON EMIRATES ID',name,setName,'Full legal name')}
 {field('EMAIL ADDRESS',email,setEmail,'Email address','email-address')}
 {field('MOBILE NUMBER',mobile,setMobile,'UAE mobile number','phone-pad')}\n {field('DATE OF BIRTH (YYYY-MM-DD)',dob,setDob,'YYYY-MM-DD')}\n {field('NATIONALITY',nationality,setNationality,'Enter your nationality (e.g. Indian, Pakistani, Filipino)')}
 <Text style={s.section}>Emirates ID details</Text>
 <Text style={s.label}>EMIRATES ID NUMBER</Text><TextInput value={idNumber} onChangeText={v=>setIdNumber(formatEmiratesId(v))} placeholder="784-1234-5678912-3" keyboardType="number-pad" maxLength={18} style={s.input}/>
 {field('DATE OF ISSUE (YYYY-MM-DD)',issue,setIssue,'2025-01-31')}
 {field('DATE OF EXPIRY (YYYY-MM-DD)',expiry,setExpiry,'2027-01-31')}
 <Text style={s.section}>Employment & income</Text>
 {field('EMPLOYER NAME',employer,setEmployer,'Company / employer name')}
 {field('MONTHLY SALARY (AED)',salary,setSalary,'Monthly salary','decimal-pad')}
 {!!notice&&<View style={[s.notice,bad&&s.error]}><Text style={s.noticeText}>{notice}</Text></View>}
 <Pressable style={[s.submit,busy&&{opacity:.6}]} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.submitText}>Submit for verification</Text>}</Pressable>
 <Text style={s.hint}>Submitting this form does not mean KYC is approved. Your account remains subject to manual review.</Text>
 </View>}</ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:Platform.OS === 'android' ? '#F6F1E7' : '#F5F6F7'},nav:{height:64,backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',borderBottomWidth:1,borderBottomColor:'#E7E9EC',paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},navText:{fontSize:12,color:'#596574',fontWeight:'700'},brand:{fontSize:15,color:'#252B33',fontWeight:'900'},body:{width:'100%',maxWidth:760,alignSelf:'center',padding:22,paddingBottom:50},kicker:{fontSize:10,color:Platform.OS === 'android' ? '#7A756B' : '#687482',fontWeight:'800',letterSpacing:1.3},title:{fontSize:29,color:'#252B33',fontWeight:'800',marginTop:8},intro:{fontSize:13,color:'#6D7782',lineHeight:21,marginTop:9,marginBottom:20},card:{backgroundColor:Platform.OS === 'android' ? '#FFFFFF' : '#fff',borderWidth:1,borderColor:'#E5E8EB',borderRadius:12,padding:20},section:{fontSize:16,color:'#303943',fontWeight:'800',marginTop:10,marginBottom:4},label:{fontSize:10,color:'#5F6974',fontWeight:'800',letterSpacing:.6,marginTop:17,marginBottom:7},input:{height:46,borderWidth:1,borderColor:'#DDE1E5',borderRadius:8,paddingHorizontal:12,fontSize:13,color:Platform.OS === 'android' ? '#17243A' : '#26313B'},submit:{height:48,backgroundColor:Platform.OS === 'android' ? '#101D35' : '#465565',borderRadius:8,alignItems:'center',justifyContent:'center',marginTop:22},submitText:{color:Platform.OS === 'android' ? '#FFFFFF' : '#fff',fontSize:12,fontWeight:'800'},status:{backgroundColor:'#EEF0F2',padding:13,borderRadius:8,marginBottom:14},statusTitle:{fontSize:11,color:Platform.OS === 'android' ? '#101D35' : '#465565',fontWeight:'900'},hint:{fontSize:10,color:'#87919A',lineHeight:16,marginTop:10},notice:{backgroundColor:'#EEF1F3',padding:12,borderRadius:8,marginTop:15},error:{backgroundColor:'#F5EEEE'},noticeText:{fontSize:12,color:'#4F5A65',lineHeight:18}});
