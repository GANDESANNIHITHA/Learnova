// Drawings for the bird, pet and sea animal cards that have no emoji, all original SVG (viewBox 0 0 120 140).

const Eye = ({ x, y, r = 5 }) => <><circle cx={x} cy={y} r={r} fill="#212121" /><circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.36} fill="#fff" /></>
// A small bird facing right, sitting on a branch. Extra parts are drawn on top.
const Bird = ({ body, wing, belly, beak = '#ffb300', legs = '#8d6e63', children }) => <>
  <path d="M8 124 Q60 116 114 124" stroke="#8d6e63" strokeWidth="7" fill="none" strokeLinecap="round" /><path d="M58 100 V120 M72 100 V120" stroke={legs} strokeWidth="4" strokeLinecap="round" />
  <path d="M40 78 L4 102 L14 112 L48 98 Z" fill={wing} /><path d="M101 46 L118 53 L101 60 Z" fill={beak} />
  <path d="M30 84 Q36 58 60 54 Q64 30 84 30 Q106 32 104 58 Q104 102 66 106 Q38 106 30 84 Z" fill={body} stroke="#0000001f" />
  <path d="M84 62 Q104 58 102 72 Q96 102 66 104 Q60 80 84 62 Z" fill={belly} /><path d="M36 78 Q54 60 74 78 Q70 98 48 96 Q38 92 36 78 Z" fill={wing} stroke="#0000001f" />
  {children}<Eye x={88} y={48} />
</>

