import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  BookmarkSimple,
  CalendarBlank,
  CaretDown,
  CaretRight,
  Check,
  CheckCircle,
  Code,
  Copy,
  File as FileIcon,
  FileCode,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  GitCommit,
  Info,
  Link as LinkIcon,
  Lock,
  LockOpen,
  ShareNetwork,
  ShieldCheck,
  Users,
} from '@phosphor-icons/react'
import type { Branch, Commit, Repository, RepositoryFile, SubscriptionPlan } from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useToast, Badge, Button, EmptyState, IconButton, Modal } from '../components/ui'
import { MarkdownContent } from '../components/Markdown'
import { useSubscribeModal } from '../components/SubscribeDialog'
import {
  evaluateContentAccess,
  getEntitledSubscription,
  resolveAccessBoundary,
  isWithinFreeWindow,
  type AccessResult,
  type AccessBoundary,
} from '../lib/access'
import { excerptFromMarkdown, extractHeadings, formatBytes, formatPercent } from '../lib/text'

type ReaderTab = 'readme' | 'files' | 'commits' | 'about'
type ForcedAudience = 'visitor' | 'subscriber' | undefined

export function ReaderPage() {
  const { slug = '' } = useParams()
  const { repositoryBySlug } = useAppStore()
  const { t } = useI18n()
  const repository = repositoryBySlug(slug)

  if (!repository) {
    return (
      <div className="page-stack reader-missing">
        <EmptyState
          icon={<FileText size={26} />}
          title={t('reader.notFoundTitle')}
          body={t('reader.notFoundBody')}
          action={<Link to="/" className="button button--secondary">{t('reader.repoNotFoundCta')}</Link>}
        />
      </div>
    )
  }

  return <RepositoryReaderView repository={repository} />
}

