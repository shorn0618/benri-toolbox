/* みんなで遊ぶゲームの土台。
   1つのゲームを「記録（log）を最初から順にあてはめると、いつも同じ画面になる」形で書く。
   だから同じゲームが、スマホ1台を回す形でも、部屋コードで別々のスマホからでも動く（サーバーは記録を順番に配るだけ）。
   ゲームの書き方:
   Party({id,min,max,d:はじめの人数,bg:[色1,色2],opts:[{k,l,v:[[値,名前]],d,tip}],own:{l,ph,tip}, start(g), mine(g,i), ph:{
     名前:{to:g=>[答える人], show:(g,i)=>h`…`, got:(g,i,v)=>しまう値/false=やりなおし, done:g=>g.go('次')}   … ひとりずつこっそり
     名前:{by:g=>[押せる人], time:g=>秒, show:(g,i)=>h`…`, on:{ボタン名:(g,v,i)=>…}}                          … みんなで見る
   }})
   画面に出す文字は、かならず h`…` を通す（ほかの人が入れた文字を安全な形に直すため） */
(()=>{
'use strict';
/* 部屋コードのサーバー（worker/room）のURL。空のあいだは「1台で遊ぶ」だけが出る */
const ENDPOINT=(window.btRoom&&window.btRoom.endpoint)||'';
class H{constructor(s){this.s=s}toString(){return this.s}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fl=v=>v==null||v===false||v===true?'':v instanceof H?v.s:Array.isArray(v)?v.map(fl).join(''):esc(v);
const h=(t,...v)=>new H(t.reduce((a,x,i)=>a+x+(i<v.length?fl(v[i]):''),''));
const $=id=>document.getElementById(id),str=(v,n=40)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n):'';
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const rseed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
/* ---- ゲームの部品 ---- */
const STAY='$stay',U={h,esc,str,STAY,
  btn:(a,l,o={})=>h`<button type="button" data-a="${a}" ${o.v!==undefined?h`data-v="${o.v}"`:''} class="${o.c===undefined?'go':o.c}" ${o.dis?h`disabled`:''}>${l}</button>`,
  input:(n,o={})=>o.area?h`<textarea name="${n}" maxlength="${o.max||200}" placeholder="${o.ph||''}" ${o.opt?'':h`required`}></textarea>`:h`<input name="${n}" type="text" ${o.num?h`inputmode="numeric"`:''} maxlength="${o.max||40}" placeholder="${o.ph||''}" autocomplete="off" enterkeyhint="done" ${o.opt?'':h`required`}>`,
  /* ボードゲームの「だれの番か」のならび。c=色、v=右に出す数など */
  seats:(g,t,c,v)=>h`<div class="ts">${g.p.map((x,i)=>h`<div class="${!g.over&&i===t?'on':''}"><i style="background:${c[i]}"></i><span>${x}</span>${v?h`<b>${v(i)}</b>`:''}</div>`)}</div>`,
  turn:(g,t,me,x)=>h`<p class="st" role="status">${g.cpu.includes(t)?'コンピューターが考えています…':me===t&&(g.room||g.solo>=0)?'あなたの番です':`${g.p[t]} さんの番です`}${x?'　'+x:''}</p>`,
  seg:(n,L,cur)=>h`<div class="sg" data-f="${n}">${L.map(([v,l])=>h`<button type="button" data-c="${v}" aria-pressed="${String(v===cur)}">${l}</button>`)}</div>`,
  pick:(a,L,one)=>h`<div class="ps ${one?'one':''}">${L.map(([v,l,dis])=>h`<button type="button" data-a="${a}" data-v="${v}" ${dis?h`disabled`:''}>${l}</button>`)}</div>`,
  who:(g,a,o={})=>U.pick(a,(o.from||g.all()).filter(i=>!(o.ex||[]).includes(i)).map(i=>[i,g.p[i]])),
  list:L=>h`<ul class="li">${L.map(([a,b,c])=>h`<li class="${c||''}"><span>${a}</span>${b===undefined||b===''?'':h`<b>${b}</b>`}</li>`)}</ul>`,
  board:(g,u='点')=>{const m=Math.max(...g.sc);return h`<ul class="sc">${[...g.p.keys()].sort((a,b)=>g.sc[b]-g.sc[a]).map(i=>h`<li class="${m>0&&g.sc[i]===m?'top':''}"><span>${g.p[i]}</span><b>${g.sc[i]}${u}</b></li>`)}</ul>`},
  win:(g,u='点')=>{const m=Math.max(...g.sc),w=[...g.p.keys()].filter(i=>g.sc[i]===m);return h`<p class="st">おつかれさまでした</p><p class="rt">${w.length===g.n?'みんな同点！':'🏆 '+w.map(i=>g.p[i]).join('・')}</p>${U.board(g,u)}`},
  /* いちばん多い票の人（同じ票なら何人も） */
  top:(n,V)=>{const c=Array(n).fill(0);V.forEach(x=>{if(Number.isInteger(+x)&&+x>=0&&+x<n)c[+x]++});const m=Math.max(...c);return{c,m,w:m?[...c.keys()].filter(i=>c[i]===m):[]}},
  draw:(n)=>h`<div class="dw" data-draw="${n}"></div>`,view:(d,anim)=>h`<canvas class="dv" width="600" height="600" data-pic="${JSON.stringify(Array.isArray(d)?d:[])}" ${anim?h`data-anim="1"`:''}></canvas>`,
  rec:(n,l)=>h`<div class="rc" data-rec="${n}" data-l="${l||''}"></div>`,play:(d,rev,l)=>h`<button type="button" class="gs" data-play="${typeof d==='string'?d:''}" ${rev?h`data-rev="1"`:''}>${l}</button>`,
  /* お題を見せて「これで」「ほかのお題」「自分で書く」を選ぶ場面を作る */
  topic:(list,next,o={})=>({by:o.by,init(g){if(!o.keep||!g.s.topic)g.s.topic=g.draw(list)},
    show:g=>h`<p class="st">${o.title?o.title(g):`第${g.round}回のお題`}</p><div class="wd ${String(g.s.topic).length>18?'md2':''}">${o.fmt?o.fmt(g.s.topic):g.s.topic}</div>${o.note?h`<p class="sm">${o.note}</p>`:''}${U.btn('ok',o.ok||'このお題で始める')}${U.btn('re','🎲 ほかのお題にする',{c:'gs'})}`,
    on:{ok:g=>g.go(next),re:g=>{g.s.topic=g.draw(list)}}})};
/* ---- 乱数（番号が同じなら、だれのスマホでも同じ結果） ---- */
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---- 記録からゲームを作る ---- */
function make(def,c){const r=rng(c.seed>>>0),g={room:!!c.room,p:c.names,n:c.names.length,o:c.opts||{},s:{},sc:Array(c.names.length).fill(0),ph:'',wait:null,in:{},out:[],k:0,now:c.t||0,t0:0,ext:0,pz:0,round:0,used:[],over:false,cpu:[...(c.cpu||[])],solo:-1,
    R:m=>Math.floor(r()*m),pick:a=>a[g.R(a.length)],mix:a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=g.R(i+1);[a[i],a[j]]=[a[j],a[i]]}return a},
    all:()=>[...Array(g.n).keys()].filter(i=>!g.out.includes(i)),
    draw(list,key=''){const own=(g.o._own||'').split('\n').map(x=>x.trim().slice(0,80)).filter(Boolean),src=g.o._src;if(def.own&&key===''&&own.length&&(src==='own'||src==='both'&&g.R(2))){let L=own.filter(x=>!g.used.includes('o'+x));if(!L.length){g.used=g.used.filter(x=>x[0]!=='o');L=own}const x=g.pick(L);g.used.push('o'+x);return def.own.parse?def.own.parse(x):x}
      const no=new Set([...(c.seen||[]),...g.used]);let L=list.map((_,i)=>i).filter(i=>!no.has(key+i));if(!L.length){L=list.map((_,i)=>i).filter(i=>!g.used.includes(key+i));if(!L.length)L=list.map((_,i)=>i)}const i=g.pick(L);g.used.push(key+i);return list[i]},
    go(ph){const P=def.ph[ph];g.ph=ph;g.k++;g.t0=g.now;g.ext=0;g.pz=0;g.in={};g.wait=null;g.over=ph==='end';if(P.init)P.init(g);if(g.ph!==ph)return;if(P.to){g.wait=P.to(g).filter(i=>!g.out.includes(i));if(!g.wait.length)P.done(g)}},
    left(){const P=def.ph[g.ph];if(!P||!P.time)return null;const s=P.time(g);if(!s)return null;return s*1000+g.ext-((g.pz||now())-g.t0)}};
  g.def=def;{const H=g.p.map((_,i)=>i).filter(i=>!g.cpu.includes(i));if(g.cpu.length&&H.length===1)g.solo=H[0]}def.start(g);return g}
