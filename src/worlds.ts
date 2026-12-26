import { vocabulary } from "./learning.ts";
import recordings from "./recordings.json" with { type: "json" };

function object(name: string, x: number, y: number, w: number, h: number) {
  const row = vocabulary.find((r) => r[2] === name);
  if (!row) throw Error("Missing word: " + name);
  const clip = (recordings as Record<string, string>)[row[0]];
  return { row, clip, x, y, w, h };
}
// Percentages within each illustrated cassette window. Keep hit areas larger than the star.
export const scenes = [
  {
    id: 0,
    face: [51, 28],
    items: [
      object("Flower", 13, 46, 27, 59),
      object("House", 85, 39, 29, 63),
      object("Road", 53, 89, 46, 22),
    ],
  },
  {
    id: 1,
    face: [46, 29],
    items: [
      object("Clock", 19, 22, 25, 42),
      object("Coffee", 19, 75, 26, 44),
      object("Water", 87, 65, 24, 56),
    ],
  },
  {
    id: 2,
    face: [51, 22],
    items: [
      object("Tomato", 22, 66, 32, 47),
      object("Carrot", 54, 72, 26, 46),
      object("Eggplant", 83, 67, 29, 43),
    ],
  },
  {
    id: 4,
    face: [73, 32],
    items: [
      object("Bus", 27, 50, 51, 56),
      object("Ticket", 88, 40, 21, 36),
      object("Road", 43, 91, 42, 18),
    ],
  },
  {
    id: 5,
    face: [49, 29],
    items: [
      object("Bag", 22, 65, 29, 58),
      object("Book", 54, 82, 32, 35),
      object("Pencil", 84, 83, 24, 33),
    ],
  },
  {
    id: 6,
    face: [45, 26],
    items: [
      object("Water", 16, 70, 24, 51),
      object("Clock", 81, 20, 22, 36),
      object("Chair", 86, 70, 25, 53),
    ],
  },
];
export const wordKey = (id: number, name: string) => id + "-" + name;
export const tracks = scenes.flatMap((s) =>
  s.items.map((o) => wordKey(s.id, o.row[2])),
);
export const progressKey = "swalpa-play-stars-1";
export function readStars(): Set<string> {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey) ?? "[]");
    return new Set(
      tracks.filter((k) => Array.isArray(saved) && saved.includes(k)),
    );
  } catch {
    return new Set();
  }
}
