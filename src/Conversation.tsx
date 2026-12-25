import { Reading } from "./reading";
import { useEffect, useState } from "react";

import { lines, scenes } from "./content";
import { labels, say, useApp, Voice } from "./core";
import { retry } from "./games";
import { AutoDriver } from "./AutoDriver";
function Person({
  active,
  guest = false,
}: {
  active: boolean;
  guest?: boolean;
}) {
  return (
    <svg
      className={active ? "person speaking" : "person"}
      viewBox="0 0 180 200"
      style={{ transform: guest ? "scaleX(-1)" : "" }}
    >
      <path
        fill={guest ? "#a78bfa" : "#45c98b"}
        d="M28 202Q25 119 85 119T148 202"
      />
      <path fill="#fff8ec" d="M63 120L80 152 90 139 100 152 118 120" />
      <g className="head">
        <rect x="34" y="25" width="114" height="108" rx="49" fill="#ad5432" />
        <rect x="42" y="30" width="107" height="100" rx="46" fill="#ec975d" />
        <circle cx="42" cy="89" r="14" fill="#ec975d" />
        <path
          fill="#352344"
          d="M43 87Q-1 40 38 23Q52 -7 118 16Q145 24 156 11Q170 62 92 53Q68 62 63 54L53 87Z"
        />
        <g className="eyes" fill="#302342">
          <ellipse cx="87" cy="81" rx="5" ry="8" />
          <ellipse cx="130" cy="81" rx="5" ry="8" />
        </g>
        <path
          d="M98 105Q110 117 123 103Q110 128 98 105"
          fill="#672d35"
          stroke="#672d35"
          strokeWidth="3"
          className="mouth"
        />
        {!guest && (
          <path
            d="M77 106Q94 86 109 95Q125 86 141 106L108 101Z"
            fill="#352344"
          />
        )}
      </g>
      <g className="arm">
        <path
          d="M61 171Q86 198 143 158"
          stroke="#ec975d"
          strokeWidth="22"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="145" cy="153" r="14" fill="#ec975d" />
      </g>
    </svg>
  );
}
function Scene() {
  return (
    <div className="scene">
      <Person active />
      <Person active={false} guest />
    </div>
  );
}
function Subtitle({ n }: { n: number }) {
  const r = lines[n];
  return (
    <div className="subtitle" key={n}>
      <h3>
        {r[0]} <Voice s={r[0]} />
      </h3>
      <Reading row={r} meaning />
    </div>
  );
}
export function Conversation() {
  const { index } = useApp();
  return index === 0 ? <AutoDriver /> : <GuidedConversation />;
}
function GuidedConversation() {
  const { index, t, tr, win, miss, go } = useApp(),
    scene = scenes[index];
  const [step, set] = useState(0),
    [bad, error] = useState(-1),
    [reveal, hint] = useState(false);
  const correct = scene[step + 1],
    choices = [
      correct,
      [
        [2, 19],
        [6, 27],
        [5, 14],
        [8, 10],
        [4, 22],
      ][index][step / 2],
    ];
  if ((step / 2 + index) % 2 === 0) choices.reverse();
  useEffect(() => {
    say(lines[scene[step]][0]);
  }, [step]);
  return (
    <section className="paper">
      <h3>{["Ravi", "Anil", "Meera", "Manju", "Kiran"][index]}</h3>
      {index === 1 ? (
        <Scene />
      ) : (
        <img
          className="prop"
          src={index === 2 ? "/market.webp" : "/gallery/37.webp"}
          alt=""
        />
      )}
      <Subtitle n={scene[step]} />
      {step === 4 ? (
        <button className="cta" onClick={() => go("explore")}>
          ✓ {t(labels.explore)}
        </button>
      ) : (
        <>
          <p>
            {t("Your reply|உங்கள் பதில்|आपका जवाब|നിങ്ങളുടെ മറുപടി")} ·{" "}
            {tr(lines[correct])}
          </p>
          {choices.map((i) => (
            <button
              key={i}
              className={"choice " + (bad === i ? "bad" : "")}
              onClick={() => {
                say(lines[i][0]);
                if (i !== correct) {
                  miss("talk" + index);
                  error(i);
                  hint(true);
                  return;
                }
                error(-1);
                hint(false);
                if (step === 2) win("talk" + index, 20);
                set(step + 2);
              }}
            >
              {lines[i][0]}
              <Reading row={lines[i]} />
              {reveal && <div>{tr(lines[i])}</div>}
            </button>
          ))}
          {bad >= 0 && t(retry)}{" "}
          <button className="under" onClick={() => hint(!reveal)}>
            {t("Translation|மொழிபெயர்ப்பு|अनुवाद|പരിഭാഷ")}
          </button>
        </>
      )}
    </section>
  );
}
