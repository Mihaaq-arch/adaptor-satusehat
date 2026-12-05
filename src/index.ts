// Alur adaptor: ambil -> mapping -> kirim -> catat. Satu irisan: Patient.
import { sumberDummy } from "./sumber.js";
import { keFhirPasien } from "./mapping/patient.js";
import { kirim } from "./kirim.js";
import { catat } from "./log.js";

for (const baris of await sumberDummy.ambilPasien()) {
  const fhir = keFhirPasien(baris);
  console.log(JSON.stringify(fhir, null, 2));
  catat("Patient", await kirim(fhir));
}
