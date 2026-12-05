// The sign-in illustration: a student at a desk, focused on their laptop, dreaming of a future career.
// Drawn in SVG so it is sharp at any size and needs no download. Animations stop for people who prefer less motion.
export const CAREERS = [['🩺', 'Doctor'], ['🚀', 'Engineer'], ['💻', 'Coder'], ['🎨', 'Artist'], ['🔬', 'Scientist']]

const SKIN = '#c68642', SKIN_DARK = '#a8702f', HAIR = '#2b1d14', HOODIE = '#ff7a59', JEANS = '#26338f', NAVY = '#1e2a78'

export default function StudyBuddy({ className = '' }) {
  return (
    <svg className={`study-buddy ${className}`} viewBox="0 0 440 320" role="img"
      aria-label="A student studying at a desk with a laptop and books, dreaming of becoming a doctor, engineer, coder, artist or scientist">
      {/* soft glow behind the scene */}
      <circle cx="220" cy="180" r="138" fill="#ffffff" opacity=".1" />
      <circle cx="220" cy="180" r="100" fill="#ffffff" opacity=".07" />
      <ellipse cx="225" cy="300" rx="190" ry="9" fill="#0b1240" opacity=".22" />

      {/* floating study icons */}
      <g className="sb-float f1"><circle cx="58" cy="62" r="20" fill="#ffd54f" /><text x="58" y="68" textAnchor="middle" fontSize="16" fontWeight="800" fill={NAVY}>A+</text></g>
      <text className="sb-float f2" x="384" y="104" fontSize="26" textAnchor="middle">💡</text>
      <text className="sb-float f3" x="72" y="150" fontSize="22" textAnchor="middle">✏️</text>
      <text className="sb-float f4" x="44" y="222" fontSize="24" textAnchor="middle">🎓</text>
      <text className="sb-float f5" x="408" y="44" fontSize="18" textAnchor="middle">⭐</text>

      {/* plant */}
      <ellipse cx="66" cy="262" rx="7" ry="20" fill="#43a047" transform="rotate(-28 66 262)" />
      <ellipse cx="88" cy="258" rx="7" ry="22" fill="#66bb6a" transform="rotate(24 88 258)" />
      <ellipse cx="77" cy="252" rx="7" ry="24" fill="#2e7d32" />
      <path d="M60 268 H94 L89 296 H65 Z" fill="#ef6c00" />
      <rect x="58" y="266" width="38" height="7" rx="3" fill="#f57c00" />

      {/* chair */}
      <rect x="110" y="166" width="13" height="94" rx="6" fill={NAVY} />
      <rect x="110" y="252" width="74" height="10" rx="5" fill={NAVY} />
      <rect x="143" y="262" width="8" height="30" fill={NAVY} />
      <rect x="120" y="290" width="54" height="6" rx="3" fill={NAVY} />

      {/* desk */}
      <rect x="232" y="236" width="8" height="60" fill="#d9a35b" />
      <rect x="394" y="236" width="8" height="60" fill="#d9a35b" />
      <rect x="190" y="226" width="222" height="11" rx="4" fill="#f6c177" />
      <rect x="196" y="237" width="210" height="4" fill="#d9a35b" />

      {/* legs */}
      <path d="M150 250 L212 254" stroke={JEANS} strokeWidth="20" strokeLinecap="round" />
      <path d="M212 254 L210 290" stroke={JEANS} strokeWidth="16" strokeLinecap="round" />
      <ellipse cx="219" cy="294" rx="15" ry="6" fill="#fff" />
      <path d="M210 293 H228" stroke={HOODIE} strokeWidth="2" />

      {/* body (hoodie) */}
      <path d="M128 254 L134 194 Q138 172 158 170 Q178 170 181 192 L186 254 Z" fill={HOODIE} />
      <path d="M150 172 Q146 184 152 196" stroke="#e8603f" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="153" y="156" width="13" height="16" rx="3" fill={SKIN} />

      {/* head */}
      <circle cx="162" cy="140" r="24" fill={SKIN} />
      <circle cx="154" cy="144" r="4.5" fill={SKIN_DARK} />
      <path d="M138 142 Q134 112 162 111 Q188 111 189 132 Q178 123 168 128 Q161 119 151 128 Q147 140 147 154 Q139 152 138 142 Z" fill={HAIR} />
      <path d="M184 140 Q190 145 185 148" stroke={SKIN_DARK} strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse className="sb-eye" cx="177" cy="140" rx="2.2" ry="3" fill="#1b1b1b" />
      <circle cx="178" cy="140" r="6.5" fill="#ffffff" fillOpacity=".15" stroke={NAVY} strokeWidth="2" />
      <path d="M171.5 139 L156 141" stroke={NAVY} strokeWidth="2" />
      <path d="M172 131 Q177 129 183 131" stroke={HAIR} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M174 152 Q179 155 183 151" stroke="#7a3b1c" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* laptop, with its screen lighting up the student's face */}
      <polygon className="sb-glow" points="291,220 304,160 186,128 186,158" fill="#bfe3ff" />
      <rect x="226" y="218" width="72" height="8" rx="3" fill="#cfd8dc" />
      <polygon points="289,222 298,222 318,162 304,157" fill="#b0bec5" />
      <path d="M306 186 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5 z" fill="#ffd54f" />

      {/* arm on the keyboard */}
      <path d="M160 188 L185 215" stroke={HOODIE} strokeWidth="14" strokeLinecap="round" />
      <path d="M185 215 L231 219" stroke={HOODIE} strokeWidth="13" strokeLinecap="round" />
      <circle cx="236" cy="219" r="6.5" fill={SKIN} />

      {/* books and a warm drink */}
      <rect x="328" y="214" width="54" height="12" rx="2" fill="#4fc3f7" />
      <rect x="332" y="203" width="47" height="11" rx="2" fill="#81c784" />
      <rect x="326" y="193" width="51" height="10" rx="2" fill="#ffb74d" />
      <rect x="342" y="175" width="17" height="18" rx="3" fill="#fff" />
      <path d="M359 179 q8 1 7 6 t-7 5" stroke="#fff" strokeWidth="3" fill="none" />
      <path className="sb-steam s1" d="M347 170 q-4 -6 0 -11 t0 -11" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path className="sb-steam s2" d="M354 170 q-4 -6 0 -11 t0 -11" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* dreaming of a future career */}
      <circle cx="196" cy="111" r="4" fill="#fff" />
      <circle cx="211" cy="94" r="6.5" fill="#fff" />
      <g fill="#fff">
        <circle cx="260" cy="64" r="26" /><circle cx="291" cy="49" r="32" /><circle cx="322" cy="64" r="26" />
        <rect x="256" y="58" width="70" height="32" rx="16" />
      </g>
      {CAREERS.map(([icon, name], i) => (
        <g key={name} className={`sb-career${i ? '' : ' first'}`} style={{ animationDelay: `${i * 3}s` }}>
          <text x="291" y="66" fontSize="28" textAnchor="middle">{icon}</text>
          <text x="291" y="84" fontSize="11" fontWeight="700" textAnchor="middle" fill="#3450d8">Future {name}</text>
        </g>
      ))}
    </svg>
  )
}
