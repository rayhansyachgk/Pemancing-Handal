import json,sys,base64,subprocess,os
K='/tmp/suara/';S=json.load(open(K+'baris.json'))
V=dict(ibu='Sulafat',nenek='Gacrux',kinoko='Vindemiatrix',mika='Laomedeia',budi='Callirrhoe',yuki='Despina',hana='Achernar',rin='Erinome',emi='Autonoe',agen='Pulcherrima',nat='Kore',umi='Zephyr',aku_f='Aoede',doni='Leda',kapten='Algenib',warung='Enceladus',kenji='Charon',broto='Alnilam',taro='Iapetus',tani='Achird',drsagara='Sadaltager',leo='Zubenelgenubi',dealer='Rasalgethi',pasarkota='Fenrir',jiro='Umbriel',aki='Sadachbia',ren='Orus',aku_m='Puck',begal='Algieba')
W=dict(ibu='warm, tender, motherly',nenek='gentle, slow, a little shaky, wise',kinoko='slow, dry, a little grumpy but kind',mika='bubbly, quick, chatty',budi='loud and friendly market seller',yuki='stylish, playful, sweet',hana='soft, dreamy, calm',rin='cool, brisk, confident',emi='energetic, practical, cheerful',agen='polished, eager saleswoman',nat='clear, professional, bright announcer',umi='bold, brisk, bossy but warm',aku_f='youthful, sincere, lively',doni='very excited little kid, high pitched, breathless',kapten='deep, slow, gruff',warung='slow, breathy, wry old man',kenji='low, slow, mysterious',broto='grumpy, harsh, barking',taro='steady, warm, patient',tani='relaxed, jolly farmer',drsagara='precise, proud, nerdy',leo='flamboyant, dramatic',dealer='smooth, charming salesman',pasarkota='loud, fast, rowdy market seller',jiro='laid-back, joking',aki='enthusiastic, loud announcer, cheerful',ren='cocky, cool, teasing',aku_m='youthful, sincere, lively',begal='sneaky, comical street thug')
E=dict(ketawa='laughing out loud',sedih='tired and sad, low energy',marah='angry, raised voice',kagum='amazed and surprised',ragu='curious, questioning',sumringah='happy and excited',senyum='relaxed, friendly')
# kuncinya disimpan sebagai Network secret di setelan environment, jadi di sini cukup kunci pura-pura
KUNCI=open(K+'.kunci').read().strip() if os.path.exists(K+'.kunci') else 'AIza'+'0'*35
def minta(nama,pas,model='gemini-3.8-flash-tts'):
    # pas: daftar [(id, nomor kalimat)] dipakai dua suara bergantian
    ids=list(dict.fromkeys(i for i,_ in pas));parts=[]
    for i,n in pas:
        q=S[i][n];t=q['u']
        if q['r']=='ketawa':t='<laugh> '+t
        parts.append(dict(text=t+' <long pause>',speech_metadata=dict(speaker=i,style='natural native Japanese, '+W[i]+'; '+E[q['r']])))
    b=dict(contents=[dict(parts=parts)],generationConfig=dict(responseModalities=['AUDIO'],speechConfig=dict(multiSpeakerVoiceConfig=dict(speakerVoiceConfigs=[dict(speaker=i,voiceConfig=dict(prebuiltVoiceConfig=dict(voiceName=V[i]))) for i in ids]))))
    json.dump(b,open(K+nama+'.b.json','w'))
    c=subprocess.run(['curl','-sS','-m','580','-o',K+nama+'.r.json','-w','%{http_code}','-X','POST','-H','x-goog-api-key: '+KUNCI,'-H','Content-Type: application/json','-d','@'+K+nama+'.b.json',f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'],capture_output=True,text=True).stdout
    d=json.load(open(K+nama+'.r.json'))
    if c!='200':print(nama,c,json.dumps(d)[:900]);return False
    C=d['candidates'][0];p=C['content']['parts'];w=b''.join(base64.b64decode(x['inlineData']['data']) for x in p if 'inlineData' in x)
    open(K+f'wav/{nama}.wav','wb').write(w);json.dump(pas,open(K+f'wav/{nama}.json','w'))
    print(nama,'ok',C.get('finishReason'),len(p),len(w)/48000,'dtk',d['usageMetadata'].get('candidatesTokenCount'));return True
def selang(A,B):
    o=[];A=list(A);B=list(B);n,m=len(A),len(B);i=j=0
    while i<n or j<m:
        if j>=m or (i<n and i/n<=j/m):o.append(A[i]);i+=1
        else:o.append(B[j]);j+=1
    return o
def L(i,a=0,b=None):return [(i,n) for n in range(len(S[i]))][a:b]
DAFTAR={'nat1-aki':(L('nat',0,17),L('aki')),'nat2-broto':(L('nat',17),L('broto')),'ibu-ren':(L('ibu'),L('ren')),'nenek-kapten':(L('nenek'),L('kapten')),'doni-begal':(L('doni'),L('begal')),'umi-tani':(L('umi'),L('tani')),'hana-jiro':(L('hana'),L('jiro')),'mika-taro':(L('mika'),L('taro')),'budi-kenji':(L('budi'),L('kenji')),'yuki-warung':(L('yuki'),L('warung')),'rin-drsagara':(L('rin'),L('drsagara')),'emi-leo':(L('emi'),L('leo')),'kinoko-pasarkota':(L('kinoko'),L('pasarkota')),'aku1':(L('aku_f',0,38),L('aku_m',0,38)),'aku2':(L('aku_f',38),L('aku_m',38)),'agen-dealer':(L('agen'),L('dealer'))}
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor as T
    N=[n for n in (sys.argv[1:] or DAFTAR) if not os.path.exists(K+f'wav/{n}.wav')]
    with T(3) as t:list(t.map(lambda n:minta(n,selang(*DAFTAR[n]),os.environ.get('MODEL','gemini-3.8-flash-tts')),N))
