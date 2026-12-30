// Rows without coordinates belong in the index only.
const catalog={}, point=(name,lat,lon,info='',time='',extra={})=>({name,lat,lon,info,time,...extra});
function layer(key,group,title,source,color,parse,minutes=15){
 catalog[key]={key,group,title,source,color,parse,minutes,rows:[],state:'off',stamp:0};
}
const cam='Cameras',sky='Air & space',env='Earth & weather',sea='Maritime',intel='Briefing';
const green='#42ecac',orange='#ffa25c',blue='#60bfff',violet='#cb9afa',pink='#ff738c';
const iso=n=>new Date(n*1000).toISOString();
layer('sg',cam,'Singapore','LTA / data.gov.sg',green,d=>d.items[0].cameras.map(c=>point('Singapore '+c.camera_id,c.location.latitude,c.location.longitude,'Traffic snapshot',c.timestamp,{image:c.image})),2);
layer('uk',cam,'London','Transport for London',green,d=>d.flatMap(c=>{
 const props=Object.fromEntries(c.additionalProperties.map(a=>[a.key,a.value]));
 return props.available==='false'||!props.imageUrl?[]:[point(c.commonName,c.lat,c.lon,'JamCam · directory update',c.additionalProperties.find(a=>a.key==='imageUrl')?.modified,{image:props.imageUrl,video:props.videoUrl})];
}),10);
layer('ca',cam,'San Francisco Bay','Caltrans District 4',green,d=>d.data.filter(c=>String(c.cctv.inService)==='true').map(({cctv:c})=>point(c.location.locationName,+c.location.latitude,+c.location.longitude,c.location.nearbyPlace+' · directory update',iso(+c.recordTimestamp.recordEpoch),{image:c.imageData.static.currentImageURL})),15);
layer('own',cam,'Session feeds','User supplied',green,null);
if(window.privateAtlas)layer('registry',cam,'Registered cameras','Private suite',green,d=>d.cameras.map(c=>point(c.label,c.lat,c.lng,c.provider,c.observed_at,{[c.media_type]:c.imageUrl,link:c.pageUrl})),2);
layer('air',sky,'Regional flights','OpenSky · Southeast Asia',blue,d=>(d.states||[]).filter(a=>a[5]!=null&&a[6]!=null&&!a[8]).map(a=>point('Aircraft · '+a[2],a[6],a[5],Math.round(a[7]||0)+' m · '+Math.round(a[9]||0)+' m/s',iso(a[3]||d.time))),3);
layer('iss',sky,'Space station','Where the ISS at?',violet,d=>[point('International Space Station',d.latitude,d.longitude,Math.round(d.altitude)+' km altitude',iso(d.timestamp))],1);
layer('kp',sky,'Planetary Kp','NOAA SWPC',violet,d=>d.slice(-8).reverse().map(c=>point('Kp '+(c.Kp??c[1]),null,null,'Three-hour planetary index',(c.time_tag??c[0])+'Z')));
layer('space',sky,'Solar bulletins','NOAA SWPC',violet,d=>d.slice(0,25).map(c=>point(c.product_id,null,null,c.message,c.issue_datetime+' UTC')));
layer('eq',env,'Earthquakes','USGS · M2.5+ past day',orange,d=>d.features.map(({properties:p,geometry:g})=>point(p.title,g.coordinates[1],g.coordinates[0],g.coordinates[2]+' km depth',new Date(p.time).toISOString(),{link:p.url})),5);
for(const [key,label] of Object.entries({fires:'Wildfires',storms:'Severe storms',flood:'Floods',volcano:'Volcanoes',extra:'Open events · 250'})){
 layer(key,env,label,'NASA EONET',key==='fires'?pink:orange,d=>d.events.flatMap(e=>{
 const g=e.geometry.at(-1);return g?.type==='Point'?[point(e.title,g.coordinates[1],g.coordinates[0],e.categories[0].title,g.date,{link:e.link})]:[]}));
}
const cities=['Kuala Lumpur','Johor Bahru','George Town','Kuching','Kota Kinabalu','Singapore','Bangkok','Jakarta','Manila','Ho Chi Minh City'];
for(const [k,label] of Object.entries({weather:'Regional weather',airquality:'Air quality',sea:'Wave conditions'})){
 layer(k,k==='sea'?sea:env,label,'Open-Meteo',blue,d=>d.map(({latitude,longitude,current:c,current_units:u},i)=>point(k==='sea'?['Malacca Strait','East coast','South China Sea','Borneo coast'][i]:cities[i],latitude,longitude,Object.entries(c).filter(([k])=>!['time','interval'].includes(k)).map(([a,v])=>a.replaceAll('_',' ')+': '+(v??'—')+' '+u[a]).join('\n'),c.time+'Z')));
}
layer('rain',env,'Singapore rain','NEA / data.gov.sg',blue,d=>{
 const r=d.data.readings[0],s=new Map(d.data.stations.map(v=>[v.id,v]));
 return r.data.filter(x=>s.has(x.stationId)).map(x=>{const a=s.get(x.stationId);return point(a.name,a.location.latitude,a.location.longitude,x.value+' mm',r.timestamp)})},5);
