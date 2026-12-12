import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';

type Country={name:{common:string;official?:string};capital?:string[];population?:number;region?:string;subregion?:string;area?:number;continents?:string[];languages?:Record<string,string>;currencies?:Record<string,{name?:string;symbol?:string}>;flags?:{png?:string}};
type Place={title:string;extract?:string;thumbnail?:{source:string};fullurl?:string};
const fmt=(n:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(n);
export default function WebCountry(){
 const {code}=useLocalSearchParams<{code:string}>();const id=(code||'').toUpperCase();
 const [country,setCountry]=useState<Country|null>(null);const [places,setPlaces]=useState<Place[]>([]);const [loading,setLoading]=useState(true);const [placesLoading,setPlacesLoading]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{let live=true;setLoading(true);setError('');
  fetch('https://restcountries.com/v3.1/alpha/'+encodeURIComponent(id)+'?fields=name,capital,population,region,subregion,area,continents,languages,currencies,flags')
   .then(r=>{if(!r.ok)throw new Error('Country information is unavailable.');return r.json();})
   .then(d=>{const c=Array.isArray(d)?d[0]:d;if(live)setCountry(c);return c;})
   .catch(e=>{if(live)setError(e instanceof Error?e.message:'Could not load country information.');})
   .finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[id]);
 useEffect(()=>{if(!country?.name.common)return;let live=true;setPlacesLoading(true);
  fetch('https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent('tourist attractions landmarks in '+country.name.common)+'&gsrnamespace=0&gsrlimit=12&prop=pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=900&exintro=1&explaintext=1&exsentences=3&format=json&origin=*')
   .then(r=>r.ok?r.json():Promise.reject(new Error('Places unavailable')))
   .then(d=>{const pages=Object.values(d?.query?.pages||{}) as Place[];if(live)setPlaces(pages.filter(p=>p.thumbnail?.source).slice(0,8));})
   .catch(()=>{if(live)setPlaces([]);}).finally(()=>{if(live)setPlacesLoading(false);});
  return()=>{live=false;};
 },[id]);
 const currency=country?.currencies?Object.entries(country.currencies)[0]:null;
 const flag=id.length===2?String.fromCodePoint(...[...id].map(c=>c.charCodeAt(0)+127397)):'🌍';
 return <SafeAreaView style={s.page}><ScrollView contentContainerStyle={s.body}>
  <Link href="/web-destinations" asChild><Pressable><Text style={s.back}>← All destinations</Text></Pressable></Link>
  {loading?<ActivityIndicator size="large" color="#D5A84A" style={{margin:32}}/>:null}
  {error?<Text style={s.error}>{error}</Text>:null}
  {country?<><View style={s.hero}><Text style={s.flag}>{flag}</Text><Text style={s.eyebrow}>COUNTRY PROFILE</Text><Text style={s.title}>{country.name.common}</Text><Text style={s.official}>{country.name.official}</Text><Text style={s.region}>{[country.region,country.subregion].filter(Boolean).join(' · ')}</Text></View>
   <View style={s.grid}>
    <View style={s.stat}><Text style={s.label}>CAPITAL</Text><Text style={s.value}>{country.capital?.join(', ')||'Not listed'}</Text></View>
    <View style={s.stat}><Text style={s.label}>POPULATION</Text><Text style={s.value}>{country.population?fmt(country.population):'Not listed'}</Text></View>
    <View style={s.stat}><Text style={s.label}>AREA</Text><Text style={s.value}>{country.area?fmt(country.area)+' km²':'Not listed'}</Text></View>
    <View style={s.stat}><Text style={s.label}>CURRENCY</Text><Text style={s.value}>{currency?currency[1].name+' ('+currency[0]+')':'Not listed'}</Text></View>
    <View style={s.stat}><Text style={s.label}>LANGUAGES</Text><Text style={s.value}>{country.languages?Object.values(country.languages).join(', '):'Not listed'}</Text></View>
    <View style={s.stat}><Text style={s.label}>CONTINENT</Text><Text style={s.value}>{country.continents?.join(', ')||country.region||'Not listed'}</Text></View>
   </View>
   <View style={s.sectionHead}><Text style={s.sectionTitle}>Places to discover</Text><Text style={s.sectionDesc}>Illustrated destination highlights and short introductions from Wikipedia. Availability varies by country.</Text></View>
   {placesLoading?<ActivityIndicator color="#D5A84A" style={{margin:24}}/>:places.length?<View style={s.places}>{places.map(p=><View key={p.title} style={s.place}><Text style={s.placeTitle}>{p.title}</Text>{p.thumbnail?<Image source={{uri:p.thumbnail.source}} style={s.placeImage} resizeMode="cover"/>:null}<Text style={s.placeDesc}>{p.extract||'Explore this destination and its local history.'}</Text>{p.fullurl?<Text style={s.source}>{p.fullurl}</Text>:null}</View>)}</View>:<Text style={s.empty}>Tourism articles and images could not be retrieved right now. Please try again later.</Text>}
   <Text style={s.disclaimer}>Country facts are supplied by REST Countries. Place descriptions and image availability are sourced from Wikipedia articles. Information may be incomplete or change over time.</Text>
  </>:null}
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4F7FA'},body:{width:'100%',maxWidth:1100,alignSelf:'center',padding:24,paddingBottom:60},back:{color:'#38536B',fontWeight:'800',marginBottom:24},hero:{backgroundColor:'#172B40',borderRadius:22,padding:30,marginBottom:16},flag:{fontSize:42},eyebrow:{fontSize:10,letterSpacing:2,fontWeight:'900',color:'#D7B66C',marginTop:16},title:{fontSize:38,fontWeight:'900',color:'#fff',marginTop:6},official:{fontSize:14,color:'#C7D1DC',marginTop:6},region:{fontSize:12,color:'#AAB8C6',marginTop:8},grid:{flexDirection:'row',flexWrap:'wrap',gap:12},stat:{width:'31%',minWidth:220,flexGrow:1,backgroundColor:'#fff',padding:18,borderRadius:14,borderWidth:1,borderColor:'#E4EAF0'},label:{fontSize:10,fontWeight:'900',letterSpacing:1,color:'#8A98A6'},value:{fontSize:16,fontWeight:'800',color:'#243A50',marginTop:8},sectionHead:{marginTop:32,marginBottom:14},sectionTitle:{fontSize:26,fontWeight:'900',color:'#1D3045'},sectionDesc:{fontSize:13,lineHeight:20,color:'#738292',marginTop:6},places:{flexDirection:'row',flexWrap:'wrap',gap:14},place:{width:'47%',minWidth:280,flexGrow:1,backgroundColor:'#fff',padding:18,borderRadius:15,borderWidth:1,borderColor:'#E4EAF0'},placeTitle:{fontSize:17,fontWeight:'900',color:'#23394F'},placeImage:{width:'100%',height:180,borderRadius:10,marginTop:12},placeDesc:{fontSize:12,lineHeight:19,color:'#657587',marginTop:10},source:{fontSize:9,color:'#9AA5B0',marginTop:8},empty:{color:'#7B8996',padding:20,backgroundColor:'#fff',borderRadius:12},disclaimer:{fontSize:10,lineHeight:16,color:'#87939E',marginTop:24},error:{color:'#A13D3D',padding:16}});
