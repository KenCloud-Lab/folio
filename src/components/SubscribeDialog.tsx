import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  CreditCard,
  LockKey,
  ShieldCheck,
  WarningCircle,
  WechatLogo,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useToast } from './ui'
import { Badge, Button, Modal } from './ui'
import type { BillingCycle, SubscriptionPlan } from '../mock/types'

type CheckoutStep = 'plan' | 'confirm' | 'payment' | 'success'

interface SubscribeModalValue {
  openSubscribe: (repositoryId: string) => void
  closeSubscribe: () => void
}

const SubscribeModalContext = createContext<SubscribeModalValue | null>(null)

const cycleLabelKey: Record<BillingCycle, string> = {
  monthly: 'common.monthly',
  yearly: 'common.yearly',
}

export function SubscribeModalProvider({ children }: { children: ReactNode }) {
  const { db, repositoryById, userById, purchaseSubscription, currentUser } = useAppStore()
  const { t, formatCurrency } = useI18n()
  const { toast } = useToast()
  const [repositoryId, setRepositoryId] = useState<string | null>(null)
  const [step, setStep] = useState<CheckoutStep>('plan')
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [paymentError, setPaymentError] = useState(false)

  const repository = repositoryId ? repositoryById(repositoryId) : undefined
  const plans = useMemo(
    () =>
      db.plans.filter(
        (plan) => plan.repositoryId === repositoryId && plan.isActive,
      ),
    [db.plans, repositoryId],
  )
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? plans[0]
  const publisher = repository ? userById(repository.publisherId) : undefined

  const reset = useCallback(() => {
    setStep('plan')
    setSelectedPlanId(null)
    setPaymentError(false)
    setProcessing(false)
  }, [])

  const openSubscribe = useCallback((id: string) => {
    const repo = db.repositories.find((item) => item.id === id)
    if (!repo || repo.publisherId === currentUser.id) return
    setRepositoryId(id)
    reset()
  }, [db.repositories, currentUser.id, reset])

  const closeSubscribe = useCallback(() => {
    setRepositoryId(null)
    reset()
  }, [reset])

  useEffect(() => {
    if (repository && plans.length && !plans.some((plan) => plan.id === selectedPlanId)) {
      setSelectedPlanId(plans[0].id)
    }
  }, [plans, repository, selectedPlanId])

  const runDemoPayment = (success: boolean) => {
    if (!repository || !selectedPlan || processing) return
    setProcessing(true)
    setPaymentError(false)
    window.setTimeout(() => {
      const order = purchaseSubscription(repository.id, selectedPlan.id, success)
      setProcessing(false)
      if (!order) {
        setPaymentError(true)
        toast(t('subscribe.failureToast'), 'error')
        return
      }
      if (success) {
        setStep('success')
        toast(t('subscribe.successToast'), 'success')
      } else {
        setPaymentError(true)
        toast(t('subscribe.failureToast'), 'error')
      }
    }, 650)
  }

  const value = useMemo<SubscribeModalValue>(() => ({ openSubscribe, closeSubscribe }), [openSubscribe, closeSubscribe])

  const stepNumber = step === 'plan' ? 1 : step === 'confirm' ? 2 : step === 'payment' ? 3 : 4
  const planIndexLabel = (plan: SubscriptionPlan) =>
    plan.billingCycle === 'yearly' ? t('subscribe.yearly') : t('subscribe.monthly')
  const selectedPrice = selectedPlan ? formatCurrency(selectedPlan.price, selectedPlan.currency) : ''

  const footer =
    step === 'plan' ? (
      <div className="modal-footer-grid">
        <Button variant="ghost" onClick={closeSubscribe}>{t('subscribe.cancel')}</Button>
        <Button
          variant="primary"
          onClick={() => setStep('confirm')}
          disabled={!selectedPlan}
          iconRight={<ArrowRight size={16} />}
        >
          {t('subscribe.continue')}
        </Button>
      </div>
    ) : step === 'confirm' ? (
      <div className="modal-footer-grid">
        <Button
          variant="ghost"
          onClick={() => setStep('plan')}
          iconLeft={<ArrowLeft size={16} />}
        >
          {t('common.back')}
        </Button>
        <Button variant="primary" onClick={() => setStep('payment')} iconRight={<ArrowRight size={16} />}>
          {t('subscribe.mockPayment')}
        </Button>
      </div>
    ) : step === 'success' ? (
      <div className="modal-footer-grid">
        <Link className="button button--ghost button--md" to="/subscriptions" onClick={closeSubscribe}>
          {t('subscribe.viewLibrary')}
        </Link>
        <Button variant="primary" onClick={closeSubscribe} iconRight={<Check size={16} />}>
          {t('subscribe.continueReading')}
        </Button>
      </div>
    ) : null

  return (
    <SubscribeModalContext.Provider value={value}>
      {children}
      <Modal
        open={Boolean(repository)}
        onClose={processing ? () => undefined : closeSubscribe}
        title={repository ? t('subscribe.title', { repo: repository.name }) : ''}
        subtitle={step === 'success' ? undefined : t('subscribe.subtitle')}
        size="lg"
        footer={footer}
      >
        {repository ? (
          <div className="checkout">
            <div className="checkout__steps" aria-label={t('subscribe.stepLabel', { current: stepNumber, total: 4 })}>
              {[
                { key: 'plan', label: t('subscribe.stepPlan') },
                { key: 'confirm', label: t('subscribe.stepConfirm') },
                { key: 'payment', label: t('subscribe.stepPayment') },
                { key: 'success', label: t('subscribe.stepSuccess') },
              ].map((item, index) => {
                const number = index + 1
                const isDone = stepNumber > number || step === 'success'
                const isActive = stepNumber === number && step !== 'success'
                return (
                  <div
                    key={item.key}
                    className={`checkout__step ${isActive ? 'checkout__step--active' : ''} ${isDone ? 'checkout__step--done' : ''}`}
                  >
                    <span className="checkout__step-dot">{isDone ? <Check size={12} weight="bold" /> : number}</span>
                    <span>{item.label}</span>
                  </div>
                )
              })}
            </div>

            {step === 'plan' ? (
              <div className="checkout__panel">
                <div className="checkout__repo">
                  <img src={repository.avatar} alt="" className="checkout__repo-avatar" />
                  <div>
                    <strong>{repository.name}</strong>
                    <span>{publisher?.name}</span>
                  </div>
                  <Badge variant="demo">{t('subscribe.demoBadge')}</Badge>
                </div>
                <h3 className="checkout__heading">{t('subscribe.choosePlan')}</h3>
                {plans.length === 0 ? (
                  <div className="inline-notice inline-notice--warning">
                    <WarningCircle size={18} />
                    <span>{t('common.noPlan')}</span>
                  </div>
                ) : (
                  <div className="plan-options">
                    {plans.map((plan) => {
                      const active = selectedPlan?.id === plan.id
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          className={`plan-option ${active ? 'plan-option--selected' : ''}`}
                          onClick={() => setSelectedPlanId(plan.id)}
                          aria-pressed={active}
                        >
                          <div className="plan-option__top">
                            <div>
                              <span className="plan-option__eyebrow">{planIndexLabel(plan)}</span>
                              <strong>{formatCurrency(plan.price, plan.currency)}</strong>
                              <span className="plan-option__cycle">
                                {plan.billingCycle === 'monthly' ? t('subscribe.perMonth') : t('subscribe.perYear')}
                              </span>
                            </div>
                            <span className={`radio ${active ? 'radio--checked' : ''}`} aria-hidden="true">
                              {active ? <Check size={12} weight="bold" /> : null}
                            </span>
                          </div>
                          <p>{plan.description}</p>
                          <div className="plan-option__meta">
                            <span>{plan.billingCycle === 'monthly' ? t('subscribe.billedMonthly') : t('subscribe.billedYearly')}</span>
                            {plan.billingCycle === 'yearly' ? <Badge variant="free">{t('subscribe.saveTwoMonths')}</Badge> : null}
                          </div>
                          <ul className="plan-option__benefits">
                            {plan.benefits.slice(0, 3).map((benefit) => (
                              <li key={benefit}><Check size={13} />{benefit}</li>
                            ))}
                          </ul>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            ) : null}

            {step === 'confirm' && selectedPlan ? (
              <div className="checkout__panel">
                <h3 className="checkout__heading">{t('subscribe.confirmTitle')}</h3>
                <p className="checkout__subheading">{t('subscribe.confirmSubtitle')}</p>
                <div className="order-card">
                  <div className="order-card__repo">
                    <img src={repository.avatar} alt="" />
                    <div>
                      <strong>{repository.name}</strong>
                      <span>{t('subscribe.publisher')} · {publisher?.name}</span>
                    </div>
                  </div>
                  <dl className="summary-list">
                    <div>
                      <dt>{t('subscribe.repository')}</dt>
                      <dd>{repository.fullName}</dd>
                    </div>
                    <div>
                      <dt>{t('subscribe.plan')}</dt>
                      <dd>
                        {selectedPlan.billingCycle === 'monthly' ? t('subscribe.monthly') : t('subscribe.yearly')}
                        {' · '}
                        {selectedPlan.name}
                      </dd>
                    </div>
                    <div>
                      <dt>{t('subscribe.price')}</dt>
                      <dd>{selectedPrice}</dd>
                    </div>
                    <div>
                      <dt>{t('subscribe.tax')}</dt>
                      <dd>{t('subscribe.taxIncluded')}</dd>
                    </div>
                    <div className="summary-list__total">
                      <dt>{t('subscribe.total')}</dt>
                      <dd>{selectedPrice}</dd>
                    </div>
                  </dl>
                </div>
                <div className="demo-notice">
                  <CreditCard size={19} />
                  <div>
                    <strong>{t('subscribe.mockPayment')}</strong>
                    <p>{t('subscribe.demoHint')}</p>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 'payment' && selectedPlan ? (
              <div className="checkout__panel">
                <div className="checkout-payment">
                  <div className="checkout-payment__icon"><LockKey size={24} /></div>
                  <div>
                    <span className="checkout__eyebrow">{t('subscribe.amountDue')}</span>
                    <h3>{selectedPrice}</h3>
                    <p>{repository.name} · {selectedPlan.billingCycle === 'monthly' ? t('subscribe.monthly') : t('subscribe.yearly')}</p>
                  </div>
                </div>
                <div className="payment-method">
                  <div className="payment-method__brand">
                    <span className="payment-method__mark"><WechatLogo size={19} weight="fill" /></span>
                    <div>
                      <strong>{t('subscribe.wechat')}</strong>
                      <span>{t('subscribe.secureNote')}</span>
                    </div>
                  </div>
                  <Badge variant="demo">{t('subscribe.demoBadge')}</Badge>
                </div>
                {paymentError ? (
                  <div className="inline-notice inline-notice--danger" role="alert">
                    <WarningCircle size={18} />
                    <div>
                      <strong>{t('subscribe.failureTitle')}</strong>
                      <p>{t('subscribe.failureBody')}</p>
                    </div>
                  </div>
                ) : null}
                <div className="payment-actions">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => runDemoPayment(true)}
                    loading={processing}
                    iconLeft={<CheckCircle size={18} weight="fill" />}
                  >
                    {processing ? t('subscribe.processing') : t('subscribe.paySuccess')}
                  </Button>
                  <Button
                    variant="danger"
                    size="lg"
                    fullWidth
                    onClick={() => runDemoPayment(false)}
                    disabled={processing}
                    iconLeft={<WarningCircle size={18} />}
                  >
                    {t('subscribe.payFailed')}
                  </Button>
                </div>
                <div className="payment-actions__note">
                  <ShieldCheck size={15} />
                  <span>{t('subscribe.offline')}</span>
                </div>
              </div>
            ) : null}

            {step === 'success' && selectedPlan ? (
              <div className="checkout__panel checkout__panel--centered">
                <div className="success-mark"><Check size={28} weight="bold" /></div>
                <h3 className="checkout__success-title">{t('subscribe.successTitle')}</h3>
                <p className="checkout__success-body">{t('subscribe.successBody', { repo: repository.name })}</p>
                <div className="receipt-card">
                  <div className="receipt-card__row"><span>{t('subscribe.repository')}</span><strong>{repository.name}</strong></div>
                  <div className="receipt-card__row"><span>{t('subscribe.plan')}</span><strong>{planIndexLabel(selectedPlan)}</strong></div>
                  <div className="receipt-card__row"><span>{t('subscribe.total')}</span><strong>{selectedPrice}</strong></div>
                  <div className="receipt-card__status"><CheckCircle size={15} weight="fill" />{t('subscribe.successToast')}</div>
                </div>
                <p className="checkout__fineprint">{t('subscribe.demoHint')}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </SubscribeModalContext.Provider>
  )
}

export function useSubscribeModal(): SubscribeModalValue {
  const value = useContext(SubscribeModalContext)
  if (!value) throw new Error('useSubscribeModal must be used inside SubscribeModalProvider')
  return value
}