function act(g,e,room){g.now=e.t||g.now;const P=g.def.ph[g.ph],i=e.i,v=e.v&&typeof e.v==='object'?e.v:{};
  if(e.a==='$skip'){const j=e.j;if(!(j>=0&&j<g.n)||g.out.includes(j)||g.all().length<2)return;
    if(g.def.seats){if(!g.cpu.includes(j)&&!g.over){g.cpu.push(j);g.k++}return} // コンピューターの席がある遊びは、コンピューターがかわる
    g.out.push(j);if(g.def.gone)g.def.gone(g,j);if(g.wait&&g.wait.includes(j)){g.wait=g.wait.filter(x=>x!==j);if(!g.wait.length){g.k++;g.def.ph[g.ph].done(g)}}return}
  if(e.a==='$back'){if(g.def.seats&&g.cpu.includes(i)){g.cpu=g.cpu.filter(x=>x!==i);g.k++}g.out=g.out.filter(x=>x!==i);return}
  if(g.over||e.k!==g.k)return;
  if(e.a==='$time'){if(!g.wait||P.time){if(v.v==='p'){if(g.pz){g.ext+=g.now-g.pz;g.pz=0}else g.pz=g.now}else g.ext+=60000}return}
  if(g.wait){if(!g.wait.includes(i))return;const x=P.got?P.got(g,i,v):v;if(x===false)return false;if(x===STAY)return STAY;if(g.wait){g.in[i]=x===undefined?v:x;g.wait=g.wait.filter(y=>y!==i);if(!g.wait.length){g.k++;P.done(g)}}return}
  const f=P.on&&Object.prototype.hasOwnProperty.call(P.on,v.a)?P.on[v.a]:null;if(!f)return;
  if(room&&P.by&&!(P.free||[]).includes(v.a)){const b=P.by(g).filter(x=>!g.out.includes(x));if(b.length&&!b.includes(i))return}
  const k=g.k;if(f(g,v,i)===false)return false;if(g.k===k)g.k++}
