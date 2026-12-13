const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s);
const COLORS=['#ff2030','#20d050','#2070ff','#e030e0'], CN=['VERMELHO','VERDE','AZUL','ROSA'];
const Q={baixo:{w:320,h:240,fps:15,scale:.5,fx:0},medio:{w:640,h:480,fps:24,scale:.75,fx:1},alto:{w:1280,h:720,fps:30,scale:1,fx:2}};
let q='baixo';try{q=Q[localStorage.q]?localStorage.q:'baixo';}catch{}
let ws,myId,room,ac,stream,wake,lastShot=0,recoil=0,playing=false;
const cam=$('#cam'),gun=$('#gun'),g=gun.getContext('2d');
const probe=document.createElement('canvas');probe.width=32;probe.height=64;
const pg=probe.getContext('2d',{willReadFrequently:true});

function show(id){all('.screen').forEach(s=>s.classList.toggle('on',s.id===id));$('#hud').style.display=id?'none':'block';}
function send(m){if(ws&&ws.readyState===1)ws.send(JSON.stringify(m));}
function connect(msg){
  const name=$('#name').value.trim()||'Jogador';
  if(ws){ws.onclose=null;ws.close();}
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
  ws.onopen=()=>send({...msg,name});
  ws.onmessage=e=>handle(JSON.parse(e.data));
  ws.onclose=()=>{stopCam();alert('Conexão perdida.');show('home');};
}
function handle(m){
  if(m.t==='you')myId=m.id;
  if(m.t==='error'){alert(m.msg);show('home');}
  if(m.t==='state'){room=m;render();if(!m.started&&!playing&&!$('#end').classList.contains('on'))show('lobby');}
  if(m.t==='start')begin();
  if(m.t==='hit'){flash('#f006');navigator.vibrate?.(150);beep(90,.25);}
  if(m.t==='confirm'){flash('#fff5');beep(900,.1);}
  if(m.t==='end'){stopCam();$('#result').textContent=m.winner===myId?'Você venceu!':(m.name||'Ninguém')+' venceu';show('end');}
}
function render(){
  const me=room.players.find(p=>p.id===myId);if(!me)return;
  $('#code').textContent=room.code;
  const tags=room.players.map(p=>`<div class="tag" style="border-color:${COLORS[p.id]}">${p.name.replace(/[<>&"]/g,'')} ${p.hp>0?p.hp:'fora'} · ${p.score} pts</div>`).join('');
  $('#list').innerHTML=tags;
  $('#top').innerHTML=tags+`<div class="tag">${room.players.length}/4</div>`;
  $('#mine').innerHTML=`Use no peito: <b style="color:${COLORS[myId]}">${CN[myId]}</b> em cima e <b style="color:#ffe000">AMARELO</b> embaixo`;
  $('#hp').textContent=me.hp>0?'♥ '+me.hp:'Eliminado. Você perdeu.';
  $('#fire').hidden=me.hp<=0;
  $('#start').hidden=room.host!==myId;$('#start').disabled=room.players.length<2;
}
async function begin(){
  playing=true;show(null);const c=Q[q];
  try{
    const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:c.w},height:{ideal:c.h},frameRate:{max:c.fps}}});
    if(!playing)return s.getTracks().forEach(t=>t.stop());
    stream=s;cam.srcObject=s;
  }catch{alert('Permita o uso da câmera (o site precisa estar em HTTPS).');}
  gun.width=innerWidth*c.scale;gun.height=innerHeight*c.scale;draw();
  try{wake=await navigator.wakeLock?.request('screen');}catch{}
}
function stopCam(){playing=false;stream?.getTracks().forEach(t=>t.stop());stream=null;cam.srcObject=null;wake?.release();g.clearRect(0,0,gun.width,gun.height);}
function draw(){
  const W=gun.width,H=gun.height,u=H/100,r=recoil*u;
  g.clearRect(0,0,W,H);
  const poly=(c,p)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](W*.62+x*u+r,H+y*u+r));g.fill();};
  poly('#27344d',[[-22,-36],[-12,-40],[30,-12],[42,0],[6,0]]);
  poly('#ffd23f',[[-19,-36],[-12,-38],[14,-20],[9,-17]]);
  poly('#141b2b',[[10,-14],[24,-10],[34,8],[18,8]]);
  if(recoil>2&&Q[q].fx){g.fillStyle='#ffe680';g.beginPath();g.arc(W*.62-19*u,H-40*u,(Q[q].fx*4)*u,0,7);g.fill();}
  if(recoil>0){recoil--;requestAnimationFrame(draw);}
}
function beep(f,d){
  if(!ac)return;
  const layers=q==='alto'?[1,.5,2]:q==='medio'?[1,.5]:[1];
  layers.forEach(k=>{const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;
    o.type='sawtooth';o.frequency.setValueAtTime(f*k,t);o.frequency.exponentialRampToValueAtTime(f*k/4,t+d);
    v.gain.setValueAtTime(.2/layers.length,t);v.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d);});
}
function flash(c){const f=$('#flash');f.style.background=c;setTimeout(()=>f.style.background='',100);}
// Acerto: cor do jogador em cima + amarelo embaixo, no centro da tela
function hue(r,gr,b){const M=Math.max(r,gr,b),d=M-Math.min(r,gr,b);if(M<70||d/M<.5)return -1;
  const h=M===r?(gr-b)/d:M===gr?2+(b-r)/d:4+(r-gr)/d;return(h*60+360)%360;}
