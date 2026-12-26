import { ChevronDown, Sparkles } from "lucide-react";
import { tongues } from "../languages";
import type { Turn } from "./ride";
import { products, timeline, type Product } from "./work";

const time = (seconds: number) => (seconds < 0.1 ? "under 0.1" : seconds.toFixed(1)) + " s";
/** Which Sarvam products made this turn, with their real timings. */
export function SarvamAtWork({ turn }: { turn: Turn }) {
  if (!turn.steps?.length || turn.translating) return null;
  const { rows, seconds } = timeline(turn.steps);
  const { score } = turn.move;
  const did: Record<Product, string> = {
    saaras: `Heard you speak ${tongues[turn.language ?? "en"].name}`,
    chat: `Put your line into Kannada and answered as ${turn.driver}`,
    prism:
      "Checked the manners, mood and meaning" +
      (score === undefined ? "" : `. Your line: ${Math.min(99, Math.floor(score * 100))}% match`),
    translate: "Helped with a typed or tricky line",
    bulbul: `Started speaking as ${turn.driver}`,
  };
  if (!turn.language && turn.original === turn.move.kannada) {
    did.saaras = "Heard you speak Kannada";
    did.chat = `Answered as ${turn.driver}`;
  }
  return (
    <details className="sarvam-work">
      <summary>
        <Sparkles size={16} /> Sarvam at work
        <span>
          {rows.length} {rows.length === 1 ? "product" : "products"} · {time(seconds)}
        </span>
        <ChevronDown size={16} />
      </summary>
      <ul>
        {rows.map(({ product, requests, seconds, bars }) => (
          <li key={product} data-product={product}>
            <p>
              <b>{products[product]}</b>
              <span>
                {time(seconds)}
                {requests > 1 && ` · ${requests} requests`}
              </span>
            </p>
            <small>{did[product]}</small>
            <div aria-hidden="true">
              {bars.map(({ left, width }, i) => (
                <i key={i} style={{ left: Math.min(left, 100 - width) + "%", width: width + "%" }} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
