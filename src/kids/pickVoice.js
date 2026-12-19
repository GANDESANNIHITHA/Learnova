const CHILD = /\b(ana|maisie)\b/i // real children's voices (Microsoft Edge)
const FRIENDLY = [/(aria|jenny|ava|emma).*natural/i, /natural/i, /google us english/i, /samantha/i, /zira/i]

// The friendliest English voice on this device. `child`: speak like a child; without a child's voice, a grown-up one is
// spoken higher (`lift` is added to the pitch).
export function pickVoice(voices, child) {
  const english = voices.filter((v) => /^en/i.test(v.lang)), young = english.find((v) => CHILD.test(v.name))
  if (child && young) return { voice: young, lift: 0 }
  const grown = english.filter((v) => !CHILD.test(v.name))
  const liked = FRIENDLY.map((want) => grown.find((v) => want.test(v.name))).find(Boolean)
  return { voice: liked ?? grown.find((v) => v.lang === 'en-US') ?? grown[0] ?? young ?? null, lift: child ? 0.45 : 0 }
}
