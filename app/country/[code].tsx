import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

type CountryInfo = { name?: { common?: string }; capital?: string[]; population?: number; region?: string; subregion?: string; currencies?: Record<string,{name?:string;symbol?:string}> };
type Indicator = { date:string; value:number|null };
const attractions:Record<string,string[]> = {
 IN:['Taj Mahal · Agra','Jaipur City Palace · Jaipur','Varanasi Ghats · Varanasi','Kerala Backwaters · Kerala','Golden Temple · Amritsar'],
 PK:['Faisal Mosque · Islamabad','Badshahi Mosque · Lahore','Hunza Valley · Gilgit-Baltistan','Mohenjo-daro · Sindh','K2 region · Gilgit-Baltistan'],
 NP:['Mount Everest region · Koshi','Pokhara and Phewa Lake · Gandaki','Lumbini · Lumbini','Chitwan National Park · Bagmati','Kathmandu Durbar Square · Bagmati'],
 CN:['Great Wall · Northern China','Forbidden City · Beijing','Terracotta Army · Xi’an','Li River · Guangxi','The Bund · Shanghai'],
 BD:['Sundarbans · Khulna','Cox’s Bazar · Chattogram','Lalbagh Fort · Dhaka','Srimangal tea gardens · Sylhet','Bagerhat Mosque City · Khulna'],
 EG:['Pyramids of Giza · Giza','Karnak Temple · Luxor','Valley of the Kings · Luxor','Abu Simbel · Aswan','Ras Mohammed · South Sinai'],
 LK:['Sigiriya · Central Province','Temple of the Tooth · Kandy','Galle Fort · Southern Province','Yala National Park · Southern Province','Ella and Nine Arch Bridge · Uva'],
 VN:['Ha Long Bay · Quang Ninh','Hoi An Ancient Town · Quang Nam','Phong Nha caves · Quang Binh','Imperial City · Hue','Ho Chi Minh City landmarks'],
 TH:['Grand Palace · Bangkok','Wat Arun · Bangkok','Phi Phi Islands · Krabi','Doi Inthanon · Chiang Mai','Ayutthaya Historical Park · Ayutthaya'],
 MY:['Petronas Towers · Kuala Lumpur','George Town · Penang','Mount Kinabalu · Sabah','Langkawi Geopark · Kedah','Batu Caves · Selangor'],
 SG:['Gardens by the Bay · Singapore','Marina Bay Sands · Singapore','Sentosa Island · Singapore','Singapore Botanic Gardens · Singapore','National Gallery · Singapore'],
 ES:['Sagrada Família · Barcelona','Alhambra · Granada','Prado Museum · Madrid','Seville Cathedral · Seville','Teide National Park · Tenerife'],
 IT:['Colosseum · Rome','Venice canals · Veneto','Florence historic centre · Tuscany','Leaning Tower · Pisa','Amalfi Coast · Campania'],
 FR:['Eiffel Tower · Paris','Louvre Museum · Paris','Palace of Versailles · Versailles','Mont-Saint-Michel · Normandy','French Riviera · Provence-Alpes-Côte d’Azur'],
 DE:['Brandenburg Gate · Berlin','Neuschwanstein Castle · Bavaria','Cologne Cathedral · Cologne','Black Forest · Baden-Württemberg','Miniatur Wunderland · Hamburg'],
 NL:['Rijksmuseum · Amsterdam','Keukenhof · Lisse','Kinderdijk windmills · South Holland','Canal Ring · Amsterdam','Mauritshuis · The Hague'],
 GB:['Tower of London · London','Edinburgh Castle · Edinburgh','Stonehenge · Wiltshire','Lake District · Cumbria','Roman Baths · Bath'],
 US:['Statue of Liberty · New York','Grand Canyon · Arizona','Yellowstone National Park · Wyoming region','Golden Gate Bridge · San Francisco','National Mall · Washington, D.C.'],
 CA:['Banff National Park · Alberta','Niagara Falls · Ontario','Old Québec · Québec','CN Tower · Toronto','Gros Morne National Park · Newfoundland and Labrador'],
 AU:['Sydney Opera House · New South Wales','Great Barrier Reef · Queensland','Uluru-Kata Tjuta · Northern Territory','Great Ocean Road · Victoria','Kakadu National Park · Northern Territory']
};
const fallbackNames:Record<string,string> = {IN:'India',PK:'Pakistan',NP:'Nepal',CN:'China',BD:'Bangladesh',EG:'Egypt',LK:'Sri Lanka',VN:'Vietnam',TH:'Thailand',MY:'Malaysia',SG:'Singapore',ES:'Spain',IT:'Italy',FR:'France',DE:'Germany',NL:'Netherlands',GB:'United Kingdom',US:'United States',CA:'Canada',AU:'Australia'};
const currencies:Record<string,string> = {IN:'INR',PK:'PKR',NP:'NPR',CN:'CNY',BD:'BDT',EG:'EGP',LK:'LKR',VN:'VND',TH:'THB',MY:'MYR',SG:'SGD',ES:'EUR',IT:'EUR',FR:'EUR',DE:'EUR',NL:'EUR',GB:'GBP',US:'USD',CA:'CAD',AU:'AUD'};
const fmt=(n:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(n);
export default function CountryProfile(){
 const router=useRouter(); const {code}=useLocalSearchParams<{code:string}>(); const id=(code||'').toUpperCase();
 const [info,setInfo]=useState<CountryInfo|null>(null); const [population,setPopulation]=useState<Indicator|null>(null); const [remittance,setRemittance]=useState<Indicator|null>(null); const [fx,setFx]=useState<number|null>(null); const [states,setStates]=useState<string[]>([]); const [loading,setLoading]=useState(true); const [statesLoading,setStatesLoading]=useState(true); const [error,setError]=useState('');
 const name=fallbackNames[id]||id; const currency=currencies[id]||'';
 useEffect(()=>{let live=true;setLoading(true);setError('');
  Promise.all([
   fetch('https://restcountries.com/v3.1/alpha/'+id+'?fields=name,capital,population,region,subregion,currencies').then(r=>r.ok?r.json():Promise.reject(new Error('Country details unavailable'))),
   fetch('https://api.worldbank.org/v2/country/'+id+'/indicator/SP.POP.TOTL?format=json&per_page=20').then(r=>r.ok?r.json():Promise.reject(new Error('Population data unavailable'))),
   fetch('https://api.worldbank.org/v2/country/'+id+'/indicator/BX.TRF.PWKR.CD?format=json&per_page=20').then(r=>r.ok?r.json():Promise.reject(new Error('Remittance data unavailable'))),
   fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.ok?r.json():Promise.reject(new Error('Exchange rate unavailable')))
  ]).then(([countryData,popData,remitData,rateData])=>{
   if(!live)return; const country=Array.isArray(countryData)?countryData[0]:countryData;setInfo(country);
   const p=(popData?.[1]||[]).find((x:Indicator)=>x.value!=null);setPopulation(p||null);
   const m=(remitData?.[1]||[]).find((x:Indicator)=>x.value!=null);setRemittance(m||null);
   const codeCurrency=country?.currencies?Object.keys(country.currencies)[0]:currency;
   const rate=rateData?.rates?.[codeCurrency];setFx(codeCurrency==='USD'?1:(typeof rate==='number'?rate:null));
  }).catch(e=>{if(live)setError(e instanceof Error?e.message:'Country data could not be loaded.');}).finally(()=>{if(live)setLoading(false);});
  fetch('https://countriesnow.space/api/v0.1/countries/states', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({country:name})})
   .then(r=>r.ok?r.json():Promise.reject(new Error(''))).then(d=>{if(live)setStates((d?.data?.states||[]).map((s:{name:string})=>s.name));}).catch(()=>{}).finally(()=>{if(live)setStatesLoading(false);});
  return()=>{live=false;};
 },[id]);
 const actualCurrency=info?.currencies?Object.keys(info.currencies)[0]:currency;
 const currencyName=info?.currencies?.[actualCurrency]?.name||actualCurrency;
 const localAmount=remittance?.value!=null&&fx!=null?remittance.value*fx:null;
 return <SafeAreaView style={s.page}><View style={s.nav}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable><Text style={s.brand}>FLASH REMIT</Text><View style={{width:50}}/></View>
 <ScrollView contentContainerStyle={s.body}>
  <Text style={s.eyebrow}>DESTINATION COUNTRY GUIDE</Text><Text style={s.title}>{name}</Text><Text style={s.sub}>{info?.region?info.region+' · '+(info.subregion||''): 'Country profile'}  {actualCurrency?'· '+actualCurrency:''}</Text>
  {loading?<ActivityIndicator size="large" color="#263B52" style={{margin:28}}/>:null}
  {error?<Text style={s.error}>{error}</Text>:null}
  <View style={s.card}><Text style={s.section}>At a glance</Text><View style={s.statRow}><View style={s.stat}><Text style={s.statLabel}>CAPITAL</Text><Text style={s.statValue}>{info?.capital?.join(', ')||'Not available'}</Text></View><View style={s.stat}><Text style={s.statLabel}>POPULATION</Text><Text style={s.statValue}>{population?.value!=null?fmt(population.value):info?.population?fmt(info.population):'Not available'}</Text><Text style={s.note}>{population?.date?'World Bank · '+population.date:'Latest country profile'}</Text></View></View><View style={s.stat}><Text style={s.statLabel}>LOCAL CURRENCY</Text><Text style={s.statValue}>{currencyName} ({actualCurrency})</Text></View></View>
  <View style={s.card}><Text style={s.section}>Annual remittances received</Text><Text style={s.big}>{remittance?.value!=null?'US$ '+fmt(remittance.value):'Data unavailable'}</Text><Text style={s.note}>{remittance?.date?'World Bank reported value · '+remittance.date:'Latest published World Bank observation not available'} · Personal remittances received, current US dollars.</Text><View style={s.rule}/><Text style={s.statLabel}>APPROXIMATE LOCAL-CURRENCY EQUIVALENT</Text><Text style={s.statValue}>{localAmount!=null?actualCurrency+' '+fmt(localAmount):'Not available'}</Text><Text style={s.note}>{fx!=null?'Converted using a current indicative USD exchange rate. Not an official historical-year conversion.':'Exchange rate currently unavailable.'}</Text><Text style={s.note}>Countries publish financial years differently. The year shown is the latest available World Bank data year, not necessarily the country's financial year.</Text></View>
  <View style={s.card}><Text style={s.section}>States, provinces and territories</Text>{statesLoading?<ActivityIndicator color="#263B52"/>:states.length?states.map((v,i)=><Text key={i} style={s.listItem}>•  {v}</Text>):<Text style={s.note}>Administrative division list is currently unavailable for this country.</Text>}</View>
  <View style={s.card}><Text style={s.section}>Popular tourist attractions</Text>{(attractions[id]||[]).map((v,i)=><Text key={i} style={s.listItem}>{i+1}.  {v}</Text>)}</View>
  <Text style={s.source}>Sources: World Bank World Development Indicators (population and personal remittances); REST Countries (capital and currency); open.er-api.com (indicative conversion); CountriesNow (administrative divisions). Figures may be revised by the source agencies.</Text>
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4F7F9'},nav:{height:58,backgroundColor:'#fff',paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#E7ECF0'},back:{color:'#38536B',fontWeight:'800',fontSize:14},brand:{color:'#1D3045',fontWeight:'900',letterSpacing:1},body:{padding:18,paddingBottom:40,maxWidth:850,width:'100%',alignSelf:'center'},eyebrow:{fontSize:10,letterSpacing:1.7,fontWeight:'900',color:'#71869A',marginTop:12},title:{fontSize:32,fontWeight:'900',color:'#172B40',marginTop:8},sub:{fontSize:12,color:'#718091',marginTop:6,marginBottom:18},card:{backgroundColor:'#fff',borderRadius:16,padding:18,marginBottom:13,borderWidth:1,borderColor:'#E7EDF1'},section:{fontSize:17,fontWeight:'900',color:'#20364D',marginBottom:14},statRow:{flexDirection:'row',gap:20,marginBottom:16},stat:{flex:1},statLabel:{fontSize:9,fontWeight:'900',letterSpacing:1.1,color:'#82909C',marginBottom:5},statValue:{fontSize:16,fontWeight:'800',color:'#263B52',lineHeight:23},note:{fontSize:10,color:'#8A96A1',lineHeight:16,marginTop:5},big:{fontSize:24,fontWeight:'900',color:'#263B52'},rule:{height:1,backgroundColor:'#E9EEF1',marginVertical:14},listItem:{fontSize:13,color:'#425568',paddingVertical:6,lineHeight:19},source:{fontSize:9,color:'#8995A0',lineHeight:15,marginTop:4},error:{color:'#A13D3D',fontSize:12,marginBottom:12}});
