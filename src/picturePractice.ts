import type { Card } from "./topics.ts";
import type { Book } from "./learning.ts";

export const pictureCount = (cards: Card[], saved: Book) =>
  cards.filter((c) => saved[c.row[0]]?.picture?.correct).length;

export function photos(card: Card) {
  return [card.art, ...(card.variants ?? [])];
}

// Start with at most two missed words. Let new words through even after a hard round.
// When all have been tried, prefer the least practised and least recent ones.
export function pictureRound(cards: Card[], saved: Book, retry?: number) {
  const stats = (i: number) => saved[cards[i].row[0]]?.picture;
  const order = cards.map((_, i) => i);
  const missed = order
    .filter((i) => stats(i) && !stats(i)?.correct)
    .sort((a, b) => stats(a)!.last - stats(b)!.last);
  const fresh = order.filter((i) => !stats(i));
  const known = order
    .filter((i) => stats(i)?.correct)
    .sort(
      (a, b) =>
        stats(a)!.attempts - stats(b)!.attempts ||
        stats(a)!.last - stats(b)!.last,
    );
  const forced = retry !== undefined && cards[retry] ? [retry] : [];
  return [
    ...new Set([
      ...forced,
      ...missed.slice(0, 2),
      ...fresh,
      ...missed,
      ...known,
    ]),
  ].slice(0, 8);
}

export function roundArt(card: Card, saved: Book) {
  const art = photos(card);
  return art[(saved[card.row[0]]?.picture?.attempts ?? 0) % art.length];
}
