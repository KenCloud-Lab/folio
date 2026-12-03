import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowsClockwise,
  Bell,
  Check,
  CheckCircle,
  CreditCard,
  EnvelopeOpen,
  GitCommit,
  Megaphone,
  WarningCircle,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Button, EmptyState, PageHeader, useToast } from '../components/ui'
import type { Notification, NotificationType } from '../mock/types'

type NotificationFilter = 'all' | 'unread'

const notificationTitleKey: Record<NotificationType, string> = {
  repository_published: 'notifications.repositoryPublishedTitle',
  new_commit: 'notifications.newCommitTitle',
  subscription_expiring: 'notifications.subscriptionExpiringTitle',
  payment_success: 'notifications.paymentSuccessTitle',
  payment_failed: 'notifications.paymentFailedTitle',
  publisher_announcement: 'notifications.publisherAnnouncementTitle',
}

function NotificationIcon({ type }: { type: NotificationType }) {
  if (type === 'new_commit') return <GitCommit size={18} />
  if (type === 'payment_success') return <CheckCircle size={18} />
  if (type === 'payment_failed') return <WarningCircle size={18} />
  if (type === 'subscription_expiring') return <ArrowsClockwise size={18} />
  if (type === 'publisher_announcement') return <Megaphone size={18} />
  if (type === 'repository_published') return <BerthIcon />
  return <Bell size={18} />
}

function BerthIcon() {
  return <EnvelopeOpen size={18} />
}

const notificationTone: Record<NotificationType, string> = {
  repository_published: 'accent',
  new_commit: 'neutral',
  subscription_expiring: 'warning',
  payment_success: 'success',
  payment_failed: 'danger',
  publisher_announcement: 'accent',
}

