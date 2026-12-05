// Config per RS - satu-satunya bagian yang diganti di RS lain.
// Kredensial TIDAK di sini; dibaca dari environment (.env pemakai).
export const config = {
  kolom: { nik: "no_ktp", nama: "nm_pasien", lahir: "tgl_lahir", jk: "jns_kelamin" },
  gender: { L: "male", P: "female" } as Record<string, string>,
  tujuan: process.env.SATUSEHAT_BASE_URL ?? "https://api-satusehat-stg.dto.kemkes.go.id/fhir-r4/v1",
};
