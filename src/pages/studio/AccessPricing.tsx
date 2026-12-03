import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowSquareOut,
  CalendarBlank,
  Check,
  CheckCircle,
  Clock,
  GitCommit,
  Info,
  Lock,
  LockOpen,
  Warning,
  WarningCircle,
} from '@phosphor-icons/react'
import type { AccessPolicy, Repository, SubscriptionPlan } from '../../mock/types'
import { useAppStore } from '../../store/AppStore'
import { useI18n } from '../../i18n'
import { Badge, Button, Modal, Switch, useToast } from '../../components/ui'
import {
  evaluateContentAccess,
  resolveAccessBoundary,
  isWithinFreeWindow,
  type ContentResource,
} from '../../lib/access'

type AccessModelDraft = 'free' | 'paid'
type BoundaryMode = 'date' | 'commit'

interface PlanDraft {
  enabled: boolean
  price: string
  description: string
}

interface Draft {
  accessModel: AccessModelDraft
  mode: BoundaryMode
  date: string
  commitId: string
  currency: string
  monthly: PlanDraft
  yearly: PlanDraft
}

const toDateInputValue = (iso: string | null): string => {
  if (!iso) return ''
  const date = new Date(iso)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const endOfLocalDay = (value: string): string => {
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, (month ?? 1) - 1, day ?? 1, 23, 59, 59, 999)
  return date.toISOString()
}

const makeInitialDraft = (
  repository: Repository,
  policy: AccessPolicy | undefined,
  plans: SubscriptionPlan[],
): Draft => {
  const monthly = plans.find((plan) => plan.billingCycle === 'monthly')
  const yearly = plans.find((plan) => plan.billingCycle === 'yearly')
  return {
    accessModel: repository.accessModel,
    mode: policy?.freeAccessMode ?? 'date',
    date: toDateInputValue(policy?.freeAccessDate ?? null),
    commitId: policy?.freeAccessCommitId ?? '',
    currency: repository.currency,
    monthly: {
      enabled: monthly?.isActive ?? repository.accessModel === 'paid',
      price: String(monthly?.price ?? repository.monthlyPrice ?? 29),
      description: monthly?.description ?? '',
    },
    yearly: {
      enabled: yearly?.isActive ?? false,
      price: String(yearly?.price ?? repository.yearlyPrice ?? 299),
      description: yearly?.description ?? '',
    },
  }
}

const DEFAULT_BENEFITS = [
  'Every commit and revision after the free boundary',
  'The complete current file tree',
  'New updates as they are pushed',
]

