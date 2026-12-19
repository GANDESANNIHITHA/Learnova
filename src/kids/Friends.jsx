import { useEffect, useId, useState } from 'react'
import { ACTIONS, armPath, poseAt } from './actions.js'

// The Kids Zone teachers: original anime-style characters drawn for Learnova (SVG, so nothing is downloaded).
// `pitch` and `rate` give each one a slightly different speaking voice.
export const FRIENDS = {
  hana: { name: 'Hana', role: 'Rhymes and poems', hair: '#ff8fb8', shade: '#e0608f', eye: '#8e3fc9', skin: '#ffe2cf', top: '#7c4ddb', trim: '#ffd54f', pitch: 1.25, rate: 0.88,
    hello: "Hi, I'm Hana! Let's read a rhyme together!" },
  mimi: { name: 'Mimi', role: 'Colors', hair: '#a78bfa', shade: '#7c5fd6', eye: '#0aa5a0', skin: '#f3c9a5', top: '#ff7a59', trim: '#ffffff', pitch: 1.35, rate: 0.9,
    hello: "Meow! I'm Mimi. I love every color!" },
  riku: { name: 'Riku', role: 'Fruits', hair: '#43b581', shade: '#2c8a5f', eye: '#a35a12', skin: '#c98d5e', top: '#ffb300', trim: '#2e7d32', pitch: 1.1, rate: 0.92,
    hello: "Hey, I'm Riku! Want to taste some fruit words?" },
  kai: { name: 'Kai', role: 'Numbers', hair: '#3d7bfd', shade: '#2352c4', eye: '#1c4fd0', skin: '#ffdcc2', top: '#e53950', trim: '#ffffff', pitch: 1.05, rate: 0.92,
    hello: "I'm Kai, the number ninja! Can you guess my number?" },
  sora: { name: 'Teacher Sora', role: 'Your AI teacher', hair: '#3b2f4a', shade: '#241b30', eye: '#b3541e', skin: '#e8b58c', top: '#1f8a9e', trim: '#ffffff', pitch: 1.15, rate: 0.88,
    hello: "Hello, I'm Teacher Sora. Ask me anything you want to learn!" },
}

const INK = '#2b2138'

