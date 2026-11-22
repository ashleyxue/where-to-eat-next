// Line drawing of a Chicago corner-restaurant three-flat: brick upstairs,
// striped awning, warm windows, and a vertical "EAT" blade sign.
const INK = '#1E2B45';
const RED = '#C1272D'
const SKY = '#5DB7E5';

// Six-pointed Chicago flag star
function starPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI / 6) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.5 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
};
const GLOW = '#FBE3A6';
const GLASS = '#E4F1F8';

function ArchWindow({ x, y }) {
  return (
    <g>
      <path d={`M${x} ${y + 40} V${y + 13} A13 13 0 0 1 ${x + 26} ${y + 13} V${y + 40} Z`} fill={GLASS} />
      <path d={`M${x + 13} ${y} V${y + 40} M${x} ${y + 20} H${x + 26}`} />
      <path d={`M${x - 3} ${y + 43} H${x + 29}`} />
    </g>
  );
}

export default function Storefront(props) {
  const stripes = [];
  for (let i = 0; i < 12; i++) stripes.push(<rect key={i} x={30 + i * 15} y="196" width="7.5" height="20" fill={RED} opacity="0.8" />);

  return (
    <svg viewBox="0 -44 240 344" fill="none" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" {...props}>
      <defs>
        <clipPath id="awning">
          <path d="M38 196 H202 L212 214 H28 Z" />
        </clipPath>
      </defs>

      {/* skyline peeking over the roof: Willis Tower and the Hancock */}
      <g stroke={SKY} strokeWidth="1.4">
        <path d="M62 30 V-6 H70 V-22 H78 V-6 H86 V30" />
        <path d="M71 -22 V-38 M77 -22 V-36" />
        <path d="M156 30 L160 -18 H176 L180 30" />
        <path d="M163 -18 V-34 M173 -18 V-34" />
        <path d="M159 0 L177 -14 M158 14 L178 -2 M159 0 L177 14 M160 -14 L176 0" strokeOpacity="0.55" />
      </g>

      {/* building, cornice and brick hints */}
      <rect x="40" y="40" width="160" height="248" />
      <path d="M34 30 H206 V42 H34 Z" />
      {[46, 62, 78, 94, 110, 126, 142, 158, 174, 190].map((x) => (
        <path key={x} d={`M${x} 42 V46`} />
      ))}
      <path d="M48 112 h10 M70 106 h8 M176 102 h12 M168 166 h10 M52 168 h8" strokeOpacity="0.45" />

      {/* two floors of arched windows */}
      {[58, 107, 156].map((x) => (
        <g key={x}>
          <ArchWindow x={x} y={58} />
          <ArchWindow x={x} y={118} />
        </g>
      ))}

      {/* sign band */}
      <rect x="40" y="176" width="160" height="18" />
      {/* sign band as a little Chicago flag: two blue stripes, four red stars */}
      <path d="M40 179.5 H200 M40 190.5 H200" stroke={SKY} strokeWidth="2.5" />
      {[87, 109, 131, 153].map((x) => (
        <polygon key={x} points={starPoints(x, 185, 4.2)} fill={RED} stroke="none" />
      ))}

      {/* striped awning with a scalloped edge */}
      <g clipPath="url(#awning)">{stripes}</g>
      <path d="M38 196 H202 L212 214 H28 Z" />
      <path d="M28 214 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0" />

      {/* warm shop windows and the front door */}
      <rect x="48" y="226" width="48" height="50" fill={GLOW} />
      <rect x="144" y="226" width="48" height="50" fill={GLOW} />
      <path d="M72 226 V276 M168 226 V276" strokeOpacity="0.6" />
      <path d="M56 266 h14 M60 266 v-8 M66 266 v-8 M152 266 h14 M156 266 v-8 M162 266 v-8" strokeOpacity="0.7" />
      <rect x="104" y="224" width="32" height="64" />
      <rect x="110" y="230" width="20" height="26" fill={GLOW} />
      <circle cx="130" cy="262" r="1.6" fill={INK} />

      {/* vertical blade sign */}
      <path d="M200 76 H208 M200 150 H208" />
      <rect x="208" y="66" width="22" height="94" rx="5" fill={RED} />
      {['E', 'A', 'T'].map((l, i) => (
        <text key={l} className={`neon neon-${i}`} x="219" y={94 + i * 24} textAnchor="middle" fill="#FFFEFB" stroke="none" fontFamily="Fraunces, serif" fontSize="17" fontWeight="800">
          {l}
        </text>
      ))}

      {/* sidewalk */}
      <path d="M8 288 H232" />
      <path d="M20 294 H60 M150 294 H220" strokeOpacity="0.4" />
    </svg>
  );
}
