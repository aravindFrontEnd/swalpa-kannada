import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { continueFrom, useSync } from "./sync";

export function ProgressSettings() {
  const { state, code } = useSync();
  const [typed, type] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, say] = useState("");
  if (state === "off")
    return <p>Your stars and words are saved in this browser.</p>;
  return (
    <div className="progress-settings">
      {code ? (
        <>
          <p>
            Your stars and words are saved online. To continue on another
            device, open Settings there and type this code. Keep it private:
            anyone with the code can see and change your progress.
          </p>
          <p className="progress-code">
            <strong>{code}</strong>
            <button
              className="choice"
              onClick={() =>
                navigator.clipboard.writeText(code).then(
                  () => setCopied(true),
                  () => say("Could not copy. Write the code down instead."),
                )
              }
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}{" "}
              {copied ? "Copied" : "Copy code"}
            </button>
          </p>
        </>
      ) : (
        <p>Earn your first star to get a code for your other devices.</p>
      )}
      {state === "failed" && (
        <p>Could not save online just now. Your progress is safe in this browser and will be sent later.</p>
      )}
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          say("");
          try {
            await continueFrom(typed);
            type("");
            setCopied(false);
            say("Done. Your progress is here.");
          } catch (error) {
            say((error as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Have a code from another device?
          <input
            value={typed}
            onChange={(event) => type(event.target.value)}
            placeholder="ABCD-EFGH-JKLM"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
          />
        </label>
        <button className="choice" disabled={busy || !typed.trim()}>
          {busy ? "Getting your progress" : "Use this code"}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
