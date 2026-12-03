import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  ChartLineUp,
  MagnifyingGlass,
  SlidersHorizontal,
  Sparkle,
  TrendUp,
  Users,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { RepositoryCard } from '../components/RepositoryCard'
import { Badge, EmptyState, PageHeader, SectionHeading, buttonStyles, useToast } from '../components/ui'
import { excerptFromMarkdown, textMatches } from '../lib/text'

type AccessFilter = 'all' | 'free' | 'paid'
type SortOption = 'recommended' | 'updated' | 'subscribers' | 'name'

export function DiscoverPage() {
  const { db, userById } = useAppStore()
  const { t, formatNumber, formatRelative } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const [input, setInput] = useState(searchParams.get('q') ?? '')
  const query = searchParams.get('q') ?? ''
  const selectedTopic = searchParams.get('topic') ?? ''
  const access = (searchParams.get('access') as AccessFilter) || 'all'
  const sort = (searchParams.get('sort') as SortOption) || 'recommended'

  const publicRepos = useMemo(
    () => db.repositories.filter((repository) => repository.visibility === 'public' && repository.status === 'published'),
    [db.repositories],
  )
  const featured = publicRepos.find((repository) => repository.featured) ?? publicRepos[0]
  const trending = [...publicRepos].sort((a, b) => b.stats.views - a.stats.views).slice(0, 4)
  const recentlyPublished = [...publicRepos].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 3)
  const topics = useMemo(
    () => [...new Set(publicRepos.flatMap((repository) => repository.topics))].sort((a, b) => a.localeCompare(b)),
    [publicRepos],
  )

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const publishSearch = () => setParam('q', input.trim())

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    let list = publicRepos.filter((repository) => {
      const publisher = userById(repository.publisherId)
      const haystack = [
        repository.name,
        repository.description,
        repository.readme,
        repository.topics.join(' '),
        publisher?.name,
        publisher?.username,
      ].join(' ').toLowerCase()
      return (
        (!normalized || textMatches(haystack, normalized)) &&
        (!selectedTopic || repository.topics.includes(selectedTopic)) &&
        (access === 'all' || repository.accessModel === access)
      )
    })
    if (sort === 'updated') list = [...list].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    else if (sort === 'subscribers') list = [...list].sort((a, b) => b.subscriberCount - a.subscriberCount)
    else if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    else list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.stats.readers - a.stats.readers)
    return list
  }, [publicRepos, query, selectedTopic, access, sort, userById])

  const resetFilters = () => {
    setInput('')
    setSearchParams({}, { replace: true })
  }

  return (
    <div className="page-stack discover-page">
      <PageHeader
        eyebrow={
          <span className="eyebrow-with-icon">
            <BookOpen size={14} />
            {t('discover.eyebrow')}
          </span>
        }
        title={<span className="display-title">{t('discover.title')}</span>}
        subtitle={t('discover.subtitle')}
        actions={
          <Link to="/subscriptions" className="button button--secondary button--md">
            {t('discover.libraryCta')}
            <ArrowRight size={16} />
          </Link>
        }
      />

      <form
        className="discover-search"
        onSubmit={(event) => {
          event.preventDefault()
          publishSearch()
        }}
        role="search"
      >
        <MagnifyingGlass size={19} />
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t('discover.searchPlaceholder')}
          aria-label={t('discover.searchLabel')}
        />
        {input || query ? (
          <button
            type="button"
            className="discover-search__clear"
            onClick={() => {
              setInput('')
              setParam('q', '')
            }}
            aria-label={t('common.clear')}
          >
            <X size={16} />
          </button>
        ) : null}
        <button type="submit" className="button button--primary button--sm">{t('common.search')}</button>
      </form>

      {featured ? (
        <section className="discover-hero-grid">
          <div className="discover-featured">
            <div className="discover-section-label">
              <Sparkle size={15} weight="fill" />
              {t('discover.featured')}
            </div>
            <RepositoryCard repository={featured} variant="featured" />
          </div>
          <aside className="trending-panel panel">
            <div className="trending-panel__header">
              <div>
                <span className="trending-panel__eyebrow"><TrendUp size={15} />{t('discover.trending')}</span>
                <p>{t('discover.trendingSubtitle')}</p>
              </div>
            </div>
            <div className="trending-list">
              {trending.map((repository, index) => {
                const publisher = userById(repository.publisherId)
                return (
                  <Link to={`/r/${repository.slug}`} key={repository.id} className="trending-item">
                    <span className="trending-item__rank">{String(index + 1).padStart(2, '0')}</span>
                    <img src={repository.avatar} alt="" className="trending-item__mark" />
                    <span className="trending-item__copy">
                      <strong>{repository.name}</strong>
                      <small>{publisher?.name} · {formatNumber(repository.stats.weeklyReads[repository.stats.weeklyReads.length - 1])} {t('chart.reads')}</small>
                    </span>
                    <ArrowRight size={15} className="trending-item__arrow" />
                  </Link>
                )
              })}
            </div>
            <div className="trending-panel__footer">
              <ChartLineUp size={16} />
              <span>{t('discover.trendingSubtitle')}</span>
            </div>
          </aside>
        </section>
      ) : null}

      <section className="recent-strip">
        <SectionHeading
          title={t('discover.recentlyPublished')}
          action={<span className="results-count">{t('discover.sortUpdated')}</span>}
        />
        <div className="recent-strip__grid">
          {recentlyPublished.map((repository) => {
            const publisher = userById(repository.publisherId)
            return (
              <Link to={`/r/${repository.slug}`} key={repository.id} className="recent-strip__item">
                <img src={repository.avatar} alt="" />
                <span className="recent-strip__copy">
                  <strong>{repository.name}</strong>
                  <small>{publisher?.name} · {formatRelative(repository.publishedAt)}</small>
                </span>
                <span className={`recent-strip__access recent-strip__access--${repository.accessModel}`}>
                  {repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}
                </span>
                <ArrowRight size={15} />
              </Link>
            )
          })}
        </div>
      </section>

      <section className="discover-feed">
        <SectionHeading
          title={t('discover.explore')}
          subtitle={t('discover.exploreSubtitle')}
          action={<span className="results-count">{filtered.length} {t('discover.results')}</span>}
        />

        <div className="feed-toolbar">
          <div className="topic-scroll">
            <button
              type="button"
              className={`topic-chip ${!selectedTopic ? 'topic-chip--active' : ''}`}
              onClick={() => setParam('topic', '')}
            >
              {t('discover.allTopics')}
            </button>
            {topics.map((topic) => (
              <button
                type="button"
                key={topic}
                className={`topic-chip ${selectedTopic === topic ? 'topic-chip--active' : ''}`}
                onClick={() => setParam('topic', selectedTopic === topic ? '' : topic)}
              >
                {topic}
              </button>
            ))}
          </div>
          <div className="feed-toolbar__selects">
            <label className="select-field select-field--compact">
              <span>{t('discover.filterAccess')}</span>
              <select
                value={access}
                onChange={(event) => setParam('access', event.target.value === 'all' ? '' : event.target.value)}
                aria-label={t('discover.accessFilter')}
              >
                <option value="all">{t('discover.allAccess')}</option>
                <option value="free">{t('common.free')}</option>
                <option value="paid">{t('common.paid')}</option>
              </select>
            </label>
            <label className="select-field select-field--compact">
              <span>{t('discover.sort')}</span>
              <select
                value={sort}
                onChange={(event) => setParam('sort', event.target.value === 'recommended' ? '' : event.target.value)}
                aria-label={t('discover.sort')}
              >
                <option value="recommended">{t('discover.sortRecommended')}</option>
                <option value="updated">{t('discover.sortUpdated')}</option>
                <option value="subscribers">{t('discover.sortSubscribers')}</option>
                <option value="name">{t('discover.sortName')}</option>
              </select>
            </label>
            {(query || selectedTopic || access !== 'all') ? (
              <button type="button" className="button button--ghost button--sm" onClick={resetFilters}>
                <SlidersHorizontal size={15} />
                {t('discover.resetFilters')}
              </button>
            ) : null}
          </div>
        </div>

        {query ? (
          <div className="active-search-line">
            <span>{t('search.resultsFor', { query })}</span>
            <button type="button" onClick={() => { setInput(''); setParam('q', '') }} className="inline-clear">
              <X size={13} />{t('common.clear')}
            </button>
          </div>
        ) : null}

        {filtered.length > 0 ? (
          <div className="repository-grid">
            {filtered.map((repository) => (
              <RepositoryCard
                key={repository.id}
                repository={repository}
                variant={repository.cardStyle === 'text' ? 'default' : undefined}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CompassEmptyIcon />}
            title={t('discover.noResults')}
            body={t('discover.noResultsBody')}
            action={<button type="button" className="button button--secondary" onClick={resetFilters}>{t('discover.resetFilters')}</button>}
          />
        )}
      </section>

      <section className="discover-lower">
        <div className="discover-lower__copy">
          <span className="kicker">{t('discover.topics')}</span>
          <h2>{t('discover.suggested')}</h2>
          <p>{t('discover.topicsHint')}</p>
          <div className="topic-cloud">
            {topics.slice(0, 12).map((topic) => (
              <button
                type="button"
                key={topic}
                className="topic-chip"
                onClick={() => setParam('topic', topic)}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
        <div className="discover-lower__card">
          <div className="discover-lower__icon"><Users size={22} /></div>
          <h3>{t('discover.libraryTitle')}</h3>
          <p>{t('discover.libraryBody')}</p>
          <Link to="/subscriptions" className={buttonStyles('secondary', 'sm')}>{t('discover.libraryCta')} <ArrowRight size={15} /></Link>
        </div>
      </section>
    </div>
  )
}

function CompassEmptyIcon() {
  return <MagnifyingGlass size={26} />
}

export function getRepositorySearchExcerpt(readme: string) {
  return excerptFromMarkdown(readme, 80)
}
