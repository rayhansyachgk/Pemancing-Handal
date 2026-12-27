// Semua data permainan: ikan, umpan, alat, toko, cerita, warga.
export const SEASONS = [
  { id: 'semi', n: 'Semi', jp: '春', col: '#ff8fb3', d: 'Sakura mekar, ikan hulu mulai aktif.' },
  { id: 'hujan', n: 'Hujan', jp: '雨', col: '#4d8dff', d: 'Air naik, ikan berkumis keluar cari makan.' },
  { id: 'kemarau', n: 'Kemarau', jp: '夏', col: '#ff9d1f', d: 'Panas terik, ikan permukaan rajin makan.' },
  { id: 'gloomy', n: 'Gloomy', jp: '秋', col: '#c2603c', d: 'Mendung dan daun memerah, ikan besar berani ke pinggir.' },
  { id: 'salju', n: 'Salju', jp: '冬', col: '#a9d8f5', d: 'Air dingin, ikannya langka dan mahal.' },
];
export const SEASON_DAYS = 6;
export const HAB = { kali: 'Kali kampung', hulu: 'Hulu sungai', danau: 'Danau Mizuumi', gunung: 'Danau Gunung', kanal: 'Kanal kota', pantai: 'Pantai dan dermaga', laut: 'Laut dekat', lepas: 'Laut lepas' };
export const RAR = [{ n: 'Biasa', c: '#7d8f9c' }, { n: 'Lumayan', c: '#2f9e5b' }, { n: 'Langka', c: '#2878e0' }, { n: 'Epik', c: '#9340d8' }, { n: 'Legenda', c: '#e08a00' }];
const A = [0, 1, 2, 3, 4];
// id, nama, habitat, musim, waktu(s siang,m malam,a semua), berat min-max, rarity, harga/kg, tenaga, suka bahan, suka aroma, bentuk
const F = (id, n, jp, hab, sea, t, w0, w1, r, p, f, base, aro, sh, d) => ({ id, n, jp, hab, sea, t, w0, w1, r, p, f, base, aro, sh, d });
const S = (h, w, back, belly, fin, tail = 'fork', pat = 'plain', pc = '#222', kind = 'ikan') => ({ h, w, back, belly, fin, tail, pat, pc, kind });
export const FISH = [
  F('wader', 'Wader', 'オイカワ', ['kali', 'hulu', 'kanal'], A, 's', .02, .12, 0, 2600, .5, ['cacing', 'adonan'], ['amis', 'polos'], S(.24, .12, '#5f7d6a', '#e9efe8', '#c9a26a', 'fork', 'stripe', '#4b8a9c'), 'Kecil, gesit, dan gampang dipancing. Teman pertama tiap pemancing kampung.'),
  F('nila', 'Nila', 'ティラピア', ['kali', 'danau', 'kanal'], [0, 1, 2, 3], 's', .15, 1.8, 0, 560, .8, ['adonan', 'cacing', 'pelet'], ['manis', 'polos'], S(.44, .17, '#6d7480', '#d9d4c8', '#8d5a5a', 'round', 'bar', '#4a505c'), 'Rakus dan doyan adonan manis.'),
  F('funa', 'Funa', 'フナ', ['kali', 'danau', 'kanal'], A, 'a', .1, 1.4, 0, 620, .7, ['adonan', 'cacing'], ['manis', 'bawang'], S(.42, .18, '#7b7a4a', '#e2dcae', '#8c7a48', 'fork'), 'Ikan mas liar kampung. Pemancing sini bilang: mulai dari funa, balik ke funa.'),
  F('lele', 'Lele', 'ナマズ', ['kali', 'danau'], [0, 1, 2, 3], 'm', .3, 4.5, 0, 520, 1.1, ['cacing', 'udang'], ['amis', 'busuk'], S(.24, .24, '#3b3a36', '#b9b09a', '#33322e', 'round', 'plain', '#222', 'lele'), 'Berkumis, doyan bau menyengat, keluar kalau gelap.'),
  F('mujair', 'Mujair', 'カワスズメ', ['kali', 'kanal'], [1, 2, 3], 's', .1, .9, 0, 600, .7, ['pelet', 'adonan'], ['polos', 'bawang'], S(.42, .16, '#4f5648', '#cfcaa8', '#5d5140', 'round'), 'Gampang ditemuin di air tenang.'),
  F('ayu', 'Ayu', 'アユ', ['kali', 'hulu'], [0, 2], 's', .06, .35, 1, 6200, .9, ['cacing', 'lure'], ['manis', 'polos'], S(.24, .12, '#6e7f3c', '#f0efd2', '#e3b84a', 'fork', 'patch', '#e8c83a'), 'Ikan manis khas sungai Jepang. Enak dibakar garam.'),
  F('yamame', 'Yamame', 'ヤマメ', ['hulu', 'gunung'], [0, 1, 3], 's', .15, .9, 1, 3300, 1.1, ['cacing', 'lure'], ['amis', 'polos'], S(.28, .14, '#6f7d5a', '#f2ead8', '#d79a62', 'fork', 'parr', '#4a5a70'), 'Ratu sungai gunung dengan bercak biru.'),
  F('iwana', 'Iwana', 'イワナ', ['hulu', 'gunung'], [0, 3, 4], 'a', .2, 1.6, 1, 2900, 1.2, ['cacing', 'lure'], ['amis'], S(.26, .15, '#59513e', '#e8b46a', '#c26a3a', 'round', 'spotw', '#f3ecd0'), 'Char gunung yang pemalu, ngumpet di balik batu.'),
  F('gabus', 'Gabus', 'ライギョ', ['kali', 'danau'], [1, 2], 'a', .5, 5.5, 1, 980, 1.5, ['udang', 'cacing', 'lure'], ['amis', 'busuk'], S(.22, .2, '#4a4630', '#d8cda0', '#4a4630', 'round', 'patch', '#2a2616'), 'Predator rawa, narikannya kasar.'),
  F('unagi', 'Unagi', 'ウナギ', ['kali', 'kanal', 'danau'], [1, 2], 'm', .2, 2.4, 2, 6400, 1.3, ['cacing', 'udang'], ['amis', 'busuk'], S(.11, .1, '#38402e', '#e6dcae', '#38402e', 'none', 'plain', '#222', 'belut'), 'Sidat malam. Harganya bikin senyum.'),
  F('ikanmas', 'Ikan Mas', 'コイ', ['danau', 'kanal', 'kali'], A, 'a', .8, 12, 1, 640, 1.4, ['adonan', 'pelet'], ['manis', 'bawang'], S(.38, .2, '#8a6d32', '#eed79a', '#a3622e', 'fork', 'scale', '#5e4a22'), 'Kuat dan sabar. Sekali tarik, joran bambu nangis.'),
  F('koi', 'Koi Kohaku', '錦鯉', ['danau', 'kanal'], [0, 3], 's', 1.5, 9, 3, 5200, 1.4, ['pelet', 'adonan'], ['manis'], S(.36, .2, '#f7f3ec', '#ffffff', '#f7efe6', 'fork', 'koi', '#e2401f'), 'Koi hias yang kabur dari kolam kuil.'),
  F('bass', 'Black Bass', 'ブラックバス', ['danau', 'kanal'], [0, 2, 3], 's', .4, 4.8, 1, 1150, 1.6, ['lure', 'udang'], ['amis', 'polos'], S(.36, .18, '#4f6238', '#e8e6c8', '#5d6a44', 'fork', 'line', '#26301a'), 'Suka nyamber lure di dekat dermaga.'),
  F('wakasagi', 'Wakasagi', 'ワカサギ', ['danau', 'gunung'], [4], 'a', .01, .05, 1, 21000, .4, ['cacing', 'adonan'], ['amis', 'polos'], S(.2, .1, '#93a8b0', '#f5f7f7', '#d6dee2', 'fork', 'stripe', '#c4d6e4'), 'Ikan mungil musim salju.'),
  F('ito', 'Ito', 'イトウ', ['danau', 'gunung'], [3, 4], 'a', 3, 24, 3, 2500, 2.2, ['lure', 'udang'], ['amis'], S(.25, .17, '#6b6a5a', '#efe5d2', '#a8584a', 'fork', 'spot', '#2a2a26'), 'Ikan hantu danau dingin. Nunggu bertahun-tahun pun rela.'),
  F('biwa', 'Lele Raksasa Mizuumi', 'ビワコオオナマズ', ['danau'], [1, 3], 'm', 8, 42, 3, 1350, 2.4, ['udang', 'cacing'], ['busuk', 'amis'], S(.26, .26, '#2e3236', '#c9c6bd', '#2a2c30', 'round', 'plain', '#222', 'lele'), 'Penunggu dasar danau, sebesar anak kecil.'),
  F('himemasu', 'Himemasu', 'ヒメマス', ['gunung'], [2, 3], 's', .3, 2.4, 2, 3700, 1.4, ['cacing', 'lure'], ['manis', 'amis'], S(.28, .14, '#3c6a88', '#f2f2ee', '#c94b3a', 'fork', 'plain'), 'Salmon mungil yang nggak pernah pergi ke laut.'),
  F('raja_gunung', 'Naga Es Yukihime', '雪姫', ['gunung'], [4], 'm', 14, 38, 4, 6800, 2.9, ['lure', 'udang'], ['manis', 'esens'], S(.27, .17, '#b9e2f4', '#ffffff', '#6fb7e8', 'lunate', 'spotw', '#ffffff'), 'Legenda danau gunung. Sisiknya kayak salju kena bulan.'),
  F('bandeng', 'Bandeng', 'サバヒー', ['kanal', 'pantai'], [1, 2], 's', .4, 3.6, 0, 520, 1.1, ['adonan', 'pelet'], ['bawang', 'manis'], S(.3, .16, '#5f7f92', '#f2f5f5', '#8a9ba6', 'fork'), 'Durinya banyak, penggemarnya lebih banyak.'),
  F('suzuki', 'Suzuki', 'スズキ', ['kanal', 'pantai', 'laut'], [0, 1, 3], 'm', .8, 7.5, 1, 1080, 1.6, ['lure', 'udang'], ['amis'], S(.27, .14, '#66737a', '#f1f3f1', '#6d777c', 'fork', 'stripe', '#b8c4c8'), 'Kakap putih kota, aktif di bawah lampu.'),
  F('aji', 'Aji', 'アジ', ['pantai', 'laut'], A, 'a', .08, .6, 0, 2100, .7, ['udang', 'adonan'], ['amis', 'polos'], S(.29, .13, '#4c7f86', '#f4f3e4', '#d8c166', 'fork', 'stripe', '#d8c25a'), 'Ikan dermaga sejuta umat.'),
  F('saba', 'Saba', 'サバ', ['pantai', 'laut', 'lepas'], [2, 3, 4], 'a', .25, 1.6, 0, 1150, 1.2, ['udang', 'lure'], ['amis'], S(.25, .15, '#2b6f8c', '#f2f2ee', '#5c7a86', 'fork', 'wave', '#163a50'), 'Tenaganya melebihi badannya.'),
  F('haze', 'Haze', 'ハゼ', ['pantai', 'kanal'], [2, 3], 's', .03, .16, 0, 4200, .4, ['cacing'], ['amis', 'polos'], S(.21, .17, '#a08a5e', '#efe6cc', '#b9a274', 'round', 'spot', '#6a5636'), 'Gobi mungil penghuni dasar pasir.'),
  F('kurodai', 'Kurodai', 'クロダイ', ['pantai', 'laut'], [0, 3], 'a', .6, 5, 1, 1500, 1.7, ['udang', 'adonan'], ['bawang', 'amis'], S(.42, .16, '#3c434a', '#c6ccd0', '#33383e', 'fork', 'bar', '#2a2f34'), 'Si hitam cerdik, gampang curiga.'),
  F('madai', 'Madai', 'マダイ', ['laut', 'lepas'], [0, 3, 4], 's', .8, 9, 2, 2700, 1.8, ['udang', 'lure'], ['amis', 'manis'], S(.43, .16, '#dc5c4c', '#fbdcd2', '#e27a62', 'fork', 'spot', '#4aa8e8'), 'Kakap merah pembawa hoki.'),
  F('hirame', 'Hirame', 'ヒラメ', ['pantai', 'laut'], [3, 4], 'a', .6, 7, 2, 2900, 1.5, ['udang', 'lure'], ['amis'], S(.1, .5, '#7d6a48', '#f5f0e2', '#8a7650', 'round', 'spot', '#4a3d26', 'pipih'), 'Rebahan di pasir, sashimi kelas atas.'),
  F('ika', 'Cumi Aori', 'アオリイカ', ['pantai', 'laut'], [0, 3], 'm', .2, 3.4, 2, 3400, 1.1, ['lure', 'udang'], ['amis', 'esens'], S(.22, .2, '#d9b2a4', '#f6e8e0', '#c98a78', 'none', 'spot', '#8a4a3c', 'cumi'), 'Muncul malam, ketarik cahaya.'),
  F('fugu', 'Fugu', 'フグ', ['pantai', 'laut'], [4, 0], 'a', .3, 2.8, 2, 4100, .9, ['udang', 'cacing'], ['amis'], S(.42, .36, '#5a5b3e', '#fbf9ef', '#c8a54a', 'round', 'spotw', '#f2eed0', 'buntal'), 'Beracun, jadi cuma koki berizin yang boleh masak.'),
  F('buri', 'Buri', 'ブリ', ['laut', 'lepas'], [3, 4], 'a', 2.5, 15, 2, 1750, 2.2, ['lure', 'udang'], ['amis'], S(.28, .19, '#3a6a78', '#f3f3ea', '#d9b93e', 'fork', 'line', '#e6c64a'), 'Tamu musim dingin, makin dingin makin gemuk.'),
  F('tongkol', 'Katsuo', 'カツオ', ['laut', 'lepas'], [0, 2], 's', 1.5, 10, 1, 1050, 2.1, ['lure'], ['amis', 'polos'], S(.3, .22, '#24395e', '#dde3ea', '#3a4a66', 'lunate', 'stripe', '#5a6b88'), 'Cakalang rombongan. Sekali datang, sibuk semua.'),
  F('shiira', 'Shiira', 'シイラ', ['lepas'], [2], 's', 3, 24, 2, 1500, 2.4, ['lure', 'udang'], ['amis', 'manis'], S(.34, .12, '#1f9a78', '#f0d23c', '#2a78c8', 'lunate', 'spot', '#1a5aa8'), 'Mahi-mahi warna-warni, tukang loncat.'),
  F('hamachi', 'Hiramasa', 'ヒラマサ', ['lepas'], [0, 1, 2], 's', 4, 32, 3, 1950, 2.7, ['lure'], ['amis', 'esens'], S(.27, .18, '#3f7f94', '#f2f2ea', '#dcb93a', 'lunate', 'line', '#e8c848'), 'Pelari cepat laut lepas.'),
  F('hiu', 'Hiu Biru', 'ヨシキリザメ', ['lepas'], [1, 2, 3], 'm', 20, 110, 3, 640, 3, ['udang', 'cacing'], ['busuk', 'amis'], S(.2, .17, '#2f5a94', '#f2f5f8', '#2a5088', 'lunate', 'plain', '#222', 'hiu'), 'Pelan, tenang, dan bikin lutut lemas.'),
  F('kajiki', 'Kajiki', 'カジキ', ['lepas'], [2, 3], 's', 40, 210, 3, 900, 3.3, ['lure'], ['amis', 'esens'], S(.24, .17, '#1e3f78', '#e4e9ee', '#1a3464', 'lunate', 'bar', '#6a9ad8', 'todak'), 'Marlin. Loncatannya bikin sekapal teriak.'),
  F('maguro', 'Kuromaguro', 'クロマグロ', ['lepas'], [3, 4, 0], 'a', 30, 280, 4, 2600, 3.5, ['lure', 'udang'], ['esens', 'amis'], S(.31, .26, '#1d2a40', '#d6dce2', '#d8b93a', 'lunate', 'plain'), 'Tuna sirip biru. Satu ekor bisa seharga mobil.'),
  F('ryugu', 'Ryugu no Tsukai', 'リュウグウノツカイ', ['lepas'], [1, 4], 'm', 25, 90, 4, 5200, 2.8, ['udang', 'cacing'], ['esens'], S(.12, .05, '#c9d4e0', '#eef3f8', '#f0394a', 'none', 'spot', '#4a5a78', 'belut'), 'Utusan istana dasar laut, pertanda dari dalam.'),
  F('kanimaru', 'Kepiting Kali', 'モクズガニ', ['kali', 'pantai'], [3, 1], 'm', .08, .4, 1, 5200, .5, ['udang', 'cacing'], ['busuk', 'amis'], S(.3, .5, '#5a5236', '#d6c79a', '#6a5a36', 'none', 'plain', '#222', 'kepiting'), 'Bukan ikan, tapi rezeki nggak boleh ditolak.'),
  F('sepatu', 'Sepatu Boots', '長靴', ['kali', 'kanal', 'danau', 'pantai'], A, 'a', .4, .9, 0, 60, .3, [], [], S(.3, .3, '#3a4a3a', '#3a4a3a', '#3a4a3a', 'none', 'plain', '#222', 'sepatu'), 'Ada yang kehilangan sebelah. Lumayan, dipungut biar kali bersih.'),
];
export const FI = Object.fromEntries(FISH.map(f => [f.id, f]));
export const fishPrice = (id, w) => Math.max(20, Math.round(FI[id].p * w * (1 + .15 * FI[id].r) / 10) * 10);

