// Naskah semua cut scene. Kalimat ceritanya tetap di STORY (js/data.js), di sini cuma tempat, pemain, gerakan, dan kameranya.
// Pemain: [siapa, x, z, gerak, { dari: [x, z], hadap }]. x ke samping, z ke arah kamera, meter.
// g: per kalimat [kamera, gerakan]. akhir: [kamera, { siapa: gerakan }, detik, efek].
const L = (g, skin, hair, hc, top, topC, bottom, o = {}) => ({ g, skin, hair, hc, top, topC, bottom, hat: 'tidak', shoes: 'sneaker', ...o });
export const TOKOH = {
  guru: { n: 'Pak Guru Hide', look: L('m', '#fdbda0', 'belah', '#4a2a1a', 'jas', '#5a7a52', 'slim', { age: .5 }) },
  panitia: { n: 'Panitia', look: L('f', '#e8a07a', 'ponytail', '#1d1614', 'rompi', '#2f8fc8', 'jeans') },
  juri: { n: 'Juri Hana', look: L('f', '#ffd2c0', 'bun', '#8a4722', 'jas', '#c8486a', 'slim') },
  penjaga: { n: 'Penjaga lentera', look: L('m', '#e8a07a', 'pendek', '#d8d6d2', 'happi', '#7a5ab8', 'slim', { age: .9 }) },
  pedagang: { n: 'Pedagang keliling', look: L('m', '#bd7850', 'cepak', '#1d1614', 'happi', '#e0391f', 'pendek') },
  radio: { n: 'Radio panitia', look: L('m', '#fdbda0', 'pendek', '#1d1614', 'jas', '#1f4f9e', 'slim') },
};
const pagi = 7.5, sore = 17.2, malam = 20;

