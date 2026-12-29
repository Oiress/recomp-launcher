import { Shell } from './components/Shell'
import { usePad } from './lib/pad'
import { Game } from './pages/Game'
import { Games } from './pages/Games'
import { Home } from './pages/Home'
import { Install } from './pages/Install'
import { Lost } from './pages/Lost'
import { sectionOf, versionOf, type View } from './view'

export function App({ view }: { view: View }) {
  usePad()
  return (
    <Shell on={sectionOf(view)} version={versionOf(view)}>
      <Page view={view} />
    </Shell>
  )
}

function Page({ view }: { view: View }) {
  switch (view.page) {
    case 'home':
      return <Home {...view} />
    case 'games':
      return <Games games={view.games} />
    case 'game':
      return <Game {...view} />
    case 'install':
      return <Install launcher={view.launcher} />
    case 'lost':
      return <Lost />
  }
}
