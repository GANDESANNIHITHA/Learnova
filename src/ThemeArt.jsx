// Drawings for the themes: original StudyMate cartoon characters (K-12) and career avatars (college and master's).
// All SVG, so they are sharp at any size and need no downloads.
const INK = '#1f2433'

function Eye({ x, y, r = 5 }) {
  return <g><circle cx={x} cy={y} r={r} fill="#fff" /><circle cx={x + r * 0.15} cy={y + r * 0.1} r={r * 0.55} fill={INK} /><circle cx={x + r * 0.35} cy={y - r * 0.25} r={r * 0.2} fill="#fff" /></g>
}
const Smile = ({ d, color = INK }) => <path d={d} stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />

const DRAW = {
  dino: () => <>
    <path d="M22 90 Q4 84 10 70 Q22 84 40 80 Z" fill="#43a047" />
    <polygon points="40,64 43,52 51,61" fill="#ffb74d" /><polygon points="51,52 55,40 62,50" fill="#ffb74d" /><polygon points="63,40 69,29 73,40" fill="#ffb74d" />
    <ellipse cx="56" cy="84" rx="28" ry="22" fill="#66bb6a" />
    <ellipse cx="71" cy="66" rx="12" ry="15" fill="#66bb6a" />
    <ellipse cx="79" cy="50" rx="23" ry="18" fill="#66bb6a" />
    <ellipse cx="61" cy="90" rx="16" ry="13" fill="#c5e1a5" />
    <rect x="40" y="96" width="13" height="16" rx="6" fill="#4caf50" /><rect x="63" y="98" width="13" height="14" rx="6" fill="#4caf50" />
    <ellipse cx="78" cy="83" rx="5" ry="8" fill="#4caf50" transform="rotate(-30 78 83)" />
    <Eye x={86} y={45} r={6} />
    <circle cx="92" cy="56" r="4" fill="#ff8a80" opacity=".7" />
    <circle cx="99" cy="47" r="1.3" fill={INK} />
    <Smile d="M86 60 Q93 65 99 58" />
  </>,
  robot: () => <>
    <line x1="60" y1="12" x2="60" y2="26" stroke="#78909c" strokeWidth="3" />
    <circle className="ta-blink" cx="60" cy="11" r="5" fill="#ff5252" />
    <rect x="27" y="38" width="7" height="15" rx="3" fill="#78909c" /><rect x="86" y="38" width="7" height="15" rx="3" fill="#78909c" />
    <rect x="33" y="25" width="54" height="40" rx="13" fill="#b0bec5" />
    <rect x="39" y="31" width="42" height="28" rx="9" fill="#263238" />
    <circle cx="51" cy="43" r="5.5" fill="#4dd0e1" /><circle cx="69" cy="43" r="5.5" fill="#4dd0e1" />
    <Smile d="M50 51 Q60 57 70 51" color="#4dd0e1" />
    <path d="M38 72 L22 88" stroke="#78909c" strokeWidth="8" strokeLinecap="round" /><circle cx="20" cy="90" r="6" fill="#90a4ae" />
    <path d="M82 72 L98 56" stroke="#78909c" strokeWidth="8" strokeLinecap="round" /><circle cx="100" cy="54" r="6" fill="#90a4ae" />
    <rect x="37" y="66" width="46" height="34" rx="10" fill="#90a4ae" />
    <circle cx="60" cy="81" r="8" fill="#ffd54f" />
    <path d="M56 80 q4 -5 8 0 q-4 6 -8 0" fill="#ff7043" />
    <rect x="43" y="70" width="6" height="4" rx="2" fill="#4dd0e1" /><rect x="71" y="70" width="6" height="4" rx="2" fill="#69f0ae" />
    <rect x="44" y="100" width="11" height="12" rx="3" fill="#78909c" /><rect x="65" y="100" width="11" height="12" rx="3" fill="#78909c" />
  </>,
  space: () => <>
    <circle cx="101" cy="22" r="8" fill="#ffca28" /><ellipse cx="101" cy="22" rx="14" ry="4" fill="none" stroke="#ff8f00" strokeWidth="2" transform="rotate(-20 101 22)" />
    <path d="M16 30 l2 5 5 1 -5 2 -2 5 -2 -5 -5 -2 5 -1z" fill="#ffd54f" />
    <rect x="38" y="80" width="44" height="30" rx="13" fill="#fff" stroke="#cfd8dc" strokeWidth="2" />
    <circle cx="60" cy="94" r="5.5" fill="#5b3fd1" />
    <rect x="36" y="76" width="48" height="9" rx="4.5" fill="#b0bec5" />
    <polygon points="41,40 43,20 57,33" fill="#ffa726" /><polygon points="79,40 77,20 63,33" fill="#ffa726" />
    <polygon points="45,36 46,26 53,33" fill="#f8bbd0" /><polygon points="75,36 74,26 67,33" fill="#f8bbd0" />
    <circle cx="60" cy="53" r="22" fill="#ffb74d" />
    <path d="M44 46 Q50 42 54 47 M76 46 Q70 42 66 47" stroke="#f57c00" strokeWidth="2.5" fill="none" />
    <ellipse cx="52" cy="52" rx="3.2" ry="4.2" fill={INK} /><ellipse cx="68" cy="52" rx="3.2" ry="4.2" fill={INK} />
    <polygon points="57,58 63,58 60,62" fill="#ec407a" />
    <Smile d="M54 64 Q57 67 60 63 Q63 67 66 64" />
    <path d="M38 58 H48 M38 63 L48 61 M82 58 H72 M82 63 L72 61" stroke="#8d6e63" strokeWidth="1.4" />
    <circle cx="60" cy="50" r="34" fill="#e1f5fe" fillOpacity=".28" stroke="#fff" strokeWidth="3" />
    <path d="M38 34 Q44 24 54 21" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
  </>,
  unicorn: () => <>
    <circle cx="40" cy="48" r="11" fill="#f48fb1" /><circle cx="33" cy="63" r="11" fill="#ce93d8" /><circle cx="35" cy="79" r="11" fill="#90caf9" /><circle cx="43" cy="93" r="10" fill="#a5d6a7" /><circle cx="52" cy="38" r="9" fill="#ffcc80" />
    <path d="M44 84 Q48 112 82 112 L86 90 Z" fill="#fff" stroke="#f3c6dd" strokeWidth="2" />
    <polygon points="45,46 47,26 58,40" fill="#fff" stroke="#f3c6dd" strokeWidth="2" />
    <ellipse cx="63" cy="62" rx="26" ry="24" fill="#fff" stroke="#f3c6dd" strokeWidth="2" />
    <ellipse cx="78" cy="74" rx="14" ry="11" fill="#fde4f0" />
    <polygon points="57,41 65,8 72,41" fill="#ffd54f" />
    <path d="M60 32 L70 28 M59 24 L68 20" stroke="#ffb300" strokeWidth="2" />
    <Smile d="M63 57 Q68 52 73 57" />
    <path d="M73 55 l3 -3 M70 53 l1 -4" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="70" cy="66" r="4.5" fill="#f48fb1" opacity=".6" />
    <circle cx="82" cy="73" r="1.3" fill={INK} /><circle cx="87" cy="71" r="1.3" fill={INK} />
    <Smile d="M76 81 Q81 84 86 80" />
    <path className="ta-twinkle" d="M100 30 l2 5 5 1 -5 2 -2 5 -2 -5 -5 -2 5 -1z" fill="#ffd54f" />
  </>,
  ocean: () => <>
    {['M36 60 Q26 80 36 92 Q42 100 32 106', 'M48 62 Q42 86 52 102', 'M60 62 Q60 88 60 106', 'M72 62 Q78 86 68 102', 'M84 60 Q94 80 84 92 Q78 100 88 106']
      .map((d) => <path key={d} d={d} stroke="#ff8a65" strokeWidth="9" fill="none" strokeLinecap="round" />)}
    <path d="M28 62 Q28 20 60 20 Q92 20 92 62 Z" fill="#ff8a65" />
    <ellipse cx="60" cy="61" rx="32" ry="8" fill="#ff8a65" />
    <circle cx="44" cy="34" r="4" fill="#ffab91" /><circle cx="76" cy="30" r="3" fill="#ffab91" />
    <Eye x={49} y={46} r={8} /><Eye x={71} y={46} r={8} />
    <circle cx="40" cy="57" r="4" fill="#e64a19" opacity=".35" /><circle cx="80" cy="57" r="4" fill="#e64a19" opacity=".35" />
    <Smile d="M53 58 Q60 64 67 58" />
    <circle className="ta-bubble" cx="100" cy="30" r="5" fill="none" stroke="#4fc3f7" strokeWidth="2" />
    <circle className="ta-bubble b2" cx="106" cy="16" r="3" fill="none" stroke="#4fc3f7" strokeWidth="2" />
  </>,
  hero: () => <>
    <path d="M40 52 Q24 92 28 110 L92 110 Q96 92 80 52 Z" fill="#d32f2f" />
    <path d="M44 68 L32 80 L42 88" stroke="#1e88e5" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M76 68 L92 46" stroke="#1e88e5" strokeWidth="8" strokeLinecap="round" /><circle cx="94" cy="43" r="6" fill="#e0a370" />
    <rect x="47" y="92" width="11" height="16" rx="3" fill="#1e88e5" /><rect x="62" y="92" width="11" height="16" rx="3" fill="#1e88e5" />
    <rect x="45" y="104" width="14" height="8" rx="3" fill="#d32f2f" /><rect x="61" y="104" width="14" height="8" rx="3" fill="#d32f2f" />
    <rect x="43" y="60" width="34" height="36" rx="11" fill="#1e88e5" />
    <circle cx="60" cy="76" r="9" fill="#ffd54f" />
    <polygon points="62,68 55,78 60,78 57,85 65,74 60,74" fill="#d32f2f" />
    <circle cx="60" cy="40" r="19" fill="#e0a370" />
    <path d="M41 38 Q40 18 60 18 Q80 18 79 36 Q70 26 58 28 Q48 30 41 38 Z" fill="#4e342e" />
    <rect x="43" y="34" width="34" height="10" rx="5" fill="#d32f2f" />
    <circle cx="53" cy="39" r="3.2" fill="#fff" /><circle cx="67" cy="39" r="3.2" fill="#fff" />
    <circle cx="53.5" cy="39.5" r="1.6" fill={INK} /><circle cx="67.5" cy="39.5" r="1.6" fill={INK} />
    <Smile d="M53 49 Q60 54 67 49" />
  </>,
}

