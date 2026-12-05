import { config } from "../config.js";

// Mapping murni: baris SIMRS -> resource FHIR Patient. Tanpa efek samping.
export function keFhirPasien(baris: Record<string, string>) {
  const k = config.kolom;
  return {
    resourceType: "Patient",
    identifier: [{ system: "https://fhir.kemkes.go.id/id/nik", value: baris[k.nik] }],
    name: [{ text: baris[k.nama] }],
    gender: config.gender[baris[k.jk]],
    birthDate: baris[k.lahir],
  };
}