/* ---- ここから画面 ---- */
let off=0;const now=()=>Date.now()+off;
let def,KEY,st,G=null,log=[],cfg=null,open=false,drafts={},tmr=0,peek=-1,msg='',lastKey='',rung='';
const NAMES='benri-party-names';
const size=()=>Math.min(Math.max(st.n,def.min),def.max);
const names=()=>{const u=new Set();return Array.from({length:size()},(_,i)=>{let y=(st.nm[i]||'').trim()||'プレイヤー'+(i+1);while(u.has(y))y+='２';u.add(y);return y})};
const save=()=>{ls.set(KEY,{n:st.n,o:st.o,seen:st.seen,g:!room.on&&cfg?{cfg,log}:null});ls.set(NAMES,st.nm)};
const remember=()=>{if(!G)return;const s=new Set(st.seen);G.used.forEach(x=>{if(x[0]!=='o')s.add(x)});st.seen=[...s].slice(-(def.keep||400))};
const replay=()=>{try{G=make(def,cfg);log.forEach(e=>act(G,e,room.on));return true}catch(e){console.error(e);G=null;return false}};
const opts=()=>{const o={};(def.opts||[]).forEach(x=>{const c=st.o[x.k];o[x.k]=x.v.some(y=>y[0]===c)?c:x.d});if(def.own){o._src=['std','own','both'].includes(st.o._src)?st.o._src:'std';o._own=str2(st.o._own)}return o};
const str2=s=>typeof s==='string'?s.slice(0,4000):'';
/* はじめるときの設定を作る。遊べないときは、わけ（文）を返す */
function mkCfg(nm){const o=opts();if(def.own&&o._src==='own'&&!o._own.trim())return'「自分のお題」を、下のらんに1行に1つ書いてください';
  if(def.check){const m=def.check(nm.length,o);if(m)return m}
  nm=[...nm];const c=nm.length,cp=[];if(def.seats){const k=Math.max(c,def.seats(c,o));for(let j=1;nm.length<k;j++){cp.push(nm.length);nm.push('コンピューター'+(k-c>1?j:''))}}
  return{names:nm,cpu:cp,opts:o,seed:rseed(),t:now(),seen:st.seen.slice(-300)}}
function begin(){const c=mkCfg(names());if(typeof c==='string'){msg=c;draw();return}
  msg='';cfg=c;log=[];open=false;peek=-1;sel='';drafts={};if(replay()){remember();save()}draw(1)}
function send(e){e.t=now();if(G){e.k=G.k}if(room.on){room.send(e);return}
  const r=act(G,e,false);if(r===false){msg=badMsg();draw();return}
  msg='';log.push(e);open=r===STAY;peek=-1;sel='';remember();save();draw(1)}
