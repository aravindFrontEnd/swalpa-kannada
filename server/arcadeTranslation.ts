import { ApiError } from "./schemas.ts";
import type { Move } from "../src/arcade/ride.ts";

type Sarvam = (path: string, body: object) => Promise<any>;
export function numbers(value: string) {
  return (
    value
      .replace(/[೦-೯௦-௯]/gu, (d) =>
        String(d.charCodeAt(0) - (d >= "೦" ? 0xce6 : 0xbe6)),
      )
      .replace(/(\d),(?=\d)/g, "$1")
      .match(/\d+(?:\.\d+)?/g) ?? []
  );
}

function checked(source: string, output: unknown, script: RegExp) {
  if (typeof output !== "string" || !output.trim() || !script.test(output))
    throw new ApiError(502, "Incomplete translation. Please try again.");
  const expected = numbers(source);
  if (expected.length && expected.join("|") !== numbers(output).join("|"))
    throw new ApiError(
      502,
      "The translation changed a number. Please repeat the amount.",
    );
  return output.trim();
}

// No chat state, role, prior translations or fare ever enter these requests.
export async function translateMessage(
  input: string,
  sarvam: Sarvam,
): Promise<Move> {
  if (!/\p{L}/u.test(input)) return { kannada: input, roman: input };
  const native = /[ಅ-ಹ]/u.test(input) && !/[a-z஀-௿]/iu.test(input);
  const kannada = native
    ? input
    : checked(
        input,
        (
          await sarvam("/translate", {
            input,
            source_language_code: /[஀-௿]/u.test(input) ? "ta-IN" : "en-IN",
            target_language_code: "kn-IN",
            model: "sarvam-translate:v1",
            numerals_format: "international",
          })
        ).translated_text,
        /[ಅ-ಹ]/u,
      );
  const roman = checked(
    kannada,
    (
      await sarvam("/transliterate", {
        input: kannada,
        source_language_code: "kn-IN",
        target_language_code: "en-IN",
        numerals_format: "international",
      })
    ).transliterated_text,
    /[A-Za-z]/,
  );
  return { kannada, roman };
}
