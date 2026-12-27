import potong as P,numpy as np
def mel():
    f=np.linspace(0,12000,513);m=lambda h:2595*np.log10(1+h/700);e=np.linspace(m(80),m(8000),28);M=m(f);return np.array([np.clip(np.minimum((M-e[i])/(e[i+1]-e[i]),(e[i+2]-M)/(e[i+2]-e[i+1])),0,None) for i in range(26)])
F=mel();DCT=np.array([[np.cos(np.pi*k*(j+.5)/26) for j in range(26)] for k in range(1,16)])
def ciri(x,bag):
    o=[]
    for a,b in bag:
        y=x[int(a*24000):int(b*24000)]
        for i in range(0,len(y)-1024,480):
            f=y[i:i+1024]
            if np.sqrt((f**2).mean())<.02:continue
            o.append(DCT@np.log(F@(abs(np.fft.rfft(f*np.hanning(1024)))**2)+1e-6))
    return np.array(o)
def periksa(x,H,mu):
    # tiap bingkai ditebak punya siapa; model dibikin dari potongan lain (tanpa potongan itu sendiri), diulang sambil label dibenerin
    ids=list(mu);C=[ciri(x,t['bag']) for t in H];y=np.array([ids.index(t['id']) for t in H]);y0=y.copy();lp=np.array([np.log2(t['f']) if t['f'] else np.nan for t in H]);s=np.zeros(len(H))
    for _ in range(6):
        for j in range(len(H)):
            if not len(C[j]):continue
            G=[np.concatenate([C[k] for k in range(len(H)) if k!=j and y[k]==z and len(C[k])]) for z in (0,1)];W=sum(np.cov(g.T)*len(g) for g in G)/sum(map(len,G))+np.eye(15)*.05;w=np.linalg.solve(W,G[1].mean(0)-G[0].mean(0));c=(G[0].mean(0)+G[1].mean(0))/2
            v=float(((C[j]-c)@w).mean());d=float((G[1].mean(0)-G[0].mean(0))@w)/2;s[j]=v/d
        n=np.where(s>0,1,0)
        kuat=np.abs(s)>.25;baru=np.where(kuat,n,y)
        if (baru==y).all():break
        y=baru
    return [ids[k] for k in y],s
if __name__=='__main__':
    import glob,os
    for n in sorted(os.path.basename(q)[:-4] for q in glob.glob(P.K+'wav/*.wav')):
        x,H,mu=P.jajar(n);y,s=periksa(x,H,mu);b=[(t['id'],round(float(v),2),round(t['f']),P.S[t['id']][t['k']]['t'][:28]) for t,z,v in zip(H,y,s) if z!=t['id']];print(n,len(H),'ketuker',len(b),b[:14])
