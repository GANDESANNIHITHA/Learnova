// Drawings for flash cards that have no emoji: flowers and a few vehicles, all original SVG.
import { ANIMAL_DRAW } from './AnimalDrawings.jsx'

const STEM = '#4c9a4e', LEAF = '#6cbf6a'

const around = (n, draw, start = 0) => Array.from({ length: n }, (_, i) => draw(start + (360 / n) * i, i))
// One ring of round petals about (x, y): `far` from the middle, `w` wide and `h` long.
const Petals = ({ n, x = 60, y = 48, far, w, h, fill, edge = '#0000001f', start = 0 }) => around(n, (a) => (
  <ellipse key={a} cx={x} cy={y - far} rx={w} ry={h} fill={fill} stroke={edge} strokeWidth="1" transform={`rotate(${a} ${x} ${y})`} />), start)
// One ring of pointed petals.
const Points = ({ n, x = 60, y = 48, w, h, fill, edge = '#00000026', start = 0 }) => around(n, (a) => (
  <path key={a} d={`M${x} ${y} Q${x - w} ${y - h * 0.55} ${x} ${y - h} Q${x + w} ${y - h * 0.55} ${x} ${y} Z`} fill={fill} stroke={edge} strokeWidth="1" transform={`rotate(${a} ${x} ${y})`} />), start)
const Stem = ({ from = 60 }) => <>
  <path d={`M60 ${from} Q62 104 59 136`} stroke={STEM} strokeWidth="5" fill="none" strokeLinecap="round" />
  <path d="M60 118 Q38 114 30 96 Q54 96 60 118 Z M60 126 Q82 122 91 104 Q66 104 60 126 Z" fill={LEAF} />
</>
const Florets = ({ spots, size, fill, middle }) => spots.map(([x, y], i) => (
  <g key={i}><Petals n={4} x={x} y={y} far={size * 0.55} w={size * 0.5} h={size * 0.55} fill={fill[i % fill.length]} start={i * 20} /><circle cx={x} cy={y} r={size * 0.2} fill={middle} /></g>))

