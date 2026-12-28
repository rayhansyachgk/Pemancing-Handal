# Suara warga

Semua suara direkam sekali lewat Gemini TTS, terus dipasang sebagai mp3 di `suara/`. Gamenya nggak pernah manggil Gemini.

Urutannya, semua kerja di `/tmp/suara/` (bikin dulu, plus `wav/`):
1. `baris.mjs` ngumpulin kalimat dari `js/` dan masang ucapan Jepangnya dari `jepang.json` (`baris.json`). Kalimat baru harus ditambahin dulu di `jepang.json`.
2. `rekam.py` ngerekam dua suara per permintaan. API key disimpan sebagai Network secret environment (`generativelanguage.googleapis.com`, header `x-goog-api-key`), atau di `/tmp/suara/.kunci`. Jangan pernah masuk repo. Kuota gratis: 3 per menit, 10 per hari tiap model.
3. `dengar.py <model> <nama...>` minta Gemini nyatet jam tiap kalimat.
4. `ekspor.py` motong, buang yang suaranya ketuker, terus nulis `suara/*.mp3` dan `js/suara-data.js`. Butuh `atur.json` (`{}` boleh).

Kalimat baru yang belum direkam tetap bunyi: game milih potongan lain dari orang yang sama yang rasa dan panjangnya mirip.
