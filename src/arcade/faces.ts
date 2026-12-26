import type { DriverStyle } from "./ride.ts";

/** What Sarvam Prism can pick for each reply, and when each one applies. */
export const feelings = {
  neutral: "Plain information or an ordinary question.",
  smiling: "Friendly, welcoming, agreeing, pleased or thankful.",
  laughing: "Joking, teasing playfully or amused by something funny.",
  confused:
    "Puzzled, unsure what the learner meant, or asking them to clarify.",
  surprised: "Shocked or amazed, for example by a very low offer or big news.",
  sorry: "Sympathetic, apologetic, worried or sad.",
  sly: "Bargaining cleverly, hinting or pushing for a better deal.",
  angry: "Annoyed, impatient, offended or scolding.",
} as const;
export type Feeling = keyof typeof feelings;
export type Face = Exclude<Feeling, "neutral"> | "stern";

const usual: Record<DriverStyle, Face> = {
  Natural: "smiling",
  Filmy: "smiling",
  Warm: "smiling",
  Strict: "stern",
  Cunning: "sly",
  Rude: "angry",
};
/** The tone sets the usual face. Strong moments show through any tone. */
export function faceFor(
  style: DriverStyle,
  feeling?: Feeling,
  unclear?: boolean,
  foul?: boolean,
): Face {
  if (foul) return "angry";
  if (unclear) return "confused";
  switch (feeling) {
    case undefined:
    case "neutral":
    case "smiling":
      return usual[style];
    case "sly":
      // Bargaining is part of the job. A warm seller smiles through it.
      return usual[style];
    case "angry":
      return style === "Cunning"
        ? "sly"
        : style === "Strict"
          ? "stern"
          : style === "Rude"
            ? "angry"
            : "sorry";
    default:
      return feeling;
  }
}