const HAIR_BACK = {
  hana: (f) => <>
    <path d="M50 70 Q8 66 14 120 Q16 160 34 178 Q32 152 46 140 Q62 118 56 84 Z" fill={f.hair} /><path d="M150 70 Q192 66 186 120 Q184 160 166 178 Q168 152 154 140 Q138 118 144 84 Z" fill={f.hair} />
    <path d="M26 92 Q20 130 33 164 M174 92 Q180 130 167 164" stroke={f.shade} strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M44 92 Q42 34 100 32 Q158 34 156 92 L150 122 H50 Z" fill={f.shade} />
  </>,
  mimi: (f) => <path d="M42 92 Q36 30 100 30 Q164 30 158 92 Q164 130 152 154 Q140 146 138 130 H62 Q60 146 48 154 Q36 130 42 92 Z" fill={f.shade} />,
  riku: (f) => <path d="M46 96 Q38 34 100 32 Q162 34 154 96 L146 118 H54 Z" fill={f.shade} />,
  kai: (f) => <path d="M48 104 L34 96 L44 84 L26 68 L45 62 L36 38 L62 42 L70 18 L92 32 L112 12 L124 32 L150 22 L150 46 L174 50 L158 68 L174 86 L156 90 L160 106 L146 116 H54 Z" fill={f.shade} />,
  sora: (f) => <path d="M42 94 Q36 28 100 28 Q164 28 158 94 Q168 150 160 192 Q140 200 132 176 H68 Q60 200 40 192 Q32 150 42 94 Z" fill={f.hair} />,
}
const HAIR_FRONT = {
  hana: (f) => <>
    <path d="M46 98 Q40 36 100 34 Q160 36 154 98 Q150 82 142 72 Q138 86 128 90 Q130 76 124 64 Q116 86 100 92 Q104 78 100 66 Q90 86 72 90 Q76 78 74 68 Q56 78 46 98 Z" fill={f.hair} />
    <path d="M66 50 Q98 36 132 50" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".5" />
    {[[46, 66], [154, 66]].map(([x, y]) => <g key={x}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 8} rx="5.5" ry="8" fill="#fff0f6" stroke="#f48fb1" strokeWidth="1" transform={`rotate(${a} ${x} ${y})`} />)}<circle cx={x} cy={y} r="4" fill={f.trim} /></g>)}
  </>,
  mimi: (f) => <>
    <path d="M52 58 L48 12 L86 36 Z M148 58 L152 12 L114 36 Z" fill={f.hair} /><path d="M58 44 L55 25 L72 36 Z M142 44 L145 25 L128 36 Z" fill="#ffc1d9" />
    <path d="M44 104 Q34 32 100 32 Q166 32 156 104 Q152 86 146 76 L134 88 L128 70 L114 90 L102 68 L88 90 L74 70 L66 88 L54 76 Q48 86 44 104 Z" fill={f.hair} />
    <path d="M68 48 Q100 38 130 48" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".45" />
  </>,
  riku: (f) => <>
    <path d="M46 98 Q36 34 98 30 Q164 32 154 98 Q152 84 144 74 Q126 78 112 62 Q104 80 76 82 Q80 76 80 68 Q58 78 46 98 Z" fill={f.hair} />
    <path d="M98 34 Q92 14 106 6 Q112 22 100 34 Q116 18 130 20 Q124 36 100 36 Z" fill="#8bd450" stroke="#4f9d2b" strokeWidth="1.5" />
    <path d="M62 52 Q82 40 104 44" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".4" />
  </>,
  kai: (f) => <>
    <path d="M46 100 Q40 62 58 46 Q78 28 104 30 Q146 34 154 100 L142 72 L132 92 L122 68 L106 94 L96 68 L80 92 L72 70 L58 82 Z" fill={f.hair} />
    <path d="M48 62 Q100 42 152 62 L153 74 Q100 54 47 74 Z" fill={f.top} /><path d="M100 50 l3 6 6 1 -4.5 4.5 1 6.5 -5.5 -3 -5.5 3 1 -6.5 -4.5 -4.5 6 -1z" fill="#ffd54f" />
  </>,
  sora: (f) => <>
    <path d="M44 104 Q36 34 100 32 Q164 34 156 104 Q152 84 136 70 Q118 60 104 46 Q96 74 62 80 Q50 88 44 104 Z" fill={f.hair} />
    <path d="M70 48 Q94 36 120 44" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".35" />
    <path d="M138 52 l3.5 8 8 1 -6 6 2 8 -7.5 -4 -7.5 4 2 -8 -6 -6 8 -1z" fill="#ffd54f" />
  </>,
}

// Plays an action over and over. Where the student asked for less motion, it changes slowly between still poses.
function usePose(act) {
  const [pose, setPose] = useState(null)
  useEffect(() => {
    const action = ACTIONS[act]
    if (!action) { setPose(null); return }
    const began = performance.now()
    setPose(poseAt(action, 0))
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      let i = 0
      const timer = setInterval(() => setPose(poseAt(action, ++i * action.ms)), 1400)
      return () => clearInterval(timer)
    }
    let frame = requestAnimationFrame(function step(now) { setPose(poseAt(action, now - began)); frame = requestAnimationFrame(step) })
    return () => cancelAnimationFrame(frame)
  }, [act])
  return ACTIONS[act] ? pose : null
}

// What the friend holds while acting: a toothbrush, soap bubbles, a ball or a snack.
function Prop({ hold, hand: [x, y] }) {
  if (hold === 'brush') return <g transform={`translate(${x} ${y}) rotate(-14)`}><path d="M6 0 H-26" stroke="#29b6f6" strokeWidth="5" strokeLinecap="round" /><rect x="-30" y="-9" width="13" height="8" rx="2" fill="#fff" stroke="#90a4ae" /></g>
  if (hold === 'bubbles') return <g fill="#e1f5fe" stroke="#4fc3f7" strokeWidth="1.5">{[[-14, -14, 7], [4, -20, 5], [12, -6, 6], [-4, -32, 4], [16, -24, 3.5]].map(([dx, dy, r]) => <circle key={dx} cx={x + dx} cy={y + dy} r={r} />)}</g>
  if (hold === 'ball') { const by = y + 18 + (y - 172) * 0.25; return <g><circle cx={x + 8} cy={by} r="13" fill="#ff7043" stroke="#bf360c" strokeWidth="1.5" /><path d={`M${x - 4} ${by - 3} Q${x + 8} ${by + 5} ${x + 20} ${by - 3}`} stroke="#fff" strokeWidth="3" fill="none" /></g> }
  return <text x={x} y={y} fontSize="26" textAnchor="middle" dominantBaseline="central">{hold}</text>
}