// === UMPAN: bahan + aroma + tambahan bisa diracik ===
export const BASE = {
  cacing: { n: 'Cacing tanah', p: 15, c: '#b5563e', d: 'Umpan sejuta umat, cocok di air tawar.' },
  adonan: { n: 'Adonan tepung', p: 20, c: '#e6d3a0', d: 'Disukai ikan mas, nila, dan funa.' },
  pelet: { n: 'Pelet', p: 35, c: '#8a5a34', d: 'Ngembang di air, bikin ikan kumpul.' },
  udang: { n: 'Udang segar', p: 70, c: '#f0855e', d: 'Buat predator dan ikan laut.' },
  lure: { n: 'Lure logam', p: 160, c: '#9fc6da', d: 'Tiruan ikan kecil, buat pemburu cepat.' },
};
export const AROMA = {
  polos: { n: 'Tanpa aroma', p: 0, c: '#dfe6ea', d: 'Alami.' }, amis: { n: 'Amis', p: 12, c: '#5a8fb8', d: 'Minyak ikan, disukai predator.' },
  manis: { n: 'Manis', p: 12, c: '#f59ac0', d: 'Madu dan vanila buat ikan mas dan koi.' }, bawang: { n: 'Bawang', p: 18, c: '#c9a0dc', d: 'Bikin ikan curiga jadi penasaran.' },
  busuk: { n: 'Fermentasi', p: 22, c: '#7d8a3a', d: 'Bau banget. Lele cinta.' }, esens: { n: 'Esens Sagara', p: 260, c: '#35d0c0', d: 'Racikan lab kota buat ikan legenda.', city: 1 },
};
export const EXTRA = {
  tidak: { n: 'Tanpa tambahan', p: 0, d: 'Biasa saja.' }, merah: { n: 'Pewarna merah', p: 15, d: 'Lebih cepat dilihat ikan di siang hari.', fast: .8, day: 1 },
  glow: { n: 'Serbuk nyala', p: 40, d: 'Jauh lebih cepat disambar malam hari.', fast: .6, night: 1 }, jumbo: { n: 'Ukuran jumbo', p: 60, d: 'Ikan kecil nggak muat, yang besar datang.', big: .28 },
  neuro: { n: 'Getar mikro', p: 420, d: 'Teknologi kota, narik ikan langka.', luck: .5, fast: .8, city: 1 },
};
export const baitKey = (b, a, x) => `${b}.${a}.${x}`;
export const baitName = k => { const [b, a, x] = k.split('.'); return BASE[b].n + (a !== 'polos' ? ' ' + AROMA[a].n.toLowerCase() : '') + (x !== 'tidak' ? ' + ' + EXTRA[x].n.toLowerCase() : ''); };
export const baitPrice = k => { const [b, a, x] = k.split('.'); return BASE[b].p + AROMA[a].p + EXTRA[x].p; };

