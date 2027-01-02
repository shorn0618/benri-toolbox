/* 「今日のまとめ」（tools/kyou.html）と、トップの「次にすること」（common.js）で使う計算。
   時間割・予定・旅行のしおり・シフト・やること・習慣の記録を読んで、今日の順にならべる。どこにも送らない。
   ここを直したら、両方のページの ?v= を上げる */
const DAY=864e5,U=(y,m,d)=>new Date(Date.UTC(y,m-1,d)),wdOf=(y,m,d)=>U(y,m,d).getUTCDay();
// その月の第n w曜日（日）
const nth=(y,m,n,w)=>1+((w-wdOf(y,m,1)+7)%7)+(n-1)*7;
// 春分・秋分（1980〜2099年の計算式）
const shun=y=>Math.floor(20.8431+0.242194*(y-1980)-Math.floor((y-1980)/4));
const shuu=y=>Math.floor(23.2488+0.242194*(y-1980)-Math.floor((y-1980)/4));
// 祝日（1989〜2099年）: { m*100+d : 名前 }
const HC={};
function hol(y){
  if(HC[y])return HC[y];
  const B={},H={};
  if(y<1989||y>2099)return HC[y]=H;
  const a=(m,d,n)=>{B[m*100+d]=n};
  a(1,1,'元日');a(1,y<2000?15:nth(y,1,2,1),'成人の日');a(2,11,'建国記念の日');
  if(y>=2020)a(2,23,'天皇誕生日');
  a(3,shun(y),'春分の日');
  a(4,29,y>=2007?'昭和の日':'みどりの日');
  a(5,3,'憲法記念日');if(y>=2007)a(5,4,'みどりの日');a(5,5,'こどもの日');
  if(y===2020)a(7,23,'海の日');else if(y===2021)a(7,22,'海の日');else if(y>=2003)a(7,nth(y,7,3,1),'海の日');else if(y>=1996)a(7,20,'海の日');
  if(y===2020)a(8,10,'山の日');else if(y===2021)a(8,8,'山の日');else if(y>=2016)a(8,11,'山の日');
  a(9,y>=2003?nth(y,9,3,1):15,'敬老の日');
  a(9,shuu(y),'秋分の日');
  if(y===2020)a(7,24,'スポーツの日');else if(y===2021)a(7,23,'スポーツの日');
  else if(y>=2020)a(10,nth(y,10,2,1),'スポーツの日');else if(y>=2000)a(10,nth(y,10,2,1),'体育の日');else a(10,10,'体育の日');
  a(11,3,'文化の日');a(11,23,'勤労感謝の日');
  if(y<=2018)a(12,23,'天皇誕生日');
  if(y===1989)a(2,24,'昭和天皇の大喪の礼');
  if(y===1990)a(11,12,'即位礼正殿の儀');
  if(y===1993)a(6,9,'皇太子徳仁親王の結婚の儀');
  if(y===2019){a(5,1,'天皇の即位の日');a(10,22,'即位礼正殿の儀')}
  Object.assign(H,B);
  const key=t=>(t.getUTCMonth()+1)*100+t.getUTCDate();
  // 振替休日（祝日が日曜日→次の祝日でない日。2006年までは次の日が祝日でなければ月曜日）
  Object.keys(B).map(Number).sort((p,q)=>p-q).forEach(k=>{
    const m=Math.floor(k/100),d=k%100;if(wdOf(y,m,d)!==0)return;
    let t=new Date(U(y,m,d).getTime()+DAY);
    if(y>=2007){while(B[key(t)])t=new Date(t.getTime()+DAY)}else if(B[key(t)])return;
    if(t.getUTCFullYear()===y)H[key(t)]='振替休日';
  });
  // 国民の休日（前の日と次の日が祝日の、祝日でない日）
  for(let t=U(y,1,2);t.getUTCFullYear()===y;t=new Date(t.getTime()+DAY)){
    const k=key(t);if(H[k]||t.getUTCDay()===0)continue;
    const p=new Date(t.getTime()-DAY),n=new Date(t.getTime()+DAY);
    if(B[key(p)]&&n.getUTCFullYear()===y&&B[key(n)])H[k]='国民の休日';
  }
  return HC[y]=H;
}
/* 日にちは「1970/1/1からの日数」で数える（時差のずれが出ないように） */
const p2=n=>String(n).padStart(2,'0'),dn=s=>{const[y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5},isoN=n=>new Date(n*864e5).toISOString().slice(0,10),ymd=n=>{const d=new Date(n*864e5);return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),d.getUTCDay()]},last=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const okD=s=>typeof s==='string'&&/^(19|20)\d\d-\d\d-\d\d$/.test(s)&&isoN(dn(s))===s,okT=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s),WD='日月火水木金土';
/* その日に始まるか。r: d毎日 wd平日 w毎週 w2 2週ごと m毎月同じ日 n毎月第〇曜日 y毎年 */
function hit(v,n){const a=dn(v.d);if(n<a||(v.u&&v.r&&n>dn(v.u))||(v.x&&v.x.includes(isoN(n))))return false;if(!v.r)return n===a;
  if(v.r==='d')return true;if(v.r==='w')return(n-a)%7===0;if(v.r==='w2')return(n-a)%14===0;const[y,m,d,w]=ymd(n);if(v.r==='wd')return w>0&&w<6;const[,am,ad,aw]=ymd(a);
  if(v.r==='m')return d===Math.min(ad,last(y,m));if(v.r==='n')return w===aw&&Math.ceil(d/7)===Math.ceil(ad/7);if(v.r==='y')return m===am&&d===Math.min(ad,last(y,m));return false}
