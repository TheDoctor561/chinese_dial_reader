import { entriesWith, pieces } from './data'
import Mobile from './Mobile'

const shared = Object.keys(pieces).filter((c) => entriesWith(c).length > 1)

export default function Home() {
  return (
    <main className="page">
      <header className="intro">
        <h1>Character Stories</h1>
        <p>
          Most Chinese characters are built from smaller ones. Each story here ties the pieces
          together, so the character is easier to remember.
        </p>
        <a className="button" href="#/笑">
          Begin with <span lang="zh-CN">笑</span>, to smile
        </a>
      </header>
      <h2>Characters that share a piece</h2>
      <div className="grove">
        {shared.map((c) => (
          <Mobile key={c} piece={c} />
        ))}
      </div>
    </main>
  )
}
