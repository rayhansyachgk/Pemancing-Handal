// kumpulin semua kalimat per orang -> baris.json
import fs from 'fs';
const R='/home/user/pemancing-handal/js/';
const D=await import(R+'data.js'), N=await import(R+'naskah.js');
const src=fs.readFileSync(R+'suara.js','utf8'), mk=fs.readFileSync(R+'muka.js','utf8'), so=fs.readFileSync(R+'sosial.js','utf8');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)); const u=fs.readFileSync(R+'util.js','utf8'); const hs=u.match(/export (?:const|function) hashStr[^\n]*/)[0].replace('export ','');
const blok=src.slice(src.indexOf('const KAMUS'),src.indexOf('// === BUNYI')).replace('export ','');
const kawago=new Function('NPC','G','clamp',hs+';'+blok+';return kawago')(D.NPC,{},clamp);
const rasa=new Function('return '+mk.match(/export function rasaTeks[\s\S]*?\n}/)[0].replace('export ',''))();
const ucap=t=>t.replace(/[¥\d.,]*\d/g,'goro').replace(/[A-Za-z]+/g,w=>{const k=kawago(w);return /^[A-Z]/.test(w)?k.replace(/^./,c=>c.toUpperCase()):k}).replace(/-/g,' ').replace(/\s+/g,' ').trim();
const O={}, add=(id,t)=>{ if(id==='*')id='aku'; (O[id]||=new Set()).add(t)};
const byN=Object.fromEntries(D.NPC.map(n=>[n.n,n.id]));
for(const s of D.STORY)for(const [w,t] of s.intro||[])add(byN[w]||w,t);
for(const n of D.NPC)for(const t of [...n.talk||[],...n.story||[]])add(n.id,t);
for(const S of [N.FESTIVAL,N.MINGGUAN])for(const k in S)for(const [w,t] of S[k].l)add(w,t);
const nk=fs.readFileSync(R+'naskah.js','utf8');
for(const [,r,s,,q] of nk.matchAll(/ r: '([^']+)', s: '([^']+)', menang: '([^']+)', aku: '([^']+)'/g)){add('ren',r);add('aku',s);add('aku',q)}
add('ren','Nggak ada penonton, nggak ada alasan.');add('aku','Yang kalah beli takoyaki.');
const mal=so.match(/const CANDA = (\[\[.*?\]\]);/)[1]; for(const p of eval(mal))for(const t of p)add('aku',t);
const c={};for(const k in O)c[k]=[O[k].size,[...O[k]].join('').length];console.log(c);
fs.writeFileSync('/tmp/suara/baris.json',JSON.stringify(Object.fromEntries(Object.entries(O).map(([k,s])=>[k,[...s].map(t=>({t,u:ucap(t),r:rasa(t)}))])),null,1));
for(const k of ['nenek','ren'])console.log(O[k]&&[...O[k]].slice(0,4).map(t=>t+' => '+ucap(t)).join('\n'));
// === kalimat umum + permintaan per dua suara ===
const S=JSON.parse(fs.readFileSync('/tmp/suara/baris.json'));
const pakai=(id,L)=>{S[id]||=[];for(const t of L)if(!S[id].some(q=>q.t===t))S[id].push({t,u:ucap(t),r:rasa(t)})};
const lepas=(d,s)=>{pakai(d,(S[s]||[]).map(q=>q.t));delete S[s]};
lepas('drsagara','guru');lepas('pasarkota','pedagang');lepas('emi','panitia');lepas('hana','juri');lepas('warung','penjaga');
const ambil=(n,k)=>{const m=nk.match(new RegExp('const '+n+' = (\\{[\\s\\S]*?\\n?\\});'));return Object.values(eval('('+m[1]+')'))};
const T=ambil('TEMPAT'),Y=ambil('TIPE'),P=ambil('PIALA');
pakai('aki',[...T.slice(0,3),...Y,P[0].a,P[0].menang]);pakai('nat',[T[3],T[5],...Y,...P.slice(1).flatMap(p=>[p.a,p.menang])]);
pakai('aku',['Kita lihat di timbangan.','Oke, ayo mulai.','Ikannya yang kerja, aku cuma narik!','Malam ini makan enak!','Tangan pegel, hati senang!','Belum hari ini. Tapi aku tahu salahnya di mana.','Oke. Besok lempar lebih jauh.','Podium! Lain kali naik satu tingkat lagi.','Besok lagi.']);
const U={sapa:['Pagi!','Malam, Kak!','Halo, Nak!','Permisi, ya.','Sampai nanti!','Makasih, ya!','Hati-hati di jalan.','Oh, siang! Mau mancing, ya?'],senang:['Hai! Cerah banget mukamu.','Senang ketemu kamu!','Semoga dapat ikan gede hari ini!'],ketawa:['Hahaha! Bisa aja kamu!','Hahaha! Lagi, lagi!'],marah:['Hmph.','Aku lagi kesal. Kalau mau bercanda, cari orang lain.','Berani-berani kamu! Pergi sana!'],sedih:['Maaf, aku capek banget. Ngobrol sebentar aja, ya.','Hoaaam... malam.'],kagum:['Wah! Astaga, beneran?','Waduh!']};
const O2=[...so.match(/const OBROL = (\[.*?\]);/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
Object.keys(S).concat('begal').forEach((id,i)=>{const g=(k,n)=>Array.from({length:n},(_,j)=>U[k][(i+j*3)%U[k].length]);
 pakai(id,[...g('sapa',2),...g('senang',1),...g('ketawa',1),...g('marah',1+(id==='broto'||id==='begal')),...g('sedih',1),...g('kagum',1),...(S[id]?.length>9?[]:[O2[i%12],O2[(i+5)%12]])])});
const bj=fs.readFileSync(R+'begal.js','utf8');console.log('BEGAL',[...bj.matchAll(/'([A-Z][^']{8,90}[.!?])'/g)].map(m=>m[1]));
S.aku_f=S.aku;S.aku_m=S.aku;delete S.aku;
const all=Object.values(S).flat().map(q=>q.u).join(' ').toLowerCase();console.log('kasar?',all.match(/\b\w*(kontol|memek|anjing|babi|ngentot|tai|tetek|pepek|nigg|jembut|puki|coli|kafir)\w*/g));
console.log(Object.entries(S).map(([k,v])=>k+':'+v.length+'/'+v.map(q=>q.u).join('').length).join(' '),Object.values(S).flat().map(q=>q.u).join('').length);
fs.writeFileSync('/tmp/suara/baris.json',JSON.stringify(S,null,1));
pakai('begal',['Eits, berhenti dulu! Jalan ini ada pajaknya.','Stop, stop! Razia ikan malam!','Mau ke mana, Bos? Bagi-bagi dulu sini.','Nah, ketangkep! Tebusannya jadi dobel.','Mantap! Makan malam aman. Hati-hati di jalan, ya!','Makasih, Bos! Buat beli mi, sumpah.','HEH! Orang lagi kerja malah dibecandain!','WOI! Jangan lari!','Lari yang jauh!','Ikannya aja, ikannya!','Woi, capek, nih!']);
fs.writeFileSync('/tmp/suara/baris.json',JSON.stringify(S,null,1));
// === yang diucapin: bahasa Jepang dari jepang.json (kuncinya kalimat Indonesia) ===
const JP=JSON.parse(fs.readFileSync(new URL('./jepang.json',import.meta.url))),belum=new Set();
for(const L of Object.values(S))for(const q of L){if(JP[q.t])q.u=JP[q.t];else belum.add(q.t)}
if(belum.size){console.log('BELUM DITERJEMAHIN',[...belum]);process.exitCode=1}
fs.writeFileSync('/tmp/suara/baris.json',JSON.stringify(S,null,1));
