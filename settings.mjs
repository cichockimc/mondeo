// Approximate solar elevation for the Warsaw riverbank. No clock service or geolocation.
export function warsawPeriod(date=new Date()){
 const rad=Math.PI/180
 const day=(date-Date.UTC(date.getUTCFullYear(),0,0))/86400000
 const angle=(day-81)*2*Math.PI/365
 const declination=23.44*rad*Math.sin(angle)
 const offset=9.87*Math.sin(2*angle)-7.53*Math.cos(angle)-1.5*Math.sin(angle)
 const hour=(date.getUTCHours()+date.getUTCMinutes()/60+offset/60-12)*15+21.01
 const lat=52.23*rad
 const alt=Math.asin(Math.sin(lat)*Math.sin(declination)+Math.cos(lat)*Math.cos(declination)*Math.cos(hour*rad))/rad
 return alt>5?'day':alt>-6?'dusk':'night'
}

const choices={
 beam:['off','auto','drl','park','low','high'],signal:['none','left','hazard','right'],
 period:['studio','day','dusk','night','auto'],weather:['clear','cloud','wet','fog','rain','snow'],
 wipers:['auto','off','intermittent','slow','fast']
}
const extraKeys=['brake','reverse']
const fogLevels=['off','front','both']
const fogLevel=s=>s.rearFog?'both':s.fog?'front':'off'
function selectFog(options,level){
 options.fog=level!=='off'
 options.rearFog=level==='both'
 if(options.fog&&['off','drl'].includes(options.beam))options.beam='park'
}
export function viewerDefaults(query){
 const options={beam:query.has('lights')?'low':'off',signal:'none',period:'studio',weather:'clear',wipers:'auto'}
 for(const [k,values] of Object.entries(choices))if(values.includes(query.get(k)))options[k]=query.get(k)
 const enabled=k=>query.has(k)&&query.get(k)!=='0'
 for(const k of extraKeys)options[k]=enabled(k)
 if(options.period==='studio'&&options.weather!=='clear')options.period='day'
 selectFog(options,enabled('rearFog')?'both':enabled('fog')?'front':'off')
 return options
}
export function changeSetting(options,key,value){
 if(key==='fog'){
   const level=value??fogLevels[(fogLevels.indexOf(fogLevel(options))+1)%fogLevels.length]
   if(fogLevels.includes(level))selectFog(options,level)
   return
 }
 if(extraKeys.includes(key))options[key]=!options[key]
 else if(choices[key]?.includes(value))options[key]=value
 else return
 if(key==='period'&&value==='studio')options.weather='clear'
 if(key==='weather'&&value!=='clear'&&options.period==='studio')options.period='day'
 if(key==='beam'&&(value==='off'||value==='drl'))selectFog(options,'off')
}
export function resolvedScene(state,date){
 const period=state.period==='auto'?warsawPeriod(date):state.period
 return {...state,period,wet:['wet','rain'].includes(state.weather),rain:state.weather==='rain'}
}

