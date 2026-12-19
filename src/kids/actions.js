// What the anime friends can act out. Each action moves between its `frames`, `ms` for each one, and starts again.
// A frame only says what differs from standing still:
//   l, r: where the hands are [x, y] (l is on the left of the picture); y: jump (minus is up); rot: lean; tilt: head lean;
//   sx, sy: width and height of the body (sx below 0 faces the other way); ll, rl: how high each foot is lifted.
// `cue`: what the teacher asks the child to do. `shut`: eyes closed. `hold`: 'brush', 'bubbles', 'ball' or an emoji in the hand.
export const REST = { l: [60, 206], r: [140, 206], y: 0, rot: 0, tilt: 0, sx: 1, sy: 1, ll: 0, rl: 0 }

const UP = { l: [54, 40], r: [146, 40] }, TOGETHER = { l: [96, 178], r: [104, 178] }
const TOES = { l: [84, 234], r: [116, 234], sy: 0.82 }, KNEES = { l: [86, 218], r: [114, 218], sy: 0.92 }, HEAD = { l: [66, 46], r: [134, 46] }
const STEP = [{ ll: 13, l: [62, 198], r: [132, 170], rot: 2 }, { rl: 13, l: [68, 170], r: [138, 198], rot: -2 }]
const TURN = [{ ...REST }, { sx: 0.08 }, { sx: -1 }, { sx: -0.08 }]

