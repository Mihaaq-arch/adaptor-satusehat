# Referensi Resmi yang Dipelajari

Adaptor ini mengikuti spesifikasi SATUSEHAT (DTO Kemenkes), bukan menebak:

- **Standar**: HL7 FHIR R4 (4.0.1), REST API JSON, OAuth 2.0
  `client_credentials` — client_id/client_secret terikat pada 1 Organization ID.
- **Playbook per use case** (DTO Kemenkes): dokumen panduan integrasi per
  modul pelayanan (mis. resume medis rawat jalan) + API collection (Postman)
  pendampingnya. Versi playbook yang dipakai harus dicatat per resource.
- **Profil resource**: Organization, Location, Practitioner, Patient,
  Encounter, Condition, Observation, Procedure, MedicationRequest,
  MedicationDispense, dst. sesuai playbook use case-nya.
- **Terminologi**: ICD-10 (diagnosis), ICD-9-CM (prosedur), LOINC
  (lab/radiologi), SNOMED-CT (istilah klinis), KFA (farmasi/alkes), DICOM
  (gambar radiologi).
- **Master data**: MPI (pasien, berbasis NIK), MSI (sarana), MNI (nakes) —
  entitas dicari dulu di SATUSEHAT, dibuat hanya jika belum ada, dan ID
  hasilnya (nomor IHS) dipetakan di sisi pemakai.
- **Lingkungan**: sandbox/development, staging, production — kredensial dan
  Organization ID berbeda per lingkungan, tidak dicampur.
- Sumber: dokumentasi di satusehat.kemkes.go.id (ReST API, panduan
  registrasi, playbook DTO Kemenkes).

Yang masih harus dipastikan dari implementasi nyata (Kulir): versi playbook
per use case, urutan & ketergantungan pengiriman antar-resource, pola Bundle,
kode error yang benar-benar ditemui, dan perbedaan sandbox vs prod di lapangan.
Daftar lengkapnya ada di pesan kebutuhan yang dikirim ke Kulir.
