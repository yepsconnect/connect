import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createApp } from '../server.js';
function connect(url) {
  const ws = new WebSocket(url), queue = [], waiters = [];
  ws.on('error',()=>{});
  ws.on('message', data => { const msg=JSON.parse(data); waiters.length ? waiters.shift()(msg) : queue.push(msg); });
  ws.queued = () => queue.length;
  ws.next = () => queue.length ? Promise.resolve(queue.shift()) : new Promise((resolve,reject) => {
    const timer=setTimeout(()=>reject(new Error('Signal timeout')),2000);
    waiters.push(msg=>{clearTimeout(timer);resolve(msg);});
  });
  return ws;
}
async function rejected(url) {
  const ws=new WebSocket(url); ws.on('error',()=>{});
  return new Promise(resolve=>ws.on('unexpected-response',(_,res)=>{res.resume();ws.terminate();resolve(res.statusCode);}));
}
async function start(options) { const app=createApp({roomStorePath:null,...options}); await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve)); return {app,base:`http://127.0.0.1:${app.server.address().port}`}; }

test('serves connect, effects, and fonts without exposing private project files',async()=>{
  const {app,base}=await start({publicUrl:'https://example.trycloudflare.com'});
  try {
    const res=await fetch(base),html=await res.text(); assert.equal(res.status,200);assert.match(html,/Видеосвязь/);assert.match(html,/>connect</);assert.doesNotMatch(html,/Для двух человек|id="play-audio"/);
    assert.match(res.headers.get('content-security-policy'),/frame-ancestors 'none'/);
    for(const file of ['/server.js','/.agents/skills/design-taste-frontend/SKILL.md','/test-media.js']) assert.equal((await fetch(base+file)).status,404);
    for(const file of ['/app.js','/entrance.js','/assets/system.css','/assets/system.js','/assets/motion/motion.js','/assets/motion/motion.css','/assets/effects/fx.js','/assets/effects/gradient-mesh/effect.js','/assets/ui/ui.js','/assets/fonts/onest-400.ttf','/assets/fonts/onest-500.ttf','/share.jpg']) assert.equal((await fetch(base+file)).status,200,file);
    const config=await(await fetch(base+'/api/config')).json();assert.equal(config.protocol,2);assert.equal(config.maxParticipants,6);assert.equal(config.publicUrl,'https://example.trycloudflare.com');
  }finally{await app.close();}
});

test('group signaling pairs every participant, routes offers privately, enforces capacity, and isolates rooms',async()=>{
  const {app,base}=await start({maxParticipants:3});const sockets=[];
  try {
    const {id}=await(await fetch(base+'/api/rooms',{method:'POST'})).json();assert.match(id,/^[\w-]{24}$/);
    const url=`${base.replace('http:','ws:')}/signal?room=${id}`;
    const a=connect(url);sockets.push(a);const aid=(await a.next()).id;
    const b=connect(url);sockets.push(b);const bid=(await b.next()).id;
    assert.deepEqual(await a.next(),{type:'ready',peerId:bid,initiator:true});assert.deepEqual(await b.next(),{type:'ready',peerId:aid,initiator:false});
    const c=connect(url);sockets.push(c);const cid=(await c.next()).id;
    assert.deepEqual(await a.next(),{type:'ready',peerId:cid,initiator:true});assert.deepEqual(await b.next(),{type:'ready',peerId:cid,initiator:true});
    assert.deepEqual(await c.next(),{type:'ready',peerId:aid,initiator:false});assert.deepEqual(await c.next(),{type:'ready',peerId:bid,initiator:false});
    a.send(JSON.stringify({type:'offer',to:bid,from:cid,description:{type:'offer',sdp:'test'}}));
    const offer=await b.next();assert.equal(offer.from,aid);assert.equal(offer.to,bid);assert.equal(c.queued(),0);
    b.send(JSON.stringify({type:'candidate',to:aid,candidate:{candidate:'candidate'}}));assert.equal((await a.next()).from,bid);assert.equal(c.queued(),0);
    assert.equal(await rejected(url),409);assert.equal(await rejected(`${base.replace('http:','ws:')}/signal?room=invalid`),404);
    const other=await(await fetch(base+'/api/rooms',{method:'POST'})).json();const d=connect(`${base.replace('http:','ws:')}/signal?room=${other.id}`);sockets.push(d);const did=(await d.next()).id;
    a.send(JSON.stringify({type:'profile',to:did,name:'cross-room'}));a.send(JSON.stringify({type:'profile',to:bid,name:'same-room'}));assert.equal((await b.next()).name,'same-room');assert.equal(d.queued(),0);
    a.close();assert.deepEqual(await b.next(),{type:'peer-left',peerId:aid});assert.deepEqual(await c.next(),{type:'peer-left',peerId:aid});
    const e=connect(url);sockets.push(e);const eid=(await e.next()).id;
    assert.deepEqual(await b.next(),{type:'ready',peerId:eid,initiator:true});assert.deepEqual(await c.next(),{type:'ready',peerId:eid,initiator:true});
    assert.equal((await e.next()).peerId,bid);assert.equal((await e.next()).peerId,cid);
    e.send('invalid json');assert.deepEqual(await b.next(),{type:'peer-left',peerId:eid});assert.deepEqual(await c.next(),{type:'peer-left',peerId:eid});
  }finally{sockets.forEach(s=>s.terminate());await app.close();}
});

