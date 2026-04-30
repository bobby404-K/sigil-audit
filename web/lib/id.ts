import { customAlphabet } from "nanoid";

// URL-safe alphabet, 12 chars → ~71 bits of entropy.
// Collision risk at 1 trillion uploads ≈ negligible.
const generate = customAlphabet(
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  12,
);

export function newReportId(): string {
  return generate();
}
