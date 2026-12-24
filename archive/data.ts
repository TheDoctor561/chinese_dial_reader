/**
 * Story text markup: [words|0] ties those words to the first piece of the
 * character, [words|1] to the second, and {汉字|pinyin|meaning} is a Chinese term.
 */
export interface Piece {
  char: string
  /** The shape the piece takes inside a character, when it differs. */
  form?: string
  pinyin: string
  meaning: string
}

export interface Entry {
  char: string
  pinyin: string
  meaning: string
  /** Characters of the two pieces, in reading order. */
  pieces: [string, string]
  layout: 'stack' | 'side'
  story: string[]
  /** What is known about the real history, kept apart from the story. */
  origin: string
}

const pieceList: Piece[] = [
  { char: '竹', form: '⺮', pinyin: 'zhú', meaning: 'bamboo' },
  { char: '夭', pinyin: 'yāo', meaning: 'young, tender' },
  { char: '女', pinyin: 'nǚ', meaning: 'woman' },
  { char: '子', pinyin: 'zǐ', meaning: 'child' },
  { char: '宀', pinyin: 'mián', meaning: 'roof' },
  { char: '木', pinyin: 'mù', meaning: 'tree, wood' },
  { char: '人', form: '亻', pinyin: 'rén', meaning: 'person' },
  { char: '毛', pinyin: 'máo', meaning: 'hair, fur' },
  { char: '豕', pinyin: 'shǐ', meaning: 'pig' },
]

export const pieces: Record<string, Piece> = Object.fromEntries(
  pieceList.map((p) => [p.char, p]),
)