layer('my',intel,'Malaysia warnings','MET Malaysia',pink,d=>d.map(c=>point(c.heading_en||c.warning_issue.title_en,null,null,c.text_en+'\nValid until '+c.valid_to+' MYT',c.warning_issue.issued+'+08:00')));
layer('myforecast',intel,'Malaysia forecast','MET Malaysia',blue,d=>d.map(c=>point(c.location.location_name,null,null,c.summary_forecast+' · '+c.min_temp+'–'+c.max_temp+' °C',c.date)).sort((a,b)=>a.time.localeCompare(b.time)),60);
for(const [k,t] of Object.entries({gd:'GDACS',news:'BBC World',aj:'Al Jazeera'})){
 layer(k,intel,k==='gd'?'Disaster alerts':t,t,orange,xml=>{
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(!doc.querySelector('channel'))throw Error('Unexpected RSS');
 return [...doc.querySelectorAll('item')].map(e=>{
 const get=n=>e.getElementsByTagName(n)[0]?.textContent.trim()||'';
 return point(get('title'),get('geo:lat')?+get('geo:lat'):null,get('geo:long')?+get('geo:long'):null,k==='gd'?get('gdacs:alertlevel'):t,get('pubDate'),{link:get('link').replace(/^http:/,'https:')})})})
}
const ports=[['Port Klang',3,101.39],['Tanjung Pelepas',1.36,103.55],['Singapore',1.27,103.83],['Penang',5.4,100.35],['Kuantan',3.97,103.43],['Bintulu',3.26,113.07],['Kota Kinabalu',5.99,116.07],['Jakarta',-6.1,106.88],['Manila',14.59,120.96],['Laem Chabang',13.08,100.88],['Shanghai',31.3,121.55],['Busan',35.1,129.05],['Colombo',6.95,79.85],['Jebel Ali',25,55.06],['Rotterdam',51.95,4.1],['Los Angeles',33.74,-118.26],['New York',40.67,-74.1],['Durban',-29.88,31.04],['Sydney',-33.97,151.21],['Hong Kong',22.33,114.12],['Yokohama',35.45,139.65],['Melbourne',-37.83,144.9],['Vancouver',49.3,-123.1],['Hamburg',53.53,9.94],['Antwerp',51.29,4.29],['Santos',-23.96,-46.3],['Valencia',39.45,-.32],['Barcelona',41.34,2.16],['Piraeus',37.94,23.63],['Felixstowe',51.95,1.3],['Long Beach',33.75,-118.2],['Oakland',37.8,-122.31],['Houston',29.73,-95.25],['Savannah',32.12,-81.15],['Chennai',13.09,80.3],['Mumbai',18.95,72.85],['Ho Chi Minh City',10.77,106.77],['Kaohsiung',22.59,120.28],['Ningbo',29.93,121.85]];
const straits=[['Malacca',3.5,100.4],['Singapore Strait',1.2,103.8],['Sunda',-5.94,105.85],['Lombok',-8.5,115.72],['Hormuz',26.57,56.3],['Bab el-Mandeb',12.6,43.32],['Suez Canal',30.56,32.33],['Gibraltar',35.95,-5.6],['Panama Canal',9.1,-79.7],['Bosporus',41.12,29.07]];
for(const [k,t,data] of [['ports','Ports',ports],['straits','Sea passages',straits]]){
 layer(k,sea,t+' · static','Reference geography','#ffe08b',null);
 catalog[k].rows=data.map(([n,a,b])=>point(n,a,b,'Approximate reference location · no vessel telemetry'));
}
layer('airfields',sky,'Airport weather','NOAA Aviation Weather Center',blue,d=>d.map(a=>point(a.icaoId+' · '+a.name,a.lat,a.lon,a.rawOb,a.reportTime)),15);
layer('ads',sky,'Kuala Lumpur air traffic','ADSB.lol · 150 NM',blue,d=>d.ac.filter(a=>Number.isFinite(a.lat)&&Number.isFinite(a.lon)&&Number.isFinite(a.alt_baro)).map(a=>point('Air traffic · '+(a.t||'Aircraft'),a.lat,a.lon,a.alt_baro+' ft · '+(a.gs??'—')+' kt',new Date(d.now-1000*(a.seen_pos||0)).toISOString())),2);
