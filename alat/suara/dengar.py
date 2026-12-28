import json,sys,base64,subprocess,os
K='/tmp/suara/';S=json.load(open(K+'baris.json'));M=sys.argv[1]
KUNCI=open(K+'.kunci').read().strip() if os.path.exists(K+'.kunci') else 'AIza'+'0'*35
def f(n):
    subprocess.run(['ffmpeg','-v','error','-y','-i',K+f'wav/{n}.wav','-b:a','48k',K+f'{n}.mp3']);T=json.load(open(K+f'wav/{n}.json'))
    d='\n'.join(f"{j}. [{i}] {S[i][k]['u']}" for j,(i,k) in enumerate(T))
    p="Two speakers read a script in Japanese. Below is the numbered script. Listen and give, for every script line, when it is actually spoken. If a line was skipped, use null. If extra speech occurs that is not in the script, do not include it in any line. Return JSON: a list of [line number, start, end] with times as strings in the form M:SS.ss counted from the beginning of the audio (for example '1:07.35'), for all lines.\n\n"+d
    b=dict(contents=[dict(parts=[dict(inlineData=dict(mimeType='audio/mp3',data=base64.b64encode(open(K+n+'.mp3','rb').read()).decode())),dict(text=p)])],generationConfig=dict(responseMimeType='application/json',temperature=0))
    json.dump(b,open(K+n+'.t.json','w'));r=subprocess.run(['curl','-sS','-m','280','-X','POST','-H','x-goog-api-key: '+KUNCI,'-H','Content-Type: application/json','-d','@'+K+n+'.t.json',f'https://generativelanguage.googleapis.com/v1beta/models/{M}:generateContent'],capture_output=True,text=True).stdout;d=json.loads(r)
    if 'candidates' not in d:print(n,r[:700]);return
    t=''.join(x.get('text','') for x in d['candidates'][0]['content']['parts']);open(K+n+'.w.json','w').write(t);print(n,'ok',len(json.loads(t)),d['usageMetadata']['totalTokenCount'])
from concurrent.futures import ThreadPoolExecutor as T
with T(5) as t:list(t.map(f,sys.argv[2:]))
