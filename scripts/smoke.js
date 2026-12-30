// npm run smoke: does the diagnostics give the known answers on the hand-written
// AB/BC scene when it is moved, turned about the vertical and renamed?
// This checks the diagnostics, NOT how often a child's action succeeds.
import { pathToFileURL } from 'node:url'
import { inspectFrames, stepLoop, turnsAround } from '../src/index.js'
import { abBcDefectFrames, abBcFrames } from '../scenes/ab-bc.js'

const TOLERANCE = 0.01
const VARIANTS = 20

// Fixed list: no clock and no random numbers, so every run sees the same input.
// Variant 0 is the scene as written.
export const variants = Array.from({ length: VARIANTS }, (_, n) => ({
  name: `вариант ${n}`,
  angle: n * 2 * Math.PI / VARIANTS,
  shift: [n * 37 % 101 - n * 3, n * 53 % 89 - n * 2],
  rename: id => n === 0 ? id : `${id}-${n * 7 % 20}`,
}))

function place(frames, { angle, shift, rename }) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const move = ([x, y, ...z]) => [x * cos - y * sin + shift[0], x * sin + y * cos + shift[1], ...z]
  return frames.map(({ bands, pegs }) => ({
    bands: bands.map(band => ({ ...band, id: rename(band.id), points: band.points.map(move) })),
    pegs: pegs.map(peg => ({ ...peg, id: rename(peg.id), center: move(peg.center) })),
  }))
}

// The last frame with the red loop pulled off peg B, every gap still clean.
function lostTurnFrames() {
  const frames = abBcFrames()
  const red = frames.at(-1).bands[0]
  red.points = red.points.map(([x, y, z]) => [Math.min(x, 10), y, z])
  return frames
}

const heldAtRest = { red: [1, 1, 0], blue: [0, 1, 1] }
const cases = [
  { type: 'чистая сцена', frames: abBcFrames, hits: [] },
  { type: 'нить в столбике', frames: abBcDefectFrames, hits: [{ frame: 1, band: 'red', peg: 'A', edge: 5 }] },
  { type: 'пропал виток', frames: lostTurnFrames, hits: [], lost: ['red', 1] },
]

const key = ({ frame, band, peg, edge }) => [frame, band, peg, edge].join(' / ')

// tools can be replaced in tests to prove that a broken detector is noticed.
export function runSmoke(tools = {}) {
  const { inspect = inspectFrames, turns = turnsAround } = tools
  const counts = {}
  const mismatches = []
  for (const { type, frames, hits, lost } of cases) {
    const count = counts[type] = { runs: 0, missed: 0, falseAlarms: 0, uncertain: 0 }
    for (const variant of variants) {
      count.runs++
      const placed = place(frames(), variant)
      const say = (kind, what) => {
        count[kind]++
        mismatches.push(`${variant.name}, ${type}: ${what}`)
      }

      const expected = new Set(hits.map(hit =>
        key({ ...hit, band: variant.rename(hit.band), peg: variant.rename(hit.peg) })))
      const report = inspect(placed, TOLERANCE)
      const found = new Set(report.penetrations.map(key))
      for (const hit of expected) if (!found.has(hit)) say('missed', `не найдено ${hit}`)
      for (const hit of found) if (!expected.has(hit)) say('falseAlarms', `лишнее ${hit}`)
      for (const hit of report.uncertain) say('uncertain', `не решено ${key(hit)}`)

      // Turns are read only at rest: the first and the last frame.
      for (const at of [0, placed.length - 1]) {
        const { bands, pegs } = placed[at]
        for (const [b, name] of ['red', 'blue'].entries()) {
          const flat = bands[b].points.map(([x, y]) => [x, y])
          pegs.forEach((peg, p) => {
            const got = turns(flat, peg.center)
            const want = heldAtRest[name][p]
            const broken = at > 0 && lost?.[0] === name && lost[1] === p
            const where = `витки, кадр ${at}, ${bands[b].id}, ${peg.id}`
            if (got === null) say('uncertain', where)
            else if (broken && got === want) say('missed', where)
            else if (!broken && got !== want) say('falseAlarms', where)
          })
        }
      }
    }
  }
  return { counts, mismatches }
}

// A free loop on its own: it must shrink, stay finite and keep its centre.
export function runFreeLoop(step = stepLoop) {
  const start = [[0, 0], [12, 0], [12, 12], [0, 12]]
  const options = { restLength: 40, stiffness: 100, mass: 1, damping: 2, dt: 0.01 }
  let state = { points: start, velocities: start.map(() => [0, 0]) }
  for (let i = 0; i < 100; i++) state = step(state, options)
  const { points } = state
  const drift = Math.hypot(...[0, 1].map(k => points.reduce((sum, p) => sum + p[k], 0) / 4 - 6))
  const side = Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1])
  const ok = points.flat().every(Number.isFinite) && drift < 1e-9 && side > 0 && side < 12
  return { ok, drift, side }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const began = performance.now()
  const { counts, mismatches } = runSmoke()
  const loop = runFreeLoop()
  for (const [type, { runs, missed, falseAlarms, uncertain }] of Object.entries(counts)) {
    console.log(`${type}: вариантов ${runs}, пропущено ${missed}, ложных тревог ${falseAlarms}, не решено ${uncertain}`)
  }
  console.log(`свободное кольцо, 100 шагов: ${loop.ok ? 'сходится' : 'НЕ СХОДИТСЯ'}, сторона ${loop.side.toFixed(3)}`)
  for (const line of mismatches) console.log(`расхождение: ${line}`)
  console.log(`Проверена диагностика, а не успешность действий. ${Math.round(performance.now() - began)} мс`)
  if (mismatches.length > 0 || !loop.ok) process.exitCode = 1
}