test('TURN configuration and custom participant limit can be supplied',async()=>{
  const iceServers=[{urls:'turns:turn.example.com:5349',username:'test',credential:'test'}];
  const {app,base}=await start({iceServers,maxParticipants:8});
  try{const c=await(await fetch(base+'/api/config')).json();assert.deepEqual(c.iceServers,iceServers);assert.equal(c.hasTurn,true);assert.equal(c.maxParticipants,8);}finally{await app.close();}
});

test('room URLs support reloads and install assets have valid metadata',async()=>{
  const {app,base}=await start();
  try {
    const {id}=await(await fetch(base+'/api/rooms',{method:'POST'})).json();
    for (const suffix of [`/room/${id}`,`/room/${id}/`]) {
      const page=await fetch(base+suffix); assert.equal(page.status,200); assert.match(await page.text(),new RegExp(`href="/manifest.webmanifest\\?room=${id}"`));
      assert.equal((await fetch(base+suffix,{method:'HEAD'})).status,200);
    }
    assert.equal((await fetch(base+'/room/invalid')).status,404);
    const res=await fetch(base+'/manifest.webmanifest'); assert.match(res.headers.get('content-type'),/application\/manifest\+json/);
    const manifest=await res.json();assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/');assert.equal(manifest.scope,'/');
    for (const asset of [...manifest.icons,{src:'/icons/apple-touch-icon.png',sizes:'180x180'}]) {
      const icon=await fetch(base+asset.src);assert.equal(icon.status,200);assert.equal(icon.headers.get('content-type'),'image/png');
      const bytes=Buffer.from(await icon.arrayBuffer());const size=Number(asset.sizes.split('x')[0]);assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
    }
  }finally{await app.close();}
});

test('saved room IDs can be rejoined after all users leave and the server restarts',async()=>{
  const {mkdtemp,rm}=await import('node:fs/promises');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
  const directory=await mkdtemp(join(tmpdir(),'connect-rooms-'));const roomStorePath=join(directory,'rooms.json');
  let current=await start({roomStorePath});let client;
  try {
    const {id}=await(await fetch(current.base+'/api/rooms',{method:'POST'})).json();
    client=connect(`${current.base.replace('http:','ws:')}/signal?room=${id}`);assert.equal((await client.next()).type,'joined');
    await new Promise(resolve=>{client.on('close',resolve);client.close();});
    await current.app.close();current=await start({roomStorePath});
    client=connect(`${current.base.replace('http:','ws:')}/signal?room=${id}`);assert.equal((await client.next()).type,'joined');
    assert.equal(await rejected(`${current.base.replace('http:','ws:')}/signal?room=${'x'.repeat(24)}`),404);
    assert.equal((await fetch(current.base+'/.data/rooms.json')).status,404);
  }finally{client?.terminate();await current.app.close();await rm(directory,{recursive:true,force:true});}
});

test('room pages link a manifest whose start_url reopens that room',async()=>{
  const {app,base}=await start();
  try {
    const {id}=await(await fetch(base+'/api/rooms',{method:'POST'})).json();
    assert.match(await(await fetch(`${base}/room/${id}`)).text(),new RegExp(`href="/manifest.webmanifest\\?room=${id}"`));
    assert.equal((await(await fetch(`${base}/manifest.webmanifest?room=${id}`)).json()).start_url,`/room/${id}`);
    assert.equal((await(await fetch(`${base}/manifest.webmanifest?room=${'x'.repeat(24)}`)).json()).start_url,'/');
    assert.match(await(await fetch(`${base}/room/${'x'.repeat(24)}`)).text(),/href="\/manifest.webmanifest"/);
    assert.equal((await(await fetch(base+'/manifest.webmanifest')).json()).id,'/');
  }finally{await app.close();}
});

test('room pages are served with the join screen text so nothing flashes on load',async()=>{
  const {app,base}=await start();
  try {
    const {id}=await(await fetch(base+'/api/rooms',{method:'POST'})).json();
    const room=await(await fetch(`${base}/room/${id}`)).text();
    for (const text of ['Вас пригласили','>Войти в комнату<','Проверьте камеру и микрофон перед входом.','Повторный вход по той же ссылке','>Присоединиться к звонку<']) assert.ok(room.includes(text),text);
    for (const text of ['Готовы к разговору','>Новый звонок<','>Создать звонок<']) assert.ok(!room.includes(text),text);
    const home=await(await fetch(base)).text(); assert.match(home,/>Создать звонок</); assert.match(home,/Готовы к разговору/);
    assert.equal((await fetch(base+'/boot.js')).status,200);
  }finally{await app.close();}
});
