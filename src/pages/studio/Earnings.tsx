import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Bank,
  ChartBar,
  Clock,
  CurrencyCircleDollar,
  Info,
  Receipt,
  Wallet,
} from '@phosphor-icons/react'
import { useAppStore } from '../../store/AppStore'
import { useI18n } from '../../i18n'
import { Badge, EmptyState, PageHeader, ProgressBar } from '../../components/ui'
import { BarChart } from '../../components/Charts'
import { monthKey } from '../../lib/text'

export function StudioEarningsPage() {
  const { db, repositoriesOwnedByCurrentUser, repositoryById } = useAppStore()
  const { t, formatCurrency, formatDate, formatNumber, intlLocale } = useI18n()
  const ownedIds = new Set(repositoriesOwnedByCurrentUser.map((repository) => repository.id))
  const orders = db.orders
    .filter((order) => ownedIds.has(order.repositoryId))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const paidOrders = orders.filter((order) => order.status === 'paid')
  const commissionRate = db.paymentSettings.commissionRate
  const gross = paidOrders.reduce((sum, order) => sum + order.amount, 0)
  const commission = gross * commissionRate
  const net = gross - commission
  const cutoff = Date.now() - 30 * 86_400_000
  const pendingOrders = paidOrders.filter((order) => Date.parse(order.paidAt ?? order.createdAt) >= cutoff)
  const settledOrders = paidOrders.filter((order) => Date.parse(order.paidAt ?? order.createdAt) < cutoff)
  const pending = pendingOrders.reduce((sum, order) => sum + order.amount * (1 - commissionRate), 0)
  const paidOut = settledOrders.reduce((sum, order) => sum + order.amount * (1 - commissionRate), 0)

  const revenueMonths = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 6 }, (_, offset) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - offset), 1)
      const key = monthKey(date.toISOString())
      const monthOrders = paidOrders.filter((order) => monthKey(order.createdAt) === key)
      const monthGross = monthOrders.reduce((sum, order) => sum + order.amount, 0)
      return {
        label: new Intl.DateTimeFormat(intlLocale, { month: 'short' }).format(date),
        value: Math.round(monthGross * (1 - commissionRate)),
        secondaryValue: monthGross,
      }
    })
  }, [paidOrders, commissionRate, intlLocale])

  const repoBreakdown = repositoriesOwnedByCurrentUser
    .map((repository) => {
      const paid = paidOrders.filter((order) => order.repositoryId === repository.id)
      const repoGross = paid.reduce((sum, order) => sum + order.amount, 0)
      return {
        repository,
        orders: paid.length,
        gross: repoGross,
        net: repoGross * (1 - commissionRate),
      }
    })
    .sort((a, b) => b.gross - a.gross)

  const planBreakdown = useMemo(() => {
    const groups = new Map<string, { label: string; repo: string; orders: number; gross: number; cycle: string }>()
    paidOrders.forEach((order) => {
      const plan = db.plans.find((item) => item.id === order.planId)
      const repository = repositoryById(order.repositoryId)
      const key = `${order.repositoryId}-${order.planId}`
      const existing = groups.get(key)
      const label = plan ? `${plan.name} · ${formatCurrency(plan.price, plan.currency)}` : order.planId
      if (existing) {
        existing.orders += 1
        existing.gross += order.amount
      } else {
        groups.set(key, {
          label,
          repo: repository?.name ?? '',
          orders: 1,
          gross: order.amount,
          cycle: plan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly'),
        })
      }
    })
    return [...groups.values()].sort((a, b) => b.gross - a.gross)
  }, [paidOrders, db.plans, repositoryById, formatCurrency, t])

  const totalBars = repoBreakdown.reduce((sum, item) => sum + item.gross, 0)
  const failedCount = orders.filter((order) => order.status === 'failed').length
  const currency = db.paymentSettings.currency

  return (
    <div className="page-stack studio-page earnings-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><Wallet size={14} />{t('studio.dashboard')}</span>}
        title={t('earnings.title')}
        subtitle={t('earnings.subtitle')}
        actions={
          <div className="page-header__action-row">
            <Badge variant="demo">{t('earnings.demoLabel')}</Badge>
            <Link to="/studio/payments" className="button button--secondary button--sm">
              {t('earnings.viewPaymentSettings')} <ArrowRight size={15} />
            </Link>
          </div>
        }
      />

      <div className="earnings-demo-banner">
        <Info size={17} />
        <p>{t('earnings.demoNotice')}</p>
      </div>

      <div className="earnings-kpi-grid">
        <div className="earnings-kpi panel">
          <span>{t('earnings.grossRevenue')}</span>
          <strong>{formatCurrency(gross, currency)}</strong>
          <small>{t('earnings.ordersCount', { count: paidOrders.length })}</small>
        </div>
        <div className="earnings-kpi panel">
          <span>{t('earnings.platformCommission')}</span>
          <strong className="negative">−{formatCurrency(commission, currency)}</strong>
          <small>{t('earnings.commissionNote', { rate: Math.round(commissionRate * 100) })}</small>
        </div>
        <div className="earnings-kpi panel earnings-kpi--accent">
          <span>{t('earnings.netEarnings')}</span>
          <strong>{formatCurrency(net, currency)}</strong>
          <small>{t('earnings.totalNet')}</small>
        </div>
        <div className="earnings-kpi panel">
          <span>{t('earnings.pendingSettlement')}</span>
          <strong>{formatCurrency(pending, currency)}</strong>
          <small>{t('earnings.pendingNote')}</small>
        </div>
        <div className="earnings-kpi panel">
          <span>{t('earnings.paidOut')}</span>
          <strong>{formatCurrency(paidOut, currency)}</strong>
          <small>{t('earnings.paidOutNote')}</small>
        </div>
      </div>

      <div className="earnings-chart-grid">
        <section className="panel studio-chart-card">
          <div className="studio-chart-card__head">
            <div>
              <span className="kicker">{t('earnings.last6Months')}</span>
              <h2>{t('earnings.revenueChart')}</h2>
            </div>
            <div className="studio-chart-card__figure">
              <strong>{formatCurrency(net, currency)}</strong>
              <span>{t('earnings.netEarnings')}</span>
            </div>
          </div>
          <BarChart
            points={revenueMonths}
            ariaLabel={t('earnings.chartAria')}
            primaryLabel={t('earnings.netLabel')}
            secondaryLabel={t('earnings.grossLabel')}
            showSecondary
            valueFormatter={(value) => formatCurrency(value, currency)}
          />
          <div className="studio-chart-card__foot">
            <span>{t('earnings.settlementNote')}</span>
            <span>{t('earnings.demoStatus')}</span>
          </div>
        </section>

        <section className="panel earnings-settlement-card">
          <div className="studio-card-head">
            <div><span className="kicker">{t('earnings.payoutInfo')}</span><h2>{t('payments.settlement')}</h2></div>
            <Bank size={20} />
          </div>
          <div className="settlement-row">
            <span className="settlement-row__icon"><Clock size={16} /></span>
            <div><strong>{t('earnings.pendingSettlement')}</strong><span>{t('earnings.statusPending')}</span></div>
            <strong>{formatCurrency(pending, currency)}</strong>
          </div>
          <div className="settlement-row">
            <span className="settlement-row__icon"><CheckIcon /></span>
            <div><strong>{t('earnings.paidOut')}</strong><span>{t('earnings.statusPaidOut')}</span></div>
            <strong>{formatCurrency(paidOut, currency)}</strong>
          </div>
          <div className="settlement-progress">
            <div><span>{t('payments.settlementCycle')}</span><span>{formatNumber(paidOrders.length)} {t('earnings.orders')}</span></div>
            <ProgressBar value={paidOrders.length ? settledOrders.length / paidOrders.length : 0} />
          </div>
          <p className="earnings-smallprint">{t('earnings.settlementNote')} {t('earnings.failedOrdersNote')}</p>
          <Link to="/studio/payments" className="button button--secondary button--sm button--full">
            {t('payments.title')} <ArrowUpRight size={14} />
          </Link>
        </section>
      </div>

      <div className="earnings-breakdown-grid">
        <section className="panel studio-card">
          <div className="studio-card-head"><div><span className="kicker">{t('earnings.breakdownSubtitle')}</span><h2>{t('earnings.repositoryBreakdown')}</h2></div><ChartBar size={19} /></div>
          {repoBreakdown.length ? (
            <div className="breakdown-list">
              {repoBreakdown.map((item) => (
                <div className="breakdown-row" key={item.repository.id}>
                  <div className="breakdown-row__top">
                    <Link to={`/r/${item.repository.slug}`}>{item.repository.name}</Link>
                    <strong>{formatCurrency(item.net, currency)}</strong>
                  </div>
                  <ProgressBar value={totalBars ? item.gross / totalBars : 0} label={item.repository.name} />
                  <div className="breakdown-row__meta">
                    <span>{t('earnings.ordersCount', { count: item.orders })}</span>
                    <span>{formatCurrency(item.gross, currency)} {t('earnings.grossLabel')}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="muted-copy">{t('earnings.noDataBody')}</p>}
        </section>
        <section className="panel studio-card">
          <div className="studio-card-head"><div><span className="kicker">{t('earnings.breakdownSubtitle')}</span><h2>{t('earnings.planBreakdown')}</h2></div><Receipt size={19} /></div>
          {planBreakdown.length ? (
            <div className="plan-breakdown">
              {planBreakdown.map((item) => (
                <div className="plan-breakdown__row" key={`${item.repo}-${item.label}`}>
                  <span className="plan-breakdown__icon"><CurrencyCircleDollar size={17} /></span>
                  <div>
                    <strong>{item.repo}</strong>
                    <span>{item.label} · {item.cycle}</span>
                  </div>
                  <div className="plan-breakdown__value">
                    <strong>{formatCurrency(item.gross * (1 - commissionRate), currency)}</strong>
                    <span>{t('earnings.ordersCount', { count: item.orders })}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="muted-copy">{t('earnings.noDataBody')}</p>}
        </section>
      </div>

      <section className="panel transactions-panel">
        <div className="studio-card-head">
          <div>
            <span className="kicker">{t('earnings.transactionSubtitle')}</span>
            <h2>{t('earnings.transactions')}</h2>
          </div>
          <Badge variant="neutral">{t('earnings.paidOrdersCount', { count: paidOrders.length })}</Badge>
        </div>
        {orders.length ? (
          <div className="transactions-table-wrap">
            <table className="data-table transactions-table">
              <caption className="sr-only">{t('earnings.transactions')}</caption>
              <thead>
                <tr>
                  <th>{t('earnings.date')}</th>
                  <th>{t('earnings.repo')}</th>
                  <th>{t('earnings.plan')}</th>
                  <th>{t('earnings.amount')}</th>
                  <th>{t('common.commission')}</th>
                  <th>{t('earnings.status')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const repo = repositoryById(order.repositoryId)
                  const plan = db.plans.find((item) => item.id === order.planId)
                  const orderCommission = order.amount * commissionRate
                  return (
                    <tr key={order.id}>
                      <td>{formatDate(order.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td><Link to={`/r/${repo?.slug}`}>{repo?.name}</Link></td>
                      <td>{plan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')} · {plan?.name}</td>
                      <td>{formatCurrency(order.amount, order.currency)}</td>
                      <td>{order.status === 'paid' ? `−${formatCurrency(orderCommission, order.currency)}` : '—'}</td>
                      <td>
                        <Badge variant={order.status === 'paid' ? 'success' : order.status === 'failed' ? 'danger' : 'warning'}>
                          {t(`earnings.${order.status}`)}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<Receipt size={25} />} title={t('earnings.noData')} body={t('earnings.noDataBody')} />
        )}
        <div className="transactions-footer">
          <span><Info size={14} />{t('earnings.earningsNote')}</span>
          {failedCount ? <span>{failedCount} {t('earnings.failed')}</span> : null}
        </div>
      </section>
    </div>
  )
}

function CheckIcon() {
  return <ArrowRight size={16} />
}
