import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive as ArchiveBox,
  ArrowRight,
  ArrowUpRight,
  BookmarkSimple,
  Books,
  CalendarBlank,
  Check,
  CreditCard,
  DotsThree,
  PauseCircle,
  Plus,
  Receipt,
  ArrowsClockwise,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import {
  Badge,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  buttonStyles,
  useToast,
} from '../components/ui'
import { useSubscribeModal } from '../components/SubscribeDialog'
import { subscriptionGrantsAccess } from '../lib/access'
import type { Subscription } from '../mock/types'

type LibraryTab = 'all' | 'recent' | 'reading' | 'categories' | 'archived'

export function LibraryPage() {
  const {
    db,
    currentUser,
    repositoryById,
    userById,
    subscriptionsForCurrentUser,
    toggleReadingList,
    setSubscriptionArchived,
    cancelSubscription,
  } = useAppStore()
  const { t, formatDate, formatCurrency, formatRelative, formatNumber } = useI18n()
  const { toast } = useToast()
  const { openSubscribe } = useSubscribeModal()
  const [tab, setTab] = useState<LibraryTab>('all')
  const [manageSubscription, setManageSubscription] = useState<Subscription | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const subscriptions = subscriptionsForCurrentUser()
  const entries = useMemo(
    () =>
      subscriptions
        .map((subscription) => ({
          subscription,
          repository: repositoryById(subscription.repositoryId),
          publisher: repositoryById(subscription.repositoryId)
            ? userById(repositoryById(subscription.repositoryId)!.publisherId)
            : undefined,
          plan: db.plans.find((plan) => plan.id === subscription.planId),
        }))
        .filter((entry) => Boolean(entry.repository))
        .sort((a, b) => Date.parse(b.repository!.updatedAt) - Date.parse(a.repository!.updatedAt)),
    [subscriptions, repositoryById, userById, db.plans],
  )
  const currentReadingList = db.readingList.filter((item) => item.userId === currentUser.id)
  const readingListIds = new Set(currentReadingList.map((item) => item.repositoryId))
  const savedRepositories = currentReadingList
    .map((item) => ({ item, repository: repositoryById(item.repositoryId) }))
    .filter((entry) => Boolean(entry.repository))
    .sort((a, b) => Date.parse(b.item.addedAt) - Date.parse(a.item.addedAt))
  const activeCount = subscriptions.filter((subscription) => subscriptionGrantsAccess(subscription)).length
  const totalPaid = entries.reduce((sum, entry) => sum + entry.subscription.amount, 0)
  const validEntries = entries.filter((entry) => !entry.subscription.archived)
  const readingEntries = validEntries.filter((entry) => readingListIds.has(entry.repository!.id))
  const unsavedSubscriptionRepoIds = new Set(subscriptions.map((subscription) => subscription.repositoryId))
  const savedOnlyRepositories = savedRepositories.filter(({ repository }) => !unsavedSubscriptionRepoIds.has(repository!.id))
  const archivedEntries = entries.filter((entry) => entry.subscription.archived)
  const recentEntries = [...validEntries].filter(
    (entry) => Date.parse(entry.repository!.updatedAt) > Date.now() - 30 * 86_400_000,
  )
  const nextExpiry = [...subscriptions]
    .filter((subscription) => subscriptionGrantsAccess(subscription))
    .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt))[0]

  const tabs: Array<{ id: LibraryTab; label: string; count?: number }> = [
    { id: 'all', label: t('library.all'), count: validEntries.length },
    { id: 'recent', label: t('library.recentlyUpdated'), count: recentEntries.length },
    { id: 'reading', label: t('library.readingList'), count: savedRepositories.length },
    { id: 'categories', label: t('library.categories') },
    { id: 'archived', label: t('library.archived'), count: archivedEntries.length },
  ]

  const doToggleReading = (repoId: string) => {
    const wasIn = readingListIds.has(repoId)
    toggleReadingList(repoId)
    toast(wasIn ? t('library.readingListRemoved') : t('library.readingListAdded'), 'success')
  }

  const doArchive = (subscription: Subscription) => {
    const next = !subscription.archived
    setSubscriptionArchived(subscription.id, next)
    toast(next ? t('library.archivedToast') : t('library.unarchivedToast'), 'success')
    if (manageSubscription?.id === subscription.id) setManageSubscription(null)
  }

  const doCancel = () => {
    if (!manageSubscription) return
    cancelSubscription(manageSubscription.id)
    setConfirmCancel(false)
    setManageSubscription(null)
    toast(t('library.cancelledToast'), 'success')
  }

  const selectedRepo = manageSubscription ? repositoryById(manageSubscription.repositoryId) : undefined
  const selectedPlan = manageSubscription ? db.plans.find((plan) => plan.id === manageSubscription.planId) : undefined

  const renderEntry = (subscription: Subscription) => {
    const repository = repositoryById(subscription.repositoryId)
    if (!repository) return null
    const publisher = userById(repository.publisherId)
    const plan = db.plans.find((item) => item.id === subscription.planId)
    const inReadingList = readingListIds.has(repository.id)
    const valid = subscriptionGrantsAccess(subscription)
    const statusVariant = subscription.status === 'active' ? 'success' : subscription.status === 'cancelled' ? 'warning' : 'danger'
    return (
      <article key={subscription.id} className={`library-card panel ${subscription.archived ? 'library-card--archived' : ''}`}>
        <div className="library-card__cover">
          <img src={repository.coverImage} alt="" />
          <div className="library-card__cover-overlay">
            <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
              {repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}
            </Badge>
            {subscription.archived ? <Badge variant="neutral">{t('common.archived')}</Badge> : null}
          </div>
        </div>
        <div className="library-card__body">
          <div className="library-card__head">
            <img src={repository.avatar} alt="" className="library-card__mark" />
            <div>
              <div className="library-card__title-row">
                <Link to={`/r/${repository.slug}`}>{repository.name}</Link>
                <Badge variant={statusVariant}>{t(`common.${subscription.status}`)}</Badge>
              </div>
              <Link to={`/publishers/${publisher?.username}`} className="library-card__publisher">{publisher?.name}</Link>
            </div>
          </div>
          <div className="library-card__grid">
            <div><span>{t('library.plan')}</span><strong>{plan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')} · {formatCurrency(subscription.amount, subscription.currency)}</strong></div>
            <div><span>{t('library.started')}</span><strong>{formatDate(subscription.startedAt)}</strong></div>
            <div><span>{t('library.expires')}</span><strong>{formatDate(subscription.expiresAt)}</strong></div>
            <div><span>{t('library.latestUpdate')}</span><strong>{formatRelative(repository.updatedAt)}</strong></div>
          </div>
          {subscription.status === 'cancelled' ? <p className="library-card__notice">{t('library.cancelledUntil', { date: formatDate(subscription.expiresAt) })}</p> : null}
          {subscription.status === 'expired' ? <p className="library-card__notice library-card__notice--danger">{t('library.expiredNote')}</p> : null}
          <div className="library-card__footer">
            <div className="library-card__footer-actions">
              <button
                type="button"
                className={`library-action ${inReadingList ? 'library-action--active' : ''}`}
                onClick={() => doToggleReading(repository.id)}
                title={inReadingList ? t('library.removeReadingList') : t('library.addReadingList')}
              >
                <BookmarkSimple size={17} weight={inReadingList ? 'fill' : 'regular'} />
                {inReadingList ? t('common.saved') : t('common.readingList')}
              </button>
              <button
                type="button"
                className="library-action"
                onClick={() => doArchive(subscription)}
                title={subscription.archived ? t('library.unarchive') : t('library.archive')}
              >
                <ArchiveBox size={17} />
                {subscription.archived ? t('common.unarchive') : t('common.archive')}
              </button>
              <button
                type="button"
                className="library-action library-action--more"
                onClick={() => { setManageSubscription(subscription); setConfirmCancel(false) }}
              >
                <DotsThree size={18} weight="bold" />
                {t('common.manage')}
              </button>
            </div>
            <div className="library-card__cta">
              {!valid ? (
                <button type="button" className="button button--soft button--sm" onClick={() => openSubscribe(repository.id)}>
                  <ArrowsClockwise size={14} />{t('library.renew')}
                </button>
              ) : null}
              <Link to={`/r/${repository.slug}`} className="button button--secondary button--sm">
                {t('library.viewRepo')} <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </article>
    )
  }

  const renderEmpty = (title: string, body: string, icon: React.ReactNode) => (
    <EmptyState
      icon={icon}
      title={title}
      body={body}
      action={<Link to="/" className={buttonStyles('secondary', 'sm')}>{t('library.explore')}</Link>}
    />
  )

  const categoryGroups = Array.from(
    validEntries.reduce((groups, entry) => {
      const key = entry.repository!.category
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(entry)
      return groups
    }, new Map<string, typeof validEntries>()),
  )

  const renderSavedRepository = (readingItemId: string, repoId: string, addedAt: string) => {
    const repository = repositoryById(repoId)
    if (!repository) return null
    const publisher = userById(repository.publisherId)
    const isOwner = repository.publisherId === currentUser.id
    return (
      <article key={readingItemId} className="library-card library-card--saved panel">
        <div className="library-card__cover">
          <img src={repository.coverImage} alt="" />
          <div className="library-card__cover-overlay">
            <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
              {repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}
            </Badge>
            <Badge variant="neutral">{t('library.notSubscribed')}</Badge>
          </div>
        </div>
        <div className="library-card__body">
          <div className="library-card__head">
            <img src={repository.avatar} alt="" className="library-card__mark" />
            <div>
              <div className="library-card__title-row">
                <Link to={`/r/${repository.slug}`}>{repository.name}</Link>
                <Badge variant="outline">{t('library.savedRepos')}</Badge>
              </div>
              <Link to={`/publishers/${publisher?.username}`} className="library-card__publisher">{publisher?.name}</Link>
            </div>
          </div>
          <div className="library-card__grid">
            <div><span>{t('common.access')}</span><strong>{repository.accessModel === 'paid' ? t('common.paidAccess') : t('common.freeAccess')}</strong></div>
            <div><span>{t('common.latest')}</span><strong>{formatRelative(repository.updatedAt)}</strong></div>
            <div><span>{t('common.readingList')}</span><strong>{t('library.savedOn', { date: formatDate(addedAt) })}</strong></div>
            <div><span>{t('common.subscribersCount')}</span><strong>{formatNumber(repository.subscriberCount)}</strong></div>
          </div>
          <p className="library-card__notice">
            {isOwner ? t('reader.ownerBody') : repository.accessModel === 'paid' ? t('paywall.body') : t('reader.freeReaderNote')}
          </p>
          <div className="library-card__footer">
            <div className="library-card__footer-actions">
              <button type="button" className="library-action library-action--active" onClick={() => { toggleReadingList(repository.id); toast(t('library.readingListRemoved'), 'success') }}>
                <BookmarkSimple size={17} weight="fill" />{t('library.removeReadingList')}
              </button>
            </div>
            <div className="library-card__cta">
              {!isOwner && repository.accessModel === 'paid' ? (
                <button type="button" className="button button--soft button--sm" onClick={() => openSubscribe(repository.id)}>
                  {t('library.subscribeToRead')}
                </button>
              ) : null}
              <Link to={`/r/${repository.slug}`} className="button button--secondary button--sm">
                {t('library.viewRepo')} <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <div className="page-stack library-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><Books size={14} />{t('nav.subscriptions')}</span>}
        title={t('library.title')}
        subtitle={t('library.subtitle')}
        actions={
          <Link to="/discover" className={buttonStyles('secondary', 'sm')}>
            {t('library.explore')} <ArrowRight size={15} />
          </Link>
        }
      />

      <div className="library-summary-grid">
        <div className="library-summary-card panel">
          <div className="library-summary-card__icon"><CreditCard size={19} /></div>
          <span>{t('library.activeSubscriptions')}</span>
          <strong>{activeCount}</strong>
          <small>{t('common.subscriptionsCount')}</small>
        </div>
        <div className="library-summary-card panel">
          <div className="library-summary-card__icon"><Receipt size={19} /></div>
          <span>{t('library.nextRenewal')}</span>
          <strong>{nextExpiry ? formatDate(nextExpiry.expiresAt) : t('common.notAvailable')}</strong>
          <small>{nextExpiry ? formatRelative(nextExpiry.expiresAt) : t('common.noPlan')}</small>
        </div>
        <div className="library-summary-card panel">
          <div className="library-summary-card__icon"><BookmarkSimple size={19} /></div>
          <span>{t('common.readingList')}</span>
          <strong>{savedRepositories.length}</strong>
          <small>{t('common.repositories')}</small>
        </div>
        <div className="library-summary-card panel">
          <div className="library-summary-card__icon"><Check size={19} /></div>
          <span>{t('library.totalSpent')}</span>
          <strong>{formatCurrency(totalPaid, 'CNY')}</strong>
          <small>{t('common.demoData')}</small>
        </div>
      </div>

      <div className="tabs tabs--underline library-tabs" role="tablist" aria-label={t('library.title')}>
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tabs__item ${tab === item.id ? 'tabs__item--active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.count !== undefined ? <span className="tabs__count">{item.count}</span> : null}
          </button>
        ))}
      </div>

      {tab === 'categories' ? (
        validEntries.length > 0 ? (
          <div className="library-categories">
            {categoryGroups.map(([category, group]) => (
              <section key={category} className="library-category">
                <div className="library-category__heading">
                  <h2>{t(`category.${category}`)}</h2>
                  <span>{t('library.categoryCount', { count: group.length })}</span>
                </div>
                <div className="library-list">
                  {group.map((entry) => renderEntry(entry.subscription))}
                </div>
              </section>
            ))}
          </div>
        ) : renderEmpty(t('library.empty'), t('library.emptyBody'), <Books size={26} />)
      ) : tab === 'all' ? (
        validEntries.length > 0 ? <div className="library-list">{validEntries.map((entry) => renderEntry(entry.subscription))}</div>
          : renderEmpty(t('library.empty'), t('library.emptyBody'), <Books size={26} />)
      ) : tab === 'recent' ? (
        recentEntries.length > 0 ? <div className="library-list">{recentEntries.map((entry) => renderEntry(entry.subscription))}</div>
          : renderEmpty(t('library.empty'), t('library.emptyBody'), <Books size={26} />)
      ) : tab === 'reading' ? (
        savedRepositories.length > 0 ? (
          <div className="library-list">
            {readingEntries.map((entry) => renderEntry(entry.subscription))}
            {savedOnlyRepositories.map(({ item, repository }) => repository ? renderSavedRepository(item.id, repository.id, item.addedAt) : null)}
          </div>
        ) : renderEmpty(t('library.emptyReading'), t('library.emptyReadingBody'), <BookmarkSimple size={26} />)
      ) : (
        archivedEntries.length > 0 ? <div className="library-list">{archivedEntries.map((entry) => renderEntry(entry.subscription))}</div>
          : renderEmpty(t('library.emptyArchived'), t('library.emptyArchivedBody'), <ArchiveBox size={26} />)
      )}

      <div className="demo-note">
        <CalendarBlank size={16} />
        <p>{t('library.demoNote')}</p>
      </div>

      <Modal
        open={Boolean(manageSubscription)}
        onClose={() => { setManageSubscription(null); setConfirmCancel(false) }}
        title={t('library.manageTitle')}
        subtitle={t('library.manageSubtitle')}
        footer={
          <div className="modal-footer-split">
            <button
              type="button"
              className="button button--danger button--sm"
              onClick={() => setConfirmCancel(true)}
              disabled={!manageSubscription || manageSubscription.status !== 'active'}
            >
              <PauseCircle size={15} />{t('library.cancelSubscription')}
            </button>
            <Button variant="secondary" onClick={() => { setManageSubscription(null); setConfirmCancel(false) }}>{t('common.close')}</Button>
          </div>
        }
      >
        {manageSubscription && selectedRepo ? (
          <div className="manage-subscription">
            <div className="manage-subscription__repo">
              <img src={selectedRepo.coverImage} alt="" />
              <div>
                <strong>{selectedRepo.name}</strong>
                <span>{t('common.subscribed')} · {selectedPlan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</span>
              </div>
              <Badge variant={manageSubscription.status === 'active' ? 'success' : manageSubscription.status === 'cancelled' ? 'warning' : 'danger'}>
                {t(`common.${manageSubscription.status}`)}
              </Badge>
            </div>
            <dl className="summary-list">
              <div><dt>{t('library.plan')}</dt><dd>{selectedPlan?.name ?? t('common.noPlan')}</dd></div>
              <div><dt>{t('library.billingCycle')}</dt><dd>{manageSubscription.billingCycle === 'yearly' ? t('common.billedYearly') : t('common.billedMonthly')}</dd></div>
              <div><dt>{t('library.amountPaid')}</dt><dd>{formatCurrency(manageSubscription.amount, manageSubscription.currency)}</dd></div>
              <div><dt>{t('library.started')}</dt><dd>{formatDate(manageSubscription.startedAt)}</dd></div>
              <div><dt>{t('library.expires')}</dt><dd>{formatDate(manageSubscription.expiresAt)}</dd></div>
              <div><dt>{t('library.status')}</dt><dd>{t(`common.${manageSubscription.status}`)}</dd></div>
            </dl>
            {confirmCancel ? (
              <div className="inline-notice inline-notice--danger inline-notice--stacked">
                <strong>{t('library.cancelConfirmTitle')}</strong>
                <p>{t('library.cancelConfirmBody', { date: formatDate(manageSubscription.expiresAt) })}</p>
                <div className="inline-notice__actions">
                  <Button variant="ghost" size="sm" onClick={() => setConfirmCancel(false)}>{t('library.keepSubscription')}</Button>
                  <Button variant="danger" size="sm" onClick={doCancel}>{t('library.confirmCancel')}</Button>
                </div>
              </div>
            ) : (
              <>
                <p className="modal-copy">
                  {manageSubscription.status === 'cancelled'
                    ? t('library.cancelledUntil', { date: formatDate(manageSubscription.expiresAt) })
                    : manageSubscription.status === 'expired'
                      ? t('library.expiredNote')
                      : t('library.demoNote')}
                </p>
                <div className="modal-actions-row">
                  <button type="button" className="button button--ghost button--sm" onClick={() => doToggleReading(selectedRepo.id)}>
                    <BookmarkSimple size={15} weight={readingListIds.has(selectedRepo.id) ? 'fill' : 'regular'} />
                    {readingListIds.has(selectedRepo.id) ? t('library.removeReadingList') : t('library.addReadingList')}
                  </button>
                  <button type="button" className="button button--ghost button--sm" onClick={() => doArchive(manageSubscription)}>
                    <ArchiveBox size={15} />{manageSubscription.archived ? t('library.unarchive') : t('library.archive')}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
