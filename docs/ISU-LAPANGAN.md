# Isu Lapangan yang Diketahui

Daftar periksa dari pengalaman satu implementasi nyata. Setiap butir
adalah jebakan yang sudah terbukti terjadi di lapangan; implementasi baru
wajib memeriksa dirinya terhadap daftar ini sebelum jalan. Format per
butir: gejala, akibat, perbaikan.

## Pengiriman dan isi resource

- [ ] **Tanggal resep (authoredOn) terisi waktu sinkronisasi.**
  Gejala: tanggal peresepan tidak diambil dari basis data sumber, lalu
  diisi waktu saat ini sebagai jalan pintas.
  Akibat: authoredOn MedicationRequest selalu sama dengan waktu kirim,
  bukan tanggal resep sebenarnya; data klinis jadi salah secara diam-diam.
  Perbaikan: query tanggal peresepan dari tabel resep sumber. Jika kolom
  itu kosong, tahan barisnya sebagai `skipped` dengan alasan, jangan
  mengarang tanggal.

- [ ] **Encounter rawat jalan terkirim berstatus in-progress.**
  Gejala: encounter tanpa diagnosis tetap dikirim, dan karena diagnosis
  kosong statusnya jatuh ke in-progress.
  Akibat: platform menerima encounter yang tidak pernah selesai;
  diagnosis yang menyusul kemudian tidak otomatis memperbaikinya.
  Perbaikan: tahan encounter rawat jalan tanpa diagnosis di tracker
  (aturan eligibility di ARSITEKTUR-ACUAN.md), kirim hanya setelah
  diagnosis ada dan status bisa finished.

- [ ] **Tanda vital tidak valid hilang tanpa catatan.**
  Gejala: nilai tensi berbentuk "0/0", "-", atau non-numerik gagal diurai,
  lalu observation-nya dilewati begitu saja.
  Akibat: tidak ada error, tidak ada baris tracker; dari luar terlihat
  seperti pasien memang tidak punya tanda vital.
  Perbaikan: setiap nilai yang dilewati dicatat di tracker sebagai
  `skipped` dengan alasan "nilai tidak valid" dan nilai mentahnya, supaya
  bisa dihitung dan ditindaklanjuti.

## Pencarian dan ketergantungan antar baris

- [ ] **Nomor order lab pada pasien rawat inap.**
  Gejala: order lab dicatat di bawah nomor rawat yang berbeda dari
  episode rawat inapnya, sehingga pencarian satu tingkat tidak menemukan
  nomor order.
  Akibat: lab yang sebenarnya punya order terlihat tidak punya order dan
  tertahan selamanya.
  Perbaikan: resolusi dua tingkat: cari nomor order dalam encounter yang
  sama dulu; jika tidak ada, cari dalam pasien yang sama lintas encounter.
  Catat tingkat mana yang berhasil di tracker.

- [ ] **Pemeriksaan status hanya menjangkau sebagian resource.**
  Gejala: fungsi cek status di platform hanya melayani Encounter,
  Condition, dan Observation.
  Akibat: status Lab, Rad, dan Medication di platform tidak pernah
  terverifikasi; pemulihan duplikat untuk ketiganya berjalan buta.
  Perbaikan: cek status dan pemulihan duplikat dibuat generik per jenis
  resource sejak awal, bukan per resource satu-satu.

## Jalur khusus: ImagingStudy / DICOM

- [ ] **ImagingStudy tergantung prasarana luar dan gagal diam-diam.**
  Gejala: jalur ImagingStudy sudah tertulis lengkap, tetapi hanya jalan
  bila tiga hal tersedia: binary konverter DICOM terpasang, endpoint
  repositori pencitraan nasional yang menerima unggahan STOW-RS, dan
  pengaturan path (lokasi binary dan basis path citra lama) terisi. Bila
  satu saja absen, jalur ini gagal, tercatat hanya di log, dan tidak
  menggugurkan DiagnosticReport / ServiceRequest pendampingnya.
  Akibat: dari layar pemantau, radiologi terlihat beres padahal citranya
  tidak pernah terkirim.
  Perbaikan: kegagalan prasarana ditulis ke tracker sebagai `failed`
  dengan alasan yang menyebut prasarana mana yang absen, dan ditampilkan
  di halaman Rad sebagai status tersendiri, terpisah dari kegagalan data.
  Tombol kirim ulang khusus jalur ini disediakan di halaman yang sama.

## Duplikasi yang harus dicegah sejak awal

Butir-butir ini bukan bug, melainkan pola penyalinan yang terbukti muncul
di implementasi nyata dan membuat perawatan mahal:

- [ ] Komponen keadaan loading, error, dan empty disalin per halaman.
  Buat satu komponen bersama.
- [ ] Komponen pagination disalin per halaman. Buat satu komponen bersama.
- [ ] Fungsi pencarian data nakes berdasarkan NIP / identifier ditulis di
  dua tempat (repo encounter dan repo lain). Satu fungsi bersama di repo
  master data.
- [ ] Resolusi nomor IHS diimplementasikan ulang per service. Satu
  utilitas bersama; semua service memanggilnya.
- [ ] Pengambilan pengaturan dilakukan lewat dua jalur (lewat service dan
  langsung ke repo). Satu jalur saja: lewat service.
- [ ] Pemeriksaan duplikat encounter dilakukan di dua lapisan (builder
  FHIR dan client). Pemeriksaan tinggal di satu lapisan: service, sebelum
  builder dipanggil (pola pemulihan duplikat di ARSITEKTUR-ACUAN.md).

## Aturan umum yang lahir dari isu di atas

1. Tidak ada kegagalan yang hanya tercatat di log teks. Semua kegagalan
   dan semua lewatan (skip) berakhir di tracker dengan status dan alasan.
2. Nilai yang tidak ada di sumber tidak diganti nilai karangan (tanggal,
   angka, kode). Barisnya ditahan, bukan dilengkapi dengan tebakan.
3. Pemeriksaan prasarana (binary, endpoint, path) dilakukan saat adaptor
   start dan hasilnya ditampilkan, bukan ditemukan saat kirim pertama.
