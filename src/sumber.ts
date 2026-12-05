// Colokan sumber data. Implementasi nyata RS membaca SIMRS lewat interface ini.
export interface SumberData {
  ambilPasien(): Promise<Record<string, string>[]>;
}

// Sumber dummy untuk uji coba — data karangan, bukan data pasien.
export const sumberDummy: SumberData = {
  async ambilPasien() {
    return [
      { no_ktp: "7371000000000001", nm_pasien: "Contoh Pasien", tgl_lahir: "1990-05-12", jns_kelamin: "L" },
    ];
  },
};
