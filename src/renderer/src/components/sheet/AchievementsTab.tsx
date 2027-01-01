import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CircleAlert, Download, Lock, RefreshCw, Search, Trophy } from 'lucide-react'
import type { Achievement, AchievementsView, GameView, HubMod, TrophyGrade } from '@shared/types'
import { api } from '../../lib/api'
import { errMsg, useApp } from '../../lib/context'
import { ago, dateTime } from '../../lib/format'
import { Seg, Stepper } from '../ui'

type Filter = 'all' | 'unlocked' | 'locked'
type Sort = 'list' | 'recent' | 'rare' | 'grade' | 'points'

/** Los trofeos de PlayStation, del más valioso al que menos. */
const GRADES: TrophyGrade[] = ['platinum', 'gold', 'silver', 'bronze']
const GRADE_LABEL: Record<TrophyGrade, string> = { platinum: 'Platino', gold: 'Oro', silver: 'Plata', bronze: 'Bronce' }
const gradeRank = (g?: TrophyGrade): number => (g ? GRADES.indexOf(g) : GRADES.length)

const pct = (n: number): string => `${n.toLocaleString('es-ES', { maximumFractionDigits: n < 10 ? 1 : 0 })} %`
const formatNumber = (n: number): string => n.toLocaleString('es-ES')
/** «25 dic», con el año si no es este. */
const shortDay = (iso: string): string => {
  const d = new Date(iso)
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}

/** Cuánta gente lo tiene: ≤5 % muy raro, ≤20 % raro. */
function rarityTier(r?: number): 'ultra' | 'rare' | 'common' | undefined {
  if (r === undefined) return undefined
  return r <= 5 ? 'ultra' : r <= 20 ? 'rare' : 'common'
}

const ACH_MOD = 'community_achievements'

