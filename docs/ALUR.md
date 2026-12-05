# Format Dokumentasi Alur (per resource)

Ekstraksi bersih berjalan lewat dokumentasi ini: agent/manusia membaca
implementasi lama, menuliskan PERILAKUNYA di sini — tanpa potongan kode asli.
Kode adaptor lalu ditulis mandiri dari dokumen ini.

Untuk setiap resource FHIR, isi:

1. **Sumber**: tabel/view asal + kolom yang dipakai (nama kolom saja).
2. **Mapping**: kolom -> field FHIR, termasuk peta istilah lokal ke baku
   (contoh: L -> male) dan aturan nilai kosong.
3. **Validasi sebelum kirim**: syarat yang membuat satu baris ditahan.
4. **Kirim**: urutan pemanggilan (satu per satu / batch), ketergantungan
   antar-resource (mis. Encounter menunggu Patient diterima).
5. **Respons & gagal**: kode respons yang dicatat, aturan coba-ulang,
   dan apa yang terjadi pada baris yang ditolak.
6. **Catatan**: hanya status + ID; tidak ada isi data pasien di log.

## Keamanan

- Kredensial hanya dari environment pemakai; dev/sandbox terpisah dari prod.
- Data uji selalu dummy. Data asli tidak keluar dari jaringan RS.
- Akses sumber berbatas pada tabel yang dibutuhkan adaptor saja.

## Uji side-by-side

Input sama diberikan ke implementasi lama dan adaptor baru; yang dibandingkan
adalah OUTPUT FHIR dan catatan responsnya — bukan teks kodenya. Selisih
dikembalikan sebagai pertanyaan aturan ke dokumentasi ini, lalu dokumen
diperbarui dan kode mandiri mengikuti.
