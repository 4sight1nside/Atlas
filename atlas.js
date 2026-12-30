const $=s=>document.querySelector(s),on=(s,f)=>$(s).onclick=f;
function el(parent,tag,text,fn){
 const n=document.createElement(tag);if(text!=null)n.textContent=text;if(fn)n.onclick=fn;parent.append(n);return n
}
const canvas=$('#map'),g=canvas.getContext('2d'),drawer=$('aside'),body=$('#contents'),article=$('article'),detail=$('#detail');
const layers=Object.values(catalog),geo=r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon)&&Math.abs(r.lat)<=90&&Math.abs(r.lon)<=180;
const rad=Math.PI/180,wrap=x=>((x+540)%360+360)%360-180,clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
let lat=5,lon=104,zoom=1,globe=true,sat=false,mode='layers',filter='',chosen=null,hits=[],pending=false;
const path=new Path2D(coast),points=coast.split('M').slice(1).map(line=>line.slice(0,-1).split('L').map(a=>a.split(' ').map(Number)));
const tiles=new Map(),date=new Date(Date.now()-172800000).toISOString().slice(0,10);
function schedule(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;draw()})}}
function satellite(w,h,x,y,scale){
 const z=clamp(Math.round(Math.log2(scale*288/512)),0,8),size=scale*288/(2**z),n=Math.ceil(scale*180/size);
 const x0=x-scale*(180+lon),y0=y-scale*(90-lat);
 for(let j=Math.max(0,Math.floor(-y0/size));j<Math.min(n,Math.ceil((h-y0)/size));j++)
 for(let i=Math.max(0,Math.floor(-x0/size));i<Math.min(Math.ceil(scale*360/size),Math.ceil((w-x0)/size));i++){
 const url='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/'+date+'/250m/'+z+'/'+j+'/'+((i+2*n)%(2*n));
 if(!tiles.has(url)){const im=new Image();im.onload=schedule;im.onerror=()=>{
 if(sat)$('#credit').textContent='NASA GIBS · Blue Marble fallback where unavailable';
 im.onerror=()=>{if(sat)$('#credit').textContent='NASA tiles incomplete · coastline fallback'};
 im.src=url.replace('MODIS_Terra_CorrectedReflectance_TrueColor/default/'+date+'/250m/','BlueMarble_ShadedRelief_Bathymetry/default/500m/')+'.jpeg'};im.src=url+'.jpeg';tiles.set(url,im);if(tiles.size>160)tiles.delete(tiles.keys().next().value)}
 const im=tiles.get(url);if(im?.naturalWidth)g.drawImage(im,x0+i*size,y0+j*size,size+1,size+1);
 }
}
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
 canvas.width=w*d;canvas.height=h*d;g.scale(d,d);
 const x=w/2+(w>900&& !drawer.hidden?130:0)-(w>900&&!article.hidden?150:0),y=h/2;
 const scale=Math.max(w/360,h/180)*zoom,R=Math.min(h,w)*.43*zoom,B=Math.sin(lat*rad),C=Math.cos(lat*rad);
 function project(a,b){
 const t=wrap(b-lon);
 if(!globe)return [x+t*scale,y+(lat-a)*scale];
 const u=Math.sin(a*rad),v=Math.cos(a*rad),f=v*Math.cos(t*rad);
 return u*B+f*C<0?null:[x+R*v*Math.sin(t*rad),y-R*(u*C-f*B)]
 }
 g.fillStyle='#070e1b';g.fillRect(0,0,w,h);g.save();
 g.fillStyle='#192b3d';g.strokeStyle='#375063';
 if(globe){
 const grad=g.createRadialGradient(x-R*.32,y-R*.32,0,x,y,R);grad.addColorStop(0,'#17344e');grad.addColorStop(.96,'#0a1525');grad.addColorStop(1,'#226078');
 g.fillStyle=grad;g.beginPath();g.arc(x,y,R,0,7);g.fill();g.stroke();g.clip();
 // Clip coastlines at the horizon and join neighbouring visible segments.
 g.fillStyle='#244257';g.strokeStyle='#4b7483';
 for(const line of points){
 let started=false,prev,first,last;g.beginPath();
 for(const [px,py] of line){
 const p=project(90-py/10,px/10-180);
 if(p){if(!started){g.moveTo(...p);first=p;started=true}
 else if(!prev)join(last,p);else g.lineTo(...p);last=p}
 prev=p
 }
 function join(a,b){const t=Math.atan2(a[1]-y,a[0]-x),u=Math.atan2(b[1]-y,b[0]-x);g.arc(x,y,R,t,u,Math.sin(u-t)<0)}
 if(started){if(Math.hypot(last[0]-first[0],last[1]-first[1])>R*.03)join(last,first);g.closePath();g.fill();g.stroke()}
 }
 }else{
 for(let i=-1;i<=1;i++){
 g.save();g.translate(x+scale*(360*i-180-lon),y+scale*(lat-90));g.scale(scale/10,scale/10);g.lineWidth=8/scale;g.fill(path,'evenodd');g.stroke(path);g.restore()}
 if(sat)satellite(w,h,x,y,scale);
 const step=10**Math.ceil(Math.log10(38/scale));
 g.strokeStyle='#90bbde12';g.beginPath();
 for(let i=x-lon*scale%(scale*step)-Math.ceil(w/(step*scale))*step*scale;i<w;i+=step*scale){g.moveTo(i,0);g.lineTo(i,h)}
 for(let j=y+lat*scale%(scale*step)-Math.ceil(h/(step*scale))*step*scale;j<h;j+=step*scale){g.moveTo(0,j);g.lineTo(w,j)}g.stroke();
 }
 g.restore();g.font='11px monospace';g.fillStyle='#a5c1d4';g.shadowColor='#000';g.shadowBlur=4;
 const used=[];
 for(const [n,a,b] of [['MALAYSIA',4,102],['INDONESIA',-2,117],['THAILAND',16,101],['PHILIPPINES',13,122],['AUSTRALIA',-25,134],['CHINA',33,104],['INDIA',23,78],['JAPAN',36,138],['VIETNAM',15,108],['MYANMAR',21,96],['BRAZIL',-10,-52],['UNITED STATES',39,-100],['FRANCE',46,2],['EGYPT',27,30],['KENYA',0,38],...ports]){
 const p=project(a,b);if(!p||used.some(([u,v])=>Math.abs(u-p[0])<94&&Math.abs(v-p[1])<18))continue;
 used.push(p);g.fillText(n,p[0]+7,p[1]-6)}
 hits=[];g.shadowBlur=0;const cells=new Map();let visibleCount=0;
 for(const l of layers.filter(l=>l.on))for(const r of l.rows){
 if(!geo(r)||(l===directory&&!worldFilter(r)))continue;const p=project(r.lat,r.lon);if(!p||p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue;
 visibleCount++;if(l===directory){groupCamera(cells,p,r,l);continue}
 hits.push([...p,r,l]);g.beginPath();g.arc(...p,l.group===cam?3.4:4.3,0,7);g.fillStyle=l.color;g.fill();g.strokeStyle='#06111d';g.lineWidth=1.2;g.stroke();
 }
 drawGroups(cells);
 if(chosen&&geo(chosen)){const p=project(chosen.lat,chosen.lon);if(p){g.beginPath();g.arc(...p,10,0,7);g.strokeStyle='white';g.lineWidth=2;g.stroke()}}
 $('#pos').textContent=lat.toFixed(2)+'°  '+lon.toFixed(2)+'°  /  '+zoom.toFixed(1)+'×';
 const active=layers.filter(l=>l.on);
 $('#summary').textContent=active.length+' enabled   /   '+visibleCount+' in view   /   '+active.filter(l=>l.state==='error').length+' failed';
}
function go(a,b,z){lat=clamp(a,-90,90);lon=wrap(b);zoom=clamp(z,1,globe?6:240);schedule()}
let drag;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,lat,lon]};
canvas.onpointermove=e=>{
 if(!drag)return;const s=zoom*(globe?Math.min(canvas.clientHeight,canvas.clientWidth)*.43*rad:Math.max(canvas.clientWidth/360,canvas.clientHeight/180));
 go(drag[2]+(e.clientY-drag[1])/s,drag[3]-(e.clientX-drag[0])/s,zoom)};