function Eye({ x, id, closed, shut, side }) {
  if (shut) return <path d={`M${x - 12} 101 Q${x} 114 ${x + 12} 101`} stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
  if (closed) return <path d={`M${x - 12} 106 Q${x} 92 ${x + 12} 106`} stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
  return (
    <g className="kf-eye">
      <ellipse cx={x} cy="103" rx="11.5" ry="15.5" fill="#fff" />
      <ellipse cx={x} cy="104" rx="10" ry="14" fill={`url(#${id})`} />
      <ellipse cx={x} cy="104" rx="4.5" ry="7" fill={INK} />
      <ellipse cx={x - 4} cy="96.5" rx="4" ry="5" fill="#fff" /><circle cx={x + 4.5} cy="111" r="2.4" fill="#fff" opacity=".9" />
      <path d={`M${x - 13} 97 Q${x} 80 ${x + 13} 97`} stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d={side < 0 ? `M${x - 12} 96 l-5 -4` : `M${x + 12} 96 l5 -4`} stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

// `mood`: happy | talk | listen | cheer | think. `act`: an action to perform (a key in actions.js); cheering comes first.
export default function Friend({ id, mood = 'happy', act, className = '', label }) {
  const iris = useId().replace(/:/g, '')
  const pose = usePose(mood === 'cheer' ? undefined : act), action = pose && ACTIONS[act]
  const f = FRIENDS[id]
  if (!f) return null
  const up = mood === 'cheer'
  const sleeve = { stroke: f.top, strokeWidth: 17, fill: 'none', strokeLinecap: 'round' }, hand = { fill: f.skin }
  // A hand by the face is drawn with its arm in front of the head; a raised arm goes behind it.
  const arms = pose && [[-1, pose.l], [1, pose.r]].map(([side, p]) => ({ side, p, d: armPath(side, p), face: p[0] > 66 && p[0] < 134 && p[1] > 92 && p[1] < 148 }))
  const tilt = pose ? `rotate(${pose.tilt} 100 145)` : undefined
  return (
    <svg className={`kid-friend mood-${mood} ${className}`} viewBox="0 0 200 250" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs><linearGradient id={iris} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={INK} /><stop offset=".45" stopColor={f.eye} /><stop offset="1" stopColor="#fff" stopOpacity=".85" /></linearGradient></defs>
      <ellipse cx="100" cy="243" rx="46" ry="6" fill="#000" opacity=".1" />
      <g className="kf-body"><g transform={pose ? `translate(100 ${240 + pose.y}) rotate(${pose.rot}) scale(${pose.sx} ${pose.sy}) translate(-100 -240)` : undefined}>
        <g transform={tilt}>{HAIR_BACK[id](f)}</g>
        {id === 'mimi' && <path className="kf-tail" d="M132 210 Q176 214 168 176" stroke={f.hair} strokeWidth="11" fill="none" strokeLinecap="round" />}
        <path d={`M88 214 V${234 - (pose?.ll ?? 0)} M112 214 V${234 - (pose?.rl ?? 0)}`} stroke={f.skin} strokeWidth="13" strokeLinecap="round" />
        <path d="M78 240 Q78 229 89 229 H95 V240 Z" fill={INK} transform={pose ? `translate(0 ${-pose.ll})` : undefined} />
        <path d="M122 240 Q122 229 111 229 H105 V240 Z" fill={INK} transform={pose ? `translate(0 ${-pose.rl})` : undefined} />
        {pose ? null : up ? <><path d="M76 168 Q52 160 42 136" {...sleeve} /><path d="M124 168 Q148 160 158 136" {...sleeve} /><circle cx="39" cy="129" r="9" {...hand} /><circle cx="161" cy="129" r="9" {...hand} /></>
          : <><path d="M76 168 Q62 182 62 198" {...sleeve} /><circle cx="62" cy="207" r="8.5" {...hand} /></>}
        <rect x="91" y="138" width="18" height="20" rx="7" fill={f.skin} />
        <path d="M72 162 Q100 148 128 162 L134 204 Q100 214 66 204 Z" fill={f.top} />
        <path d={id === 'riku' || id === 'kai' ? 'M67 200 Q100 210 133 200 L134 220 H104 L100 212 L96 220 H66 Z' : 'M66 198 Q100 208 134 198 L146 222 Q100 232 54 222 Z'} fill={id === 'sora' ? '#27405c' : id === 'kai' ? '#273a6b' : f.trim} stroke="#0000001a" />
        <path d="M82 155 L100 176 L118 155 L124 160 L100 188 L76 160 Z" fill={f.trim} stroke="#0000001a" />
        <path d="M100 180 l-11 -6 v13 z M100 180 l11 -6 v13 z" fill={id === 'mimi' ? f.eye : '#ef4f6b'} /><circle cx="100" cy="180" r="3.5" fill="#fff" />
        {pose && arms.filter((a) => !a.face).map((a) => <path key={a.side} d={a.d} {...sleeve} />)}
        {!pose && !up && (mood === 'listen'
          ? <><path d="M124 168 Q154 166 156 132" {...sleeve} /><circle cx="154" cy="122" r="9" {...hand} /></>
          : mood === 'think' ? <><path d="M124 168 Q148 178 126 156" {...sleeve} strokeWidth="15" /><circle cx="119" cy="147" r="8.5" {...hand} /></>
            : <g className="kf-wave"><path d="M124 168 Q146 172 154 152" {...sleeve} /><circle cx="157" cy="143" r="8.5" {...hand} /></g>)}
        <g transform={tilt}><g className="kf-head">
          <path d="M49 98 q-9 -2 -7 9 q3 10 11 7 z M151 98 q9 -2 7 9 q-3 10 -11 7 z" fill={f.skin} />
          <path d="M50 86 Q48 126 74 140 Q100 154 126 140 Q152 126 150 86 Q148 46 100 46 Q52 46 50 86 Z" fill={f.skin} />
          <Eye x={76} id={iris} closed={up} shut={action?.shut} side={-1} /><Eye x={124} id={iris} closed={up} shut={action?.shut} side={1} />
          <path d={mood === 'think' ? 'M66 80 Q76 74 86 79 M114 75 Q124 70 134 78' : 'M66 79 Q76 73 86 77 M114 77 Q124 73 134 79'} stroke={f.shade} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <ellipse cx="62" cy="121" rx="8" ry="4.5" fill="#ff7b8f" opacity=".45" /><ellipse cx="138" cy="121" rx="8" ry="4.5" fill="#ff7b8f" opacity=".45" />
          <path d="M99 116 l2 2" stroke="#b9765d" strokeWidth="2" strokeLinecap="round" />
          {mood === 'talk' || up
            ? <g className={up ? '' : 'kf-mouth'}><path d={up ? 'M86 124 Q100 128 114 124 Q112 142 100 142 Q88 142 86 124 Z' : 'M90 125 Q100 128 110 125 Q108 137 100 137 Q92 137 90 125 Z'} fill="#a8324a" /><path d="M94 135 Q100 131 106 135 Q104 138.5 100 138.5 Q96 138.5 94 135 Z" fill="#ff8fa0" /></g>
            : mood === 'think' ? <path d="M94 130 Q100 126 106 130" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
              : <path d="M89 126 Q95 133 100 127 Q105 133 111 126" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />}
          {HAIR_FRONT[id](f)}
          {id === 'sora' && <g fill="#ffffff22" stroke={INK} strokeWidth="2.5"><circle cx="76" cy="104" r="18" /><circle cx="124" cy="104" r="18" /><path d="M94 102 Q100 98 106 102" fill="none" /></g>}
        </g></g>
        {pose && arms.filter((a) => a.face).map((a) => <path key={a.side} d={a.d} {...sleeve} />)}
        {action?.hold && <Prop hold={action.hold} hand={pose.r} />}
        {pose && arms.map((a) => <circle key={a.side} cx={a.p[0]} cy={a.p[1]} r="9" {...hand} stroke="#00000022" />)}
      </g></g>
    </svg>
  )
}
