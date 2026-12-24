import { entriesWith, pieces } from './data'

/** One piece as a crossbar, with every character that contains it hung below. */
export default function Mobile({ piece, current }: { piece: string; current?: string }) {
  const p = pieces[piece]
  return (
    <section className="mobile">
      <h3 className="pole">
        <span lang="zh-CN">{p.char}</span>
        <span className="pole-label">
          {p.pinyin}, {p.meaning}
        </span>
      </h3>
      <ul className="hangers">
        {entriesWith(piece).map((e) => (
          <li key={e.char}>
            {e.char === current ? (
              <span className="tag is-current" aria-current="page">
                <b lang="zh-CN">{e.char}</b>
                <span>you are here</span>
              </span>
            ) : (
              <a className="tag" href={`#/${e.char}`}>
                <b lang="zh-CN">{e.char}</b>
                <span>{e.pinyin}</span>
                <span>{e.meaning}</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
