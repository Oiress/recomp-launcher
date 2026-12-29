/**
 * Lleva una sección de la ficha a su principio. En big picture se desplaza la sección; en el escritorio, la página
 * entera, y solo hasta sus pestañas: si aún se ve la portada del juego, no se mueve.
 */
export function toSectionTop(el: HTMLElement | null | undefined): void {
  const body = el?.closest<HTMLElement>('.sheet__body')
  const page = body?.closest<HTMLElement>('.gp')
  if (!page) return body?.scrollTo({ top: 0 })
  const y = body?.closest<HTMLElement>('.sheet')?.offsetTop ?? 0
  if (page.scrollTop > y) page.scrollTop = y
}
