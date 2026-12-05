# Adaptor SatuSehat (Kerangka Uji Coba)

Mesin adaptor generik: **ambil data → mapping → susun FHIR → kirim → catat hasil**.
Ditulis ulang mandiri dalam TypeScript sebagai implementasi acuan.
Yang berubah per RS hanya **config** — bukan mesinnya.

Status: kerangka uji coba. Irisan pertama: **Patient**. Pengirim masih simulasi
sandbox; tidak ada kredensial, tidak ada data pasien asli di repo ini.

## Menjalankan

```bash
npm install
npm run coba
```

Output: resource FHIR Patient dari data dummy + catatan kirim (status + ID saja).

## Struktur

- `src/config.ts` — config per RS: peta kolom, peta istilah, alamat tujuan.
  Kredensial dibaca dari environment (lihat `.env.example`), tidak ditulis di kode.
- `src/sumber.ts` — colokan sumber data (interface + sumber dummy).
  Implementasi RS mengganti colokan ini dengan pembaca SIMRS mereka.
- `src/mapping/patient.ts` — mapping satu resource FHIR.
- `src/kirim.ts` — colokan pengirim ke SatuSehat (simulasi sandbox).
- `src/log.ts` — catatan aman: hanya status + ID, tidak pernah isi data pasien.
- `src/index.ts` — rangkaian alurnya.
- `docs/ALUR.md` — format dokumentasi alur untuk resource berikutnya.

## Keamanan

- Secret tidak masuk kode/repo; dev selalu data dummy; log tidak berisi NIK
  lengkap atau isi rekam medis. Lihat `docs/ALUR.md` bagian keamanan.