// A K-12 cartoon character.
export function Character({ id, className = '', label }) {
  const draw = DRAW[id]
  if (!draw) return null
  return <svg className={`theme-art ${className}`} viewBox="0 0 120 120" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{draw()}</svg>
}

// Career avatars: a friendly person with what they will work with.
const PEOPLE = {
  engineer: { skin: '#8d5524', hair: '#1b1b1b', style: 'short', outfit: '#37474f' },
  doctor: { skin: '#f1c27d', hair: '#6d4c41', style: 'long', outfit: '#ffffff' },
  datasci: { skin: '#c68642', hair: '#2b1d14', style: 'bun', outfit: '#6d28d9' },
  business: { skin: '#e0ac69', hair: '#3e2723', style: 'short', outfit: '#263238' },
  lawyer: { skin: '#5c3a21', hair: '#111', style: 'curly', outfit: '#1e3a8a' },
  designer: { skin: '#ffdbac', hair: '#8d6e63', style: 'long', outfit: '#d97706' },
}
const HAIR = {
  short: (c) => <path d="M39 52 Q37 27 60 27 Q83 27 81 52 Q76 37 60 38 Q45 38 39 52 Z" fill={c} />,
  long: (c) => <path d="M37 54 Q35 25 60 25 Q85 25 83 54 L86 82 Q78 76 78 56 Q73 40 60 40 Q47 40 42 56 Q42 76 34 82 Z" fill={c} />,
  bun: (c) => <><circle cx="60" cy="24" r="9" fill={c} /><path d="M39 52 Q37 28 60 28 Q83 28 81 52 Q76 38 60 39 Q45 38 39 52 Z" fill={c} /></>,
  curly: (c) => <g fill={c}>{[[42, 42], [46, 32], [55, 27], [65, 27], [74, 32], [78, 42]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" />)}</g>,
}
const PROPS = {
  engineer: () => <><rect x="32" y="94" width="56" height="26" rx="4" fill="#cfd8dc" /><text x="60" y="112" textAnchor="middle" fontSize="13" fontWeight="800" fill="#3450d8">{'</>'}</text></>,
  doctor: () => <>
    <path d="M49 84 L60 104 L71 84" fill="#14b8a6" />
    <path d="M46 84 Q42 104 52 106 M74 84 Q78 100 70 108" stroke="#455a64" strokeWidth="3" fill="none" strokeLinecap="round" />
    <circle cx="70" cy="110" r="4.5" fill="#90a4ae" stroke="#455a64" strokeWidth="2" />
    <rect x="76" y="94" width="10" height="10" rx="2" fill="#ef4444" /><path d="M81 96 v6 M78 99 h6" stroke="#fff" strokeWidth="2" />
  </>,
  datasci: () => <><rect x="84" y="16" width="30" height="26" rx="5" fill="#fff" stroke="#ddd6fe" strokeWidth="2" />
    <rect x="89" y="30" width="5" height="8" fill="#06b6d4" /><rect x="97" y="25" width="5" height="13" fill="#8b5cf6" /><rect x="105" y="21" width="5" height="17" fill="#22c55e" /></>,
  business: () => <><path d="M50 84 L60 100 L70 84 Z" fill="#fff" /><polygon points="58,86 62,86 64,104 60,110 56,104" fill="#ef4444" />
    <text x="96" y="34" textAnchor="middle" fontSize="20">🚀</text></>,
  lawyer: () => <><path d="M50 84 L60 100 L70 84 Z" fill="#fff" /><polygon points="58,86 62,86 63,104 60,108 57,104" fill="#a16207" />
    <g stroke="#a16207" strokeWidth="2.2" fill="none"><path d="M98 16 V42 M86 22 H110 M92 40 H104" /><path d="M86 22 L82 32 H90 Z M110 22 L106 32 H114 Z" fill="#facc15" /></g></>,
  designer: () => <><ellipse cx="98" cy="30" rx="15" ry="12" fill="#fde68a" />
    <circle cx="92" cy="26" r="3" fill="#ef4444" /><circle cx="100" cy="23" r="3" fill="#3b82f6" /><circle cx="106" cy="30" r="3" fill="#22c55e" /><circle cx="97" cy="35" r="3" fill="#be185d" />
    <path d="M80 40 L86 30" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" /></>,
}

export function CareerAvatar({ id, className = '', label }) {
  const p = PEOPLE[id]
  if (!p) return null
  const back = p.style === 'long' ? HAIR.long(p.hair) : null
  return (
    <svg className={`theme-art ${className}`} viewBox="0 0 120 120" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle cx="60" cy="62" r="54" fill="var(--brand-soft, #e8ecff)" />
      {back}
      <path d="M18 120 Q20 84 60 82 Q100 84 102 120 Z" fill={p.outfit} stroke={p.outfit === '#ffffff' ? '#cfd8dc' : 'none'} strokeWidth="2" />
      {id === 'doctor' && <path d="M48 84 L56 108 M72 84 L64 108" stroke="#cfd8dc" strokeWidth="2" />}
      <rect x="52" y="66" width="16" height="18" rx="4" fill={p.skin} />
      <ellipse cx="60" cy="53" rx="20" ry="22" fill={p.skin} />
      {p.style !== 'long' && HAIR[p.style](p.hair)}
      {p.style === 'long' && <path d="M40 52 Q40 30 60 30 Q80 30 80 52 Q72 40 60 40 Q48 40 40 52 Z" fill={p.hair} />}
      <path d="M49 47 Q53 45 57 47 M63 47 Q67 45 71 47" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="53" cy="53" r="2.3" fill={INK} /><circle cx="67" cy="53" r="2.3" fill={INK} />
      <circle cx="48" cy="60" r="3.5" fill="#f87171" opacity=".3" /><circle cx="72" cy="60" r="3.5" fill="#f87171" opacity=".3" />
      <Smile d="M53 62 Q60 68 67 62" />
      {PROPS[id]()}
    </svg>
  )
}

// The picture for a theme, whichever kind it is.
export function ThemeFigure({ theme, className = '', label }) {
  if (theme.kind === 'kid') return <Character id={theme.id} className={className} label={label} />
  if (theme.kind === 'career') return <CareerAvatar id={theme.id} className={className} label={label} />
  return null
}
