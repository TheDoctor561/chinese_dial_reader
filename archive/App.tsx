import { useEffect, useState } from 'react'
import { entryFor } from './data'
import Home from './Home'
import Story from './Story'

const readHash = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''))

export default function App() {
  const [char, setChar] = useState(readHash)

  useEffect(() => {
    const onChange = () => {
      setChar(readHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const entry = entryFor(char)

  useEffect(() => {
    document.title = entry ? `${entry.char} ${entry.pinyin} · Character Stories` : 'Character Stories'
  }, [entry])

  return entry ? <Story key={entry.char} entry={entry} /> : <Home />
}
