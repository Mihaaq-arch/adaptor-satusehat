# Arsitektur Acuan

Arsitektur ini adalah acuan pola untuk adaptor SATUSEHAT generik, digali
dari satu implementasi nyata yang sudah berjalan di lapangan lalu
digeneralisasi. Bukan salinan sistem tertentu: yang dipindahkan adalah
bentuk lapisannya, desain pencatatannya, dan aturan main pengirimannya.
Implementasi di tiap rumah sakit tetap ditulis mandiri dari dokumen ini.

## Gambaran umum

- Yang dikirim: data pasien, encounter, diagnosis, tanda vital, hasil lab,
  hasil radiologi, dan resep obat dari SIMRS sumber ke platform SATUSEHAT
  (FHIR R4).
- Kapan dikirim: SETELAH tindakan selesai atau pasien pulang, bukan
  real-time saat pendaftaran. Pengiriman adalah proses susulan yang bisa
  dijadwalkan dan diulang.
- Tujuan kirim hanya platform SATUSEHAT. Jalur ini tidak mengirim apa pun
  ke BPJS; bridging BPJS adalah jalur yang berbeda.
- Titik picu per jenis data: encounter (status kunjungan berubah atau
  pasien pulang), condition (diagnosis terisi), observation (tanda vital
  tercatat), lab (hasil keluar), radiologi (hasil keluar), medication
  (resep ditebus atau tanggal peresepan ada).

## Peta lapisan

Empat lapisan, arah ketergantungan satu arah ke bawah:

1. **Handler** (HTTP): menerima permintaan, memvalidasi bentuk masukan,
   memanggil service, membentuk respons. Tidak memuat logika bisnis.
2. **Service** (logika bisnis): aturan eligibility, urutan kirim, orkestrasi
   sinkronisasi, pencatatan status. Inilah lapisan yang memutuskan apa yang
   boleh dikirim dan apa yang ditahan.
3. **Client**: satu-satunya pintu ke API SATUSEHAT (autentikasi OAuth2,
   kirim dan cari resource FHIR). Tidak ada lapisan lain yang memanggil
   API SATUSEHAT secara langsung.
4. **Repo**: satu-satunya pintu ke basis data SIMRS sumber dan ke tabel
   tracker milik adaptor. Akses sumber berbatas pada tabel yang dibutuhkan.

Pola penyusun bersama yang ditarik ke satu tempat (bukan disalin per
resource):

- **Service sinkronisasi bersama**: satu orkestrator untuk semua resource,
  dengan pelapor kemajuan (progress reporter) agar sinkronisasi batch bisa
  dipantau.
- **Pembangun resource FHIR per jenis**: satu modul builder per resource
  (Encounter, Condition, Observation, DiagnosticReport, MedicationRequest,
  ImagingStudy), dipakai service, tidak dibangun ulang di handler.

## Desain tracker

Setiap resource yang akan, sedang, atau sudah dikirim dicatat di tabel
tracker milik adaptor, satu baris per resource (bukan per pasien). Kolom
minimal per baris:

- jenis resource (Encounter, Condition, Observation, Lab, Rad, Medication,
  master data)
- kunci sumber (nomor rawat / kunci baris di SIMRS sumber)
- tanggal layanan
- status: `pending`, `synced`, atau `failed` (ditambah `skipped` untuk
  baris yang sengaja ditahan oleh aturan, lihat ISU-LAPANGAN.md)
- nomor IHS hasil kirim (kosong sampai berhasil)
- pesan error terakhir (untuk status `failed`)

Tracker adalah sumber kebenaran operasional: layar pemantau, daftar ulang
kirim, dan laporan harian semuanya membaca dari sini, bukan dari log teks.

## Mode sinkronisasi

Empat mode, dipilih lewat parameter:

- `single`: satu nomor rawat.
- `batch`: sekumpulan nomor rawat dalam satu rentang.
- `date`: semua baris pada satu tanggal layanan.
- `all`: seluruh antrean yang masih `pending`.

Aturan cakupan kunjungan:

- Rawat jalan: satu encounter per kunjungan.
- Rawat inap: satu encounter per episode rawat inap; sub-resource
  (diagnosis, lab, rad, obat) menempel pada encounter episode itu, dan
  satu pasien bisa punya banyak sub-resource dalam satu encounter.

## Urutan dan ketergantungan kirim

- Encounter harus berhasil dulu. Condition, Observation, Lab, Rad, dan
  Medication untuk kunjungan yang sama tidak dikirim sebelum encounter-nya
  berstatus `synced`, karena semuanya merujuk ke encounter itu.
