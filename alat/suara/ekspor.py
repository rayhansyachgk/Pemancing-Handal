import hashlib,json,os,subprocess,numpy as np,glob,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import potong as P;from orang import periksa
from concurrent.futures import ProcessPoolExecutor as X
S=P.S;SR=24000;R=['senyum','sumringah','ketawa','marah','sedih','kagum','ragu','hoam','hmph'];OUT='/home/user/pemancing-handal/suara/'
def h(s):
    v=2166136261
    for c in s.encode('utf-16-le')[::2] if s.isascii() else [ord(c) for c in s]:v=((v^c)*16777619)&0xffffffff
    return v
def satu(n):
    x,H,mu=P.jajar(n);o=[];buang=[];Y,Z=periksa(x,H,mu)
    for t,yy,zz in zip(H,Y,Z):
        q=S[t['id']][t['k']];s=q['t'];hoam=s.startswith('Hoa');hm=s.startswith('Hmph');r='hoam' if hoam else 'hmph' if hm else q['r']
        if s.startswith('Pfft') or s.startswith('Haha'):r='ketawa'
        jelek=(hm and t['dur']>1.2) or (not hm and not hoam and not (2.4<=t["ps"]<=14.5)) or t['dur']<.12 or (yy!=t['id'] and abs(zz)>.25)
        # suara orang lain nyelip: bagian panjang yang nadanya jauh dari orangnya
        lain=[i for i in mu if i!=t['id']][0]
        if jelek:buang.append((t['id'],s[:40],round(t['ps'],1),round(t['dur'],1)));continue
        # rapihin jeda di dalam kalimat jadi paling lama 0,35 detik
        bg=[];pr=None
        for a,b in t['bag']:
            if pr is not None:bg.append(np.zeros(int(SR*min(.35,max(0,a-pr)))))
            c=x[int(max(0,a-.015)*SR):int((b+.02)*SR)].copy();f=min(200,len(c)//4);c[:f]*=np.linspace(0,1,f);c[-f:]*=np.linspace(1,0,f);bg.append(c);pr=b
        y=np.concatenate([np.zeros(240)]+bg+[np.zeros(960)]);v=y[abs(y)>.01];g=.125*{'sedih':.85,'marah':1.12,'hoam':.7}.get(r,1)/np.sqrt((v**2).mean());y=y*g;y=np.where(abs(y)>.7,np.sign(y)*(.7+.25*np.tanh((abs(y)-.7)/.25)),y)
        m=subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=(np.clip(y,-1,1)*32767).astype(np.int16).tobytes(),capture_output=True).stdout
        o.append((t['id'],m,round(len(y)/24),R.index(r),h(s)))
    return n,o,buang
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);A={}
    with X(4) as e:
        for n,o,b in e.map(satu,sorted(os.path.basename(f)[:-4] for f in glob.glob(P.K+'wav/*.wav'))):
            print(n,len(o),'buang',b)
            for i,*z in o:A.setdefault(i,[]).append(z)
    K={}
    for i,L in A.items():
        p=0;K[i]=[]
        with open(OUT+i+'.mp3','wb') as f:
            for m,d,r,hh in L:f.write(m);K[i].append([p,len(m),d,r,hh]);p+=len(m)
    open('/home/user/pemancing-handal/js/suara-data.js','w').write('// Dibikin otomatis dari rekaman suara, jangan diedit manual. Tiap potongan: [letak byte, panjang byte, milidetik, rasa, sidik kalimat].\nexport const RASA_KLIP = '+json.dumps(R).replace('"',"'")+';\nexport const SIDIK = "'+hashlib.md5(b''.join(open(OUT+i+'.mp3','rb').read() for i in sorted(K))).hexdigest()[:8]+'";\nexport const KLIP = {\n'+''.join(f"  {i}: {json.dumps(v,separators=(',',':'))},\n" for i,v in K.items())+'};\n')
    print({i:len(v) for i,v in K.items()},sum(os.path.getsize(f) for f in glob.glob(OUT+'*'))/1e6,'MB',sum(d[2] for v in K.values() for d in v)/6e4,'menit')