export const CERITA = [
  // Bab 1
  { at: 'rumah', j: 6.6, buka: 'langit', o: [['ibu', -.65, 0], ['aku', .65, 0]], g: [['dekat', 'sad'], ['bahu', 'talk'], ['dua', 'wave']], b: [['joran', 'aku', 0, { id: 'bambu' }]], akhir: ['punggung', { ibu: 'wave' }, 2] },
  { at: 'kali', j: 9, lihat: 'air', buka: 'kaki', o: [['aku', 0, 0, 'show']], b: [['ikan', 'aku', 0, { id: 'ayu', w: .4 }]], g: [['dekat', 'show']], akhir: ['rendah', { aku: 'show' }, 1.8] },
  { at: 'pasar', j: 11, buka: 'geser', o: [['budi', -.6, 0], ['aku', .6, 0]], g: [['bahu', 'clap']], akhir: ['dua', { aku: 'bow', budi: 'wave' }, 2] },
  // Bab 2
  { at: 'rumah', j: 18.4, buka: 'putar', R: 16, o: [['ibu', -.95, -.1, 'eat'], ['aku', .95, -.1, 'eat']], b: [['meja', 0, .1]], g: [['dekat', 'talk'], ['dua', 'talk']], akhir: ['wajah', { aku: 'idle' }, 1.6] },
  { at: 'lomba', j: 10, buka: 'crane', o: [['aki', -1, .1], ['aku', .25, -.2], ['ren', 1.55, .25, 'silang', { dari: [4.6, 1.2] }]], b: [['poster', -2, -.7, { ry: .35 }]], g: [['lebar', 'cheer'], ['rendah', 'silang'], ['wajah', 'idle']], akhir: ['punggung', { ren: 'tawa' }, 1.6] },
  { at: 'lomba', j: 6.4, buka: 'ikut', dur: 3.4, o: [['aku', 0, 0, 'idle', { dari: [0, 4.5] }]], b: [['joran', 'aku', 0, { id: 'bambu' }]], g: [['wajah', 'charge']], akhir: ['rendah', { aku: 'cheer' }, 1.6] },
  // Bab 3
  { at: 'lomba', j: 16.5, buka: 'orbit', o: [['aki', -1.1, 0, 'cheer'], ['aku', 0, -.2, 'show'], ['ren', 1.25, .2, 'silang']], b: [['piala', 'aku', 0, { c: '#e6b422' }]], fx: 'confetti', g: [['dua', 'cheer'], ['bahu', 'silang']], akhir: ['wajah', { aku: 'idle' }, 1.6] },
  { at: 'pancing', j: 13, buka: 'kaki', o: [['aku', .65, 0], ['taro', -.65, 0]], b: [['joran', 'aku', 0, { id: 'kampung' }]], g: [['dua', 'talk']], akhir: ['rendah', { aku: 'cheer' }, 1.8] },
  { at: 'perahu', j: 8.2, lihat: 'air', buka: 'jauh', o: [['kenji', -.6, 0], ['aku', .6, 0]], g: [['sisi', 'talk']], akhir: ['punggung', { aku: 'bow' }, 2.2] },
  // Bab 4
  { at: 'bus', j: 8.4, buka: 'geser', o: [['nenek', -.62, 0], ['aku', .62, 0]], b: [['nasi', 'nenek'], ['koper', 1.35, .15]], g: [['dekat', 'talk'], ['bahu', 'show']], akhir: ['dua', { aku: 'bow', nenek: 'wave' }, 2.2, 'hati'] },
  { at: 'bus2', j: 12, buka: 'langit', dur: 4, o: [['aku', 0, 0, 'idle', { dari: [-1.5, -4] }]], b: [['koper', .75, .1]], g: [['rendah', 'idle']], akhir: ['putar', { aku: 'wave' }, 2.4] },
  { at: 'lomba2', j: 15, buka: 'crane', o: [['nat', -.65, 0], ['aku', .65, 0]], b: [['buku', 'nat']], g: [['sisi', 'work'], ['bahu', 'talk']], akhir: ['wajah', { aku: 'charge' }, 1.6] },
  // Bab 5
  { at: 'kanal', j: 21, lihat: 'air', buka: 'orbit', m: 'kota_malam', o: [['ren', -.75, 0, 'idle'], ['aku', .75, 0]], g: [['punggung', 'talk']], akhir: ['dua', { ren: 'tawa', aku: 'tawa' }, 2] },
  { at: 'agen', j: 11, buka: 'putar', o: [['agen', -.65, 0], ['aku', .65, 0]], b: [['kunci', 'agen']], g: [['dekat', 'show']], akhir: ['rendah', { aku: 'cheer', agen: 'clap' }, 2, 'confetti'] },
  // Bab 6
  { at: 'perahu2', j: 6.8, lihat: 'air', buka: 'jauh', m: 'laut', o: [['kapten', -.7, 0, 'silang'], ['aku', .7, 0]], g: [['rendah', 'silang']], akhir: ['punggung', { kapten: 'idle' }, 2.2] },
  { at: 'dermaga', j: 5.6, lihat: 'air', buka: 'ikut', m: 'laut', o: [['kapten', -.6, 0, 'idle', { dari: [-.6, 4.6] }], ['aku', .6, 0, 'idle', { dari: [.6, 4.8] }]], g: [['punggung', 'talk']], akhir: ['sisi', { aku: 'charge' }, 1.8] },
  // Bab 7
  { at: 'lomba2', j: 18, buka: 'atas', dur: 3.6, o: [['nat', -1, 0], ['aku', .1, -.25], ['ren', 1.3, .15, 'silang']], b: [['undangan', 'nat']], g: [['dekat', 'show'], ['wajah', 'silang']], akhir: ['lebar', { aku: 'cheer', ren: 'tawa', nat: 'clap' }, 2] },
  // Bab 8
  { at: 'lomba2', j: 19.5, buka: 'geser', m: 'kota_malam', o: [['aku', 0, 0]], b: [['telepon', 'aku']], g: [['wajah', 'idle']], akhir: ['jauh', { aku: 'bow' }, 2.4] },
  { at: 'bangku', j: 17.6, lihat: 'air', buka: 'jauh', dur: 4.6, m: 'gloomy_malam', o: [['nenek', -.62, 0], ['aku', .62, 0]], b: [['buku', 'nenek']], g: [['sisi', 'sad'], ['bahu', 'talk']], akhir: ['punggung', { aku: 'bow' }, 2.6, 'hati'] },
  // Bab 9
  { at: 'lomba', j: 19, buka: 'crane', dur: 4.6, fx: 'kembang', o: [['ibu', -1.5, .1, 'clap'], ['aku', -.3, -.25, 'show'], ['ren', .85, .15, 'silang'], ['nenek', 1.9, -.2, 'clap']], b: [['piala', 'aku', 0, { c: '#ffd04a' }]], g: [['dekat', 'talk'], ['rendah', 'silang'], ['wajah', 'show']], akhir: ['putar', { aku: 'cheer', ibu: 'clap', nenek: 'clap', ren: 'clap' }, 3, 'confetti'] },
  // Bab 10
  { at: 'kali', j: 8, lihat: 'air', buka: 'langit', dur: 4.4, o: [['aku', -.6, 0], ['ibu', .7, .1, 'idle', { dari: [3.6, 2.4] }]], g: [['punggung', 'idle'], ['dua', 'talk']], akhir: ['sisi', { aku: 'tawa' }, 1.8] },
  { at: 'rumahdoni', j: 9.5, buka: 'kaki', o: [['doni', -.6, 0, 'jump'], ['aku', .6, 0]], b: [['joran', 'doni', 0, { id: 'bambu' }]], g: [['rendah', 'cheer'], ['bahu', 'talk']], akhir: ['dua', { doni: 'jump' }, 1.8] },
  { at: 'kali', j: 16.8, lihat: 'air', buka: 'geser', o: [['doni', -.65, 0, 'sad'], ['aku', .65, 0]], g: [['dekat', 'sad'], ['dua', 'tawa']], akhir: ['rendah', { doni: 'cheer', aku: 'clap' }, 1.8] },
  // Bab 11
  { at: 'taman', j: 10, buka: 'putar', dur: 4.2, o: [['doni', -.9, 0, 'idle', { dari: [-4.4, 1.5] }], ['aku', .6, 0]], b: [['telepon', 'doni']], g: [['dekat', 'talk'], ['wajah', 'tawa']], akhir: ['lebar', { doni: 'wave' }, 1.8] },
  { at: 'resto', j: 18.5, buka: 'jauh', m: 'kota_malam', o: [['umi', -.75, 0, 'silang'], ['aku', .75, 0]], g: [['rendah', 'silang'], ['bahu', 'marah']], akhir: ['wajah', { aku: 'kaget' }, 1.6] },
  // Bab 12
  { at: 'resto', j: 21.5, buka: 'orbit', dur: 4.2, m: 'kota_malam', o: [['umi', -1.05, 0, 'idle'], ['aku', 1.05, 0, 'eat']], b: [['meja', 0, .05]], g: [['dekat', 'tawa'], ['dua', 'talk']], akhir: ['putar', { aku: 'idle' }, 2.2] },
  { at: 'danau', j: 6.2, lihat: 'air', buka: 'kaki', o: [['aku', -.35, -.1, 'crouch']], b: [['jangkar', .6, .15, { ry: .5 }], ['peti', 1.55, -.45, { ry: -.4 }]], g: [['wajah', 'idle']], akhir: ['atas', { aku: 'show' }, 2.2] },
  { at: 'bangku', j: 16.4, lihat: 'air', buka: 'geser', dur: 3.6, o: [['nenek', -.8, 0], ['aku', .8, 0]], b: [['jangkar', 0, .3]], g: [['wajah', 'sad'], ['sisi', 'talk']], akhir: ['dua', { nenek: 'pray', aku: 'bow' }, 2.4] },
  // Bab 13
  { at: 'dermaga', j: 18.2, lihat: 'air', buka: 'jauh', dur: 4.8, m: 'laut', o: [['kapten', -.65, 0], ['aku', .65, 0]], g: [['bahu', 'talk'], ['sisi', 'sad'], ['punggung', 'talk']], akhir: ['rendah', { kapten: 'bow', aku: 'bow' }, 2.4] },
  { at: 'perahu2', j: 17.4, lihat: 'air', buka: 'orbit', dur: 4, m: 'laut', o: [['aku', .7, 0, 'pray'], ['kapten', -.7, .1, 'idle', { dari: [-4.4, 1.6] }]], b: [['buku', 'kapten']], g: [['sisi', 'pray'], ['bahu', 'show']], akhir: ['punggung', { aku: 'charge' }, 2] },
  // Bab 14
  { at: 'lomba', j: 15.5, buka: 'atas', o: [['aki', -.9, .2], ['aku', .3, 0], ['ren', 3.2, -2.6, 'silang', { hadap: 2.4 }]], g: [['dua', 'talk']], akhir: ['ikut', { ren: 'silang' }, 2] },
  { at: 'jembatan', j: 17.8, lihat: 'air', buka: 'langit', dur: 4, m: 'semi_malam', o: [['ren', -.65, 0], ['aku', .65, 0]], g: [['sisi', 'sad'], ['wajah', 'silang']], akhir: ['dua', { ren: 'charge', aku: 'charge' }, 2.2] },
  // Bab 15
  { at: 'pantai', j: 16.6, lihat: 'air', buka: 'geser', dur: 4, o: [['ren', -1.35, .1], ['aku', 0, -.15], ['hana', 1.45, .1]], b: [['lukisan', 2.6, -.5, { ry: -.45 }], ['sampah', -2.3, -.7]], g: [['dekat', 'bow'], ['bahu', 'talk']], akhir: ['lebar', { ren: 'wave', hana: 'clap', aku: 'cheer' }, 2.2] },
  { at: 'dermaga', j: 20.5, lihat: 'air', buka: 'crane', dur: 4.4, m: 'kota_malam', o: [['nat', -.65, 0], ['aku', .65, 0]], b: [['undangan', 'nat']], g: [['rendah', 'show'], ['bahu', 'tawa']], akhir: ['jauh', { aku: 'charge' }, 2.4] },
  // Bab 16
  { at: 'bus', j: 8, buka: 'orbit', dur: 4.4, o: [['ren', -1.45, .1], ['aku', 0, -.2], ['doni', 1.35, .15, 'jump']], b: [['koper', -2.1, .1], ['joran', 'doni', 0, { id: 'bambu' }]], g: [['wajah', 'tawa'], ['rendah', 'cheer'], ['dua', 'tawa']], akhir: ['punggung', { ren: 'wave', doni: 'wave' }, 2.4] },
  { at: 'kali', j: 17.4, lihat: 'air', buka: 'geser', dur: 4, m: 'semi_sore', o: [['doni', -.95, .1, 'show'], ['aku', .2, -.2], ['nenek', 1.5, .05, 'clap']], b: [['ikan', 'doni', 0, { id: 'ayu', w: .4 }]], g: [['dekat', 'show'], ['bahu', 'tawa'], ['sisi', 'talk']], akhir: ['putar', { doni: 'show', aku: 'clap', nenek: 'clap' }, 4, 'hati'] },
];

