import { Fragment, type ReactNode } from 'react'

/**
 * Markdown mínimo para las notas de versión de GitHub: títulos, listas, párrafos,
 * **negrita**, *cursiva*, `código` y [enlaces](https://…). Todo se pinta como
 * elementos de React (nunca HTML del texto), y los enlaces solo abren https.
 */

type OpenUrl = (url: string) => void

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https:\/\/[^\s)<>]+|\*[^*\s][^*]*\*)/g

function inline(text: string, open: OpenUrl, key: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of text.matchAll(INLINE)) {
    const t = m[0]
    if (m.index! > last) out.push(text.slice(last, m.index))
    const k = `${key}-${i++}`
    if (t.startsWith('**') || t.startsWith('__')) out.push(<strong key={k}>{inline(t.slice(2, -2), open, k)}</strong>)
    else if (t.startsWith('`')) out.push(<code key={k}>{t.slice(1, -1)}</code>)
    else if (t.startsWith('[')) {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t)
      const url = mm?.[2] ?? ''
      out.push(
        /^https:\/\//i.test(url) ? (
          <button key={k} type="button" className="link" onClick={() => open(url)}>
            {mm?.[1]}
          </button>
        ) : (
          <Fragment key={k}>{mm?.[1]}</Fragment>
        )
      )
    } else if (t.startsWith('https://')) {
      const url = t.replace(/[.,;:]+$/, '')
      out.push(
        <button key={k} type="button" className="link" onClick={() => open(url)}>
          {url.replace(/^https:\/\/(www\.)?/, '')}
        </button>
      )
      if (url.length < t.length) out.push(t.slice(url.length))
    } else out.push(<em key={k}>{t.slice(1, -1)}</em>)
    last = m.index! + t.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text, open, className }: { text: string; open: OpenUrl; className?: string }) {
  const blocks: ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let para: string[] = []
  let n = 0

  const flushPara = () => {
    if (para.length) blocks.push(<p key={`p${n++}`}>{inline(para.join(' '), open, `p${n}`)}</p>)
    para = []
  }
  const flushList = () => {
    if (list) {
      const k = `l${n++}`
      const items = list.items.map((it, i) => <li key={i}>{inline(it, open, `${k}-${i}`)}</li>)
      blocks.push(list.ordered ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>)
    }
    list = null
  }

  for (const raw of text.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const line = raw.trimEnd()
    const h = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(line)
    const li = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(line)
    if (!line.trim()) {
      flushPara()
      flushList()
    } else if (h) {
      flushPara()
      flushList()
      const level = Math.min(h[1].length, 3)
      const k = `h${n++}`
      blocks.push(level === 1 ? <h4 key={k}>{inline(h[2], open, k)}</h4> : <h5 key={k}>{inline(h[2], open, k)}</h5>)
    } else if (/^\s*(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/.test(line)) {
      flushPara()
      flushList()
      blocks.push(<hr key={`r${n++}`} />)
    } else if (li) {
      flushPara()
      const ordered = /\d/.test(li[1])
      if (!list || list.ordered !== ordered) {
        flushList()
        list = { ordered, items: [] }
      }
      list.items.push(li[2])
    } else if (list && /^\s{2,}\S/.test(raw)) {
      // Continuación de un punto de la lista.
      list.items[list.items.length - 1] += ` ${line.trim()}`
    } else {
      flushList()
      para.push(line.trim())
    }
  }
  flushPara()
  flushList()
  return <div className={className ? `md ${className}` : 'md'}>{blocks}</div>
}
