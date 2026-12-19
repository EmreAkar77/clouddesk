const sets = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnopqrstuvwxyz",
  number: "23456789",
  symbol: "!@#$%^&*()-_=+[]{}",
};

export type CharacterSet = keyof typeof sets;

export function generatePassword(length: number, enabled: CharacterSet[]): string {
  const alphabet = enabled.map((key) => sets[key]).join("");
  if (!Number.isInteger(length) || length < 1 || length > 128) throw new Error("Parola uzunluğu geçersiz.");
  if (!alphabet || !enabled.length) throw new Error("En az bir karakter türü seçin.");
  const ceiling = Math.floor(256 / alphabet.length) * alphabet.length;
  let result = "";
  const bytes = new Uint8Array(Math.max(32, length * 2));
  while (result.length < length) {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < ceiling) result += alphabet[byte % alphabet.length];
      if (result.length === length) break;
    }
  }
  return result;
}