export function NotificationsPage() {
  const {
    db,
    currentUser,
    repositoryById,
    userById,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppStore()
  const { t, formatDate, formatRelative, formatCurrency } = useI18n()
  const { toast } = useToast()
  const [filter, setFilter] = useState<NotificationFilter>('all')

  const notifications = useMemo(
    () =>
      db.notifications
        .filter((notification) => notification.userId === currentUser.id)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [db.notifications, currentUser.id],
  )
  const unread = notifications.filter((notification) => !notification.read)
  const visible = filter === 'unread' ? unread : notifications

  const handleMarkAll = () => {
    markAllNotificationsRead()
    toast(t('notifications.markedRead'), 'success')
  }

  const buildPath = (notification: Notification): string => {
    if (notification.type === 'subscription_expiring' || notification.type === 'payment_success' || notification.type === 'payment_failed') {
      return '/subscriptions'
    }
    if (notification.repositoryId) {
      const repository = repositoryById(notification.repositoryId)
      if (repository) return `/r/${repository.slug}`
    }
    return '/discover'
  }

  const renderBody = (notification: Notification) => {
    const repository = notification.repositoryId ? repositoryById(notification.repositoryId) : undefined
    const publisher = notification.actorId ? userById(notification.actorId) : repository ? userById(repository.publisherId) : undefined
    const order = notification.orderId ? db.orders.find((item) => item.id === notification.orderId) : undefined
    const subscription = notification.subscriptionId
      ? db.subscriptions.find((item) => item.id === notification.subscriptionId)
      : undefined
    switch (notification.type) {
      case 'repository_published':
        return t('notifications.repositoryPublishedBody', {
          publisher: publisher?.name ?? '',
          repo: repository?.name ?? '',
        })
      case 'new_commit':
        return t('notifications.newCommitBody', {
          repo: repository?.name ?? '',
          message: repository?.latestCommit.message ?? '',
        })
      case 'subscription_expiring':
        return t('notifications.subscriptionExpiringBody', {
          repo: repository?.name ?? '',
          date: subscription ? formatDate(subscription.expiresAt) : '',
        })
      case 'payment_success':
        return t('notifications.paymentSuccessBody', {
          amount: order ? formatCurrency(order.amount, order.currency) : '',
          repo: repository?.name ?? '',
        })
      case 'payment_failed':
        return t('notifications.paymentFailedBody', { repo: repository?.name ?? '' })
      case 'publisher_announcement':
        return notification.announcement ?? t('notifications.publisherAnnouncementBody', { publisher: publisher?.name ?? '', repo: repository?.name ?? '' })
      default:
        return ''
    }
  }

  return (
    <div className="page-stack notifications-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><Bell size={14} />{t('nav.notifications')}</span>}
        title={t('notifications.title')}
        subtitle={t('notifications.subtitle')}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMarkAll}
            disabled={unread.length === 0}
            iconLeft={<Check size={15} />}
          >
            {t('notifications.markAll')}
          </Button>
        }
      />

      <div className="notifications-toolbar">
        <div className="segmented">
          <button
            type="button"
            className={`segmented__item ${filter === 'all' ? 'segmented__item--active' : ''}`}
            onClick={() => setFilter('all')}
          >
            {t('notifications.all')}
            <span>{notifications.length}</span>
          </button>
          <button
            type="button"
            className={`segmented__item ${filter === 'unread' ? 'segmented__item--active' : ''}`}
            onClick={() => setFilter('unread')}
          >
            {t('notifications.unread')}
            <span>{unread.length}</span>
          </button>
        </div>
        {unread.length > 0 ? <span className="notifications-toolbar__count">{t('notifications.unreadCount', { count: unread.length })}</span> : null}
      </div>

      {visible.length > 0 ? (
        <div className="notification-list">
          {visible.map((notification) => {
            const repository = notification.repositoryId ? repositoryById(notification.repositoryId) : undefined
            const publisher = repository ? userById(repository.publisherId) : notification.actorId ? userById(notification.actorId) : undefined
            return (
              <article
                key={notification.id}
                className={`notification-card panel ${notification.read ? '' : 'notification-card--unread'}`}
              >
                <Link
                  to={buildPath(notification)}
                  className="notification-card__main"
                  onClick={() => {
                    if (!notification.read) markNotificationRead(notification.id)
                  }}
                >
                  <div className={`notification-card__icon notification-card__icon--${notificationTone[notification.type]}`}>
                    <NotificationIcon type={notification.type} />
                  </div>
                  <div className="notification-card__content">
                    <div className="notification-card__headline">
                      <h3>{t(notificationTitleKey[notification.type])}</h3>
                      {!notification.read ? <span className="unread-dot" aria-label={t('notifications.unreadDot')} /> : null}
                    </div>
                    <p>{renderBody(notification)}</p>
                    <div className="notification-card__meta">
                      {repository ? <span>{repository.fullName}</span> : null}
                      {publisher ? <span>{publisher.name}</span> : null}
                      <span>{formatRelative(notification.createdAt)}</span>
                    </div>
                  </div>
                </Link>
                <div className="notification-card__side">
                  <span>{formatDate(notification.createdAt, { month: 'short', day: 'numeric' })}</span>
                  {!notification.read ? (
                    <button
                      type="button"
                      className="notification-read-button"
                      onClick={() => markNotificationRead(notification.id)}
                      title={t('common.markRead')}
                      aria-label={t('common.markRead')}
                    >
                      <Check size={14} />
                    </button>
                  ) : (
                    <span className="notification-read-status">{t('common.readStatus')}</span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Bell size={26} />}
          title={filter === 'unread' ? t('notifications.noUnread') : t('notifications.empty')}
          body={filter === 'unread' ? t('notifications.noUnreadBody') : t('notifications.emptyBody')}
          action={
            filter === 'unread' ? (
              <button type="button" className="button button--secondary" onClick={() => setFilter('all')}>
                {t('notifications.showAll')}
              </button>
            ) : (
              <Link to="/discover" className="button button--secondary">{t('nav.discover')}</Link>
            )
          }
        />
      )}

      <div className="notifications-footnote">
        <Badge variant="demo">{t('common.demo')}</Badge>
        <span>{t('notifications.paymentDemo')} · {t('settings.dataNote')}</span>
      </div>
    </div>
  )
}
