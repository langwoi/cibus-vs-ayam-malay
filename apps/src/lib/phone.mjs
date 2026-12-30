export function normalizeIndonesianPhoneNumber(value) {
  const input = String(value ?? "").trim();
  const digits = input.replace(/[^0-9]/g, "");
  let normalized;

  if (input.startsWith("+62")) normalized = `+62${digits.slice(2).replace(/^0/, "")}`;
  else if (digits.startsWith("62")) normalized = `+62${digits.slice(2).replace(/^0/, "")}`;
  else if (digits.startsWith("0")) normalized = `+62${digits.slice(1)}`;
  else throw new Error("Nomor WhatsApp harus menggunakan awalan 08, 62, atau +62.");

  if (!/^\+62[0-9]{8,13}$/.test(normalized)) {
    throw new Error("Masukkan nomor WhatsApp Indonesia yang valid.");
  }
  return normalized;
}

export function isNormalizedIndonesianPhoneNumber(value) {
  return /^\+62[0-9]{8,13}$/.test(String(value ?? ""));
}