export const ANIMAL_DRAW = {
  crow: () => <Bird body="#37404a" wing="#20262d" belly="#465260" beak="#4e5a66" legs="#455a64"><circle cx="88" cy="48" r="7.5" fill="#eceff1" /></Bird>,
  sparrow: () => <Bird body="#a1744f" wing="#6d4a2f" belly="#f1e3d0" beak="#5d4037"><path d="M66 40 Q84 22 102 42 Q84 36 66 40 Z" fill="#6d4a2f" /><path d="M94 62 q6 8 2 16 q-8 -4 -2 -16" fill="#3e2723" /><path d="M44 82 h20 M46 89 h16" stroke="#f1e3d0" strokeWidth="2.5" /></Bird>,
  robin: () => <Bird body="#7a6a5c" wing="#5b4d41" belly="#f4511e"><path d="M84 60 Q108 54 102 74 Q90 88 74 82 Q70 68 84 60 Z" fill="#f4511e" /></Bird>,
  canary: () => <Bird body="#ffe14d" wing="#f9c80e" belly="#fff3a3" beak="#ff8f00" />,
  pigeon: () => <Bird body="#90a4ae" wing="#b0bec5" belly="#a7b8c1" beak="#546e7a" legs="#e57373"><path d="M62 56 Q84 74 104 58 Q104 70 98 76 Q78 80 60 66 Z" fill="#4db6ac" /><path d="M62 63 Q82 80 101 69" stroke="#9575cd" strokeWidth="5" fill="none" /><path d="M44 78 L52 94 M54 73 L63 92" stroke="#546e7a" strokeWidth="4" /></Bird>,
  kingfisher: () => <Bird body="#1e88e5" wing="#1565c0" belly="#fb8c00" beak="none"><path d="M100 44 L120 56 L98 58 Z" fill="#37474f" /><path d="M74 56 Q84 50 98 60 Q84 68 74 62 Z" fill="#fb8c00" /><path d="M68 62 Q74 60 80 67 L69 72 Z" fill="#fff" /><path d="M68 40 l8 -2 M76 34 l9 -1" stroke="#81d4fa" strokeWidth="3" /></Bird>,
  toucan: () => <Bird body="#263238" wing="#11181c" belly="#263238" beak="none" legs="#42a5f5"><path d="M72 58 Q104 54 100 72 Q88 84 72 76 Z" fill="#fff8e1" /><path d="M98 38 Q122 30 120 66 Q112 54 98 60 Z" fill="#ffa000" /><path d="M119 48 Q121 56 120 66 Q116 58 113 56 Z" fill="#212121" /><circle cx="88" cy="48" r="9" fill="#4fc3f7" /></Bird>,
  woodpecker: () => <>
    <rect x="84" y="4" width="26" height="132" rx="6" fill="#a1662f" /><path d="M92 14 V36 M101 62 V126 M91 88 V120" stroke="#7a4a1e" strokeWidth="3" /><ellipse cx="91" cy="50" rx="6" ry="7" fill="#5d3a17" />
    <path d="M44 106 L34 134 L48 128 L58 110 Z" fill="#212121" /><path d="M40 62 Q26 90 48 114 Q72 112 76 82 Q78 62 66 52 Z" fill="#fafafa" stroke="#0000001f" /><path d="M38 64 Q26 92 46 112 Q58 96 54 66 Z" fill="#212121" /><path d="M37 80 h15 M37 92 h15" stroke="#fff" strokeWidth="3.5" />
    <path d="M36 50 Q38 30 58 30 Q74 34 72 52 Q64 68 46 66 Q36 62 36 50 Z" fill="#fafafa" stroke="#0000001f" /><path d="M34 56 Q24 34 44 22 Q60 18 68 36 Q50 34 40 60 Z" fill="#e53935" /><path d="M71 43 L92 49 L71 54 Z" fill="#455a64" /><Eye x={60} y={46} r={4.5} />
    <path d="M70 96 H86 M66 106 H86" stroke="#8d6e63" strokeWidth="4" strokeLinecap="round" />
  </>,
  ostrich: () => <>
    <path d="M42 92 L40 132 H30 M58 92 L62 132 H72" stroke="#e0a58a" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M72 78 Q94 62 88 24" stroke="#e0a58a" strokeWidth="9" fill="none" strokeLinecap="round" />
    <path d="M20 64 Q4 58 8 76 Q2 90 22 90 Z" fill="#fafafa" stroke="#0000002e" /><ellipse cx="50" cy="78" rx="35" ry="25" fill="#3b3440" /><path d="M26 76 q8 12 18 4 q8 12 20 2" stroke="#6a6072" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M82 13 l-4 -8 M88 11 l-1 -9 M94 12 l3 -8" stroke="#3b3440" strokeWidth="2.5" strokeLinecap="round" /><ellipse cx="90" cy="21" rx="12" ry="10" fill="#e0a58a" /><path d="M100 16 L118 23 L100 28 Z" fill="#ef8a5a" /><Eye x={93} y={18} r={4} />
  </>,
  goldfish: () => <>
    <path d="M36 70 Q4 36 6 66 Q10 76 6 88 Q8 108 36 76 Z" fill="#ffb74d" /><path d="M52 50 Q62 24 90 48 Z" fill="#ffa726" /><path d="M56 94 Q60 114 78 110 L78 94 Z" fill="#ffa726" />
    <path d="M30 73 Q50 40 82 46 Q112 54 112 74 Q108 96 80 100 Q48 102 30 73 Z" fill="#fb8c00" stroke="#e06f00" /><path d="M42 82 Q72 98 106 84 Q96 99 78 100 Q54 98 42 82 Z" fill="#ffcc80" /><path d="M52 64 q6 7 0 14 M64 57 q6 8 0 16 M76 62 q6 8 0 16" stroke="#e06f00" strokeWidth="2" fill="none" />
    <circle cx="95" cy="66" r="7" fill="#fff" /><Eye x={96} y={66} r={4.5} /><path d="M103 80 q4 1 7 -2" stroke="#bf5a00" strokeWidth="2.5" fill="none" strokeLinecap="round" /><g fill="none" stroke="#4fc3f7" strokeWidth="2.5"><circle cx="108" cy="38" r="4" /><circle cx="114" cy="24" r="3" /></g>
  </>,
  'guinea-pig': () => <>
    <ellipse cx="60" cy="122" rx="46" ry="6" fill="#0000001a" /><path d="M30 119 h12 M76 119 h14" stroke="#e8a07c" strokeWidth="7" strokeLinecap="round" /><path d="M8 100 Q6 62 44 58 Q62 44 88 54 Q116 68 112 94 Q108 118 80 118 H30 Q10 118 8 100 Z" fill="#fff8ee" stroke="#0000001f" />
    <path d="M8 100 Q6 62 44 58 Q54 84 42 118 H30 Q10 118 8 100 Z" fill="#b5713a" /><path d="M72 51 Q108 54 113 88 Q96 88 86 74 Q76 66 72 51 Z" fill="#5d4037" /><path d="M60 60 Q52 46 66 42 Q80 48 76 62 Z" fill="#e8a07c" stroke="#0000001f" />
    <circle cx="93" cy="76" r="7.5" fill="#fff8ee" /><Eye x={93} y={76} r={5.5} /><path d="M105 90 q6 -1 6 4 q-4 5 -8 1 z" fill="#e57373" /><path d="M105 99 q-3 5 -8 3" stroke="#8d6e63" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  </>,
  starfish: () => <>
    <path d="M60 14 Q68 16 72 48 Q104 44 112 52 Q114 60 84 78 Q98 108 92 116 Q84 120 60 98 Q36 120 28 116 Q22 108 36 78 Q6 60 8 52 Q16 44 48 48 Q52 16 60 14 Z" fill="#ff8a50" stroke="#e0632a" strokeWidth="2.5" strokeLinejoin="round" />
    <g fill="#ffd0b0">{[[60, 28], [60, 40], [98, 54], [86, 59], [22, 54], [34, 59], [84, 104], [77, 92], [36, 104], [43, 92]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" />)}</g>
    <Eye x={51} y={66} /><Eye x={69} y={66} /><path d="M52 77 Q60 85 68 77" stroke="#8a3410" strokeWidth="3" fill="none" strokeLinecap="round" />
  </>,
  seahorse: () => <>
    <path d="M62 94 Q60 112 48 116 Q36 118 36 128 Q38 138 50 134 Q56 128 48 126" stroke="#ffb300" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M42 66 Q18 60 22 84 Q30 94 46 84 Z" fill="#ffe082" stroke="#e0a800" />
    <path d="M52 22 l-8 -8 l12 1 l3 -11 l8 9 l10 -7 l-1 12" fill="#ffb300" /><path d="M78 32 L112 42 V51 L78 50 Z" fill="#ffca28" stroke="#e0a800" strokeWidth="2" />
    <path d="M50 26 Q60 10 78 20 Q92 34 80 50 L74 56 Q88 82 68 106 Q44 102 42 78 Q42 62 54 50 Q46 42 50 26 Z" fill="#ffca28" stroke="#e0a800" strokeWidth="2" /><path d="M52 66 q12 5 26 0 M47 78 q15 6 33 0 M50 90 q12 5 27 0" stroke="#e0a800" strokeWidth="2.5" fill="none" /><Eye x={71} y={35} r={5.5} />
  </>,
  jellyfish: () => <>
    <g stroke="#ba9bf0" strokeWidth="5" fill="none" strokeLinecap="round"><path d="M28 66 q-8 16 0 30 t-2 30" /><path d="M44 70 q8 16 0 32 t2 30" /><path d="M76 70 q-8 16 0 32 t-2 30" /><path d="M92 66 q8 16 0 30 t2 30" /></g><path d="M60 70 q-7 12 0 24 t0 26" stroke="#f48fb1" strokeWidth="8" fill="none" strokeLinecap="round" />
    <path d="M12 66 Q10 12 60 10 Q110 12 108 66 Q100 76 90 66 Q80 78 70 68 Q60 78 50 68 Q40 78 30 66 Q20 76 12 66 Z" fill="#c5a8ff" stroke="#9575cd" strokeWidth="2" /><path d="M30 36 Q38 20 56 18" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".7" />
    <Eye x={46} y={48} /><Eye x={74} y={48} /><path d="M53 55 Q60 62 67 55" stroke="#5e35b1" strokeWidth="3" fill="none" strokeLinecap="round" />
  </>,
  stingray: () => <>
    <path d="M60 96 Q64 116 48 136" stroke="#6d8794" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M60 14 Q78 24 116 60 Q88 78 70 102 Q60 108 50 102 Q32 78 4 60 Q42 24 60 14 Z" fill="#8fa9b6" stroke="#5f7a87" strokeWidth="2.5" strokeLinejoin="round" />
    <g fill="#c9dbe3">{[[34, 58], [44, 70], [86, 58], [76, 70], [60, 80], [60, 64]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" />)}</g><Eye x={49} y={38} /><Eye x={71} y={38} /><path d="M53 48 Q60 53 67 48" stroke="#41565f" strokeWidth="3" fill="none" strokeLinecap="round" />
  </>,
}