export function RepositoryReaderView({
  repository,
  forcedAudience,
  previewMode = false,
}: {
  repository: Repository
  forcedAudience?: ForcedAudience
  previewMode?: boolean
}) {
  const {
    db,
    currentUser,
    userById,
    policyForRepository,
    branchesForRepository,
    commitsForRepository,
    filesForRepository,
    plansForRepository,
    subscriptionsForCurrentUser,
    toggleReadingList,
    toggleFollowPublisher,
    followingPublisherIds,
  } = useAppStore()
  const { t, formatDate, formatRelative, formatCurrency, formatNumber } = useI18n()
  const { toast } = useToast()
  const { openSubscribe } = useSubscribeModal()
  const [tab, setTab] = useState<ReaderTab>('readme')
  const [commitsViewKey, setCommitsViewKey] = useState(0)
  const [shareOpen, setShareOpen] = useState(false)
  const shareInputRef = useRef<HTMLInputElement>(null)

  const policy = policyForRepository(repository.id)
  const branches = branchesForRepository(repository.id)
  const commits = commitsForRepository(repository.id)
  const allFiles = filesForRepository(repository.id)
  const plans = plansForRepository(repository.id).filter((plan) => plan.isActive)
  const publisher = userById(repository.publisherId)
  const actualSubscription = getEntitledSubscription(
    subscriptionsForCurrentUser(),
    currentUser.id,
    repository.id,
  )
  const isOwner = forcedAudience ? false : repository.publisherId === currentUser.id
  const hasEntitlement = forcedAudience ? forcedAudience === 'subscriber' : Boolean(actualSubscription)
  const inReadingList = db.readingList.some(
    (item) => item.userId === currentUser.id && item.repositoryId === repository.id,
  )
  const isFollowingPublisher = publisher ? followingPublisherIds.includes(publisher.id) : false
  const privateBlocked = repository.visibility === 'private' && !isOwner && !hasEntitlement
  const activePlans = plans
  const monthlyPlan = activePlans.find((plan) => plan.billingCycle === 'monthly')
  const yearlyPlan = activePlans.find((plan) => plan.billingCycle === 'yearly')
  const displayPlan = monthlyPlan ?? yearlyPlan
  const lowestPrice = displayPlan ? formatCurrency(displayPlan.price, displayPlan.currency) : ''

  const boundary = resolveAccessBoundary(repository, policy, commits)
  const evaluate = (
    resource: { kind: 'readme' | 'commit' | 'file'; committedAt?: string; path?: string; branchId?: string },
  ): AccessResult =>
    evaluateContentAccess({
      repository,
      policy,
      commits,
      resource,
      isOwner,
      hasEntitlement,
    })

  const readmeAccess = evaluate({ kind: 'readme' })
  const freeCommitCount = commits.filter((commit) => isWithinFreeWindow(commit.committedAt, boundary)).length
  const lockedCommitCount = commits.length - freeCommitCount
  const readmeHeadings = useMemo(() => extractHeadings(repository.readme).filter((heading) => heading.level >= 2), [repository.readme])
  const readerUrl = typeof window !== 'undefined' ? `${window.location.origin}/r/${repository.slug}` : `/r/${repository.slug}`

  useEffect(() => {
    setTab('readme')
  }, [repository.id])

  const handleSubscribe = () => {
    if (previewMode) {
      toast(t('preview.subscribeDisabled'), 'info')
      return
    }
    openSubscribe(repository.id)
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(readerUrl)
      toast(t('toast.linkCopied'), 'success')
    } catch {
      setShareOpen(true)
    }
  }

  const handleFollow = () => {
    if (!publisher) return
    toggleFollowPublisher(publisher.id)
    toast(
      isFollowingPublisher
        ? t('toast.unfollowed', { name: publisher.name })
        : t('toast.followed', { name: publisher.name }),
      'success',
    )
  }

  const handleReadingList = () => {
    toggleReadingList(repository.id)
    toast(inReadingList ? t('toast.readingRemoved') : t('toast.readingAdded'), 'success')
  }

  const handleInternalLink = (path: string) => {
    const file = allFiles.find((entry) => entry.path === path && entry.type === 'file')
    if (file) {
      setTab('files')
      window.setTimeout(() => {
        const button = document.querySelector<HTMLElement>(`[data-file-path="${CSS.escape(file.path)}"]`)
        button?.click()
      }, 10)
    }
  }

  const showSidebar = tab === 'readme' || tab === 'about'
  const tabs: Array<{ id: ReaderTab; label: string; icon: ReactNode; count?: number }> = [
    { id: 'readme', label: t('reader.readme'), icon: <FileText size={16} /> },
    { id: 'files', label: t('reader.files'), icon: <Folder size={16} />, count: allFiles.filter((file) => file.type === 'file').length },
    { id: 'commits', label: t('reader.commits'), icon: <GitCommit size={16} />, count: commits.length },
    { id: 'about', label: t('reader.about'), icon: <Info size={16} /> },
  ]

  return (
    <div className="reader-page">
      <header className="repo-header">
        <div className="repo-header__cover">
          <img src={repository.coverImage} alt="" />
          <span className="repo-header__cover-fade" />
          <div className="repo-header__cover-meta">
            {repository.visibility === 'private' ? (
              <Badge variant="private"><Lock size={12} />{t('reader.privateBadge')}</Badge>
            ) : (
              <Badge variant="outline">{t('reader.publicBadge')}</Badge>
            )}
            <span>{repository.fullName}</span>
          </div>
        </div>
        <div className="repo-header__content">
          <div className="repo-header__identity">
            <img src={repository.avatar} alt="" className="repo-header__avatar" />
            <div className="repo-header__title-block">
              <div className="repo-header__eyebrow">
                <span>{t(`category.${repository.category}`)}</span>
                <span className="dot-separator">·</span>
                <span>{t('reader.updated', { date: formatRelative(repository.updatedAt) })}</span>
              </div>
              <h1>{repository.name}</h1>
              <div className="repo-header__byline">
                <Link to={`/publishers/${publisher?.username}`}>{publisher?.name}</Link>
                <span>@{publisher?.username}</span>
                <span className="dot-separator">·</span>
                <span>{repository.fullName}</span>
              </div>
            </div>
            <div className="repo-header__actions">
              <button
                type="button"
                className={`icon-button icon-button--secondary ${inReadingList ? 'is-active' : ''}`}
                onClick={handleReadingList}
                aria-label={inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}
                title={inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}
              >
                <BookmarkSimple size={18} weight={inReadingList ? 'fill' : 'regular'} />
              </button>
              <IconButton label={t('reader.share')} onClick={handleShare} variant="secondary">
                <ShareNetwork size={18} />
              </IconButton>
              {isOwner ? (
                <Link to={`/studio/repositories/${repository.slug}/access`} className="button button--secondary button--md">
                  {t('reader.managePublication')}
                </Link>
              ) : hasEntitlement ? (
                <Link to="/subscriptions" className="button button--secondary button--md">
                  <Check size={16} />{t('common.subscribed')}
                </Link>
              ) : repository.accessModel === 'free' ? (
                <Badge variant="free" className="repo-header__free-badge">{t('reader.freeForEveryone')}</Badge>
              ) : (
                <button type="button" className="button button--primary button--md" onClick={handleSubscribe}>
                  <Lock size={15} />
                  {t('common.subscribe')}
                </button>
              )}
            </div>
          </div>
          <p className="repo-header__description">{repository.description}</p>
          <div className="repo-header__footer">
            <div className="repo-header__meta">
              <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
                {repository.accessModel === 'paid' ? t('badge.paid') : t('badge.free')}
              </Badge>
              <span className="repo-header__meta-item"><Users size={15} />{t('common.subscribers', { count: formatNumber(repository.subscriberCount) })}</span>
              <span className="repo-header__meta-item"><GitBranch size={15} />{repository.defaultBranch}</span>
              <span className="repo-header__meta-item"><GitCommit size={15} />{repository.latestCommit.shortHash}</span>
              <span className={`repo-header__meta-item repo-header__boundary repo-header__boundary--${repository.accessModel}`}>
                {repository.accessModel === 'free' ? <LockOpen size={15} /> : <Lock size={15} />}
                {repository.accessModel === 'free'
                  ? t('reader.freeRepositoryBadge')
                  : boundary.iso
                    ? t('reader.freeThroughBadge', { date: formatDate(boundary.iso, { month: 'short', day: 'numeric', year: 'numeric' }) })
                    : t('reader.subscribersOnlyBadge')}
              </span>
            </div>
            <div className="repo-header__topics">
              {repository.topics.map((topic) => (
                <Link to={`/search?q=${encodeURIComponent(topic)}`} key={topic} className="topic-chip topic-chip--sm">{topic}</Link>
              ))}
            </div>
          </div>
        </div>
      </header>

      <nav className="repo-tabs" aria-label={repository.name}>
        <div className="repo-tabs__inner">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`repo-tab ${tab === item.id ? 'repo-tab--active' : ''}`}
              onClick={() => {
                if (item.id === 'commits' && tab === 'commits') setCommitsViewKey((key) => key + 1)
                setTab(item.id)
              }}
              aria-current={tab === item.id ? 'page' : undefined}
            >
              {item.icon}
              {item.label}
              {item.count !== undefined ? <span className="repo-tab__count">{item.count}</span> : null}
            </button>
          ))}
          <span className="repo-tabs__spacer" />
          <span className="repo-tabs__hint">
            <ShieldCheck size={15} />{t('reader.freeHint')}
          </span>
        </div>
      </nav>

      {privateBlocked ? (
        <div className="reader-body">
          <PrivateRepositoryGate
            repository={repository}
            onSubscribe={repository.accessModel === 'paid' ? handleSubscribe : undefined}
            previewMode={previewMode}
          />
        </div>
      ) : (
        <div className={`reader-body ${showSidebar ? 'reader-body--with-rail' : ''}`}>
          <div className="reader-main">
            {tab === 'readme' ? (
              <ReadmePanel
                repository={repository}
                access={readmeAccess}
                boundary={boundary}
                freeCommitCount={freeCommitCount}
                lockedCommitCount={lockedCommitCount}
                onSubscribe={handleSubscribe}
                previewMode={previewMode}
                onInternalLink={handleInternalLink}
              />
            ) : null}
            {tab === 'files' ? (
              <FilesPanel
                repository={repository}
                branches={branches}
                files={allFiles}
                commits={commits}
                evaluate={evaluate}
                onSubscribe={handleSubscribe}
                previewMode={previewMode}
              />
            ) : null}
            {tab === 'commits' ? (
              <CommitsPanel
                key={commitsViewKey}
                repository={repository}
                branches={branches}
                commits={commits}
                files={allFiles}
                evaluate={evaluate}
                boundary={boundary}
                onSubscribe={handleSubscribe}
                userById={userById}
                previewMode={previewMode}
              />
            ) : null}
            {tab === 'about' ? <AboutPanel repository={repository} plans={activePlans} boundary={boundary} /> : null}
          </div>

          {showSidebar ? (
            <aside className="reader-rail">
              {tab === 'readme' && readmeAccess.allowed && readmeHeadings.length > 0 ? (
                <div className="rail-card panel reader-toc">
                  <span className="rail-card__label">{t('reader.contents')}</span>
                  <nav>
                    {readmeHeadings.map((heading) => (
                      <a key={heading.id} href={`#${heading.id}`} className={`reader-toc__link reader-toc__link--${heading.level}`}>
                        {heading.text}
                      </a>
                    ))}
                  </nav>
                </div>
              ) : null}
              <div className="rail-card panel">
                <div className="rail-card__heading">
                  <GitBranch size={17} />
                  <h3>{t('reader.repositoryInfo')}</h3>
                </div>
                <dl className="repo-info-list">
                  <div><dt>{t('reader.defaultBranch')}</dt><dd><code>{repository.defaultBranch}</code></dd></div>
                  <div><dt>{t('reader.license')}</dt><dd>{repository.license}</dd></div>
                  <div><dt>{t('reader.lastUpdated')}</dt><dd>{formatDate(repository.updatedAt)}</dd></div>
                  <div><dt>{t('reader.created')}</dt><dd>{formatDate(repository.createdAt)}</dd></div>
                  <div><dt>{t('about.visibility')}</dt><dd>{repository.visibility === 'private' ? t('common.private') : t('common.public')}</dd></div>
                  <div><dt>{t('about.accessModel')}</dt><dd>{repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}</dd></div>
                </dl>
                <div className="repo-info-stats">
                  <div><strong>{formatNumber(repository.stats.readers)}</strong><span>{t('reader.readers')}</span></div>
                  <div><strong>{formatNumber(repository.commitCount)}</strong><span>{t('common.commits')}</span></div>
                  <div><strong>{formatNumber(repository.fileCount)}</strong><span>{t('common.files')}</span></div>
                </div>
              </div>

              {publisher ? (
                <div className="rail-card panel">
                  <div className="rail-card__heading">
                    <Users size={17} />
                    <h3>{t('reader.publisher')}</h3>
                  </div>
                  <Link to={`/publishers/${publisher.username}`} className="rail-publisher">
                    <img src={publisher.avatar} alt="" />
                    <div>
                      <strong>{publisher.name}</strong>
                      <span>@{publisher.username}</span>
                    </div>
                  </Link>
                  <p className="rail-publisher__bio">{excerptFromMarkdown(publisher.bio, 110)}</p>
                  <button
                    type="button"
                    className={`button button--sm button--full ${isFollowingPublisher ? 'button--secondary' : 'button--soft'}`}
                    onClick={handleFollow}
                  >
                    {isFollowingPublisher ? <Check size={14} /> : <Users size={14} />}
                    {isFollowingPublisher ? t('publisher.following') : t('publisher.follow')}
                  </button>
                </div>
              ) : null}

              <SubscriptionRail
                repository={repository}
                plans={activePlans}
                isOwner={isOwner}
                hasEntitlement={hasEntitlement}
                subscription={actualSubscription}
                onSubscribe={handleSubscribe}
                previewMode={previewMode}
                forcedAudience={forcedAudience}
              />
            </aside>
          ) : null}
        </div>
      )}

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={t('reader.shareTitle')}
        subtitle={t('reader.shareBody')}
        size="sm"
        footer={
          <div className="modal-footer-grid">
            <Button variant="ghost" onClick={() => setShareOpen(false)}>{t('common.close')}</Button>
            <Button
              variant="primary"
              iconLeft={<Copy size={15} />}
              onClick={async () => {
                shareInputRef.current?.select()
                if (shareInputRef.current) {
                  try {
                    await navigator.clipboard.writeText(shareInputRef.current.value)
                    toast(t('toast.linkCopied'), 'success')
                    setShareOpen(false)
                  } catch {
                    toast(t('toast.copyFailed'), 'error')
                  }
                }
              }}
            >
              {t('common.copyLink')}
            </Button>
          </div>
        }
      >
        <label className="form-field">
          <span>{t('reader.shareUrl')}</span>
          <input ref={shareInputRef} readOnly value={readerUrl} onClick={(event) => event.currentTarget.select()} />
        </label>
      </Modal>
    </div>
  )
}