/* コンピューターの番なら、少し待ってから打つ（手は記録に入るので、あとから同じ画面を作れる） */
let sel='',ctm=0;U.sel=()=>sel;
const cpuNow=()=>{if(!G||G.over||!G.cpu.length)return-1;const P=def.ph[G.ph];if(!P.cpu)return-1;if(G.wait){const i=G.wait.find(x=>G.cpu.includes(x));return i===undefined?-1:i}const b=P.by?P.by(G):[];return b.length&&G.cpu.includes(b[0])?b[0]:-1};
const cpuTurn=()=>{clearTimeout(ctm);const i=cpuNow();if(i<0||room.on&&!room.host())return;const g=G,k=G.k,P=def.ph[G.ph];ctm=setTimeout(()=>{if(G!==g||g.k!==k)return;const v=P.cpu(g,i);if(v)send({a:'i',i,v,c:1})},P.wait||550)};
const badMsg=()=>{const P=def.ph[G.ph];return P.bad?typeof P.bad==='function'?P.bad(G):P.bad:'もう一度、確かめてください'};
const undo=()=>{sel='';if(log.length){while(log.length>1&&log[log.length-1].c)log.pop();log.pop();open=false;peek=-1;msg='';replay();save()}else{cfg=null;G=null;save()}draw(1)};
const quit=()=>{sel='';G=null;cfg=null;log=[];open=false;peek=-1;save();draw(1)};
function setDraft(){const b=$('gb');if(!b||!lastKey)return;const d=drafts[lastKey]=drafts[lastKey]||{};b.querySelectorAll('input[name],textarea[name]').forEach(e=>d[e.name]=e.value);b.querySelectorAll('[data-f]').forEach(e=>{const c=e.querySelector('[aria-pressed=true]');if(c)d[e.dataset.f]=c.dataset.c})}
function getDraft(){const d=drafts[lastKey];if(!d)return;const b=$('gb');b.querySelectorAll('input[name],textarea[name]').forEach(e=>{if(d[e.name])e.value=d[e.name]});b.querySelectorAll('[data-f]').forEach(e=>{if(d[e.dataset.f]!==undefined)e.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.c===d[e.dataset.f]))})}
function draw(top){clearInterval(tmr);if(room.on)return room.draw(top);if(!G)return setup();
  const P=def.ph[G.ph];let body,key,foot=[];if((G.n===1||G.solo>=0)&&G.wait)open=true;
  if(peek>=0)body=open?h`<p class="st">${G.p[peek]} さんだけ見てください</p>${def.mine(G,peek)}<button type="button" class="go" data-x="unpeek">かくしてもどる</button>`:passV(G.p[peek],'自分の情報を見る');
  else if(peek===-2)body=h`<p class="nm">だれが見直しますか？</p><div class="ps">${G.p.map((x,i)=>h`<button type="button" data-x="peek" data-v="${i}">${x}</button>`)}</div><button type="button" class="gs" data-x="unpeek">やめる</button>`;
  else if(G.wait&&G.wait.every(x=>G.cpu.includes(x))){key=G.k+':';body=P.watch?P.watch(G,G.solo):h`<p class="nm">コンピューターが考えています…</p>`}
  else if(G.wait){const i=G.wait.find(x=>!G.cpu.includes(x));body=open||P.face?(key=G.k+':'+i,h`${P.face||G.solo>=0?'':h`<p class="st">${G.p[i]} さんの番</p>`}${P.show(G,i)}`):h`${P.head?P.head(G):''}${passV(G.p[i],P.pass||'自分の番を始める')}`}
  else{body=P.show(G,G.solo);key=G.k+':';if(!G.over&&def.mine&&(!def.hasMine||def.hasMine(G)))foot.push(h`<button type="button" data-x="peek" data-v="-2">🔎 ${def.mineLabel||'自分の情報'}を見直す</button>`)}
  foot.push(h`<button type="button" data-x="undo">↩ 1つもどす</button>`,h`<button type="button" data-x="quit">設定にもどる</button>`);
  paint(body,key,foot,G.over?h`<button type="button" class="go" data-x="again">もう一度遊ぶ</button>`:'',top&&!def.board);cpuTurn()}
