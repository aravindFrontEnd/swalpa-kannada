import type { Progress } from "./progress.ts";

/** Ten points for a star, and one for each Kannada word Saaras heard you say. */
export const starPoints = 10;
export const allStars = 18;
export function score({ stars, spoken }: Progress) {
  const words = Object.values(spoken).reduce((sum, count) => sum + count, 0);
  return { stars: Math.min(allStars, stars.length), words, total: Math.min(allStars, stars.length) * starPoints + words };
}
/** A short name for the board: letters in any script, numbers and spaces. */
export function readName(value: unknown) {
  if (typeof value !== "string" || value.length > 60) return;
  const name = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} \u200c\u200d]{1,19}$/u.test(name) ? name : undefined;
}
export type Place = { name: string; score: number; rank: number; me: boolean };
