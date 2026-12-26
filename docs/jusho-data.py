# 郵便番号データ（日本郵便。PyPI の posuto に入っているもの）から data/yubin/*.js を作る。使い方: python3 -I jusho-data.py postaldata.db
import sqlite3,json,re,collections,os,sys,unicodedata
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','yubin','');os.makedirs(OUT,exist_ok=True)
c=sqlite3.connect(sys.argv[1]);R=[]
for (x,) in c.execute('select data from postal_data order by code'):
    r=json.loads(x);a=r.pop('alternates');R.append(r);R+=a
hira=lambda s:''.join(chr(ord(ch)-96) if 'ァ'<=ch<='ヶ' else ch for ch in unicodedata.normalize('NFKC',s))
SEI={'札幌':'さっぽろ','仙台':'せんだい','さいたま':'さいたま','千葉':'ちば','横浜':'よこはま','川崎':'かわさき','相模原':'さがみはら','新潟':'にいがた','静岡':'しずおか','浜松':'はままつ','名古屋':'なごや','京都':'きょうと','大阪':'おおさか','堺':'さかい','神戸':'こうべ','岡山':'おかやま','広島':'ひろしま','北九州':'きたきゅうしゅう','福岡':'ふくおか','熊本':'くまもと'}
SUF={'市':['し'],'区':['く'],'町':['ちょう','まち'],'村':['むら','そん'],'郡':['ぐん']}
LEX=[('うら','浦裏'),('うち','内打'),('うえ','上植'),('うめ','梅'),('うみ','海'),('うま','馬'),('うし','牛'),('うす','臼薄'),('うじ','宇氏'),('うぶ','産'),('うの','宇鵜'),('うた','歌'),('うお','魚'),('うき','浮'),('うで','腕'),('うわ','上'),('うぐ','鶯'),('うる','漆潤'),('うば','姥'),('うず','渦'),('うけ','受請'),('おか','岡丘'),('おく','奥'),('おの','小尾斧'),('おり','折織'),('おき','沖置'),('おに','鬼'),('おび','帯'),('おち','落越'),('おん','恩音温御'),('おお','大'),('おぎ','荻'),('おじ','小'),('おざ','尾'),('おさ','長'),('おぐ','小'),('おば','小尾'),('おだ','小'),('おね','尾'),('おい','老追'),('おわ','尾'),('おと','音乙'),('おも','表面'),('おみ','小'),('おけ','桶')]
OV=set('おこそとのほもよろごぞどぼぽ');UV=set('うくすつぬふむゆるぐずづぶぷ') # ょう・ゅう は区切らない
def brk(k,kj):
    if '河内' in kj and 'こうち' in k or '青梅' in kj or '真岡' in kj: return k # おうめ＝Ome、もおか＝Moka（市の表記）
    if '相馬' in kj: kj=kj.replace('馬','') # Soma
    o='';long=False
    for i,ch in enumerate(k):
        p=k[i-1] if i else ''
        if not long and p and ((ch in 'うお' and p in OV) or (ch=='う' and p in UV)):
            if not(p=='お' and ch=='お' and '大' in kj) and k[i+2:i+3] not in tuple('ゃゅょ') and any(k.startswith(l,i) and any(q in kj for q in ks) for l,ks in LEX): o+='/'
            else: long=True;o+=ch;continue
        long=False;o+=ch
    return o
def cut(kj,k,m=1):
    for s,ys in SUF.items():
        if kj.endswith(s):
            for y in ys:
                if k.endswith(y) and len(k)-len(y)>=m: return brk(k[:-len(y)],kj[:-1])+'-'+y
            return None
    return None
def city(kj,k):
    m=re.match(r'(.+?)市(.+区)$',kj)
    if m and m[1] in SEI:
        a=SEI[m[1]];assert k.startswith(a+'し'),(kj,k);return brk(a,m[1])+'-し '+cut(m[2],k[len(a)+1:])
    m=re.match(r'(.+?郡)(.+[町村])$',kj)
    if m:
        i=k.index('ぐん',1);return cut(m[1],k[:i+2])+' '+(cut(m[2],k[i+2:]) or 1/0)
    r=cut(kj,k);assert r,(kj,k);return r
def town(kj,k):
    r=None;m=re.match(r'([^町]{2,}町)([^町].*)$',kj);h=[x.end() for x in re.finditer('ちょう|まち(?!ょ)',k)]
    if m and len(h)-(1 if kj.endswith('町') else 0)==1 and 4<=h[0]<len(k)-1:
        a=cut(m[1],k[:h[0]],2)
        if a: return a+' '+town(m[2],k[h[0]:])
    if kj.endswith('町'):r=cut(kj,k,2)
    r=r or brk(k,kj)
    r=re.sub(r'(\d+)(じょう|ちょうめ|ちわり|せん|ごう|く(?!ぼ|ら))(?!-)',r' \1-\2 ',r);return re.sub(r' +',' ',r).strip()
D=collections.OrderedDict();skip=0;Z=collections.defaultdict(set);seen=set()
for r in R:
    note=r['note'] or '';t=r['neighborhood'];k=hira(r['neighborhood_kana'])
    Z[r['postal_code'][:3]].add(r['prefecture'])
    if '階' in note: skip+=1;continue
    if '、' in t: t=re.split(r'[、]',t)[0];t=re.sub(r'[０-９0-9]+(地割)?$','',t);k=re.split('、',k)[0]
    t=unicodedata.normalize('NFKC',t).strip()
    key=(r['prefecture'],r['city'],r['postal_code'],t)
    if key in seen: continue
    seen.add(key)
    ck=(r['city'],city(r['city'],hira(r['city_kana'])))
    D.setdefault(r['prefecture'],collections.OrderedDict()).setdefault(ck,[]).append(r['postal_code']+(t+','+town(t,k) if t else ''))
PF=list(D);tot=0
for i,p in enumerate(PF):
    s=''.join('\n#'+a+','+b+''.join('\n'+x for x in L) for (a,b),L in D[p].items())
    f=OUT+f'{i+1:02d}.js';open(f,'w').write('YB('+json.dumps(p,ensure_ascii=False)+',`'+s[1:]+'`)\n');tot+=os.path.getsize(f)
    assert '`' not in s and '\\' not in s and '${' not in s

open(OUT+'index.js','w').write('// 日本郵便の郵便番号データ（posuto 2026.12.0 のもの）から作成。作り方は docs/jusho-data.py\nvar YBP='+json.dumps(PF,ensure_ascii=False,separators=(',',':'))+',YBZ='+json.dumps({z:[PF.index(p)+1 for p in sorted(v,key=PF.index)] for z,v in sorted(Z.items())},separators=(',',':'))+',YBC='+json.dumps([' '.join(a for a,_ in D[p]) for p in PF],ensure_ascii=False,separators=(',',':'))+';\n')
print('skip',skip,'bytes',tot/1e6,'max',max((os.path.getsize(OUT+f),f) for f in os.listdir(OUT)),os.path.getsize(OUT+'index.js'))
for q in ['井上','松浦町','山下町','大手町','北一条西','上野','広小路','宇治','大内','河内','希望ヶ丘','光が丘','六本木','桜丘町']:
    print(q,[(a,x) for p in D for (a,b),L in D[p].items() for x in L if x[7:].split(',')[0]==q][:3])
print([b for p in D for (a,b) in D[p]][::60]);print([ (a,b) for p in D for (a,b) in D[p] if '/' in b])
import random;random.seed(4);A=[x[7:] for p in D for L in D[p].values() for x in L if '/' in x];print(len(A),random.sample(A,60))