- Master data (Patient, Practitioner, Organization, Location) dicari dan
  dipetakan lebih dulu; resource klinis merujuk nomor IHS hasil pemetaan,
  bukan identifier lokal.

## Pemulihan duplikat

- Sebelum membuat resource baru, cari dulu di SATUSEHAT dengan kunci
  bisnisnya (identifier / nomor rawat + jenis resource).
- Jika resource sudah ada, ambil nomor IHS-nya, tulis ke tracker, tandai
  `synced`. Jangan kirim ulang. Kirim ulang buta menghasilkan duplikat di
  platform dan ditolak atau diterima sebagai resource kedua.
- Pola ini membuat mode `all` dan pengulangan batch aman dijalankan
  berkali-kali (idempoten dari sisi hasil akhir).

## Aturan eligibility (syarat boleh kirim)

Baris yang tidak memenuhi syarat ditahan di tracker sebagai `pending`
atau `skipped` dengan alasan, bukan dibuang diam-diam:

- **Encounter**: rawat jalan wajib ada diagnosis; rawat inap wajib ada
  diagnosis atau tindakan; IGD wajib ada diagnosis. Encounter rawat jalan
  tanpa diagnosis tidak dikirim sebagai selesai (lihat ISU-LAPANGAN.md
  soal status in-progress).
- **Lab**: hanya pemeriksaan yang sudah ada hasilnya, dan nomor order
  harus ada. Lab klinik (LPK) dan lab patologi anatomi (LPA) dibedakan
  jalurnya, tidak dicampur dalam satu pemetaan.
- **Radiologi**: hanya pemeriksaan yang sudah ada hasilnya, dan modality
  harus ada.
- **Medication**: hanya resep yang sudah ditebus, atau yang tanggal
  peresepannya terisi.
- **Pemetaan istilah**: kode lokal dipetakan ke terminologi baku (LOINC
  untuk lab dan radiologi, ICD-10 untuk diagnosis, KFA untuk obat).
  Jika satu kode lokal belum punya pemetaan, resource yang memakainya
  TIDAK dikirim. Mengirim kode lokal mentah lebih buruk daripada menahan
  barisnya sampai pemetaan dilengkapi.

## Pola master data

- Urutannya selalu: cari dulu, petakan, baru rujuk.
- Patient dicari di MPI berdasarkan NIK (atau kombinasi nama, tanggal
  lahir, gender; NIK ibu untuk bayi) untuk memperoleh nomor IHS. Patient
  pada dasarnya tidak dibuat bebas oleh fasyankes.
- Practitioner, Organization, dan Location mengikuti pola yang sama lewat
  registri masing-masing (MNI, MSI).
- Hasil pencarian disimpan sebagai tabel pemetaan lokal: identifier lokal
  berpasangan dengan nomor IHS. Penyimpanan ini milik adaptor, persis
  pola yang sama dengan pemetaan ID pada resource klinis.
- Pencarian dan pemetaan IHS ditulis SATU kali sebagai utilitas bersama;
  jangan diimplementasikan ulang per service (lihat ISU-LAPANGAN.md).

## Registry API internal (pola)

Adaptor menyediakan API internalnya sendiri untuk layar pemantau dan
operasi harian. Pola per kelompok resource (Encounter, Lab, Rad,
Medication) selalu empat bentuk yang sama:

- `GET /<kelompok>/list`: daftar tracker per tanggal.
- `POST /<kelompok>/sync`: sinkronisasi satu nomor rawat.
- `POST /<kelompok>/batch`: sinkronisasi batch per tanggal.
- `GET/POST /<kelompok>/mapping`: baca dan ubah pemetaan kode lokal.

Ditambah: `GET /<kelompok>/log` dan `GET /<kelompok>/status/check` untuk
Encounter, endpoint master data (`GET /master/organization|location|
practitioner|patient`), dan `GET/POST /settings`. Radiologi punya satu
jalur tambahan untuk ImagingStudy: daftar tracker dan sync khusus per
nomor rawat (jalur ulang DICOM, lihat ISU-LAPANGAN.md).

## Layar pemantau (pola antarmuka)

Satu halaman per kelompok resource (Dashboard, Encounter, Lab, Rad, Med,
Mapping, Settings) dengan pola yang sama di semua halaman: tabel tracker
dengan pagination, tombol sync, pemilih tanggal, pencarian dan filter,
serta tiga keadaan yang selalu tersedia: loading, error, dan empty.
Komponen untuk tiga keadaan ini dan pagination dibuat sekali sebagai
komponen bersama.