export function AccessPricingPanel({ repository, embedded = false }: { repository: Repository; embedded?: boolean }) {
  const {
    policyForRepository,
    plansForRepository,
    commitsForRepository,
    branchesForRepository,
    saveAccessSettings,
  } = useAppStore()
  const { t, formatDate, formatCurrency, formatNumber } = useI18n()
  const { toast } = useToast()
  const policy = policyForRepository(repository.id)
  const plans = plansForRepository(repository.id)
  const commits = commitsForRepository(repository.id)
  const branches = branchesForRepository(repository.id)
  const initial = useMemo(() => makeInitialDraft(repository, policy, plans), [repository, policy, plans])
  const [draft, setDraft] = useState<Draft>(initial)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [discardOpen, setDiscardOpen] = useState(false)

  useEffect(() => {
    setDraft(makeInitialDraft(repository, policy, plans))
    setDirty(false)
    // Reset only when switching repositories; rule edits are local drafts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository.id])

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setDirty(true)
    setError('')
  }
  const updatePlan = (cycle: 'monthly' | 'yearly', patch: Partial<PlanDraft>) => {
    setDraft((current) => ({ ...current, [cycle]: { ...current[cycle], ...patch } }))
    setDirty(true)
    setError('')
  }

  const sortedCommits = useMemo(
    () => [...commits].sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt)),
    [commits],
  )
  const selectedCommit = sortedCommits.find((commit) => commit.id === draft.commitId)

  const draftBoundary = useMemo(() => {
    if (draft.accessModel === 'free') return { iso: null as string | null, mode: 'all' as const }
    if (draft.mode === 'commit' && selectedCommit) {
      return { iso: selectedCommit.committedAt, mode: 'commit' as const }
    }
    return { iso: draft.date ? endOfLocalDay(draft.date) : null, mode: 'date' as const }
  }, [draft.accessModel, draft.mode, draft.date, selectedCommit])

  const freeCommits = sortedCommits.filter((commit) => isWithinFreeWindow(commit.committedAt, draftBoundary))
  const lockedCommits = sortedCommits.filter((commit) => !isWithinFreeWindow(commit.committedAt, draftBoundary))
  const latestCommit = sortedCommits[0]

  const evaluate = (resource: ContentResource, hasEntitlement: boolean) =>
    evaluateContentAccess({
      repository: { ...repository, accessModel: draft.accessModel },
      policy: {
        id: policy?.id ?? `policy-${repository.id}`,
        repositoryId: repository.id,
        accessModel: draft.accessModel,
        readmeFree: true,
        freeAccessMode: draft.mode,
        freeAccessDate: draft.date ? endOfLocalDay(draft.date) : null,
        freeAccessCommitId: draft.commitId || null,
        createdAt: policy?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      commits,
      resource,
      isOwner: false,
      hasEntitlement,
    })

  const readmeResult = evaluate({ kind: 'readme' }, false)
  const freeCommitResult = freeCommits[0]
    ? evaluate({ kind: 'commit', committedAt: freeCommits[0].committedAt, branchId: freeCommits[0].branchId }, false)
    : undefined
  const lockedCommitResult = lockedCommits[0]
    ? evaluate({ kind: 'commit', committedAt: lockedCommits[0].committedAt, branchId: lockedCommits[0].branchId }, false)
    : undefined
  const latestResult = latestCommit
    ? evaluate({ kind: 'commit', committedAt: latestCommit.committedAt, branchId: latestCommit.branchId }, false)
    : undefined
  const subscriberLatest = latestCommit
    ? evaluate({ kind: 'commit', committedAt: latestCommit.committedAt, branchId: latestCommit.branchId }, true)
    : undefined

  const validate = (): string => {
    if (draft.accessModel === 'free') return ''
    if (draft.mode === 'commit' && !draft.commitId) return t('access.boundaryCommitRequired')
    if (draft.mode === 'date' && !draft.date) return t('access.boundaryDateRequired')
    if (draft.date) {
      const parsed = endOfLocalDay(draft.date)
      if (Number.isNaN(Date.parse(parsed))) return t('access.boundaryDateRequired')
      if (Date.parse(parsed) > Date.now()) return t('access.boundaryFuture')
    }
    if (!draft.monthly.enabled && !draft.yearly.enabled) return t('access.planRequired')
    if (draft.monthly.enabled && (!Number.isFinite(Number(draft.monthly.price)) || Number(draft.monthly.price) <= 0)) {
      return t('access.priceRequired')
    }
    if (draft.yearly.enabled && (!Number.isFinite(Number(draft.yearly.price)) || Number(draft.yearly.price) <= 0)) {
      return t('access.priceRequired')
    }
    return ''
  }

  const handleSave = () => {
    const validation = validate()
    if (validation) {
      setError(validation)
      toast(validation, 'error')
      return
    }
    const now = new Date().toISOString()
    const nextPolicy: AccessPolicy = {
      id: policy?.id ?? `policy-${repository.id}`,
      repositoryId: repository.id,
      accessModel: draft.accessModel,
      readmeFree: true,
      freeAccessMode: draft.mode,
      freeAccessDate:
        draft.accessModel === 'free'
          ? null
          : draft.mode === 'commit' && selectedCommit
            ? selectedCommit.committedAt
            : draft.date
              ? endOfLocalDay(draft.date)
              : null,
      freeAccessCommitId:
        draft.accessModel === 'paid' && draft.mode === 'commit' ? draft.commitId || null : null,
      createdAt: policy?.createdAt ?? now,
      updatedAt: now,
    }
    const existingMonthly = plans.find((plan) => plan.billingCycle === 'monthly')
    const existingYearly = plans.find((plan) => plan.billingCycle === 'yearly')
    const monthlyPlan: SubscriptionPlan = {
      id: existingMonthly?.id ?? `plan-${repository.id}-monthly`,
      repositoryId: repository.id,
      name: existingMonthly?.name ?? 'Reader Monthly',
      billingCycle: 'monthly',
      price: Number(draft.monthly.price) || 0,
      currency: draft.currency,
      description: draft.monthly.description || t('access.defaultPlanDescription'),
      benefits: existingMonthly?.benefits.length ? existingMonthly.benefits : DEFAULT_BENEFITS,
      isActive: draft.accessModel === 'paid' && draft.monthly.enabled,
    }
    const yearlyPlan: SubscriptionPlan = {
      id: existingYearly?.id ?? `plan-${repository.id}-yearly`,
      repositoryId: repository.id,
      name: existingYearly?.name ?? 'Reader Yearly',
      billingCycle: 'yearly',
      price: Number(draft.yearly.price) || 0,
      currency: draft.currency,
      description: draft.yearly.description || t('access.defaultPlanDescription'),
      benefits: existingYearly?.benefits.length ? existingYearly.benefits : DEFAULT_BENEFITS,
      isActive: draft.accessModel === 'paid' && draft.yearly.enabled,
    }
    saveAccessSettings({
      repositoryId: repository.id,
      visibility: repository.visibility,
      accessModel: draft.accessModel,
      policy: nextPolicy,
      plans: [monthlyPlan, yearlyPlan],
      monthlyPrice: draft.accessModel === 'paid' && draft.monthly.enabled ? Number(draft.monthly.price) : 0,
      yearlyPrice: draft.accessModel === 'paid' && draft.yearly.enabled ? Number(draft.yearly.price) : 0,
      currency: draft.currency,
    })
    setDirty(false)
    setError('')
    toast(t('access.savedToast'), 'success')
  }

  const handleDiscard = () => {
    setDraft(makeInitialDraft(repository, policyForRepository(repository.id), plansForRepository(repository.id)))
    setDirty(false)
    setError('')
    setDiscardOpen(false)
    toast(t('access.discardedToast'), 'info')
  }

  const chooseModel = (model: AccessModelDraft) => {
    setDraft((current) => {
      if (model === 'free') {
        return {
          ...current,
          accessModel: 'free',
          monthly: { ...current.monthly, enabled: false },
          yearly: { ...current.yearly, enabled: false },
        }
      }
      const anyPlan = current.monthly.enabled || current.yearly.enabled
      return {
        ...current,
        accessModel: 'paid',
        monthly: { ...current.monthly, enabled: anyPlan ? current.monthly.enabled : true },
        yearly: { ...current.yearly, enabled: anyPlan ? current.yearly.enabled : false },
      }
    })
    setDirty(true)
    setError('')
  }

  const currentBoundary = resolveAccessBoundary(repository, policy, commits)
  const boundaryText = draftBoundary.iso
    ? formatDate(draftBoundary.iso, { dateStyle: 'long' })
    : draft.accessModel === 'free'
      ? t('access.allContentFree')
      : t('access.noBoundary')

  const branchName = (id: string) => branches.find((branch) => branch.id === id)?.name ?? id

  return (
    <div className={`access-panel ${embedded ? 'access-panel--embedded' : ''}`}>
      <div className="access-head">
        <div>
          {!embedded ? <span className="kicker">{t('studio.manage.managePublication')}</span> : null}
          <h2>{t('access.title')}</h2>
          <p>{t('access.subtitle')}</p>
        </div>
        <div className="access-head__actions">
          <div className="access-head__save">
            <Button variant="ghost" size="sm" onClick={() => setDiscardOpen(true)} disabled={!dirty}>
              {t('common.discard')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave}>{t('common.saveChanges')}</Button>
          </div>
          <div className="access-head__preview">
            <Link to={`/preview/${repository.slug}?identity=visitor`} className="button button--secondary button--sm">
              <ArrowSquareOut size={15} />{t('access.previewAsVisitorShort')}
            </Link>
            <Link to={`/preview/${repository.slug}?identity=subscriber`} className="button button--secondary button--sm">
              <CheckCircle size={15} />{t('access.previewAsSubscriberShort')}
            </Link>
          </div>
          <span className={`save-state ${dirty ? 'save-state--dirty' : 'save-state--saved'}`}>
            {dirty ? <Warning size={14} /> : <Check size={14} />}
            {dirty ? t('access.unsavedChanges') : t('access.saved')}
          </span>
        </div>
      </div>

      {error ? (
        <div className="inline-notice inline-notice--danger" role="alert">
          <WarningCircle size={18} />
          <div>
            <strong>{t('access.saveBlockedTitle')}</strong>
            <p>{error}</p>
          </div>
        </div>
      ) : null}

      <div className="access-layout access-layout--simple">
        <div className="access-main">
          <section className="access-section panel">
            <div className="access-section__head">
              <div>
                <span className="access-section__index">01</span>
                <h3>{t('access.accessModel')}</h3>
                <p>{t('access.accessModelSubtitle')}</p>
              </div>
            </div>
            <div className="access-mode-grid access-mode-grid--two" role="radiogroup" aria-label={t('access.accessModel')}>
              <button
                type="button"
                role="radio"
                aria-checked={draft.accessModel === 'free'}
                className={`access-mode-card ${draft.accessModel === 'free' ? 'access-mode-card--active' : ''}`}
                onClick={() => chooseModel('free')}
              >
                <span className="access-mode-card__icon"><LockOpen size={21} /></span>
                <span className="access-mode-card__radio">{draft.accessModel === 'free' ? <Check size={11} weight="bold" /> : null}</span>
                <strong>{t('access.freeRepo')}</strong>
                <p>{t('access.freeRepoBodySimple')}</p>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={draft.accessModel === 'paid'}
                className={`access-mode-card ${draft.accessModel === 'paid' ? 'access-mode-card--active' : ''}`}
                onClick={() => chooseModel('paid')}
              >
                <span className="access-mode-card__icon"><Lock size={21} /></span>
                <span className="access-mode-card__radio">{draft.accessModel === 'paid' ? <Check size={11} weight="bold" /> : null}</span>
                <strong>{t('access.paidRepo')}</strong>
                <p>{t('access.paidRepoBodySimple')}</p>
              </button>
            </div>
            <p className="access-hint access-hint--model">{t('access.modelHint')}</p>
          </section>

          {draft.accessModel === 'paid' ? (
            <section className="access-section panel">
              <div className="access-section__head">
                <div>
                  <span className="access-section__index">02</span>
                  <h3>{t('access.freeAccess')}</h3>
                  <p>{t('access.freeAccessSimpleSubtitle')}</p>
                </div>
                <Badge variant="free">
                  {freeCommits.length === 1
                    ? t('access.freeCommitsCountOne')
                    : t('access.freeCommitsCount', { count: freeCommits.length })}
                </Badge>
              </div>

              <div className="boundary-readme-row">
                <div>
                  <strong>{t('access.readmeAlwaysFree')}</strong>
                  <p>{t('access.readmeAlwaysFreeNote')}</p>
                </div>
                <Badge variant="free"><LockOpen size={12} />{t('access.alwaysFree')}</Badge>
              </div>

              <div className="boundary-block">
                <div className="boundary-block__head">
                  <div>
                    <strong>{t('access.freeThrough')}</strong>
                    <p>{t('access.freeThroughHint')}</p>
                  </div>
                  <Clock size={20} />
                </div>

                <div className="segmented boundary-mode">
                  <button
                    type="button"
                    className={`segmented__item ${draft.mode === 'date' ? 'segmented__item--active' : ''}`}
                    onClick={() => update('mode', 'date')}
                  >
                    <CalendarBlank size={14} />{t('access.byDate')}
                  </button>
                  <button
                    type="button"
                    className={`segmented__item ${draft.mode === 'commit' ? 'segmented__item--active' : ''}`}
                    onClick={() => update('mode', 'commit')}
                  >
                    <GitCommit size={14} />{t('access.byCommit')}
                  </button>
                </div>

                {draft.mode === 'date' ? (
                  <div className="boundary-input">
                    <label className="form-field">
                      <span>{t('access.boundaryDate')}</span>
                      <input
                        type="date"
                        value={draft.date}
                        max={toDateInputValue(new Date().toISOString())}
                        onChange={(event) => update('date', event.target.value)}
                      />
                      <small>{t('access.boundaryDateHint')}</small>
                    </label>
                  </div>
                ) : (
                  <div className="boundary-input">
                    <label className="form-field">
                      <span>{t('access.boundaryCommit')}</span>
                      <select value={draft.commitId} onChange={(event) => update('commitId', event.target.value)}>
                        <option value="">{t('access.chooseBoundaryCommit')}</option>
                        {sortedCommits.map((commit) => (
                          <option key={commit.id} value={commit.id}>
                            {commit.shortHash} · {commit.message.slice(0, 56)} · {formatDate(commit.committedAt, { dateStyle: 'medium' })}
                          </option>
                        ))}
                      </select>
                      <small>{t('access.boundaryCommitHint')}</small>
                    </label>
                  </div>
                )}

                <div className="boundary-summary">
                  <div className="boundary-summary__main">
                    <span>{t('access.effectiveBoundary')}</span>
                    <strong>{boundaryText}</strong>
                  </div>
                  <div className="boundary-summary__counts">
                    <div>
                      <span className="boundary-dot boundary-dot--free" />
                      <div><strong>{formatNumber(freeCommits.length)}</strong><small>{t('access.freeCommits')}</small></div>
                    </div>
                    <div>
                      <span className="boundary-dot boundary-dot--paid" />
                      <div><strong>{formatNumber(lockedCommits.length)}</strong><small>{t('access.lockedCommits')}</small></div>
                    </div>
                  </div>
                </div>

                <div className="boundary-timeline">
                  {sortedCommits.slice(0, 8).map((commit) => {
                    const free = isWithinFreeWindow(commit.committedAt, draftBoundary)
                    return (
                      <div className={`boundary-commit ${free ? 'boundary-commit--free' : 'boundary-commit--locked'}`} key={commit.id}>
                        <span className="boundary-commit__dot" />
                        <span className="boundary-commit__date">{formatDate(commit.committedAt, { month: 'short', day: 'numeric' })}</span>
                        <span className="boundary-commit__message">{commit.message}</span>
                        <span className="boundary-commit__branch">{branchName(commit.branchId)}</span>
                        <span className="boundary-commit__state">
                          {free ? <><LockOpen size={12} />{t('access.free')}</> : <><Lock size={12} />{t('access.subscribersOnly')}</>}
                        </span>
                      </div>
                    )
                  })}
                </div>
                {sortedCommits.length > 8 ? (
                  <p className="boundary-more">{t('access.moreCommits', { count: sortedCommits.length - 8 })}</p>
                ) : null}
              </div>

              <div className="inline-notice boundary-note">
                <Info size={17} />
                <span>{t('access.boundaryNote')}</span>
              </div>
              <div className="boundary-future">
                <Badge variant="demo">{t('access.future')}</Badge>
                <span>{t('access.gitFutureNote')}</span>
              </div>
            </section>
          ) : null}

          <section className="access-section panel">
            <div className="access-section__head">
              <div>
                <span className="access-section__index">{draft.accessModel === 'paid' ? '03' : '02'}</span>
                <h3>{t('access.pricingTitle')}</h3>
                <p>{t('access.pricingSimpleSubtitle')}</p>
              </div>
              <label className="select-field select-field--compact">
                <span>{t('access.currency')}</span>
                <select value={draft.currency} onChange={(event) => update('currency', event.target.value)}>
                  <option value="CNY">{t('access.currencyCny')}</option>
                  <option value="USD">{t('access.currencyUsd')}</option>
                </select>
              </label>
            </div>

            {draft.accessModel === 'free' ? (
              <div className="pricing-free-note">
                <LockOpen size={18} />
                <span>{t('access.freeNoPricingSimple')}</span>
              </div>
            ) : (
              <>
                <div className="pricing-editor-grid">
                  {(['monthly', 'yearly'] as const).map((cycle) => (
                    <div className={`pricing-editor ${draft[cycle].enabled ? 'pricing-editor--enabled' : ''}`} key={cycle}>
                      <div className="pricing-editor__head">
                        <div>
                          <span>{cycle === 'monthly' ? t('access.monthlyPlan') : t('access.yearlyPlan')}</span>
                          <Badge variant={draft[cycle].enabled ? 'success' : 'neutral'}>
                            {draft[cycle].enabled ? t('access.planActive') : t('access.planInactive')}
                          </Badge>
                        </div>
                        <div className="pricing-editor__switch">
                          <span>{t('access.enablePlan')}</span>
                          <Switch
                            checked={draft[cycle].enabled}
                            onChange={(next) => updatePlan(cycle, { enabled: next })}
                            label={`${cycle === 'monthly' ? t('access.monthlyPlan') : t('access.yearlyPlan')} ${t('access.enablePlan')}`}
                          />
                        </div>
                      </div>
                      <div className={`pricing-editor__body ${draft[cycle].enabled ? '' : 'pricing-editor__body--disabled'}`}>
                        <label className="form-field form-field--price">
                          <span>{t('access.price')}</span>
                          <div className="price-input">
                            <span>{draft.currency === 'CNY' ? '¥' : '$'}</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              inputMode="decimal"
                              value={draft[cycle].price}
                              onChange={(event) => updatePlan(cycle, { price: event.target.value })}
                              aria-label={`${cycle === 'monthly' ? t('access.monthlyPlan') : t('access.yearlyPlan')} ${t('access.price')}`}
                            />
                            <small>{cycle === 'monthly' ? t('access.perMonth') : t('access.perYear')}</small>
                          </div>
                        </label>
                        <label className="form-field">
                          <span>{t('access.planDescription')}</span>
                          <textarea
                            rows={2}
                            value={draft[cycle].description}
                            onChange={(event) => updatePlan(cycle, { description: event.target.value })}
                            placeholder={t('access.defaultPlanDescription')}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="access-helper-note"><Info size={15} />{t('access.requiredPlanHint')}</div>
              </>
            )}
          </section>
        </div>

        <aside className="access-preview-column">
          <section className="panel access-live-preview">
            <div className="access-live-preview__head">
              <div>
                <span className="kicker">{t('access.previewResources')}</span>
                <h3>{t('access.previewTitle')}</h3>
                <p>{t('access.previewSimpleSubtitle')}</p>
              </div>
              <span className="live-dot">{t('preview.livePolicy')}</span>
            </div>

            <div className="access-preview-group">
              <div className="access-preview-group__head">
                <div><span className="preview-identity-dot preview-identity-dot--visitor" /><strong>{t('access.visitorsCan')}</strong></div>
              </div>
              <ul className="access-resource-list access-resource-list--simple">
                <li>
                  <CheckCircle size={14} />
                  <span>README.md</span>
                  <small>{t('access.alwaysFree')}</small>
                </li>
                <li>
                  <CheckCircle size={14} />
                  <span>{t('access.commitMetadata')}</span>
                  <small>{t('access.alwaysVisible')}</small>
                </li>
                {freeCommitResult ? (
                  <li>
                    <CheckCircle size={14} />
                    <span>{t('access.beforeBoundaryContent', { count: freeCommits.length })}</span>
                    <small>{t('access.free')}</small>
                  </li>
                ) : (
                  <li className="access-resource-list__muted">
                    <Lock size={14} />
                    <span>{t('access.noFreeCommits')}</span>
                  </li>
                )}
                {lockedCommitResult ? (
                  <li className="access-resource-list__muted">
                    <Lock size={14} />
                    <span>{t('access.afterBoundaryContent', { count: lockedCommits.length })}</span>
                    <small>{t('access.subscribersOnly')}</small>
                  </li>
                ) : null}
              </ul>
              {readmeResult.allowed && draft.accessModel === 'paid' && !freeCommitResult ? (
                <p className="access-preview-empty">{t('access.noFreeCommitsHint')}</p>
              ) : null}
            </div>

            <div className="access-preview-group">
              <div className="access-preview-group__head">
                <div><span className="preview-identity-dot preview-identity-dot--subscriber" /><strong>{t('access.subscribersCan')}</strong></div>
              </div>
              <ul className="access-resource-list access-resource-list--simple">
                <li>
                  <CheckCircle size={14} />
                  <span>{t('access.everyCommit')}</span>
                  <small>{subscriberLatest?.allowed ? t('access.allowed') : ''}</small>
                </li>
                <li>
                  <CheckCircle size={14} />
                  <span>{t('access.latestFiles')}</span>
                  <small>{latestResult?.allowed ? t('access.allowed') : t('access.subscribersOnly')}</small>
                </li>
                <li>
                  <CheckCircle size={14} />
                  <span>{t('access.futureUpdates')}</span>
                  <small>{t('access.allowed')}</small>
                </li>
              </ul>
            </div>

            <div className="access-live-preview__foot">
              <Info size={14} />
              <span>{t('access.previewDraftNote')}</span>
            </div>
            {dirty ? (
              <div className="access-preview-warning">
                <Warning size={14} />
                <span>{t('access.saveOnce')}</span>
              </div>
            ) : null}
            <div className="access-preview-links">
              <Link to={`/preview/${repository.slug}?identity=visitor`} className="button button--secondary button--sm">
                {t('access.previewAsVisitorShort')} <ArrowRight size={13} />
              </Link>
              <Link to={`/preview/${repository.slug}?identity=subscriber`} className="button button--ghost button--sm">
                {t('access.previewAsSubscriberShort')} <ArrowRight size={13} />
              </Link>
            </div>
          </section>

          <section className="panel access-current-card">
            <span className="kicker">{t('access.savedPolicy')}</span>
            <div className="access-current-row">
              <span>{t('access.accessModel')}</span>
              <strong>{repository.accessModel === 'paid' ? t('access.paidRepo') : t('access.freeRepo')}</strong>
            </div>
            <div className="access-current-row">
              <span>{t('access.freeThrough')}</span>
              <strong>{currentBoundary.iso ? formatDate(currentBoundary.iso, { dateStyle: 'medium' }) : t('access.noBoundary')}</strong>
            </div>
            {plans.filter((plan) => plan.isActive).map((plan) => (
              <div className="access-current-row" key={plan.id}>
                <span>{plan.billingCycle === 'monthly' ? t('access.monthlyPlan') : t('access.yearlyPlan')}</span>
                <strong>{formatCurrency(plan.price, plan.currency)}{plan.billingCycle === 'monthly' ? t('access.perMonth') : t('access.perYear')}</strong>
              </div>
            ))}
            <p className="access-current-note">{t('access.savedPolicyNote')}</p>
          </section>
        </aside>
      </div>

      <div className="access-savebar">
        <div className="access-savebar__state">
          {dirty ? <Warning size={16} /> : <CheckCircle size={16} />}
          <div>
            <strong>{dirty ? t('access.unsavedChanges') : t('access.saved')}</strong>
            <span>{t('access.saveHint')}</span>
          </div>
        </div>
        <div className="access-savebar__actions">
          <Button variant="ghost" onClick={() => setDiscardOpen(true)} disabled={!dirty}>{t('common.discard')}</Button>
          <Button variant="primary" onClick={handleSave}>{t('common.saveChanges')}</Button>
        </div>
      </div>

      <Modal
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        title={t('access.discardConfirm')}
        footer={
          <div className="modal-footer-grid">
            <Button variant="ghost" onClick={() => setDiscardOpen(false)}>{t('access.keepEditing')}</Button>
            <Button variant="danger" onClick={handleDiscard}>{t('access.discardAction')}</Button>
          </div>
        }
      >
        <p className="modal-copy">{t('access.discardConfirmBody')}</p>
      </Modal>
    </div>
  )
}
