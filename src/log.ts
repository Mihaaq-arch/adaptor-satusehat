// Catatan aman: hanya status + ID hasil. Tidak pernah mencatat isi data
// pasien atau NIK lengkap — log berisi data kesehatan adalah kebocoran kedua.
export function catat(resourceType: string, hasil: { status: string; id: string }) {
  console.log(`[kirim] ${resourceType} -> ${hasil.status}, id=${hasil.id}`);
}
