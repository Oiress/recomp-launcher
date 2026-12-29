import type { Img } from '../data/types'
import { link } from '../lib/links'

export const srcOf = (img: Img, w: number): string => link.file(`${img.src}-${w}.webp`)
export const srcSetOf = (img: Img): string => img.widths.map((w) => `${srcOf(img, w)} ${w}w`).join(', ')

interface Props {
  img: Img
  /** Cuánto ocupa en la página, como en el `sizes` de HTML. */
  sizes: string
  alt?: string
  className?: string
  /** Se ve nada más abrir la página. */
  first?: boolean
  onLoad?: () => void
}

/** Una imagen en el ancho que hace falta en cada pantalla. */
export function Pic({ img, sizes, alt = '', className, first, onLoad }: Props) {
  const middle = img.widths[Math.floor((img.widths.length - 1) / 2)]
  return (
    <img
      className={className}
      sizes={sizes}
      srcSet={srcSetOf(img)}
      src={srcOf(img, middle)}
      width={img.w}
      height={img.h}
      alt={alt}
      loading={first ? undefined : 'lazy'}
      fetchPriority={first ? 'high' : undefined}
      decoding="async"
      draggable={false}
      onLoad={onLoad}
    />
  )
}