function PrivateRepositoryGate({
  repository,
  onSubscribe,
  previewMode,
}: {
  repository: Repository
  onSubscribe?: () => void
  previewMode: boolean
}) {
  const { t } = useI18n()
  return (
    <div className="private-gate panel">
      <div className="private-gate__icon"><Lock size={26} /></div>
      <span className="kicker">{t('reader.privateAuthorized')}</span>
      <h2>{t('reader.privateTitle')}</h2>
      <p>{t('reader.privateBody')}</p>
      <div className="private-gate__meta">
        <Badge variant="private">{t('common.private')}</Badge>
        <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
          {repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}
        </Badge>
      </div>
      {onSubscribe && repository.accessModel === 'paid' ? (
        <Button variant="primary" onClick={onSubscribe}>
          <Lock size={15} />{previewMode ? t('paywall.previewButton') : t('common.subscribe')}
        </Button>
      ) : null}
    </div>
  )
}

function PrivateContentNotice({ repository }: { repository: Repository }) {
  const { t } = useI18n()
  return (
    <div className="private-inline panel">
      <div className="private-inline__icon"><Lock size={20} /></div>
      <div>
        <strong>{t('reader.privateTitle')}</strong>
        <p>{t('reader.privateBody')}</p>
      </div>
      <Link to="/subscriptions" className="button button--secondary button--sm">{t('nav.subscriptions')}</Link>
    </div>
  )
}

