// Public catalogue, with no media requested until the user selects a record.
const globalKey='worldcams',originOS='https://osirisai.live',apiOS=originOS+'/api/cctv?region=all';
let hlsPlayer=null,sourceFilter='',countryFilter='',mediaFilter='';
function stopStream(){if(hlsPlayer){hlsPlayer.destroy();hlsPlayer=null}}
function mediaURL(raw){
 if(!raw)return '';
 if(raw.startsWith('/api/cctv/'))raw=originOS+raw;
 try{
 const url=new URL(raw);
 if(url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.')||/^[0-9.]+$/.test(url.hostname)||/^(?:localhost)$|\.(?:internal|local|localhost)$/i.test(url.hostname))return '';
 if(/[?&](?:token|api_?key|key|signature|auth|password|secret|access_token|sig)=/i.test(decodeURIComponent(raw)))return '';
 return url.href
 }catch{return ''}
}
function record(row){
 const [name,city,country,source,lat,lon,type,still,stream,external]=row;
 const clip=mediaURL(stream),link=mediaURL(external)||(type==='iframe'?clip:'');
 const image=mediaURL(still)||(['jpg','mjpeg'].includes(type)?clip:'');
 const video=['iframe','jpg','mjpeg'].includes(type)?'':clip;
 const kind=video?(type==='hls'?'HLS':'Video'):image?'Image':link?'Publisher':'Index only';
 return point(name||city||source,lat,lon,[city,country,source,kind].filter(Boolean).join(' · '),'',{country,source,image,video,link,kind})
}
layer(globalKey,cam,'World cameras','OSIRIS public directory',green,null);
const directory=catalog[globalKey];
function applyDirectory(snapshot,bundled){
 const rows=bundled?snapshot.rows:snapshot.cameras?.map(c=>[c.name,c.city,c.country,c.source,c.lat,c.lng,c.stream_type,c.feed_url,c.stream_url,c.external_url]);
 if(!rows?.length)throw Error('Empty directory');
 const records=rows.map(record);
 directory.rows=records;directory.when=snapshot.timestamp;directory.pending=snapshot.pendingRegions||[];
 directory.regionCount=snapshot.regions?.length||0;directory.bundled=bundled;
 directory.providers=[...new Set(records.map(r=>r.source))].sort();
 directory.countries=[...new Set(records.map(r=>r.country))].sort();
 directory.note='';directory.state='received';
 sourceFilter=countryFilter=mediaFilter='';
}
applyDirectory(cameraSnapshot,true);
cameraSnapshot.rows=null;
async function updateWorld(){
 if(directory.busy)return;
 directory.busy=true;directory.note='Requesting all regions…';render();
 try{
 const res=await fetch(window.relay?'./feed/worldcams':apiOS,{credentials:'omit',signal:AbortSignal.timeout(50000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 const result=await res.json();
 if(!result.cameras?.length)throw Error('No records');
 if(result.cameras.length<directory.rows.length*.85&&!confirm('Only '+result.cameras.length+' records returned. Replace this session’s index?')){directory.note='Kept current index.';return}
 applyDirectory(result,false);hideDetail();
 }catch(e){directory.note='Refresh unavailable. Current index retained. Try the local relay. '+e.message}
 finally{directory.busy=false;render();schedule()}
}
function worldFilter(r){
 return (!sourceFilter||r.source===sourceFilter)&&(!countryFilter||r.country===countryFilter)&&(!mediaFilter||r.kind===mediaFilter)
}
function worldControls(){
 const title=directory.rows.length.toLocaleString('en-US')+' records · '+directory.providers.length+' providers';
 el(body,'small',title);
 const more=el(body,'details');el(more,'summary',directory.pending.length+' pending regions / '+directory.regionCount);
 el(more,'p',directory.pending.join(', ')||'No regions reported pending.');
 el(more,'p','Directory timestamps are not frame times. A listing does not guarantee playback. Providers may overlap with other Atlas layers.');
 el(body,'button','Sync all regions',updateWorld).disabled=!!directory.busy;
 if(directory.note)el(body,'p',directory.note);
 function pick(label,items,value,change){
 const input=el(body,'select');input.setAttribute('aria-label',label);input.className='filter';
 el(input,'option',label).value='';
 for(const v of items)if(v)el(input,'option',v).value=v;
 input.value=value;input.onchange=()=>{change(input.value);render();schedule()}
 }
 pick('All countries · source labels',directory.countries,countryFilter,v=>countryFilter=v);
 pick('All providers',directory.providers,sourceFilter,v=>sourceFilter=v);
 pick('All media',['Image','HLS','Video','Publisher','Index only'],mediaFilter,v=>mediaFilter=v);
 const clear=el(body,'button','Clear filters',()=>{countryFilter=sourceFilter=mediaFilter=filter='';render();schedule()});clear.className='filter';
}
function groupCamera(cells,p,r,l){
 const key=Math.floor(p[0]/32)+':'+Math.floor(p[1]/32);
 const cell=cells.get(key);
 if(!cell)cells.set(key,[...p,r,l,1]);
 else{cell[4]++;cell[0]+=(p[0]-cell[0])/cell[4];cell[1]+=(p[1]-cell[1])/cell[4]}
}
function drawGroups(cells){
 g.save();g.textAlign='center';g.textBaseline='middle';g.font='bold 10px monospace';
 for(const hit of cells.values()){
 const [x,y,,,count]=hit;hits.push(hit);
 g.beginPath();g.arc(x,y,count===1?3:count<10?8:count<100?10:13,0,7);
 g.fillStyle=count===1?green:'#0e463f';g.fill();g.strokeStyle=count===1?'#06111d':'#41cda5';g.stroke();
 if(count>1){g.fillStyle='#dcfff8';g.fillText(count>=1000?(count/1000).toFixed(1)+'k':count,x,y+.5)}
 }
 g.restore()
}