// === JORAN === pow: kg nyaman, cast: jarak meter, reel: kecepatan gulung
export const RODS = {
  bambu: { n: 'Joran bambu bikinan sendiri', p: 0, pow: 2.2, cast: 13, reel: 1, luck: 0, c: ['#b9a054', '#7d6a2e', '#4a3a1c'], d: 'Diraut sendiri dari bambu belakang rumah.' },
  kampung: { n: 'Kawa Pemula', p: 2800, pow: 5, cast: 18, reel: 1.25, luck: .02, c: ['#a5432e', '#3a2a22', '#e8c36a'], d: 'Joran fiber pertama yang layak ikut lomba.' },
  sakura: { n: 'Sakura Light', p: 7500, pow: 8.5, cast: 23, reel: 1.45, luck: .06, c: ['#f08cb0', '#ffffff', '#c9486e'], d: 'Ringan, lentur, sensitif.' },
  take: { n: 'Take Pro', p: 16000, pow: 15, cast: 28, reel: 1.6, luck: .08, c: ['#2f8a5a', '#10251a', '#d8c25a'], d: 'Joran andalan juara kampung.' },
  raijin: { n: 'Raijin Carbon', p: 42000, pow: 28, cast: 35, reel: 1.9, luck: .12, c: ['#20242c', '#ffc400', '#4a90ff'], d: 'Karbon kota, cepat kayak petir.', city: 1 },
  umi: { n: 'Umi Heavy', p: 98000, pow: 60, cast: 38, reel: 2.05, luck: .14, c: ['#0f4a78', '#e8eef2', '#ff5a3a'], d: 'Tulang punggung buat ikan laut.', city: 1 },
  hanabi: { n: 'Hanabi Neon', p: 210000, pow: 95, cast: 46, reel: 2.4, luck: .22, c: ['#ff2d78', '#24106a', '#26e0ff'], d: 'Gagangnya nyala kalau malam.', city: 1, glow: 1 },
  tatsumaki: { n: 'Tatsumaki Titan', p: 520000, pow: 180, cast: 52, reel: 2.8, luck: .3, c: ['#d9dde2', '#2a2e36', '#e2401f'], d: 'Dipakai di sirkuit nasional.', city: 1 },
  ryujin: { n: 'Ryujin, Dewa Naga', p: 1500000, pow: 330, cast: 60, reel: 3.3, luck: .45, c: ['#0b0f16', '#e6b422', '#c81e3a'], d: 'Joran para juara dunia.', city: 1, glow: 1 },
};
// === PAKAIAN ===
export const TOPS = {
  kaos: { n: 'Kaos polos', p: 0, kind: 'tee', c: '#e8ecef', c2: '#2b5f8c' }, garis: { n: 'Kaos garis', p: 600, kind: 'tee', c: '#f2f4f5', c2: '#d8412f', stripe: 1 },
  jinbei: { n: 'Jinbei nila', p: 1400, kind: 'jinbei', c: '#2c4a7c', c2: '#e8e4d8' }, happi: { n: 'Happi festival', p: 2200, kind: 'happi', c: '#c8321e', c2: '#f7f2e6' },
  rompi: { n: 'Rompi pemancing', p: 3200, kind: 'vest', c: '#7a7c4a', c2: '#d8d2b8' }, jashujan: { n: 'Jas hujan kuning', p: 2600, kind: 'hoodie', c: '#ffc21a', c2: '#e09a00' },
  jaketsalju: { n: 'Jaket salju', p: 3800, kind: 'puffer', c: '#2f78b8', c2: '#f2f5f7' },
  hoodie: { n: 'Hoodie Shibuya', p: 9800, kind: 'hoodie', c: '#24262e', c2: '#ff4f7a', city: 1 }, varsity: { n: 'Jaket varsity', p: 16500, kind: 'jacket', c: '#1f6a4c', c2: '#f3efe2', city: 1 },
  bomber: { n: 'Bomber neon', p: 24000, kind: 'jacket', c: '#7a3cff', c2: '#29e6d2', city: 1 }, jas: { n: 'Jas formal', p: 38000, kind: 'suit', c: '#20283a', c2: '#ffffff', city: 1 },
  pro: { n: 'Jersey Pro Angler', p: 60000, kind: 'jersey', c: '#0f1830', c2: '#ff5a1f', city: 1 }, juara: { n: 'Jaket Juara Dunia', p: 0, kind: 'jacket', c: '#e6b422', c2: '#c81e3a', prize: 1 },
};
export const BOTTOMS = {
  pendek: { n: 'Celana pendek', p: 0, kind: 'short', c: '#6b5a3e' }, jeans: { n: 'Jeans', p: 900, kind: 'pants', c: '#34507a' }, kargo: { n: 'Celana kargo', p: 1600, kind: 'pants', c: '#6c6a48' },
  rok: { n: 'Rok lipit', p: 1500, kind: 'skirt', c: '#2c3a5e' }, hakama: { n: 'Hakama', p: 4200, kind: 'wide', c: '#3a2e4a' }, wader: { n: 'Wader karet', p: 5200, kind: 'pants', c: '#3f5a4a' },
  jogger: { n: 'Jogger teknikal', p: 8800, kind: 'pants', c: '#202228', city: 1 }, slim: { n: 'Celana jas', p: 14000, kind: 'pants', c: '#20283a', city: 1 },
};
export const HATS = {
  tidak: { n: 'Tanpa topi', p: 0 }, caping: { n: 'Caping', p: 500, kind: 'caping', c: '#d8bd72' }, topi: { n: 'Topi pet', p: 800, kind: 'cap', c: '#c8321e' }, ember: { n: 'Bucket hat', p: 1200, kind: 'bucket', c: '#5f7a52' },
  hachimaki: { n: 'Hachimaki', p: 700, kind: 'band', c: '#f7f7f4' }, kupluk: { n: 'Kupluk wol', p: 1500, kind: 'beanie', c: '#c8486a' }, snap: { n: 'Snapback', p: 7600, kind: 'cap', c: '#1c1e26', city: 1 }, headset: { n: 'Headphone', p: 18000, kind: 'phones', c: '#f2f4f7', city: 1 },
};
export const SHOES = { sandal: { n: 'Sandal', p: 0, c: '#7a5a3a', open: 1 }, boots: { n: 'Boots karet', p: 1100, c: '#2f5a3e', tall: 1 }, sneaker: { n: 'Sneaker putih', p: 1800, c: '#f2f3f5' }, geta: { n: 'Geta', p: 1300, c: '#8a5a34', open: 1 }, runner: { n: 'Runner limited', p: 21000, c: '#ff4f2a', city: 1 } };
export const WEAR = { top: TOPS, bottom: BOTTOMS, hat: HATS, shoes: SHOES };

// === KENDARAAN DAN PERAHU ===
export const CARS = {
  sepeda: { n: 'Sepeda kampung', p: 0, v: 8.5, acc: 5, turn: 2.6, d: 'Sepeda dari kecil, masih kuat nanjak.', kind: 'bike', c: '#2a7a6a' },
  bebek: { n: 'Motor bebek', p: 38000, v: 16, acc: 8, turn: 2.2, d: 'Irit, muat box ikan.', kind: 'moped', c: '#c8321e' },
  keitruck: { n: 'Kei truck', p: 145000, v: 20, acc: 7, turn: 1.7, d: 'Truk mungil khas kampung Jepang.', kind: 'truck', c: '#eef1f2' },
  sport: { n: 'Motor sport', p: 320000, v: 31, acc: 14, turn: 1.9, d: 'Kampung ke kota sebelum es mencair.', kind: 'sportbike', c: '#1a4fd8', city: 1 },
  suv: { n: 'SUV petualang', p: 580000, v: 27, acc: 10, turn: 1.6, d: 'Rak joran di atap, siap ke mana aja.', kind: 'suv', c: '#d8842a', city: 1 },
  sedan: { n: 'Coupe Tokyo', p: 1400000, v: 40, acc: 15, turn: 1.7, d: 'Buat yang sudah jadi pemancing papan atas.', kind: 'coupe', c: '#c81e3a', city: 1 },
};
export const BOATS = {
  sampan: { n: 'Sampan dayung', p: 22000, tier: 1, v: 4, acc: 2, turn: 1.1, len: 4.2, d: 'Buat danau dan sungai yang tenang.', zone: 'Danau dan sungai' },
  motor: { n: 'Perahu motor kayu', p: 95000, tier: 2, v: 9, acc: 4, turn: 1.0, len: 6, d: 'Mesin tempel, sanggup ke laut dekat.', zone: 'Danau sampai laut dekat' },
  speed: { n: 'Speedboat Nami', p: 360000, tier: 3, v: 20, acc: 9, turn: 1.15, len: 7.2, d: 'Kencang dan stabil sampai laut lepas.', zone: 'Laut lepas', city: 1 },
  kapal: { n: 'Kapal pancing Kaisei', p: 1200000, tier: 4, v: 14, acc: 5, turn: .75, len: 12, d: 'Kabin, palka es, sonar. Peluang ikan besar naik.', zone: 'Laut lepas, +20% peluang langka', city: 1, luck: .2 },
  yacht: { n: 'Yacht Ryugu', p: 4500000, tier: 5, v: 24, acc: 8, turn: .8, len: 17, d: 'Rumah terapung juara dunia.', zone: 'Laut lepas, +40% peluang langka', city: 1, luck: .4 },
};
export const RENT = { sampan: 600, motor: 2500 };