const DRAW = {
  daisy: () => <><Stem /><Petals n={14} far={26} w={6.5} h={17} fill="#ffffff" edge="#b9c3d6" /><circle cx="60" cy="48" r="12" fill="#ffca28" stroke="#e0a100" /></>,
  lotus: () => <>
    <path d="M60 92 V136" stroke={STEM} strokeWidth="5" /><ellipse cx="60" cy="102" rx="52" ry="12" fill={LEAF} /><path d="M60 102 L98 94" stroke={STEM} strokeWidth="2" />
    {[[-74, 48, '#f48fb1'], [74, 48, '#f48fb1'], [-50, 58, '#f8a5c2'], [50, 58, '#f8a5c2'], [-25, 66, '#fbbcd2'], [25, 66, '#fbbcd2'], [0, 70, '#fdd3e1']].map(([a, h, fill]) => (
      <path key={a} d={`M60 98 Q42 ${98 - h * 0.6} 60 ${98 - h} Q78 ${98 - h * 0.6} 60 98 Z`} fill={fill} stroke="#d8638d" strokeWidth="1.2" transform={`rotate(${a} 60 98)`} />))}
  </>,
  lily: () => <><Stem /><Points n={3} w={20} h={46} fill="#ffe3ee" edge="#e58bae" /><Points n={3} w={17} h={46} fill="#fff5f9" edge="#e58bae" start={60} />
    {around(6, (a) => <g key={a} transform={`rotate(${a} 60 48)`}><path d="M60 48 V28" stroke="#9ccc65" strokeWidth="2" /><ellipse cx="60" cy="27" rx="4" ry="2.4" fill="#bf5b17" /></g>, 30)}<circle cx="60" cy="48" r="5" fill="#c5e1a5" /></>,
  marigold: () => <><Stem /><Petals n={14} far={28} w={9} h={10} fill="#f57c00" edge="#d65f00" /><Petals n={12} far={20} w={8} h={10} fill="#fb8c00" edge="#d65f00" start={12} /><Petals n={9} far={12} w={7} h={9} fill="#ffa726" edge="#e07600" /><Petals n={6} far={5} w={5} h={7} fill="#ffb74d" edge="#e07600" start={20} /></>,
  jasmine: () => <>
    <path d="M22 130 Q56 108 98 40" stroke={STEM} strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M44 114 Q24 104 20 84 Q44 90 44 114 Z M70 88 Q98 98 106 118 Q76 116 70 88 Z" fill={LEAF} />
    {[[42, 50, 0], [84, 34, 20], [78, 76, 40]].map(([x, y, a]) => <g key={x}><Petals n={5} x={x} y={y} far={14} w={8} h={13} fill="#ffffff" edge="#b9c3d6" start={a} /><circle cx={x} cy={y} r="4" fill="#fff176" stroke="#d9c53c" /></g>)}
  </>,
  dandelion: () => <><Stem /><Petals n={26} far={24} w={3.4} h={14} fill="#fdd835" edge="#e0a800" /><Petals n={20} far={16} w={3.2} h={11} fill="#ffeb3b" edge="#e0a800" start={7} /><Petals n={12} far={7} w={3} h={8} fill="#ffd21f" edge="#e0a800" /></>,
  lavender: () => [[36, -10], [60, 0], [84, 10]].map(([x, lean]) => (
    <g key={x} transform={`rotate(${lean} ${x} 136)`}><path d={`M${x} 60 V136`} stroke={STEM} strokeWidth="3.5" strokeLinecap="round" />
      {Array.from({ length: 7 }, (_, i) => <g key={i}><ellipse cx={x - 6} cy={28 + i * 9} rx={3.5 + i * 0.5} ry="6" fill="#9575cd" transform={`rotate(-28 ${x - 6} ${28 + i * 9})`} /><ellipse cx={x + 6} cy={28 + i * 9} rx={3.5 + i * 0.5} ry="6" fill="#7e57c2" transform={`rotate(28 ${x + 6} ${28 + i * 9})`} /></g>)}
      <ellipse cx={x} cy="20" rx="4" ry="8" fill="#b39ddb" /></g>)),
  daffodil: () => <><Stem /><Points n={6} w={19} h={44} fill="#ffeb3b" edge="#d9b300" /><circle cx="60" cy="48" r="17" fill="#fb8c00" /><Petals n={10} far={15} w={4.5} h={4.5} fill="#ffa726" edge="#e07600" /><circle cx="60" cy="48" r="10" fill="#e56a00" /><circle cx="60" cy="48" r="3.5" fill="#ffe082" /></>,
  poppy: () => <><Stem /><ellipse cx="60" cy="28" rx="30" ry="24" fill="#e53935" stroke="#b71c1c" /><ellipse cx="36" cy="50" rx="24" ry="27" fill="#ef4b42" stroke="#b71c1c" /><ellipse cx="84" cy="50" rx="24" ry="27" fill="#ef4b42" stroke="#b71c1c" /><ellipse cx="60" cy="66" rx="29" ry="22" fill="#f4584d" stroke="#b71c1c" />
    <circle cx="60" cy="48" r="12" fill="#241a24" />{around(14, (a) => <circle key={a} cx="60" cy="31" r="2" fill="#241a24" transform={`rotate(${a} 60 48)`} />)}<circle cx="60" cy="48" r="5" fill="#9ccc65" /></>,
  bluebell: () => <>
    <path d="M46 136 Q40 60 62 26 Q76 8 96 20" stroke={STEM} strokeWidth="4.5" fill="none" strokeLinecap="round" /><path d="M46 134 Q20 110 16 70 Q42 94 46 134 Z" fill={LEAF} />
    {[[96, 22], [76, 34], [92, 56], [66, 62], [78, 88]].map(([x, y], i) => <g key={i}><path d={`M${[96, 70, 56, 50, 46][i]} ${[20, 18, 40, 54, 80][i]} Q${x} ${y - 14} ${x} ${y}`} stroke={STEM} strokeWidth="2" fill="none" />
      <path d={`M${x - 7} ${y} Q${x} ${y - 8} ${x + 7} ${y} L${x + 9} ${y + 18} q4 4 5 5 q-6 1 -8 -2 l-6 5 l-6 -5 q-2 3 -8 2 q1 -1 5 -5 Z`} fill={i % 2 ? '#5c6bc0' : '#7986cb'} stroke="#3949ab" /></g>)}
  </>,
  orchid: () => <><Stem /><Points n={3} w={18} h={44} fill="#e1a6ee" edge="#9c3fb5" /><ellipse cx="34" cy="42" rx="24" ry="20" fill="#d580e8" stroke="#9c3fb5" /><ellipse cx="86" cy="42" rx="24" ry="20" fill="#d580e8" stroke="#9c3fb5" />
    <path d="M60 44 L38 36 M60 44 L36 46 M60 44 L82 36 M60 44 L84 46" stroke="#a94cc2" strokeWidth="1.6" /><path d="M60 46 Q44 54 50 70 Q60 82 70 70 Q76 54 60 46 Z" fill="#a0177f" stroke="#6d0d56" /><circle cx="60" cy="48" r="6" fill="#ffe082" stroke="#d9a400" /></>,
  pansy: () => <><Stem /><circle cx="44" cy="30" r="22" fill="#5e35b1" stroke="#40208c" /><circle cx="76" cy="30" r="22" fill="#5e35b1" stroke="#40208c" /><circle cx="36" cy="54" r="21" fill="#ffd54f" stroke="#d9a400" /><circle cx="84" cy="54" r="21" fill="#ffd54f" stroke="#d9a400" /><path d="M60 46 Q28 70 46 84 Q60 94 74 84 Q92 70 60 46 Z" fill="#ffca28" stroke="#d9a400" />
    <path d="M58 48 L34 50 L42 60 Z M62 48 L86 50 L78 60 Z M60 50 L50 74 L60 68 L70 74 Z" fill="#3b1a6e" /><circle cx="60" cy="49" r="5" fill="#fff59d" /></>,
  iris: () => <><Stem from={70} /><path d="M60 62 Q36 44 44 12 Q62 16 62 60 Z" fill="#7e57c2" stroke="#4a2c91" /><path d="M60 62 Q84 44 76 12 Q58 16 58 60 Z" fill="#9575cd" stroke="#4a2c91" />
    <path d="M60 58 Q28 50 12 72 Q12 94 28 96 Q44 84 60 62 Z M60 58 Q92 50 108 72 Q108 94 92 96 Q76 84 60 62 Z" fill="#673ab7" stroke="#4a2c91" /><path d="M60 58 Q40 78 50 100 Q60 108 70 100 Q80 78 60 58 Z" fill="#5e35b1" stroke="#4a2c91" />
    <path d="M60 64 V88 M52 64 Q36 68 26 80 M68 64 Q84 68 94 80" stroke="#ffd54f" strokeWidth="4.5" fill="none" strokeLinecap="round" /></>,
  hydrangea: () => <><Stem /><circle cx="60" cy="48" r="36" fill="#7fa8e8" />
    <Florets size={13} middle="#f4f7c8" fill={['#90b8f5', '#a9b5f7', '#82c4f0', '#b7a8f0']} spots={[[60, 16], [38, 24], [82, 24], [26, 44], [94, 44], [48, 38], [72, 38], [30, 64], [90, 64], [60, 54], [44, 60], [76, 60], [46, 78], [74, 78], [60, 72]]} /></>,
  'morning-glory': () => <>
    <path d="M30 136 Q70 116 60 84 Q56 70 60 56 M60 96 Q88 92 92 112 q2 10 -8 8" stroke={STEM} strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M58 112 Q40 96 22 104 Q14 88 30 86 Q48 88 58 112 Z" fill={LEAF} />
    <Petals n={5} far={18} w={21} h={20} fill="#3f6fe0" edge="#2a50b0" /><circle cx="60" cy="48" r="27" fill="#4b7bec" /><Points n={5} w={7} h={34} fill="#ffffff" edge="none" /><circle cx="60" cy="48" r="10" fill="#ffffff" /><circle cx="60" cy="48" r="5" fill="#fff176" />
  </>,
  submarine: () => <>
    <path d="M62 44 V22 H78" stroke="#37474f" strokeWidth="6" fill="none" strokeLinejoin="round" /><rect x="44" y="42" width="32" height="20" rx="6" fill="#ffb300" />
    <path d="M100 76 L116 62 V98 L100 88 Z" fill="#ef6c00" /><ellipse cx="58" cy="82" rx="50" ry="27" fill="#ffca28" stroke="#e09600" strokeWidth="2" />
    {[32, 56, 80].map((x) => <circle key={x} cx={x} cy="80" r="8.5" fill="#b3e5fc" stroke="#37474f" strokeWidth="3.5" />)}<path d="M4 122 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0" stroke="#29b6f6" strokeWidth="4" fill="none" strokeLinecap="round" />
    <g fill="none" stroke="#4fc3f7" strokeWidth="2.5"><circle cx="104" cy="44" r="4" /><circle cx="112" cy="30" r="3" /></g>
  </>,
  'hot-air-balloon': () => <>
    <path d="M60 6 Q108 10 102 54 Q96 78 72 96 H48 Q24 78 18 54 Q12 10 60 6 Z" fill="#ef5350" /><path d="M60 6 Q88 12 84 54 Q80 78 66 96 H54 Q40 78 36 54 Q32 12 60 6 Z" fill="#ffd54f" /><path d="M60 6 Q70 14 69 54 Q68 78 63 96 H57 Q52 78 51 54 Q50 14 60 6 Z" fill="#42a5f5" />
    <path d="M49 96 L52 114 M71 96 L68 114" stroke="#6d4c41" strokeWidth="2.5" /><rect x="48" y="112" width="24" height="18" rx="4" fill="#a1662f" /><path d="M48 118 H72 M48 124 H72" stroke="#7a4a1e" strokeWidth="1.5" />
  </>,
  excavator: () => <>
    <path d="M62 66 L90 26 L110 60" stroke="#f9a825" strokeWidth="9" fill="none" strokeLinejoin="round" strokeLinecap="round" /><path d="M98 60 H119 Q120 82 102 84 L96 76 Z" fill="#546e7a" /><path d="M99 82 l-5 6 M106 84 l-3 7" stroke="#546e7a" strokeWidth="3" />
    <path d="M14 70 H74 V96 H14 Z" fill="#ffca28" stroke="#e09600" strokeWidth="2" /><path d="M34 42 H60 L66 70 H34 Z" fill="#ffca28" stroke="#e09600" strokeWidth="2" /><path d="M40 48 H56 L60 68 H40 Z" fill="#b3e5fc" />
    <rect x="8" y="98" width="76" height="24" rx="12" fill="#37474f" />{[21, 38, 55, 71].map((x) => <circle key={x} cx={x} cy="110" r="6.5" fill="#90a4ae" />)}
  </>,
}

export default function Drawing({ id }) {
  const draw = DRAW[id] ?? ANIMAL_DRAW[id]
  return draw ? <svg className="card-drawing" viewBox="0 0 120 140" aria-hidden="true">{draw()}</svg> : null
}
