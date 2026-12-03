import { useEffect, useState } from 'react'
import {
  Check,
  CheckCircle,
  CreditCard,
  Info,
  Lock,
  ShieldCheck,
  Warning,
  WechatLogo,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../../store/AppStore'
import { useI18n } from '../../i18n'
import { Badge, Button, PageHeader, useToast } from '../../components/ui'

export function StudioPaymentsPage() {
  const { db, updatePaymentSettings } = useAppStore()
  const { t } = useI18n()
  const { toast } = useToast()
  const settings = db.paymentSettings
  const [form, setForm] = useState({
    merchantName: settings.merchantName,
    payoutAccount: settings.payoutAccount,
    notifyEmail: settings.notifyEmail,
    settlementCycle: settings.settlementCycle,
    currency: settings.currency,
  })
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setForm({
      merchantName: settings.merchantName,
      payoutAccount: settings.payoutAccount,
      notifyEmail: settings.notifyEmail,
      settlementCycle: settings.settlementCycle,
      currency: settings.currency,
    })
    setDirty(false)
  }, [settings])

  const update = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }))
    setDirty(true)
  }

  const save = () => {
    updatePaymentSettings({
      merchantName: form.merchantName,
      payoutAccount: form.payoutAccount,
      notifyEmail: form.notifyEmail,
      settlementCycle: form.settlementCycle as typeof settings.settlementCycle,
      currency: form.currency,
    })
    setDirty(false)
    toast(t('payments.savedToast'), 'success')
  }

  return (
    <div className="page-stack studio-page payments-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><CreditCard size={14} />{t('studio.dashboard')}</span>}
        title={t('payments.title')}
        subtitle={t('payments.subtitle')}
        actions={<Badge variant="demo">{t('payments.demoMode')}</Badge>}
      />

      <div className="payments-demo-banner">
        <div className="payments-demo-banner__icon"><Warning size={20} /></div>
        <div>
          <strong>{t('payments.demoBannerTitle')}</strong>
          <p>{t('payments.demoBannerBody')}</p>
        </div>
        <span className="payments-demo-banner__tag">{t('payments.mockOnly')}</span>
      </div>

      <div className="payments-layout">
        <div className="payments-main">
          <section className="panel payments-card">
            <div className="settings-panel__heading">
              <div className="settings-panel__icon"><CreditCard size={20} /></div>
              <div>
                <h2>{t('payments.provider')}</h2>
                <p>{t('payments.providerLocked')}</p>
              </div>
            </div>
            <div className="provider-card">
              <div className="provider-card__brand">
                <span className="wechat-mark"><WechatLogo size={21} weight="fill" /></span>
                <div>
                  <strong>{t('payments.wechatPay')}</strong>
                  <span>{t('payments.integrationDemo')}</span>
                </div>
              </div>
              <div className="provider-card__status">
                <Badge variant="success"><CheckCircle size={12} />{t('payments.demoMode')}</Badge>
                <Badge variant="warning"><Lock size={12} />{t('payments.notVerified')}</Badge>
              </div>
            </div>
            <div className="payments-info-strip">
              <span><Check size={14} />{t('payments.noRealMoney')}</span>
              <span><Check size={14} />{t('payments.noApi')}</span>
            </div>
          </section>

          <section className="panel payments-card">
            <div className="settings-panel__heading">
              <div className="settings-panel__icon"><Info size={20} /></div>
              <div>
                <h2>{t('payments.merchantInformation')}</h2>
                <p>{t('payments.merchantBody')}</p>
              </div>
            </div>
            <div className="payments-form-grid">
              <label className="form-field">
                <span>{t('payments.merchantName')}</span>
                <input value={form.merchantName} onChange={(event) => update('merchantName', event.target.value)} placeholder={t('payments.merchantNamePlaceholder')} />
              </label>
              <label className="form-field">
                <span>{t('payments.merchantId')}</span>
                <input value={settings.merchantId} readOnly aria-describedby="merchant-id-note" />
                <small id="merchant-id-note">{t('payments.merchantIdLocked')}</small>
              </label>
              <label className="form-field">
                <span>{t('payments.demoPayout')}</span>
                <input value={form.payoutAccount} onChange={(event) => update('payoutAccount', event.target.value)} placeholder={t('payments.accountPlaceholder')} />
              </label>
              <label className="form-field">
                <span>{t('payments.settlementEmail')}</span>
                <input type="email" value={form.notifyEmail} onChange={(event) => update('notifyEmail', event.target.value)} placeholder={t('payments.emailPlaceholder')} />
              </label>
            </div>
          </section>

          <section className="panel payments-card">
            <div className="settings-panel__heading">
              <div className="settings-panel__icon"><ShieldCheck size={20} /></div>
              <div>
                <h2>{t('payments.settlement')}</h2>
                <p>{t('payments.settlementBody')}</p>
              </div>
            </div>
            <div className="payments-form-grid">
              <label className="form-field">
                <span>{t('payments.settlementCycle')}</span>
                <select value={form.settlementCycle} onChange={(event) => update('settlementCycle', event.target.value)}>
                  <option value="monthly">{t('payments.monthly')}</option>
                  <option value="biweekly">{t('payments.biweekly')}</option>
                </select>
              </label>
              <label className="form-field">
                <span>{t('payments.currencyLabel')}</span>
                <select value={form.currency} onChange={(event) => update('currency', event.target.value)}>
                  <option value="CNY">{t('access.currencyCny')}</option>
                  <option value="USD">{t('access.currencyUsd')}</option>
                </select>
              </label>
            </div>
            <div className="commission-row">
              <div>
                <span>{t('payments.platformCommission')}</span>
                <p>{t('payments.commissionBody')}</p>
              </div>
              <strong>{t('payments.percentage', { value: Math.round(settings.commissionRate * 100) })}</strong>
            </div>
            <div className="payments-form-actions">
              <span className={`save-state ${dirty ? 'save-state--dirty' : 'save-state--saved'}`}>
                {dirty ? <Warning size={14} /> : <Check size={14} />}
                {dirty ? t('payments.unsaved') : t('access.saved')}
              </span>
              <div>
                <Button variant="ghost" size="sm" onClick={() => {
                  setForm({
                    merchantName: settings.merchantName,
                    payoutAccount: settings.payoutAccount,
                    notifyEmail: settings.notifyEmail,
                    settlementCycle: settings.settlementCycle,
                    currency: settings.currency,
                  })
                  setDirty(false)
                  toast(t('common.discard'), 'info')
                }} disabled={!dirty}>{t('payments.discard')}</Button>
                <Button variant="primary" size="sm" onClick={save}>{t('payments.saveSettings')}</Button>
              </div>
            </div>
          </section>
        </div>

        <aside className="payments-aside">
          <div className="panel payment-status-card">
            <div className="payment-status-card__icon"><ShieldCheck size={24} /></div>
            <h2>{t('payments.statusCard')}</h2>
            <div className="payment-status-list">
              <div><span className="status-ok"><Check size={13} /></span><p>{t('payments.statusSimulated')}</p></div>
              <div><span className="status-warn"><Warning size={13} /></span><p>{t('payments.statusNoAccount')}</p></div>
              <div><span className="status-warn"><Warning size={13} /></span><p>{t('payments.statusNoSettlement')}</p></div>
            </div>
            <div className="payment-status-card__footer">
              <Badge variant="demo">{t('payments.beta')}</Badge>
              <span>{t('payments.mockOnly')}</span>
            </div>
          </div>
          <div className="panel payment-note-card">
            <h3>{t('payments.howItWorks')}</h3>
            <p>{t('payments.howItWorksBody')}</p>
            <h3>{t('payments.paymentMethods')}</h3>
            <p>{t('payments.paymentMethodsBody')}</p>
            <div className="payment-note-card__footer"><Lock size={14} />{t('payments.contactSupport')}</div>
          </div>
        </aside>
      </div>
    </div>
  )
}
