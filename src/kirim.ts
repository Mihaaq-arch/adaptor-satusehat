// Colokan pengirim. Versi uji coba: simulasi sandbox, tidak mengirim apa pun.
// Versi nyata memakai kredensial RS dari environment dan HTTPS ke `config.tujuan`.
export async function kirim(resource: object): Promise<{ status: string; id: string }> {
  void resource;
  return { status: "diterima (simulasi)", id: "satusehat-123" };
}
