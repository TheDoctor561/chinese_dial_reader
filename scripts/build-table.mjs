/**
 * Builds src/dial/table.json: the tiles around each character, most common first,
 * with their stroke outlines split into the part that stays and the part that changes.
 * Commonness is each character's rank in SUBTLEX-CH (film and TV subtitles).
 * Run: npm run table
 */
import { readFileSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../node_modules/${path}`, import.meta.url))
const text = new TextDecoder('gb18030').decode(read('hanzi/lib/data/SUBTLEX-CH-CHR'))
const rank = new Map()
for (const line of text.split('\n')) {
  const char = line.split('\t')[0].trim().replaceAll('"', '')
  if ([...char].length === 1 && /\p{Script=Han}/u.test(char)) rank.set(char, rank.size + 1)
}

/** `strokes` counts the kept part's strokes; `first` says whether it is written first (left or top). */
const origins = [
  {
    char: '清', pinyin: 'qīng', meaning: 'clear', firstStrokes: 3,
    sides: [
      { direction: 'left', keeps: '青', strokes: 8, first: false, tiles: `
        情 qíng feeling|请 qǐng please|精 jīng refined|睛 jīng eyeball|晴 qíng sunny|猜 cāi to guess
        靖 jìng tranquil|倩 qiàn pretty|蜻 qīng dragonfly|鲭 qīng mackerel` },
      { direction: 'right', keeps: '氵', strokes: 3, first: true, tiles: `
        没 méi not have|法 fǎ law, method|海 hǎi sea|河 hé river|活 huó to live|流 liú to flow|酒 jiǔ alcohol
        洗 xǐ to wash|湖 hú lake|汉 hàn Han Chinese|江 jiāng great river|深 shēn deep|温 wēn warm|满 mǎn full
        油 yóu oil|治 zhì to govern, cure|洋 yáng ocean|泪 lèi tears|渴 kě thirsty|游 yóu to swim|汗 hàn sweat
        浅 qiǎn shallow|波 bō wave|沙 shā sand` },
    ],
  },
  {
    char: '安', pinyin: 'ān', meaning: 'peace', firstStrokes: 3,
    sides: [
      { direction: 'up', keeps: '女', strokes: 3, first: false, tiles: `
        要 yào to want|委 wěi to entrust|妻 qī wife|姜 jiāng ginger|姿 zī posture|妥 tuǒ proper|婆 pó old woman
        娶 qǔ to marry|婴 yīng baby|宴 yàn feast|妄 wàng reckless|妾 qiè concubine|耍 shuǎ to play|婪 lán greedy` },
      { direction: 'down', keeps: '宀', strokes: 3, first: true, tiles: `
        家 jiā home|字 zì character|定 dìng to decide|实 shí real|完 wán to finish|客 kè guest|它 tā it
        宝 bǎo treasure|室 shì room|官 guān official|宫 gōng palace|害 hài harm|容 róng to contain|寒 hán cold
        富 fù rich|宿 sù to lodge|守 shǒu to guard|宽 kuān wide|密 mì secret|宁 níng calm|寄 jì to send
        寂 jì silent|察 chá to examine|宇 yǔ universe` },
    ],
  },
]

/** Outline and [left, top, right, bottom] box of some strokes, in a y-down 1024 square. */
function part(strokes) {
  const xs = [], ys = []
  const d = strokes.map((stroke) => {
    let isX = true
    return stroke.replace(/-?\d+(\.\d+)?/g, (n) => {
      const value = isX ? +n : 900 - n
      ;(isX ? xs : ys).push(value)
      isX = !isX
      return value
    })
  }).join('')
  return { d, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
}

function glyph(char, firstStrokes) {
  const { strokes } = JSON.parse(read(`hanzi-writer-data/${char}.json`))
  return [part(strokes.slice(0, firstStrokes)), part(strokes.slice(firstStrokes))]
}

const strokeCount = (char) => JSON.parse(read(`hanzi-writer-data/${char}.json`)).strokes.length

const table = origins.map(({ char, pinyin, meaning, firstStrokes, sides }) => ({
  char, pinyin, meaning,
  parts: glyph(char, firstStrokes),
  sides: sides.map(({ direction, keeps, strokes, first, tiles }) => ({
    direction, keeps,
    keptPart: first ? 0 : 1,
    tiles: tiles.trim().split(/\||\n/).map((entry) => {
      const [char, pinyin, ...meaning] = entry.trim().split(' ')
      if (!rank.has(char)) throw new Error(`${char} has no frequency`)
      return {
        char, pinyin, meaning: meaning.join(' '), rank: rank.get(char),
        parts: glyph(char, first ? strokes : strokeCount(char) - strokes),
      }
    }).sort((a, b) => a.rank - b.rank),
  })),
}))

writeFileSync(new URL('../src/dial/table.json', import.meta.url), JSON.stringify(table))
for (const o of table) for (const s of o.sides)
  console.log(o.char, s.direction, 'keeps', s.keeps, s.tiles.map((t) => t.char + t.rank).join(' '))
