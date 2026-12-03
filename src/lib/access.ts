import type {
  AccessPolicy,
  Branch,
  Commit,
  Repository,
  Subscription,
} from '../mock/types'

export type ContentKind = 'readme' | 'commit' | 'file'

export interface ContentResource {
  kind: ContentKind
  /** Timestamp of the commit that produced the content being viewed. */
  committedAt?: string
  path?: string
  branchId?: string
}

export interface AccessEvaluationInput {
  repository: Repository
  policy?: AccessPolicy
  commits?: Commit[]
  resource: ContentResource
  isOwner?: boolean
  hasEntitlement?: boolean
  now?: Date
}

export type AccessReason =
  | 'owner'
  | 'private'
  | 'readme_free'
  | 'free_repository'
  | 'before_boundary'
  | 'after_boundary_subscriber'
  | 'after_boundary_locked'
  | 'no_boundary_paid'

export interface AccessBoundary {
  iso: string | null
  mode: 'date' | 'commit' | 'all'
  commit?: Commit
}

export interface AccessResult {
  allowed: boolean
  reason: AccessReason
  boundary: AccessBoundary
}

/**
 * Resolve the free-access boundary of a repository.
 *
 * - Free repositories have no boundary: everything is free.
 * - Paid repositories expose a boundary instant; commit mode resolves the
 *   chosen commit's own committedAt so moving that commit moves the window.
 * - A paid repository without a usable boundary is fully paid (fail closed).
 */
export function resolveAccessBoundary(
  repository: Repository,
  policy: AccessPolicy | undefined,
  commits: Commit[] = [],
): AccessBoundary {
  if (repository.accessModel === 'free' || policy?.accessModel === 'free') {
    return { iso: null, mode: 'all' }
  }
  if (!policy) return { iso: null, mode: 'date' }
  if (policy.freeAccessMode === 'commit') {
    const commit = commits.find((item) => item.id === policy.freeAccessCommitId)
    if (commit) return { iso: commit.committedAt, mode: 'commit', commit }
    if (policy.freeAccessDate) return { iso: policy.freeAccessDate, mode: 'date' }
    return { iso: null, mode: 'date' }
  }
  return { iso: policy.freeAccessDate ?? null, mode: 'date' }
}

export const isWithinFreeWindow = (committedAt: string | undefined, boundary: AccessBoundary): boolean => {
  if (boundary.mode === 'all') return true
  if (!boundary.iso || !committedAt) return false
  return Date.parse(committedAt) <= Date.parse(boundary.iso)
}

/**
 * The single access decision used by the reader, files, commits, version
 * history, previews and studio summaries.
 *
 * Order: private gate → owner → README → free repository → commit boundary →
 * subscription entitlement. Content without a date is treated as paid.
 */
export function evaluateContentAccess(input: AccessEvaluationInput): AccessResult {
  const {
    repository,
    policy,
    commits = [],
    resource,
    isOwner = false,
    hasEntitlement = false,
  } = input

  const boundary = resolveAccessBoundary(repository, policy, commits)
  const empty: AccessResult = { allowed: false, reason: 'no_boundary_paid', boundary }

  if (repository.visibility === 'private' && !isOwner && !hasEntitlement) {
    return { ...empty, reason: 'private' }
  }
  if (isOwner) return { ...empty, allowed: true, reason: 'owner' }
  if (resource.kind === 'readme') {
    return { ...empty, allowed: true, reason: 'readme_free' }
  }
  if (boundary.mode === 'all') {
    return { ...empty, allowed: true, reason: 'free_repository' }
  }
  if (resource.kind === 'commit' && !resource.committedAt) {
    return { ...empty, allowed: hasEntitlement, reason: 'no_boundary_paid' }
  }
  if (isWithinFreeWindow(resource.committedAt, boundary)) {
    return { ...empty, allowed: true, reason: 'before_boundary' }
  }
  return {
    ...empty,
    allowed: hasEntitlement,
    reason: hasEntitlement ? 'after_boundary_subscriber' : 'after_boundary_locked',
  }
}

export const subscriptionGrantsAccess = (subscription: Subscription, now: Date = new Date()): boolean => {
  if (subscription.status === 'expired') return false
  return Date.parse(subscription.expiresAt) > now.getTime()
}

export const getEntitledSubscription = (
  subscriptions: Subscription[],
  userId: string,
  repositoryId: string,
  now: Date = new Date(),
): Subscription | undefined =>
  subscriptions.find(
    (subscription) =>
      subscription.userId === userId &&
      subscription.repositoryId === repositoryId &&
      subscriptionGrantsAccess(subscription, now),
  )

export const boundaryLabel = (boundary: AccessBoundary): string | null => {
  if (!boundary.iso) return null
  return boundary.iso
}

/** Commits strictly after the boundary that require a subscription. */
export const commitsAfterBoundary = (commits: Commit[], boundary: AccessBoundary): Commit[] =>
  boundary.mode === 'all'
    ? []
    : commits.filter((commit) => !isWithinFreeWindow(commit.committedAt, boundary))

/** Commits inside the free window (or all commits for a free repository). */
export const commitsBeforeBoundary = (commits: Commit[], boundary: AccessBoundary): Commit[] =>
  commits.filter((commit) => isWithinFreeWindow(commit.committedAt, boundary))

export const branchNameFor = (branches: Branch[], branchId: string): string =>
  branches.find((branch) => branch.id === branchId)?.name ?? branchId
