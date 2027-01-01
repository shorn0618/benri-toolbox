/* みんなで遊ぶゲームの「部屋コード」。party.js より先に読みこむ。
   中つぎ（room/）は、押したボタンを来た順にくばるだけ。全員が同じ記録から同じ画面を作る。 */
window.btRoom=window.btRoom||{endpoint:''}; // ← 中つぎを公開したら、ここに https://benri-room.◯◯.workers.dev を入れる
(()=>{
const GAMES=/*GAMES*/[["icchi","全員一致ゲーム",2,20],["mannaka","まんなかの数字ゲーム",3,20],["tokumei","匿名アンケート",3,20],["ngword","NGワードゲーム",3,12],["shitsumon","20の質問ゲーム",2,20],["tasuha","多数派ゲーム",3,20],["barabara","順位ばらばらゲーム",2,15],["dotchi","二択ゲーム",2,20],["oogiri","大喜利",3,20],["tier","ランク当てゲーム",2,20],["jinro","人狼ゲーム",4,16],["umigame","ウミガメのスープ",2,20],["senryu","みんなで五七五",3,12],["kowakunai","こわくない怪談",2,8],["usoimi","ウソの意味当て",3,12],["hitokoto","ひとことヒント対決",4,20],["udon","うどん作り対決",2,8],["damashi","だましあいじゃんけん",4,16],["saguri","お題さぐりトーク",3,10],["wana","わなつき古今東西",2,12],["anaume","穴うめ物語",1,9],["relay","リレー小説",2,10],["eshiritori","絵しりとり",2,10],["edengon","お絵かき伝言ゲーム",3,12],["equiz","お絵かきクイズ",2,12],["gyaku","逆再生伝言ゲーム",2,8],["checker","チェッカー",1,2],["morris","ナイン・メンズ・モリス",1,2],["pente","石取り五目ならべ",1,4],["minna-reversi","みんなでリバーシ",1,4],["marubatsu-plus","進化系マルバツ",1,3],["goita","ごいた",1,4],["mahjong","麻雀",1,4],["kawari-shogi","変わり将棋",1,2]]/*END*/;
const EP=btRoom.endpoint.replace(/\/$/,''),SK='benri-room-now',LK='benri-room-last',ss={get:()=>{try{return JSON.parse(sessionStorage.getItem(SK))}catch{return null}},set:v=>{try{v?sessionStorage.setItem(SK,JSON.stringify(v)):sessionStorage.removeItem(SK)}catch{}}};
const P=()=>window.PartyCore,nameOf=id=>(GAMES.find(x=>x[0]===id)||[])[1]||'',isGame=id=>GAMES.some(x=>x[0]===id);
const newTok=()=>[...crypto.getRandomValues(new Uint8Array(15))].map(x=>x.toString(16).padStart(2,'0')).join('');
let S=null,ws=null,st='off',me=0,mem=[],hid=0,ep=-1,lastQ=0,game=null,tries=0,rt=0,pt=0,pong=0,busy=false,er='',drop='',wantGame='';
const C=()=>P().cfg,idx=()=>C()&&C().ids?C().ids.indexOf(me):-1,isHost=()=>hid===me&&me>0,nm=id=>(mem.find(x=>x.id===id)||{}).name||'？',on=id=>!!(mem.find(x=>x.id===id)||{}).on;
const say=(o)=>{if(ws&&ws.readyState===1){ws.send(JSON.stringify(o));return true}return false};
function keep(){ss.set(S);try{S?localStorage.setItem(LK,JSON.stringify({...S,t:Date.now()})):localStorage.removeItem(LK)}catch{}}
const last=()=>{try{const x=JSON.parse(localStorage.getItem(LK));return x&&/^\d{5}$/.test(x.code)&&Date.now()-x.t<20*3600e3?x:null}catch{return null}};
const myName=()=>{const a=P().ls.get(P().NAMES);return Array.isArray(a)&&typeof a[0]==='string'?a[0].slice(0,10):''};
function setName(n){const a=P().ls.get(P().NAMES),b=Array.isArray(a)?a:[];b[0]=n;P().ls.set(P().NAMES,b);if(P().st.nm)P().st.nm[0]=n}
/* ---- つなぐ ---- */
function join(code,tok,name){S={code,tok:tok||newTok(),name};room.on=true;room.ui=false;st='con';er='';drop='';keep();open();room.draw(1)}
function open(){clearTimeout(rt);clearInterval(pt);if(ws){ws.onclose=ws.onmessage=ws.onerror=null;try{ws.close()}catch{}}
  const w=ws=new WebSocket(EP.replace(/^http/,'ws')+'/room/ws?code='+S.code);pong=Date.now();
  w.onopen=()=>{pong=Date.now();say({m:'hi',tok:S.tok,name:S.name,ep,since:lastQ});pt=setInterval(()=>{if(Date.now()-pong>45000)return again();try{w.send('ping')}catch{}},20000)};
  w.onmessage=e=>{pong=Date.now();if(e.data==='pong')return;let d;try{d=JSON.parse(e.data)}catch{return}on1(d)};
  w.onclose=e=>{if(w!==ws)return;if([4001,4002,4003,4004,4005].includes(e.code))return bye({4001:'この番号の部屋は見つかりませんでした。番号を確かめてください',4002:'この部屋は、もういっぱいです（20人まで）',4003:'部屋から外れました',4004:'部屋の時間が終わりました',4005:'ほかの画面で同じ部屋を開いたので、こちらは閉じました'}[e.code]);again()}}
function again(){if(!S)return;st='con';clearInterval(pt);clearTimeout(rt);tries++;rt=setTimeout(open,Math.min(8000,400*2**Math.min(tries,5)));line()}
function bye(t){const c=P();if(ws){ws.onclose=null;try{ws.close()}catch{}ws=null}clearInterval(pt);clearTimeout(rt);S=null;keep();room.on=false;st='off';me=0;mem=[];hid=0;ep=-1;lastQ=0;game=null;c.quitLocal();c.msg=er=t||'';room.ui=true;c.setup();scrollTo(0,0)}
/* ---- 受けとる ---- */
/* だれが送ったものかを確かめてから、ゲームにあてはめる */
function okE(e){const c=C();if(!c||!c.ids||!e)return false;if(e.a==='$skip')return!!e.h;const i=c.ids.indexOf(e.u);if(e.a==='$time')return i>=0||!!e.h;if(e.a==='$back')return i>=0&&e.i===i;if(e.c)return!!e.h&&!!P().G&&P().G.cpu.includes(e.i);return i>=0&&e.i===i}
function put(q,e){if(q<=lastQ)return;lastQ=q;const c=P();if(!okE(e)||!c.G)return;c.log.push(e);try{c.act(c.G,e,true)}catch(x){console.error(x)}}
function setCfg(c,t){const p=P();p.cfg=c;p.log=[];p.peek=-1;p.sel='';p.drafts={};p.msg='';lastQ=0;busy=false;if(c&&c.game===p.def.id&&Array.isArray(c.names)){if(!p.replay())p.msg='ゲームを開けませんでした'}else p.G=null}
function goGame(id){if(!isGame(id))return false;if(P().def.id===id)return false;keep();location.replace(id+'.html');return true}
function on1(d){const p=P();if(d.m==='ok'){st='on';tries=0;me=d.me;p.off=d.t-Date.now();game=d.game;if(goGame(game))return;if(d.ep!==ep||!d.since){ep=d.ep;setCfg(d.cfg)}if(wantGame&&!game){say({m:'game',id:wantGame})}wantGame='';return}
  if(d.m==='log'){if(d.ep!==ep)return;const k=p.G&&p.G.k;d.l.forEach(x=>put(x.q,x.e));if(d.end){p.remember&&p.G&&p.remember();busy=false;if(!formOpen()||k!==(p.G&&p.G.k))room.draw()}return}
  if(d.m==='who'){const was=sig();mem=d.mem;hid=d.host;if(sig()!==was||!p.G)formOpen()?line():room.draw();return}
  if(d.m==='no'){if(d.r==='long'){p.msg='記録がいっぱいになりました。新しくはじめてください';room.draw()}return}
  if(d.m==='game'){game=d.id;ep=d.ep;setCfg(null);if(!goGame(game))room.draw(1);return}
  if(d.m==='stop'){ep=d.ep;setCfg(null);room.draw(1);return}
  if(d.m==='start'){ep=d.ep;p.off=d.t-Date.now();setCfg(d.cfg);p.remember&&p.G&&p.remember();p.G&&save1();room.draw(1);return}
  if(d.m==='e'){if(d.ep!==ep)return;if(d.q>lastQ+1)return again();const k=p.G?p.G.k+p.G.ph:'',mine=d.e.u===me,w=formOpen();put(d.q,d.e);if(mine)busy=false;const same=p.G&&k===p.G.k+p.G.ph;
    if(p.G&&!same)p.remember();if(w&&same&&!mine&&d.e.a!=='$time')return line();if(mine&&!d.e.c){p.sel='';p.peek=-1}if(!same)p.sel='';p.msg='';room.draw(!same)}}
const save1=()=>{try{P().save()}catch{}};
const sig=()=>JSON.stringify([mem,hid]);
/* いま自分が書いている・かいているとちゅうか（画面を作りなおすと、じゃまになる） */
const formOpen=()=>{const g=P().G,i=idx();return!!(g&&g.wait&&i>=0&&g.wait.includes(i)&&P().peek===-1&&document.querySelector('#gb [data-draw],#gb [data-rec],#gb input,#gb textarea,#gb [data-f]'))};
/* ---- 画面 ---- */
const h=(...a)=>P().h(...a);
const bar=()=>h`<div class="rb" id="rb"><span>🌐 部屋 <b>${S.code}</b></span><span id="rs" role="status">${stat()}</span></div>`;
function stat(){if(st!=='on')return'つなぎ直しています…';const g=P().G;if(g&&g.wait&&!g.over){const L=g.wait.filter(i=>!g.cpu.includes(i));return L.length?'あと '+L.length+'人':'コンピューターの番'}return mem.filter(x=>x.on).length+'人がいます'}
function line(){const e=document.getElementById('rs');if(e)e.textContent=stat()}
function waitV(g,i){const P0=g.def.ph[g.ph],L=g.wait.filter(j=>!g.cpu.includes(j));return h`${P0.watch?P0.watch(g,i):h`${P0.head?P0.head(g):''}<div class="pass">⏳</div><p class="nm">${i>=0&&g.in[i]!==undefined?'送りました！':''}${L.length?`${L.slice(0,3).map(j=>g.p[j]).join('・')}${L.length>3?' さんたち':' さん'}を待っています`:'コンピューターが考えています…'}</p>`}`}
const away=g=>g.p.map((_,j)=>j).filter(j=>!g.cpu.includes(j)&&!g.out.includes(j)&&!on(C().ids[j]));
function play(top){const p=P(),g=p.G,D=p.def,i=idx(),H=D.ph[g.ph],foot=[];let body,key=g.k+':'+i,lock=false;const gone=i>=0&&!g.over&&(g.out.includes(i)||g.cpu.includes(i));
  if(p.peek>=0&&i>=0&&D.mine){body=h`<p class="st">あなたの情報</p>${D.mine(g,i)}<button type="button" class="go" data-r2="peek">とじる</button>`;key=''}
  else if(g.wait){if(i>=0&&g.wait.includes(i))body=H.show(g,i);else{body=waitV(g,i);key=g.k+':w'}}
  else{body=H.show(g,i);if(i<0)lock=1;else if(H.by&&!g.over){const b=H.by(g).filter(x=>!g.out.includes(x));if(b.length&&!b.includes(i))lock=b}}
  if(!g.over&&D.mine&&i>=0&&!gone&&p.peek<0&&(!D.hasMine||D.hasMine(g)))foot.push(h`<button type="button" data-r2="peek">🔎 ${D.mineLabel||'自分の情報'}</button>`);
  const A=away(g);let tail='';
  if(i<0)tail=h`<p class="sm">いまは見ているだけです。次のゲームから入れます</p>`;else if(gone)tail=h`<button type="button" class="gs" data-r2="back">ゲームにもどる</button>`;
  if(!g.over&&isHost()&&A.length)tail=h`${tail}${A.slice(0,4).map(j=>h`<button type="button" class="gs" data-r2="skip" data-j="${j}">${g.p[j]} さんがいないので、${D.seats?'コンピューターにかわる':'とばして進める'}</button>`)}`;
  if(!isHost()&&!on(hid))tail=h`${tail}<button type="button" class="gs" data-r2="take">部屋の係がいません。自分がかわる</button>`;
  if(g.over)tail=isHost()?h`${tail}<button type="button" class="go" data-r2="start">もう一度遊ぶ</button><button type="button" class="gs" data-r2="lobby">ほかのゲームをえらぶ</button>`:h`${tail}<p class="sm">${nm(hid)} さんが、次のゲームを始めるのを待っています</p>`;
  if(isHost()&&!g.over)foot.push(h`<button type="button" data-r2="lobby">ゲームをやめる</button>`);foot.push(h`<button type="button" data-r2="leave">部屋から出る</button>`);
  p.paint(h`${bar()}${body}`,key,foot,tail,top&&!D.board);
  if(lock){const F=lock===1?[]:H.free||[];let n=0;document.querySelectorAll('#gb [data-a]').forEach(b=>{if(F.includes(b.dataset.a))return;if(b.tagName==='BUTTON'){b.disabled=true;n++}else b.style.pointerEvents='none'});if(lock!==1&&n&&!D.board){const e=document.querySelector('#gb>.err');if(e&&!e.textContent)e.textContent=lock.map(j=>g.p[j]).slice(0,3).join('・')+' さんが押すのを待っています'}}
  if(busy||st!=='on')document.querySelectorAll('#gb [data-a]').forEach(b=>{if(b.tagName==='BUTTON')b.disabled=true});p.cpuTurn()}
function lobby(top){const p=P(),D=p.def,H=isHost(),n=mem.filter(x=>x.on).length,far=GAMES,fits=D.min&&n>=D.min&&n<=D.max;
  const body=h`<p class="st">部屋の番号</p><div class="cd">${S.code}</div><button type="button" class="gs" data-r2="share">📨 番号を友だちに送る</button>${er?h`<p class="err">${er}</p>`:''}
  <p class="st" style="margin-top:12px">${st==='on'?`いまいる人　${n}人`:'つないでいます…'}</p><div class="mb">${mem.map(x=>h`<span class="${x.on?'':'off'}">${x.id===hid?'👑 ':''}${x.name}${x.id===me?'（自分）':''}${H&&x.id!==me?h`<button type="button" data-r2="kick" data-j="${x.id}" aria-label="${x.name}さんを外す">×</button>`:''}</span>`)}</div>
  ${H?h`<label class="st" for="rg">遊ぶゲーム</label><select id="rg"><option value="">えらんでください</option>${far.map(([id,l,a,b])=>h`<option value="${id}" ${id===D.id?h`selected`:''}>${l}（${a===b?a:a+'〜'+b}人）</option>`)}</select>${D.min?h`<button type="button" class="go" data-r2="start" ${fits&&st==='on'?'':h`disabled`}>${D.icon||'🎉'} はじめる</button><p class="sm">${fits?'下で、ルールをかえられます':n<D.min?`あと${D.min-n}人で始められます`:`このゲームは${D.max}人までです`}</p>`:''}`:h`<p class="nm">${D.min?`「${nameOf(D.id)}」で遊びます`:'ゲームをえらんでいます'}</p><p class="sm">${hid?nm(hid)+' さん':'部屋の係'}が始めるのを待っています</p>${!on(hid)&&st==='on'?h`<button type="button" class="gs" data-r2="take">部屋の係がいません。自分がかわる</button>`:''}`}`;
  p.paint(body,'',[h`<button type="button" data-r2="leave">部屋から出る</button>`],'',top);
  if(H&&D.min){p.optsV(document.getElementById('po'),false);document.getElementById('po').hidden=false}
  const g=document.getElementById('rg');if(g)g.onchange=()=>{if(g.value&&g.value!==D.id)say({m:'game',id:g.value})}}
const NOTE=h0=>h0`<p class="sm" style="text-align:left">※部屋で遊ぶあいだは、名前・答え・絵・声を、部屋の人にとどけるために中つぎのサーバーへ送ります。最後に使ってから24時間で消えます。本名や住所は書かないでください。</p>`;
const room=window.btRoomUI={on:false,ui:false,join:'',me:idx,host:isHost,GAMES,
  draw(top){if(!S)return;const p=P();if(st!=='on'&&!mem.length)return p.paint(h`<div class="pass">🌐</div><p class="nm">部屋 ${S.code} に<br>つないでいます…</p>`,'',[h`<button type="button" data-r2="leave">やめる</button>`],'',top);p.G?play(top):lobby(top)},
  send(e){const p=P();if(!p.G||busy)return;if(st!=='on'){p.msg='つなぎ直しています。少し待ってから、もう一度押してください';return room.draw()}
    if(e.a==='i'){const t=p.make(p.def,C());p.log.forEach(x=>p.act(t,x,true));let r;try{r=p.act(t,{...e,t:p.now()},true)}catch(x){r=false}if(r===false){p.msg=p.badMsg();return room.draw()}busy=true;setTimeout(()=>{if(busy){busy=false;room.draw()}},6000)}
    if(!say({m:'e',ep,e})){busy=false;again()}else if(busy)document.querySelectorAll('#gb [data-a]').forEach(b=>{if(b.tagName==='BUTTON')b.disabled=true})},
  start(){if(!isHost())return;const p=P(),L=mem.filter(x=>x.on);if(L.length<p.def.min||L.length>p.def.max){p.msg=`このゲームは${p.def.min}〜${p.def.max}人で遊びます`;return room.draw()}const c=p.mkCfg(L.map(x=>x.name));if(typeof c==='string'){p.msg=c;return room.draw()}say({m:'start',cfg:{...c,ids:L.map(x=>x.id),room:true,game:p.def.id}})},
  form(){const l=last(),hub=!P().def.min;return h`<div id="rm"><label class="st" for="rn">あなたの名前</label><input id="rn" maxlength="10" value="${myName()}" placeholder="ニックネーム" autocomplete="off"><label class="st" for="rc" style="display:block;margin-top:10px">部屋の番号（5けた）</label><input id="rc" class="code" inputmode="numeric" maxlength="7" value="${room.join}" placeholder="12345" autocomplete="off"><button type="button" class="go" data-r2="join">番号の部屋に入る</button><button type="button" class="gs" data-r2="make">${hub?'新しい部屋を作る':'このゲームで、新しい部屋を作る'}</button>${l?h`<button type="button" class="gs" data-r2="re">さっきの部屋 ${l.code} にもどる</button>`:''}<p class="err" role="status">${P().msg}</p>${NOTE(h)}</div>`},
  async click(k,b){const p=P(),V=id=>(document.getElementById(id)||{}).value||'';const bad=t=>{p.msg=t;const e=document.querySelector('#rm .err');if(e)e.textContent=t};
    if(k==='join'||k==='make'){const n=V('rn').trim();if(n)setName(n);const c=V('rc').normalize('NFKC').replace(/\D/g,'');room.join=c;if(k==='join'){if(c.length!==5)return bad('部屋の番号を、5けたで入れてください');const l=last();return join(c,l&&l.code===c?l.tok:'',n)}
      b.disabled=true;bad('部屋を作っています…');try{const r=await fetch(EP+'/room/new',{method:'POST'}),d=await r.json();if(!d.code)throw d;wantGame=p.def.min?p.def.id:'';p.msg='';join(d.code,'',n)}catch(e){b.disabled=false;bad('部屋を作れませんでした。少し待ってから、もう一度どうぞ')}return}
    if(k==='re'){const l=last();if(l)join(l.code,l.tok,V('rn').trim()||l.name);return}
    if(k==='start')return room.start();if(k==='take')return say({m:'take'});
    if(k==='peek'){p.peek=p.peek>=0?-1:idx();return room.draw(1)}
    if(k==='skip')return room.send({a:'$skip',j:+b.dataset.j});if(k==='back')return room.send({a:'$back',i:idx()});
    if(k==='share'){const u=new URL('party.html?r='+S.code,location.href).href,t=`べんりツール箱で一緒に遊ぼう！ 部屋の番号は ${S.code}`;try{if(navigator.share)await navigator.share({text:t,url:u});else{await navigator.clipboard.writeText(t+'\n'+u);b.textContent='コピーしました'}}catch{}return}
    if(['kick','lobby','leave'].includes(k)){if(k==='lobby'&&p.G&&p.G.over)return say({m:'stop'});if(!b._y){b._y=1;const t=b.textContent;b.textContent=k==='kick'?'外す？':'もう一度押す';setTimeout(()=>{b._y=0;b.textContent=t},3000);return}if(k==='kick')say({m:'kick',id:+b.dataset.j});if(k==='lobby')say({m:'stop'});if(k==='leave'){say({m:'leave'});bye('')}}},
  init(){if(!EP)return;const q=new URLSearchParams(location.search).get('r');if(q&&/^\d{5}$/.test(q)){room.join=q;room.ui=true;history.replaceState(null,'',location.pathname)}const s=ss.get();if(s&&/^\d{5}$/.test(s.code)&&(!q||q===s.code)){S=s;P().quitLocal();room.on=true;st='con';open()}
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S&&(!ws||ws.readyState!==1||Date.now()-pong>30000)){tries=0;open()}});addEventListener('online',()=>{if(S){tries=0;open()}})}};
})();
