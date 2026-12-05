import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  AccessPolicy,
  Branch,
  Commit,
  Locale,
  MockDatabase,
  Order,
  DiscussionReference,
  DiscussionStatus,
  DiscussionType,
  PaymentSettings,
  Post,
  ReactionKey,
  RepositoryFile,
  Subscription,
  SubscriptionPlan,
  Theme,
} from '../mock/types'
import { createMockDatabase, CURRENT_USER_ID, COMMISSION_RATE } from '../mock/realDatabase'
import { subscriptionGrantsAccess } from '../lib/access'

const STORAGE_KEY = 'folio.mock-database.v6'

const makeId = (prefix: string): string => {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${Date.now().toString(36)}-${random}`
}

const addMonths = (date: Date, months: number): Date => {
  const next = new Date(date)
  next.setMonth(next.getMonth() + months)
  return next
}

const loadDatabase = (): MockDatabase => {
  if (typeof window === 'undefined') return createMockDatabase()
  const fresh = createMockDatabase()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return fresh
    const parsed = JSON.parse(raw) as Partial<MockDatabase>
    if (!parsed || parsed.version !== 6) return fresh
    return {
      ...fresh,
      currentUserId: parsed.currentUserId && fresh.users.some((user) => user.id === parsed.currentUserId)
        ? parsed.currentUserId
        : fresh.currentUserId,
      discussions: Array.isArray(parsed.discussions) ? parsed.discussions : fresh.discussions,
      readingList: Array.isArray(parsed.readingList) ? parsed.readingList : fresh.readingList,
      posts: Array.isArray(parsed.posts) ? parsed.posts : fresh.posts,
      postInteractions: Array.isArray(parsed.postInteractions) ? parsed.postInteractions : fresh.postInteractions,
      followingPublisherIds: Array.isArray(parsed.followingPublisherIds) ? parsed.followingPublisherIds : fresh.followingPublisherIds,
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : fresh.subscriptions,
      orders: Array.isArray(parsed.orders) ? parsed.orders : fresh.orders,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : fresh.notifications,
      preferences: { ...fresh.preferences, ...(parsed.preferences ?? {}) },
      paymentSettings: { ...fresh.paymentSettings, ...(parsed.paymentSettings ?? {}) },
    }
  } catch {
    return fresh
  }
}

const recomputeDerivedData = (database: MockDatabase): MockDatabase => {
  const now = new Date()
  const repositories = database.repositories.map((repository) => ({
    ...repository,
    subscriberCount: database.subscriptions.filter(
      (subscription) =>
        subscription.repositoryId === repository.id && subscriptionGrantsAccess(subscription, now),
    ).length,
  }))
  const repoMap = new Map(repositories.map((repository) => [repository.id, repository]))
  const planMap = new Map(database.plans.map((plan) => [plan.id, plan]))
  const publisherStats = database.publisherStats.map((stat) => {
    const ownedRepos = repositories.filter((repository) => repository.publisherId === stat.userId)
    const ownedRepoIds = new Set(ownedRepos.map((repository) => repository.id))
    const creatorOrders = database.orders.filter(
      (order) => order.status === 'paid' && ownedRepoIds.has(order.repositoryId),
    )
    const gross = creatorOrders.reduce((sum, order) => sum + order.amount, 0)
    const paidSubscriptions = database.subscriptions.filter(
      (subscription) =>
        ownedRepoIds.has(subscription.repositoryId) && subscriptionGrantsAccess(subscription, now),
    )
    const monthlyRevenue = paidSubscriptions.reduce((sum, subscription) => {
      const plan = planMap.get(subscription.planId)
      if (!plan) return sum
      return sum + (plan.billingCycle === 'yearly' ? plan.price / 12 : plan.price)
    }, 0)
    return {
      ...stat,
      repositoryCount: ownedRepos.length,
      subscriberCount: ownedRepos.reduce((sum, repository) => sum + repository.subscriberCount, 0),
      totalReads: ownedRepos.reduce((sum, repository) => sum + repository.stats.readers, 0),
      monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
      totalEarnings: Math.round(gross * (1 - database.paymentSettings.commissionRate) * 100) / 100,
    }
  })
  void repoMap
  return { ...database, repositories, publisherStats }
}

interface AccessSettingsPayload {
  repositoryId: string
  visibility: 'public' | 'private'
  accessModel: 'free' | 'paid'
  policy: AccessPolicy
  plans: SubscriptionPlan[]
  monthlyPrice: number
  yearlyPrice: number
  currency: string
}

interface AppStore {
  db: MockDatabase
  currentUser: MockDatabase['users'][number]
  currentPublisherStats: MockDatabase['publisherStats'][number] | undefined
  repositoriesOwnedByCurrentUser: MockDatabase['repositories']
  followingPublisherIds: string[]
  userById: (id: string) => MockDatabase['users'][number] | undefined
  repositoryById: (id: string) => MockDatabase['repositories'][number] | undefined
  repositoryBySlug: (slug: string) => MockDatabase['repositories'][number] | undefined
  branchById: (id: string) => Branch | undefined
  policyForRepository: (repositoryId: string) => AccessPolicy | undefined
  branchesForRepository: (repositoryId: string) => Branch[]
  commitsForRepository: (repositoryId: string) => Commit[]
  plansForRepository: (repositoryId: string) => SubscriptionPlan[]
  filesForRepository: (repositoryId: string, branchId?: string) => MockDatabase['files']
  subscriptionsForCurrentUser: () => Subscription[]
  switchCurrentUser: (userId: string) => void
  setLocale: (locale: Locale) => void
  setTheme: (theme: Theme) => void
  markNotificationRead: (notificationId: string) => void
  markAllNotificationsRead: () => void
  toggleFollowPublisher: (publisherId: string) => void
  toggleReadingList: (repositoryId: string) => void
  togglePostLike: (postId: string) => void
  togglePostRepost: (postId: string) => void
  createPost: (input: { content: string; repositoryId: string | null }) => string
  createDiscussion: (input: {
    repositoryId: string
    title: string
    description: string
    type: DiscussionType
    reference: DiscussionReference | null
    labels: string[]
  }) => string
  addDiscussionComment: (discussionId: string, body: string) => void
  toggleDiscussionReaction: (discussionId: string, key: ReactionKey) => void
  toggleCommentReaction: (discussionId: string, commentId: string, key: ReactionKey) => void
  setDiscussionStatus: (discussionId: string, status: DiscussionStatus) => void
  setSubscriptionArchived: (subscriptionId: string, archived: boolean) => void
  cancelSubscription: (subscriptionId: string) => void
  purchaseSubscription: (repositoryId: string, planId: string, success: boolean) => Order | null
  saveAccessSettings: (payload: AccessSettingsPayload) => void
  updateRepositoryStatus: (repositoryId: string, status: MockDatabase['repositories'][number]['status']) => void
  updatePaymentSettings: (settings: Partial<PaymentSettings>) => void
  moveCommitDate: (commitId: string, days: number) => void
  resetDemoData: () => void
}

const AppStoreContext = createContext<AppStore | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<MockDatabase>(loadDatabase)
  const dbRef = useRef(db)
  dbRef.current = db

  useEffect(() => {
    try {
      const persisted = {
        version: db.version,
        currentUserId: db.currentUserId,
        discussions: db.discussions,
        readingList: db.readingList,
        posts: db.posts,
        postInteractions: db.postInteractions,
        followingPublisherIds: db.followingPublisherIds,
        subscriptions: db.subscriptions,
        orders: db.orders,
        notifications: db.notifications,
        preferences: db.preferences,
        paymentSettings: db.paymentSettings,
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
    } catch {
      // Persistence is best-effort in the demo environment.
    }
  }, [db])

  const currentUser = useMemo(
    () => db.users.find((user) => user.id === db.currentUserId) ?? db.users[0],
    [db.users, db.currentUserId],
  )

  const repositoriesOwnedByCurrentUser = useMemo(
    () => db.repositories.filter((repository) => repository.publisherId === db.currentUserId),
    [db.repositories, db.currentUserId],
  )

  const currentPublisherStats = useMemo(
    () => db.publisherStats.find((stats) => stats.userId === db.currentUserId),
    [db.publisherStats, db.currentUserId],
  )

  const userById = useCallback((id: string) => db.users.find((user) => user.id === id), [db.users])
  const repositoryById = useCallback((id: string) => db.repositories.find((repository) => repository.id === id), [db.repositories])
  const repositoryBySlug = useCallback(
    (slug: string) => db.repositories.find((repository) => repository.slug === slug),
    [db.repositories],
  )
  const branchById = useCallback((id: string) => db.branches.find((branch) => branch.id === id), [db.branches])
  const policyForRepository = useCallback(
    (repositoryId: string) => db.accessPolicies.find((policy) => policy.repositoryId === repositoryId),
    [db.accessPolicies],
  )
  const branchesForRepository = useCallback(
    (repositoryId: string) => db.branches.filter((branch) => branch.repositoryId === repositoryId),
    [db.branches],
  )
  const commitsForRepository = useCallback(
    (repositoryId: string) => db.commits.filter((commit) => commit.repositoryId === repositoryId),
    [db.commits],
  )
  const plansForRepository = useCallback(
    (repositoryId: string) => db.plans.filter((plan) => plan.repositoryId === repositoryId),
    [db.plans],
  )
  const filesForRepository = useCallback(
    (repositoryId: string, branchId?: string) =>
      db.files.filter(
        (file) => file.repositoryId === repositoryId && (branchId ? file.branchId === branchId : true),
      ),
    [db.files],
  )
  const subscriptionsForCurrentUser = useCallback(
    () => db.subscriptions.filter((subscription) => subscription.userId === db.currentUserId),
    [db.subscriptions, db.currentUserId],
  )

  const switchCurrentUser = useCallback((userId: string) => {
    setDb((previous) => {
      if (!previous.users.some((user) => user.id === userId)) return previous
      return { ...previous, currentUserId: userId }
    })
  }, [])

  const setLocale = useCallback((locale: Locale) => {
    setDb((previous) => ({ ...previous, preferences: { ...previous.preferences, locale } }))
  }, [])

  const setTheme = useCallback((theme: Theme) => {
    setDb((previous) => ({ ...previous, preferences: { ...previous.preferences, theme } }))
  }, [])

  const markNotificationRead = useCallback((notificationId: string) => {
    setDb((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        notification.id === notificationId ? { ...notification, read: true } : notification,
      ),
    }))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setDb((previous) => ({
      ...previous,
      notifications: previous.notifications.map((notification) =>
        notification.userId === previous.currentUserId ? { ...notification, read: true } : notification,
      ),
    }))
  }, [])

  const toggleFollowPublisher = useCallback((publisherId: string) => {
    setDb((previous) => {
      const alreadyFollowing = previous.followingPublisherIds.includes(publisherId)
      return {
        ...previous,
        followingPublisherIds: alreadyFollowing
          ? previous.followingPublisherIds.filter((id) => id !== publisherId)
          : [...previous.followingPublisherIds, publisherId],
        publisherStats: previous.publisherStats.map((stats) =>
          stats.userId === publisherId
            ? { ...stats, followers: Math.max(0, stats.followers + (alreadyFollowing ? -1 : 1)) }
            : stats,
        ),
      }
    })
  }, [])

  const toggleReadingList = useCallback((repositoryId: string) => {
    setDb((previous) => {
      const existing = previous.readingList.find(
        (item) => item.userId === previous.currentUserId && item.repositoryId === repositoryId,
      )
      return {
        ...previous,
        readingList: existing
          ? previous.readingList.filter((item) => item.id !== existing.id)
          : [
              ...previous.readingList,
              { id: makeId('read'), userId: previous.currentUserId, repositoryId, addedAt: new Date().toISOString() },
            ],
      }
    })
  }, [])

  const togglePostLike = useCallback((postId: string) => {
    setDb((previous) => {
      const userId = previous.currentUserId
      return {
        ...previous,
        postInteractions: previous.postInteractions.map((interaction) => {
          if (interaction.postId !== postId) return interaction
          const liked = interaction.likedUserIds.includes(userId)
          return {
            ...interaction,
            likeCount: Math.max(0, interaction.likeCount + (liked ? -1 : 1)),
            likedUserIds: liked
              ? interaction.likedUserIds.filter((id) => id !== userId)
              : [...interaction.likedUserIds, userId],
          }
        }),
      }
    })
  }, [])

  const togglePostRepost = useCallback((postId: string) => {
    setDb((previous) => {
      const userId = previous.currentUserId
      const source = previous.posts.find((post) => post.id === postId)
      if (!source) return previous
      const original = source.repostOfId
        ? previous.posts.find((post) => post.id === source.repostOfId) ?? source
        : source
      const existingRepost = previous.posts.find(
        (post) => post.authorId === userId && post.repostOfId === original.id,
      )
      const interaction = previous.postInteractions.find((item) => item.postId === original.id)
      const reposted = Boolean(existingRepost) || Boolean(interaction?.repostedUserIds.includes(userId))

      const postInteractions = interaction
        ? previous.postInteractions.map((item) => item.postId === original.id
          ? {
              ...item,
              repostCount: Math.max(0, item.repostCount + (reposted ? -1 : 1)),
              repostedUserIds: reposted
                ? item.repostedUserIds.filter((id) => id !== userId)
                : [...item.repostedUserIds, userId],
            }
          : item)
        : [
            ...previous.postInteractions,
            {
              postId: original.id,
              likeCount: 0,
              repostCount: reposted ? 0 : 1,
              likedUserIds: [],
              repostedUserIds: reposted ? [] : [userId],
            },
          ]

      const posts = reposted
        ? previous.posts.filter((post) => !(post.authorId === userId && post.repostOfId === original.id))
        : [
            {
              id: makeId('post-repost'),
              authorId: userId,
              content: '',
              createdAt: new Date().toISOString(),
              repositoryId: original.repositoryId,
              repostOfId: original.id,
            },
            ...previous.posts,
          ]

      return { ...previous, posts, postInteractions }
    })
  }, [])

  const createPost = useCallback((input: { content: string; repositoryId: string | null }): string => {
    const id = makeId('post')
    const createdAt = new Date().toISOString()
    setDb((previous) => {
      const post: Post = {
        id,
        authorId: previous.currentUserId,
        content: input.content.trim(),
        createdAt,
        repositoryId: input.repositoryId,
        repostOfId: null,
      }
      return {
        ...previous,
        posts: [post, ...previous.posts],
        postInteractions: [
          ...previous.postInteractions,
          { postId: id, likeCount: 0, repostCount: 0, likedUserIds: [], repostedUserIds: [] },
        ],
      }
    })
    return id
  }, [])

  const setSubscriptionArchived = useCallback((subscriptionId: string, archived: boolean) => {
    setDb((previous) => ({
      ...previous,
      subscriptions: previous.subscriptions.map((subscription) =>
        subscription.id === subscriptionId ? { ...subscription, archived } : subscription,
      ),
    }))
  }, [])

  const cancelSubscription = useCallback((subscriptionId: string) => {
    setDb((previous) => {
      const next = {
        ...previous,
        subscriptions: previous.subscriptions.map((subscription) =>
          subscription.id === subscriptionId ? { ...subscription, status: 'cancelled' as const } : subscription,
        ),
      }
      return recomputeDerivedData(next)
    })
  }, [])

  const purchaseSubscription = useCallback(
    (repositoryId: string, planId: string, success: boolean): Order | null => {
      const snapshot = dbRef.current
      const currentUserId = snapshot.currentUserId
      const plan = snapshot.plans.find((item) => item.id === planId)
      const repository = snapshot.repositories.find((item) => item.id === repositoryId)
      if (!plan || !repository) return null

      const now = new Date()
      const nowIso = now.toISOString()
      const order: Order = {
        id: makeId('ord'),
        userId: currentUserId,
        repositoryId,
        planId,
        amount: plan.price,
        currency: plan.currency,
        status: success ? 'paid' : 'failed',
        createdAt: nowIso,
        paidAt: success ? nowIso : null,
      }

      setDb((previous) => {
        const notification = {
          id: makeId(success ? 'ntf-paid' : 'ntf-failed'),
          userId: previous.currentUserId,
          type: (success ? 'payment_success' : 'payment_failed') as 'payment_success' | 'payment_failed',
          repositoryId,
          orderId: order.id,
          read: false,
          createdAt: nowIso,
        }
        let subscriptions = previous.subscriptions
        let newSubscription: Subscription | undefined
        if (success) {
          const existing = previous.subscriptions.find(
            (subscription) =>
              subscription.userId === previous.currentUserId && subscription.repositoryId === repositoryId,
          )
          const expiryMonths = plan.billingCycle === 'yearly' ? 12 : 1
          if (existing) {
            subscriptions = previous.subscriptions.map((subscription) =>
              subscription.id === existing.id
                ? {
                    ...subscription,
                    planId: plan.id,
                    status: 'active' as const,
                    startedAt: nowIso,
                    expiresAt: addMonths(now, expiryMonths).toISOString(),
                    amount: plan.price,
                    currency: plan.currency,
                    billingCycle: plan.billingCycle,
                    archived: false,
                  }
                : subscription,
            )
            newSubscription = subscriptions.find((subscription) => subscription.id === existing.id)
          } else {
            newSubscription = {
              id: makeId('sub'),
              userId: previous.currentUserId,
              repositoryId,
              planId: plan.id,
              status: 'active',
              startedAt: nowIso,
              expiresAt: addMonths(now, expiryMonths).toISOString(),
              amount: plan.price,
              currency: plan.currency,
              billingCycle: plan.billingCycle,
              archived: false,
            }
            subscriptions = [...previous.subscriptions, newSubscription]
          }
        }
        const updatedNotification = {
          ...notification,
          subscriptionId: newSubscription?.id,
        }
        const withChanges: MockDatabase = {
          ...previous,
          orders: [...previous.orders, order],
          subscriptions,
          notifications: [updatedNotification, ...previous.notifications],
        }
        return success ? recomputeDerivedData(withChanges) : withChanges
      })

      return order
    },
    [],
  )

  const saveAccessSettings = useCallback((payload: AccessSettingsPayload) => {
    setDb((previous) => {
      const now = new Date().toISOString()
      const policy: AccessPolicy = {
        ...payload.policy,
        repositoryId: payload.repositoryId,
        accessModel: payload.accessModel,
        updatedAt: now,
      }
      const plans = payload.plans.map((plan) => ({
        ...plan,
        repositoryId: payload.repositoryId,
        currency: payload.currency,
      }))
      return {
        ...previous,
        accessPolicies: previous.accessPolicies.map((item) =>
          item.repositoryId === payload.repositoryId ? policy : item,
        ),
        plans: [
          ...previous.plans.filter((plan) => plan.repositoryId !== payload.repositoryId),
          ...plans,
        ],
        repositories: previous.repositories.map((repository) =>
          repository.id === payload.repositoryId
            ? {
                ...repository,
                accessModel: payload.accessModel,
                visibility: payload.visibility,
                monthlyPrice: payload.monthlyPrice,
                yearlyPrice: payload.yearlyPrice,
                currency: payload.currency,
              }
            : repository,
        ),
      }
    })
  }, [])

  const updateRepositoryStatus = useCallback(
    (repositoryId: string, status: MockDatabase['repositories'][number]['status']) => {
      setDb((previous) => ({
        ...previous,
        repositories: previous.repositories.map((repository) =>
          repository.id === repositoryId ? { ...repository, status } : repository,
        ),
      }))
    },
    [],
  )

  const updatePaymentSettings = useCallback((settings: Partial<PaymentSettings>) => {
    setDb((previous) => {
      const next = {
        ...previous,
        paymentSettings: { ...previous.paymentSettings, ...settings },
      }
      return recomputeDerivedData(next)
    })
  }, [])

  const moveCommitDate = useCallback((commitId: string, days: number) => {
    setDb((previous) => {
      const target = previous.commits.find((commit) => commit.id === commitId)
      if (!target) return previous
      const shiftedDate = new Date(Date.parse(target.committedAt) - days * 86_400_000).toISOString()
      const commits = previous.commits.map((commit) =>
        commit.id === commitId ? { ...commit, committedAt: shiftedDate } : commit,
      )
      const repoBranches = previous.branches
        .filter((branch) => branch.repositoryId === target.repositoryId)
        .map((branch) => {
          const branchCommits = commits.filter((commit) => commit.branchId === branch.id)
          const latest = [...branchCommits].sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))[0]
          return latest ? { ...branch, latestCommit: latest.id, updatedAt: latest.committedAt } : branch
        })
      const branches = previous.branches.map(
        (branch) => repoBranches.find((updated) => updated.id === branch.id) ?? branch,
      )
      const repoCommits = commits.filter((commit) => commit.repositoryId === target.repositoryId)
      const latestOverall = [...repoCommits].sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))[0]
      const files = previous.files.map((file) =>
        file.lastCommitId === commitId ? { ...file, updatedAt: shiftedDate } : file,
      )
      const repositories = previous.repositories.map((repository) =>
        repository.id === target.repositoryId
          ? {
              ...repository,
              latestCommit: latestOverall
                ? {
                    ...repository.latestCommit,
                    hash: latestOverall.hash,
                    shortHash: latestOverall.shortHash,
                    message: latestOverall.message,
                    authorId: latestOverall.authorId,
                    committedAt: latestOverall.committedAt,
                  }
                : repository.latestCommit,
              updatedAt: latestOverall?.committedAt ?? repository.updatedAt,
            }
          : repository,
      )
      return { ...previous, commits, branches, files, repositories }
    })
  }, [])

  const resetDemoData = useCallback(() => {
    setDb(createMockDatabase())
  }, [])

  const toggleReaction = useCallback((reactions: { key: ReactionKey; userIds: string[] }[], key: ReactionKey, userId: string) => {
    const existing = reactions.find((reaction) => reaction.key === key)
    if (!existing) return [...reactions, { key, userIds: [userId] }]
    const hasReacted = existing.userIds.includes(userId)
    const userIds = hasReacted ? existing.userIds.filter((id) => id !== userId) : [...existing.userIds, userId]
    return userIds.length
      ? reactions.map((reaction) => reaction.key === key ? { ...reaction, userIds } : reaction)
      : reactions.filter((reaction) => reaction.key !== key)
  }, [])

  const createDiscussion = useCallback<AppStore['createDiscussion']>((input) => {
    const id = makeId('disc')
    const now = new Date().toISOString()
    setDb((previous) => ({
      ...previous,
      discussions: [
        {
          id,
          repositoryId: input.repositoryId,
          authorId: previous.currentUserId,
          title: input.title.trim(),
          description: input.description.trim(),
          type: input.type,
          reference: input.reference,
          status: 'open',
          reactions: [],
          labels: input.labels,
          createdAt: now,
          updatedAt: now,
          comments: [],
        },
        ...previous.discussions,
      ],
    }))
    return id
  }, [])

  const addDiscussionComment = useCallback((discussionId: string, body: string) => {
    const now = new Date().toISOString()
    setDb((previous) => ({
      ...previous,
      discussions: previous.discussions.map((discussion) => discussion.id === discussionId
        ? {
            ...discussion,
            updatedAt: now,
            comments: [
              ...discussion.comments,
              {
                id: makeId('comment'),
                discussionId,
                authorId: previous.currentUserId,
                body: body.trim(),
                createdAt: now,
                reactions: [],
              },
            ],
          }
        : discussion),
    }))
  }, [])

  const toggleDiscussionReaction = useCallback((discussionId: string, key: ReactionKey) => {
    setDb((previous) => ({
      ...previous,
      discussions: previous.discussions.map((discussion) => discussion.id === discussionId
        ? { ...discussion, reactions: toggleReaction(discussion.reactions ?? [], key, previous.currentUserId) }
        : discussion),
    }))
  }, [toggleReaction])

  const toggleCommentReaction = useCallback((discussionId: string, commentId: string, key: ReactionKey) => {
    setDb((previous) => ({
      ...previous,
      discussions: previous.discussions.map((discussion) => discussion.id === discussionId
        ? {
            ...discussion,
            comments: discussion.comments.map((comment) => comment.id === commentId
              ? { ...comment, reactions: toggleReaction(comment.reactions, key, previous.currentUserId) }
              : comment),
          }
        : discussion),
    }))
  }, [toggleReaction])

  const setDiscussionStatus = useCallback((discussionId: string, status: DiscussionStatus) => {
    const now = new Date().toISOString()
    setDb((previous) => ({
      ...previous,
      discussions: previous.discussions.map((discussion) => discussion.id === discussionId
        ? { ...discussion, status, updatedAt: now }
        : discussion),
    }))
  }, [])

  const value = useMemo<AppStore>(() => ({
    db,
    currentUser,
    currentPublisherStats,
    repositoriesOwnedByCurrentUser,
    followingPublisherIds: db.followingPublisherIds,
    userById,
    repositoryById,
    repositoryBySlug,
    branchById,
    policyForRepository,
    branchesForRepository,
    commitsForRepository,
    plansForRepository,
    filesForRepository,
    subscriptionsForCurrentUser,
    switchCurrentUser,
    setLocale,
    setTheme,
    markNotificationRead,
    markAllNotificationsRead,
    toggleFollowPublisher,
    toggleReadingList,
    togglePostLike,
    togglePostRepost,
    createPost,
    createDiscussion,
    addDiscussionComment,
    toggleDiscussionReaction,
    toggleCommentReaction,
    setDiscussionStatus,
    setSubscriptionArchived,
    cancelSubscription,
    purchaseSubscription,
    saveAccessSettings,
    updateRepositoryStatus,
    updatePaymentSettings,
    moveCommitDate,
    resetDemoData,
  }), [
    db,
    currentUser,
    currentPublisherStats,
    repositoriesOwnedByCurrentUser,
    db.followingPublisherIds,
    userById,
    repositoryById,
    repositoryBySlug,
    branchById,
    policyForRepository,
    branchesForRepository,
    commitsForRepository,
    plansForRepository,
    filesForRepository,
    subscriptionsForCurrentUser,
    switchCurrentUser,
    setLocale,
    setTheme,
    markNotificationRead,
    markAllNotificationsRead,
    toggleFollowPublisher,
    toggleReadingList,
    togglePostLike,
    togglePostRepost,
    createPost,
    createDiscussion,
    addDiscussionComment,
    toggleDiscussionReaction,
    toggleCommentReaction,
    setDiscussionStatus,
    setSubscriptionArchived,
    cancelSubscription,
    purchaseSubscription,
    saveAccessSettings,
    updateRepositoryStatus,
    updatePaymentSettings,
    moveCommitDate,
    resetDemoData,
  ])

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}

export function useAppStore(): AppStore {
  const store = useContext(AppStoreContext)
  if (!store) throw new Error('useAppStore must be used inside AppStoreProvider')
  return store
}

export { COMMISSION_RATE }
