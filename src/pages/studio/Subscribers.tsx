import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowUpRight,
  MagnifyingGlass,
  Receipt,
  Users,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../../store/AppStore'
import { useI18n } from '../../i18n'
import { Avatar, Badge, Button, EmptyState, Modal, PageHeader } from '../../components/ui'
import { subscriptionGrantsAccess } from '../../lib/access'
import type { Subscription } from '../../mock/types'

export function StudioSubscribersPage() {
  const { t } = useI18n()
  return (
    <div className="page-stack studio-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><Users size={14} />{t('nav.subscribers')}</span>}
        title={t('studio.subscribers.title')}
        subtitle={t('studio.subscribers.globalSubtitle')}
      />
      <SubscribersTable />
    </div>
  )
}

export function RepositorySubscribers({
  repositoryId,
  repositoryName,
}: {
  repositoryId: string
  repositoryName: string
}) {
  const { t } = useI18n()
  return (
    <div className="studio-repo-subpage">
      <div className="subpage-heading">
        <div>
          <h2>{t('studio.subscribers.title')}</h2>
          <p>{t('studio.subscribers.repositorySubtitle', { repo: repositoryName })}</p>
        </div>
      </div>
      <SubscribersTable repositoryId={repositoryId} />
    </div>
  )
}

export function SubscribersTable({ repositoryId }: { repositoryId?: string }) {
  const { db, repositoriesOwnedByCurrentUser, repositoryById, userById } = useAppStore()
  const { t, formatDate, formatCurrency } = useI18n()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [planFilter, setPlanFilter] = useState('all')
  const [selected, setSelected] = useState<Subscription | null>(null)

  const ownedIds = new Set(repositoriesOwnedByCurrentUser.map((repository) => repository.id))
  const scoped = db.subscriptions.filter(
    (subscription) =>
      ownedIds.has(subscription.repositoryId) && (!repositoryId || subscription.repositoryId === repositoryId),
  )
  const scopedPlanIds = [...new Set(scoped.map((subscription) => subscription.planId))]
  const planOptions = db.plans.filter((plan) => scopedPlanIds.includes(plan.id))
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return scoped
      .filter((subscription) => {
        const user = userById(subscription.userId)
        const repository = repositoryById(subscription.repositoryId)
        return (
          (!normalized || `${user?.name} ${user?.username} ${repository?.name}`.toLowerCase().includes(normalized)) &&
          (status === 'all' || subscription.status === status) &&
          (planFilter === 'all' || subscription.planId === planFilter)
        )
      })
      .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
  }, [scoped, query, status, planFilter, userById, repositoryById])
  const selectedUser = selected ? userById(selected.userId) : undefined
  const selectedRepo = selected ? repositoryById(selected.repositoryId) : undefined
  const selectedPlan = selected ? db.plans.find((plan) => plan.id === selected.planId) : undefined

  return (
    <div className="subscribers-section">
      <div className="subscribers-toolbar panel">
        <div className="subscribers-toolbar__search">
          <MagnifyingGlass size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('studio.subscribers.search')}
            aria-label={t('studio.subscribers.search')}
          />
          {query ? (
            <button type="button" onClick={() => setQuery('')} aria-label={t('common.clear')}><X size={14} /></button>
          ) : null}
        </div>
        <label className="select-field select-field--compact">
          <span>{t('common.status')}</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t('studio.subscribers.statusFilter')}>
            <option value="all">{t('studio.subscribers.allStatuses')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="expired">{t('common.expired')}</option>
            <option value="cancelled">{t('common.cancelled')}</option>
          </select>
        </label>
        <label className="select-field select-field--compact">
          <span>{t('common.plan')}</span>
          <select value={planFilter} onChange={(event) => setPlanFilter(event.target.value)} aria-label={t('studio.subscribers.planFilter')}>
            <option value="all">{t('studio.subscribers.allPlans')}</option>
            {planOptions.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')} · {repositoryById(plan.repositoryId)?.name}
              </option>
            ))}
          </select>
        </label>
        <span className="subscribers-toolbar__count">{t('studio.subscribers.total', { count: filtered.length })}</span>
      </div>

      {filtered.length > 0 ? (
        <>
          <div className="subscribers-table-wrap panel">
            <table className="data-table subscribers-table">
              <caption className="sr-only">{t('studio.subscribers.title')}</caption>
              <thead>
                <tr>
                  <th>{t('studio.subscribers.email')}</th>
                  {repositoryId ? null : <th>{t('studio.subscribers.repository')}</th>}
                  <th>{t('studio.subscribers.plan')}</th>
                  <th>{t('studio.subscribers.status')}</th>
                  <th>{t('studio.subscribers.started')}</th>
                  <th>{t('studio.subscribers.expires')}</th>
                  <th>{t('studio.subscribers.amount')}</th>
                  <th><span className="sr-only">{t('common.actions')}</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((subscription) => {
                  const user = userById(subscription.userId)
                  const repository = repositoryById(subscription.repositoryId)
                  const plan = db.plans.find((item) => item.id === subscription.planId)
                  const valid = subscriptionGrantsAccess(subscription)
                  return (
                    <tr key={subscription.id}>
                      <td>
                        <div className="table-person">
                          <Avatar src={user?.avatar} name={user?.name ?? ''} size="sm" />
                          <div><strong>{user?.name}</strong><span>@{user?.username}</span></div>
                        </div>
                      </td>
                      {repositoryId ? null : (
                        <td>
                          <Link to={`/r/${repository?.slug}`} className="table-repo-link">
                            <img src={repository?.avatar} alt="" />
                            {repository?.name}
                          </Link>
                        </td>
                      )}
                      <td>
                        <div className="table-plan">
                          <span>{plan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</span>
                          <small>{formatCurrency(subscription.amount, subscription.currency)}</small>
                        </div>
                      </td>
                      <td>
                        <Badge variant={!valid && subscription.status !== 'expired' ? 'warning' : subscription.status === 'active' ? 'success' : subscription.status === 'cancelled' ? 'warning' : 'danger'}>
                          {t(`common.${subscription.status}`)}
                        </Badge>
                      </td>
                      <td>{formatDate(subscription.startedAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td>{formatDate(subscription.expiresAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td>{formatCurrency(subscription.amount, subscription.currency)}</td>
                      <td>
                        <button type="button" className="table-action" onClick={() => setSelected(subscription)}>
                          {t('studio.subscribers.viewDetails')} <ArrowUpRight size={13} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="table-footnote">
            <Receipt size={15} />
            <span>{t('studio.subscribers.demoNote')}</span>
            <span>{t('studio.subscribers.statusHelp')}</span>
          </div>
        </>
      ) : (
        <EmptyState
          icon={<Users size={26} />}
          title={scoped.length === 0 ? t('studio.subscribers.noPeople') : t('studio.subscribers.empty')}
          body={scoped.length === 0 ? t('studio.subscribers.noPeopleBody') : t('studio.subscribers.emptyBody')}
        />
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t('studio.subscribers.detailsTitle')}
        subtitle={t('studio.subscribers.detailsSubtitle')}
        footer={<Button variant="secondary" onClick={() => setSelected(null)}>{t('common.close')}</Button>}
      >
        {selected ? (
          <div className="subscriber-detail">
            <div className="subscriber-detail__person">
              <Avatar src={selectedUser?.avatar} name={selectedUser?.name ?? ''} size="lg" />
              <div>
                <strong>{selectedUser?.name}</strong>
                <span>@{selectedUser?.username}</span>
              </div>
              <Badge variant="demo">{t('studio.subscribers.mockBadge')}</Badge>
            </div>
            <dl className="summary-list">
              <div><dt>{t('studio.subscribers.repository')}</dt><dd>{selectedRepo?.name}</dd></div>
              <div><dt>{t('studio.subscribers.plan')}</dt><dd>{selectedPlan?.name} · {selected.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</dd></div>
              <div><dt>{t('studio.subscribers.status')}</dt><dd>{t(`common.${selected.status}`)}</dd></div>
              <div><dt>{t('studio.subscribers.started')}</dt><dd>{formatDate(selected.startedAt)}</dd></div>
              <div><dt>{t('studio.subscribers.expires')}</dt><dd>{formatDate(selected.expiresAt)}</dd></div>
              <div><dt>{t('studio.subscribers.amount')}</dt><dd>{formatCurrency(selected.amount, selected.currency)}</dd></div>
            </dl>
            <div className="inline-notice">
              <Receipt size={17} />
              <span>{t('studio.subscribers.notesBody')}</span>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
