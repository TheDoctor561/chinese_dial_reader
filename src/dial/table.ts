import data from './table.json'

export type Direction = 'left' | 'right' | 'up' | 'down'
export type Box = [left: number, top: number, right: number, bottom: number]
/** Outline of one part of a character, in a 1024 square. */
export type Part = { d: string; box: Box }
export type Glyph = { char: string; pinyin: string; meaning: string; parts: Part[] }
export type Side = {
  direction: Direction
  keeps: string
  /** Which of a tile's two parts is the one it shares with the origin. */
  keptPart: number
  /** Most common first. */
  tiles: (Glyph & { rank: number })[]
}
export type Origin = Glyph & { sides: Side[] }

export const origins = data as unknown as Origin[]
