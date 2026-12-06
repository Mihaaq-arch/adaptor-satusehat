# Format Dokumentasi Alur (per resource)

Ekstraksi bersih berjalan lewat dokumentasi ini: agent/manusia membaca
implementasi lama, menuliskan PERILAKUNYA di sini - tanpa potongan kode asli.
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
adalah OUTPUT FHIR dan catatan responsnya - bukan teks kodenya. Selisih
dikembalikan sebagai pertanyaan aturan ke dokumentasi ini, lalu dokumen
diperbarui dan kode mandiri mengikuti.

---

# Stub Alur per Resource (dari arsitektur acuan)

Bagian ini ditambahkan kemudian dari dokumen ARSITEKTUR-ACUAN.md: kerangka
alur untuk empat resource, mengikuti enam poin format di atas. Isinya
struktur dan aturan saja, digeneralisasi dari pola implementasi nyata;
nama tabel dan kolom konkret diisi saat adaptor diterapkan di satu rumah
sakit. Detail lapisan, tracker, dan eligibility ada di
ARSITEKTUR-ACUAN.md; jebakan lapangan ada di ISU-LAPANGAN.md.

## Encounter

1. **Sumber**: tabel kunjungan SIMRS sumber (rawat jalan, rawat inap, IGD)
   + tabel diagnosis dan tindakan yang menempel pada kunjungan itu.
2. **Mapping**: kunjungan -> Encounter; kelas kunjungan (ralan / ranap /
   IGD) -> class; nomor IHS Patient, Practitioner, Organization, dan
   Location diambil dari pemetaan master data, bukan dari identifier
   lokal.
3. **Validasi sebelum kirim**: ralan wajib ada diagnosis; ranap wajib ada
   diagnosis atau tindakan; IGD wajib ada diagnosis. Yang belum memenuhi
   ditahan di tracker, tidak dikirim sebagai selesai.
4. **Kirim**: satu encounter per kunjungan ralan, satu per episode ranap.
   Encounter adalah resource pertama yang dikirim untuk kunjungannya;
   semua resource lain menunggu encounter ini `synced`.
5. **Respons & gagal**: sebelum membuat, cari dulu encounter yang sama di
   platform; jika sudah ada, ambil nomor IHS-nya (pemulihan duplikat).
   Gagal dicatat di tracker dengan pesan error; coba-ulang lewat mode
   sync yang sama aman karena pencarian mendahului pembuatan.
6. **Catatan**: tracker Encounter adalah induk status kunjungan; layar
   pemantau membaca daftar dan log per encounter dari tracker ini.

## Lab (Observation + DiagnosticReport)

1. **Sumber**: tabel order lab + tabel hasil lab SIMRS sumber; dibedakan
   jalur lab klinik (LPK) dan lab patologi anatomi (LPA).
2. **Mapping**: kode pemeriksaan lokal -> LOINC lewat tabel pemetaan lab;
   nilai hasil -> Observation; satu order -> satu DiagnosticReport yang
   merujuk Observation-Observation-nya dan Encounter induknya.
3. **Validasi sebelum kirim**: hanya yang sudah ada hasilnya; nomor order
   harus ada (resolusi dua tingkat untuk ranap, lihat ISU-LAPANGAN.md);
   kode lokal tanpa pemetaan LOINC berarti baris ditahan.
4. **Kirim**: setelah Encounter induk `synced`. Urutan dalam satu order:
   Observation dulu, lalu DiagnosticReport yang merujuknya.
5. **Respons & gagal**: duplikat dicek per nomor order sebelum kirim;
   baris ditolak dicatat `failed` dengan pesan error, baris tanpa
   pemetaan dicatat `skipped` dengan alasan, keduanya tetap di tracker.
6. **Catatan**: pemetaan LOINC lab dikelola lewat endpoint mapping
   kelompok lab (baca dan ubah), bukan diubah di kode.

## Radiologi (ImagingStudy + DiagnosticReport)

1. **Sumber**: tabel order radiologi + tabel hasil radiologi SIMRS
   sumber, termasuk modality pemeriksaan dan rujukan citra DICOM bila
   ada.
2. **Mapping**: kode pemeriksaan lokal -> LOINC dan modality lewat tabel
   pemetaan rad; hasil baca -> DiagnosticReport; citra -> ImagingStudy.
3. **Validasi sebelum kirim**: hanya yang sudah ada hasilnya; modality
   harus ada; kode lokal tanpa pemetaan berarti baris ditahan.
4. **Kirim**: setelah Encounter induk `synced`. DiagnosticReport dan
   ImagingStudy adalah dua jalur terpisah: kegagalan jalur citra tidak
   menggugurkan laporan bacanya.
5. **Respons & gagal**: ImagingStudy tergantung prasarana luar (binary
   konverter, endpoint repositori citra, pengaturan path); kegagalannya
   dicatat `failed` dengan alasan prasarana dan bisa dikirim ulang lewat
   jalur sync khusus ImagingStudy per nomor rawat. Duplikat dicek sebelum
   kirim ulang.
6. **Catatan**: status jalur citra tampil terpisah dari status laporan di
   halaman Rad, supaya citra yang tidak terkirim tidak terlihat beres.

## Medication (MedicationRequest + MedicationDispense)

1. **Sumber**: tabel resep obat SIMRS sumber + catatan penebusan /
   penyerahan obatnya.
2. **Mapping**: kode obat lokal -> KFA lewat tabel pemetaan; resep ->
   MedicationRequest dengan authoredOn dari tanggal peresepan di sumber;
   penebusan -> MedicationDispense yang merujuk request-nya.
3. **Validasi sebelum kirim**: hanya resep yang sudah ditebus, atau yang
   tanggal peresepannya terisi. Tanggal peresepan kosong berarti ditahan;
   authoredOn tidak pernah diisi waktu sinkronisasi (lihat
   ISU-LAPANGAN.md).
4. **Kirim**: setelah Encounter induk `synced`; MedicationRequest sebelum
   MedicationDispense untuk resep yang sama.
5. **Respons & gagal**: duplikat dicek per nomor resep sebelum kirim;
   kegagalan dan lewatan tercatat di tracker dengan status dan alasan.
6. **Catatan**: kelompok ini tidak punya endpoint mapping sendiri di
   registry acuan; pemetaan KFA dikelola bersama pemetaan terminologi
   umum dan dicatat perubahannya.