export const entries: Entry[] = [
  {
    char: '笑',
    pinyin: 'xiào',
    meaning: 'to smile, to laugh',
    pieces: ['竹', '夭'],
    layout: 'stack',
    story: [
      'Long ago, at the edge of a great [bamboo|0] forest, there lived a bamboo cutter, his wife, and their [newborn son|1].',
      'Each dawn he went into the grove to cut. And each dawn, the moment he set [the child|1] down, the child wept.',
      'One evening he came home with no long poles on his shoulder. He carried only [small pieces|0], none longer than a finger.',
      'By lamplight he strung them on thread and made a {占风铎|zhān fēng duó|wind-divining bell}, such as princes hang in their groves to hear the wind arrive.',
      'He hung it above the cradle. The wind came in. [Bamboo|0] touched bamboo, and the child forgot to cry.',
      'Above, [the bamboo|0] sang. Below, [the little one|1] laughed. And so it has been written ever since.',
    ],
    origin:
      'Scholars still argue over this one. Some early manuscripts write it with grass above a dog. The bamboo form became the standard later, so the story here is a memory aid.',
  },
  {
    char: '笔',
    pinyin: 'bǐ',
    meaning: 'brush, pen',
    pieces: ['竹', '毛'],
    layout: 'stack',
    story: [
      'A scholar too poor to buy ink stones wrote his lessons in the dust with a stalk of [bamboo|0].',
      'The stalk scratched. Every word came out as thin and cross as a winter branch.',
      'One night a goat slept against his door and left a tuft of [soft hair|1] caught in the wood.',
      'He bound [the hair|1] beneath [the bamboo|0], dipped it in water, and for the first time his words flowed.',
    ],
    origin:
      'The story is close to the truth: a writing brush is a bamboo handle with a tip of animal hair. 笔 is the simplified form; the traditional form is 筆.',
  },
  {
    char: '妖',
    pinyin: 'yāo',
    meaning: 'bewitching; a spirit or demon',
    pieces: ['女', '夭'],
    layout: 'side',
    story: [
      'Travellers on the mountain road spoke of [a woman|0] who stood beneath the peach trees at dusk.',
      'A boy saw her once. When he was old and white-haired, he climbed the road and saw her again.',
      'He had aged sixty years. She was [as young as the blossom|1].',
      'He bowed low, walked home, and never again took that road at dusk.',
    ],
    origin:
      '女 points to the meaning and 夭 (yāo) gives the sound. Most Chinese characters are built this way, with one piece for meaning and one for sound.',
  },
  {
    char: '好',
    pinyin: 'hǎo',
    meaning: 'good',
    pieces: ['女', '子'],
    layout: 'side',
    story: [
      'An emperor offered a chest of gold to whoever could show him what "good" looked like.',
      'Generals brought swords. Merchants brought silk. The emperor yawned at them all.',
      'Then [a woman|0] came in from the rain. She had brought nothing but [her sleeping child|1], held close against her side.',
      'The hall fell silent. The emperor set down his cup and said, "That."',
    ],
    origin:
      'This one is a true picture. The oldest forms show a woman with a child.',
  },
  {
    char: '字',
    pinyin: 'zì',
    meaning: 'written character, word',
    pieces: ['宀', '子'],
    layout: 'stack',
    story: [
      'In a village with no school, an old teacher put up [a roof|0] with no walls beneath it.',
      '"What is it for?" the neighbours asked. "Wait for rain," he said.',
      'The rain came, and [a child|1] ran under to keep dry. With nothing else to do, the child began to trace the old man\'s letters.',
      'Under [one roof|0], [one child|1] learned to write. By spring there were forty.',
    ],
    origin:
      'It first meant to bear or raise a child, shown by a child under a roof. It came to mean written characters, which multiply like a family. 子 (zǐ) also hints at the sound.',
  },
  {
    char: '安',
    pinyin: 'ān',
    meaning: 'peace, calm',
    pieces: ['宀', '女'],
    layout: 'stack',
    story: [
      '[A woman|1] had walked for a hundred days, driven from her home by war.',
      'She slept in ditches with one eye open, and she trusted no one.',
      'On the last night, a stranger pointed to an empty hut with [a sound roof|0] and went away.',
      'She lay down under [the roof|0], heard the rain fail to reach her, and closed both eyes.',
    ],
    origin: 'The oldest forms show a woman sitting inside a house, at rest.',
  },
  {
    char: '家',
    pinyin: 'jiā',
    meaning: 'home, family',
    pieces: ['宀', '豕'],
    layout: 'stack',
    story: [
      'Two brothers each built [a house|0]. The elder filled his with painted screens.',
      'The younger had only [a pig|1], and when the snow came he brought it in out of the cold.',
      'Neighbours passed the fine house and walked on. They heard [the pig|1] snoring, laughed, and knocked at the other door.',
      'By midwinter the whole village was eating under [that one roof|0].',
    ],
    origin:
      'It really is a pig under a roof. Families kept pigs at home, though some scholars think the pig was there for its sound.',
  },
  {
    char: '休',
    pinyin: 'xiū',
    meaning: 'to rest',
    pieces: ['人', '木'],
    layout: 'side',
    story: [
      '[A messenger|0] ran for three days with a letter for the king.',
      'At noon on the third day he passed [a great tree|1]. "Sit," said its shade. "I cannot," he said, and ran on.',
      'At dusk he passed the same tree. He had been running in a circle.',
      'So [he|0] leaned against [the tree|1] and rested. When he woke, he could see the road.',
    ],
    origin: 'This one is a true picture: a person leaning against a tree.',
  },
  {
    char: '林',
    pinyin: 'lín',
    meaning: 'woods, grove',
    pieces: ['木', '木'],
    layout: 'side',
    story: [
      '[A tree|0] stood alone on a hill, and the wind bent it a little further every year.',
      'A bird, sorry for it, dropped one seed at its side.',
      '[A second tree|1] grew up. When the wind came, each leaned on the other, and neither bent.',
      'Other birds saw this and brought seeds of their own.',
    ],
    origin: 'Two trees make a grove. Add a third and you get 森 (sēn), a deep forest.',
  },
]

export const entryFor = (char: string) => entries.find((e) => e.char === char)

export const entriesWith = (piece: string) =>
  entries.filter((e) => e.pieces.includes(piece))