export const FESTIVAL = {
  hanami: { n: 'Hanami', mulai: 9, at: 'kuil', j: 11, buka: 'langit', dur: 4.4, fest: ['mats', 'lamp1'], o: [['nenek', -1.3, .1, 'eat'], ['ibu', -.1, -.25, 'eat'], ['aku', 1.2, .1]], b: [['meja', .5, .6]], l: [['nenek', 'Bunganya mekar cuma beberapa hari. Makanya semua orang berhenti kerja buat lihat.', 'dekat'], ['ibu', 'Dulu kamu ketiduran di tikar ini. Mulutnya penuh nasi.', 'bahu', 'tawa'], ['aku', 'Ibu, jangan keras-keras!', 'wajah', 'kaget']], akhir: ['lebar', { nenek: 'tawa', ibu: 'tawa', aku: 'eat' }, 2.4, 'hati'] },
  tanabata: { n: 'Tanabata', mulai: 9, at: [-413, 24], R: 10, j: 19.2, buka: 'kaki', dur: 4, fest: ['tana', 'lamp1', 'stalls'], o: [['hana', -.7, 0], ['aku', .7, 0]], b: [['undangan', 'hana']], l: [['hana', 'Tulis satu harapan, terus gantung di bambu. Jangan bilang siapa-siapa isinya.', 'bahu', 'show'], ['aku', 'Kalau harapannya soal ikan boleh?', 'dekat'], ['hana', 'Tahun lalu setengah kampung nulis soal ikan.', 'wajah', 'tawa']], akhir: ['punggung', { aku: 'pray', hana: 'pray' }, 2.8] },
  hanabi: { n: 'Festival Kembang Api', mulai: 18.5, at: 'danau', lihat: 'air', j: 20, buka: 'jauh', dur: 5, fx: 'kembang', o: [['doni', -1.2, .1, 'jump'], ['aku', 0, -.15], ['mika', 1.2, .1, 'clap']], l: [['doni', 'Yang itu bentuknya kayak ikan mas! Kak, lihat, lihat!', 'punggung', 'jump'], ['mika', 'Suaranya sampai ke dada, ya.', 'sisi', 'clap'], ['aku', 'Ikannya pasti pada bangun semua.', 'dekat', 'tawa']], akhir: ['lebar', { doni: 'cheer', aku: 'cheer', mika: 'cheer' }, 3.6, 'kembang'] },
  tsukimi: { n: 'Tsukimi', mulai: 17.5, at: 'bangku', lihat: 'air', j: 20.6, buka: 'putar', dur: 4.6, m: 'gloomy_malam', fest: ['lamp1'], o: [['nenek', -1, 0, 'pray'], ['aku', 1, 0, 'eat']], b: [['dango', 0, .15]], l: [['nenek', 'Kakekmu bilang, ikan tua naik ke permukaan buat lihat bulan.', 'sisi'], ['aku', 'Itu beneran, Nek?', 'dekat'], ['nenek', 'Coba aja malam ini. Bawa umpan yang bagus.', 'wajah', 'talk']], akhir: ['punggung', { aku: 'pray', nenek: 'pray' }, 3] },
  tahunbaru: { n: 'Tahun Baru', mulai: 8, at: 'kuil', j: 19, buka: 'crane', dur: 4.8, fx: 'kembang', fest: ['lamp1', 'stalls'], o: [['ibu', -1.5, .1, 'clap'], ['nenek', -.4, -.2], ['aku', .75, 0], ['doni', 1.75, .2, 'jump']], b: [['amplop', 'nenek']], l: [['nenek', 'Selamat tahun baru. Ini amplopnya, jangan habis buat umpan semua.', 'bahu', 'show'], ['aku', 'Makasih, Nek! Setengahnya aja, janji.', 'dekat', 'bow'], ['ibu', 'Semoga tahun ini airnya baik sama kita semua.', 'dua', 'pray']], akhir: ['lebar', { ibu: 'cheer', nenek: 'clap', aku: 'cheer', doni: 'jump' }, 3.2, 'confetti'] },
};