canvas.onpointerup=e=>{
 if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
 const distance=p=>Math.hypot(p[0]-e.offsetX,p[1]-e.offsetY);
 const near=hits.filter(p=>distance(p)<12).sort((a,b)=>distance(a)-distance(b));
 if(near.length){
 const [,,r,l,n]=near[0];
 if(n>1&&(globe||zoom<240)){const z=globe?10:zoom*3;view(false,false);go(r.lat,r.lon,z)}
 else inspect(r,l)
 }else hideDetail()
 }drag=null};
canvas.onpointercancel=()=>drag=null;
canvas.onwheel=e=>{e.preventDefault();go(lat,lon,zoom*(e.deltaY>0?.8:1.25))};
on('#plus',()=>go(lat,lon,zoom*1.5));on('#minus',()=>go(lat,lon,zoom/1.5));
function view(isGlobe,imagery){
 globe=isGlobe;sat=imagery;$('#mode').textContent=globe?'2D map':'3D Earth';$('#sat').classList.toggle('active',sat);
 $('#credit').textContent=sat?'NASA GIBS / Terra · '+date:'Natural Earth · Approximate coastlines';
 go(lat,lon,globe?1:zoom)}
on('#mode',()=>view(!globe,false));on('#sat',()=>view(false,!sat));on('#reset',()=>{view(false,false);go(5,104,3.2)});
$('#place').onchange=e=>{if(e.target.value){view(false,false);go(...e.target.value.split(',').map(Number));e.target.value=''}};
window.onresize=schedule;
function safe(u){try{const a=new URL(u);if(a.protocol==='https:'&&!a.username&&!a.password)return a.href}catch{}}
async function load(l){
 if(!l.parse||l.state==='loading')return;
 l.state='loading';l.last=Date.now();render();
 try{
 const rss=['gd','news','aj'].includes(l.key);
 const res=l.key==='registry'?await window.privateAtlas():await fetch(window.relay?'./feed/'+l.key:sources[l.key],{signal:AbortSignal.timeout(24000),credentials:'omit'});
 if(!res.ok)throw Error('HTTP '+res.status);
 const data=rss?await res.text():await res.json();
 l.rows=l.parse(data);l.state='received';l.stamp=Date.now()
 }catch(e){l.state='error';l.error=e.message}
 render();schedule();
}
function toggle(l,v){l.on=v;if(v&&(!l.stamp||Date.now()-l.stamp>60000*l.minutes))load(l);if(!v&&l.rows.includes(chosen))hideDetail();render();schedule()}
function hideDetail(){stopStream();article.hidden=true;detail.replaceChildren();chosen=null;schedule()}
function inspect(r,l){stopStream();
 chosen=r;article.hidden=false;detail.replaceChildren();
 if(innerWidth<=800)drawer.hidden=true;
 if(geo(r)&&l.group===cam&&globe)view(false,false);
 if(geo(r))go(r.lat,r.lon,l.group===cam&&!globe?Math.max(zoom,70):zoom);
 el(detail,'small',l===directory?r.source:l.source);el(detail,'h2',r.name);
 if(l.state==='error')el(detail,'p','Previous data · refresh failed').className='warn';
 if(r.time){const t=el(detail,'p',r.time);if(Date.now()-Date.parse(r.time)>86400000){t.className='warn';t.textContent+=' · Over 24h old'}}
 if(geo(r))el(detail,'small',r.lat.toFixed(5)+'°, '+r.lon.toFixed(5)+'°');
 if(safe(r.image)||safe(r.video)){
 const wrap=el(detail,'div'),message=el(detail,'small','');
 function show(video){stopStream();
 wrap.replaceChildren();message.textContent='Loading media…';
 const m=el(wrap,video?'video':'img');m.onerror=()=>message.textContent='Media unavailable. Try another camera.';m.onload=m.onloadeddata=()=>message.textContent=video?'Video':'Snapshot';
 m.controls=true;m.muted=true;m.playsInline=true;if(video&&r.kind==='HLS'&&!m.canPlayType('application/vnd.apple.mpegurl')&&window.Hls?.isSupported()){
 hlsPlayer=new Hls({enableWorker:false,maxBufferLength:12});
 hlsPlayer.on(Hls.Events.ERROR,(_,e)=>{if(e.fatal)message.textContent='Stream unavailable. Check publisher playback.'});
 hlsPlayer.loadSource(r.video);hlsPlayer.attachMedia(m);
 }else m.src=safe(video?r.video:r.image);
 if(video)m.play().catch(()=>{});
 el(wrap,'button','Expand',()=>m.requestFullscreen?.().catch(()=>{}));
 if(safe(r.image)&&safe(r.video))el(wrap,'button',video?'Snapshot':'Video',()=>show(!video));
 el(wrap,'button','Reload media',()=>show(video))
 }
 show(!safe(r.image))
 }
 if(l===directory){
 if(r.kind==='Index only')el(detail,'p','Directory entry only. No supported public media URL.');
 if(r.video||r.image){const a=el(detail,'a','Open media ↗');a.href=r.video||r.image;a.target='_blank';a.rel='noreferrer'}
 }
 el(detail,'p',r.info);
 if(safe(r.link)||safe(sources[l.key])){const a=el(detail,'a','Publisher ↗');a.href=safe(r.link)||safe(sources[l.key]);a.target='_blank';a.rel='noreferrer'}
 if(geo(r)){
 const near=layers.filter(o=>o.on).flatMap(o=>o.rows.filter(q=>q!==r&&geo(q)&&(o!==directory||worldFilter(q))).map(q=>{
 const f=Math.sin((r.lat-q.lat)*rad/2)**2+Math.cos(r.lat*rad)*Math.cos(q.lat*rad)*Math.sin((r.lon-q.lon)*rad/2)**2;
 return [12742*Math.asin(Math.sqrt(Math.min(1,f))),q,o]})).sort((a,b)=>a[0]-b[0]).filter(a=>a[0]<100).slice(0,5);
 if(near.length)el(detail,'h3','Nearby · within 100 km');
 for(const [km,q,o] of near)el(detail,'button',km.toFixed(1)+' km · '+q.name,()=>inspect(q,o)).className='result'
 }
 article.scrollTop=0;schedule()
}
function panel(m){
 mode=m;filter='';drawer.hidden=false;drawer.scrollTop=0;
 if(innerWidth<=800)hideDetail();render();schedule()
}
function status(l){
 if(l===directory)return (l.bundled?'Bundled ':'Updated ')+l.when;
 return !l.parse?'Local':l.state==='loading'?'Loading…':l.state==='error'?'Failed · '+l.error+(l.stamp?' · cached':''):l.stamp?'Fetched '+new Date(l.stamp).toISOString().slice(11,19)+' UTC':'Disabled'
}
function render(){
 const old=drawer.scrollTop,typing=$('#query')===document.activeElement;
 if(mode==='own'&&body.querySelector('form'))return;
 body.replaceChildren();$('#heading').textContent=catalog[mode]?.title||({layers:'Data layers',find:'Search records',cameras:'Camera feeds'})[mode];
 if(mode==='layers'||mode==='cameras'){
 const set=[directory,...layers.filter(l=>l!==directory&&(mode==='layers'||l.group===cam))];
 for(const group of new Set(set.map(l=>l.group))){
 el(body,'h3',group);
 for(const l of set.filter(l=>l.group===group)){
 const row=el(body,'div');row.className='row';
 const box=el(row,'input');box.type='checkbox';box.checked=!!l.on;box.setAttribute('aria-label',l.title);box.onchange=()=>toggle(l,box.checked);
 const btn=el(row,'button',l.title,()=>{if(!l.on)toggle(l,true);panel(l.key)});btn.title=l.source+' · '+status(l);
 const tag=el(row,'span',!l.on?'—':l.state==='loading'?'…':l.state==='error'?'Error':l.rows.length);tag.style.color=l.state==='error'?pink:l.color
 }}
 if(mode==='cameras'){
 el(body,'p','Select a directory to browse its records. Media loads only when selected.');
 for(const [label,url] of portals){const a=el(body,'a',label+' ↗');a.href=url;a.target='_blank';a.rel='noreferrer';el(body,'br')}
 }
 }else{
 const l=catalog[mode];
 el(body,'button','‹ Layers',()=>panel('layers'));
 if(l){
 if(l.parse)el(body,'button','Refresh',()=>load(l));
 el(body,'p',l.source+' · '+status(l)+(l.stamp?' · '+l.rows.length+' records':''));
 if(l.state==='error')el(body,'p','Check provider access. For browser cross-origin restrictions use the local relay.').className='warn'
 }
 if(l===directory)worldControls();
 if(mode==='own'){
 const form=el(body,'form');
 form.innerHTML='<input required name="label" placeholder="Camera name"><input required name="url" type="url" placeholder="Authorised HTTPS media"><select name="type"><option value="image">Snapshot</option><option value="video">Video</option></select><input required type="number" name="lat" min="-90" max="90" step="any" placeholder="Latitude"><input required type="number" name="lon" min="-180" max="180" step="any" placeholder="Longitude"><button>Add for this session</button>';
 form.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(form));if(!safe(v.url)||/[?#]/.test(v.url))return alert('Use HTTPS without credentials, queries or fragments.');
 const r=point(v.label,+v.lat,+v.lon,'Session only','',{[v.type]:v.url});l.rows.unshift(r);form.remove();render();inspect(r,l)}
 }
 const input=el(body,'input');input.id='query';input.placeholder='Filter enabled records';input.value=filter;
 const results=el(body,'div');
 function show(limit=80){
 results.replaceChildren();let count=0;
 for(const o of l?[l]:layers.filter(o=>o.on))for(const r of o.rows){
 if(o===directory&&!worldFilter(r))continue;
 if(!(r.name+' '+r.info+' '+o.title).toLowerCase().includes(filter.toLowerCase()))continue;
 if(++count>limit)continue;
 const b=el(results,'button',r.name,()=>inspect(r,o));b.className='result';el(b,'small',o===directory?r.info:o.title+' · '+(r.time||o.source))
 }
 if(l===directory)results.prepend(document.createTextNode(count+' matching records'));
 if(!count)el(results,'p','No matching records.');
 if(count>limit)el(results,'button','More · '+(count-limit),()=>show(limit+80))
 }
 input.oninput=()=>{filter=input.value;show()};show();if(typing)input.focus()
 }
 drawer.scrollTop=old
}
on('#layers',()=>panel('layers'));on('#cameras',()=>panel('cameras'));on('#find',()=>{panel('find');$('#query').focus()});
on('aside .close',()=>{drawer.hidden=true;schedule()});on('article .close',hideDetail);
on('#about',()=>$('dialog').showModal());on('dialog .close',()=>$('dialog').close());
on('#brief',()=>{
 const report={created:new Date().toISOString(),centre:[lat,lon],selection:chosen?.name,layers:layers.filter(l=>l.on&&l.key!=='registry'&&l.key!=='own').map(l=>({title:l.title,source:l.source,status:status(l),received:l.stamp?new Date(l.stamp).toISOString():null,records:(l===directory?l.rows.filter(worldFilter):l.rows).map(({name,lat,lon,time,info})=>({name,lat,lon,time,info}))}))};
 if([...catalog.own.rows,...(catalog.registry?.rows||[])].includes(chosen))delete report.selection;
 const a=document.createElement('a');a.download='4SIGHT-brief.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
});
function tick(){$('time').textContent=new Date().toISOString().slice(11,19)+' UTC'}
setInterval(tick,1000);tick();
setInterval(()=>{if(!document.hidden)for(const l of layers)if(l.on&&l.parse&&Date.now()-l.last>=60000*l.minutes)load(l)},30000);
for(const k of ['worldcams','ports','straits','sg','weather','eq','my','rain','sea','ads','airfields'])toggle(catalog[k],true);
if(innerWidth<=800)drawer.hidden=true;