const passV=(n,l)=>h`<div class="pass">📱</div><p class="nm">${n} さんに<br>スマホを渡してください</p><p class="sm">ほかの人は、画面を見ないでね</p><button type="button" class="go" data-x="open">${n}です。${l}</button>`;
function timeV(){const P=def.ph[G.ph];if(!P.time||!P.time(G)||G.wait&&!open&&!room.on)return'';return h`<div class="tb"><div class="tk" id="tk"></div><button type="button" data-x="time" data-v="p">${G.pz?'再開':'止める'}</button><button type="button" data-x="time" data-v="m">＋1分</button></div>`}
function paint(body,key,foot,tail,top){const A=$('app');setDraft();const f=document.activeElement,fn=f&&f.closest&&f.closest('#gb')&&f.name;lastKey=key||'';
  A.innerHTML=fl(h`<div id="gb">${G&&key?timeV():''}${body}${tail}<p class="err" role="status">${msg}</p></div><div class="ft">${foot}</div>`).replace(/(コンピューター\d?) さん/g,'$1');getDraft();mount(A);
  if(fn){const e=A.querySelector(`#gb [name="${CSS.escape(fn)}"]`);if(e)e.focus()}
  $('po').hidden=true;if(def&&def.after)def.after($('gb'),G);
  if($('tk')){tick();tmr=setInterval(tick,250)}
  if(top&&A.getBoundingClientRect().top<0)A.scrollIntoView({block:'start'})}
function tick(){const e=$('tk');if(!e||!G){clearInterval(tmr);return}const l=G.left();if(l===null)return;const s=Math.max(0,Math.ceil(l/1000));e.textContent=s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'時間です！';e.className='tk'+(s<=10?' hot':'');if(!s&&rung!==G.k+'.'+G.t0+'.'+G.ext){rung=G.k+'.'+G.t0+'.'+G.ext;if(l>-3000)beep()}}
let AC=null;const ac=()=>{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC};
function beep(){try{const a=ac(),t=a.currentTime;[0,.25,.5].forEach(d=>{const o=a.createOscillator(),q=a.createGain();o.frequency.value=880;q.gain.setValueAtTime(.2,t+d);q.gain.exponentialRampToValueAtTime(.001,t+d+.2);o.connect(q).connect(a.destination);o.start(t+d);o.stop(t+d+.2)})}catch(e){}}
/* ---- 設定の画面 ---- */
const tip=t=>h`<button type="button" class="i" data-tip="${t}" aria-label="説明">i</button>`;
const rangeT=()=>def.min===def.max?def.min+'人で遊びます':`${def.min}〜${def.max}人で遊べます`;
function setup(){const A=$('app'),n=size();$('po').hidden=room.ui;lastKey='';if(def.hub){A.hidden=!ENDPOINT;$('po').hidden=true;if(ENDPOINT)A.innerHTML=fl(room.form());return}
  A.innerHTML=fl(h`${ENDPOINT&&def.far!==false?h`<div class="sg" style="margin-bottom:10px" data-mode><button type="button" data-x="one" aria-pressed="${String(!room.ui)}">📱 1台で遊ぶ</button><button type="button" data-x="far" aria-pressed="${String(room.ui)}">🌐 部屋コードで遊ぶ</button></div>`:''}${room.ui?room.form():h`
  <div class="lbl">人数 ${tip(`遊ぶ人の数です。${rangeT()}。${def.nTip||''}`)}</div><div class="nn"><button type="button" data-x="n" data-v="-1" aria-label="1人へらす" ${n<=def.min?h`disabled`:''}>−</button><b role="status">${n}人</b><button type="button" data-x="n" data-v="1" aria-label="1人ふやす" ${n>=def.max?h`disabled`:''}>＋</button></div>
  <button type="button" class="go" data-x="begin">${def.icon||'🎉'} はじめる</button><p class="err" role="status">${msg}</p>`}`);
  if(!room.ui)optsV($('po'),true)}
function optsV(E,nm){const o=opts(),n=size();E.innerHTML=fl(h`<p class="note" style="margin:0">※入力しなくても、すぐ遊べます。${nm?'名前がないときは「プレイヤー1」のようになります。':''}</p>${(def.opts||[]).map(x=>h`<div><div class="lbl">${x.l} ${tip(x.tip)}</div><div class="sg" data-o="${x.k}">${x.v.map(([v,l])=>h`<button type="button" data-v="${v}" aria-pressed="${String(v===o[x.k])}">${l}</button>`)}</div></div>`)}
  ${def.own?h`<div><div class="lbl">お題 ${tip('「自分のお題」にすると、下のらんに書いたものだけから出ます。「まぜる」は、両方から出ます。')}</div><div class="sg" data-o="_src">${[['std','用意したお題'],['own','自分のお題'],['both','まぜる']].map(([v,l])=>h`<button type="button" data-v="${v}" aria-pressed="${String(v===o._src)}">${l}</button>`)}</div></div><div ${o._src==='std'?h`hidden`:''}><div class="lbl"><label for="own">自分のお題</label> ${tip(def.own.tip||'1行に1つずつ書きます。この端末の中だけに残ります。')}</div><textarea id="own" maxlength="4000" placeholder="${def.own.ph}">${o._own}</textarea></div>`:''}
  ${nm?h`<div><div class="lbl">名前 ${tip('スマホを渡すときに名前が出るので、順番がわかりやすくなります。ほかの「みんなで遊ぶ」ゲームでも同じ名前を使います。この端末の中だけに残ります。')}</div><div class="nf">${Array.from({length:n},(_,i)=>h`<input type="text" data-nm="${i}" maxlength="10" value="${st.nm[i]||''}" placeholder="プレイヤー${i+1}" aria-label="${i+1}人目の名前">`)}</div></div>`:''}`)}