export const MINGGUAN = {
  kelas: { buka: 'geser', o: [['guru', -.8, 0, 'work'], ['aku', .6, 0], ['doni', 1.6, .2]], b: [['papan', -2.1, -.5, { ry: .3 }]], l: [['guru', 'Buka bukunya! Hari ini kita belajar kenapa ikan suka bohong.', 'rendah', 'talk'], ['doni', 'Pak, ikan nggak bisa ngomong!', 'dekat', 'jump'], ['guru', 'Nah, itu dia masalahnya.', 'wajah', 'silang']], akhir: ['lebar', { doni: 'tawa', aku: 'tawa' }, 1.8] },
  kaget: { buka: 'ikut', dur: 3.4, o: [['aku', .6, 0, 'idle', { dari: [.8, 4.4] }], ['pedagang', -.8, -.2, 'clap']], l: [['pedagang', 'Setengah harga! Setengah harga! Kagetnya di harga, bukan di barang!', 'rendah', 'cheer'], ['aku', 'Kemarin di sini kosong, sekarang rame banget.', 'bahu']], akhir: ['putar', { pedagang: 'wave' }, 2] },
  pantai: { buka: 'jauh', dur: 4, o: [['panitia', -1, 0], ['hana', .1, -.25], ['aku', 1.2, .1]], b: [['sampah', -1.9, .1], ['sampah', 2.1, -.3]], l: [['panitia', 'Satu orang delapan sampah. Kalau semua ikut, siang sudah bersih.', 'dekat', 'talk'], ['hana', 'Penyu juga bakal bilang makasih.', 'sisi', 'tawa'], ['aku', 'Oke, aku mulai dari ujung sana!', 'rendah', 'cheer']], akhir: ['punggung', { aku: 'work' }, 1.8] },
  kuliner: { buka: 'atas', o: [['umi', -1.1, 0, 'silang'], ['juri', 0, -.25, 'eat'], ['aku', 1.15, .05]], b: [['meja', 0, .7]], l: [['juri', 'Aturannya gampang. Kalau aku diam, berarti enak.', 'dekat', 'eat'], ['umi', 'Kalau aku yang diam, berarti kamu dalam masalah.', 'rendah', 'silang'], ['aku', 'Tiba-tiba aku lupa resepnya.', 'wajah', 'kaget']], akhir: ['dua', { juri: 'tawa', umi: 'tawa' }, 1.8] },
  lentera: { buka: 'putar', dur: 4.6, fx: 'lentera', m: 'semi_malam', o: [['penjaga', -.7, 0], ['aku', .7, 0]], b: [['lentera', 'aku']], l: [['penjaga', 'Tiap lentera bawa satu nama. Air yang nganterin.', 'sisi', 'talk'], ['aku', 'Yang ini buat Kakek.', 'dekat', 'show']], akhir: ['punggung', { aku: 'pray', penjaga: 'bow' }, 3.2] },
  malam: { buka: 'langit', dur: 4, m: 'pasar', o: [['doni', -1.1, .1, 'jump'], ['aku', 0, -.1], ['mika', 1.1, .1, 'eat']], l: [['doni', 'Takoyaki dulu, terus ciduk ikan, terus takoyaki lagi!', 'rendah', 'jump'], ['mika', 'Itu bukan rencana, itu lapar.', 'dekat', 'tawa'], ['aku', 'Ayo. Aku yang bayar. Yang pertama aja, ya.', 'bahu', 'talk']], akhir: ['lebar', { doni: 'cheer', mika: 'cheer', aku: 'tawa' }, 2.2] },
  pameran: { buka: 'crane', dur: 4, o: [['nat', -.9, 0], ['aku', .5, 0], ['leo', 1.6, .15, 'silang']], b: [['mik', 'nat']], l: [['nat', 'Selamat datang di Pameran Ikan Minato! Enam peserta, satu piala.', 'rendah', 'show'], ['leo', 'Ikanku semalam dimandiin pakai air mineral.', 'dekat', 'silang'], ['aku', 'Ikanku mandi di laut. Lebih luas.', 'wajah', 'tawa']], akhir: ['orbit', { nat: 'clap' }, 2, 'confetti'] },
  pamerdesa: { buka: 'geser', o: [['tani', -1, 0, 'show'], ['aki', 0, -.25], ['aku', 1.1, .05]], b: [['ikan', 'tani', 0, { id: 'koi', w: 3 }]], l: [['tani', 'Lihat! Segini gedenya! Hampir seberat labuku!', 'rendah', 'show'], ['aki', 'Gondo, itu ikan yang sama kayak minggu lalu.', 'dekat', 'silang'], ['tani', 'Minggu lalu dia belum disisir.', 'wajah', 'show']], akhir: ['lebar', { aki: 'tawa', aku: 'tawa' }, 2] },
};

