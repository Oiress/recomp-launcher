// La app de GitHub con la que se inicia sesión desde el móvil para la nube de partidas (Ajustes → Partidas
// en la nube). La registra quien publica el launcher; su id de cliente y su nombre en la dirección
// (github.com/apps/<slug>) son públicos: no son ninguna contraseña. Solo pide permiso de «Contents» en
// los repositorios a los que el jugador le dé acceso (su repositorio privado de partidas).
// Vacío: esta versión aún no trae el inicio de sesión.
export const GITHUB_APP = {
  clientId: '',
  slug: ''
}

/** El repositorio privado de datos, el mismo que crea el launcher de PC (Nube). */
export const DATA_REPO = 'recomp-launcher-data'