const span=v=>Math.max(0,dn(v.e||v.d)-dn(v.d));
/* a日〜b日にかかる予定を全部。{v,a,b}＝その回の始まりと終わり */
function occ(L,a,b){const o=[];for(const v of L){const k=span(v),s=dn(v.d);if(!v.r){if(s<=b&&s+k>=a&&hit(v,s))o.push({v,a:s,b:s+k});continue}for(let n=Math.max(s,a-k);n<=b;n++)if(hit(v,n))o.push({v,a:n,b:n+k})}
  return o.sort((p,q)=>p.a-q.a||(q.b-q.a)-(p.b-p.a)||(p.v.s||'').localeCompare(q.v.s||'')||p.v.t.localeCompare(q.v.t))}

const $=id=>document.getElementById(id),KEY='benri-kyou-v1',esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let st={hide:{},ord:'t',look:'simple',off:[],mo:''},day=0,all=false,old=false,smp=null;
const loadSt=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v==='object'){if(v.hide&&typeof v.hide==='object')st.hide=v.hide;st.ord=v.ord==='k'?'k':'t';if(['simple','note','dark'].includes(v.look))st.look=v.look;if(Array.isArray(v.off))st.off=v.off.filter(okD);st.mo=['k','o'].includes(v.mo)?v.mo:''}}catch(e){}};loadSt();
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
/* もとのツールの記録を読む・書く。見本のときは見本の中だけ */
const G=k=>{if(smp)return smp[k]||null;try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:null}catch(e){return null}};
const P=(k,v)=>{if(smp){smp[k]=v;return}try{localStorage.setItem(k,JSON.stringify(v))}catch(e){alert0()}};
let ng='';const alert0=()=>{ng='保存できませんでした。端末の空きか、プライベートモードを確かめてください。'};
const clock=()=>{const d=new Date();if(smp)d.setHours(9,40,0,0);return d},dayN=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;
const mi=t=>{const m=/^(\d{1,2}):(\d\d)$/.exec(t||'');return m?+m[1]*60+ +m[2]:null},hm=m=>Math.floor(m%1440/60)+':'+p2(m%60),len=m=>{const h=Math.floor(m/60),r=m%60;return h?h+'時間'+(r?r+'分':''):r+'分'},yen=n=>Math.abs(Math.round(n)).toLocaleString('ja-JP')+'円';
const till=(b,s)=>(b>1440?'翌':'')+(b===1440?'24:00':hm(b))+(s||'まで');
/* 授業 */
const jk=()=>{const D=G('benri-jikanwari-v1');return D&&D.s&&D.s[D.sem==='2'?'2':'1']?D:null};
const jhas=()=>{const D=jk();return!!D&&Object.values(D.s[D.sem==='2'?'2':'1'].c||{}).some(x=>x&&String(x.n||'').trim())};
function classes(n){const D=jk(),o=[],w=(ymd(n)[3]+6)%7;if(!D||w>=(D.days===6?6:5))return o;const C=D.s[D.sem==='2'?'2':'1'].c||{},T=Array.isArray(D.times)?D.times:[];
  for(let p=0;p<([5,6,7].includes(D.per)?D.per:6);p++){const x=C[w+'-'+p];if(!x||!String(x.n||'').trim())continue;const a=mi((T[p]||[])[0]),b=mi((T[p]||[])[1]);o.push({k:'c',t:String(x.n).trim(),sub:x.r||'',a,b:a!=null&&b>a?b:null,p:p+1,col:'#2563eb',href:'jikanwari.html'})}return o}