/* ---- お絵かき ---- */
const COL=['#1f2328','#ef4444','#f59e0b','#16a34a','#2563eb','#ffffff'];
function paintPic(c,D,lim=1e9){const x=c.getContext('2d'),k=c.width/300;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.lineCap=x.lineJoin='round';let q=0;for(const s of D){if(!Array.isArray(s)||q>lim)break;x.strokeStyle=COL[s[0]]||COL[0];x.lineWidth=(+s[1]||4)*k;x.beginPath();for(let i=2;i+1<s.length&&q<=lim;i+=2,q++){const a=+s[i]*k||0,b=+s[i+1]*k||0;i===2?x.moveTo(a,b):x.lineTo(a,b);if(i===2)x.lineTo(a+.01,b)}x.stroke()}return q}
const okPic=d=>Array.isArray(d)&&d.length>0&&d.length<=600&&d.every(s=>Array.isArray(s)&&s.length>=4&&s.length<4000&&s.every(Number.isFinite));
U.okPic=okPic;
function drawUI(E){const D=(drafts[lastKey]=drafts[lastKey]||{})['#'+E.dataset.draw]=(drafts[lastKey]['#'+E.dataset.draw]||[]);let col=0,w=5,cur=null,pts=D.reduce((a,s)=>a+s.length,0);E._v=()=>D;
  E.innerHTML='<canvas width="600" height="600" aria-label="絵をかくところ"></canvas><div class="dt">'+COL.map((c,i)=>`<button type="button" class="${i<5?'c':''}" data-dc="${i}" style="${i<5?'background:'+c:''}" aria-pressed="${i===0}" aria-label="${['黒','赤','オレンジ','緑','青','消しゴム'][i]}">${i<5?'':'消しゴム'}</button>`).join('')+'</div><div class="dt" style="margin-top:5px"><button type="button" data-dw="3">細い</button><button type="button" data-dw="5" aria-pressed="true">ふつう</button><button type="button" data-dw="14">太い</button><button type="button" data-du="1">↩ 1本もどす</button></div>';
  const c=E.querySelector('canvas'),pos=e=>{const r=c.getBoundingClientRect();return[Math.round((e.clientX-r.left)/r.width*300),Math.round((e.clientY-r.top)/r.height*300)]};paintPic(c,D);
  c.onpointerdown=e=>{if(!e.isPrimary||pts>12000)return;e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch(_){}cur=[col,col===5?w*2.4:w,...pos(e)];D.push(cur);pts+=4;paintPic(c,D)};
  c.onpointermove=e=>{if(!cur||pts>12000)return;const[x,y]=pos(e),n=cur.length;if(Math.hypot(x-cur[n-2],y-cur[n-1])<2.2||n>3900)return;cur.push(x,y);pts+=2;const g=c.getContext('2d');g.strokeStyle=COL[cur[0]];g.lineWidth=cur[1]*2;g.lineCap='round';g.beginPath();g.moveTo(cur[n-2]*2,cur[n-1]*2);g.lineTo(x*2,y*2);g.stroke()};
  c.onpointerup=c.onpointercancel=()=>{if(cur&&cur.length===4)cur.push(cur[2],cur[3]);cur=null};
  E.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.dc){col=+d.dc;E.querySelectorAll('[data-dc]').forEach(x=>x.setAttribute('aria-pressed',x===b))}if(d.dw){w=+d.dw;E.querySelectorAll('[data-dw]').forEach(x=>x.setAttribute('aria-pressed',x===b))}if(d.du){D.pop();paintPic(c,D)}}}
/* ---- 声（11kHz・8ビットに小さくして、文字にする） ---- */
const SR=11025,enc=f=>{let o='';for(let i=0;i<f.length;i++){const x=Math.max(-1,Math.min(1,f[i])),y=Math.sign(x)*Math.log(1+255*Math.abs(x))/Math.log(256);o+=String.fromCharCode(Math.round((y+1)*127.5))}return btoa(o)},
  dec=s=>{const b=atob(s),f=new Float32Array(b.length);for(let i=0;i<b.length;i++){const y=b.charCodeAt(i)/127.5-1;f[i]=Math.sign(y)*(Math.pow(256,Math.abs(y))-1)/255}return f};
