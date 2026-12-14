/* BISS private chat. Add after your other scripts: <script src="private-chat.js"></script> */
(()=>{
const A=firebase.auth(),D=firebase.firestore(),TS=()=>new Date().toISOString(),ADMIN='festusamadukamara@gmail.com';
const css=`#pcFab{position:fixed;right:16px;bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:9000;border:0;border-radius:30px;background:#008069;color:#fff;padding:14px 20px;font:600 15px system-ui;box-shadow:0 4px 14px #0004;cursor:pointer;display:none}
#pc{position:fixed;inset:0;z-index:9500;display:none;background:#fff;color:#111b21;font:15px/1.4 system-ui,sans-serif;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}
#pc.on{display:flex}#pc *{box-sizing:border-box}#pc button{cursor:pointer;font:inherit;border:0;background:none;color:inherit}
#pcL{width:360px;display:flex;flex-direction:column;border-right:1px solid #e9edef;min-height:0}#pcR{flex:1;display:flex;flex-direction:column;min-width:0;min-height:0;background:#efeae2}
.pcH{background:#008069;color:#fff;padding:10px 14px;display:flex;align-items:center;gap:10px;min-height:60px}.pcH b{display:block}.pcH small{opacity:.85}.pcH .x{margin-left:auto;font-size:20px}
#pcS{margin:8px 12px;padding:9px 16px;border:0;border-radius:20px;background:#f0f2f5;font:inherit}
#pcC,#pcM{flex:1;overflow-y:auto;min-height:0}
#pc .row{display:flex;width:100%;gap:12px;padding:10px 14px;text-align:left;border-bottom:1px solid #f0f2f5;align-items:center}.row:hover{background:#f5f6f6}
.av{flex:none;width:44px;height:44px;border-radius:50%;background:#dfe5e7;color:#54656f;display:grid;place-items:center;font-weight:700}
.mid{flex:1;min-width:0}.mid div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#667781;font-size:13px}.rt{font-size:12px;color:#667781;text-align:right}.n{display:inline-block;background:#25d366;color:#fff;border-radius:12px;padding:0 7px}
#pcM{padding:12px 5%}.day{text-align:center;margin:10px;font-size:12px;color:#54656f}
.b{width:fit-content;max-width:80%;margin:3px 0;padding:6px 9px;background:#fff;border-radius:8px;box-shadow:0 1px 1px #0002;white-space:pre-wrap;overflow-wrap:anywhere}.b.me{margin-left:auto;background:#d9fdd3}
.b img{display:block;max-width:100%;max-height:300px;border-radius:6px}.b audio{display:block;width:240px;max-width:100%}.meta{font-size:11px;color:#667781;text-align:right}.meta .r{color:#53bdeb}.meta button{font-size:11px!important;margin-right:8px;text-decoration:underline}
#pcF{display:none;gap:6px;padding:8px;background:#f0f2f5;align-items:center}#pcT{flex:1;min-width:0;border:0;border-radius:22px;padding:11px 16px;font:inherit}
#pc .send{background:#008069;color:#fff;border-radius:22px;padding:9px 14px}#pcE{margin:auto;color:#667781;text-align:center;padding:20px}#pcBack{display:none}
@media(max-width:700px){#pcL{width:100%}#pcR{display:none}#pc.open #pcL{display:none}#pc.open #pcR{display:flex}#pcBack{display:block}}`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
document.body.insertAdjacentHTML('beforeend',`<button id="pcFab">💬 Private chats</button><div id="pc"><div id="pcL"><div class="pcH"><b>BISS Chats</b><button class="x" id="pcX" aria-label="Close">✕</button></div><input id="pcS" placeholder="Search name"><div id="pcC"></div></div><div id="pcR"><div class="pcH" id="pcTop" hidden><button id="pcBack" aria-label="Back">←</button><span class="av" id="pcAv"></span><span><b id="pcN"></b><small id="pcSt"></small></span></div><div id="pcM"><div id="pcE">Pick a person to start a private chat.</div></div><div id="pcF"><button id="pcP" title="Send photo">📷</button><input type="file" id="pcFile" accept="image/*" hidden><input id="pcT" placeholder="Type a message" maxlength="1000" autocomplete="off"><button id="pcMic" title="Voice message">🎤</button><button id="pcNo" hidden>Cancel</button><button class="send" id="pcGo">Send</button></div></div></div>`);
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let me=null,people={},convs={},cur=null,msgs=[],subs=[],msub=null,csub=null,beat=null,rec=null,lastType=0;
const cid=o=>[me.uid,o].sort().join('_');
const ok=(a,b)=>a==='staff'||b==='staff'||(a===b&&a!=='none');
const online=p=>p&&Date.now()-Date.parse(p.lastSeen)<90000;
const time=s=>s?new Date(s).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
const fail=e=>{console.error(e);alert('Private chat: '+(e.code==='permission-denied'?'permission denied. Publish the new Firestore rules.':e.message))};

function stop(){subs.forEach(f=>f());subs=[];msub&&msub();csub&&csub();msub=csub=null;clearInterval(beat);endRec(false);cur=null;people={};convs={};$('pc').className='';$('pcTop').hidden=true;$('pcF').style.display='none';$('pcM').replaceChildren($('pcE')||el('div'))}
A.onAuthStateChanged(async u=>{
 stop();me=null;$('pcFab').style.display='none';if(!u)return;
 try{
  let p;
  for(let i=0;i<5&&!p;i++){
   if((u.email||'').toLowerCase()===ADMIN)p={name:'Administrator',role:'admin',group:'staff'};
   else{const d=(await D.collection('users').doc(u.uid).get()).data();
    if(d)p={name:d.name,role:d.role,group:d.role==='teacher'?'staff':d.role==='student'?(d.studentStatus||'none'):'parent'};
    else await new Promise(r=>setTimeout(r,1500))}
  }
  if(!p||A.currentUser?.uid!==u.uid)return;
  me={uid:u.uid,...p};
  const ping=()=>document.hidden||D.collection('directory').doc(me.uid).set({...me,lastSeen:TS()}).catch(e=>console.warn(e));
  await ping();beat=setInterval(()=>{ping();head();list()},30000);
  $('pcFab').style.display='block';
  subs.push((me.group==='staff'?D.collection('directory'):D.collection('directory').where('group','in',me.group==='none'?['staff']:['staff',me.group])).onSnapshot(s=>{people={};s.forEach(d=>{const x=d.data();if(x.uid!==me.uid&&ok(me.group,x.group))people[x.uid]=x});list();head()},e=>console.warn(e)));
  subs.push(D.collection('dm').where('members','array-contains',me.uid).onSnapshot(s=>{convs={};s.forEach(d=>convs[d.id]=d.data());list();head()},e=>console.warn(e)));
 }catch(e){console.warn('private chat',e)}
});

function list(){
 if(!me)return;const q=$('pcS').value.toLowerCase();let total=0;
 const rows=Object.values(people).map(p=>({p,c:convs[cid(p.uid)]||{}})).sort((a,b)=>(b.c.lastAt||'').localeCompare(a.c.lastAt||'')||a.p.name.localeCompare(b.p.name));
 $('pcC').replaceChildren(...rows.map(({p,c})=>{
  const n=c.unread?.[me.uid]||0;total+=n;
  const r=el('button','row'),m=el('span','mid'),t=el('span','rt',time(c.lastAt));
  m.append(el('b','',p.name),el('div','',c.last||p.role));
  if(n){t.append(el('br'),el('span','n',n))}
  r.append(el('span','av',p.name[0].toUpperCase()),m,t);r.onclick=()=>open(p.uid);
  r.hidden=!p.name.toLowerCase().includes(q);return r}));
 if(!rows.length)$('pcC').append(el('p','day','People appear here after they log in once.'));
 $('pcFab').textContent='💬 Private chats'+(total?` (${total})`:'');
}
function head(){
 const p=people[cur];if(!p)return;const c=convs[cid(cur)]||{};
 $('pcN').textContent=p.name;$('pcAv').textContent=p.name[0].toUpperCase();
 $('pcSt').textContent=Date.now()-Date.parse(c.typing?.[cur]||0)<4000?'typing…':online(p)?'online':'last seen '+new Date(p.lastSeen).toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
}
const ref=()=>D.collection('dm').doc(cid(cur));
const meta=x=>({members:cid(cur).split('_'),...x});
function read(){
 if(!cur||!$('pc').classList.contains('open')||document.hidden)return;
 msgs.filter(m=>m.from!==me.uid&&!m.read).forEach(m=>m.ref.update({read:true}).catch(()=>{}));
 if(convs[cid(cur)]?.unread?.[me.uid])ref().set(meta({unread:{[me.uid]:0}}),{merge:true}).catch(()=>{});
}
function open(uid){
 endRec(false);cur=uid;msgs=[];msub&&msub();csub&&csub();
 $('pc').classList.add('open');$('pcTop').hidden=false;$('pcF').style.display='flex';$('pcM').replaceChildren();head();
 msub=ref().collection('msgs').orderBy('created').limitToLast(100).onSnapshot(s=>{msgs=s.docs.map(d=>({...d.data(),ref:d.ref}));draw();read()},fail);
}
function draw(){
 let day='';const out=[];
 for(const m of msgs){
  const d=new Date(m.created).toDateString();if(d!==day){day=d;out.push(el('div','day',d))}
  const mine=m.from===me.uid,b=el('div','b'+(mine?' me':''));
  if(m.deleted)b.append(el('i','','This message was deleted'));
  else if(m.type==='image'&&m.data.startsWith('data:image/')){const i=el('img');i.src=m.data;i.alt='Photo';b.append(i)}
  else if(m.type==='audio'&&m.data.startsWith('data:audio/')){const a=el('audio');a.controls=true;a.src=m.data;b.append(a)}
  else b.append(el('span','',m.text));
  const f=el('div','meta');
  if(!m.deleted){const x=el('button','',mine?'Delete':'Report');x.onclick=()=>mine?del(m):report(m);f.append(x)}
  f.append(time(m.created));
  if(mine)f.append(el('span',m.read?'r':'',m.read?' ✓✓':' ✓'));
  b.append(f);out.push(b);
 }
 $('pcM').replaceChildren(...out);$('pcM').scrollTop=1e9;
}
function del(m){if(confirm('Delete for everyone?'))m.ref.update({deleted:true,text:'',data:''}).catch(fail)}
function report(m){if(confirm('Report this message to the school administrator?'))D.collection('reports').add({by:me.uid,from:m.from,chat:cid(cur),text:m.text||'('+m.type+')',data:m.data||'',created:TS()}).then(()=>alert('Reported.'),fail)}
async function send(type,text,data){
 if(!cur)return false;const to=cur,r=ref(),b=D.batch(),now=TS();
 b.set(r.collection('msgs').doc(),{from:me.uid,type,text,data,created:now,read:false,deleted:false});
 b.set(r,meta({last:type==='text'?text.slice(0,60):type==='image'?'📷 Photo':'🎤 Voice message',lastAt:now,unread:{[to]:firebase.firestore.FieldValue.increment(1)}}),{merge:true});
 try{await b.commit();return true}catch(e){fail(e);return false}
}
async function text(){const t=$('pcT').value.trim();if(!t)return;$('pcT').value='';if(!await send('text',t,''))$('pcT').value=t}
function endRec(keep){if(!rec)return;rec.keep=keep;if(rec.state!=='inactive')rec.stop()}
async function mic(){
 if(rec)return;
 try{
  const to=cur,s=await navigator.mediaDevices.getUserMedia({audio:true}),r=new MediaRecorder(s,{audioBitsPerSecond:32000}),parts=[];
  rec=r;r.ondataavailable=e=>parts.push(e.data);
  r.onstop=()=>{s.getTracks().forEach(t=>t.stop());clearTimeout(r.t);rec=null;$('pcNo').hidden=true;$('pcMic').hidden=false;$('pcT').placeholder='Type a message';
   if(!r.keep||to!==cur)return;const f=new FileReader();f.onload=()=>f.result.length<900000?send('audio','',f.result):alert('Recording is too long.');f.readAsDataURL(new Blob(parts,{type:r.mimeType}))};
  r.start();r.t=setTimeout(()=>endRec(true),60000);$('pcNo').hidden=false;$('pcMic').hidden=true;$('pcT').placeholder='Recording… press Send';
 }catch(e){alert('Allow microphone access to record.')}
}
$('pcFile').onchange=e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;const i=new Image();
 i.onload=()=>{const k=Math.min(1,900/Math.max(i.width,i.height)),c=el('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(i.src);const u=c.toDataURL('image/jpeg',.7);u.length<900000?send('image','',u):alert('Photo is too large.')};
 i.src=URL.createObjectURL(f);
};
$('pcFab').onclick=()=>{$('pc').classList.add('on');read()};
$('pcX').onclick=()=>{endRec(false);$('pc').className=''};
$('pcBack').onclick=()=>{endRec(false);$('pc').classList.remove('open')};
$('pcS').oninput=list;$('pcP').onclick=()=>$('pcFile').click();$('pcMic').onclick=mic;$('pcNo').onclick=()=>endRec(false);
$('pcGo').onclick=()=>rec?endRec(true):text();
$('pcT').onkeydown=e=>{if(e.key==='Enter')text()};
$('pcT').oninput=()=>{if(cur&&Date.now()-lastType>3000){lastType=Date.now();ref().set(meta({typing:{[me.uid]:TS()}}),{merge:true}).catch(()=>{})}};
})();
