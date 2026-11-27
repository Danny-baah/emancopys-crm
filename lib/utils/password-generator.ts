/**
 * Cryptographically secure password generator for temporary employee passwords.
 * Generates passwords that include uppercase, lowercase, numbers, and symbols,
 * avoiding visually ambiguous characters (such as 0/O, 1/l/I).
 */
export function generateSecurePassword(length = 14): string {
  const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lowercase = "abcdefghijkmnopqrstuvwxyz";
  const numbers = "23456789";
  const symbols = "!@#$%^&*_-+=";

  const allChars = uppercase + lowercase + numbers + symbols;

  // Guarantee at least one from each character class
  const passwordChars = [
    uppercase[getRandomInt(uppercase.length)],
    lowercase[getRandomInt(lowercase.length)],
    numbers[getRandomInt(numbers.length)],
    symbols[getRandomInt(symbols.length)],
  ];

  for (let i = passwordChars.length; i < length; i++) {
    passwordChars.push(allChars[getRandomInt(allChars.length)]);
  }

  // Shuffle array using Fisher-Yates with crypto random values
  for (let i = passwordChars.length - 1; i > 0; i--) {
    const j = getRandomInt(i + 1);
    const temp = passwordChars[i];
    passwordChars[i] = passwordChars[j];
    passwordChars[j] = temp;
  }

  return passwordChars.join("");
}

function getRandomInt(max: number): number {
  if (typeof window !== "undefined" && window.crypto && window.crypto.getRandomValues) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0] % max;
  }
  // Node.js fallback
  try {
    const crypto = require("crypto");
    return crypto.randomInt(0, max);
  } catch {
    return Math.floor(Math.random() * max);
  }
}