const MATCH=[h=>h<15||h>345,h=>h>90&&h<165,h=>h>200&&h<250,h=>h>280&&h<335];
function detect(){
  const vw=cam.videoWidth,vh=cam.videoHeight;if(!vw)return null;
  const sh=vh*.3,sw=sh/2;
  pg.drawImage(cam,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,32,64);
  const d=pg.getImageData(0,0,32,64).data,n=[0,0,0,0,0],y=[0,0,0,0,0];
  for(let i=0;i<d.length;i+=4){const h=hue(d[i],d[i+1],d[i+2]);if(h<0)continue;
    const k=h>38&&h<68?4:MATCH.findIndex(f=>f(h));if(k<0)continue;n[k]++;y[k]+=(i/128|0);}
  if(n[4]<100)return null;
  return room.players.find(p=>p.id!==myId&&p.hp>0&&n[p.id]>100&&y[p.id]/n[p.id]+8<y[4]/n[4]);
}
$('#fire').onpointerdown=()=>{
  if(!playing||Date.now()-lastShot<500)return;lastShot=Date.now();
  const idle=!recoil;recoil=6;if(idle)draw();
  beep(500,.18);const t=detect();if(t)send({t:'shot',target:t.id});
};
function enterApp(){
  ac=ac||new AudioContext();ac.resume();
  document.documentElement.requestFullscreen?.().then(()=>screen.orientation.lock('landscape')).catch(()=>{});
}
$('#create').onclick=$('#play').onclick=()=>{enterApp();connect({t:'create'});};
$('#joinBtn').onclick=()=>show('join');
$('#enter').onclick=()=>{enterApp();connect({t:'join',code:$('#joinCode').value.trim()});};
$('#cfg').onclick=()=>show('settings');
all('.back').forEach(b=>b.onclick=()=>show('home'));
all('.leave').forEach(b=>b.onclick=()=>{send({t:'leave'});stopCam();show('home');});
$('#start').onclick=()=>send({t:'start'});
$('#again').onclick=()=>{show('lobby');render();};
$('#share').onclick=()=>{const text='Entre na minha sala do AR Battle: '+room.code+' '+location.origin;
  navigator.share?navigator.share({text}).catch(()=>{}):navigator.clipboard.writeText(text);};
function mark(){all('[data-q]').forEach(b=>b.className=b.dataset.q===q?'':'alt');}
all('[data-q]').forEach(b=>b.onclick=()=>{q=b.dataset.q;try{localStorage.q=q}catch{}mark();});mark();