export function AchievementsTab({ game, onMods }: { game: GameView; onMods: () => void }) {
  const { state, run, tasks } = useApp()
  const id = game.entry.id
  const installed = !!game.installed
  const [view, setView] = useState<AchievementsView | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<string | undefined>()
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('list')
  const [q, setQ] = useState('')
  const [hubMod, setHubMod] = useState<HubMod | null | undefined>(undefined)
  const busy = !!tasks[id]
  const summary = game.extras?.achievements
  const stamp = `${summary?.unlocked}/${summary?.total}|${game.installed?.lastPlayed ?? ''}`
  // Trofeos de PlayStation (con su grado), los logros que guarda el propio juego o los que pone el launcher (con su grupo y
  // sus puntos), o los de un mod.
  const kind = view?.kind ?? summary?.kind
  const trophies = kind === 'trophies'
  const save = kind === 'save'
  const own = kind === 'own' || save
  const noun = trophies ? 'trofeos' : 'logros'

  const load = useCallback(() => {
    setError(null)
    api.achievements(id, profile).then(setView, (err) => {
      setView(null)
      setError(errMsg(err))
    })
  }, [id, profile])

  useEffect(() => {
    load()
  }, [load, stamp])

  const wasBusy = useRef(busy)
  useEffect(() => {
    if (wasBusy.current && !busy) load()
    wasBusy.current = busy
  }, [busy, load])

  // Sin logros todavía: ¿está el mod que los da? Si no, lo ofrecemos.
  useEffect(() => {
    if (view !== null || !game.extras?.mods) return
    let alive = true
    api.modsHub(id).then(
      (h) => alive && setHubMod(h.mods.find((m) => m.id === ACH_MOD) ?? null),
      () => alive && setHubMod(null)
    )
    return () => {
      alive = false
    }
  }, [view, id, game.extras?.mods])

  const items = useMemo(() => {
    if (!view) return []
    const needle = q.trim().toLowerCase()
    let list = view.items.filter((a) => (filter === 'all' ? true : filter === 'unlocked' ? a.unlocked : !a.unlocked))
    if (needle) list = list.filter((a) => [a.name, a.description, a.group, a.game].some((t) => t?.toLowerCase().includes(needle)))
    if (sort === 'recent') {
      list = [...list].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))
    } else if (sort === 'rare') {
      list = [...list].sort((a, b) => (a.rarity ?? 101) - (b.rarity ?? 101))
    } else if (sort === 'grade') {
      list = [...list].sort((a, b) => gradeRank(a.grade) - gradeRank(b.grade))
    } else if (sort === 'points') {
      list = [...list].sort((a, b) => (b.points ?? 0) - (a.points ?? 0))
    }
    return list
  }, [view, filter, sort, q])

  if (view === undefined) return <div className="empty">Cargando {noun}…</div>

  // Trofeos o logros del propio juego sin su lista: lo que llevas y por qué falta (o, si no se han podido leer, el motivo).
  if (kind && (view === null || view.total === 0)) {
    return (
      <section className="section">
        {error && (
          <div className="status-line status-line--bad">
            <CircleAlert size={17} />
            {error}
          </div>
        )}
        <div className="ach-empty">
          <Trophy size={34} />
          <h3>{view ? `La lista de ${noun} aún no está` : `${trophies ? 'Trofeos' : 'Logros'} de ${game.entry.name}`}</h3>
          {view?.notice && <p>{view.notice}</p>}
          {!!view?.unlocked && (
            <p>
              Llevas <b>{view.unlocked}</b>{' '}
              {view.unlocked === 1 ? `${trophies ? 'trofeo' : 'logro'} conseguido, guardado` : `${noun} conseguidos, guardados`}{' '}
              {trophies ? 'en la carpeta del juego.' : 'con los datos del juego.'}
            </p>
          )}
          {!view && !save && <p>{trophies ? 'Salen de tu copia del juego y de lo que guarda el juego al conseguir cada uno.' : 'Los guarda el propio juego al conseguir cada uno.'}</p>}
          <div className="btn-row btn-row--center">
            <button type="button" className="btn btn--small" onClick={load}>
              <RefreshCw size={15} />
              Volver a leer
            </button>
          </div>
        </div>
      </section>
    )
  }

  if (view === null) {
    return (
      <section className="section">
        {error && (
          <div className="status-line status-line--bad">
            <CircleAlert size={17} />
            {error}
          </div>
        )}
        <div className="ach-empty">
          <Trophy size={34} />
          {hubMod?.installed || !game.extras?.mods ? (
            <>
              <h3>Aún no hay logros registrados</h3>
              <p>Juega una partida con el mod de logros activado y aquí aparecerán: los que llevas, cuándo los conseguiste y cuánta gente los tiene.</p>
            </>
          ) : (
            <>
              <h3>Logros para {game.entry.name}</h3>
              <p>
                Los da el mod <b>Community Achievements</b>: mira tu partida y te avisa al conseguir cada uno. Solo lee tu partida y, si compartes, envía la
                lista de logros con un número al azar, nunca tu nombre ni tu partida.
              </p>
              <div className="btn-row btn-row--center">
                {hubMod ? (
                  <button type="button" className="btn btn--small btn--accent" disabled={busy} onClick={() => void run(() => api.modInstall(id, hubMod.key))}>
                    <Download size={15} />
                    Instalar Community Achievements
                  </button>
                ) : (
                  <button type="button" className="btn btn--small" onClick={onMods}>
                    Ver mods
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    )
  }

  const share = view.total ? view.unlocked / view.total : 0
  const recent = view.items
    .filter((a) => a.unlocked && a.unlockedAt)
    .sort((a, b) => (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? ''))
  const rarest = view.items.filter((a) => a.unlocked && a.rarity !== undefined).sort((a, b) => (a.rarity ?? 0) - (b.rarity ?? 0))[0]
  const profileIndex = view.profile ? view.profiles.indexOf(view.profile) : -1
  // Sin el juego instalado puede que solo se sepan los que ya tienes: las cuentas por partes no saldrían.
  const whole = view.items.length === view.total
  // Trofeos: cuántos llevas de cada grado («1/1 platino · 4/9 oro…»).
  const grades = trophies && whole
    ? GRADES.map((g) => {
        const all = view.items.filter((a) => a.grade === g)
        return { g, total: all.length, unlocked: all.filter((a) => a.unlocked).length }
      }).filter((x) => x.total > 0)
    : []
  // Los del juego y los del launcher: cuántos llevas de cada grupo («3/17 historia · 1/8 jefes…») y cuántos puntos.
  const groups = own && whole
    ? [...new Set(view.items.map((a) => a.group))]
        .filter((g): g is string => !!g)
        .map((g) => {
          const all = view.items.filter((a) => a.group === g)
          return { g, total: all.length, unlocked: all.filter((a) => a.unlocked).length }
        })
    : []
  const sum = (list: Achievement[]): number => list.reduce((n, a) => n + (a.points ?? 0), 0)
  const points = { total: whole ? sum(view.items) : 0, unlocked: sum(view.items.filter((a) => a.unlocked)) }
  const read = view.updatedAt ? `${save ? 'partida guardada' : 'guardado'} ${ago(view.updatedAt)}` : save ? 'aún no hay ninguna partida' : 'aún no has conseguido ninguno'
  const facts = [
    view.source,
    installed && (view.updatedAt || !view.unlocked) && read,
    view.profiles.length > 1 && `perfil ${profileIndex + 1} de ${view.profiles.length}`
  ].filter(Boolean)

  return (
    <>
      <section className="section">
        <div className="trophy-case">
          <div className="trophy-case__count">
            <b>{view.unlocked}</b>
            <span>de {view.total}</span>
          </div>
          <div className="trophy-case__main">
            <div
              className="trophy-case__bar"
              role="progressbar"
              aria-label={trophies ? 'Trofeos conseguidos' : 'Logros conseguidos'}
              aria-valuenow={Math.round(share * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${share * 100}%` }} />
            </div>
            <div className="trophy-case__facts">
              <span>
                <b>{Math.round(share * 100)} %</b> conseguido
              </span>
              {points.total > 0 && (
                <span>
                  <b>{formatNumber(points.unlocked)}</b> de {formatNumber(points.total)} puntos
                </span>
              )}
              {recent[0] && (
                <span>
                  Último: <b>{recent[0].name}</b> · {ago(recent[0].unlockedAt)}
                </span>
              )}
              {rarest && (
                <span>
                  El más raro: <b>{rarest.name}</b> ({pct(rarest.rarity ?? 0)} de jugadores)
                </span>
              )}
            </div>
            {grades.length > 0 && (
              <div className="trophy-case__grades">
                {grades.map((x) => (
                  <span key={x.g} className={`grade grade--${x.g}`} title={`${GRADE_LABEL[x.g]}: ${x.unlocked} de ${x.total}`}>
                    <Trophy size={12} strokeWidth={2.4} />
                    <b>{x.unlocked}</b>/{x.total} {GRADE_LABEL[x.g].toLowerCase()}
                  </span>
                ))}
              </div>
            )}
            {groups.length > 1 && (
              <div className="trophy-case__grades">
                {groups.map((x) => (
                  <span key={x.g} className="grade grade--group" title={`${x.g}: ${x.unlocked} de ${x.total}`}>
                    <b>{x.unlocked}</b>/{x.total} {x.g.toLowerCase()}
                  </span>
                ))}
              </div>
            )}
          </div>
          {recent.some((a) => a.icon) && (
            <div className="trophy-case__recent" aria-hidden="true">
              {recent.slice(0, 6).map((a) => (
                <span key={a.id} title={a.name}>
                  {a.icon ? <img src={a.icon} alt="" /> : <Trophy size={16} />}
                </span>
              ))}
            </div>
          )}
        </div>
        {view.notice && (
          <div className="status-line">
            <CircleAlert size={17} />
            {view.notice}
          </div>
        )}
        <p className="hint">
          {facts.join(' · ')}.{' '}
          {installed && (
            <button type="button" className="link" onClick={load}>
              Volver a leer
            </button>
          )}
        </p>
        {save && <p className="hint only-desk">Este juego no trae logros: los pone el launcher con lo que lee en tu partida.</p>}
        {view.note && <p className="hint">{view.note}</p>}
        {view.profiles.length > 1 && (
          <div className="row">
            <div className="row__main">
              <div className="row__label">Perfil del juego</div>
              <div className="row__sub mono">{view.profile}</div>
            </div>
            <Stepper
              label="Perfil"
              choices={view.profiles.map((_, i) => `Perfil ${i + 1}`)}
              index={profileIndex}
              onChange={(i) => setProfile(view.profiles[i])}
            />
          </div>
        )}
      </section>

      <section className="section">
        <div className="toolbar">
          {whole && (
            <Seg
              value={filter}
              onChange={setFilter}
              options={[
                { id: 'all', label: `Todos ${view.total}` },
                { id: 'unlocked', label: `Conseguidos ${view.unlocked}` },
                { id: 'locked', label: `Pendientes ${view.total - view.unlocked}` }
              ]}
            />
          )}
          <label className="search">
            <Search size={15} />
            <input value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Buscar" spellCheck={false} aria-label={`Buscar ${noun}`} />
          </label>
        </div>
        <div className="toolbar toolbar--sub">
          <span>Ordenar</span>
          <Seg
            value={sort}
            onChange={setSort}
            options={[
              { id: 'list', label: save ? 'En orden' : 'Como en el juego' },
              { id: 'recent', label: 'Recientes' },
              // Solo los de un mod saben cuánta gente los tiene. Los trofeos tienen su grado, y los de algunos juegos, sus puntos.
              ...(trophies
                ? [{ id: 'grade' as const, label: 'Por grado' }]
                : !own
                  ? [{ id: 'rare' as const, label: 'Más raros' }]
                  : points.total
                    ? [{ id: 'points' as const, label: 'Por puntos' }]
                    : [])
            ]}
          />
        </div>
        {items.length ? (
          <ul className="ach-list">
            {items.map((a) => (
              <AchievementRow key={a.id} a={a} />
            ))}
          </ul>
        ) : (
          <div className="empty">Ningún {trophies ? 'trofeo' : 'logro'} coincide.</div>
        )}
      </section>
      {installed && (
        <p className="hint ach-refresh">
          <RefreshCw size={12} /> Se actualizan al cerrar el juego. Los conseguidos quedan guardados{state.cloud.enabled && ' aquí y en tu nube'}, aunque borres la
          partida.
        </p>
      )}
    </>
  )
}

function AchievementRow({ a }: { a: Achievement }) {
  const tier = rarityTier(a.rarity)
  const partial = !a.unlocked && a.total !== undefined && a.total > 1 && a.progress !== undefined
  const about = [a.game, a.group, a.points === undefined ? '' : `${a.points} ${a.points === 1 ? 'punto' : 'puntos'}`].filter(Boolean).join(' · ')
  return (
    <li className={a.unlocked ? 'ach is-unlocked' : 'ach'} data-grade={a.grade}>
      <span className="ach__icon">
        {a.icon ? <img src={a.icon} alt="" loading="lazy" /> : <Trophy size={20} />}
        {!a.unlocked && (
          <span className="ach__lock">
            <Lock size={11} />
          </span>
        )}
      </span>
      <div className="ach__body">
        <div className="ach__name">{a.name}</div>
        {a.description && <div className="ach__desc">{a.description}</div>}
        {partial && (
          <div className="ach__progress">
            <span>
              <span style={{ width: `${Math.min(100, ((a.progress ?? 0) / (a.total ?? 1)) * 100)}%` }} />
            </span>
            <small className="mono">
              {formatNumber(a.progress ?? 0)} / {formatNumber(a.total ?? 0)}
            </small>
          </div>
        )}
      </div>
      <div className="ach__side">
        {a.unlocked && a.unlockedAt && (
          <span className="ach__date" title={dateTime(a.unlockedAt)}>
            {shortDay(a.unlockedAt)}
          </span>
        )}
        {a.rarity !== undefined && (
          <span className={`rarity rarity--${tier}`} title={`Lo tiene el ${pct(a.rarity)} de los jugadores`}>
            {pct(a.rarity)}
          </span>
        )}
        {a.grade && (
          <span className={`grade grade--${a.grade}`}>
            <Trophy size={11} strokeWidth={2.4} />
            {GRADE_LABEL[a.grade]}
          </span>
        )}
        {about && <span className="ach__about">{about}</span>}
      </div>
    </li>
  )
}