let playing=null;function playS(s,rev){try{const f=dec(s);if(rev)f.reverse();const a=ac(),b=a.createBuffer(1,f.length,SR);b.getChannelData(0).set(f);if(playing)try{playing.stop()}catch(e){}const o=playing=a.createBufferSource();o.buffer=b;o.connect(a.destination);o.start()}catch(e){console.error(e)}}
function trim(f){let m=0;for(const x of f)m=Math.max(m,Math.abs(x));if(m<.01)return null;const th=m*.06;let a=0,b=f.length-1;while(a<b&&Math.abs(f[a])<th)a++;while(b>a&&Math.abs(f[b])<th)b--;a=Math.max(0,a-SR*.08|0);b=Math.min(f.length,b+SR*.12|0);return f.slice(a,b).map(x=>x/m*.9)}
U.okRec=s=>typeof s==='string'&&s.length>800&&s.length<130000&&/^[A-Za-z0-9+/=]+$/.test(s);U.playS=playS;
function recUI(E){const n='#'+E.dataset.rec,D=drafts[lastKey]=drafts[lastKey]||{};E._v=()=>D[n]||'';let mr=null,to=0;
  const V=(m='')=>{E.innerHTML=`<button type="button" data-r="rec" class="${mr?'on':''}">${mr?'⏹ 録音を止める（5秒まで）':D[n]?'🎤 録りなおす':esc(E.dataset.l||'🎤 録音する')}</button>${D[n]&&!mr?'<button type="button" data-r="play">▶ 聞いてみる</button>':''}<p class="err">${m}</p>`};V();
  E.onclick=async e=>{const b=e.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='play')return playS(D[n]);if(mr){clearTimeout(to);mr.stop();return}ac();
    try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),ch=[];mr=new MediaRecorder(s);mr.ondataavailable=e=>ch.push(e.data);mr.onstop=async()=>{s.getTracks().forEach(t=>t.stop());mr=null;try{const a=await ac().decodeAudioData(await new Blob(ch).arrayBuffer()),oc=new OfflineAudioContext(1,Math.ceil(Math.min(a.duration,6)*SR),SR),o=oc.createBufferSource();o.buffer=a;o.connect(oc.destination);o.start();const f=trim((await oc.startRendering()).getChannelData(0));if(!f)return V('声が聞こえませんでした。もう一度どうぞ');D[n]=enc(f);V()}catch(e){V('うまく録音できませんでした。もう一度どうぞ')}};mr.start();to=setTimeout(()=>mr&&mr.stop(),5000);V()}catch(e){mr=null;V('マイクが使えません。ブラウザの設定で、マイクを許可してください')}}}
function mount(A){A.querySelectorAll('[data-draw]').forEach(drawUI);A.querySelectorAll('[data-rec]').forEach(recUI);
  A.querySelectorAll('canvas[data-pic]').forEach(c=>{let D=[];try{D=JSON.parse(c.dataset.pic)}catch(e){}if(!c.dataset.anim)return paintPic(c,D);const T=D.reduce((a,s)=>a+(s.length-2)/2,0),t0=performance.now(),dur=Math.min(9000,1500+T*8);(function f(t){const r=Math.max(0,Math.min(1,(t-t0)/dur));if(!c.isConnected)return;paintPic(c,D,r>=1?1e9:T*r);if(r<1)requestAnimationFrame(f)})(t0)})}
/* ---- 押したとき ---- */
function collect(b){const E=$('gb'),v={a:b.dataset.a};if(b.dataset.v!==undefined)v.v=b.dataset.v;let ng=null;if(!b.classList.contains("nc"))E.querySelectorAll('input[name],textarea[name]').forEach(e=>{v[e.name]=e.value.trim();if(e.required&&!v[e.name]&&!ng)ng=e});E.querySelectorAll('[data-f]').forEach(e=>{const c=e.querySelector('[aria-pressed=true]');if(c)v[e.dataset.f]=c.dataset.c;else ng=ng||e});E.querySelectorAll('[data-draw]').forEach(e=>{v[e.dataset.draw]=e._v();if(!okPic(v[e.dataset.draw]))ng=ng||e});E.querySelectorAll('[data-rec]').forEach(e=>{v[e.dataset.rec]=e._v();if(!v[e.dataset.rec])ng=ng||e});
  if(ng&&!b.classList.contains("nc")){msg=ng.dataset.draw?'絵をかいてから押してください':ng.dataset.rec?'録音してから押してください':ng.dataset.f?'えらんでから押してください':'書いてから押してください';E.querySelector(':scope>.err').textContent=msg;if(ng.focus)ng.focus();return null}return v}
