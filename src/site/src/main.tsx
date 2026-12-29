import { hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/fredoka'
import '@fontsource-variable/figtree'
import '@fontsource/dm-mono/400.css'
import './styles/base.css'
import './styles/shell.css'
import './styles/home.css'
import './styles/games.css'
import './styles/game.css'
import './styles/install.css'
import { App } from './App'
import type { View } from './view'

// La página ya viene pintada (server.tsx): esto solo le añade lo que se mueve, con los mismos datos.
const view = JSON.parse(document.getElementById('datos')!.textContent!) as View
hydrateRoot(document.getElementById('web')!, <App view={view} />)
