/** One Sarvam request: which product, when it began and how long it took, in milliseconds. */
export type Step = { product: Product; at: number; ms: number };
export const products = {
  saaras: "Saaras v4",
  chat: "Sarvam 105B",
  prism: "Sarvam Prism",
  translate: "Sarvam Translate",
  bulbul: "Bulbul v3",
} as const;
export type Product = keyof typeof products;
const paths: Record<string, Product> = {
  "/speech-to-text": "saaras",
  "/v2/chat/completions": "chat",
  "/v2/systemone": "prism",
  "/translate": "translate",
  "/transliterate": "translate",
  "/text-lid": "translate",
};
export const productFor = (path: string): Product | undefined => paths[path];

/** One row for each product, in the order they started, placed along the whole turn. */
export function timeline(steps: Step[]) {
  const end = Math.max(1, ...steps.map(({ at, ms }) => at + ms));
  const rows = new Map<Product, Step[]>();
  for (const step of [...steps].sort((a, b) => a.at - b.at))
    rows.set(step.product, [...(rows.get(step.product) ?? []), step]);
  return {
    seconds: end / 1000,
    rows: [...rows].map(([product, own]) => {
      // Requests side by side only count once.
      let busy = 0, until = 0;
      for (const { at, ms } of own) {
        busy += Math.max(0, at + ms - Math.max(at, until));
        until = Math.max(until, at + ms);
      }
      return {
        product,
        requests: own.length,
        seconds: busy / 1000,
        bars: own.map(({ at, ms }) => ({ left: (at / end) * 100, width: Math.max(1.5, (ms / end) * 100) })),
      };
    }),
  };
}
