# Model Blender Pemancing Handal

Semua orang, baju, rambut, sepatu, ikan, dan alat pancing dibangun dari script di folder ini, jadi revisi cukup ubah angkanya lalu bangun ulang bagian itu saja.

| Mau ubah | File |
| --- | --- |
| Muka, mata, rambut, janggut | `kepala.py`, `orang1.py` |
| Baju, celana, sepatu, celemek | `badan.py` |
| Jalan, lari, diam, lempar, gulung | `gerak.py` |
| Ikan, joran, reel, pelampung | `ikan.py` |
| Daftar bagian dan cara ekspor | `ekspor.py`, `pabrik.py` |

## Di Blender laptop

File scene: `pemancing-handal.blend` di folder script laptop, scene "Pemancing Handal".

1. Salin script yang berubah ke folder itu, lalu jalankan `muat.py`.
2. `pabrik.mulai(['atasan_hoodie'])` membangun ulang bagian itu saja. Tanpa isi, semuanya dibangun.
3. `gerak.pemain()` memasang rangka dan menulis ulang gerakannya.
4. Hasilnya `orang-data.js` dan `gerak-data.js`, taruh di `js/`.

Hasil tiap bagian disimpan di `gudang.pkl`, jadi sesudah Blender ditutup pun revisi cukup membangun bagian yang berubah.
