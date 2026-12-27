# PEMANCING HANDAL

Game mancing open world 3D (kamera TPS) dengan latar kampung dan kota di Jepang. Dibuat dengan Three.js, tanpa langkah build.

## Menjalankan
Butuh server lokal karena memakai ES module:

```
npx http-server -c-1 .
```

lalu buka alamat yang muncul di browser.

## Cara main
| Tombol | Fungsi |
| --- | --- |
| WASD / Shift / Spasi | jalan, lari, lompat |
| Mouse | putar kamera, klik kiri buat mancing |
| F | tahan buat lempar kail, tekan pas pelampung tenggelam, tahan buat gulung |
| E | ngobrol, masuk toko, naik perahu |
| V | naik atau turun kendaraan |
| B, J, M | tas, buku catatan, peta |
| Esc | jeda |

Di HP semua tombol muncul di layar. Simpanan ada 5 slot plus autosave, disimpan di browser.

Tambahkan `#uji` di alamat buat mode tes: loop gambar berhenti dan fungsi permainan bisa dipanggil lewat `window.PH`.

## Isi
- `index.html` halaman, gaya tampilan, dan wadah menu
- `js/data.js` ikan, umpan, joran, toko, warga, cerita, lomba, festival
- `js/world.js` tanah, sungai, danau, laut, langit, cuaca, tanaman
- `js/town.js` bangunan kampung dan kota, dermaga, titik interaksi
- `js/ramai.js` rumah tambahan, kios, lalu lintas, pengunjung, dan hewan
- `js/peta.js` peta penuh, pencari rute, dan panah penunjuk jalan
- `js/umur.js` tahap umur dan bentuk badan pemain per level (anak 1, remaja 8, dewasa 20, tua 50)
- `js/char.js` karakter dan animasi
- `js/sculpt.js`: pemahat bentuk halus (SDF jadi mesh)
- `js/body.js`: kepala, rambut, baju, dan sepatu karakter
- `js/cloth.js`: bahan kain, kulit, rambut, dan mata
- `js/nature.js`: pohon, rumput, bunga, dan batu
- `js/vehicle.js`: bodi kendaraan dan hewan
- `js/models.js` ikan, joran, kendaraan, perahu, hewan
- `js/audio.js` musik dan efek suara
- `js/suara.js` suara warga (rekaman di `suara/`, daftar potongan di `js/suara-data.js`, cara bikinnya di `alat/suara/`)
- `js/life.js` jadwal warga, quest, lomba, cerita, rumah
- `js/fishing.js` mekanik mancing
- `js/player.js` gerak, kendaraan, perahu, kamera
- `js/ui.js`, `js/panels.js`, `js/studio.js` tampilan, toko, menu, pratinjau 3D
- `js/main.js` loading, input, dan putaran utama
- `test/` halaman untuk melihat model satu per satu