/* 予定。日をまたぐものは、きのうの夜からの分も出す */
const YC=['#2563eb','#15803d','#dc2626','#c2410c','#7c3aed','#be185d','#0f766e','#64748b'],yl=()=>{const v=G('benri-yotei-v1');return v&&Array.isArray(v.L)?v.L.filter(x=>x&&typeof x.t==='string'&&okD(x.d)):[]};
function plans(n){const o=[];for(const q of occ(yl(),n-1,n)){const v=q.v,k=q.b-q.a,s=mi(v.s),f=mi(v.f),nite=k===0&&s!=null&&f!=null&&f<s;if(q.b<n&&!nite)continue;
    const sub=v.m?String(v.m).split('\n')[0].slice(0,40):'',z={k:'y',t:v.t,sub,col:YC[v.c]||YC[0],href:'yotei.html',a:null,b:null};
    if(q.b<n){z.a=s-1440;z.b=f}else if(s!=null&&q.a===n){z.a=s;z.b=k?null:f==null?null:nite?f+1440:f;if(k)z.multi=1}else if(k&&q.b===n&&f!=null){z.a=0;z.b=f;z.from=1}else z.ad=1;
    if(z.b===null||z.b>0)o.push(z)}return o}
/* バイト（シフト表の自分用） */
const mm=()=>{const v=G('benri-shift-v1');return v&&v.me&&Array.isArray(v.me.P)&&v.me.A?v.me:null},sft=(m,d)=>[1,2,3].map(k=>{const v=(m.A[k]||{})[d];if(typeof v!=='string'||v==='x')return null;let f,t,j;if(v[0]==='p'){const q=m.P.find(x=>x.i===+v.slice(1));if(!q)return null;f=q.f;t=q.t;j=q.j}else[f,t,,j]=v.slice(1).split('-');
  const J=(m.J||[]).find(x=>x.i===+j)||(m.J||[])[0]||{};if(!f&&!t)return{t:J.n||'バイト',a:null,b:null};const a=mi(f)||0;let b=mi(t)||0;if(a===b)return{t:J.n||'バイト',a:null,b:null};if(b<a)b+=1440;return{t:J.n||'バイト',a,b}}).filter(Boolean);
