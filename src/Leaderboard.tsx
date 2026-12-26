import { useEffect, useState } from "react";
import { Medal, Mic, Star, Trophy } from "lucide-react";
import { request } from "./ai/sarvam";
import { useApp } from "./core";
import { allStars, score, starPoints, type Place } from "./score";
import { local, saveNow } from "./sync";
import "./leaderboard.css";

type Board = { places: Place[] };
export function Leaderboard() {
  const { go } = useApp();
  const [mine] = useState(() => score(local()));
  const [places, setPlaces] = useState<Place[]>();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const me = places?.find((place) => place.me);
  async function load(work: () => Promise<Board>) {
    setBusy(true);
    setError("");
    try {
      setPlaces((await work()).places);
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const ask = async (path: string, more = {}) => {
    // A learner with nothing yet can look without getting a code.
    const code = mine.total ? await saveNow() : undefined;
    return request<Board>("leaderboard/" + path, { code, ...more }, 20_000);
  };
  useEffect(() => void load(() => ask("top")), []);
  return (
    <section className="paper board">
      <Trophy className="cup" size={44} />
      <h3>
        {mine.total} {mine.total === 1 ? "point" : "points"}
      </h3>
      <div className="earned">
        <p>
          <Star size={20} fill="#ffc746" />
          <span>
            <b>
              {mine.stars} of {allStars}
            </b>{" "}
            stars · {starPoints} points each
          </span>
        </p>
        <p>
          <Mic size={20} />
          <span>
            <b>{mine.words}</b> Kannada {mine.words === 1 ? "word" : "words"} said aloud · 1 point
            each
          </span>
        </p>
      </div>
      <p className="checked-by">
        <b>Sarvam Saaras</b> listens each time you tap <b>Say the line</b>. You
        earn a point for every word it hears.
      </p>
      {places &&
        (places.length ? (
          <ol>
            {places.map((place, i) => (
              <li key={i} className={place.me ? "me" : undefined}>
                <span className="rank">
                  {place.rank <= 3 ? (
                    <Medal size={24} data-rank={place.rank} aria-label={"Place " + place.rank} />
                  ) : (
                    place.rank
                  )}
                </span>
                <span className="who">
                  {place.name}
                  {place.me && <small> You</small>}
                </span>
                <b>{place.score}</b>
              </li>
            ))}
          </ol>
        ) : (
          <p>Nobody is here yet. Be the first!</p>
        ))}
      {busy && <p role="status">{places ? "Saving…" : "Getting the leaderboard…"}</p>}
      {error && <p role="alert">{error}</p>}
      {!places ? (
        error && (
          <button className="choice" onClick={() => void load(() => ask("top"))}>
            Try again
          </button>
        )
      ) : me ? (
        <button
          className="choice"
          disabled={busy}
          onClick={() => void load(() => ask("leave"))}
        >
          Take my name off the board
        </button>
      ) : mine.total ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void load(() => ask("join", { name }));
          }}
        >
          <label>
            Pick a nickname to join. Everyone can see it, so don’t use your full
            name.
            <input
              value={name}
              maxLength={20}
              autoComplete="off"
              placeholder="Nickname"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <button className="cta" disabled={busy || name.trim().length < 2}>
            <Trophy /> Join the leaderboard
          </button>
        </form>
      ) : (
        <button className="cta" onClick={() => go("arcade", 0)}>
          <Mic /> Earn your first points
        </button>
      )}
    </section>
  );
}