export function makeSettings(root,options,onChange,onPanel){
 const $=id=>document.getElementById(id)
 const dict={
  lights:'Światła|Lights',world:'Scena|Scene',close:'Zamknij|Close',beam:'Reflektory|Headlights',
  off:'Wył.|Off',auto:'Auto',drl:'Dzienne|Daytime',park:'Pozycyjne|Position',low:'Mijania|Low beam',high:'Drogowe|High beam',
  signal:'Kierunkowskazy|Turn signals',none:'Wył.|Off',left:'Lewy|Left',right:'Prawy|Right',hazard:'Awaryjne|Hazards',
  extras:'Dodatkowe lampy|Additional lights',fog:'Przeciwmgielne|Fog lamps',front:'Przód|Front',both:'Przód + tył|Front + rear',brake:'Stop|Brake',reverse:'Cofanie|Reverse',
  period:'Oświetlenie sceny|Scene lighting',studio:'Studio',day:'Dzień|Day',dusk:'Zmierzch|Dusk',night:'Noc|Night',
  weather:'Pogoda nad Wisłą|Vistula weather',clear:'Pogodnie|Clear',cloud:'Pochmurno|Cloudy',
  wet:'Po deszczu|After rain',mist:'Mgła|Fog',rain:'Deszcz|Rain',snow:'Śnieg|Snow',
  wipers:'Wycieraczki|Wipers',intermittent:'Przerywane|Intermittent',slow:'Wolno|Slow',fast:'Szybko|Fast',
  autoTime:'Auto korzysta z czasu w Warszawie.|Auto follows the time in Warsaw.',
  autoBeam:'Auto dobiera światła do pory dnia i pogody.|Auto follows the light and weather conditions.',
  reset:'Przywróć domyślne|Restore defaults',
  material:'Powierzchnia|Surface',paint:'Lakier|Paint',clay:'Glina|Clay',zebra:'Pasy|Zebra',
  save:'Zapisz GLB|Save GLB',share:'Kopiuj link|Copy link',cargo:'Ładunek|Load',hatch:'Klapa|Hatch',
  scenarios:'Warszawa 2008|Warsaw 2008',delivery:'Dostawa|Delivery',return:'Powrót nocą|Night drive',winter:'Pierwszy śnieg|First snow',
  intensity:'Natężenie deszczu|Rain intensity'
 }
 const panel=$('settings')
 let lang='pl',open='',last
 const label=key=>{const [pl,en]=dict[key].split('|');return lang==='pl'?pl:en||pl}
 const text=(el,key)=>{el.textContent=label(key)}
 const tabs=['lights','world']
 const groups={lights:['beam','signal','fog','extras'],world:['period','weather','wipers']}
 const option=(k,v)=>'<button type="button" data-setting="'+k+'" data-value="'+v+'" data-i18n="'+(v==='toggle'?k:k==='weather'&&v==='fog'?'mist':v)+'"></button>'
 for(const tab of tabs){
   const body=$(tab+'Options')
   for(const key of groups[tab]){
     const group=document.createElement('fieldset')
     group.className=key
     const values=key==='fog'?fogLevels:choices[key]
     const buttons=key==='extras'?extraKeys.map(k=>option(k,'toggle')):values.map(v=>option(key,v))
     group.innerHTML='<legend data-i18n="'+key+'"></legend><div>'+buttons.join('')+'</div>'
     body.append(group)
   }
   const note=document.createElement('small');note.dataset.i18n=tab==='world'?'autoTime':'autoBeam';body.append(note)
   $(tab).onclick=()=>show(tab)
   $(tab+'Tab').onclick=()=>show(tab)
 }
 function sync(){
   for(const el of panel.querySelectorAll('[data-setting]')){
     const {setting:k,value:v}=el.dataset
     el.setAttribute('aria-pressed',v==='toggle'?options[k]:(k==='fog'?fogLevel(options):options[k])===v)
   }
   $('lights').classList.toggle('active',options.beam!=='off'||options.signal!=='none'||options.fog||extraKeys.some(k=>options[k]))
   $('world').classList.toggle('active',options.period!=='studio'||options.wipers!=='auto')
   root.dataset.signal=options.signal
 }
 function translate(l){
   lang=l
   for(const el of root.querySelectorAll('[data-i18n]'))text(el,el.dataset.i18n)
   for(const key of [...tabs,'close']){
    $(key).title=label(key);$(key).setAttribute('aria-label',label(key))
   }
   panel.setAttribute('aria-label',label('lights')+' · '+label('world'))
 }
 function show(tab){
   if(tab&&!open)last=$(tab)
   open=tab
   panel.hidden=!tab
   root.classList.toggle('editing',!!tab)
   for(const t of tabs){
     $(t+'Options').hidden=t!==tab
     $(t+'Tab').setAttribute('aria-pressed',t===tab)
     $(t).setAttribute('aria-expanded',t===tab)
   }
   if(tab){panel.scrollTop=0;$(tab+'Tab').focus({preventScroll:true})}
   else last?.focus({preventScroll:true})
   onPanel()
 }
 const set=(k,v)=>{changeSetting(options,k,v);sync();onChange()}
 function reset(){
   Object.assign(options,viewerDefaults(new URLSearchParams()))
   sync();onChange()
 }
 panel.addEventListener('click',e=>{
   const el=e.target.closest('[data-setting]')
   if(el)set(el.dataset.setting,el.dataset.value)
 })
 $('close').onclick=()=>show('')
 $('defaults').onclick=reset
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
   if(e.key==='Escape'&&open){e.preventDefault();e.stopImmediatePropagation();show('');return}
   if(e.defaultPrevented||e.target.isContentEditable||e.target.matches?.('input,select,textarea'))return
   switch(e.key.toLowerCase()){
    case 'l':set('beam',choices.beam[(choices.beam.indexOf(options.beam)+1)%choices.beam.length]);break
    case 'h':set('signal',options.signal==='hazard'?'none':'hazard');break
    case 'f':set('fog');break
    case 'b':set('brake');break
    case 'n':set('period',options.period==='night'?'day':'night');break
    case 'w':set('wipers',options.wipers==='slow'?'off':'slow');break
   }
 },true)
 sync()
 return {sync,translate,reset,set,close:()=>show(''),get open(){return open}}
}
