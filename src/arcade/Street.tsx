import type { Ride } from "./ride";
const windows = Array.from({ length: 6 }, (_, i) => i);
function Person({
  driver,
  second,
  talking,
}: {
  driver?: boolean;
  second?: boolean;
  talking?: boolean;
}) {
  const shirt = driver ? (second ? "#90dfc5" : "#e8ad61") : "#9075ee",
    skin = second ? "#ac5839" : "#cb7446";
  return (
    <g
      stroke="#382442"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M-21 90h40l3 51H7L0 108l-7 33h-15Z" fill="#364266" />
      <path d="M5 137h16q14 1 12 9H5ZM-24 137h17l6 9h-24Z" fill="#252039" />
      <path d="M-25 97l3-40q16-20 41-3l10 43Z" fill={shirt} />
      <path d="M-23 59q-18 10-9 36q8 8 12-3l-2-16" fill={skin} />
      <path d="M-29 56q-10 5-9 19l19 1 2-17" fill={shirt} />
      <g className={talking ? "wave" : ""}>
        <path d="M15 67q10 29 34 4l4-10q-5-5-10 4l-12 2-4-10Z" fill={skin} />
        <path d="M14 54q14-4 19 12l-16 10" fill={shirt} />
      </g>
      {driver ? (
        <path
          d="M-12 53l12 13 11-14m-11 14v28m-16-21h10v9h-10z"
          fill="none"
          strokeWidth="2"
        />
      ) : (
        <>
          <path d="M-18 54q-29-5-28 22v21h23Z" fill="#f86c54" />
          <path d="M-15 53L1 81l10-29" fill="none" />
          <rect x="-5" y="75" width="15" height="18" rx="3" fill="#fdf8de" />
        </>
      )}
      <g className="nod">
        <rect x="-27" y="-7" width="57" height="59" rx="23" fill={skin} />
        <path
          fill="#30233e"
          d="M-24 30Q-42 13-30-6Q-21-24 7-19Q31-22 36-2Q29 13-8 5L-17 29Z"
        />
        <circle cx="-23" cy="27" r="7" fill={skin} />
        <path d="M2 21v4m18-4v4" strokeWidth="5" />
        <path
          d="M3 37q7 7 15 0"
          fill={talking ? "#fff" : "none"}
          className={talking ? "speaking" : ""}
        />
        {driver && !second && (
          <path d="M-4 35Q10 23 25 35Q16 38 10 34Q1 39-4 35" fill="#30233e" />
        )}
        {second && (
          <path d="M-11 16H7v12H-8Zm18 3h5m0-3h16v12H13Z" fill="none" />
        )}
      </g>
    </g>
  );
}
export function Street({ ride, talking }: { ride: Ride; talking: boolean }) {
  const second = !!ride.driver;
  return (
    <svg
      className="street"
      viewBox="0 0 700 396"
      role="img"
      aria-label={
        ride.complete
          ? "Your auto leaves for " + ride.destination
          : "You and the driver outside the tech park at sunset"
      }
    >
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stopColor="#7871ce" />
          <stop offset=".48" stopColor="#fa978b" />
          <stop offset="1" stopColor="#ffd288" />
        </linearGradient>
        <linearGradient id="glass" x2="1" y2="1">
          <stop stopColor="#695fa4" />
          <stop offset="1" stopColor="#373567" />
        </linearGradient>
        <pattern id="lit" width="25" height="23" patternUnits="userSpaceOnUse">
          <rect width="19" height="17" fill="#ac95db" opacity=".45" />
          <path d="M1 1h16" stroke="#ffd9a1" strokeWidth="2" />
        </pattern>
        <g id="tree">
          <path d="M0 0v-100" stroke="#343052" strokeWidth="11" />
          <circle cy="-104" r="47" fill="#316366" />
          <circle cx="-32" cy="-86" r="32" fill="#264c59" />
          <circle cx="25" cy="-94" r="34" fill="#264c59" />
          <path
            d="M-35-133q31-35 68-2"
            fill="none"
            stroke="#508575"
            strokeWidth="9"
          />
        </g>
      </defs>
      <rect width="700" height="280" fill="url(#dusk)" />
      <circle cx="437" cy="117" r="65" fill="#ffcf91" opacity=".45" />
      <circle cx="437" cy="117" r="49" fill="#fff4bf" />
      <path
        d="M240 85h105m-82-9h44m152-18h109m-54-9h71"
        stroke="#ffd6ce"
        strokeWidth="6"
        strokeLinecap="round"
        opacity=".7"
      />
      {Array.from({ length: 18 }, (_, i) => (
        <g
          key={i}
          transform={
            "translate(" + i * 42 + " " + (102 + Math.sin(i * 4) * 38) + ")"
          }
        >
          <rect
            width="49"
            height="180"
            rx="4"
            fill={i % 2 ? "#756298" : "#9678ac"}
          />
          {windows.map((y) => (
            <path
              key={y}
              d={"M7 " + (11 + y * 16) + "h29"}
              stroke={y % 3 ? "#cca0bd" : "#ffda96"}
              strokeWidth="5"
              strokeDasharray="6 4"
            />
          ))}
        </g>
      ))}
      <path d="M0 182L700 158" stroke="#423964" strokeWidth="17" />
      <path d="M300 175v95m260-105v105" stroke="#423964" strokeWidth="25" />
      <g className="train">
        <rect x="302" y="142" width="242" height="22" rx="10" fill="#fff0cd" />
        <path d="M307 157H540" stroke="#a44586" strokeWidth="5" />
        <path
          d="M315 149h221"
          stroke="#443564"
          strokeWidth="7"
          strokeDasharray="13 5"
        />
      </g>
      <path d="M-10 258V0H158L221 51V258" fill="url(#glass)" />
      <rect width="149" height="220" fill="url(#lit)" />
      <path
        d="M161 0v226M187 24v190M211 42v170"
        stroke="#a480ae"
        strokeWidth="5"
      />
      <rect x="6" y="77" width="198" height="48" rx="8" fill="#2a2953" />
      <text
        x="105"
        y="108"
        textAnchor="middle"
        letterSpacing="3"
        fill="#ffe4a6"
        fontSize="20"
      >
        TECH PARK
      </text>
      <path
        d="M33 264v-81h112v81"
        fill="#a690ba"
        stroke="#2d2952"
        strokeWidth="10"
      />
      <path d="M87 181v77" stroke="#393464" strokeWidth="5" />
      <use href="#tree" x="240" y="270" />
      <use href="#tree" x="641" y="242" />
      <use href="#tree" x="699" y="264" />
      <path
        d="M568 267V61Q568 31 602 37"
        stroke="#353258"
        strokeWidth="7"
        fill="none"
      />
      <circle cx="601" cy="47" r="22" fill="#ffe290" opacity=".26" />
      <circle cx="601" cy="45" r="10" fill="#fff6a6" />
      <path d="M0 251H700V396H0" fill="#484062" />
      <path d="M0 262H700" stroke="#eda285" strokeWidth="22" />
      <path
        d="M0 280H700"
        stroke="#fff0c6"
        strokeWidth="12"
        strokeDasharray="42 42"
      />
      <path
        d="M0 375H700"
        stroke="#ffe1ae"
        strokeWidth="5"
        strokeDasharray="78 60"
      />
      <g key={ride.driver} className={ride.complete ? "depart" : "arrive-auto"}>
        <ellipse
          cx="169"
          cy="345"
          rx="145"
          ry="13"
          fill="#282344"
          opacity=".72"
        />
        <g stroke="#282342" strokeWidth="5" strokeLinejoin="round">
          <path
            d="M49 248l6-77q3-26 36-26h103q28 0 37 20l34 83 18 14 8 54H45Z"
            fill={second ? "#168684" : "#189963"}
          />
          <path
            d="M48 244l5-74q5-28 38-28h99q37 0 45 25l34 78Z"
            fill="#ffbf31"
          />
          <path d="M55 170h179" stroke="#ffe27b" strokeWidth="8" />
          <path d="M94 298V181H201l17 116Z" fill="#342d44" />
          <path d="M100 262h44v21h-44" fill="#af5663" />
          <path d="M155 181v119" stroke="#f7a235" />
          <path d="M215 181h19l25 57h-31Z" fill="#bfe6ef" />
          <path d="M48 255h40m136 0h44" stroke="#ffdd61" />
          <path d="M245 275h40v22h-40z" fill="#fff2ad" />
          <path d="M54 273h15v22H54z" fill="#ff6a48" />
          {[91, 252].map((x) => (
            <g key={x}>
              <circle cx={x} cy="320" r="28" fill="#23213b" />
              <circle cx={x} cy="320" r="15" fill="#ccd2d9" />
              <circle cx={x} cy="320" r="4" fill="#403e5d" />
            </g>
          ))}
        </g>
        {ride.meter && (
          <g>
            <rect
              x="145"
              y="219"
              width="72"
              height="36"
              rx="5"
              fill="#211d3b"
            />
            <text
              x="181"
              y="245"
              textAnchor="middle"
              fontSize="23"
              fill="#7fffbf"
            >
              {ride.fare ? "₹" + ride.fare : "ON"}
            </text>
          </g>
        )}
      </g>
      <g className={ride.complete ? "boarding" : ""}>
        <g transform="translate(342 195)">
          <g key={ride.driver} className="driver-in">
            <Person driver second={second} talking={talking} />
          </g>
        </g>
        <g transform="translate(511 190) scale(-1.04 1.04)">
          <Person />
        </g>
      </g>
      {ride.fare > 0 && !ride.complete && (
        <g transform="translate(345 103)">
          <rect
            x="-56"
            y="-13"
            width="112"
            height="52"
            rx="16"
            fill="#fff8e9"
          />
          <path d="M-14 36l12 14 10-14" fill="#fff8e9" />
          <text textAnchor="middle" y="23" fill="#252443" fontSize="30">
            ₹{ride.fare}
          </text>
        </g>
      )}
    </svg>
  );
}