const shas=()=>{const m=mm();return!!m&&Object.values(m.A).some(A=>Object.values(A||{}).some(v=>v!=='x'))};
function shifts(n){const m=mm();if(!m)return[];const o=sft(m,isoN(n)).concat(sft(m,isoN(n-1)).filter(x=>x.b>1440).map(x=>({...x,a:x.a-1440,b:x.b-1440})));return o.map(x=>({...x,k:'s',sub:'',col:'#16a34a',href:'shift.html#me',ad:x.a==null}))}
/* 旅行のしおり。いまのしおりと、ほかに残したしおりの両方。前の日は「明日から」だけを出す */
const rl=()=>{const a=G('benri-shiori-v1'),b=G('benri-shiori-list-v1');return[a,...(b&&Array.isArray(b.l)?b.l:[])].filter(o=>o&&okD(o.s)).map(o=>{const s=dn(o.s),f=okD(o.e)?dn(o.e):s;return{o,s,e:f<s?s:Math.min(f,s+9),t:String(o.t||(o.pl?o.pl+'旅行':'旅行')).replace(/のしおり$/,'').slice(0,30)}})};
const rhas=()=>{const T=dayN(clock());return rl().some(x=>x.e>=T)};
function travel(n){const o=[],z={k:'r',col:'#be185d',href:'shiori.html',a:null,b:null};for(const x of rl()){if(n===x.s-1){const m=String(x.o.mo||'').split('\n').filter(v=>v.trim()).length;o.push({...z,ad:1,t:'明日から '+x.t,sub:m?'持ち物 '+m+'こ':''})}if(n<x.s||n>x.e)continue;
    o.push({...z,ad:1,t:x.t,sub:x.e>x.s?(n-x.s+1)+'日目':''});const L=(Array.isArray(x.o.d)&&Array.isArray(x.o.d[n-x.s])?x.o.d[n-x.s]:[]).filter(r=>r&&okT(r.h)),q=n===x.s&&okT(x.o.mh)&&!L.some(r=>r.h===x.o.mh)?[{h:x.o.mh,n:'集合',m:x.o.mp}]:[];
    for(const r of q.concat(L)){const a=mi(r.h),m=String(r.m||''),u=/^(\d{1,2}:\d\d)まで\s*/.exec(m),b=u?mi(u[1]):null;o.push({...z,t:String(r.n||'予定').slice(0,40),sub:(u?m.slice(u[0].length):m).slice(0,40),a,b:b==null?null:b>a?b:b+1440})}}return o}
/* その日の、時間が決まっているもの。同じ時間のバイトが予定表にもあれば、1つにする */
function line(n){const h=st.hide,c=h.c||st.off.includes(isoN(n))?[]:classes(n),y=h.y?[]:plans(n),s=(h.s?[]:shifts(n)).filter(x=>x.a==null||!y.some(q=>q.a===x.a&&(q.b===x.b||q.b==null)&&(/バイト|シフト|勤務/.test(q.t)||q.t===x.t)));
  const r=(h.r?[]:travel(n)).filter(x=>!y.some(q=>q.t===x.t&&(q.a===x.a||q.ad&&x.ad)));const o=[...c,...y,...r,...s];return[...o.filter(x=>x.ad),...o.filter(x=>x.a==null&&!x.ad),...o.filter(x=>x.a!=null).sort((p,q)=>p.a-q.a||(p.b||9999)-(q.b||9999))]}
/* やること。書きかたは「やることリスト」と同じ */
const td=()=>{const v=G('benri-todo-v1');return v&&Array.isArray(v.items)?v:null},thas=()=>{const v=td();return!!v&&v.items.length>0},uid=()=>Math.random().toString(36).slice(2,10);
const mon=(y,m,r)=>{const z=new Date(Date.UTC(y,m,1));const Y=z.getUTCFullYear(),M=z.getUTCMonth()+1;return Y+'-'+p2(M)+'-'+p2(Math.min(r,last(Y,M)))};
function nextDue(x,T){let d=x.due||isoN(T);do{if(x.rep==='d')d=isoN(dn(d)+1);else if(x.rep==='w')d=isoN(dn(d)+7);else if(x.rep==='wd'){do d=isoN(dn(d)+1);while([0,6].includes(ymd(dn(d))[3]))}else{const[y,m,q]=ymd(dn(d)),r=x.rd||q,c=mon(y,m-1,r);d=c>d?c:mon(y,m,r)}}while(d<=isoN(T));return d}
function tapTodo(id){const v=td();if(!v)return;const L=v.items,i=L.findIndex(x=>x.id===id),x=L[i];if(!x)return;L.splice(i,1);
  if(!x.done){if(x.rep){const c={...x,id:uid(),rd:x.rd||(x.due?ymd(dn(x.due))[2]:0),due:nextDue(x,dayN(clock()))};L.splice(i,0,c);x.ch=c.id;x.pr=x.rep;x.rep=''}x.done=clock().getTime();const f=L.findIndex(y=>y.done);L.splice(f<0?L.length:f,0,x);const D=L.filter(y=>y.done);if(D.length>100)v.items=L.filter(y=>!y.done).concat(D.slice(0,100))}
  else{x.done=0;if(x.pr){const c=L.findIndex(y=>y.id===x.ch&&!y.done);if(c>=0)L.splice(c,1);x.rep=x.pr;x.pr='';x.ch=''}const f=L.findIndex(y=>y.done);L.splice(f<0?L.length:f,0,x)}
  P('benri-todo-v1',v)}
