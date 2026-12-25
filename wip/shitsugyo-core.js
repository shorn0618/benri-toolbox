// 失業保険（基本手当）の計算部分。画面の見た目が決まったら tools/shitsugyo.html の <script> に入れる。
// 数字の確認元は docs/hoken-map.md。毎年8月1日に LAW を更新する。
const LAW={
  from:'2026-08-01',checked:'2026-12-26',
  min:3203,p80:5480,                                   // 賃金日額の下限、80%がおわる境目
  cap:{a:14900,b:16540,c:18220,d:17400},               // 賃金日額の上限 a=29歳以下・65歳以上 b=30〜44 c=45〜59 d=60〜64
  hi:13490,hiD:12120,                                  // 50%（60〜64歳は45%）になる境目
  saiCap:6745,saiCapD:5454,                            // 再就職手当で使う1日の金額の上限
  yatoiEnd:'2027-03-31'                                // 雇止めの人が会社都合と同じ日数になる期限（離職日）
};
const band=age=>age>=65||age<30?'a':age<45?'b':age<60?'c':'d';
// 1日の金額（円未満切りすて）。分数のまま整数で計算して、小数の誤差を出さない
function daily(w0,age){
  const b=band(age),w=Math.min(Math.max(Math.floor(w0),LAW.min),LAW.cap[b]);
  let y;
  if(w<LAW.p80)y=Math.floor(w*8/10);
  else if(b!=='d'){const s=LAW.hi-LAW.p80;
    y=w<=LAW.hi?Math.floor((8*w*s-3*(w-LAW.p80)*w)/(10*s)):Math.floor(w/2)}
  else{const s=LAW.hiD-LAW.p80;
    y=w<=LAW.hiD?Math.min(Math.floor((80*w*s-35*(w-LAW.p80)*w)/(100*s)),Math.floor((5*w+40*LAW.hiD)/100)):Math.floor(w*45/100)}
  return{w,y,low:w0<LAW.min,high:w0>LAW.cap[b]};
}
// やめた理由 → 必要な加入月数・日数の表・給付制限の月数
//   jiko=自分の都合 kaisha=会社の都合 yatoi=更新を希望したのに契約終了 seito=病気・介護など正当な理由
//   teinen=定年・契約の満了 juseki=自分の重い責任で解雇
const WHY={
  jiko:{need:12,tbl:'n',wait:1},kaisha:{need:6,tbl:'s',wait:0},yatoi:{need:6,tbl:'s',wait:0},
  seito:{need:6,tbl:'n',wait:0},teinen:{need:12,tbl:'n',wait:0},juseki:{need:12,tbl:'n',wait:3}
};
const TBL={ // 1年未満, 1〜5年, 5〜10年, 10〜20年, 20年以上
  n:[90,90,90,120,150],
  a:[90,90,120,180,180],b1:[90,120,180,210,240],b2:[90,150,180,240,270],c:[90,180,240,270,330],d:[90,150,180,210,240]
};
const col=m=>m<12?0:m<60?1:m<120?2:m<240?3:4;
// m=加入していた月数（通算）、hard=障害者などの就職困難者、left=離職日 'YYYY-MM-DD'
function days(age,m,why,hard,left){
  if(age>=65)return m<12?30:50;
  if(hard)return m<12?150:age<45?300:360;
  let t=WHY[why].tbl;
  if(why==='yatoi'&&left&&left>LAW.yatoiEnd)t='n';
  if(t==='n')return TBL.n[col(m)];
  return TBL[age<30?'a':age<35?'b1':age<45?'b2':age<60?'c':'d'][col(m)];
}
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(Date.UTC(a,b-1,c))};
const S=d=>d.toISOString().slice(0,10);
const addD=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return S(d)};
// 〇か月後の同じ日（その日がない月は、次の月の1日＝起算日の応当日がないときは月末で満了）
const addM=(s,n)=>{const d=D(s),day=d.getUTCDate(),t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1)),
  last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();
  if(day>last)return addD(S(new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),last))),1);t.setUTCDate(day);return S(t)};
const diff=(a,b)=>Math.round((D(b)-D(a))/864e5);
// o={pay6:6か月の給料の合計（ボーナスをのぞく）, age, m, m0:必要な期間（6か月の人は1年・12か月の人は2年）に入っていた月数,
//    why, hard, repeat:5年に2回以上, train:教育訓練で制限なし, left:離職日, go:手続きの日,
//    wd:日給・時給で週30時間以上の人だけ、6か月に働いた日数（1日あたりの7割とくらべて多いほう）}
function calc(o){
  const y=WHY[o.why],old=o.age>=65,need=old?6:y.need,w0=o.wd?Math.max(o.pay6/180,o.pay6/o.wd*.7):o.pay6/180,d=daily(w0,o.age);
  const m0=o.m0==null?o.m:o.m0;
  if(m0<need)return{ok:false,need};
  const n=days(o.age,o.m,o.why,o.hard,o.left);
  let wait=y.wait;if(o.why==='jiko'){if(o.repeat)wait=3;if(o.train)wait=0}
  const r={ok:true,need,w0,...d,rate:d.y/d.w,n,total:d.y*n,wait,lump:old,p28:d.y*Math.min(28,n)};
  if(o.go){
    r.taiki=addD(o.go,6);                              // 待期の最後の日
    r.start=wait?addM(addD(o.go,7),wait):addD(o.go,7); // もらえる最初の日
    if(!old)r.end=addD(r.start,n-1);
    if(o.left){
      const x=n===330?30:n===360?60:0;
      r.limit=addD(addM(addD(o.left,1),12),x-1);        // 受給期間の最後の日
      if(old){r.real=Math.max(0,Math.min(n,diff(r.start,r.limit)+1))}
      else r.real=Math.max(0,Math.min(n,diff(r.start,r.limit)+1));
      r.lost=n-r.real;r.total=d.y*r.real;
    }
  }
  return r;
}
// 再就職手当。rest=就職する前の日までの残り日数
function saishu(y,n,rest,age){
  if(age>=65||rest*3<n)return{rate:0,yen:0};
  const c=Math.min(y,age>=60?LAW.saiCapD:LAW.saiCap),rate=rest*3>=n*2?70:60;
  return{rate,base:c,yen:Math.floor(c*rest*rate/100)};
}
if(typeof module!=='undefined')module.exports={LAW,daily,days,calc,saishu,addM,addD};
