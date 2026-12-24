import { Fragment, useEffect, useRef, useState } from 'react'
import { entriesWith, pieces, type Entry } from './data'
import Mobile from './Mobile'
import { canSpeak, clack, speak } from './sound'

function Line({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\]|\{[^}]+\})/).map((part, i) => {
    if (part.startsWith('[')) {
      const [words, index] = part.slice(1, -1).split('|')
      return (
        <mark key={i} className={`piece-${index}`}>
          {words}
        </mark>
      )
    }
    if (part.startsWith('{')) {
      const [hanzi, pinyin, meaning] = part.slice(1, -1).split('|')
      return (
        <Fragment key={i}>
          <span lang="zh-CN">{hanzi}</span> (<i>{pinyin}</i>, a {meaning})
        </Fragment>
      )
    }
    return part
  })
}

export default function Story({ entry }: { entry: Entry }) {
  const [hung, setHung] = useState(1)
  const latest = useRef<HTMLLIElement>(null)
  const total = entry.story.length
  const done = hung === total

  useEffect(() => {
    if (hung > 1) latest.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [hung])

  const next = () => {
    clack(hung)
    setHung(hung + 1)
  }

  const related = [...new Set(entry.pieces)].filter((c) => entriesWith(c).length > 1)

  return (
    <main className="page">
      <nav>
        <a href="#/">All characters</a>
      </nav>

      <header className="stage">
        <div className={`glyph ${entry.layout} ${done ? 'joined' : ''}`} aria-hidden="true" lang="zh-CN">
          {entry.pieces.map((c, i) => (
            <span key={i} className={`part piece-${i}`}>
              {pieces[c].form ?? c}
            </span>
          ))}
          <span className="whole">{entry.char}</span>
        </div>
        <div className="reading">
          <h1>
            <span lang="zh-CN">{entry.char}</span> {entry.pinyin}
          </h1>
          <p className="meaning">{entry.meaning}</p>
          <ul className="recipe">
            {entry.pieces.map((c, i) => (
              <li key={i}>
                <b className={`piece-${i}`} lang="zh-CN">
                  {c}
                </b>{' '}
                {pieces[c].pinyin}, {pieces[c].meaning}
                {pieces[c].form && (
                  <>
                    {' '}
                    (written <span lang="zh-CN">{pieces[c].form}</span> here)
                  </>
                )}
              </li>
            ))}
          </ul>
          {canSpeak && (
            <button className="quiet" onClick={() => speak(entry.char)}>
              Hear it spoken
            </button>
          )}
        </div>
      </header>

      <section className="chime" aria-label={`The story of ${entry.char}`}>
        <ol className="slips" aria-live="polite">
          {entry.story.map((text, i) => (
            <li
              key={i}
              ref={i === hung - 1 ? latest : undefined}
              className={i < hung ? 'slip' : 'slip waiting'}
            >
              <p>
                <Line text={text} />
              </p>
            </li>
          ))}
        </ol>
        <div className="controls">
          {done ? (
            <button className="quiet" onClick={() => setHung(1)}>
              Tell it again
            </button>
          ) : (
            <button className="button" onClick={next}>
              Continue the story
            </button>
          )}
        </div>
      </section>

      <section className="origin">
        <h2>Where it really comes from</h2>
        <p>{entry.origin}</p>
      </section>

      {related.length > 0 && (
        <section>
          <h2>Characters that share a piece</h2>
          <div className="grove">
            {related.map((c) => (
              <Mobile key={c} piece={c} current={entry.char} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