function ReadmePanel({
  repository,
  access,
  boundary,
  freeCommitCount,
  lockedCommitCount,
  onSubscribe,
  previewMode,
  onInternalLink,
}: {
  repository: Repository
  access: AccessResult
  boundary: AccessBoundary
  freeCommitCount: number
  lockedCommitCount: number
  onSubscribe: () => void
  previewMode: boolean
  onInternalLink: (path: string) => void
}) {
  const { t, formatDate } = useI18n()
  if (!access.allowed) {
    return (
      <PrivateContentNotice repository={repository} />
    )
  }
  return (
    <article className="readme-panel panel">
      <div className="readme-panel__top">
        <span className="readme-panel__file"><FileText size={15} />README.md</span>
        <span className="readme-panel__meta">{t('reader.updated', { date: formatDate(repository.updatedAt) })}</span>
      </div>
      {repository.accessModel === 'paid' ? (
        <div className="readme-free-banner">
          <span className="readme-free-banner__icon"><LockOpen size={16} /></span>
          <div>
            <strong>{t('reader.readmeAlwaysFree')}</strong>
            <span>
              {boundary.iso
                ? t('reader.boundaryBanner', {
                    date: formatDate(boundary.iso, { dateStyle: 'medium' }),
                    free: freeCommitCount === 1 ? t('reader.freeVersionOne') : t('reader.freeVersionMany', { count: freeCommitCount }),
                    locked: lockedCommitCount === 1
                      ? t('reader.subscriberVersionOne')
                      : t('reader.subscriberVersionMany', { count: lockedCommitCount }),
                  })
                : t('reader.boundaryAllLocked', { locked: lockedCommitCount })}
            </span>
          </div>
        </div>
      ) : (
        <div className="readme-free-banner readme-free-banner--free">
          <span className="readme-free-banner__icon"><LockOpen size={16} /></span>
          <div>
            <strong>{t('reader.freeRepositoryNote')}</strong>
            <span>{t('reader.freeRepositoryHint')}</span>
          </div>
        </div>
      )}
      {repository.readme.trim() ? (
        <MarkdownContent markdown={repository.readme} onInternalLink={onInternalLink} />
      ) : (
        <EmptyState title={t('reader.readmeEmpty')} icon={<FileText size={24} />} />
      )}
      <div className="readme-panel__footer">
        <span>{t('reader.dataNote')}</span>
      </div>
    </article>
  )
}

export function LockedPreview({
  title,
  description,
  repository,
  onSubscribe,
  previewMode,
  compact = false,
}: {
  title: string
  description: string
  repository: Repository
  onSubscribe: () => void
  previewMode: boolean
  compact?: boolean
}) {
  const { plansForRepository } = useAppStore()
  const { t, formatCurrency } = useI18n()
  const plans = plansForRepository(repository.id).filter((plan) => plan.isActive)
  const plan = plans.find((item) => item.billingCycle === 'monthly') ?? plans[0]
  return (
    <div className={`locked-preview panel ${compact ? 'locked-preview--compact' : ''}`}>
      <div className="locked-preview__preview">
        <div className="locked-preview__preview-top">
          <span>{t('paywall.preview')}</span>
          <Lock size={14} />
        </div>
        <div className="locked-preview__skeleton" aria-hidden="true">
          <span /><span /><span /><span className="short" />
        </div>
      </div>
      <div className="locked-preview__icon"><Lock size={21} /></div>
      <span className="kicker">{t('paywall.subscriberOnly')}</span>
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="locked-preview__benefits">
        <span>{t('paywall.includes')}</span>
        <ul>
          <li><CheckCircle size={15} />{t('paywall.benefitFiles')}</li>
          <li><CheckCircle size={15} />{t('paywall.benefitCommits')}</li>
          <li><CheckCircle size={15} />{t('paywall.benefitUpdates')}</li>
        </ul>
      </div>
      <div className="locked-preview__footer">
        <div>
          <span>{t('reader.subscription')}</span>
          <strong>{plan ? `${formatCurrency(plan.price, plan.currency)} ${t('common.perMonth')}` : t('common.noPlan')}</strong>
          <small>{t('paywall.priceNote')}</small>
        </div>
        <button type="button" className="button button--primary button--md" onClick={onSubscribe}>
          <Lock size={15} />
          {previewMode ? t('paywall.previewButton') : t('paywall.cta')}
        </button>
      </div>
    </div>
  )
}

