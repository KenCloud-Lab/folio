import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowSquareOut,
  CheckCircle,
  Eye,
  GitBranch,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  SlidersHorizontal,
  Stack,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../../store/AppStore'
import { useI18n } from '../../i18n'
import { Badge, Button, EmptyState, PageHeader, useToast } from '../../components/ui'

export function StudioRepositoriesPage() {
  const { currentUser, repositoriesOwnedByCurrentUser, updateRepositoryStatus } = useAppStore()
  const { t, formatCurrency, formatDate, formatNumber } = useI18n()
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const repositories = useMemo(
    () =>
      repositoriesOwnedByCurrentUser.filter((repository) => {
        const matchesQuery = !query || `${repository.name} ${repository.description} ${repository.fullName}`.toLowerCase().includes(query.toLowerCase())
        const matchesStatus = statusFilter === 'all' || repository.status === statusFilter
        return matchesQuery && matchesStatus
      }),
    [repositoriesOwnedByCurrentUser, query, statusFilter],
  )

  const togglePublish = (repositoryId: string, slug: string, currentStatus: string) => {
    const next = currentStatus === 'published' ? 'unpublished' : 'published'
    updateRepositoryStatus(repositoryId, next as 'published' | 'unpublished')
    toast(next === 'published' ? t('studio.repositories.publishedToast') : t('studio.repositories.unpublishedToast'), 'success')
    void slug
  }

  return (
    <div className="page-stack studio-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><Stack size={14} />{t('studio.dashboard')}</span>}
        title={t('studio.repositories.title')}
        subtitle={t('studio.repositories.subtitle')}
        actions={
          <Link to={`/publishers/${currentUser.username}`} className="button button--secondary button--sm">
            {t('studio.viewPublicProfile')} <ArrowSquareOut size={15} />
          </Link>
        }
      />

      <div className="studio-table-toolbar panel">
        <div className="studio-table-toolbar__search">
          <MagnifyingGlass size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('studio.repositories.search')}
            aria-label={t('studio.repositories.search')}
          />
          {query ? (
            <button type="button" onClick={() => setQuery('')} aria-label={t('common.clear')}><X size={14} /></button>
          ) : null}
        </div>
        <label className="select-field select-field--compact">
          <span>{t('common.status')}</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label={t('studio.repositories.filterStatus')}>
            <option value="all">{t('studio.repositories.allStatuses')}</option>
            <option value="published">{t('common.published')}</option>
            <option value="unpublished">{t('common.unpublished')}</option>
            <option value="draft">{t('common.draft')}</option>
          </select>
        </label>
        <span className="studio-table-toolbar__count">{t('common.results', { count: repositories.length })}</span>
      </div>

      {repositories.length > 0 ? (
        <div className="studio-repo-table-wrap panel">
          <table className="data-table studio-repo-table">
            <caption className="sr-only">{t('studio.repositories.tableCaption')}</caption>
            <thead>
              <tr>
                <th>{t('studio.repositories.repository')}</th>
                <th>{t('studio.repositories.visibility')}</th>
                <th>{t('studio.repositories.access')}</th>
                <th>{t('studio.repositories.subscribers')}</th>
                <th>{t('studio.repositories.monthlyPrice')}</th>
                <th>{t('studio.repositories.lastUpdated')}</th>
                <th>{t('studio.repositories.status')}</th>
                <th><span className="sr-only">{t('studio.repositories.actions')}</span></th>
              </tr>
            </thead>
            <tbody>
              {repositories.map((repository) => (
                <tr key={repository.id}>
                  <td>
                    <div className="studio-repo-cell">
                      <img src={repository.avatar} alt="" />
                      <div>
                        <Link to={`/studio/repositories/${repository.slug}`}>{repository.name}</Link>
                        <span>{repository.fullName}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <Badge variant={repository.visibility === 'private' ? 'private' : 'outline'}>
                      {repository.visibility === 'private' ? t('common.private') : t('common.public')}
                    </Badge>
                  </td>
                  <td>
                    <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
                      {repository.accessModel === 'paid' ? t('studio.repositories.paid') : t('studio.repositories.free')}
                    </Badge>
                  </td>
                  <td>{formatNumber(repository.subscriberCount)}</td>
                  <td>{repository.accessModel === 'paid' ? `${formatCurrency(repository.monthlyPrice, repository.currency)}${t('common.perMonth')}` : t('studio.repositories.free')}</td>
                  <td>{formatDate(repository.updatedAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                  <td>
                    <span className={`status-pill status-pill--${repository.status}`}>
                      <i />{t(`common.${repository.status}`)}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <Link to={`/r/${repository.slug}`} className="row-icon" title={t('studio.repositories.view')} aria-label={t('studio.repositories.view')}>
                        <Eye size={16} />
                      </Link>
                      <Link to={`/studio/repositories/${repository.slug}`} className="row-icon" title={t('studio.repositories.manage')} aria-label={t('studio.repositories.manage')}>
                        <PencilSimple size={16} />
                      </Link>
                      <Link to={`/studio/repositories/${repository.slug}/access`} className="row-icon" title={t('studio.repositories.accessPricing')} aria-label={t('studio.repositories.accessPricing')}>
                        <SlidersHorizontal size={16} />
                      </Link>
                      <Link to={`/preview/${repository.slug}`} className="row-icon" title={t('studio.repositories.preview')} aria-label={t('studio.repositories.preview')}>
                        <GitBranch size={16} />
                      </Link>
                      <button
                        type="button"
                        className="row-icon"
                        title={repository.status === 'published' ? t('studio.repositories.unpublish') : t('studio.repositories.publish')}
                        aria-label={repository.status === 'published' ? t('studio.repositories.unpublish') : t('studio.repositories.publish')}
                        onClick={() => togglePublish(repository.id, repository.slug, repository.status)}
                      >
                        {repository.status === 'published' ? <CheckCircle size={16} /> : <Plus size={16} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={<Stack size={26} />}
          title={t('studio.repositories.empty')}
          body={t('studio.repositories.emptyBody')}
          action={
            <button type="button" className="button button--secondary" onClick={() => { setQuery(''); setStatusFilter('all') }}>
              {t('studio.repositories.clearFilters')}
            </button>
          }
        />
      )}
      <div className="studio-demo-note">
        <p>{t('studio.repositories.publishHelp')}</p>
        <p>{t('studio.demoMetrics')}</p>
      </div>
    </div>
  )
}
