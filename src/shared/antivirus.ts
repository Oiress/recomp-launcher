import { parseRepoInput, sameRepo, type RepoRef } from './forge'
import type { AntivirusFlag } from './types'

/**
 * El aviso de antivirus de un repositorio, si lo tiene (lista `antivirus` de catalog/catalog.json).
 * Se compara por servidor y nombre, sin distinguir mayúsculas: el mismo «usuario/proyecto» en otro
 * servidor es otro proyecto. En la lista vale lo mismo que al pegar un enlace en Descubrir.
 */
export function antivirusFor(repo: RepoRef, flags: readonly AntivirusFlag[] | undefined): AntivirusFlag | undefined {
  if (!repo.repo || !flags?.length) return undefined
  return flags.find((f) => {
    const ref = parseRepoInput(f.repo)
    return !!ref && sameRepo(ref, repo)
  })
}
