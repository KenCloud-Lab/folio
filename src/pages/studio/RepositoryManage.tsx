import { useMemo, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  CalendarBlank,
  ChartLineUp,
  CheckCircle,
  Circle,
  Eye,
  FileText,
  Folder,
  GitBranch,
  GitCommit,
  Info,
  Lock,
  Sparkle,
  Users,
  Warning,
} from '@phosphor-icons/react'
import { useAppStore } from '../../store/AppStore'
import { useI18n } from '../../i18n'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  ProgressBar,
  useToast,
} from '../../components/ui'
import { BarChart, LineChart } from '../../components/Charts'
import { MarkdownContent } from '../../components/Markdown'
import { AccessPricingPanel } from './AccessPricing'
import { RepositorySubscribers } from './Subscribers'
import { isWithinFreeWindow, resolveAccessBoundary } from '../../lib/access'
import { excerptFromMarkdown, formatBytes, formatPercent } from '../../lib/text'
import type { Repository } from '../../mock/types'

const tabs = [
  { key: 'overview', labelKey: 'studio.manage.tabOverview' },
  { key: 'content', labelKey: 'studio.manage.tabContent' },
  { key: 'access', labelKey: 'studio.manage.tabAccess' },
  { key: 'subscribers', labelKey: 'studio.manage.tabSubscribers' },
  { key: 'analytics', labelKey: 'studio.manage.tabAnalytics' },
]

