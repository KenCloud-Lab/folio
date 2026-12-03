import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  MagnifyingGlass,
  Plus,
  RssSimple,
  Sparkle,
  UserCircle,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import {
  Avatar,
  Badge,
  EmptyState,
  PageHeader,
  SectionHeading,
  useToast,
} from '../components/ui'
import { CompactRepositoryRow } from '../components/RepositoryCard'
import { excerptFromMarkdown, textMatches } from '../lib/text'

type AccessFilter = 'all' | 'free' | 'paid'

export function SearchPage() {
  const { db, userById, followingPublisherIds, toggleFollowPublisher, currentUser } = useAppStore()
  const { t, formatNumber } = useI18n()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const submittedQuery = searchParams.get('q') ?? ''
  const [input, setInput] = useState(submittedQuery)
  const access = (searchParams.get('access') as AccessFilter) || 'all'

  const publicRepos = db.repositories.filter(
    (repository) => repository.visibility === 'public' && repository.status === 'published',
  )
  const publishers = db.users.filter((user) => user.role !== 'reader')
  const query = submittedQuery.trim().toLowerCase()

  const repositories = useMemo(
    () =>
      publicRepos.filter((repository) => {
        const publisher = userById(repository.publisherId)
        const haystack = [
          repository.name,
          repository.description,
          repository.readme,
          repository.topics.join(' '),
          publisher?.name,
          publisher?.username,
        ].join(' ').toLowerCase()
        return (!query || textMatches(haystack, query)) && (access === 'all' || repository.accessModel === access)
      }),
    [publicRepos, query, access, userById],
  )

  const matchingPublishers = useMemo(() => {
    if (!query) return []
    return publishers.filter((publisher) => {
      const repoText = publicRepos
        .filter((repository) => repository.publisherId === publisher.id)
        .map((repository) => `${repository.name} ${repository.description} ${repository.topics.join(' ')}`)
        .join(' ')
      return textMatches(`${publisher.name} ${publisher.username} ${publisher.bio} ${repoText}`.toLowerCase(), query)
    })
  }, [publishers, publicRepos, query])

  const allTopics = useMemo(() => {
    const counts = new Map<string, number>()
    publicRepos.forEach((repository) => {
      if (access !== 'all' && repository.accessModel !== access) return
      repository.topics.forEach((topic) => counts.set(topic, (counts.get(topic) ?? 0) + 1))
    })
    return [...counts.entries()]
      .filter(([topic]) => !query || topic.toLowerCase().includes(query))
      .sort((a, b) => b[1] - a[1])
  }, [publicRepos, query, access])

  const suggestions = [
    t('search.suggestion1'),
    t('search.suggestion2'),
    t('search.suggestion3'),
    t('search.suggestion4'),
  ]

  const browseTopics = useMemo(() => {
    const counts = new Map<string, number>()
    publicRepos.forEach((repository) => repository.topics.forEach((topic) => counts.set(topic, (counts.get(topic) ?? 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  }, [publicRepos])

  const setAccess = (value: AccessFilter) => {
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('access')
    else next.set('access', value)
    setSearchParams(next, { replace: true })
  }

  const runSearch = (raw: string) => {
    setInput(raw)
    const next = new URLSearchParams(searchParams)
    if (raw.trim()) next.set('q', raw.trim())
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  const onFollow = (publisherId: string, name: string) => {
    const isFollowing = followingPublisherIds.includes(publisherId)
    toggleFollowPublisher(publisherId)
    toast(isFollowing ? t('toast.unfollowed', { name }) : t('toast.followed', { name }), 'success')
  }

  const hasResults = repositories.length + matchingPublishers.length + allTopics.length > 0
  const totalTopics = new Map<string, number>()
  publicRepos.forEach((repository) => {
    repository.topics.forEach((topic) => totalTopics.set(topic, (totalTopics.get(topic) ?? 0) + 1))
  })

  return (
    <div className="page-stack search-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><MagnifyingGlass size={14} />{t('nav.search')}</span>}
        title={t('search.title')}
        subtitle={t('search.subtitle')}
      />

      <form
        className="search-page__form"
        onSubmit={(event) => {
          event.preventDefault()
          runSearch(input)
        }}
        role="search"
      >
        <MagnifyingGlass size={21} />
        <input
          autoFocus
          value={input}
          onChange={(event) => {
            setInput(event.target.value)
            runSearch(event.target.value)
          }}
          placeholder={t('search.placeholder')}
          aria-label={t('search.placeholder')}
        />
        {input ? (
          <button type="button" className="search-page__clear" aria-label={t('search.clearSearch')} onClick={() => runSearch('')}>
            <X size={17} />
          </button>
        ) : null}
        <button type="submit" className="button button--primary button--sm">{t('common.search')}</button>
      </form>

      <div className="search-filter-row">
        <span className="search-filter-row__label">{t('search.filterAccess')}</span>
        <div className="segmented segmented--sm">
          {(['all', 'free', 'paid'] as AccessFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              className={`segmented__item ${access === value ? 'segmented__item--active' : ''}`}
              onClick={() => setAccess(value)}
            >
              {value === 'all' ? t('search.allAccess') : value === 'free' ? t('common.free') : t('common.paid')}
            </button>
          ))}
        </div>
        {submittedQuery ? (
          <span className="search-filter-row__results">
            {t('common.results', { count: repositories.length + matchingPublishers.length + allTopics.length })}
          </span>
        ) : null}
      </div>

      {!submittedQuery ? (
        <div className="search-start">
          <div className="search-start__intro panel">
            <div className="search-start__icon"><MagnifyingGlass size={26} /></div>
            <h2>{t('search.startTitle')}</h2>
            <p>{t('search.startBody')}</p>
            <div className="suggestion-list">
              <span className="search-start__label">{t('search.recentSearches')}</span>
              <div className="suggestion-chips">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} type="button" className="topic-chip" onClick={() => runSearch(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="panel search-topics-panel">
            <span className="kicker">{t('search.browseTopics')}</span>
            <div className="search-topic-grid">
              {browseTopics.map(([topic, count]) => (
                <button key={topic} type="button" className="search-topic-tile" onClick={() => runSearch(topic)}>
                  <span>{topic}</span>
                  <small>{t('search.topicResult', { count })}</small>
                  <ArrowRight size={15} />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : hasResults ? (
        <div className="search-results">
          <p className="search-results__query">{t('search.resultsFor', { query: submittedQuery })}</p>

          {repositories.length > 0 ? (
            <section className="search-group">
              <SectionHeading title={t('search.repositories')} action={<span className="results-count">{t('search.sectionsCount', { count: repositories.length })}</span>} />
              <div className="search-repo-grid">
                {repositories.map((repository) => (
                  <CompactSearchRepo key={repository.id} repositoryId={repository.id} />
                ))}
              </div>
            </section>
          ) : null}

          {matchingPublishers.length > 0 ? (
            <section className="search-group">
              <SectionHeading title={t('search.publishers')} action={<span className="results-count">{t('search.sectionsCount', { count: matchingPublishers.length })}</span>} />
              <div className="search-publisher-grid">
                {matchingPublishers.map((publisher) => {
                  const isFollowing = followingPublisherIds.includes(publisher.id)
                  const stats = db.publisherStats.find((item) => item.userId === publisher.id)
                  return (
                    <article className="publisher-result panel" key={publisher.id}>
                      <Link to={`/publishers/${publisher.username}`} className="publisher-result__main">
                        <Avatar src={publisher.avatar} name={publisher.name} size="md" />
                        <div>
                          <strong>{publisher.name}</strong>
                          <span>@{publisher.username}</span>
                          <p>{excerptFromMarkdown(publisher.bio, 120)}</p>
                        </div>
                      </Link>
                      <div className="publisher-result__footer">
                        <span>{t('common.followers', { count: formatNumber(stats?.followers ?? 0) })}</span>
                        {publisher.id !== currentUser.id ? (
                          <button
                            type="button"
                            className={`button button--sm ${isFollowing ? 'button--secondary' : 'button--soft'}`}
                            onClick={() => onFollow(publisher.id, publisher.name)}
                          >
                            {isFollowing ? <Check size={14} /> : <Plus size={14} />}
                            {isFollowing ? t('common.following') : t('common.follow')}
                          </button>
                        ) : <Badge variant="neutral">{t('common.you')}</Badge>}
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          ) : null}

          {allTopics.length > 0 ? (
            <section className="search-group">
              <SectionHeading title={t('search.topics')} action={<span className="results-count">{t('search.sectionsCount', { count: allTopics.length })}</span>} />
              <div className="search-topic-results panel">
                {allTopics.map(([topic, count]) => (
                  <TopicSearchRow
                    key={topic}
                    topic={topic}
                    count={count}
                    repos={publicRepos.filter((repository) => repository.topics.includes(topic))}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {repositories.length === 0 && matchingPublishers.length === 0 && allTopics.length === 0 ? (
            <EmptyState
              icon={<MagnifyingGlass size={26} />}
              title={t('search.empty', { query: submittedQuery })}
              body={t('search.emptyBody')}
              action={<button type="button" className="button button--secondary" onClick={() => runSearch('')}>{t('search.clearSearch')}</button>}
            />
          ) : null}
        </div>
      ) : (
        <EmptyState
          icon={<MagnifyingGlass size={26} />}
          title={t('search.empty', { query: submittedQuery })}
          body={t('search.emptyBody')}
          action={
            <div className="empty-state__actions-row">
              <button type="button" className="button button--secondary" onClick={() => runSearch('')}>{t('search.clearSearch')}</button>
              <button type="button" className="button button--ghost" onClick={() => setAccess('all')}>{t('discover.allAccess')}</button>
            </div>
          }
        />
      )}

      {!submittedQuery ? (
        <div className="search-tip panel">
          <Sparkle size={19} />
          <div>
            <strong>{t('search.startTitle')}</strong>
            <p>{t('search.startBody')}</p>
          </div>
          <Link to="/discover" className="button button--secondary button--sm">{t('nav.discover')}</Link>
        </div>
      ) : null}
    </div>
  )
}

function CompactSearchRepo({ repositoryId }: { repositoryId: string }) {
  const { repositoryById } = useAppStore()
  const { t } = useI18n()
  const repository = repositoryById(repositoryId)
  if (!repository) return null
  return (
    <div className="panel compact-search-repo">
      <CompactRepositoryRow repository={repository} />
      <div className="compact-search-repo__excerpt">
        <span className="kicker">{t('discover.readmeExcerpt')}</span>
        <p>{excerptFromMarkdown(repository.readme, 130)}</p>
      </div>
    </div>
  )
}

function TopicSearchRow({
  topic,
  count,
  repos,
}: {
  topic: string
  count: number
  repos: ReturnType<typeof useAppStore>['db']['repositories']
}) {
  const { t } = useI18n()
  return (
    <div className="search-topic-row">
      <div className="search-topic-row__main">
        <span className="topic-hash">#</span>
        <div>
          <strong>{topic}</strong>
          <span>{t('search.topicResult', { count })}</span>
        </div>
      </div>
      <div className="search-topic-row__repos">
        {repos.slice(0, 3).map((repository) => (
          <Link key={repository.id} to={`/r/${repository.slug}`} className="topic-repo-pill">
            {repository.name}
          </Link>
        ))}
      </div>
      <Link to={`/search?q=${encodeURIComponent(topic)}`} className="icon-arrow" aria-label={t('common.viewAll')}>
        <ArrowRight size={15} />
      </Link>
    </div>
  )
}
