'use strict';
const $=id=>document.getElementById(id);
const icons={
 undo:'M9 4 3 10l6 6 M3 10h11q7 0 7 9',redo:'M15 4l6 6-6 6M21 10H10q-7 0-7 9',
 reset:'M4 5v6h6M4 11a8 8 0 1 1 2 7',sliders:'M3 6h5m4 0h9M3 18h9m4 0h5M8 3v6h4V3zM12 15v6h4v-6z',
 layers:'M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5', wave:'M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-9v4',
 tone:'M3 12q5-16 9 0t9 0M3 18q5-12 9 0t9 0', spark:'M9 4Q9 12 1 12q8 0 8 9 0-9 9-9Q9 12 9 4M18 1q0 5-5 5 5 0 5 5 0-5 5-5-5 0-5-5Z',
 pen:'M4 15 17 2l5 5L9 20l-7 2zM14 5l5 5M4 15l5 5',flip:'M12 2v20M8 5 2 18h6zM16 5l6 13h-6z',
 dice:'M4 4h16v16H4zM8 8h.3m7.4 8h.3m-4-4h.3',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 plus:'M4 12h16M12 4v16',close:'M6 6l12 12M18 6 6 18',play:'M6 4v16l14-8z',stop:'M6 6h12v12H6z',
 save:'M12 2v14m-5-5 5 5 5-5M4 16v5h16v-5',loop:'M4 14V9q0-3 3-3h13l-4-4M20 10v5q0 3-3 3H4l4 4',
 orbit:'M12 2a10 10 0 1 0 .1 0M2 20C-3 13 20-2 22 4S6 24 2 20M12 10a2 2 0 1 0 .1 0',
 volume:'M3 9h4l5-5v16l-5-5H3zM16 9q4 3 0 6M19 6q6 6 0 12',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6'
};
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',svg(icons[b.dataset.icon])));
const glyphs=[
 'M2 9h13q6 0 4-5t-6 1M3 13h16q4 0 2 4M6 17h7q5 0 2 5',
 'M2 9q10 0 17-6l-4 7h7Q12 11 4 21l5-10z',
 'M2 7h12L9 3m-7 9h20l-5-4M2 17h12l-5 4',
 'M1 16Q8-2 15 11t8-3M1 20Q8 2 15 15t8-3M1 12Q8-6 15 7t8-3',
 'M2 14 21 3l-8 18-2-7zM11 14 21 3M2 20l4-3M7 22l2-3',
 'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
 'M12 2q11 5 0 10Q1 7 12 2M12 12q11 5 0 10-11-5 0-10M2 12q5-11 10 0-5 11-10 0M12 12q5-11 10 0-5 11-10 0',
 'M10 3Q2 13 10 21M15 3Q7 13 15 21M20 3q-8 10 0 18M3 9v6',
 'M3 6q8-8 16 0t-8 12Q5 15 10 9q6-4 6 3t-4 0M3 11q-2 8 9 11',
 'M2 10v4m4-9v14m4-17v20m4-14v8m4-12v16m4-10v4'
];
const categories=['Whooshes','Impacts','Risers','Drops','Textures','Interface'];
const names=['Slipstream','Whip','Jet wash','Silk','Pass by'];
function choices(group) {
  const keys=Object.keys(window.soundBank).filter(k=>k.startsWith(group+' - '));
  if(group!=='Whooshes') return keys.map(key=>({name:key.split(' - ')[1],key,ratio:1}));
  return ['Air','Blade','Deep','Clean','Fly by','Block','Fan','Flow','Swirl','Tech'].map((name,i)=>({
    name,key:group+' - '+names[i%5],ratio:[1,1,.84,1,1,.55,.46,1.7,.69,1.6][i],reverse:i===5 || i===8
  }));
}
const profiles=['Fly past','Wide arc','Orbit','Dive','Approach'];
function pathFor(index) {
  return Array.from({length:81},(_,i)=>{
    const t=i/80,x=t*2-1;
    return [[x*.94,-.23-.34*x*x],[x*.88,-.78*Math.sin(Math.PI*t)],
      [.78*Math.cos(t*6.28),.69*Math.sin(t*6.28)],[.55*x,.86*x],[.1*(1-t),-.93+.9*t]][index];
  });
}
const controls={
 motion:[['speed','Speed',.5,2,.01,1,'Slow','Fast'],['distance','Distance',0,100,1,18,'Close','Far'],
  ['size','Size',0,100,1,50,'Small','Huge'],['doppler','Doppler',0,100,1,55,'None','Wild'],['tone','Tone',-100,100,1,0,'Darker','Brighter']],
 tweak:[['attack','Fade in',0,1000,1,2,'Instant','Soft'],['release','Fade out',0,2000,1,30,'Short','Long'],
  ['space','Space',0,100,1,0,'Dry','Room'],['echo','Echo',0,100,1,0,'Dry','Repeats'],['output','Output',-24,12,.5,0,'Quiet','Loud']],
 tone:[['pitch','Pitch',-12,12,.1,0,'Low','High'],['width','Width',0,200,1,100,'Mono','Wide'],['drive','Drive',0,100,1,0,'Clean','Saturated'],
  ['low','Low cut',20,1200,1,20,'20 Hz','1.2 kHz'],['high','High cut',300,20000,10,20000,'300 Hz','20 kHz']]
};
function defaults(){
  const obj={motion:true,path:pathFor(0),profile:0,reverse:false,layers:[{...choices('Whooshes')[0],level:100}],active:0};
  Object.values(controls).flat().forEach(([id,,,,,v])=>obj[id]=v);
  return obj;
}
let state=defaults(),page='specials',orbit=false,loop=false,playing=null,started=0,progress=-1;
let group='Whooshes',adding=false,rendered=null,revision=0,dragging=false;
const historyBack=[],historyNext=[];
function status(text){$('status').textContent=text;}
function invalidate(){ stop();revision++;rendered=null; }
function checkpoint(){
  invalidate();
  historyBack.push(JSON.stringify(state));
  if(historyBack.length>35) historyBack.shift();
  historyNext.length=0;
  $('undo').disabled=false; $('redo').disabled=true;
}
function restore(from,to){
  if(!from.length) return;
  invalidate();adding=false;to.push(JSON.stringify(state));state=JSON.parse(from.pop());update();
}
function setPage(next) {
  page=next;adding=false;
  document.querySelectorAll('nav button').forEach(el=>el.classList.toggle('on',el.dataset.page===page));
  ['specials','tweak','tone'].forEach(id=>$(id==='tone'?'tonePage':id).hidden=id!==page);
  $('shape').hidden=page!=='specials';
  $('stack').hidden=$('library').hidden=!['specials','layers'].includes(page);
  document.querySelector('main').scrollTop=0;
  update();
}
function unitLabel(id,v){
  if(id==='speed')return v.toFixed(2)+' x';
  return v+({output:' dB',attack:' ms',release:' ms',pitch:' st',low:' Hz',high:' Hz'}[id]||'%');
}
function slider(range,initial,onvalue){
  function paint(){range.style.setProperty('--v',100*(range.value-range.min)/(range.max-range.min)+'%');}
  range.value=initial;paint();
  range.onpointerdown=checkpoint;
  range.onkeydown=e=>{if(!e.repeat)checkpoint();};
  range.oninput=()=>{invalidate();paint();onvalue(+range.value);draw();};
}
function controlPanel(){
  for(const [name,list] of Object.entries(controls)){
    const section=$(name+'Controls');section.textContent='';
    for(const [id,title,min,max,step,def,a,b] of list){
      const div=document.createElement('div');div.className='control';
      div.innerHTML='<label class="row ctrl" for="'+id+'">'+title+'<output></output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"><div class="row hints"><span>'+a+'</span><span>'+b+'</span></div>';
      section.appendChild(div);
      const label=v=>div.querySelector('output').textContent=unitLabel(id,v);
      label(state[id]);slider($(id),state[id],v=>{state[id]=v;label(v);});
      $(id).ondblclick=()=>{checkpoint();state[id]=def;update();};
    }
  }
}
function canvas(el){
  const w=el.clientWidth,h=el.clientHeight,dpr=window.devicePixelRatio||1;
  if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=w*dpr;el.height=h*dpr;}
  const g=el.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  return {g,w,h};
}
function waveform(el,layers,pos=-1){
  const {g,w,h}=canvas(el);
  if(!w||!h)return;
  const total=Math.max(...layers.map(l=>lengthOf(l,state)),1);
  for(let x=0;x<w;x++){
    let value=0;
    for(const l of layers){
      if(l.muted) continue;
      const buf=cache.get(l.key),u=x/w*total/lengthOf(l,state);
      if(u>=1) continue;
      const ch=buf.getChannelData(0);
      const k=Math.floor((state.reverse!==!!l.reverse?1-u:u)*ch.length);
      let peak=0;
      for(let i=0;i<38;i++) peak=Math.max(peak,Math.abs(ch[Math.min(ch.length-1,k+i*3)]));
      value+=peak*l.level/100;
    }
    g.fillStyle=x/w<pos?'#b9a3a4':'#f7f1f0';
    const amp=Math.max(.45,Math.sqrt(Math.min(1,value))*h*.55);
    g.fillRect(x,h/2-amp,1,2*amp);
  }
}
let background=null;
function fieldTexture(w,h){
  const texture=document.createElement('canvas');texture.width=w*2;texture.height=h*2;
  const g=texture.getContext('2d');g.scale(2,2);
  const cx=w/2,cy=h/2,r=Math.min(cx,cy)-15;
  if(orbit){
    g.save();g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.clip();
    const glow=g.createLinearGradient(0,0,w,h);glow.addColorStop(0,'#251937');glow.addColorStop(.55,'#18244b');glow.addColorStop(1,'#100f19');
    g.fillStyle=glow;g.fillRect(0,0,w,h);
    for(let j=-100;j<110;j++){
      for(let k=-100;k<100;k++){
        const x=k*.048,y=j*.042;
        const z=Math.sin(x*2+y*1.3+Math.sin(y*3))*.48+Math.sin(y*2-x*.6)*.26+Math.sin(4*x+5*y)*.13+Math.sin(11*x+y)*.07;
        g.fillStyle='hsla('+(204-z*24+26*Math.sin(y+x))+',96%,'+(54+z*27)+'%,'+(.45+.29*z)+')';
        g.fillRect(cx+k*r/94,cy+(j/75-z*.32)*r,1.1,1.8+z);
      }
    }
    g.restore();
    for(let i=0;i<80;i++){
      let a=i*2.3999,f=(i*31%47)/47;
      const x=Math.cos(a),y=Math.sin(a);
      g.strokeStyle='rgba(217,250,255,.28)';g.beginPath();g.moveTo(cx+x*r*f,cy+y*r*f);g.lineTo(cx+x*r*(.12+f*.86),cy+y*r*(.12+f*.86));g.stroke();
    }
    g.strokeStyle='#b5d5f4';g.beginPath();g.arc(cx,cy,r,0,2*Math.PI);g.stroke();
  }else{
    for(let j=-13;j<=13;j++)for(let k=-31;k<=31;k++){
      const x=cx+k*(w-18)/62,y=cy+j*(h-16)/26;
      g.fillStyle='rgba(233,218,221,'+(.14+.25*Math.abs(k/31)**2+.1*Math.abs(j/13))+')';
      g.fillRect(x,y,1,1);
    }
    g.lineWidth=.6;g.strokeStyle='#c6b8bb23';
    for(let i=1;i<5;i++){g.beginPath();g.ellipse(cx,cy,cx*i*.23,cy*i*.215,0,0,Math.PI*2);g.stroke();}
  }
  return texture;
}
function draw(){
  if(!cache.has(state.layers[0].key))return;
  waveform($('wave'),state.layers,progress);
  $('time').textContent=(mixLength(state)/rate).toFixed(2)+'s';
  if(page!=='specials')return;
  const {g,w,h}=canvas($('map'));
  if(!w||!h)return;
  if(!background || background.width!==w*2 || background.height!==h*2)background=fieldTexture(w,h);
  g.drawImage(background,0,0,w,h);
  const point=([x,y])=>[w/2+x*(w/2-18),h/2+y*(h/2-15)];
  const path=state.path.map(point),end=path[path.length-1];
  g.globalAlpha=state.motion?1:.32;
  g.shadowBlur=7;g.shadowColor='#fff9';
  g.lineWidth=1.65;g.strokeStyle='#fff8f3';g.lineJoin='round';
  g.beginPath();path.forEach(([x,y])=>g.lineTo(x,y));g.stroke();
  function dot(xy,r,color){g.beginPath();g.arc(...xy,r,0,Math.PI*2);g.fillStyle=color;g.fill();}
  dot(path[0],4,'white');dot(path[0],2.6,'#171518');
  const q=at(path,.96),angle=Math.atan2(end[1]-q[1],end[0]-q[0]);
  for(const d of [-.58,.58]){g.beginPath();g.moveTo(...end);g.lineTo(end[0]-8*Math.cos(angle+d),end[1]-8*Math.sin(angle+d));g.stroke();}
  if(progress>=0 && state.motion){
    for(let i=18;i>=0;i--) dot(at(path,progress-i*.006),.7+(18-i)*.18,'rgba(255,250,245,'+(1-i/20)+')');
  }
  g.shadowBlur=0;g.globalAlpha=1;
}
async function pick(option){
  try{
    await decode(option.key);
    checkpoint();
    if(adding && state.layers.length<5){
      state.active=state.layers.length;
      state.layers.push({...option,level:70});
    }else state.layers[state.active]={...option,level:state.layers[state.active].level};
    adding=false;status(option.name+' loaded. Press Space to play.');update();
  }catch(err){status(err.message);}
}
function layersUI(){
  $('rows').textContent='';
  const layers=state.layers,active=layers[state.active];
  $('layer').disabled=layers.length>=5;
  $('layer').classList.toggle('on',adding);
  $('selection').textContent=adding?'Choose a new layer':active.name.toLowerCase();
  $('stackTitle').textContent=layers.length===1?'Stack another whoosh on top':'Layer stack  ·  '+layers.length+' / 5';
  if(layers.length>1 || page==='layers') layers.forEach((l,i)=>{
    const row=document.createElement('div'); row.className='layer'+(i===state.active?' active':'');
    row.innerHTML='<button class="slot"><span></span><canvas></canvas></button><button title="Mute">'+svg(icons[l.muted?'mute':'volume'])+'</button><button title="Remove">'+svg(icons.close)+'</button>';
    row.querySelector('span').textContent=l.name;
    const [slot,mute,remove]=row.querySelectorAll('button');
    slot.onclick=()=>{state.active=i;adding=false;update();};
    mute.onclick=()=>{checkpoint();l.muted=!l.muted;update();};
    remove.disabled=layers.length===1;
    remove.onclick=()=>{checkpoint();layers.splice(i,1);state.active=Math.min(state.active,layers.length-1);update();};
    $('rows').appendChild(row);waveform(row.querySelector('canvas'),[l]);
    if(i===state.active){
      const level=document.createElement('div');level.className='level';
      level.innerHTML='<div class="row ctrl">Level<output></output></div><input type="range" aria-label="Layer volume" min="0" max="125">';
      row.appendChild(level);
      const label=v=>level.firstChild.firstElementChild.textContent=v+'%';
      slider(level.lastChild,l.level,v=>{l.level=v;label(v);});label(l.level);
    }
  });
  $('sounds').textContent='';
  choices(group).forEach((option,i)=>{
    const b=document.createElement('button');b.innerHTML=svg(glyphs[i]);
    b.appendChild(document.createTextNode(option.name));
    b.classList.toggle('chosen',!adding && active.key===option.key && option.name===active.name);
    b.onclick=()=>pick(option);$('sounds').appendChild(b);
  });
  $('sound').textContent=layers.map(l=>l.name).join('  +  ');
}
function update(){
  $('undo').disabled=!historyBack.length;$('redo').disabled=!historyNext.length;
  $('draw').classList.toggle('on',state.motion);
  $('reverse').classList.toggle('on',state.reverse);
  $('pathName').textContent=profiles[state.profile]||'Custom';
  layersUI();controlPanel();draw();
}
async function output(){
  const current=revision;
  if(!rendered) rendered=render(JSON.parse(JSON.stringify(state)));
  const result=await rendered;
  if(current!==revision) throw Error('Settings changed. Try again.');
  return result;
}
function stop(){
  if(!playing)return;
  playing.onended=null;playing.stop();playing.disconnect();playing=null;progress=-1;
  $('play').innerHTML=svg(icons.play)+'Play';
  status('Ready.');draw();
}
function animate(){
  if(!playing)return;
  progress=((ctx.currentTime-started)/playing.buffer.duration)%1;
  draw();
  const bars=$('meter').children;
  for(let i=0;i<bars.length;i++){
    const ch=playing.buffer.getChannelData(0);
    bars[i].style.height=2+Math.min(10,Math.abs(ch[Math.floor(ch.length*progress)+i]||0)*34)+'px';
  }
  requestAnimationFrame(animate);
}
async function play(){
  if(playing){stop();return;}
  $('play').disabled=true;
  try{
    await ctx.resume();
    const audio=await output();
    playing=ctx.createBufferSource();playing.buffer=audio;playing.loop=loop;
    playing.connect(ctx.destination);playing.onended=stop;
    started=ctx.currentTime;playing.start();
    $('play').innerHTML=svg(icons.stop)+'Stop';status('Playing · '+audio.duration.toFixed(2)+' s');animate();
  }catch(e){status(e.message);}
  finally{$('play').disabled=false;}
}
async function send(action){
  if($('save').disabled)return;
  stop();$('save').disabled=$('add').disabled=true;
  try{
    status('Rendering WAV…');
    const audio=await output();
    status(await deliver(action,wav(audio),state.layers[0].name,+$('track').value));
  }catch(e){status(e.message);}
  finally{$('save').disabled=$('add').disabled=false;}
}
async function importSound(name,bytes){
  if(bytes.byteLength>60000000)throw Error('Use a file under 60 MB.');
  const audio=await ctx.decodeAudioData(bytes);
  if(audio.duration>30)throw Error('Use a source of up to 30 seconds.');
  const key='user:'+Date.now();cache.set(key,audio);
  await pick({key,name:name.replace(/\.[^.]+$/,''),ratio:1});
}
function profile(i){
  checkpoint();state.profile=(i+profiles.length)%profiles.length;
  state.path=pathFor(state.profile);state.motion=true;update();
}
function point(e){
  const r=$('map').getBoundingClientRect();
  let x=clamp((e.clientX-r.left-r.width/2)/(r.width/2-18),-1,1);
  let y=clamp((e.clientY-r.top-r.height/2)/(r.height/2-15),-1,1);
  const last=state.path[state.path.length-1];
  if(!last || Math.hypot(last[0]-x,last[1]-y)>.014) state.path.push([x,y]);
  draw();
}
$('map').onpointerdown=e=>{
  if(e.button!==0)return;
  checkpoint();dragging=true;state.motion=true;state.path=[];state.profile=-1;
  $('map').setPointerCapture(e.pointerId);point(e);
};
$('map').onpointermove=e=>{if(dragging && state.path.length<1024)point(e);};
$('map').onlostpointercapture=()=>{dragging=false;update();};
$('prev').onclick=()=>profile(state.profile-1);
$('next').onclick=$('pathName').onclick=()=>profile(state.profile+1);
$('dice').onclick=()=>profile(state.profile+1+Math.floor(Math.random()*(profiles.length-1)));
$('flip').onclick=()=>{checkpoint();state.path=state.path.map(([x,y])=>[-x,y]);update();};
$('draw').onclick=()=>{checkpoint();state.motion=!state.motion;update();};
$('orbit').onclick=()=>{
  orbit=!orbit;document.body.classList.toggle('orbit',orbit);
  $('orbit').classList.toggle('on',orbit);background=null;setPage('specials');
};
$('shuffle').onclick=async()=>{
  const list=choices(group);await pick(list[Math.floor(Math.random()*list.length)]);
  state.speed=.65+Math.floor(Math.random()*90)/100;state.tone=Math.floor(Math.random()*120)-60;
  state.doppler=Math.floor(Math.random()*90);invalidate();update();
};
$('reset').onclick=()=>{checkpoint();const old=state;state=defaults();state.layers=old.layers;state.active=old.active;update();};
$('undo').onclick=()=>restore(historyBack,historyNext);
$('redo').onclick=()=>restore(historyNext,historyBack);
$('play').onclick=play;
$('loop').onclick=()=>{loop=!loop;if(playing)playing.loop=loop;$('loop').classList.toggle('on',loop);};
$('reverse').onclick=()=>{checkpoint();state.reverse=!state.reverse;update();};
$('add').onclick=()=>send('add');$('save').onclick=()=>send('save');
$('open').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;
  try{if(f.size>60000000)throw Error('File too large.');await importSound(f.name,await f.arrayBuffer());}
  catch(e){status(e.message);}finally{$('file').value='';}
};
$('selected').onclick=async()=>{
  try{const data=await selectedAudio();await importSound(data.name,new Uint8Array(data.bytes).buffer);}
  catch(e){status(e.message);}
};
$('selected').title=premiere?'Full source of a selected audio clip':'Full audio source selected in the Media Pool';
$('layer').onclick=()=>{adding=!adding;layersUI();$('library').scrollIntoView({block:'nearest'});};
$('back').onclick=()=>setPage('layers');
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>setPage(b.dataset.page));
categories.forEach(name=>$('group').add(new Option(name,name)));
$('group').onchange=()=>{group=$('group').value;layersUI();};
for(let i=1;i<=32;i++)$('track').add(new Option('A'+i,i));
$('settings').onclick=$('close').onclick=()=>{
  $('options').hidden=!$('options').hidden;document.querySelector('main').scrollTop=0;
};
$('host').textContent=hostName+' · 48 kHz / 24-bit stereo';
$('meter').innerHTML='<i></i>'.repeat(10);
if(!premiere&&!resolvePanel){
  $('add').innerHTML=svg(icons.save)+'WAV';$('add').onclick=()=>send('save');
  $('save').hidden=$('selected').hidden=true;
  $('host').textContent='Standalone · import your exported WAV into the editor.';
  $('track').parentElement.hidden=$('host').nextElementSibling.hidden=true;
}
window.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='SELECT'){e.preventDefault();play();}
});
window.addEventListener('resize',draw);
new ResizeObserver(draw).observe($('map'));
decode(state.layers[0].key).then(()=>{setPage('specials');status('Ready  ·  Press Space to play.');}).catch(e=>status(e.message));