// === lomba === kalimat pembuka ikut piala atau tempatnya, kamera pembukanya beda tiap tempat
const KAM = { kali: ['ikut', 3.4], danau: ['orbit', 3.8], pantai: ['langit', 3.6], kanal: ['crane', 4], gunung: ['jauh', 4.2], dermaga: ['putar', 4], laut: ['crane', 4.4] };
const TEMPAT = {
  kali: 'Selamat datang di Kali Kampung! Airnya dangkal, gengsinya dalam!', danau: 'Danau Mizuumi lagi tenang. Pesertanya enggak!', pantai: 'Pantai Shirahama! Pasirnya masuk sepatu, ikannya masuk ember!', kanal: 'Kanal Kota malam ini milik para pemancing!', gunung: 'Danau Gunung! Yang kedinginan boleh lompat-lompat, tapi pelan!', dermaga: 'Dermaga Minato! Kapal minggir dulu, joran lewat!', laut: 'Semua perahu di posisi. Ini Laut Sagara. Jaga mesin, jaga senar!',
};
const TIPE = { banyak: 'Yang dihitung jumlah ikannya. Kecil pun jadi!', berat: 'Cuma satu ikan yang dihitung, yang paling berat. Pilih baik-baik!', total: 'Semua ikan ditimbang jadi satu. Jangan berhenti!', ragam: 'Yang dihitung jenisnya. Ikan yang sama cuma dihitung sekali!' };
const PIALA = {
  kampung: { judul: ['LOMBA KAMPUNG', 'Kawasemi'], a: 'Warga Kawasemi! Setahun sekali, kali kita jadi panggung!', r: 'Awas senar bambu lu putus, anak bambu.', s: 'Bambu itu lentur. Nggak gampang putus.', menang: 'Anak kampung sini! Pakai bambu! Yang bener aja!', aku: 'Bu, lihat, Bu!' },
  kota: { judul: ['MINATO CITY OPEN', 'Lampu kota'], a: 'Lampu dinyalakan. Selamat malam, Minato!', r: 'Gue latihan tiap malam di kanal ini. Lu tamu di sini.', s: 'Tamu yang lapar.', menang: 'Kawasemi! Nama itu balik lagi ke papan kami setelah puluhan tahun!', aku: 'Kakek pernah berdiri di sini.' },
  nasional: { judul: ['KEJUARAAN NASIONAL', 'Tiga tiket ke dunia'], a: 'Tiga orang akan mewakili negara. Sisanya pulang bawa cerita!', r: 'Akhirnya. Lu sama gue, nggak ada kebetulan lagi.', s: 'Dari dulu juga nggak ada.', menang: 'Tiket ke kejuaraan dunia, dan namanya dicetak emas!', aku: 'Tinggal satu lagi.' },
  dunia: { judul: ['WORLD ANGLER CHAMPIONSHIP', 'Laut lepas'], a: 'Penonton di seluruh dunia, inilah final di Laut Sagara!', r: 'Kalau lu jatuh, gue lewat. Kalau gue jatuh, lu jangan berhenti.', s: 'Kek, aku lanjutin, ya.', menang: 'Juara dunia baru! Dari kampung kecil bernama Kawasemi!', aku: 'Jawabannya bisa, Kek. Jawabannya bisa.' },
  samudra: { judul: ['SAMUDRA INVITATIONAL', 'Dua belas negara'], a: 'Dua belas negara, satu malam. Hadiahnya untuk menjaga laut!', r: 'Pesawat gue nunggu. Jangan lama-lama kalahnya.', s: 'Kopernya jangan ditaruh jauh-jauh.', menang: 'Samudra punya juara baru, dan laut punya penjaga baru!', aku: 'Ini buat airnya.' },
};
const LAWAN = ['Hari ini ikannya pilih gue, sih.', 'Sarapan gue tadi keberuntungan, dua piring.', 'Gue udah kenalan sama ikannya semalam.', 'Tenang, gue cuma mau juara satu.', 'Jangan lihatin joran gue, nanti minder.', 'Tangan gue gatal dari kemarin.', 'Kalau gue menang, traktir ya. Kalau kalah, traktir juga.'];
const JAWAB = ['Kita lihat di timbangan.', 'Senar gue yang jawab nanti.', 'Ikannya belum tanda tangan, tuh.', 'Oke, ayo mulai.', 'Semoga embernya muat.'];
const pilih = a => a[Math.floor(Math.random() * a.length)];
export function lombaBuka(c, o) {
  const P = PIALA[c.cup], [buka, dur] = KAM[c.venue] || KAM.kali, lw = o.lawan;
  if (c.duel) return { buka: 'orbit', dur: 2.8, skala: 1, judul: ['DUEL', 'Lawan Ren'], l: [['ren', 'Nggak ada penonton, nggak ada alasan.', 'wajah', 'silang'], ['aku', 'Yang kalah beli takoyaki.', 'rendah', 'charge']] };
  if (P) return { buka, dur: dur + .8, skala: 1.7, judul: P.judul, l: [[o.pembawa, P.a, 'rendah', 'cheer'], [o.pembawa, TIPE[c.type], 'dekat', 'talk'], ['ren', P.r, 'wajah'], ['aku', P.s, 'wajah']] };
  const l = [[o.pembawa, TEMPAT[c.venue], 'rendah', 'cheer']]; if (o.baru) l.push([o.pembawa, TIPE[c.type], 'dekat', 'talk']); l.push([lw, pilih(LAWAN), 'dekat'], ['aku', pilih(JAWAB), 'wajah']); return { buka, dur, skala: 1.7, judul: ['LOMBA', c.n], l: o.baru ? l : l.slice(0, 1).concat(l.slice(-2)) };
}
export function lombaTutup(c, o) {
  const P = PIALA[c.cup], aku = o.juara === 'aku', l = [], w = o.juara; if (c.duel) return { buka: 'orbit', dur: 2.2, l: aku ? [['ren', 'Oke. Yang ini punya lu.', 'dekat', 'silang'], ['aku', 'Takoyakinya dua porsi, ya.', 'wajah', 'cheer']] : [['ren', 'Masih jauh, bro. Tapi makin deket.', 'rendah', 'tawa'], ['aku', 'Besok lagi.', 'wajah', 'sad']] };
  l.push([o.pembawa, `Dan juaranya, ${o.nama}!`, 'rendah', 'cheer']);
  if (aku) l.push([o.pembawa, P ? P.menang : pilih(['Embernya sampai butuh dua orang buat ngangkat!', 'Wasitnya sampai nimbang dua kali!', 'Penontonnya nggak ada yang pulang duluan!']), 'dua', 'clap'], ['aku', P ? P.aku : pilih(['Ikannya yang kerja, aku cuma narik!', 'Malam ini makan enak!', 'Tangan pegel, hati senang!']), 'wajah', 'cheer']);
  else l.push([w, w === 'ren' ? pilih(['Catat tanggalnya. Hari ini punya gue.', 'Latihan lagi, gue tungguin.']) : pilih(['Makasih! Ini buat yang bangunin gue subuh-subuh.', 'Gue juga kaget, serius!']), 'dekat', 'cheer'], ['aku', o.rank <= 3 ? pilih(['Podium! Lain kali naik satu tingkat lagi.', 'Lumayan. Pialanya berat juga.']) : pilih(['Belum hari ini. Tapi aku tahu salahnya di mana.', 'Oke. Besok lempar lebih jauh.']), 'wajah', o.rank <= 3 ? 'clap' : 'sad']);
  return { buka: o.pembawa === 'radio' ? 'putar' : 'jauh', dur: P ? 4 : 2.8, skala: P ? 1.3 : 1, fx: 'confetti', judul: P && aku ? ['JUARA', c.n] : null, l, akhir: ['orbit', { [w]: 'cheer' }, 2, 'confetti'] };
}
