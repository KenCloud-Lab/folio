export type Locale = 'en' | 'zh'
export type Theme = 'light' | 'dark' | 'system'

export type UserRole = 'creator' | 'reader' | 'publisher'

export interface User {
  id: string
  name: string
  username: string
  avatar: string
  bio: string
  website: string
  location: string
  joinedAt: string
  role: UserRole
}

export interface PublisherStats {
  userId: string
  repositoryCount: number
  subscriberCount: number
  totalReads: number
  followers: number
  monthlyRevenue: number
  totalEarnings: number
}

export interface RepositoryStats {
  views: number
  readers: number
  completionRate: number
  weeklyReads: number[]
}

export type RepositoryStatus = 'published' | 'draft' | 'unpublished'
export type Visibility = 'public' | 'private'
export type AccessModel = 'free' | 'paid'
export type CardStyle = 'cover' | 'text' | 'data' | 'code'

export interface LatestCommit {
  hash: string
  shortHash: string
  message: string
  authorId: string
  committedAt: string
}

export interface Repository {
  id: string
  name: string
  displayTitle?: string
  fullName: string
  slug: string
  description: string
  readme: string
  coverImage: string
  avatar: string
  publisherId: string
  category: string
  topics: string[]
  visibility: Visibility
  accessModel: AccessModel
  defaultBranch: string
  branches: string[]
  latestCommit: LatestCommit
  commitCount: number
  fileCount: number
  subscriberCount: number
  monthlyPrice: number
  yearlyPrice: number
  currency: string
  createdAt: string
  updatedAt: string
  publishedAt: string
  license: string
  stats: RepositoryStats
  status: RepositoryStatus
  cardStyle: CardStyle
  featured?: boolean
}

export interface Branch {
  id: string
  name: string
  isDefault: boolean
  latestCommit: string
  updatedAt: string
  accessPolicyId: string
  repositoryId: string
}

export interface Commit {
  id: string
  hash: string
  shortHash: string
  message: string
  body?: string
  authorId: string
  branchId: string
  repositoryId: string
  committedAt: string
  additions: number
  deletions: number
  changedFiles: string[]
  version: string
}

export type FileType = 'file' | 'directory'
export type AccessLevel = 'free' | 'paid'

export interface RepositoryFile {
  id: string
  repositoryId: string
  path: string
  name: string
  type: FileType
  content: string
  size: number
  updatedAt: string
  lastCommitId: string
  accessLevel: AccessLevel
  branchId: string
  /** Mirrored real repositories mark images/binaries so the reader can preview them. */
  mediaType?: 'text' | 'image' | 'binary'
  rawUrl?: string
}

export type FreeAccessMode = 'date' | 'commit'

/**
 * The only access rule in the product: everything committed through the
 * boundary is free; everything after it requires a subscription.
 * README is always free; commit metadata is always visible.
 */
export interface AccessPolicy {
  id: string
  repositoryId: string
  accessModel: AccessModel
  readmeFree: boolean
  freeAccessMode: FreeAccessMode
  /** ISO instant: content committed at or before this moment is free. */
  freeAccessDate: string | null
  /** When mode is "commit", the boundary commit whose date defines the window. */
  freeAccessCommitId: string | null
  createdAt: string
  updatedAt: string
}

export type BillingCycle = 'monthly' | 'yearly'

export interface SubscriptionPlan {
  id: string
  repositoryId: string
  name: string
  billingCycle: BillingCycle
  price: number
  currency: string
  description: string
  benefits: string[]
  isActive: boolean
}

export type SubscriptionStatus = 'active' | 'expired' | 'cancelled'

export interface Subscription {
  id: string
  userId: string
  repositoryId: string
  planId: string
  status: SubscriptionStatus
  startedAt: string
  expiresAt: string
  amount: number
  currency: string
  billingCycle: BillingCycle
  archived?: boolean
}

export type OrderStatus = 'paid' | 'failed' | 'pending'

export interface Order {
  id: string
  userId: string
  repositoryId: string
  planId: string
  amount: number
  currency: string
  status: OrderStatus
  createdAt: string
  paidAt: string | null
}

export type NotificationType =
  | 'repository_published'
  | 'new_commit'
  | 'subscription_expiring'
  | 'payment_success'
  | 'payment_failed'
  | 'publisher_announcement'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  repositoryId?: string
  subscriptionId?: string
  orderId?: string
  actorId?: string
  announcement?: string
  read: boolean
  createdAt: string
}

export interface ReadingListItem {
  id: string
  userId: string
  repositoryId: string
  addedAt: string
}

export interface PaymentSettings {
  provider: string
  integrationStatus: 'demo'
  merchantName: string
  merchantId: string
  commissionRate: number
  settlementCycle: 'biweekly' | 'monthly'
  currency: string
  payoutAccount: string
  notifyEmail: string
}

export interface Preferences {
  locale: Locale
  theme: Theme
}

export interface Post {
  id: string
  authorId: string
  content: string
  createdAt: string
  repositoryId: string | null
  repostOfId: string | null
}

export interface PostInteraction {
  postId: string
  likeCount: number
  repostCount: number
  likedUserIds: string[]
  repostedUserIds: string[]
}

export interface MockDatabase {
  version: number
  currentUserId: string
  users: User[]
  publisherStats: PublisherStats[]
  repositories: Repository[]
  branches: Branch[]
  commits: Commit[]
  files: RepositoryFile[]
  accessPolicies: AccessPolicy[]
  plans: SubscriptionPlan[]
  subscriptions: Subscription[]
  orders: Order[]
  notifications: Notification[]
  readingList: ReadingListItem[]
  posts: Post[]
  postInteractions: PostInteraction[]
  discussions: Discussion[]
  followingPublisherIds: string[]
  paymentSettings: PaymentSettings
  preferences: Preferences
}

export type DiscussionType = 'question' | 'idea' | 'feedback' | 'research'
export type DiscussionStatus = 'open' | 'closed'
export type ReactionKey = 'like' | 'heart' | 'insight' | 'disagree'

export interface DiscussionReaction {
  key: ReactionKey
  userIds: string[]
}

export interface DiscussionReference {
  type: 'repository' | 'file' | 'commit'
  path?: string
  commitId?: string
}

export interface DiscussionComment {
  id: string
  discussionId: string
  authorId: string
  body: string
  createdAt: string
  reactions: DiscussionReaction[]
}

export interface Discussion {
  id: string
  repositoryId: string
  authorId: string
  title: string
  description: string
  type: DiscussionType
  reference: DiscussionReference | null
  status: DiscussionStatus
  reactions: DiscussionReaction[]
  labels: string[]
  createdAt: string
  updatedAt: string
  comments: DiscussionComment[]
}
