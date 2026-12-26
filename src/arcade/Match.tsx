import { BadgeCheck, CircleAlert } from "lucide-react";

/**
 * Sarvam's yes/no answer to "does the Kannada mean the same?".
 * Tap it to read what the Kannada says when it is translated back.
 */
export function Match({
  score,
  meaning,
}: {
  score?: number;
  meaning?: string;
}) {
  if (score === undefined) return null;
  const level = score >= 0.8 ? "good" : score >= 0.5 ? "unsure" : "poor";
  const answer = (
    <>
      {level === "good" ? <BadgeCheck size={16} /> : <CircleAlert size={16} />}
      <span>
        <span className="match-description">
          Same meaning? <b>{score >= 0.5 ? "Yes" : "No"}</b> ·{" "}
        </span>
        {/* Rounded down, so it never claims a perfect 100. */}
        {Math.min(99, Math.floor(score * 100))}%
      </span>
    </>
  );
  if (!meaning) return <p className={"match " + level}>{answer}</p>;
  return (
    <details className="checked" open={level !== "good"}>
      <summary className={"match " + level}>{answer}</summary>
      <p>The Kannada says: “{meaning}”</p>
    </details>
  );
}