let arm='';
function click(e){const b=e.target.closest('button,[data-l],svg [data-a]');if(!b||b.disabled)return;const d=b.dataset;
  if(d.l!==undefined&&b.closest('#gb')){if(cpuNow()>=0&&!G.wait)return;sel=sel===d.l?'':d.l;msg='';draw();return}
  if(d.c!==undefined&&b.closest('[data-f]')){b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
  if(d.play!==undefined){playS(d.play,!!d.rev);return}
  if(d.a!==undefined&&b.closest('#gb')){const v=collect(b);if(!v)return;try{ac()}catch(_){}if(!G.wait&&cpuNow()>=0)return;const i=room.on?room.me():G.wait?G.wait.find(x=>!G.cpu.includes(x)):-1;if(i===undefined)return;send({a:'i',i,v});return}
  const x=d.x;if(!x){if(d.r2)room.click(d.r2,b);return}
  if(x==='quit'||x==='again'&&!G.over){if(arm!==x){arm=x;b.textContent='もう一度押すと、やめます';setTimeout(()=>arm='',3000);return}arm=''}
  if(x==='n'){st.n=Math.min(def.max,Math.max(def.min,size()+ +d.v));msg='';save();setup()}
  if(x==='begin'||x==='again')room.on?room.start():begin();
  if(x==='open'){open=true;msg='';try{ac()}catch(_){}draw(1)}
  if(x==='peek'){peek=+d.v;open=false;draw(1)}if(x==='unpeek'){peek=-1;open=false;draw(1)}
  if(x==='undo')undo();if(x==='quit')quit();
  if(x==='time')send({a:'$time',i:room.on?room.me():-1,v:{v:d.v}});
  if(x==='one'||x==='far'){room.ui=x==='far';msg='';setup()}}
/* ---- 部屋コード（party-room.js が入ると使える） ---- */
const room=window.btRoomUI||{on:false,ui:false,host:()=>false,me:()=>-1,draw(){},send(){},start(){},click(){},form:()=>''};
function Party(d){def=window.partyDef=d;KEY='benri-party-'+d.id;const v=ls.get(KEY)||{},nm=ls.get(NAMES);st={n:Number.isInteger(v.n)?v.n:d.d||Math.max(d.min,4),o:v.o&&typeof v.o==='object'?v.o:{},nm:Array.isArray(nm)?nm.map(x=>str(x,10)).slice(0,20):[],seen:Array.isArray(v.seen)?v.seen.filter(x=>typeof x==='string').slice(-600):[]};
  const A=$('app');if(d.bg){A.style.setProperty('--a',d.bg[0]);A.style.setProperty('--b',d.bg[1])}
  if(v.g&&v.g.cfg&&Array.isArray(v.g.cfg.names)&&Array.isArray(v.g.log)){cfg=v.g.cfg;log=v.g.log;if(!replay()||cfg.names.length<d.min){G=null;cfg=null;log=[]}}
  A.addEventListener('click',click);
  A.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&e.target.matches('#gb input')){e.preventDefault();e.target.blur()}});
  const P=$('po');P.addEventListener('click',e=>{const b=e.target.closest('[data-o] button');if(!b)return;const k=b.parentNode.dataset.o,O=(d.opts||[]).find(x=>x.k===k),V=O?O.v.find(x=>String(x[0])===b.dataset.v):[b.dataset.v];if(V)st.o[k]=V[0];msg='';save();draw()});
  P.addEventListener('input',e=>{if(e.target.id==='own')st.o._own=e.target.value;if(e.target.dataset.nm)st.nm[+e.target.dataset.nm]=e.target.value;save()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&open&&!room.on){setDraft();open=false;draw()}});
  if(room.init)room.init();draw()}
Object.assign(window,{Party,PU:U,PartyCore:{mkCfg,get peek(){return peek},set peek(x){peek=x},get drafts(){return drafts},set drafts(x){drafts=x},names,NAMES,get sel(){return sel},set sel(x){sel=x},cpuTurn,cpuNow,make,act,H,fl,h,esc,str,ls,rng,rseed,paint,optsV,opts,tip,now,$,get st(){return st},get def(){return def},get G(){return G},set G(x){G=x},set cfg(x){cfg=x},get cfg(){return cfg},set log(x){log=x},get log(){return log},set msg(x){msg=x},get msg(){return msg},set off(x){off=x},badMsg,remember,save,setup,draw,replay,rangeT,ENDPOINT,quitLocal(){G=null;cfg=null;log=[]}}});
})();