function todos(n,T){const v=td();if(!v)return[];const o=v.items.filter(x=>x&&typeof x.t==='string').map((x,i)=>({x,i,g:okD(x.due)?dn(x.due)-T:null})),A=o.filter(q=>!q.x.done),rank=q=>q.g==null?(q.x.star?50:60):q.g;
  const L=A.filter(q=>q.g!=null?q.g<=(n===T?3:1):n===T).sort((p,q)=>rank(p)-rank(q)||p.i-q.i).map(q=>({k:'t',id:q.x.id,t:q.x.t,on:0,g:q.g,r:q.g!=null&&q.g<=0,e:q.g==null?(q.x.star?'★':''):q.g<0?-q.g+'日すぎ':q.g===0?'今日まで':q.g===1?'明日まで':'あと'+q.g+'日'}));
  return n===T?L.concat(o.filter(q=>q.x.done&&dayN(new Date(q.x.done))===T).slice(0,5).map(q=>({k:'t',id:q.x.id,t:q.x.t,on:1,e:''}))):L}
/* 習慣。1日の切りかえの時刻も「習慣チェック」に合わせる */
const hb=()=>{const v=G('benri-shukan-v1');return v&&Array.isArray(v.h)?v:null},hhas=()=>{const v=hb();return!!v&&v.h.length>0},hday=v=>dayN(smp?clock():new Date(Date.now()-(+v.cut||0)*36e5));
function habits(){const v=hb();if(!v)return[];const T=hday(v),k=isoN(T),W=T-(ymd(T)[3]+6)%7;return v.h.filter(h=>h&&h.n).filter(h=>{const d=h.d||{};if(d[k]===2)return false;if(d[k]===1)return true;if(h.f==='w'){let c=0;for(let i=0;i<7;i++)if(d[isoN(W+i)]===1)c++;return c<h.k}return(h.w||[]).includes(ymd(T)[3])}).map(h=>{const on=(h.d||{})[k]===1,q=(h.q||{})[k]||0;return{k:'h',id:h.id,t:h.n,on,e:h.g?(on?h.g:q)+'/'+h.g+'回':'習慣',q:h.g&&!on&&q?q:''}})}
function tapHabit(id){const v=hb();if(!v)return;const h=v.h.find(x=>x.id===id),k=isoN(hday(v));if(!h)return;h.d=h.d||{};if(h.d[k]===1){delete h.d[k];if(h.q)delete h.q[k]}else if(h.g&&((h.q||{})[k]||0)+1<h.g){h.q=h.q||{};h.q[k]=(h.q[k]||0)+1}else{h.d[k]=1;if(h.q)delete h.q[k]}P('benri-shukan-v1',v)}
/* 次にすること（なければ、いましていること→今日までのやること→今日の習慣）。Z=時間が決まっているもの K=決まっていないこと
   返すもの: [見出し, 名前, あと何分など, 補足（エスケープずみ）, 行き先]。何もなければ null */
function nextOf(Z,K,now){const nx=Z.find(x=>x.a>now),live=Z.filter(x=>x.a<=now&&x.b>now).pop(),todo=K.find(x=>!x.on&&x.r)||K.find(x=>!x.on&&x.k==='h');
  if(nx)return['次にすること',nx.t,'あと'+len(nx.a-now),[hm(nx.a)+'から',esc(nx.sub)].filter(Boolean).join('・'),nx.href];
  if(live)return['いま',live.t,'あと'+len(live.b-now),[till(live.b),esc(live.sub)].filter(Boolean).join('・'),live.href];
  return todo?['次にすること',todo.t,todo.k==='h'?'':todo.e,todo.k==='h'?'今日の習慣':'やることリスト',todo.k==='h'?'shukan.html':'todo.html']:null}
/* トップ用: いまの「次にすること」 */
function nextNow(){loadSt();const C=clock(),T=dayN(C),h=st.hide;return nextOf(line(T).filter(x=>x.a!=null),[...(h.t?[]:todos(T,T)),...(h.h?[]:habits())].sort((a,b)=>a.on-b.on),C.getHours()*60+C.getMinutes())}
