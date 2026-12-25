const{daily,days,calc,saishu,addM}=require('./shitsugyo-core.js');let ok=0,ng=0;
const eq=(n,a,b)=>{JSON.stringify(a)===JSON.stringify(b)?ok++:(ng++,console.log('NG',n,a,'!=',b))};
// 厚労省の表の境目（年齢, 賃金日額, 手当日額）
[[25,3203,2562],[25,5479,4383],[25,5480,4384],[25,13490,6745],[25,14900,7450],[25,99999,7450],[25,0,2562],[40,16540,8270],[40,99999,8270],[50,18220,9110],[50,99999,9110],[62,5480,4384],[62,12120,5454],[62,17400,7830],[62,99999,7830],[65,99999,7450],[25,8000,5644]].forEach(([a,w,y])=>eq('daily'+a+'/'+w,daily(w,a).y,y));
// 別のやり方（小数の式そのまま）と全部くらべる
for(const a of[25,35,50,62])for(let w=3203;w<=18220;w++){const cap={25:14900,35:16540,50:18220,62:17400}[a];if(w>cap)break;
 const z=w<5480?.8*w:a!==62?(w<=13490?.8*w-.3*((w-5480)/8010)*w:.5*w):(w<=12120?Math.min(.8*w-.35*((w-5480)/6640)*w,.05*w+4848):.45*w);
 const y=daily(w,a).y;Math.floor(z+1e-7)===y?ok++:(ng++,console.log('NG',a,w,y,z))}
// 日数の表
const T={29:[90,90,120,180],30:[90,120,180,210,240],34:[90,120,180,210,240],35:[90,150,180,240,270],44:[90,150,180,240,270],45:[90,180,240,270,330],59:[90,180,240,270,330],60:[90,150,180,210,240],64:[90,150,180,210,240]};
const M=[[6,11],[12,59],[60,119],[120,239],[240,400]];
for(const a in T)T[a].forEach((n,i)=>M[i].forEach(m=>eq('days'+a+'/'+m,days(+a,m,'kaisha'),n)));
[[12,90],[119,90],[120,120],[239,120],[240,150]].forEach(([m,n])=>[20,40,64].forEach(a=>eq('n'+m,days(a,m,'jiko'),n)));
eq('hard',[days(44,11,'jiko',1),days(44,12,'jiko',1),days(45,12,'jiko',1),days(50,11,'jiko',1)],[150,300,360,150]);
eq('65',[days(65,11,'jiko'),days(70,12,'kaisha')],[30,50]);
eq('yatoi',[days(40,24,'yatoi',0,'2027-03-31'),days(40,24,'yatoi',0,'2027-04-01')],[150,90]);
// 見本の例と日付
let r=calc({pay6:1440000,age:25,m:36,why:'jiko',left:'2026-12-31',go:'2027-01-12'});
eq('ex',[r.y,r.n,r.total,r.p28,r.taiki,r.start,r.end,r.limit,r.lost],[5644,90,507960,158032,'2027-01-18','2027-02-19','2027-05-19','2027-12-31',0]);
r=calc({pay6:1440000,age:25,m:36,why:'jiko',left:'2026-12-31',go:'2027-11-01'});eq('late',[r.start,r.real,r.lost],['2027-12-08',24,66]);
eq('need',calc({pay6:1,age:25,m:11,why:'jiko'}),{ok:false,need:12});eq('need6',calc({pay6:1e6,age:25,m:6,why:'kaisha'}).ok,true);
eq('rep',[calc({pay6:1e6,age:25,m:36,why:'jiko',repeat:1}).wait,calc({pay6:1e6,age:25,m:36,why:'jiko',train:1}).wait,calc({pay6:1e6,age:25,m:36,why:'juseki',train:1}).wait,calc({pay6:1e6,age:25,m:36,why:'seito'}).wait],[3,0,3,0]);
eq('330',calc({pay6:3e6,age:50,m:300,why:'kaisha',left:'2026-12-31',go:'2027-01-12'}).limit,'2028-01-30');
eq('hardneed',[calc({pay6:1e6,age:40,m:11,why:'jiko',hard:1}).ok,calc({pay6:1e6,age:40,m:11,why:'kaisha',hard:1}).n,calc({pay6:1e6,age:66,m:6,why:'jiko',hard:1}).n],[false,150,30]);
eq('addM',[addM('2027-01-31',1),addM('2027-01-28',1)],['2027-03-01','2027-02-28']);
eq('sai',[saishu(5644,90,60,25),saishu(5644,90,59,25).rate,saishu(5644,90,30,25).rate,saishu(5644,90,29,25).yen,saishu(9110,90,60,50).yen],[{rate:70,base:5644,yen:237048},60,60,0,283290]);
eq('wd',[calc({pay6:900000,wd:90,age:25,m:24,why:'jiko'}).w,calc({pay6:900000,wd:130,age:25,m:24,why:'jiko'}).w],[7000,5000]);
console.log('ok',ok,'ng',ng);