// === RUMAH DAN PERALATAN ===
export const HOUSE_PRICE = 450000;
export const EQUIP = {
  dapur: { n: 'Dapur', max: 4, p: [2500, 12000, 48000, 160000], d: ['Kompor minyak', 'Kompor gas dua tungku', 'Dapur set modern', 'Dapur koki'], e: 'Masakan lebih mahal dan efeknya lebih lama' },
  kulkas: { n: 'Kotak es', max: 4, p: [1800, 9000, 36000, 120000], d: ['Box es', 'Kulkas satu pintu', 'Freezer besar', 'Freezer -60°C'], e: 'Kapasitas simpan ikan naik' },
  meja: { n: 'Meja racik umpan', max: 3, p: [3000, 18000, 70000], d: ['Meja kayu', 'Meja lab', 'Lab umpan pribadi'], e: 'Racik umpan di rumah, lebih hemat' },
  akuarium: { n: 'Akuarium', max: 3, p: [6000, 40000, 150000], d: ['Akuarium kecil', 'Akuarium panjang', 'Dinding akuarium'], e: 'Pajang ikan, warga bayar tiket lihat tiap hari' },
  kasur: { n: 'Kasur', max: 3, p: [2000, 14000, 60000], d: ['Futon baru', 'Kasur pegas', 'Kasur premium'], e: 'Energi maksimal naik' },
  piala: { n: 'Lemari piala', max: 2, p: [2500, 22000], d: ['Rak piala', 'Lemari piala berlampu'], e: 'Pajangan piala, warga makin kagum' },
  dekor: { n: 'Dekorasi', max: 3, p: [1500, 9000, 45000], d: ['Tikar dan lampion', 'Lukisan dan bonsai', 'Interior desainer'], e: 'Bikin betah, pengalaman harian bertambah' },
};
// === MASAK === need: jumlah ikan apa saja / jenis; v: sayur
export const RECIPES = {
  bakar: { n: 'Ikan bakar garam', jp: '塩焼き', need: 1, en: 30, mul: 1.5, buff: null, d: 'Simpel dan wangi.' },
  pepes: { n: 'Pepes kampung', need: 1, veg: { cabai: 1 }, en: 40, mul: 1.8, buff: 'tenaga', d: 'Tarikan gulungan lebih kuat.' },
  sup: { n: 'Sup miso ikan', jp: '味噌汁', need: 1, veg: { daun: 1 }, en: 45, mul: 1.8, buff: 'sabar', d: 'Ikan lebih cepat makan umpan.' },
  tempura: { n: 'Tempura', jp: '天ぷら', need: 2, veg: { lobak: 1 }, en: 50, mul: 2, buff: 'hoki', lv: 1, d: 'Peluang ikan langka naik.' },
  unadon: { n: 'Unadon', jp: 'うな丼', only: 'unagi', need: 1, en: 80, mul: 2.2, buff: 'tenaga', lv: 1, d: 'Mangkuk sidat legendaris.' },
  sashimi: { n: 'Sashimi moriawase', jp: '刺身', need: 3, sea: 1, en: 60, mul: 2.4, buff: 'hoki', lv: 2, d: 'Tiga ikan laut segar.' },
  nabe: { n: 'Nabe hangat', jp: '鍋', need: 2, veg: { daun: 1, lobak: 1 }, en: 100, mul: 2.3, buff: 'sabar', lv: 1, friend: 'nenek', d: 'Resep rahasia Nenek Haru.' },
  sopjagung: { n: 'Sup jagung manis', need: 0, veg: { jagung: 1, wortel: 1 }, en: 40, mul: 1.6, buff: null, d: 'Hangat dan manis, pas buat sarapan.' },
  tumis: { n: 'Tumis bayam', need: 0, veg: { bayam: 2, cabai: 1 }, en: 35, mul: 1.6, buff: 'tenaga', d: 'Cepat matang, pedasnya bikin melek.' },
  salad: { n: 'Salad kebun', need: 0, veg: { tomat: 1, timun: 1, kol: 1 }, en: 45, mul: 1.7, buff: 'sabar', d: 'Segar, langsung dari belakang rumah.' },
  terongmiso: { n: 'Terong miso bakar', jp: '茄子田楽', need: 0, veg: { terong: 2 }, en: 45, mul: 1.7, buff: 'sabar', lv: 1, d: 'Terong lembut dilapis miso manis.' },
  ubibakar: { n: 'Ubi ungu bakar', jp: '焼き芋', need: 0, veg: { ubi: 2 }, en: 50, mul: 1.6, buff: null, d: 'Dibakar pelan sampai karamelnya keluar.' },
  kari: { n: 'Kari ikan kebun', jp: 'カレー', need: 1, veg: { wortel: 1, ubi: 1, tomat: 1 }, en: 85, mul: 2.1, buff: 'tenaga', lv: 1, d: 'Kental, wangi, dan bikin kenyang.' },
  labukukus: { n: 'Labu kukus manis', need: 0, veg: { labu: 1 }, en: 60, mul: 1.7, buff: 'hoki', lv: 1, d: 'Makanan pembawa hoki di musim gloomy.' },
  sushi: { n: 'Sushi wasabi segar', jp: '寿司', need: 2, sea: 1, veg: { wasabi: 1, timun: 1 }, en: 75, mul: 2.6, buff: 'hoki', lv: 2, d: 'Wasabi parut dari kebun sendiri.' },
  parfait: { n: 'Parfait buah', need: 0, veg: { stroberi: 2, melon: 1 }, en: 80, mul: 1.9, buff: 'juara', lv: 2, d: 'Tinggi, dingin, dan manis banget.' },
  esbuah: { n: 'Es semangka', need: 0, veg: { semangka: 1 }, en: 55, mul: 1.6, buff: 'sabar', d: 'Obat gerah paling ampuh.' },
  kaiseki: { n: 'Kaiseki nelayan', jp: '懐石', need: 4, veg: { tomat: 1, lobak: 1, daun: 1 }, en: 100, mul: 3, buff: 'juara', lv: 3, d: 'Semua efek sekaligus.' },
};
export const BUFFS = { tenaga: 'Tenaga: gulungan lebih kuat', sabar: 'Sabar: ikan lebih cepat makan', hoki: 'Hoki: peluang ikan langka naik', juara: 'Juara: semua efek aktif' };
// s: kesuburan di musim semi, hujan, kemarau, gloomy, salju (2 subur, 1 biasa, 0 susah). b: bentuk tanamannya di js/kebun.js
export const CROPS = {
  lobak: { n: 'Lobak', p: 80, sell: 260, days: 2, b: 'umbi', c: '#f4f6f2', leaf: '#4f9a3c', s: [1, 1, 0, 2, 2] },
  daun: { n: 'Daun bawang', p: 60, sell: 190, days: 2, b: 'daun', c: '#5fae4a', leaf: '#5fae4a', s: [2, 2, 1, 1, 1] },
  cabai: { n: 'Cabai', p: 120, sell: 380, days: 3, b: 'semak', c: '#e0301e', leaf: '#3f8a38', s: [1, 0, 2, 1, 0], bt: 'lonjong' },
  tomat: { n: 'Tomat', p: 150, sell: 480, days: 3, b: 'semak', c: '#e8452a', leaf: '#4a8f3a', s: [2, 1, 2, 1, 0], bt: 'bulat' },
  jagung: { n: 'Jagung', p: 200, sell: 700, days: 4, b: 'jagung', c: '#f2c738', leaf: '#5a9a3e', s: [1, 1, 2, 1, 0] },
  wortel: { n: 'Wortel', p: 90, sell: 290, days: 2, b: 'umbi', c: '#f07a24', leaf: '#4f9e42', s: [2, 1, 0, 2, 1] },
  bayam: { n: 'Bayam', p: 50, sell: 160, days: 2, b: 'lebar', c: '#5fb048', leaf: '#3a8a3a', s: [2, 2, 0, 1, 1] },
  kol: { n: 'Kol', p: 130, sell: 420, days: 3, b: 'kol', c: '#b4dc8a', leaf: '#6aa85a', s: [2, 1, 0, 2, 2] },
  terong: { n: 'Terong', p: 140, sell: 450, days: 3, b: 'semak', c: '#5a2f7a', leaf: '#5a8f4a', s: [1, 2, 2, 0, 0], bt: 'besar' },
  timun: { n: 'Timun', p: 110, sell: 340, days: 3, b: 'semak', c: '#4f9a3a', leaf: '#6aae4a', s: [1, 2, 2, 0, 0], bt: 'besar' },
  ubi: { n: 'Ubi ungu', p: 120, sell: 390, days: 3, b: 'umbi', c: '#8a3f78', leaf: '#5a8a48', s: [0, 1, 2, 2, 1] },
  stroberi: { n: 'Stroberi', p: 260, sell: 850, days: 4, b: 'stroberi', c: '#e8283a', leaf: '#4a9a40', s: [2, 0, 0, 1, 2] },
  labu: { n: 'Labu', p: 240, sell: 820, days: 5, b: 'rambat', c: '#f08a24', leaf: '#5a9240', s: [0, 1, 1, 2, 0], bt: 'labu', c2: '#e2741a', R: .27, n1: 1 },
  semangka: { n: 'Semangka', p: 320, sell: 1150, days: 5, b: 'rambat', c: '#3f8f3c', leaf: '#5a9e48', s: [0, 0, 2, 0, 0], bt: 'garis', c2: '#1f5a2a', R: .27, n1: 1 },
  melon: { n: 'Melon', p: 420, sell: 1500, days: 6, b: 'rambat', c: '#cfe0a0', leaf: '#5fa04c', s: [1, 0, 2, 0, 0], bt: 'garis', c2: '#a8c47a', R: .21, n1: 1 },
  wasabi: { n: 'Wasabi', p: 500, sell: 1700, days: 6, b: 'lebar', c: '#8fcf5a', leaf: '#4aa04a', s: [1, 2, 0, 1, 2], n1: 1 },
};
export const PETS = { kucing: { n: 'Kucing', p: 1500, c: '#e89a4a', c2: '#fff6ea' }, anjing: { n: 'Anjing Shiba', p: 1800, c: '#d98a3e', c2: '#fff4e2' } };

