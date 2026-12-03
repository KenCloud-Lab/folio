import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  ChartLineUp,
  CurrencyCircleDollar,
  Eye,
  GitCommit,
  Percent,
  Stack,
  TrendUp,
  Users,
} from '@phosphor-icons/react'
import { useAppStore } from '../../store/AppStore'
import { useI18n } from '../../i18n'
import { Badge, PageHeader, ProgressBar, buttonStyles } from '../../components/ui'
import { BarChart, LineChart } from '../../components/Charts'
import { monthKey, formatPercent } from '../../lib/text'
import { subscriptionGrantsAccess } from '../../lib/access'

export function StudioOverviewPage() {
  const { db, currentUser, repositoriesOwnedByCurrentUser, userById } = useAppStore()
  const { t, formatCurrency, formatDate, formatNumber, formatRelative, intlLocale } = useI18n()
  const ownedRepos = repositoriesOwnedByCurrentUser
  const publishedRepos = ownedRepos.filter((repository) => repository.status === 'published')
  const ownedIds = new Set(ownedRepos.map((repository) => repository.id))
  const commission = db.paymentSettings.commissionRate
  const paidOrders = db.orders
    .filter((order) => order.status === 'paid' && ownedIds.has(order.repositoryId))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const creatorSubscriptions = db.subscriptions
    .filter((subscription) => ownedIds.has(subscription.repositoryId))
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
  const validSubscriptions = creatorSubscriptions.filter((subscription) => subscriptionGrantsAccess(subscription))
  const paidSubscribers = new Set(
    creatorSubscriptions
      .filter((subscription) => subscription.status === 'active' && subscriptionGrantsAccess(subscription))
      .map((subscription) => subscription.userId),
  ).size
  const gross = paidOrders.reduce((sum, order) => sum + order.amount, 0)
  const earnings = gross * (1 - commission)
  const mrr = validSubscriptions.reduce((sum, subscription) => {
    if (subscription.status !== 'active') return sum
    const plan = db.plans.find((item) => item.id === subscription.planId)
    if (!plan) return sum
    return sum + (plan.billingCycle === 'yearly' ? plan.price / 12 : plan.price)
  }, 0)
  const totalSubscribers = ownedRepos.reduce((sum, repository) => sum + repository.subscriberCount, 0)

  const subscriberGrowth = useMemo(() => {
    const points = []
    const now = new Date()
    for (let index = 7; index >= 0; index -= 1) {
      const end = new Date(now)
      end.setDate(end.getDate() - index * 7)
      end.setHours(23, 59, 59, 999)
      const value = creatorSubscriptions.filter((subscription) => Date.parse(subscription.startedAt) <= end.getTime()).length
      points.push({
        label: formatDate(end, { month: 'short', day: 'numeric' }),
        value,
      })
    }
    return points
  }, [creatorSubscriptions, formatDate])

  const revenueMonths = useMemo(() => {
    const points = []
    const now = new Date()
    for (let index = 5; index >= 0; index -= 1) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - index, 1)
      const key = monthKey(monthDate.toISOString())
      const monthOrders = paidOrders.filter((order) => monthKey(order.createdAt) === key)
      const monthGross = monthOrders.reduce((sum, order) => sum + order.amount, 0)
      points.push({
        label: new Intl.DateTimeFormat(intlLocale, { month: 'short' }).format(monthDate),
        value: Math.round(monthGross * (1 - commission)),
        secondaryValue: monthGross,
      })
    }
    return points
  }, [paidOrders, commission, intlLocale])

  const recentSubscriptions = creatorSubscriptions.slice(0, 5)
  const recentUpdates = [...ownedRepos].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 4)
  const recentActivity = useMemo(() => {
    const activities = creatorSubscriptions.slice(0, 6).map((subscription) => ({
      id: `sub-${subscription.id}`,
      type: 'subscriber' as const,
      userId: subscription.userId,
      repositoryId: subscription.repositoryId,
      date: subscription.startedAt,
      amount: subscription.amount,
      status: subscription.status,
    }))
    const commitActivities = ownedRepos.map((repository) => ({
      id: `commit-${repository.id}`,
      type: 'commit' as const,
      userId: repository.latestCommit.authorId,
      repositoryId: repository.id,
      date: repository.latestCommit.committedAt,
      message: repository.latestCommit.message,
    }))
    return [...activities, ...commitActivities].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 6)
  }, [creatorSubscriptions, ownedRepos])

  const currentMonthOrders = paidOrders.filter((order) => {
    const date = new Date(order.createdAt)
    const now = new Date()
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  })
  const currentMonthGross = currentMonthOrders.reduce((sum, order) => sum + order.amount, 0)

  return (
    <div className="page-stack studio-page studio-overview">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><ChartLineUp size={14} />{t('studio.dashboard')}</span>}
        title={t('studio.welcome', { name: currentUser.name.split(' ')[0] })}
        subtitle={t('studio.overviewSubtitle')}
        actions={
          <div className="page-header__action-row">
            <Link to="/studio/repositories" className={buttonStyles('secondary', 'sm')}>
              {t('studio.manageRepositories')} <ArrowRight size={15} />
            </Link>
            <Link to="/studio/earnings" className={buttonStyles('primary', 'sm')}>
              {t('nav.earnings')} <ArrowUpRight size={15} />
            </Link>
          </div>
        }
      />

      <div className="studio-metric-grid">
        <div className="metric-card panel">
          <div className="metric-card__top">
            <span>{t('studio.publishedRepositories')}</span>
            <span className="metric-card__icon"><Stack size={18} /></span>
          </div>
          <strong>{publishedRepos.length}</strong>
          <div className="metric-card__foot">
            <Link to="/studio/repositories">{t('studio.viewAllRepositories')} <ArrowRight size={13} /></Link>
          </div>
        </div>
        <div className="metric-card panel">
          <div className="metric-card__top">
            <span>{t('studio.totalSubscribers')}</span>
            <span className="metric-card__icon"><Users size={18} /></span>
          </div>
          <strong>{formatNumber(totalSubscribers)}</strong>
          <div className="metric-card__foot">
            <span className="metric-trend"><TrendUp size={13} />{t('studio.validSubscriptions')}</span>
          </div>
        </div>
        <div className="metric-card panel">
          <div className="metric-card__top">
            <span>{t('studio.paidSubscribers')}</span>
            <span className="metric-card__icon"><Percent size={18} /></span>
          </div>
          <strong>{formatNumber(paidSubscribers)}</strong>
          <div className="metric-card__foot">
            <span className="metric-trend"><TrendUp size={13} />{t('studio.uniqueSubscribers')}</span>
          </div>
        </div>
        <div className="metric-card panel">
          <div className="metric-card__top">
            <span>{t('studio.mrr')}</span>
            <span className="metric-card__icon"><CurrencyCircleDollar size={18} /></span>
          </div>
          <strong>{formatCurrency(mrr, db.paymentSettings.currency)}</strong>
          <div className="metric-card__foot">
            <span>{t('studio.mrrNote')}</span>
          </div>
        </div>
        <div className="metric-card metric-card--accent panel">
          <div className="metric-card__top">
            <span>{t('studio.totalEarnings')}</span>
            <span className="metric-card__icon"><Eye size={18} /></span>
          </div>
          <strong>{formatCurrency(earnings, db.paymentSettings.currency)}</strong>
          <div className="metric-card__foot">
            <Link to="/studio/earnings">{t('studio.revenueNote')} <ArrowRight size={13} /></Link>
          </div>
        </div>
      </div>

      <div className="studio-chart-grid">
        <section className="panel studio-chart-card">
          <div className="studio-chart-card__head">
            <div>
              <span className="kicker">{t('studio.last8Weeks')}</span>
              <h2>{t('studio.subscriberGrowth')}</h2>
            </div>
            <div className="studio-chart-card__figure">
              <strong>{formatNumber(creatorSubscriptions.length)}</strong>
              <span>{t('studio.allTime')}</span>
            </div>
          </div>
          <LineChart points={subscriberGrowth} ariaLabel={t('studio.chartAria')} valueFormatter={(value) => formatNumber(Math.round(value))} />
          <div className="studio-chart-card__foot">
            <span>{t('studio.subscriberDelta', { count: creatorSubscriptions.filter((subscription) => Date.parse(subscription.startedAt) > Date.now() - 30 * 86_400_000).length })}</span>
            <span>{t('studio.demoMetrics')}</span>
          </div>
        </section>
        <section className="panel studio-chart-card">
          <div className="studio-chart-card__head">
            <div>
              <span className="kicker">{t('studio.last6Months')}</span>
              <h2>{t('studio.revenue')}</h2>
            </div>
            <div className="studio-chart-card__figure">
              <strong>{formatCurrency(currentMonthGross * (1 - commission), db.paymentSettings.currency)}</strong>
              <span>{t('studio.thisMonth')}</span>
            </div>
          </div>
          <BarChart
            points={revenueMonths}
            ariaLabel={t('studio.revenueAria')}
            primaryLabel={t('earnings.grossLabel')}
            secondaryLabel={t('earnings.netLabel')}
            showSecondary
            valueFormatter={(value) => formatCurrency(value, db.paymentSettings.currency)}
          />
          <div className="studio-chart-card__foot">
            <span>{t('earnings.commissionNote', { rate: Math.round(commission * 100) })}</span>
            <Link to="/studio/earnings">{t('studio.viewDetails')} <ArrowRight size={13} /></Link>
          </div>
        </section>
      </div>

      <div className="studio-columns">
        <section className="panel studio-list-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('studio.recent')}</span>
              <h2>{t('studio.recentUpdates')}</h2>
            </div>
            <Link to="/studio/repositories">{t('common.viewAll')} <ArrowRight size={13} /></Link>
          </div>
          {recentUpdates.length ? (
            <div className="recent-update-list">
              {recentUpdates.map((repository) => (
                <Link key={repository.id} to={`/studio/repositories/${repository.slug}`} className="recent-update">
                  <img src={repository.avatar} alt="" />
                  <div>
                    <strong>{repository.name}</strong>
                    <span><GitCommit size={13} />{repository.latestCommit.message}</span>
                  </div>
                  <span className="recent-update__date">{formatRelative(repository.updatedAt)}</span>
                  <ArrowRight size={14} />
                </Link>
              ))}
            </div>
          ) : <p className="muted-copy">{t('studio.recentActivityEmpty')}</p>}
        </section>
        <section className="panel studio-list-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('studio.recent')}</span>
              <h2>{t('studio.recentSubscribers')}</h2>
            </div>
            <Link to="/studio/subscribers">{t('common.viewAll')} <ArrowRight size={13} /></Link>
          </div>
          {recentSubscriptions.length ? (
            <div className="subscriber-mini-list">
              {recentSubscriptions.map((subscription) => {
                const user = userById(subscription.userId)
                const repository = ownedRepos.find((repo) => repo.id === subscription.repositoryId)
                const plan = db.plans.find((item) => item.id === subscription.planId)
                return (
                  <div className="subscriber-mini" key={subscription.id}>
                    <img src={user?.avatar} alt="" />
                    <div>
                      <strong>{user?.name}</strong>
                      <span>{repository?.name} · {plan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</span>
                    </div>
                    <span className="subscriber-mini__date">{formatDate(subscription.startedAt, { month: 'short', day: 'numeric' })}</span>
                    <Badge variant={subscription.status === 'active' ? 'success' : subscription.status === 'cancelled' ? 'warning' : 'danger'}>
                      {t(`common.${subscription.status}`)}
                    </Badge>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="empty-inline">
              <Users size={22} />
              <strong>{t('studio.noSubscribers')}</strong>
              <p>{t('studio.noSubscribersBody')}</p>
            </div>
          )}
        </section>
      </div>

      <div className="studio-columns studio-columns--three">
        <section className="panel studio-activity-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('studio.recentActivity')}</span>
              <h2>{t('studio.recentActivity')}</h2>
            </div>
          </div>
          <div className="activity-list">
            {recentActivity.map((activity) => (
              <div className="activity-item" key={activity.id}>
                <span className="activity-item__dot" />
                <div>
                  <p>
                    {activity.type === 'subscriber'
                      ? `${userById(activity.userId)?.name} · ${ownedRepos.find((repo) => repo.id === activity.repositoryId)?.name}`
                      : `${ownedRepos.find((repo) => repo.id === activity.repositoryId)?.name} · ${activity.message}`}
                  </p>
                  <span>{formatRelative(activity.date)}</span>
                </div>
                {activity.type === 'subscriber' && 'amount' in activity ? (
                  <strong>{formatCurrency(activity.amount, 'CNY')}</strong>
                ) : null}
              </div>
            ))}
          </div>
        </section>
        <section className="panel studio-activity-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('studio.conversion')}</span>
              <h2>{t('studio.readerToSubscriber')}</h2>
            </div>
          </div>
          {ownedRepos.map((repository) => {
            const conversion = repository.stats.readers > 0 ? repository.subscriberCount / repository.stats.readers : 0
            return (
              <div className="conversion-row" key={repository.id}>
                <div className="conversion-row__top">
                  <Link to={`/r/${repository.slug}`}>{repository.name}</Link>
                  <span>{formatPercent(conversion, 1)}</span>
                </div>
                <ProgressBar value={conversion} label={repository.name} />
                <div className="conversion-row__meta">
                  <span>{formatNumber(repository.stats.readers)} {t('common.readers')}</span>
                  <span>{formatNumber(repository.subscriberCount)} {t('common.subscribersCount')}</span>
                </div>
              </div>
            )
          })}
        </section>
        <section className="panel studio-activity-card">
          <div className="studio-card-head">
            <div>
              <span className="kicker">{t('studio.totalEarnings')}</span>
              <h2>{t('earnings.subscriptionRevenue')}</h2>
            </div>
          </div>
          <div className="studio-revenue-summary">
            <span>{t('earnings.netEarnings')}</span>
            <strong>{formatCurrency(earnings, db.paymentSettings.currency)}</strong>
            <small>{t('studio.demoMetrics')}</small>
          </div>
          <div className="studio-revenue-lines">
            <div><span>{t('earnings.grossRevenue')}</span><strong>{formatCurrency(gross, db.paymentSettings.currency)}</strong></div>
            <div><span>{t('earnings.platformCommission')}</span><strong>−{formatCurrency(gross * commission, db.paymentSettings.currency)}</strong></div>
          </div>
          <Link to="/studio/earnings" className="button button--secondary button--sm button--full">
            {t('nav.earnings')} <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </div>
  )
}
