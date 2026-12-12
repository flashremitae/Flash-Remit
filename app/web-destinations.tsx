import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';

type Country = { cca2:string; name:{common:string;official?:string}; flags?:{png?:string;svg?:string}; region?:string; subregion?:string; capital?:string[]; population?:number; currencies?:Record<string,{name?:string;symbol?:string}> };
const regions = ['All','Africa','Americas','Asia','Europe','Oceania'];
const number = (n:number) => new Intl.NumberFormat('en-US').format(n);\nconst flag = (code:string) => String.fromCodePoint(...[...code.toUpperCase()].map(ch=>ch.charCodeAt(0)+127397));
export default function WebDestinations(){
 const [countries,setCountries]=useState<Country[]>([]);
 const [query,setQuery]=useState('');
 const [region,setRegion]=useState('All');
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 useEffect(()=>{let live=true;fetch('https://restcountries.com/v3.1/all?fields=name,cca2,flags,region,subregion,capital,population,currencies')
  .then(r=>{if(!r.ok)throw new Error('Country directory is temporarily unavailable.');return r.json();})
  .then((data:Country[])=>{if(live)setCountries(data.filter(c=>c.cca2&&c.name?.common).sort((a,b)=>a.name.common.localeCompare(b.name.common)));})
  .catch(e=>{if(live)setError(e instanceof Error?e.message:'Could not load countries.');})
  .finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[]);
 const filtered=useMemo(()=>countries.filter(c=>(region==='All'||c.region===region)&&c.name.common.toLowerCase().includes(query.trim().toLowerCase())),[countries,region,query]);
 return <SafeAreaView style={s.page}><ScrollView contentContainerStyle={s.body}>
  <Link href="/" asChild><Pressable><Text style={s.back}>← Flash Remit home</Text></Pressable></Link>
  <Text style={s.eyebrow}>EXPLORE THE WORLD</Text><Text style={s.title}>Destination country guide</Text>
  <Text style={s.intro}>Explore country profiles, local currencies, population, regions and places to discover around the world.</Text>
  <TextInput value={query} onChangeText={setQuery} placeholder="Search any country..." placeholderTextColor="#82909D" style={s.search}/>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>{regions.map(r=><Pressable key={r} onPress={()=>setRegion(r)} style={[s.filter,region===r&&s.filterActive]}><Text style={[s.filterText,region===r&&s.filterTextActive]}>{r}</Text></Pressable>)}</ScrollView>
  {loading?<ActivityIndicator size="large" color="#D5A84A" style={{margin:32}}/>:null}
  {error?<Text style={s.error}>{error}</Text>:null}
  {!loading?<Text style={s.count}>{filtered.length} COUNTRIES</Text>:null}
  <View style={s.grid}>{filtered.map(c=>{const currency=c.currencies?Object.keys(c.currencies)[0]:'';return <Link key={c.cca2} href={'/web-country/'+c.cca2} asChild><Pressable style={s.card}>
    <Text style={s.flag}>{flag(c.cca2)}</Text>
    <View style={s.cardCopy}><Text style={s.country}>{c.name.common}</Text><Text style={s.meta}>{c.region||'World'}{c.capital?.[0]?' · '+c.capital[0]:''}</Text><Text style={s.meta}>{currency||'Currency information'}{c.population?' · '+number(c.population)+' people':''}</Text></View><Text style={s.arrow}>›</Text>
  </Pressable></Link>;})}</View>
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4F7FA'},body:{width:'100%',maxWidth:1180,alignSelf:'center',padding:24,paddingBottom:60},back:{color:'#38536B',fontWeight:'800',marginBottom:30},eyebrow:{fontSize:11,fontWeight:'900',letterSpacing:2,color:'#A27A2D'},title:{fontSize:38,fontWeight:'900',color:'#172B40',marginTop:8},intro:{fontSize:15,lineHeight:24,color:'#657587',maxWidth:720,marginTop:10,marginBottom:24},search:{height:52,backgroundColor:'#fff',borderWidth:1,borderColor:'#E1E8ED',borderRadius:12,paddingHorizontal:16,fontSize:15,color:'#172B40',outlineStyle:'none' as any},filters:{gap:8,paddingVertical:18},filter:{paddingHorizontal:16,paddingVertical:9,borderRadius:20,backgroundColor:'#E8EDF1'},filterActive:{backgroundColor:'#1C3045'},filterText:{fontSize:12,fontWeight:'800',color:'#53677A'},filterTextActive:{color:'#fff'},count:{fontSize:10,fontWeight:'900',letterSpacing:1.5,color:'#7A8997',marginBottom:12},grid:{flexDirection:'row',flexWrap:'wrap',gap:12},card:{width:'31.5%',minWidth:250,flexGrow:1,backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:'#E5EBEF',padding:16,flexDirection:'row',alignItems:'center',gap:12},flag:{fontSize:28},cardCopy:{flex:1},country:{fontSize:15,fontWeight:'900',color:'#20364D'},meta:{fontSize:11,color:'#788796',marginTop:4},arrow:{fontSize:24,color:'#B58A3D'},error:{color:'#A13D3D',margin:20}});