// === WARGA === jadwal: [jam, titik] titik didefinisikan dunia
const L = (g, skin, hair, hc, top, bot, o = {}) => ({ g, skin, hair, hc, top, bottom: bot, hat: 'tidak', shoes: 'sneaker', ...o });
export const NPC = [
  { id: 'ibu', n: 'Ibu', job: 'Ibumu', town: 'desa', look: L('f', '#e8b48e', 'bun', '#3a2a24', { kind: 'jinbei', c: '#a8506a', c2: '#f3e6d8' }, { kind: 'long', c: '#5a3f58' }, { apron: '#f2ead8', age: .4 }), at: [[6, 'rumah'], [10, 'pasar'], [13, 'rumah']], like: ['nila', 'ayu'], talk: ['Kuliah memang belum bisa, Nak. Tapi rezeki nggak cuma datang dari satu pintu.', 'Kalau dapat ikan, bawa pulang satu ya. Ibu yang masak.', 'Pulang sebelum kemalaman. Kalau ketemu lele sih, boleh telat dikit.'] },
  { id: 'nenek', n: 'Nenek Haru', job: 'Sesepuh kampung', town: 'desa', look: L('f', '#e3b08c', 'bun', '#d8d6d2', { kind: 'jinbei', c: '#6a5a8a', c2: '#efe8da' }, { kind: 'long', c: '#4a4058' }, { age: 1, h: .9 }), at: [[6, 'kuil'], [11, 'bangku'], [16, 'rumahnenek']], like: ['funa', 'unagi'], talk: ['Dulu kakekmu mancing di kali yang sama, pakai bambu yang sama.', 'Sakura gugur bukan berarti selesai. Tahun depan mekar lagi.', 'Ikan besar itu datang ke orang yang mau duduk diam.'], story: ['Kakekmu hampir jadi juara dunia, tahu? Dia mundur supaya bisa pulang waktu ibumu lahir.', 'Jorannya masih Nenek simpan. Nanti, kalau kamu sudah siap, namamu yang meneruskan.'] },
  { id: 'taro', n: 'Pak Taro', job: 'Toko pancing', shop: 'pancing', town: 'desa', look: L('m', '#d99f76', 'cepak', '#2c2622', { kind: 'vest', c: '#5a6a3e', c2: '#e8dcc0' }, { kind: 'pants', c: '#4a4234' }, { hat: 'ember', age: .6, beard: 1, w: 1.12 }), like: ['gabus', 'bass'], talk: ['Joran bagus nggak bikin jago. Tapi joran jelek bikin nangis.', 'Tarik pas ikannya capek, jangan pas dia lagi lari.'], story: ['Toko ini hampir tutup dua kali. Untung anak-anak kampung masih suka mancing.'] },
  { id: 'mika', n: 'Mika', job: 'Toko umpan', shop: 'umpan', town: 'desa', look: L('f', '#f0c3a0', 'twintail', '#7a3a2a', { kind: 'tee', c: '#ffb52e', c2: '#ffffff' }, { kind: 'overall', c: '#3c6a9a' }, { hat: 'tidak' }), like: ['wakasagi', 'ayu'], talk: ['Umpanku racikan sendiri! Yang bau banget itu favorit lele.', 'Malam-malam coba kasih serbuk nyala, deh.'], story: ['Aku pengin punya lab umpan di kota. Tapi nanti siapa yang jagain cacing-cacingku?'] },
  { id: 'budi', n: 'Bu Sayuri', job: 'Pasar ikan', shop: 'pasar', town: 'desa', look: L('f', '#dda57e', 'bob', '#2a2422', { kind: 'tee', c: '#2f8f8a', c2: '#ffffff' }, { kind: 'pants', c: '#3a3f4a' }, { apron: '#2c5f9e', hat: 'hachimaki', age: .5, w: 1.1 }), like: ['ikanmas', 'suzuki'], talk: ['Segar, segar! Ikan pagi harganya paling enak!', 'Hari ini orang lagi nyari yang di papan itu. Harganya naik, lho.'], story: ['Suamiku nelayan. Tiap dia berangkat, aku hitung ombak sampai dia pulang.'] },
  { id: 'jiro', n: 'Bang Jiro', job: 'Bengkel kendaraan', shop: 'kendaraan', town: 'desa', look: L('m', '#c98d64', 'spiky', '#1e1a1a', { kind: 'overalltop', c: '#3a5a8a', c2: '#d8dde2' }, { kind: 'pants', c: '#3a5a8a' }, { hat: 'hachimaki' }), like: ['saba', 'gabus'], talk: ['Sepedamu itu? Rantainya gue yang pasang waktu lu kelas dua.', 'Kei truck itu kecil-kecil cabe rawit.'], story: ['Gue pernah jadi mekanik balap di kota. Pulang karena kangen bau sawah.'] },
  { id: 'yuki', n: 'Kak Yuki', job: 'Toko baju', shop: 'baju', town: 'desa', look: L('f', '#f3cdb0', 'panjang', '#1c1a22', { kind: 'jinbei', c: '#e88aa8', c2: '#fff4ee' }, { kind: 'skirt', c: '#4a3a5a' }), like: ['koi', 'madai'], talk: ['Warna itu suasana hati. Hari ini kamu biru, ya?', 'Musim salju nanti jangan pakai celana pendek, plis.'], story: ['Aku menjahit satu baju buat setiap warga yang merantau. Biar ingat pulang.'] },
  { id: 'kenji', n: 'Paman Kenji', job: 'Sewa perahu', shop: 'perahu', town: 'desa', look: L('m', '#b97a52', 'pendek', '#6a6462', { kind: 'tee', c: '#f0f2f2', c2: '#1f4f8a', stripe: 1 }, { kind: 'short', c: '#2f4a6a' }, { hat: 'caping', age: .7, beard: 1 }), like: ['bass', 'ito'], talk: ['Danau itu cermin. Jangan diaduk-aduk kalau mau lihat dasarnya.', 'Sampan jangan dibawa ke laut. Serius.'], story: ['Pernah lihat lele sebesar sampan. Orang bilang mabuk. Danau bilang tidak.'] },
  { id: 'aki', n: 'Aki', job: 'Panitia lomba', shop: 'lomba', town: 'desa', look: L('m', '#e6b48e', 'belah', '#3a2a20', { kind: 'happi', c: '#1f4f9e', c2: '#ffffff' }, { kind: 'pants', c: '#e8e4da' }, { hat: 'hachimaki' }), like: ['nila', 'koi'], talk: ['Pendaftaran buka tiap hari! Biayanya memang nggak murah, hadiahnya juga nggak main-main.'], story: ['Aku nggak bisa mancing sama sekali. Makanya jadi panitia.'] },
  { id: 'ren', n: 'Ren', job: 'Saingan', town: 'desa', look: L('m', '#efc09a', 'spiky', '#c8641e', { kind: 'jacket', c: '#c8321e', c2: '#1c1e26' }, { kind: 'pants', c: '#22242c' }, { hat: 'tidak' }), at: [[6, 'kali'], [12, 'warung'], [15, 'danau'], [20, 'warung']], like: ['bass', 'yamame'], talk: ['Bambu? Serius? Lucu juga.', 'Gue latihan tiap subuh. Lu masih ngorok, kan?'], story: ['Bokap gue mau gue nerusin toko. Kalau gue juara, dia mungkin mau dengerin.', 'Kalau lu berhenti sekarang, gue nggak punya lawan. Jangan berani-berani.'] },
  { id: 'hana', n: 'Hana', job: 'Pelukis keliling', town: 'desa', look: L('f', '#f5d0b4', 'ponytail', '#8a4a2a', { kind: 'hoodie', c: '#6ab0a0', c2: '#ffffff' }, { kind: 'skirt', c: '#8a5a7a' }, { hat: 'ember' }), at: [[7, 'jembatan'], [11, 'kuil'], [15, 'danau'], [19, 'warung']], like: ['koi', 'himemasu'], talk: ['Tahan posenya! Oke, sudah. Lumayan mirip.', 'Cahaya sore di jembatan itu warnanya susah dicampur.'], story: ['Aku keliling Jepang buat melukis seratus air. Kampung ini nomor tujuh puluh dua.', 'Aku jadi pengin berhenti di nomor tujuh puluh dua.'] },
  { id: 'doni', n: 'Doni', job: 'Anak kampung', town: 'desa', look: L('m', '#d79a70', 'cepak', '#1c1816', { kind: 'tee', c: '#4ab04a', c2: '#ffffff' }, { kind: 'short', c: '#8a6a3a' }, { h: .72, kid: 1, shoes: 'sandal' }), at: [[7, 'bangku'], [12, 'kali'], [17, 'rumahdoni']], like: ['wader', 'kanimaru'], talk: ['Kak, Kak! Tadi ada ikan segede gini!', 'Kalau gede aku mau jadi pemancing juga. Atau dinosaurus.'], story: ['Aku nyimpen kepiting di bak mandi. Jangan bilang Mama.'] },
  { id: 'warung', n: 'Mbah Sato', job: 'Warung makan', shop: 'warung', town: 'desa', look: L('m', '#d8a47c', 'botak', '#c8c4be', { kind: 'jinbei', c: '#3a3a44', c2: '#e8e0cc' }, { kind: 'pants', c: '#3a3a44' }, { apron: '#f4f2ea', hat: 'hachimaki', age: .9, beard: 1 }), like: ['unagi', 'fugu'], talk: ['Kuah ini umurnya lebih tua dari kamu.', 'Makan dulu, baru mikir.'], story: ['Menu nomor delapan belum pernah kubuat. Nunggu bahannya dari kamu.'] },
  { id: 'tani', n: 'Pak Gondo', job: 'Petani dan toko bibit', shop: 'bibit', town: 'desa', look: L('m', '#b87a50', 'pendek', '#4a4440', { kind: 'tee', c: '#d8cfae', c2: '#7a6a3a' }, { kind: 'pants', c: '#4f5a6a' }, { hat: 'caping', shoes: 'boots', age: .7 }), like: ['lele', 'mujair'], talk: ['Hujan itu berkah. Banjir itu berkah kebanyakan.', 'Siram pagi, tidur nyenyak.'], story: ['Sawah ini dulu punya kakekmu juga, separuhnya. Dijual buat ongkos lomba.'] },
  // kota
  { id: 'rin', n: 'Rin', job: 'Pro Tackle Sagara', shop: 'pancing2', town: 'kota', look: L('f', '#f2c8a8', 'bob', '#5a3aff', { kind: 'jersey', c: '#14161e', c2: '#29e6d2' }, { kind: 'pants', c: '#14161e' }), like: ['suzuki', 'hamachi'], talk: ['Karbon 40 ton, bobot 92 gram. Pegang dulu, baru lihat harganya.'], story: ['Aku pecahkan rekor nasional junior, terus pergelangan tanganku cedera. Sekarang aku bikin joran.'] },
  { id: 'drsagara', n: 'Dr. Sagara', job: 'Lab umpan', shop: 'umpan2', town: 'kota', look: L('m', '#e8bd98', 'belah', '#a8acb4', { kind: 'labcoat', c: '#f6f8fa', c2: '#2f7ae0' }, { kind: 'pants', c: '#3a4250' }, { glasses: 1, age: .5 }), like: ['ryugu', 'ika'], talk: ['Ikan punya 100 ribu lebih reseptor rasa. Saya punya jawabannya.'], story: ['Esens saya dibuat dari satu tetes air istana dasar laut. Atau begitulah kata labelnya.'] },
  { id: 'leo', n: 'Leo', job: 'Butik Harajuku', shop: 'baju2', town: 'kota', look: L('m', '#edbf9c', 'panjang', '#ff5a9a', { kind: 'jacket', c: '#ffde3a', c2: '#1a1a20' }, { kind: 'pants', c: '#1a1a20' }, { glasses: 1 }), like: ['shiira', 'koi'], talk: ['Mancing itu runway, darling. Airnya kameranya.'], story: ['Aslinya aku dari kampung juga. Jangan bilang-bilang.'] },
  { id: 'dealer', n: 'Pak Honda', job: 'Dealer kendaraan', shop: 'kendaraan2', town: 'kota', look: L('m', '#dba67e', 'pendek', '#24201e', { kind: 'suit', c: '#2a3a5a', c2: '#ffffff' }, { kind: 'pants', c: '#2a3a5a' }, { w: 1.15 }), like: ['tongkol'], talk: ['Test drive gratis, jatuh cintanya bayar.'], story: ['Mobil pertamaku mogok di depan toko ini. Nggak pernah pulang lagi.'] },
  { id: 'emi', n: 'Emi', job: 'Toko peralatan', shop: 'peralatan', town: 'kota', look: L('f', '#d8a078', 'ponytail', '#2a1e1a', { kind: 'tee', c: '#ff7a2a', c2: '#ffffff' }, { kind: 'overall', c: '#44505e' }, { hat: 'topi' }), like: ['buri', 'kurodai'], talk: ['Semua bisa diupgrade. Kecuali mantan.'], story: ['Aku membongkar radio Ayah umur lima tahun. Belum kupasang lagi sampai sekarang.'] },
  { id: 'agen', n: 'Bu Tachi', job: 'Agen rumah', shop: 'rumah', town: 'kota', look: L('f', '#efc4a2', 'bun', '#3a2a2a', { kind: 'suit', c: '#7a2a4a', c2: '#ffffff' }, { kind: 'skirt', c: '#7a2a4a' }), like: ['madai'], talk: ['Lokasi, lokasi, lokasi. Dan ini sepuluh langkah ke kanal.'], story: ['Aku jual ratusan rumah tapi masih ngontrak. Ironis, ya?'] },
  { id: 'kapten', n: 'Kapten Isamu', job: 'Galangan kapal', shop: 'perahu2', town: 'kota', look: L('m', '#c08a60', 'pendek', '#e2e2e0', { kind: 'suit', c: '#16305a', c2: '#ffffff' }, { kind: 'pants', c: '#f0f2f4' }, { hat: 'captain', beard: 1, age: .8 }), like: ['maguro', 'kajiki'], talk: ['Laut nggak pernah marah. Kita saja yang datang di waktu salah.'], story: ['Pernah lihat Ryugu no Tsukai. Tiga hari kemudian aku berhenti merokok.'] },
  { id: 'nat', n: 'Natsumi', job: 'Federasi Lomba', shop: 'lomba2', town: 'kota', look: L('f', '#f0c6a6', 'panjang', '#2a1a14', { kind: 'suit', c: '#c81e3a', c2: '#ffffff' }, { kind: 'pants', c: '#1e2028' }), like: ['hamachi', 'maguro'], talk: ['Kejuaraan Dunia cuma untuk yang tercatat. Mulai dari lomba kota dulu.'], story: ['Ada nama lama di arsip kami dari kampungmu. Mundur sehari sebelum final. Kenal?'] },
  { id: 'pasarkota', n: 'Koh Ming', job: 'Pasar ikan kota', shop: 'pasar2', town: 'kota', look: L('m', '#e2b088', 'cepak', '#26221e', { kind: 'tee', c: '#f4f5f5', c2: '#c8321e' }, { kind: 'pants', c: '#2a3440' }, { apron: '#c8321e', shoes: 'boots', w: 1.18 }), like: ['maguro', 'fugu'], talk: ['Harga kota, Bos! Lebih tinggi dari kampung, tapi jangan nawar.'], story: ['Lelang tuna pertamaku, tanganku kegaruk hidung. Kebeli satu ekor. Tujuh ratus juta.'] },
  { id: 'umi', n: 'Chef Umi', job: 'Restoran seafood', shop: 'resto', town: 'kota', look: L('f', '#edc09a', 'bun', '#2a1c18', { kind: 'jinbei', c: '#ffffff', c2: '#e0391f' }, { kind: 'pants', c: '#2a3440' }, { apron: '#e0391f', hat: 'hachimaki', w: 1.06 }), like: ['madai', 'fugu'], talk: ['Ikan yang jujur nggak butuh banyak bumbu.', 'Kirim yang segar, bayarannya juga segar.'], story: ['Aku mulai dari gerobak di dermaga. Satu wajan, dua kursi, nol pelanggan.'] },
  { id: 'broto', n: 'Pak Broto', job: 'Warga paling galak sekampung', town: 'desa', look: L('m', '#c98d64', 'botak', '#5a5450', { kind: 'vest', c: '#6a3a2a', c2: '#e8dcc0' }, { kind: 'pants', c: '#3a3430' }, { beard: 1, age: .75, w: 1.2 }), at: [[6, 'bangku'], [11, 'jembatan'], [16, 'warung']], like: ['gabus', 'lele'], talk: ['Jangan lari-lari di jembatan!', 'Suara sepedamu itu berisik.', 'Zaman dulu anak muda nggak banyak bercanda.'], story: ['Istriku dulu tukang bercanda. Rumah jadi sepi sejak dia nggak ada. Makanya... ya sudah, sana mancing.'] },
  { id: 'kinoko', n: 'Bu Kinoko', job: 'Penjaga taman menara', town: 'kota', look: L('f', '#e6b48e', 'bob', '#8a8580', { kind: 'jacket', c: '#3a6a4a', c2: '#f0e8d0' }, { kind: 'pants', c: '#4a4a40' }, { hat: 'topi', age: .7 }), at: [[7, 'kota1'], [11, 'kota4'], [16, 'kota6']], like: ['suzuki', 'koi'], talk: ['Rumputnya jangan diinjak! ... Ya, yang itu boleh.', 'Tiga puluh tahun jaga taman, baru kamu yang nyapa duluan.'], story: ['Pohon sakura di pojok taman itu kutanam sendiri. Jangan bilang siapa-siapa.'] },
];
export const NI = Object.fromEntries(NPC.map(n => [n.id, n]));

