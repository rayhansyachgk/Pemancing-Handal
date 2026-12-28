import os,json,sys,subprocess,numpy as np
K='/tmp/suara/';S=json.load(open(K+'baris.json'));SR=24000
KID={'doni'}
def baca(n):
    r=subprocess.run(['ffmpeg','-v','error','-i',K+f'wav/{n}.wav','-f','s16le','-ac','1','-ar','24000','-'],capture_output=True).stdout
    return np.frombuffer(r,np.int16).astype(np.float32)/32768
def bingkai(x):
    H=240;n=len(x)//H-4;e=np.array([np.sqrt(np.mean(x[i*H:i*H+960]**2)+1e-12) for i in range(n)]);return 20*np.log10(e+1e-9)
def nada(x):
    # f0 median lewat autokorelasi, tiap 20 ms
    y=x[:len(x)//3*3].reshape(-1,3).mean(1);sr=8000;W=320;o=[]
    for i in range(0,len(y)-W*2,160):
        f=y[i:i+W*2];f=f-f.mean()
        if np.sqrt((f**2).mean())<.015:continue
        F=np.fft.rfft(f*np.hanning(len(f)),2048);a=np.fft.irfft(abs(F)**2);a/=a[0]+1e-9;k=18+np.argmax(a[18:115])
        if a[k]>.45:o.append(sr/k)
    return (float(np.median(o)),len(o)) if o else (0,0)
def suku(u):
    # kira-kira jumlah ketukan Jepang: kana satu, kanji sekitar dua, kana kecil nempel ke depannya
    return max(1,sum(2 if '\u4e00'<=c<='\u9fff' or c=='\u3005' else 1 for c in u if '\u3040'<=c<='\u30ff' or '\u4e00'<=c<='\u9fff' or c=='\u3005')-sum(c in 'ゃゅょャュョ' for c in u))
def potongan(x,jeda=9):
    d=bingkai(x);on=d>-42;c=[];i=0
    while i<len(on):
        if on[i]:
            j=i;k=i
            while j<len(on) and j-k<jeda:
                if on[j]:k=j
                j+=1
            if k-i>=4:c.append([i,k+1])
            i=j
        else:i+=1
    return c
def telinga(n,M,akhir):
    if not os.path.exists(K+n+'.w.json'):return {}
    def u(v):
        if isinstance(v,str):
            p=v.split(':');return float(p[0])*60+float(p[1]) if len(p)==2 else float(v)
        return v
    o={}
    for q in json.load(open(K+n+'.w.json')):
        if isinstance(q,list) and q and isinstance(q[0],str) and q[0].strip(". ").isdigit():q[0]=int(q[0].strip(". "))
        if isinstance(q,list) and len(q)==3 and q[1] is not None and q[0]<M:o[q[0]]=[u(q[1]),u(q[2])]
    m=max((v[1] for v in o.values()),default=0)
    if m>akhir+4:o={k:[x-40*(x//100) if x>=100 else x for x in v] for k,v in o.items()}
    return o
def jajar(n,cetak=0,cap=None,pw=None):
    if cap is None:cap,pw=json.load(open(K+'atur.json')).get(n,(3,4))
    x=baca(n);T=json.load(open(K+f'wav/{n}.json'));C=potongan(x);ids=list(dict.fromkeys(i for i,_ in T))
    P=[nada(x[a*240:b*240+720]) for a,b in C];D=np.array([(b-a)/100 for a,b in C]);G=[(C[i+1][0]-C[i][1])/100 for i in range(len(C)-1)]+[1]
    f=[p for p,_ in P if p];lo,hi=np.percentile(f,25),np.percentile(f,75);t=[(suku(S[i][k]['u'])+(3 if S[i][k]['r']=='ketawa' else 0)) for i,k in T];
    from importlib import import_module as im
    m0=lo if True else 0;mu={}
    Cw={i:('f' if i in F else 'm') for i in ids};mu={i:(hi if Cw[i]=='f' else lo) for i in ids}
    laju=D.sum()/sum(t);tl=telinga(n,len(T),len(x)/24000);N,M=len(C),len(T);INF=1e9
    for ulang in range(4):
        Q=np.full((M+1,N+1),INF);B=np.zeros((M+1,N+1),int);Q[0,0]=0
        cum=np.concatenate([[0],np.cumsum(D)])
        pc=[[ (abs(np.log2(P[c][0]/mu[i]))*pw*min(1,P[c][1]/12) if P[c][0] else 0) for i in ids] for c in range(N)];pcs=np.concatenate([[[0]*len(ids)],np.cumsum(pc,0)])
        for a in range(1,M+1):
            i=T[a-1][0];z=ids.index(i);tk=tl.get(a-1);h=t[a-1]*laju+.15
            for b in range(a,N+1):
                for c in range(max(a-1,b-18),b):
                    if Q[a-1,c]>=INF:continue
                    v=Q[a-1,c]+abs(np.log((cum[b]-cum[c])/h))*1.6+pcs[b][z]-pcs[c][z]-min(G[b-1],.8)*1.5+(4 if G[b-1]<.35 and b<N else 0)+sum(min(g,.8) for g in G[c:b-1])*.8
                    if tk:v+=min(cap,abs(C[c][0]/100-tk[0]))*.8+min(cap,abs(C[b-1][1]/100-tk[1]))*.8
                    if v<Q[a,b]:Q[a,b]=v;B[a,b]=c
        r=[];b=N
        for a in range(M,0,-1):c=B[a,b];r.append((c,b));b=c
        r=r[::-1]
        for i in ids:
            v=[P[c][0] for (id,_),(p,q) in zip(T,r) if id==i for c in range(p,q) if P[c][0]];mu[i]=float(np.median(v))
    H=[]
    for (i,k),(p,q) in zip(T,r):
        L=[c for c in range(p,q) if P[c][0]];pr=float(np.median([P[c][0] for c in L])) if L else 0;dur=sum(D[p:q]);H.append(dict(id=i,k=k,a=C[p][0]/100,b=C[q-1][1]/100+.03,f=pr,dur=dur,ps=t[T.index([i,k])]/dur,bag=[(C[c][0]/100,C[c][1]/100+.03) for c in range(p,q)]))
    if cetak:
        print(n,'biaya',round(Q[M,N]/M,2),mu,'telinga',len(tl))
        for h in H:print(f"{h['id']:9}{h['a']:7.2f}-{h['b']:6.2f} f{h['f']:5.0f} suku/dtk {h['ps']:.1f} n{len(h['bag'])} {S[h['id']][h['k']]['r'][:4]} {S[h['id']][h['k']]['u'][:60]}")
    return x,H,mu
F={'ibu','nenek','kinoko','mika','budi','yuki','hana','rin','emi','agen','nat','umi','aku_f','doni'}
if __name__=='__main__':
    for n in sys.argv[1:]:jajar(n,1)
