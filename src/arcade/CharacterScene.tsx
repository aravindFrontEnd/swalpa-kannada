export function CharacterScene({
  scenario,
  portrait = false,
  talking,
}: {
  scenario: number;
  portrait?: boolean;
  talking: boolean;
}) {
  const office = scenario === 1,
    market = scenario === 2,
    bus = scenario === 4;
  const ink = "#292443",
    skin = office ? "#ca774d" : market ? "#a95839" : "#b76441",
    shirt = office ? "#6355bc" : market ? "#067f70" : "#ae804e";
  return (
    <svg
      aria-hidden="true"
      className={portrait ? "chat-face" : "street"}
      viewBox={portrait ? "158 39 124 124" : "0 0 440 264"}
      fill={ink}
    >
      <rect
        width="440"
        height="264"
        fill={market ? "#ffe1ac" : bus ? "#addef2" : "#d8d2ff"}
      />
      {!portrait && (
        <>
          {market ? (
            <g>
              <rect x="18" y="30" width="404" height="222" fill="#904b44" />
              <rect x="31" y="30" width="378" height="222" fill="#f8b364" />
              {Array.from({ length: 10 }, (_, i) => (
                <path
                  key={i}
                  transform={`translate(${i * 44})`}
                  fill={i % 2 ? "#fff6d8" : "#db5352"}
                  d="M0 0h44v35a22 22 0 0 1-44 0Z"
                />
              ))}
              {[74, 354].map((x) => (
                <g key={x} transform={`translate(${x} 52)`}>
                  <path d="M0 0v47" stroke={ink} strokeWidth="4" />
                  {[0, 1, 2, 3].map((i) => (
                    <path
                      key={i}
                      transform={`translate(0 ${i * 12}) rotate(${i % 2 ? 25 : -25})`}
                      d="M0 0q-30 30 15 38Q0 25 0 0"
                      fill="#ffda4e"
                      stroke="#99672f"
                      strokeWidth="2"
                    />
                  ))}
                </g>
              ))}
            </g>
          ) : (
            <g>
              <rect
                x="12"
                y="12"
                width="416"
                height="160"
                rx="18"
                fill="#fdf4df"
              />
              <rect
                x="20"
                y="19"
                width="400"
                height="143"
                rx="11"
                fill="#99d5ed"
              />
              <circle cx="350" cy="55" r="23" fill="#fff3b3" />
              {Array.from({ length: 10 }, (_, i) => (
                <g
                  key={i}
                  transform={`translate(${20 + 40 * i} ${75 + ((i * 37) % 55)})`}
                >
                  <rect
                    width="40"
                    height="87"
                    fill={i % 2 ? "#8783b2" : "#ada3ce"}
                  />
                  <path
                    stroke="#fbdfaa"
                    strokeWidth="7"
                    strokeDasharray="7"
                    d="M7 12h30M7 26h30"
                  />
                </g>
              ))}
              <path
                stroke="#fff4df"
                strokeWidth="10"
                d="M117 18v144M315 18v144"
              />
              <rect
                y="162"
                width="440"
                height="104"
                fill={bus ? "#386e9e" : "#b5aadf"}
              />
              {bus ? (
                <>
                  <path
                    stroke="#ffbd44"
                    strokeWidth="10"
                    d="M0 20h440M42 20v244M398 20v244"
                  />
                  {[91, 345].map((x) => (
                    <path
                      key={x}
                      transform={`translate(${x} 21)`}
                      stroke={ink}
                      strokeWidth="6"
                      fill="none"
                      strokeLinejoin="round"
                      d="M0 0v29l-16 29h32L0 29"
                    />
                  ))}
                </>
              ) : (
                <>
                  <rect
                    x="32"
                    y="109"
                    width="111"
                    height="76"
                    rx="7"
                    fill={ink}
                  />
                  <path
                    d="M49 128h42m-34 13h65m-65 13h30m-38 13h50"
                    stroke="#79d4c0"
                    strokeWidth="5"
                  />
                  <path d="M88 185v37" stroke={ink} strokeWidth="15" />
                  <path
                    d="M364 206q-49-14-44-60q42 12 44 60q-7-51 35-69q5 43-35 69"
                    fill="#237e6e"
                  />
                  <path d="M339 191h50l-7 36h-36Z" fill="#ea7957" />
                </>
              )}
            </g>
          )}
        </>
      )}
      <g className={talking ? "nod" : ""}>
        {!bus && (
          <ellipse
            cx={office ? 179 : 263}
            cy={office ? 111 : 91}
            rx="34"
            ry="43"
          />
        )}
        <path d="M126 264l11-65q6-47 83-47t83 47l11 65" fill={shirt} />
        <rect x="203" y="126" width="34" height="51" rx="17" fill={skin} />
        <rect x="168" y="44" width="104" height="106" rx="43" />
        <path
          d="M177 88Q207 88 224 65Q231 82 263 87V117A43 39 0 0 1 177 117Z"
          fill={skin}
        />
        {[177, 263].map((x) => (
          <g key={x}>
            <circle cx={x} cy="111" r="9" fill={skin} />
            {!bus && (
              <circle cx={x} cy="120" r={market ? 6 : 4} fill="#ffd565" />
            )}
          </g>
        ))}
        {[201, 239].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="105" rx="4" ry="6" />
            <path
              d={`M${x - 7} 94q7-4 14 0`}
              fill="none"
              stroke={ink}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        ))}
        {market && (
          <>
            <circle cx="220" cy="91" r="4" fill="#a11535" />
            <path
              d="M264 158L142 265h63l90-80Z"
              fill="#dd4f66"
              stroke="#ffd567"
              strokeWidth="5"
            />
          </>
        )}
        {office && (
          <>
            <path
              d="M185 97h31v12q0 9-15 9t-16-9ZM224 97h31v12q0 9-15 9t-16-9ZM216 101h8"
              stroke={ink}
              fill="none"
              strokeWidth="3"
            />
            <path
              d="M188 159l32 53 32-53"
              stroke="#fda786"
              strokeWidth="6"
              fill="none"
            />
          </>
        )}
        {bus && (
          <>
            <path d="M220 120q-17-7-24 10l24-5 24 5q-7-17-24-10M169 167l17-8 115 105h-28Z" />
            <rect
              x="167"
              y="192"
              width="37"
              height="43"
              rx="4"
              fill="#fff3dc"
            />
            <path d="M175 204h22m-22 8h14" stroke={ink} strokeWidth="4" />
          </>
        )}
        <path
          className={talking ? "say-word" : ""}
          d="M210 131q10 9 20 0"
          stroke={ink}
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      {!portrait && !bus && (
        <rect y="223" width="440" height="41" fill="#99513c" />
      )}
      {!portrait && office && (
        <>
          <rect x="138" y="183" width="164" height="61" rx="9" fill="#424268" />
          <circle cx="220" cy="214" r="10" fill="#e4e6ff" />
        </>
      )}
      {!portrait &&
        market &&
        ["#e14637", "#77aa45", "#85468c"].map((c, i) => (
          <g key={i} transform={`translate(${12 + 140 * i} 212)`}>
            {[20, 48, 76, 105, 36, 66, 91].map((x, j) => (
              <g key={x} transform={`translate(${x} ${j < 4 ? 4 : -13})`}>
                <circle r="18" fill={c} stroke="#532642" strokeWidth="2" />
                <path d="M0-12l-8-9 9 3 9-3-7 10" fill="#23623a" />
              </g>
            ))}
            <rect width="130" height="35" y="10" rx="5" fill="#e6a159" />
          </g>
        ))}
    </svg>
  );
}
