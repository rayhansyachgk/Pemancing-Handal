// Pencatat jumlah pemain per hari (WIB). Tanda pemainnya angka acak dari browser, bukan nama atau akun, dan dihapus begitu harinya lewat: yang disimpan lama cuma jumlahnya.
export const MAKS_HARI = 20000, MAKS_IP = 300;
export const hariWib = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
export class Catatan {
  // sql: storage.sql milik Durable Object
  constructor(sql, jam = Date.now) {
    this.sql = sql; this.jam = jam; this.ip = new Map(); this.hari = '';
    sql.exec('CREATE TABLE IF NOT EXISTS hadir (hari TEXT, id TEXT, baru INTEGER, hp INTEGER, bareng INTEGER, PRIMARY KEY (hari, id)) WITHOUT ROWID');
    sql.exec('CREATE TABLE IF NOT EXISTS harian (hari TEXT PRIMARY KEY, pemain INTEGER, baru INTEGER, hp INTEGER, bareng INTEGER)');
    sql.exec('CREATE TABLE IF NOT EXISTS mulai (satu INTEGER PRIMARY KEY, waktu INTEGER)'); sql.exec('INSERT OR IGNORE INTO mulai VALUES (1, ?)', jam());
  }
  // hari yang udah lewat diringkas jadi angka, tandanya dihapus
  ganti() {
    const h = hariWib(this.jam()); if (h === this.hari) return h; this.hari = h; this.ip.clear();
    this.sql.exec('INSERT OR REPLACE INTO harian SELECT hari, COUNT(*), SUM(baru), SUM(hp), SUM(bareng) FROM hadir WHERE hari < ? GROUP BY hari', h); this.sql.exec('DELETE FROM hadir WHERE hari < ?', h);
    this.n = this.sql.exec('SELECT COUNT(*) AS n FROM hadir').toArray()[0].n; return h;
  }
  hadir(m, ip) {
    if (!/^[0-9a-f]{32}$/.test(m?.id)) return false; const h = this.ganti(), b = m.bareng ? 1 : 0;
    if (this.sql.exec('SELECT id FROM hadir WHERE hari = ? AND id = ?', h, m.id).toArray().length) { if (b) this.sql.exec('UPDATE hadir SET bareng = 1 WHERE hari = ? AND id = ? AND bareng = 0', h, m.id); return true; }
    const k = (this.ip.get(ip) || 0) + 1; if (k > MAKS_IP || this.n >= MAKS_HARI) return false; this.ip.set(ip, k); this.n++;
    this.sql.exec('INSERT INTO hadir VALUES (?, ?, ?, ?, ?)', h, m.id, m.baru ? 1 : 0, m.hp ? 1 : 0, b); return true;
  }
  laporan(n = 30) {
    const h = this.ganti(), r = q => ({ hari: q.hari, pemain: q.pemain, baru: q.baru || 0, hp: q.hp || 0, komputer: q.pemain - (q.hp || 0), bareng: q.bareng || 0 });
    const kini = this.sql.exec('SELECT ? AS hari, COUNT(*) AS pemain, SUM(baru) AS baru, SUM(hp) AS hp, SUM(bareng) AS bareng FROM hadir WHERE hari = ?', h, h).toArray()[0];
    return { sejak: new Date(this.sql.exec('SELECT waktu FROM mulai').toArray()[0].waktu).toISOString(), hariIni: r(kini), lalu: this.sql.exec('SELECT * FROM harian ORDER BY hari DESC LIMIT ?', n).toArray().map(r) };
  }
}
