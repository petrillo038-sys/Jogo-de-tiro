const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {WebSocketServer}=require('ws');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json'};
const server=http.createServer((q,r)=>{
  const u=q.url.split('?')[0], f=path.join(__dirname,'public',u==='/'?'index.html':path.basename(u));
  fs.readFile(f,(e,d)=>{ if(e){r.writeHead(404);return r.end('404');}
    r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'text/plain'});r.end(d);});
});
const rooms=new Map(), MAX=4, ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const send=(ws,m)=>ws.readyState===1&&ws.send(JSON.stringify(m));
const cast=(room,m)=>room.players.forEach(p=>send(p.ws,m));
const state=room=>cast(room,{t:'state',code:room.code,started:room.started,host:room.host,
  players:room.players.map(({ws,last,...p})=>p)});
function checkWin(room){
  if(!room.started)return;
  const alive=room.players.filter(p=>p.hp>0);
  if(alive.length<=1){room.started=false;cast(room,{t:'end',winner:alive[0]?.id,name:alive[0]?.name});}
}
new WebSocketServer({server,maxPayload:1024}).on('connection',ws=>{
  let room,me;
  function leave(){
    if(!room)return;
    room.players=room.players.filter(p=>p!==me);
    if(!room.players.length)rooms.delete(room.code);
    else{if(room.host===me.id)room.host=room.players[0].id;checkWin(room);state(room);}
    room=me=null;
  }
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(!m)return;
    if(m.t==='create'||m.t==='join'){
      leave();
      let r;
      if(m.t==='create'){
        let code;do{code=Array.from({length:6},()=>ABC[crypto.randomInt(ABC.length)]).join('');}while(rooms.has(code));
        r={code,players:[],started:false};rooms.set(code,r);
      }else r=rooms.get(String(m.code).toUpperCase());
      if(!r)return send(ws,{t:'error',msg:'Sala não encontrada.'});
      if(r.started||r.players.length>=MAX)return send(ws,{t:'error',msg:'Sala cheia ou partida em andamento.'});
      const id=[0,1,2,3].find(i=>!r.players.some(p=>p.id===i));
      room=r;me={id,ws,name:String(m.name||'Jogador').slice(0,12),hp:100,score:0,last:0};
      r.players.push(me);if(r.players.length===1)r.host=id;
      send(ws,{t:'you',id});state(r);
    }else if(m.t==='leave')leave();
    else if(!room)return;
    else if(m.t==='start'&&me.id===room.host&&!room.started&&room.players.length>1){
      room.players.forEach(p=>{p.hp=100;p.score=0;});room.started=true;cast(room,{t:'start'});state(room);
    }else if(m.t==='shot'&&room.started&&me.hp>0){
      const now=Date.now();if(now-me.last<450)return;me.last=now;
      const v=room.players.find(p=>p.id===m.target&&p!==me&&p.hp>0);
      if(!v)return;
      v.hp-=20;me.score+=10;if(v.hp<=0)me.score+=50;
      send(v.ws,{t:'hit'});send(ws,{t:'confirm'});state(room);checkWin(room);
    }
  });
  ws.on('close',leave);ws.on('error',()=>{});
});
server.listen(process.env.PORT||3000,()=>console.log('AR Battle em http://localhost:'+(process.env.PORT||3000)));
