import { useEffect, useRef, useState } from 'react'
import { mountDial, type Reading } from './dial/engine'
import { setMuted } from './dial/sound'
import { origins } from './dial/table'

const ACTION = { left: 'left part', right: 'right part', up: 'top part', down: 'bottom part' }

export default function App() {
  const svg = useRef<SVGSVGElement>(null)
  const [index, setIndex] = useState(0)
  const [reading, setReading] = useState<Reading>()
  const [isSoundOn, setIsSoundOn] = useState(true)
  const origin = origins[index]

  useEffect(() => mountDial(svg.current!, origin, setReading), [origin])

  const side = reading?.side
  return (
    <main>
      <svg
        ref={svg}
        className="dial"
        tabIndex={0}
        role="application"
        aria-label={`${origin.char}, ${origin.pinyin}, ${origin.meaning}. Use the arrow keys to reach other characters, Enter to choose, Escape to close.`}
      />
      <p className="hint" aria-hidden="true">
        {side ? (
          <>
            Keeping <b lang="zh-CN">{side.keeps}</b>, changing the {ACTION[side.direction]}
          </>
        ) : reading?.phase === 'idle' ? (
          'Hold the character and drag'
        ) : (
          'Pull towards a character'
        )}
      </p>
      <p className="sr-only" aria-live="polite">
        {side && reading && `${reading.phase === 'chosen' ? 'Chosen: ' : ''}${reading.glyph.char}, ${reading.glyph.pinyin}, ${reading.glyph.meaning}`}
      </p>
      <div className="switches">
        {origins.map((o, i) => (
          <button key={o.char} lang="zh-CN" aria-pressed={i === index} onClick={() => setIndex(i)}>
            {o.char}
          </button>
        ))}
        <button
          className="sound"
          aria-pressed={isSoundOn}
          onClick={() => {
            setMuted(isSoundOn)
            setIsSoundOn(!isSoundOn)
          }}
        >
          Sound {isSoundOn ? 'on' : 'off'}
        </button>
      </div>
    </main>
  )
}