export const ACTIONS = {
  sing: { cue: 'Sway and sing', ms: 600, frames: [{ l: [44, 158], r: [146, 182], rot: 4, tilt: 4 }, { l: [54, 182], r: [156, 158], rot: -4, tilt: -4 }] },
  clap: { cue: 'Clap your hands', ms: 260, frames: [{ l: [66, 176], r: [134, 176] }, TOGETHER] },
  wave: { cue: 'Wave your hand', ms: 320, frames: [{ r: [160, 120], tilt: 4 }, { r: [182, 134], tilt: 4 }] },
  waveclap: { cue: 'Wave, then clap', ms: 320, frames: [{ r: [160, 120] }, { r: [182, 134] }, { r: [160, 120] }, { l: [66, 176], r: [134, 176] }, TOGETHER, { l: [66, 176], r: [134, 176] }, TOGETHER] },
  jump: { cue: 'Jump up high', ms: 340, frames: [{ sy: 0.88, l: [58, 196], r: [142, 196] }, { y: -30, l: [40, 108], r: [160, 108], ll: 4, rl: 4 }] },
  hop: { cue: 'Hop like a frog', ms: 400, frames: [{ sy: 0.74, l: [82, 228], r: [118, 228] }, { y: -32, sy: 1.04, l: [48, 150], r: [152, 150], ll: 8, rl: 8 }] },
  bounce: { cue: 'Bounce a ball', ms: 340, hold: 'ball', frames: [{ r: [140, 172], sy: 1 }, { r: [140, 206], sy: 0.95 }] },
  reach: { cue: 'Reach up to the sky', ms: 700, frames: [{ l: [58, 60], r: [142, 60] }, { l: [60, 14], r: [140, 14], y: -8, sy: 1.04 }] },
  climb: { cue: 'Climb up with your hands', ms: 420, frames: [{ l: [56, 40], r: [140, 120], ll: 8 }, { l: [60, 120], r: [144, 40], rl: 8 }] },
  grow: { cue: 'Start small and grow up tall', ms: 1100, frames: [{ sy: 0.72, l: [92, 190], r: [108, 190] }, { sy: 1.05, l: [34, 74], r: [166, 74] }] },
  bend: { cue: 'Bend down low, then stand up tall', ms: 900, frames: [TOES, { ...UP, sy: 1.04 }] },
  bendwave: { cue: 'Bend down and wave goodbye', ms: 420, frames: [{ sy: 0.84, l: [84, 230], r: [166, 132] }, { sy: 0.84, l: [84, 230], r: [186, 146] }] },
  stand: { cue: 'Stand up straight and tall', ms: 900, frames: [{ sy: 0.9 }, { sy: 1.04, l: [64, 204], r: [136, 204] }] },
  stretch: { cue: 'Stretch left, then stretch right', ms: 850, frames: [{ rot: -12, l: [14, 120], r: [96, 24] }, { rot: 12, l: [104, 24], r: [186, 120] }] },
  toes: { cue: 'Touch your toes', ms: 650, frames: [{ l: [70, 200], r: [130, 200] }, TOES] },
  wiggletoes: { cue: 'Wiggle your toes', ms: 180, frames: [{ ll: 6, l: [66, 206], r: [134, 206] }, { rl: 6, l: [66, 206], r: [134, 206] }] },
  head: { cue: 'Touch your head', ms: 600, frames: [HEAD, { ...HEAD, tilt: 5 }] },
  headtoes: { cue: 'Touch your head, then your toes', ms: 900, frames: [HEAD, HEAD, TOES, TOES] },
  kneesnose: { cue: 'Touch your knees, then your nose', ms: 900, frames: [KNEES, KNEES, { r: [104, 121] }, { r: [104, 121] }] },
  stamp: { cue: 'Stamp your feet', ms: 230, frames: [{ ll: 16, l: [58, 190], r: [142, 190] }, {}, { rl: 16, l: [58, 190], r: [142, 190] }, {}] },
  march: { cue: 'March with your feet', ms: 340, frames: STEP },
  run: { cue: 'Run on the spot', ms: 170, frames: STEP.map((f) => ({ ...f, y: -4 })) },
  turn: { cue: 'Turn around', ms: 300, frames: TURN },
  turnsit: { cue: 'Turn around and sit down', ms: 360, frames: [...TURN, { ...REST }, { sy: 0.78, l: [78, 214], r: [122, 214] }, { sy: 0.78, l: [78, 214], r: [122, 214] }] },
  sit: { cue: 'Sit down and rest', ms: 1200, frames: [{ sy: 0.8, l: [80, 214], r: [120, 214] }, { sy: 0.78, l: [80, 214], r: [120, 214], tilt: 3 }] },
  sleep: { cue: 'Close your eyes and pretend to sleep', ms: 1300, shut: true, frames: [{ l: [128, 144], r: [140, 138], tilt: 12 }, { l: [128, 146], r: [140, 140], tilt: 15, sy: 0.98 }] },
  tiptoe: { cue: 'Tiptoe very softly', ms: 520, frames: [{ ll: 8, sy: 1.03, l: [74, 170], r: [126, 178], rot: 3 }, { rl: 8, sy: 1.03, l: [74, 178], r: [126, 170], rot: -3 }] },
  cat: { cue: 'Show your cat paws', ms: 450, frames: [{ l: [56, 136], r: [144, 148], tilt: -4 }, { l: [56, 148], r: [144, 136], tilt: 4 }] },
  wag: { cue: 'Wag like a happy puppy', ms: 190, frames: [{ rot: 6, l: [78, 178], r: [122, 178] }, { rot: -6, l: [78, 178], r: [122, 178] }] },
  duck: { cue: 'Flap your wings like a duck', ms: 260, frames: [{ l: [42, 188], r: [158, 188], rot: 5 }, { l: [34, 154], r: [166, 154], rot: -5 }] },
  fly: { cue: 'Flap your arms and fly', ms: 240, frames: [{ l: [22, 176], r: [178, 176], y: 0 }, { l: [26, 118], r: [174, 118], y: -10 }] },
  swim: { cue: 'Swim with your arms', ms: 480, frames: [{ l: [26, 128], r: [128, 190], rot: -4 }, { l: [72, 190], r: [174, 128], rot: 4 }] },
  twinkle: { cue: 'Twinkle your fingers', ms: 240, frames: [{ l: [34, 96], r: [160, 84] }, { l: [40, 84], r: [166, 96] }] },
  tap: { cue: 'Tap, tap, tap with your fingers', ms: 200, frames: [{ l: [80, 176], r: [120, 194] }, { l: [80, 194], r: [120, 176] }] },
  tickle: { cue: 'Wiggle your fingers and tickle the air', ms: 200, frames: [{ l: [40, 150], r: [154, 138], tilt: 3 }, { l: [46, 138], r: [160, 150], tilt: -3 }] },
  shake: { cue: 'Shake your hands', ms: 130, frames: [{ l: [52, 148], r: [140, 138] }, { l: [60, 138], r: [148, 148] }] },
  count: { cue: 'Count on your fingers', ms: 480, frames: [{ r: [152, 150], l: [80, 188] }, { r: [152, 132], l: [80, 188] }] },
  point: { cue: 'Point and say it', ms: 520, frames: [{ r: [176, 112] }, { r: [184, 104], tilt: 3 }] },
  listen: { cue: 'Put your hand by your ear and listen', ms: 900, frames: [{ r: [157, 106], tilt: 6 }, { r: [157, 106], tilt: 10 }] },
  hide: { cue: 'Hide your eyes', ms: 900, frames: [{ l: [77, 106], r: [123, 106] }, { l: [77, 106], r: [123, 106] }, { l: [46, 132], r: [154, 132] }] },
  smile: { cue: 'Show me your biggest smile', ms: 600, frames: [{ l: [62, 132], r: [138, 132], tilt: -5 }, { l: [62, 132], r: [138, 132], tilt: 5 }] },
  hug: { cue: 'Give yourself a hug', ms: 700, frames: [{ l: [118, 180], r: [82, 180], rot: -3 }, { l: [118, 180], r: [82, 180], rot: 3 }] },
  show: { cue: 'Hold out your hands', ms: 700, frames: [{ l: [74, 190], r: [126, 190] }, { l: [36, 172], r: [164, 172] }] },
  sun: { cue: 'Make a big circle with your arms', ms: 800, frames: [{ l: [88, 12], r: [112, 12] }, { l: [20, 110], r: [180, 110] }, { l: [60, 206], r: [140, 206] }, { l: [20, 110], r: [180, 110] }] },
  rain: { cue: 'Make raindrops fall with your fingers', ms: 420, frames: [{ l: [42, 92], r: [158, 92] }, { l: [50, 130], r: [150, 130] }, { l: [44, 166], r: [156, 166] }, { l: [52, 204], r: [148, 204] }] },
  wind: { cue: 'Sway like a tree in the wind', ms: 850, frames: [{ l: [14, 108], r: [86, 40], rot: -9 }, { l: [114, 40], r: [186, 108], rot: 9 }] },
  sway: { cue: 'Sway from side to side', ms: 750, frames: [{ l: [42, 178], r: [128, 168], rot: -6 }, { l: [72, 168], r: [158, 178], rot: 6 }] },
  pickup: { cue: 'Pick it up and put it away', ms: 700, frames: [{ sy: 0.82, l: [112, 226], r: [132, 226] }, { l: [130, 150], r: [156, 150], rot: 4 }] },
  eat: { cue: 'Pretend to take a bite', ms: 520, hold: '🍎', frames: [{ r: [140, 168] }, { r: [114, 138] }] },
  brush: { cue: 'Brush your teeth', ms: 200, hold: 'brush', frames: [{ r: [124, 136] }, { r: [136, 134] }] },
  nono: { cue: 'Wag your finger: no, no!', ms: 260, frames: [{ r: [146, 126], l: [72, 190], tilt: -5 }, { r: [166, 126], l: [72, 190], tilt: 5 }] },
  wash: { cue: 'Rub your hands together', ms: 240, hold: 'bubbles', frames: [{ l: [90, 174], r: [106, 182] }, { l: [98, 182], r: [114, 174] }] },
}

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t)
// The whole pose, `time` ms after the action began.
export function poseAt(action, time) {
  const n = action.frames.length, at = Math.max(0, time) / action.ms, i = Math.floor(at) % n, t = ease(at - Math.floor(at))
  const from = { ...REST, ...action.frames[i] }, to = { ...REST, ...action.frames[(i + 1) % n] }
  return Object.fromEntries(Object.keys(REST).map((k) => [k, mix(from[k], to[k], t)]))
}
// An arm from the shoulder to the hand, with a soft elbow on the outside. `side`: -1 left, 1 right.
export function armPath(side, [x, y]) {
  const sx = 100 + side * 24, sy = 168, reach = Math.hypot(x - sx, y - sy)
  // Raised arms bow outwards, around the head.
  const bend = Math.max(0, 26 - reach * 0.22) + Math.max(0, 100 - y) * 0.7 * Math.min(1, Math.max(0, (70 - Math.abs(x - 100)) / 20))
  return `M${sx} ${sy} Q${((sx + x) / 2 + side * bend).toFixed(1)} ${((sy + y) / 2 + Math.min(bend, 26) * 0.4).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
}