export function StudioRepositoryPage() {
  const { slug = '', tab = 'overview' } = useParams()
  const { repositoryBySlug, currentUser, userById, branchesForRepository, policyForRepository, plansForRepository } = useAppStore()
  const { t, formatDate, formatNumber } = useI18n()
  const repository = repositoryBySlug(slug)
  const activeTab = tabs.some((item) => item.key === tab) ? tab : 'overview'
  const branches = repository ? branchesForRepository(repository.id) : []
  const policy = repository ? policyForRepository(repository.id) : undefined
  const plans = repository ? plansForRepository(repository.id) : []

  if (!repository || repository.publisherId !== currentUser.id) {
    return (
      <div className="page-stack">
        <EmptyState
          icon={<Lock size={26} />}
          title={t('studio.manage.repoNotFound')}
          body={t('studio.manage.repoNotFoundBody')}
          action={<Link to="/studio/repositories" className="button button--secondary">{t('studio.manage.backToRepositories')}</Link>}
        />
      </div>
    )
  }

  const latestAuthor = repository ? userById(repository.latestCommit.authorId)?.name ?? currentUser.name : currentUser.name

  return (
    <div className="page-stack studio-page studio-repo-manage">
      <div className="manage-breadcrumb">
        <Link to="/studio/repositories"><ArrowLeft size={14} />{t('studio.manage.backToRepositories')}</Link>
      </div>
      <header className="manage-header panel">
        <div className="manage-header__identity">
          <img src={repository.avatar} alt="" className="manage-header__avatar" />
          <div>
            <div className="manage-header__eyebrow">
              <Badge variant={repository.visibility === 'private' ? 'private' : 'outline'}>
                {repository.visibility === 'private' ? t('common.private') : t('common.public')}
              </Badge>
              <span className={`status-pill status-pill--${repository.status}`}><i />{t(`common.${repository.status}`)}</span>
              <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
                {repository.accessModel === 'paid' ? t('common.paidAccess') : t('common.freeAccess')}
              </Badge>
            </div>
            <h1>{repository.name}</h1>
            <p>{repository.fullName} · {t('reader.updated', { date: formatDate(repository.updatedAt) })}</p>
          </div>
        </div>
        <div className="manage-header__actions">
          <Link to={`/preview/${repository.slug}?identity=visitor`} className="button button--secondary button--sm">
            <Eye size={15} />{t('studio.manage.preview')}
          </Link>
          <Link to={`/r/${repository.slug}`} className="button button--ghost button--sm">
            <ArrowSquareOut size={15} />{t('studio.manage.viewPublic')}
          </Link>
        </div>
      </header>

      <div className="manage-stats-strip">
        <div><span>{t('studio.repoOverview.subscribers')}</span><strong>{formatNumber(repository.subscriberCount)}</strong></div>
        <div><span>{t('studio.repoOverview.views')}</span><strong>{formatNumber(repository.stats.views)}</strong></div>
        <div><span>{t('studio.repoOverview.completion')}</span><strong>{formatPercent(repository.stats.completionRate)}</strong></div>
        <div><span>{t('studio.repoOverview.latestCommit')}</span><strong><code>{repository.latestCommit.shortHash}</code></strong></div>
        <div><span>{t('studio.repoOverview.publishedDate')}</span><strong>{formatDate(repository.publishedAt)}</strong></div>
        <div><span>{t('studio.repoOverview.plans')}</span><strong>{repository.accessModel === 'paid' ? plans.filter((plan) => plan.isActive).length : t('studio.repoOverview.openAccess')}</strong></div>
      </div>

      <nav className="manage-tabs" aria-label={repository.name}>
        {tabs.map((item) => (
          <NavLink
            key={item.key}
            to={item.key === 'overview' ? `/studio/repositories/${repository.slug}` : `/studio/repositories/${repository.slug}/${item.key}`}
            end
            className={({ isActive }) => `manage-tab ${isActive || (item.key === activeTab) ? 'manage-tab--active' : ''}`}
          >
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>

      {activeTab === 'overview' ? (
        <RepositoryOverview repository={repository} latestAuthor={latestAuthor} />
      ) : null}
      {activeTab === 'content' ? <RepositoryContent repository={repository} /> : null}
      {activeTab === 'access' ? <AccessPricingPanel repository={repository} embedded /> : null}
      {activeTab === 'subscribers' ? (
        <RepositorySubscribers repositoryId={repository.id} repositoryName={repository.name} />
      ) : null}
      {activeTab === 'analytics' ? <RepositoryAnalytics repository={repository} /> : null}
    </div>
  )
}

function RepositoryOverview({ repository, latestAuthor }: { repository: Repository; latestAuthor: string }) {
  const {
    db,
    policyForRepository,
    branchesForRepository,
    commitsForRepository,
    userById,
    plansForRepository,
  } = useAppStore()
  const { t, formatDate, formatRelative, formatNumber, formatCurrency } = useI18n()
  const policy = policyForRepository(repository.id)
  const branches = branchesForRepository(repository.id)
  const commits = commitsForRepository(repository.id)
  const plans = plansForRepository(repository.id)
  const boundary = resolveAccessBoundary(repository, policy, commits)
  const freeCommits = commits.filter((commit) => isWithinFreeWindow(commit.committedAt, boundary))
  const lockedCommits = commits.length - freeCommits.length
  const subscribers = db.subscriptions
    .filter((subscription) => subscription.repositoryId === repository.id)
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
    .slice(0, 4)
  return (
    <div className="repo-manage-grid">
      <div className="repo-manage-main">
        <section className="panel studio-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('studio.repoOverview.repositoryDetails')}</span>
              <h2>{t('studio.repoOverview.information')}</h2>
            </div>
            <Badge variant="neutral">{t('common.demoData')}</Badge>
          </div>
          <p className="repo-description">{repository.description}</p>
          <dl className="overview-info-grid">
            <div><dt>{t('studio.repoOverview.publishedDate')}</dt><dd>{formatDate(repository.publishedAt)}</dd></div>
            <div><dt>{t('studio.repoOverview.updatedDate')}</dt><dd>{formatDate(repository.updatedAt)}</dd></div>
            <div><dt>{t('about.defaultBranch')}</dt><dd><code>{repository.defaultBranch}</code></dd></div>
            <div><dt>{t('about.license')}</dt><dd>{repository.license}</dd></div>
            <div><dt>{t('studio.repoOverview.visibility')}</dt><dd>{repository.visibility === 'private' ? t('common.private') : t('common.public')}</dd></div>
            <div><dt>{t('studio.repoOverview.accessModel')}</dt><dd>{repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}</dd></div>
          </dl>
          <div className="repo-commit-callout">
            <GitCommit size={17} />
            <div>
              <span>{t('studio.repoOverview.latestCommit')}</span>
              <strong>{repository.latestCommit.message}</strong>
              <small>{repository.latestCommit.shortHash} · {latestAuthor} · {formatRelative(repository.latestCommit.committedAt)}</small>
            </div>
          </div>
          <div className="studio-card__actions">
            <Link to={`/studio/repositories/${repository.slug}/content`} className="button button--secondary button--sm">{t('studio.repoOverview.manageContent')} <ArrowRight size={14} /></Link>
            <Link to={`/studio/repositories/${repository.slug}/access`} className="button button--ghost button--sm">{t('studio.repoOverview.editAccess')} <ArrowRight size={14} /></Link>
          </div>
        </section>

        <section className="panel studio-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('studio.overviewSubtitle')}</span>
              <h2>{t('studio.repoOverview.quickStats')}</h2>
            </div>
          </div>
          <div className="overview-stat-grid">
            <div className="overview-stat"><Eye size={17} /><span>{t('studio.repoOverview.views')}</span><strong>{formatNumber(repository.stats.views)}</strong></div>
            <div className="overview-stat"><Users size={17} /><span>{t('studio.repoOverview.readers')}</span><strong>{formatNumber(repository.stats.readers)}</strong></div>
            <div className="overview-stat"><CheckCircle size={17} /><span>{t('studio.repoOverview.completion')}</span><strong>{formatPercent(repository.stats.completionRate)}</strong></div>
            <div className="overview-stat"><Users size={17} /><span>{t('studio.repoOverview.subscribers')}</span><strong>{formatNumber(repository.subscriberCount)}</strong></div>
          </div>
          <div className="overview-progress">
            <div className="overview-progress__top"><span>{t('studio.repoOverview.reading')}</span><span>{t('studio.repoOverview.completion')}</span></div>
            <ProgressBar value={repository.stats.completionRate} label={t('studio.repoOverview.completion')} />
            <div className="overview-progress__legend"><span>{formatNumber(repository.stats.readers)} {t('common.readers')}</span><span>{formatPercent(repository.stats.completionRate)}</span></div>
          </div>
        </section>

        <section className="panel studio-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('access.freeAccess')}</span>
              <h2>{t('studio.repoOverview.accessSummary')}</h2>
            </div>
            <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
              {repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}
            </Badge>
          </div>
          {repository.visibility === 'private' ? <p className="access-summary-private"><Lock size={15} />{t('studio.repoOverview.privateNotice')}</p> : null}
          <div className="boundary-summary boundary-summary--overview">
            <div className="boundary-summary__main">
              <span>{repository.accessModel === 'free' ? t('access.freeRepository') : t('access.freeThrough')}</span>
              <strong>
                {repository.accessModel === 'free'
                  ? t('access.allContentFree')
                  : boundary.iso
                    ? formatDate(boundary.iso, { dateStyle: 'long' })
                    : t('access.noBoundary')}
              </strong>
            </div>
            <div className="boundary-summary__counts">
              <div>
                <span className="boundary-dot boundary-dot--free" />
                <div><strong>{formatNumber(freeCommits.length)}</strong><small>{t('access.freeCommits')}</small></div>
              </div>
              <div>
                <span className="boundary-dot boundary-dot--paid" />
                <div><strong>{formatNumber(lockedCommits)}</strong><small>{t('access.lockedCommits')}</small></div>
              </div>
            </div>
          </div>
          <div className="access-summary-rows">
            <div className="access-rule-summary">
              <span>{t('access.readmeAlwaysFreeRow')}</span>
              <small>{t('access.alwaysFree')}</small>
            </div>
            <div className="access-rule-summary">
              <span>{t('access.commitMetadata')}</span>
              <small>{t('access.alwaysVisible')}</small>
            </div>
            <div className="access-rule-summary">
              <span>{t('access.lockedCommits')}</span>
              <small>{lockedCommits ? t('access.subscribersOnly') : t('access.none')}</small>
            </div>
          </div>
          <Link to={`/studio/repositories/${repository.slug}/access`} className="button button--secondary button--sm">{t('studio.repoOverview.editAccess')} <ArrowRight size={14} /></Link>
        </section>
      </div>

      <aside className="repo-manage-aside">
        <section className="panel studio-card">
          <div className="studio-card-head">
            <div><span className="kicker">{t('studio.repoOverview.pricing')}</span><h2>{t('studio.repoOverview.plans')}</h2></div>
          </div>
          {plans.filter((plan) => plan.isActive).length ? (
            <div className="side-plan-list">
              {plans.filter((plan) => plan.isActive).map((plan) => (
                <div className="side-plan" key={plan.id}>
                  <div><span>{plan.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</span><Badge variant="success">{t('common.active')}</Badge></div>
                  <strong>{formatCurrency(plan.price, plan.currency)}<small>{plan.billingCycle === 'monthly' ? t('common.perMonth') : t('common.perYear')}</small></strong>
                  <p>{plan.description}</p>
                </div>
              ))}
            </div>
          ) : <p className="muted-copy">{t('studio.repoOverview.noPricing')}</p>}
        </section>

        <section className="panel studio-card">
          <div className="studio-card-head">
            <div><span className="kicker">{t('studio.recent')}</span><h2>{t('studio.repoOverview.recentSubscribers')}</h2></div>
            <Link to={`/studio/repositories/${repository.slug}/subscribers`}>{t('common.viewAll')} <ArrowRight size={13} /></Link>
          </div>
          {subscribers.length ? (
            <div className="side-subscriber-list">
              {subscribers.map((subscription) => {
                const user = userById(subscription.userId)
                const plan = db.plans.find((item) => item.id === subscription.planId)
                return (
                  <div className="side-subscriber" key={subscription.id}>
                    <img src={user?.avatar} alt="" />
                    <div><strong>{user?.name}</strong><span>{plan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')} · {formatRelative(subscription.startedAt)}</span></div>
                    <Badge variant={subscription.status === 'active' ? 'success' : subscription.status === 'cancelled' ? 'warning' : 'danger'}>{t(`common.${subscription.status}`)}</Badge>
                  </div>
                )
              })}
            </div>
          ) : <p className="muted-copy">{t('studio.repoOverview.noSubscriberData')}</p>}
        </section>

        <section className="panel studio-card">
          <div className="studio-card-head">
            <div><span className="kicker">{t('reader.latestCommit')}</span><h2>{t('studio.repoOverview.latestVersion')}</h2></div>
          </div>
          <div className="latest-version">
            <code>{repository.latestCommit.shortHash}</code>
            <p>{repository.latestCommit.message}</p>
            <span>{formatDate(repository.latestCommit.committedAt)}</span>
            <div className="latest-version__branches">
              {branches.map((branch) => <Badge key={branch.id} variant={branch.isDefault ? 'accent' : 'neutral'}>{branch.name}</Badge>)}
            </div>
          </div>
        </section>
      </aside>
    </div>
  )
}

function RepositoryContent({ repository }: { repository: Repository }) {
  const { branchesForRepository, filesForRepository, commitsForRepository, userById, moveCommitDate } = useAppStore()
  const { t, formatDate, formatRelative } = useI18n()
  const { toast } = useToast()
  const branches = branchesForRepository(repository.id)
  const files = filesForRepository(repository.id)
  const commits = commitsForRepository(repository.id).sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))
  const [readmeOpen, setReadmeOpen] = useState(false)
  const [demoCommitId, setDemoCommitId] = useState(commits[0]?.id ?? '')
  const [activeBranch, setActiveBranch] = useState(branches.find((branch) => branch.isDefault)?.id ?? branches[0]?.id ?? '')
  const branchFiles = files.filter((file) => file.branchId === activeBranch)
  const latest = commits[0]
  const demoCommit = commits.find((commit) => commit.id === demoCommitId)

  const applyTimeTravel = () => {
    if (!demoCommit) return
    moveCommitDate(demoCommit.id, 120)
    toast(t('studio.content.commitMoved'), 'success')
  }

  return (
    <div className="content-management">
      <div className="readonly-banner">
        <Lock size={17} />
        <div>
          <strong>{t('studio.content.readOnly')}</strong>
          <p>{t('studio.content.readOnlyBody')}</p>
        </div>
        <Badge variant="demo">{t('common.demo')}</Badge>
      </div>

      <div className="content-management__grid">
        <div className="content-management__main">
          <section className="panel studio-card">
            <div className="studio-card-head">
              <div><span className="kicker">{t('studio.content.readme')}</span><h2>{t('studio.content.readmeTitle')}</h2></div>
              <button type="button" className="button button--secondary button--sm" onClick={() => setReadmeOpen((open) => !open)}>
                <FileText size={15} />{readmeOpen ? t('studio.content.hideReadme') : t('studio.content.previewReadme')}
              </button>
            </div>
            {readmeOpen ? (
              <div className="studio-readme-preview">
                <MarkdownContent markdown={repository.readme} compact />
              </div>
            ) : (
              <p className="studio-content-excerpt">{excerptFromMarkdown(repository.readme, 340)}</p>
            )}
          </section>

          <section className="panel studio-card">
            <div className="studio-card-head">
              <div><span className="kicker">{t('studio.content.files')}</span><h2>{t('studio.content.filesTitle')}</h2></div>
              <label className="select-field select-field--compact">
                <span>{t('studio.content.branch')}</span>
                <select value={activeBranch} onChange={(event) => setActiveBranch(event.target.value)}>
                  {branches.map((branch) => <option value={branch.id} key={branch.id}>{branch.name}</option>)}
                </select>
              </label>
            </div>
            <div className="content-file-list">
              {branchFiles.filter((file) => file.type === 'file').map((file) => (
                <div className="content-file-row" key={file.id}>
                  <span><FileText size={15} />{file.path}</span>
                  <small>{formatBytes(file.size)}</small>
                  <small>{formatDate(file.updatedAt, { month: 'short', day: 'numeric' })}</small>
                  {file.accessLevel === 'free' ? <Badge variant="free">{t('common.free')}</Badge> : <Badge variant="paid">{t('common.paid')}</Badge>}
                </div>
              ))}
            </div>
            <div className="content-file-footer">{t('studio.content.fileCount', { count: branchFiles.filter((file) => file.type === 'file').length })}</div>
          </section>

          <section className="panel studio-card">
            <div className="studio-card-head">
              <div><span className="kicker">{t('studio.content.history')}</span><h2>{t('studio.content.commits')}</h2></div>
              <span className="studio-content-count">{t('studio.content.commitCount', { count: commits.length })}</span>
            </div>
            <div className="content-commit-list">
              {commits.slice(0, 8).map((commit) => {
                const author = userById(commit.authorId)
                return (
                  <div className="content-commit-row" key={commit.id}>
                    <GitCommit size={15} />
                    <div>
                      <strong>{commit.message}</strong>
                      <span>{author?.name} · {formatRelative(commit.committedAt)} · {commit.shortHash}</span>
                    </div>
                    <span className="content-commit-row__stat">+{commit.additions} / −{commit.deletions}</span>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="content-management__aside">
          <section className="panel studio-card">
            <div className="studio-card-head"><div><span className="kicker">{t('studio.content.publishedState')}</span><h2>{t('studio.content.lastPublished')}</h2></div></div>
            <div className="published-version">
              <span className="published-version__icon"><GitCommit size={19} /></span>
              <strong>{repository.latestCommit.message}</strong>
              <code>{latest?.shortHash}</code>
              <span>{t('studio.content.currentVersion')} · {latest?.version}</span>
              <p>{t('studio.content.noGit')}</p>
            </div>
          </section>

          <section className="panel studio-card">
            <div className="studio-card-head"><div><span className="kicker">{t('studio.content.branches')}</span><h2>{t('studio.content.activeBranches')}</h2></div></div>
            <div className="branch-inventory">
              {branches.map((branch) => (
                <div className="branch-inventory__row" key={branch.id}>
                  <GitBranch size={15} />
                  <span>{branch.name}</span>
                  {branch.isDefault ? <Badge variant="neutral">{t('studio.content.default')}</Badge> : null}
                  <small>{formatRelative(branch.updatedAt)}</small>
                </div>
              ))}
            </div>
          </section>

          <section className="panel studio-card demo-tool-card">
            <div className="studio-card-head"><div><span className="kicker">{t('common.demo')}</span><h2>{t('studio.content.timeTravel')}</h2></div><Sparkle size={19} /></div>
            <p>{t('studio.content.timeTravelBody')}</p>
            <label className="form-field">
              <span>{t('studio.content.chooseCommit')}</span>
              <select value={demoCommitId} onChange={(event) => setDemoCommitId(event.target.value)}>
                {commits.map((commit) => (
                  <option key={commit.id} value={commit.id}>{commit.message.slice(0, 48)} · {formatDate(commit.committedAt, { month: 'short', day: 'numeric' })}</option>
                ))}
              </select>
            </label>
            <div className="demo-tool-card__actions">
              <Button variant="secondary" size="sm" onClick={applyTimeTravel} disabled={!demoCommit}>
                <CalendarBlank size={15} />{t('studio.content.makeOlder')}
              </Button>
              {demoCommit ? <small>{t('studio.content.commitDate', { date: formatDate(demoCommit.committedAt) })}</small> : null}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

function RepositoryAnalytics({ repository }: { repository: Repository }) {
  const { commitsForRepository, branchesForRepository } = useAppStore()
  const { t, formatNumber, formatDate } = useI18n()
  const commits = commitsForRepository(repository.id)
  const branches = branchesForRepository(repository.id)
  const weeklyReads = repository.stats.weeklyReads.map((value, index) => ({
    label: t('chart.week', { date: formatDate(new Date(Date.now() - (7 - index) * 7 * 86_400_000), { month: 'short', day: 'numeric' }) }),
    value,
  }))
  const subscribers = repository.subscriberCount
  const conversion = repository.stats.readers > 0 ? subscribers / repository.stats.readers : 0
  const branchCounts = branches.map((branch) => ({
    branch,
    count: commits.filter((commit) => commit.branchId === branch.id).length,
  }))
  const maxBranch = Math.max(1, ...branchCounts.map((item) => item.count))
  return (
    <div className="analytics-panel">
      <div className="analytics-head">
        <div>
          <h2>{t('studio.repoAnalytics.title')}</h2>
          <p>{t('studio.repoAnalytics.subtitle')}</p>
        </div>
        <Badge variant="demo">{t('studio.repoAnalytics.demoNote')}</Badge>
      </div>
      <div className="analytics-metric-grid">
        <div className="analytics-metric panel"><span>{t('studio.repoAnalytics.views')}</span><strong>{formatNumber(repository.stats.views)}</strong></div>
        <div className="analytics-metric panel"><span>{t('studio.repoAnalytics.uniqueReaders')}</span><strong>{formatNumber(repository.stats.readers)}</strong></div>
        <div className="analytics-metric panel"><span>{t('studio.repoAnalytics.completion')}</span><strong>{formatPercent(repository.stats.completionRate)}</strong></div>
        <div className="analytics-metric panel"><span>{t('studio.repoAnalytics.subscribers')}</span><strong>{formatNumber(subscribers)}</strong></div>
      </div>
      <div className="analytics-grid">
        <section className="panel studio-card analytics-chart-card">
          <div className="studio-card-head">
            <div><span className="kicker">{t('studio.last8Weeks')}</span><h2>{t('studio.repoAnalytics.weeklyReads')}</h2></div>
            <Badge variant="neutral">{t('studio.repoAnalytics.thisWeek')} · {formatNumber(repository.stats.weeklyReads[repository.stats.weeklyReads.length - 1])}</Badge>
          </div>
          <BarChart points={weeklyReads} ariaLabel={t('studio.repoAnalytics.weeklyReads')} valueFormatter={(value) => formatNumber(value)} />
        </section>
        <section className="panel studio-card">
          <div className="studio-card-head"><div><span className="kicker">{t('studio.conversion')}</span><h2>{t('studio.repoAnalytics.subscriberFunnel')}</h2></div></div>
          <div className="funnel">
            <div className="funnel-row"><span>{t('studio.repoAnalytics.funnelVisitor')}</span><strong>{formatNumber(repository.stats.views)}</strong><ProgressBar value={1} /></div>
            <div className="funnel-row"><span>{t('studio.repoAnalytics.funnelReader')}</span><strong>{formatNumber(repository.stats.readers)}</strong><ProgressBar value={repository.stats.views ? repository.stats.readers / repository.stats.views : 0} /></div>
            <div className="funnel-row"><span>{t('studio.repoAnalytics.funnelSubscriber')}</span><strong>{formatNumber(subscribers)}</strong><ProgressBar value={conversion} /></div>
          </div>
          <div className="analytics-conversion"><span>{t('studio.repoAnalytics.conversion')}</span><strong>{formatPercent(conversion, 1)}</strong></div>
        </section>
        <section className="panel studio-card">
          <div className="studio-card-head"><div><span className="kicker">{t('studio.repoAnalytics.branchActivity')}</span><h2>{t('studio.repoAnalytics.commitActivity')}</h2></div></div>
          <div className="branch-activity">
            {branchCounts.map(({ branch, count }) => (
              <div className="branch-activity__row" key={branch.id}>
                <div><GitBranch size={14} /><span>{branch.name}</span>{branch.isDefault ? <Badge variant="neutral">{t('common.default')}</Badge> : null}</div>
                <div className="branch-activity__bar"><span style={{ width: `${(count / maxBranch) * 100}%` }} /></div>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
          <div className="analytics-footnote"><Info size={14} />{t('studio.repoAnalytics.lastUpdated', { date: formatDate(repository.updatedAt) })}</div>
        </section>
      </div>
    </div>
  )
}