function SubscriptionRail({
  repository,
  plans,
  isOwner,
  hasEntitlement,
  subscription,
  onSubscribe,
  previewMode,
  forcedAudience,
}: {
  repository: Repository
  plans: SubscriptionPlan[]
  isOwner: boolean
  hasEntitlement: boolean
  subscription: ReturnType<typeof getEntitledSubscription>
  onSubscribe: () => void
  previewMode: boolean
  forcedAudience: ForcedAudience
}) {
  const { t, formatCurrency, formatDate } = useI18n()
  const monthly = plans.find((plan) => plan.billingCycle === 'monthly')
  const yearly = plans.find((plan) => plan.billingCycle === 'yearly')
  if (isOwner) {
    return (
      <div className="rail-card rail-subscription panel">
        <span className="rail-subscription__eyebrow">{t('reader.ownerNotice')}</span>
        <h3>{t('reader.managePublication')}</h3>
        <p>{t('reader.ownerBody')}</p>
        <Link to={`/studio/repositories/${repository.slug}/access`} className="button button--secondary button--sm button--full">
          {t('access.title')} <ArrowRight size={14} />
        </Link>
      </div>
    )
  }
  if (hasEntitlement) {
    return (
      <div className="rail-card rail-subscription rail-subscription--active panel">
        <div className="rail-subscription__status">
          <CheckCircle size={18} weight="fill" />
          <span>{previewMode ? t('preview.subscriberAccess') : t('reader.activeAccess')}</span>
        </div>
        {subscription && !previewMode ? (
          <>
            <dl className="repo-info-list repo-info-list--compact">
              <div><dt>{t('library.plan')}</dt><dd>{subscription.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</dd></div>
              <div><dt>{t('library.expires')}</dt><dd>{formatDate(subscription.expiresAt)}</dd></div>
            </dl>
            <Link to="/subscriptions" className="button button--secondary button--sm button--full">{t('library.manage')}</Link>
          </>
        ) : (
          <p>{forcedAudience === 'subscriber' ? t('preview.noticeSubscriber') : t('reader.freeReaderNote')}</p>
        )}
      </div>
    )
  }
  if (repository.accessModel === 'free') {
    return (
      <div className="rail-card rail-subscription panel">
        <span className="rail-subscription__eyebrow">{t('common.freePublication')}</span>
        <h3>{t('reader.freeForEveryone')}</h3>
        <p>{t('reader.freeReaderNote')}</p>
        <Badge variant="free"><LockOpen size={13} />{t('common.freeAccess')}</Badge>
      </div>
    )
  }
  return (
    <div className="rail-card rail-subscription panel">
      <span className="rail-subscription__eyebrow">{t('reader.subscription')}</span>
      <h3>{t('reader.paidReaderNote')}</h3>
      {repository.visibility === 'private' ? (
        <p className="rail-subscription__private"><Lock size={14} />{t('reader.privateReaderNote')}</p>
      ) : null}
      <div className="rail-plan-list">
        {monthly ? (
          <div className="rail-plan">
            <div><span>{t('common.monthly')}</span><strong>{formatCurrency(monthly.price, monthly.currency)}</strong><small>{t('common.perMonth')}</small></div>
            <span className="plan-check">{t('common.monthly')}</span>
          </div>
        ) : null}
        {yearly ? (
          <div className="rail-plan">
            <div><span>{t('common.yearly')}</span><strong>{formatCurrency(yearly.price, yearly.currency)}</strong><small>{t('common.perYear')}</small></div>
            <Badge variant="free">{t('reader.bestValue')}</Badge>
          </div>
        ) : null}
      </div>
      {plans[0]?.benefits.length ? (
        <ul className="rail-benefits">
          {plans[0].benefits.slice(0, 3).map((benefit) => <li key={benefit}><Check size={13} />{benefit}</li>)}
        </ul>
      ) : null}
      <button type="button" className="button button--primary button--sm button--full" onClick={onSubscribe}>
        <Lock size={14} />
        {previewMode ? t('paywall.previewButton') : t('reader.subscribeNow')}
      </button>
      <span className="rail-subscription__fineprint">{t('paywall.priceNote')}</span>
    </div>
  )
}

function FilesPanel({
  repository,
  branches,
  files,
  commits,
  evaluate,
  onSubscribe,
  previewMode,
}: {
  repository: Repository
  branches: Branch[]
  files: RepositoryFile[]
  commits: Commit[]
  evaluate: (resource: { kind: 'readme' | 'commit' | 'file'; committedAt?: string; path?: string; branchId?: string }) => AccessResult
  onSubscribe: () => void
  previewMode: boolean
}) {
  const { t, formatDate } = useI18n()
  const defaultBranch = branches.find((branch) => branch.isDefault) ?? branches[0]
  const [branchId, setBranchId] = useState(defaultBranch?.id ?? '')
  const [selectedPath, setSelectedPath] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview')
  const branchFiles = files.filter((file) => file.branchId === branchId)
  const branchDirectories = branchFiles.filter((file) => file.type === 'directory').map((file) => file.path)
  const entryFiles = branchFiles.filter((file) => file.type === 'file')
  const activeFilePath = selectedPath && branchFiles.some((file) => file.path === selectedPath && file.type === 'file')
    ? selectedPath
    : entryFiles[0]?.path ?? ''
  const selectedFile = branchFiles.find((file) => file.path === activeFilePath && file.type === 'file')
  const selectedCommit = selectedFile ? commits.find((commit) => commit.id === selectedFile.lastCommitId) : undefined
  const activeBranch = branches.find((branch) => branch.id === branchId)

  useEffect(() => {
    setBranchId(defaultBranch?.id ?? '')
    setSelectedPath('')
  }, [repository.id, defaultBranch?.id])

  useEffect(() => {
    setExpanded(new Set(branchDirectories))
  }, [branchId])

  const getFileAccess = (file: RepositoryFile): AccessResult => {
    if (file.type === 'file' && file.name === 'README.md') {
      return evaluate({ kind: 'readme' })
    }
    const commit = commits.find((item) => item.id === file.lastCommitId)
    return evaluate({ kind: 'file', path: file.path, branchId: file.branchId, committedAt: commit?.committedAt })
  }

  const toggleDirectory = (path: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const renderTree = (parent: string, depth: number): ReactNode => {
    const children = branchFiles
      .filter((file) => {
        const split = file.path.split('/')
        split.pop()
        return split.join('/') === parent
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'directory' ? -1 : 1
        return a.name.localeCompare(b.name)
      })
    return children.map((file) => {
      const access = getFileAccess(file)
      const isOpen = expanded.has(file.path)
      if (file.type === 'directory') {
        return (
          <div key={file.id} className="file-tree__dir-wrap">
            <button
              type="button"
              className="file-tree__row file-tree__row--dir"
              style={{ paddingLeft: `${10 + depth * 15}px` }}
              onClick={() => toggleDirectory(file.path)}
              aria-expanded={isOpen}
            >
              {isOpen ? <CaretDown size={13} /> : <CaretRight size={13} />}
              {isOpen ? <FolderOpen size={16} /> : <Folder size={16} />}
              <span className="file-tree__name">{file.name}</span>
              {!access.allowed ? <Lock size={12} className="file-tree__lock" /> : null}
            </button>
            {isOpen ? renderTree(file.path, depth + 1) : null}
          </div>
        )
      }
      const FileGlyph = file.name.endsWith('.md') ? FileText : file.name.endsWith('.ts') || file.name.endsWith('.tsx') || file.name.endsWith('.py') || file.name.endsWith('.json') ? FileCode : FileIcon
      return (
        <button
          type="button"
          key={file.id}
          data-file-path={file.path}
          className={`file-tree__row file-tree__row--file ${activeFilePath === file.path ? 'file-tree__row--selected' : ''}`}
          style={{ paddingLeft: `${26 + depth * 15}px` }}
          onClick={() => { setSelectedPath(file.path); setMobileTreeOpen(false) }}
        >
          <FileGlyph size={15} />
          <span className="file-tree__name">{file.name}</span>
          {!access.allowed ? (
            <span className="tree-access tree-access--locked"><Lock size={10} />{t('common.paid')}</span>
          ) : (
            <span className="tree-access tree-access--free">{t('common.free')}</span>
          )}
        </button>
      )
    })
  }

  const selectedAccess = selectedFile ? getFileAccess(selectedFile) : undefined
  const isSelectedMarkdown = selectedFile?.name.endsWith('.md')

  return (
    <div className={`file-browser ${mobileTreeOpen ? 'file-browser--tree-open' : ''}`}>
      <div className="file-browser__toolbar">
        <div className="file-browser__toolbar-left">
          <button
            type="button"
            className="button button--ghost button--sm file-browser__tree-toggle"
            onClick={() => setMobileTreeOpen((open) => !open)}
          >
            <Folder size={15} />
            {mobileTreeOpen ? t('files.hideTree') : t('files.showTree')}
          </button>
          <GitBranch size={16} />
          <label className="file-browser__branch-select">
            <span>{t('files.branch')}</span>
            <select
              value={branchId}
              onChange={(event) => { setBranchId(event.target.value); setSelectedPath(''); setMobileTreeOpen(false) }}
              aria-label={t('files.branchSelector')}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}{branch.isDefault ? ` (${t('common.default')})` : ''}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="file-browser__breadcrumb">
          <span>{repository.fullName}</span>
          <CaretRight size={12} />
          <span>{activeBranch?.name}</span>
          {activeFilePath ? (
            <>
              <CaretRight size={12} />
              <span>{activeFilePath}</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="file-browser__body">
        <aside className="file-tree panel">
          <div className="file-tree__header">
            <span>{t('files.tree')}</span>
            <span>{entryFiles.length}</span>
          </div>
          <div className="file-tree__root">
            <div className="file-tree__root-label">{repository.fullName} / {activeBranch?.name}</div>
            {renderTree('', 0)}
          </div>
          <div className="file-tree__footer"><ShieldCheck size={14} />{t('files.accessNote')}</div>
        </aside>

        <section className="file-viewer panel">
          {selectedFile && selectedAccess ? (
            <>
              <div className="file-viewer__header">
                <div>
                  <div className="file-viewer__path">
                    {activeFilePath.split('/').map((part, index, array) => (
                      <span key={`${part}-${index}`}>
                        {part}
                        {index < array.length - 1 ? <CaretRight size={11} /> : null}
                      </span>
                    ))}
                  </div>
                  <div className="file-viewer__meta">
                    <Badge variant={selectedAccess.allowed ? 'free' : 'paid'}>
                      {selectedAccess.allowed ? t('common.free') : t('common.subscribersOnly')}
                    </Badge>
                    <span>{formatBytes(selectedFile.size)}</span>
                    <span>{t('files.updated', { date: formatDate(selectedFile.updatedAt) })}</span>
                    {selectedCommit ? <code>{selectedCommit.shortHash}</code> : null}
                  </div>
                </div>
                <div className="file-viewer__actions">
                  {isSelectedMarkdown ? (
                    <div className="segmented segmented--xs">
                      <button type="button" className={`segmented__item ${viewMode === 'preview' ? 'segmented__item--active' : ''}`} onClick={() => setViewMode('preview')}>
                        <FileText size={13} />{t('files.markdown')}
                      </button>
                      <button type="button" className={`segmented__item ${viewMode === 'code' ? 'segmented__item--active' : ''}`} onClick={() => setViewMode('code')}>
                        <Code size={13} />{t('files.code')}
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
              {selectedAccess.allowed ? (
                <div className="file-viewer__content">
                  {isSelectedMarkdown && viewMode === 'preview' ? (
                    <MarkdownContent markdown={selectedFile.content} compact />
                  ) : (
                    <CodeView content={selectedFile.content} filename={selectedFile.name} />
                  )}
                </div>
              ) : (
                <div className="file-viewer__locked">
                  <LockedPreview
                    title={t('paywall.lockedFile')}
                    description={t('paywall.lockedFileBoundary')}
                    repository={repository}
                    onSubscribe={onSubscribe}
                    previewMode={previewMode}
                    compact
                  />
                </div>
              )}
              <div className="file-viewer__footer">
                <span>{t('files.currentBranch')}: <code>{activeBranch?.name}</code></span>
                <span>{t('files.fileMeta', { size: formatBytes(selectedFile.size), date: formatDate(selectedFile.updatedAt) })}</span>
              </div>
            </>
          ) : (
            <EmptyState
              icon={<FileText size={25} />}
              title={t('files.choose')}
              body={t('files.chooseBody')}
            />
          )}
        </section>
      </div>
    </div>
  )
}

function CodeView({ content, filename }: { content: string; filename: string }) {
  const { t } = useI18n()
  const lines = content.split('\n')
  return (
    <div className="code-view">
      <div className="code-view__header">
        <span>{filename}</span>
        <span>{t('files.lines', { count: lines.length })}</span>
      </div>
      <pre>
        {lines.map((line, index) => (
          <span className="code-view__line" key={index}>
            <span className="code-view__line-number">{index + 1}</span>
            <span className="code-view__line-content">{line || ' '}</span>
          </span>
        ))}
      </pre>
    </div>
  )
}

function CommitsPanel({
  repository,
  branches,
  commits,
  files,
  evaluate,
  boundary,
  onSubscribe,
  previewMode,
  userById,
}: {
  repository: Repository
  branches: Branch[]
  commits: Commit[]
  files: RepositoryFile[]
  evaluate: (resource: { kind: 'readme' | 'commit' | 'file'; committedAt?: string; path?: string; branchId?: string }) => AccessResult
  boundary: AccessBoundary
  onSubscribe: () => void
  previewMode: boolean
  userById: ReturnType<typeof useAppStore>['userById']
}) {
  const { t, formatDate, formatRelative } = useI18n()
  const [branchFilter, setBranchFilter] = useState('all')
  const [timeFilter, setTimeFilter] = useState('all')
  const [selectedCommitId, setSelectedCommitId] = useState('')
  const [selectedVersionFile, setSelectedVersionFile] = useState('')
  const selectedCommit = commits.find((commit) => commit.id === selectedCommitId)

  const now = Date.now()
  const timeThreshold = (() => {
    if (timeFilter === '30') return now - 30 * 86_400_000
    if (timeFilter === '90') return now - 90 * 86_400_000
    if (timeFilter === '365') return now - 365 * 86_400_000
    return 0
  })()
  const filtered = commits
    .filter((commit) => (branchFilter === 'all' || commit.branchId === branchFilter) && Date.parse(commit.committedAt) >= timeThreshold)
    .sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))

  const getCommitAccess = (commit: Commit): AccessResult =>
    evaluate({ kind: 'commit', branchId: commit.branchId, committedAt: commit.committedAt })

  const getVersionFileAccess = (file: RepositoryFile, commit: Commit): AccessResult =>
    file.name === 'README.md'
      ? evaluate({ kind: 'readme' })
      : evaluate({ kind: 'file', path: file.path, branchId: commit.branchId, committedAt: commit.committedAt })

  useEffect(() => {
    setSelectedCommitId('')
    setSelectedVersionFile('')
  }, [branchFilter, timeFilter, repository.id])

  if (selectedCommit) {
    const access = getCommitAccess(selectedCommit)
    const author = userById(selectedCommit.authorId)
    const branch = branches.find((item) => item.id === selectedCommit.branchId)
    const versionFile = selectedVersionFile
      ? files.find((file) => file.path === selectedVersionFile && file.branchId === selectedCommit.branchId)
      : undefined
    const versionAccess = versionFile ? getVersionFileAccess(versionFile, selectedCommit) : undefined
    return (
      <div className="commits-panel">
        <button type="button" className="back-link" onClick={() => { setSelectedCommitId(''); setSelectedVersionFile('') }}>
          <ArrowLeft size={16} />{t('commits.back')}
        </button>
        <div className="commit-detail panel">
          <div className="commit-detail__header">
            <div className="commit-detail__title">
              <div className="commit-detail__eyebrow">
                <Badge variant={access.allowed ? 'free' : 'paid'}>
                  {access.allowed ? <LockOpen size={12} /> : <Lock size={12} />}
                  {access.allowed ? t('commits.freeAccess') : t('commits.subscriberOnly')}
                </Badge>
                <span><GitBranch size={13} />{branch?.name}</span>
                <span>{t('commits.versionLabel', { version: selectedCommit.version })}</span>
              </div>
              <h1>{selectedCommit.message}</h1>
              <div className="commit-detail__meta">
                <img src={author?.avatar} alt="" />
                <span>{t('commits.meta', { date: formatDate(selectedCommit.committedAt), author: author?.name ?? '' })}</span>
                {selectedCommit.body ? <span className="commit-detail__body">{selectedCommit.body}</span> : null}
              </div>
            </div>
            <div className="commit-detail__hash">
              <code>{selectedCommit.shortHash}</code>
              <span>{t('commits.commit')}</span>
            </div>
          </div>
          <div className="commit-detail__stats">
            <div><span>{t('commits.version')}</span><strong>{selectedCommit.version}</strong></div>
            <div><span>{t('commits.changed')}</span><strong>{selectedCommit.changedFiles.length}</strong></div>
            <div><span>{t('commits.additions')}</span><strong className="additions">+{selectedCommit.additions}</strong></div>
            <div><span>{t('commits.deletions')}</span><strong className="deletions">−{selectedCommit.deletions}</strong></div>
          </div>
          {access.allowed ? (
            <div className="commit-detail__body-area">
              <div className="section-line-heading">
                <h3>{t('commits.filesChanged', { count: selectedCommit.changedFiles.length })}</h3>
                <span>{t('commits.snapshot', { hash: selectedCommit.shortHash })}</span>
              </div>
              <div className="changed-files">
                {selectedCommit.changedFiles.map((path) => (
                  <button
                    type="button"
                    key={path}
                    className={`changed-file ${selectedVersionFile === path ? 'changed-file--active' : ''}`}
                    onClick={() => setSelectedVersionFile(path)}
                  >
                    <FileCode size={15} />
                    <span>{path}</span>
                    <span className="changed-file__meta">{t('commits.viewHistoricalFile')}<ArrowRight size={13} /></span>
                  </button>
                ))}
              </div>
              {versionFile && versionAccess ? (
                <div className="historical-file panel">
                  <div className="historical-file__header">
                    <div>
                      <span className="kicker">{t('commits.snapshot', { hash: selectedCommit.shortHash })}</span>
                      <h3>{versionFile.path}</h3>
                    </div>
                    <Badge variant={versionAccess.allowed ? 'free' : 'paid'}>
                      {versionAccess.allowed ? t('commits.freeAccess') : t('commits.subscriberOnly')}
                    </Badge>
                  </div>
                  {versionAccess.allowed ? (
                    <>
                      <CodeView content={versionFile.content} filename={versionFile.name} />
                      <p className="muted-copy historical-file__note">{t('commits.snapshotDemoNote')}</p>
                    </>
                  ) : (
                    <LockedPreview
                      title={t('paywall.lockedCommit')}
                      description={t('paywall.lockedCommitBoundary')}
                      repository={repository}
                      onSubscribe={onSubscribe}
                      previewMode={previewMode}
                      compact
                    />
                  )}
                </div>
              ) : selectedVersionFile ? (
                <p className="muted-copy">{t('commits.noFile')}</p>
              ) : null}
            </div>
          ) : (
            <LockedPreview
              title={t('commits.lockedTitle')}
              description={t('commits.lockedBodyBoundary')}
              repository={repository}
              onSubscribe={onSubscribe}
              previewMode={previewMode}
              compact
            />
          )}
          <div className="commit-detail__footer">
            <span>{t('commits.readOnlyNotice')}</span>
            <span>{formatDate(selectedCommit.committedAt, { dateStyle: 'full' })}</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="commits-panel">
      <div className="commits-toolbar">
        <div>
          <span className="kicker"><GitCommit size={14} />{t('commits.history')}</span>
          <h2>{t('commits.current')}: {repository.defaultBranch}</h2>
          <p>{t('commits.historyBody')}</p>
          <div className="commits-boundary">
            {repository.accessModel === 'free' ? (
              <><LockOpen size={14} />{t('reader.freeRepositoryBadge')}</>
            ) : (
              <>
                <Lock size={14} />
                {boundary.iso
                  ? t('commits.boundaryStrip', {
                      date: formatDate(boundary.iso, { dateStyle: 'medium' }),
                      free: commits.filter((commit) => isWithinFreeWindow(commit.committedAt, boundary)).length === 1
                        ? t('reader.freeVersionOne')
                        : t('reader.freeVersionMany', { count: commits.filter((commit) => isWithinFreeWindow(commit.committedAt, boundary)).length }),
                      locked: commits.filter((commit) => !isWithinFreeWindow(commit.committedAt, boundary)).length === 1
                        ? t('reader.subscriberVersionOne')
                        : t('reader.subscriberVersionMany', { count: commits.filter((commit) => !isWithinFreeWindow(commit.committedAt, boundary)).length }),
                    })
                  : t('commits.boundaryNone', { locked: commits.length })}
              </>
            )}
          </div>
        </div>
        <div className="commits-toolbar__filters">
          <label className="select-field select-field--compact">
            <span>{t('commits.branch')}</span>
            <select value={branchFilter} onChange={(event) => setBranchFilter(event.target.value)} aria-label={t('commits.branch')}>
              <option value="all">{t('commits.allBranches')}</option>
              {branches.map((branch) => <option value={branch.id} key={branch.id}>{branch.name}</option>)}
            </select>
          </label>
          <label className="select-field select-field--compact">
            <span>{t('commits.time')}</span>
            <select value={timeFilter} onChange={(event) => setTimeFilter(event.target.value)} aria-label={t('commits.time')}>
              <option value="all">{t('commits.allTime')}</option>
              <option value="30">{t('commits.last30')}</option>
              <option value="90">{t('commits.last3Months')}</option>
              <option value="365">{t('commits.lastYear')}</option>
            </select>
          </label>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="commit-list panel">
          <div className="commit-list__header">
            <span>{t('commits.filtered', { count: filtered.length })}</span>
            <span>{t('commits.access')}</span>
          </div>
          {filtered.map((commit) => {
            const access = getCommitAccess(commit)
            const author = userById(commit.authorId)
            const branch = branches.find((item) => item.id === commit.branchId)
            return (
              <button
                type="button"
                key={commit.id}
                className="commit-row"
                onClick={() => { setSelectedCommitId(commit.id); setSelectedVersionFile('') }}
              >
                <span className="commit-row__date">
                  <strong>{formatDate(commit.committedAt, { month: 'short', day: 'numeric' })}</strong>
                  <small>{formatRelative(commit.committedAt)}</small>
                </span>
                <span className="commit-row__main">
                  <span className="commit-row__message">{commit.message}</span>
                  <span className="commit-row__meta">
                    <img src={author?.avatar} alt="" />
                    {author?.name}
                    <i>·</i>
                    <code>{commit.shortHash}</code>
                    <i>·</i>
                    <span><GitBranch size={12} />{branch?.name}</span>
                    <i>·</i>
                    <span>{t('commits.filesChanged', { count: commit.changedFiles.length })}</span>
                  </span>
                </span>
                <span className="commit-row__stats">
                  <span className="additions">+{commit.additions}</span>
                  <span className="deletions">−{commit.deletions}</span>
                  <span className="commit-row__version">{commit.version}</span>
                </span>
                <span className={`commit-row__access ${access.allowed ? 'commit-row__access--free' : 'commit-row__access--locked'}`}>
                  {access.allowed ? <LockOpen size={14} /> : <Lock size={14} />}
                  {access.allowed ? t('commits.freeAccess') : t('commits.subscriberOnly')}
                </span>
                <ArrowRight size={16} className="commit-row__arrow" />
              </button>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={<GitCommit size={25} />}
          title={t('commits.noCommits')}
          body={t('commits.noCommitsBody')}
        />
      )}
      <div className="commits-note"><ShieldCheck size={15} />{t('commits.historyBody')}</div>
    </div>
  )
}

function AboutPanel({ repository, plans, boundary }: { repository: Repository; plans: SubscriptionPlan[]; boundary: AccessBoundary }) {
  const { userById } = useAppStore()
  const { t, formatDate, formatNumber, formatCurrency } = useI18n()
  const publisher = userById(repository.publisherId)
  return (
    <div className="about-panel">
      <div className="about-hero panel">
        <div>
          <span className="kicker">{t('about.title')}</span>
          <h1>{t('about.repositoryOverview')}</h1>
          <p>{repository.description}</p>
        </div>
        <img src={repository.avatar} alt="" />
      </div>
      <div className="about-grid">
        <section className="panel about-card">
          <div className="about-card__heading"><Info size={19} /><h2>{t('about.description')}</h2></div>
          <p>{repository.description}</p>
          <div className="about-topics">
            {repository.topics.map((topic) => <span className="topic-chip" key={topic}>{topic}</span>)}
          </div>
        </section>
        <section className="panel about-card">
          <div className="about-card__heading"><Users size={19} /><h2>{t('about.publisher')}</h2></div>
          <Link to={`/publishers/${publisher?.username}`} className="about-publisher">
            <img src={publisher?.avatar} alt="" />
            <div>
              <strong>{publisher?.name}</strong>
              <span>@{publisher?.username}</span>
            </div>
            <ArrowRight size={16} />
          </Link>
          <p>{publisher?.bio}</p>
        </section>
        <section className="panel about-card">
          <div className="about-card__heading"><CalendarBlank size={19} /><h2>{t('about.dates')}</h2></div>
          <dl className="summary-list summary-list--compact">
            <div><dt>{t('about.created')}</dt><dd>{formatDate(repository.createdAt)}</dd></div>
            <div><dt>{t('about.updated')}</dt><dd>{formatDate(repository.updatedAt)}</dd></div>
            <div><dt>{t('about.published')}</dt><dd>{formatDate(repository.publishedAt)}</dd></div>
          </dl>
        </section>
        <section className="panel about-card">
          <div className="about-card__heading"><GitBranch size={19} /><h2>{t('about.defaultBranch')} & {t('about.license')}</h2></div>
          <dl className="summary-list summary-list--compact">
            <div><dt>{t('about.defaultBranch')}</dt><dd><code>{repository.defaultBranch}</code></dd></div>
            <div><dt>{t('about.license')}</dt><dd>{repository.license}</dd></div>
            <div><dt>{t('about.accessModel')}</dt><dd>{repository.accessModel === 'paid' ? t('common.paidPublication') : t('common.freePublication')}</dd></div>
            <div><dt>{t('about.visibility')}</dt><dd>{repository.visibility === 'private' ? t('common.private') : t('common.public')}</dd></div>
            <div><dt>{t('about.videoIntroduction')}</dt><dd><Badge variant="demo">{t('about.future')}</Badge></dd></div>
            <div><dt>{t('about.freeAccessThrough')}</dt><dd>{repository.accessModel === 'free' ? t('about.everythingFree') : boundary.iso ? formatDate(boundary.iso) : t('access.noBoundary')}</dd></div>
          </dl>
        </section>
      </div>
      <section className="panel about-stats">
        <div className="about-card__heading"><Users size={19} /><h2>{t('about.stats')}</h2></div>
        <div className="about-stats__grid">
          <div><span>{t('about.subscribers')}</span><strong>{formatNumber(repository.subscriberCount)}</strong></div>
          <div><span>{t('about.commits')}</span><strong>{formatNumber(repository.commitCount)}</strong></div>
          <div><span>{t('about.files')}</span><strong>{formatNumber(repository.fileCount)}</strong></div>
          <div><span>{t('about.views')}</span><strong>{formatNumber(repository.stats.views)}</strong></div>
          <div><span>{t('about.readers')}</span><strong>{formatNumber(repository.stats.readers)}</strong></div>
          <div><span>{t('about.averageCompletion')}</span><strong>{formatPercent(repository.stats.completionRate)}</strong></div>
        </div>
        <p className="about-stats__note">{t('about.statsNote')}</p>
      </section>
      <div className="about-plans">
        {plans.map((plan) => (
          <div className="about-plan panel" key={plan.id}>
            <span>{plan.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</span>
            <strong>{formatCurrency(plan.price, plan.currency)} <span>{plan.billingCycle === 'yearly' ? t('common.perYear') : t('common.perMonth')}</span></strong>
            <p>{plan.description}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