// === LOMBA ===
export const VENUES = {
  kali: { n: 'Kali Kampung', hab: 'kali', town: 'desa', lv: 1 }, danau: { n: 'Danau Mizuumi', hab: 'danau', town: 'desa', lv: 3 }, pantai: { n: 'Pantai Shirahama', hab: 'pantai', town: 'desa', lv: 5 },
  kanal: { n: 'Kanal Kota', hab: 'kanal', town: 'kota', lv: 7 }, gunung: { n: 'Danau Gunung', hab: 'gunung', town: 'desa', lv: 8 }, dermaga: { n: 'Dermaga Minato', hab: 'pantai', town: 'kota', lv: 10 }, laut: { n: 'Laut Sagara', hab: 'lepas', town: 'kota', lv: 13, boat: 1 },
};
export const CTYPE = {
  banyak: { n: 'Terbanyak', d: 'Menang kalau jumlah ikannya paling banyak.', unit: 'ekor' }, berat: { n: 'Kiloan terbesar', d: 'Satu ikan paling berat dalam sekali tarikan.', unit: 'kg' },
  total: { n: 'Total timbangan', d: 'Jumlah berat semua ikan.', unit: 'kg' }, ragam: { n: 'Paling beragam', d: 'Jenis ikan berbeda paling banyak.', unit: 'jenis' },
};
export const STORY_CUPS = {
  kampung: { n: 'Lomba Kampung Kawasemi', venue: 'kali', type: 'banyak', fee: 5000, prize: [20000, 10000, 5000], night: 0, skill: .55, min: 3, xp: 220, d: 'Pendaftarannya mahal buat anak kampung. Tapi semua cerita besar mulai dari sini.' },
  kota: { n: 'Minato City Open', venue: 'kanal', type: 'total', fee: 25000, prize: [140000, 60000, 30000], night: 1, skill: 1, min: 3, xp: 600, d: 'Malam hari, lampu kota, ratusan mata.' },
  nasional: { n: 'Kejuaraan Nasional', venue: 'dermaga', type: 'berat', fee: 120000, prize: [700000, 300000, 150000], night: 0, skill: 1.5, min: 3, xp: 1600, d: 'Tiga besar mewakili negara.' },
  dunia: { n: 'World Angler Championship', venue: 'laut', type: 'berat', fee: 400000, prize: [3000000, 1200000, 600000], night: 0, skill: 2.1, min: 1, xp: 5000, d: 'Laut lepas. Pemancing terbaik dunia. Hanya nomor satu yang diingat.' },
  samudra: { n: 'Samudra Invitational', venue: 'laut', type: 'total', fee: 600000, prize: [5000000, 2000000, 900000], night: 1, skill: 2.3, min: 1, xp: 6500, d: 'Dua belas negara, satu malam di laut lepas. Yang dihitung total timbangan.' },
};
export const RIVALS = ['Ren', 'Haruto', 'Sakura', 'Pak Made', 'Kaito', 'Aiko', 'Joko', 'Mei Ling', 'Souta', 'Putri', 'Daichi', 'Ayumi', 'Bang Udin', 'Riko', 'Takeshi', 'Wulan', 'Hiro', 'Naomi', 'Gede', 'Shun', 'Lars', 'Camila', 'Kwame', 'Olivia', 'Mateo', 'Priya', 'Finn', 'Yara'];

// === CERITA === type: goal dicek di story.js
export const STORY = [
  { ch: 1, t: 'Bambu dan Kali', goal: { catch: 1 }, at: 'kali', txt: 'Pergi ke kali kampung dan tangkap ikan pertamamu.', intro: [['Ibu', 'Nak, Ibu minta maaf. Biaya kuliah dan ongkos ke kota belum kekejar tahun ini.'], ['*', 'Nggak apa-apa, Bu. Aku mau ke kali dulu, nyobain joran bambu yang kemarin aku raut.'], ['Ibu', 'Kakekmu juga selalu begitu kalau lagi mikir. Hati-hati, ya. Sepedamu di depan.']] },
  { ch: 1, t: 'Bambu dan Kali', goal: { talk: 'budi', sell: 1 }, at: 'pasar', txt: 'Jual ikanmu ke Bu Sayuri di pasar ikan.', intro: [['*', 'Dapet! Lumayan juga. Kata orang, Bu Sayuri di pasar mau beli ikan kali.']] },
  { ch: 1, t: 'Bambu dan Kali', goal: { cook: 1 }, at: 'rumah', txt: 'Masak ikan di rumah buat makan malam.', intro: [['Bu Sayuri', 'Ikannya segar! Nih uangnya. Eh, satu bawa pulang gih, Ibumu pasti senang.']] },
  { ch: 2, t: 'Nabung', goal: { talkTo: 'aki' }, at: 'lomba', txt: 'Tanya Aki soal lomba mancing kampung.', intro: [['Ibu', 'Enak. Persis masakan kakekmu.'], ['Ibu', 'Oh iya, di balai ada poster lomba mancing. Kamu lihat belum?']] },
  { ch: 2, t: 'Nabung', goal: { money: 5000 }, at: 'pasar', txt: 'Kumpulkan ¥5.000 buat daftar Lomba Kampung.', intro: [['Aki', 'Lomba Kampung Kawasemi! Daftarnya ¥5.000. Mahal, ya? Hadiahnya empat kali lipat.'], ['Ren', 'Wah, anak bambu mau ikut? Nabung dulu sana.'], ['*', 'Lihat aja nanti.']] },
  { ch: 2, t: 'Nabung', goal: { cup: 'kampung' }, at: 'lomba', txt: 'Ikut Lomba Kampung Kawasemi dan masuk 3 besar.', intro: [['*', 'Uangnya cukup. Umpan siap. Tangan gemetar. Ayo.']] },
  { ch: 3, t: 'Air yang Lebih Dalam', goal: { rod: 1 }, at: 'pancing', txt: 'Beli joran baru di toko Pak Taro.', intro: [['Aki', 'Naik podium pakai bambu! Satu kampung bakal ngomongin ini sampai musim depan!'], ['Ren', 'Keberuntungan. Danau Mizuumi nggak kenal keberuntungan. Gue tunggu di sana.']] },
  { ch: 3, t: 'Air yang Lebih Dalam', goal: { boat: 1 }, at: 'perahu', txt: 'Sewa perahu dari Paman Kenji dan naiki di danau.', intro: [['Pak Taro', 'Pegangan mantap, kan? Ikan gedenya di tengah danau. Kamu butuh perahu.']] },
  { ch: 3, t: 'Air yang Lebih Dalam', goal: { big: 3, hab: 'danau' }, at: 'danau', txt: 'Tangkap ikan minimal 3 kg di Danau Mizuumi.', intro: [['Paman Kenji', 'Dayung pelan. Yang besar itu takut suara, bukan takut orang.']] },
  { ch: 4, t: 'Bus Jam Sembilan', goal: { town: 'kota' }, at: 'bus', txt: 'Naik bus dari terminal kampung ke Kota Minato.', intro: [['Nenek Haru', 'Kakekmu berangkat dari terminal yang sama. Dia bawa satu joran dan tiga nasi kepal.'], ['Nenek Haru', 'Ini nasi kepalnya. Joran kamu sudah punya.']] },
  { ch: 4, t: 'Bus Jam Sembilan', goal: { talkTo: 'nat' }, at: 'lomba2', txt: 'Temui Natsumi di Federasi Lomba.', intro: [['*', 'Gedungnya tinggi-tinggi. Kanalnya bau garam. Mulai dari mana, ya.']] },
  { ch: 4, t: 'Bus Jam Sembilan', goal: { cup: 'kota' }, at: 'lomba2', txt: 'Masuk 3 besar di Minato City Open (malam).', intro: [['Natsumi', 'Dari Kawasemi? Di arsip kami cuma ada satu nama dari sana.'], ['Natsumi', 'City Open malam hari di kanal. Yang dihitung total timbangan. Siapkan umpan yang bisa nyala.']] },
  { ch: 5, t: 'Alamat Baru', goal: { house: 1 }, at: 'agen', txt: 'Beli rumah di Kota Minato lewat Bu Tachi.', intro: [['Ren', 'Lumayan juga lu. Gue sewa kamar tiga tatami di atas pachinko. Lu mau tinggal di mana?']] },
  { ch: 5, t: 'Alamat Baru', goal: { equip: 3 }, at: 'peralatan', txt: 'Upgrade peralatan rumah 3 kali di toko Emi.', intro: [['Bu Tachi', 'Selamat! Kuncinya, tagihannya, dan pemandangan kanalnya.']] },
  { ch: 6, t: 'Laut Lepas', goal: { ownboat: 3 }, at: 'perahu2', txt: 'Beli speedboat atau kapal yang lebih besar.', intro: [['Kapten Isamu', 'Mau ke laut lepas? Sampan bisa jadi peti mati di sana. Lihat-lihat dulu.']] },
  { ch: 6, t: 'Laut Lepas', goal: { big: 20, hab: 'lepas' }, at: 'laut', txt: 'Tangkap ikan minimal 20 kg di laut lepas.', intro: [['Kapten Isamu', 'Lewat mercusuar, terus ke selatan. Kalau airnya biru tua, matikan mesin.']] },
  { ch: 7, t: 'Nama di Punggung', goal: { cup: 'nasional' }, at: 'lomba2', txt: 'Masuk 3 besar Kejuaraan Nasional.', intro: [['Natsumi', 'Undangan Kejuaraan Nasional. Ada namamu, dicetak emas.'], ['Ren', 'Gue juga dapat. Jangan kalah sebelum ketemu gue.']] },
  { ch: 8, t: 'Pemancing Handal', goal: { talkTo: 'nenek' }, at: 'bangku', txt: 'Pulang dan temui Nenek Haru.', intro: [['Ibu', 'Nak, Nenek Haru mau ketemu. Katanya penting. Pulang dulu, ya.']] },
  { ch: 8, t: 'Pemancing Handal', goal: { cup: 'dunia' }, at: 'lomba2', txt: 'Jadi juara 1 World Angler Championship.', intro: [['Nenek Haru', 'Kakekmu mundur sehari sebelum final dunia. Dia nggak pernah menyesal. Tapi dia selalu bertanya-tanya.'], ['Nenek Haru', 'Pergilah. Jawab pertanyaan itu buat dia.']] },
  { ch: 9, t: 'Air Tidak Pernah Habis', goal: { banyak: 1, hab: 'kali' }, at: 'kali', credits: 1, txt: 'Kamu juara dunia! Balik ke kali kampung dan tangkap satu ikan.', intro: [['Ibu', 'Satu kampung nonton di balai. Nenek nangis. Ibu juga, sedikit.'], ['Ren', 'Tahun depan gue rebut. Dan tahun depannya lagi.'], ['*', 'Besok pagi aku mau ke kali dulu. Bawa bambu yang lama.']] },
  { ch: 10, t: 'Murid Pertama', goal: { talkTo: 'doni' }, at: 'rumahdoni', txt: 'Temui Doni, dia mau ngomong sesuatu.', intro: [['*', 'Airnya masih sama. Yang beda cuma aku.'], ['Ibu', 'Nak, Doni nungguin dari pagi. Dia bawa bambu panjang, katanya mau diraut.']] },
  { ch: 10, t: 'Murid Pertama', goal: { banyak: 5, hab: 'kali' }, at: 'kali', txt: 'Tangkap 5 ikan di kali buat contoh ke Doni.', intro: [['Doni', 'Kak! Ajarin aku mancing! Aku sudah nonton final dunianya tiga kali.'], ['*', 'Belajarnya bukan dari final dunia, Don. Belajarnya dari kali. Lihat baik-baik, ya.']] },
  { ch: 10, t: 'Murid Pertama', goal: { hitung: 'acara', n: 1 }, at: 'acara', txt: 'Ikut satu acara mingguan bareng warga. Jadwalnya ada di mading.', intro: [['Doni', 'Lima ekor! Aku baru dapat satu, itu juga sandal.'], ['*', 'Ikan pertamaku juga lama. Yuk, minggu ini kita ikut acara kampung. Banyak yang bisa dipelajari di sana.']] },
  { ch: 11, t: 'Dapur Chef Umi', goal: { talkTo: 'umi' }, at: 'resto', txt: 'Temui Chef Umi di restoran seafood Kota Minato.', intro: [['Doni', 'Kak, tadi ada telepon dari kota. Suaranya galak, tapi katanya mau minta tolong.'], ['*', 'Galak tapi minta tolong? Itu pasti Chef Umi.']] },
  { ch: 11, t: 'Dapur Chef Umi', goal: { hitung: 'resto', n: 2 }, at: 'resto', txt: 'Selesaikan 2 pesanan ikan Restoran Seafood Umi.', intro: [['Chef Umi', 'Juara dunia, ya? Bagus. Di dapurku piala nggak bisa digoreng.'], ['Chef Umi', 'Ada tamu dari luar negeri minggu ini. Aku butuh ikan yang bener. Dua pesanan, jangan telat.']] },
  { ch: 12, t: 'Huruf K di Jangkar', goal: { hitung: 'harta', n: 1 }, at: 'danau', txt: 'Angkat satu harta karun. Kadang nyangkut di kail waktu mancing.', intro: [['Chef Umi', 'Tamunya nambah dua kali. Kamu boleh makan di sini kapan aja. Bayar, tapi boleh.'], ['Chef Umi', 'Salah satu tamunya cerita soal kapal tua yang tenggelam. Barang-barangnya hanyut sampai ke danau dan kali.']] },
  { ch: 12, t: 'Huruf K di Jangkar', goal: { talkTo: 'nenek' }, at: 'bangku', txt: 'Tunjukkan temuanmu ke Nenek Haru.', intro: [['*', 'Ada ukiran kecil di pinggirnya. Huruf K. Kayaknya aku pernah lihat tulisan ini.']] },
  { ch: 12, t: 'Huruf K di Jangkar', goal: { talkTo: 'kapten' }, at: 'perahu2', txt: 'Tanya Kapten Isamu soal kapal Kakek.', intro: [['Nenek Haru', 'K itu Kawasemi. Nama kapal kakekmu, diambil dari nama kampung kita.'], ['Nenek Haru', 'Dia bilang kapalnya dijual. Nenek tahu dia bohong. Tanya Isamu, dulu dia anak buahnya.']] },
  { ch: 13, t: 'Jalur Kapal Kawasemi', goal: { big: 40, hab: 'lepas' }, at: 'laut', txt: 'Tangkap ikan minimal 40 kg di laut lepas.', intro: [['Kapten Isamu', 'Jadi kamu cucunya. Pantas cara pegang jorannya sama.'], ['Kapten Isamu', 'Hari itu ombaknya empat meter. Kakekmu balikin kapal buat nolong perahu lain. Kapalnya karam, orangnya selamat semua. Termasuk aku.'], ['Kapten Isamu', 'Ikan besar masih lewat jalur itu. Angkat satu buat dia.']] },
  { ch: 13, t: 'Jalur Kapal Kawasemi', goal: { hitung: 'legenda', n: 1 }, at: 0, txt: 'Tangkap satu ikan legendaris. Tanya warga buat dapat petunjuknya.', intro: [['*', 'Ini buat Kakek. Dan buat satu perahu yang sempat pulang.'], ['Kapten Isamu', 'Di buku catatannya ada delapan ikan yang nggak pernah dia dapat. Satu aja, coba kamu coret.']] },
  { ch: 14, t: 'Janji Ren', goal: { talkTo: 'ren' }, at: 'lomba', txt: 'Temui Ren. Dia nyariin kamu.', intro: [['Aki', 'Ren muter-muter di depan balai dari tadi. Mukanya serius. Jarang-jarang.']] },
  { ch: 14, t: 'Janji Ren', goal: { hitung: 'duel', n: 1 }, at: 'lomba', txt: 'Kalahkan Ren di duel atau lomba. Tantang dia waktu ngobrol.', intro: [['Ren', 'Gue ditawarin kontrak di luar negeri. Berangkatnya habis musim ini.'], ['Ren', 'Sebelum itu gue mau satu duel yang bener. Jangan ngalah. Gue bakal tahu.']] },
  { ch: 15, t: 'Penjaga Air', goal: { hitung: 'pantai', n: 1 }, at: 'ac_pantai', txt: 'Ikut Bersih Pantai hari Rabu dan pungut semua sampahnya.', intro: [['Ren', 'Oke. Gue kalah, dan gue puas. Kontraknya gue ambil. Jagain airnya, ya.'], ['Hana', 'Aku lagi ngelukis pantai, tapi sampahnya kebanyakan. Rabu ini warga mau bersih-bersih. Ikut, yuk.']] },
  { ch: 15, t: 'Penjaga Air', goal: { cup: 'samudra' }, at: 'lomba2', txt: 'Jadi juara 1 Samudra Invitational, lomba malam di laut lepas.', intro: [['Natsumi', 'Dua belas negara, satu malam, laut lepas. Samudra Invitational. Hadiahnya buat jaga sungai dan laut.'], ['Natsumi', 'Ren daftar juga. Katanya pesawatnya bisa nunggu.']] },
  { ch: 16, t: 'Joran Bambu', goal: { banyak: 1, hab: 'kali', rod: 'bambu' }, at: 'kali', txt: 'Pakai joran bambu dan tangkap satu ikan di kali bareng Doni.', intro: [['Ren', 'Dasar anak bambu. Sampai ketemu di mana pun ada air.'], ['Doni', 'Kak, joranku sudah jadi! Miring sedikit, tapi jadi!'], ['*', 'Punyaku dulu juga miring. Ayo ke kali. Aku bawa yang lama.']] },
  { ch: 16, t: 'Joran Bambu', goal: { never: 1 }, credits: 1, txt: 'Ceritamu lengkap. Lomba, acara, dan ikan legendaris masih nunggu tiap hari.', intro: [['Doni', 'DAPET! Kak, lihat! Ikan pertamaku!'], ['*', 'Pegang yang bener. Pelan-pelan. Nah, sekarang kita jual ke Bu Sayuri, terus satu kita bawa pulang.'], ['Nenek Haru', 'Persis kakekmu.']] },
];
// === KALENDER === hari ke-berapa dalam musim (1..6)
export const FEST = [
  { s: 0, d: 3, id: 'hanami', n: 'Hanami', t: 'Piknik bunga di kuil. Ngobrol sama warga dapat keakraban dua kali lipat.' },
  { s: 1, d: 4, id: 'tanabata', n: 'Tanabata', t: 'Gantung harapan di bambu dekat balai. Keberuntungan naik seharian.' },
  { s: 2, d: 4, id: 'hanabi', n: 'Festival Kembang Api', t: 'Kembang api di atas danau mulai jam 19.00.' },
  { s: 3, d: 3, id: 'tsukimi', n: 'Tsukimi', t: 'Malam bulan purnama. Ikan langka lebih sering muncul malam ini.' },
  { s: 4, d: 6, id: 'tahunbaru', n: 'Tahun Baru', t: 'Lonceng kuil dan kembang api tengah malam. Dapat amplop dari Nenek.' },
];
