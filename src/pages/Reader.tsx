import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookmarkSimple,
  CaretDown,
  CaretRight,
  Check,
  ChatCircle,
  CheckCircle,
  Code,
  Copy,
  DotsThree,
  File as FileIcon,
  FileCode,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  GitCommit,
  Info,
  Lock,
  Plus,
  LockOpen,
  ShareNetwork,
  ShieldCheck,
  Users,
  X,
} from '@phosphor-icons/react'
import type { Branch, Commit, Repository, RepositoryFile, SubscriptionPlan } from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useToast, Badge, Button, EmptyState, IconButton } from '../components/ui'
import { MarkdownContent } from '../components/Markdown'
import { DiscussionsView } from '../components/Discussions'
import { useSubscribeModal } from '../components/SubscribeDialog'
import {
  evaluateContentAccess,
  getEntitledSubscription,
  resolveAccessBoundary,
  subscriptionGrantsAccess,
  type AccessBoundary,
  type AccessResult,
} from '../lib/access'
import { excerptFromMarkdown, extractHeadings, formatBytes, formatPercent } from '../lib/text'

type ReaderTab = 'readme' | 'files' | 'commits' | 'discussions' | 'about'
type ForcedAudience = 'visitor' | 'subscriber' | undefined
type AccessEvaluator = (committedAt?: string) => AccessResult

export function ReaderPage() {
  const { slug = '' } = useParams()
  const { repositoryBySlug } = useAppStore()
  const { t } = useI18n()
  const repository = repositoryBySlug(slug)
  if (!repository) {
    return (
      <div className="page-stack">
        <EmptyState
          icon={<FileText size={24} />}
          title={t('reader.notFoundTitle')}
          body={t('reader.notFoundBody')}
          action={<Link to="/" className="button button--secondary">{t('reader.repoNotFoundCta')}</Link>}
        />
      </div>
    )
  }
  return <RepositoryReaderView repository={repository} />
}

export function RepositoryReaderView({
  repository,
  forcedAudience,
  previewMode = false,
}: {
  repository: Repository
  forcedAudience?: ForcedAudience
  previewMode?: boolean
}) {
  const {
    db,
    currentUser,
    userById,
    policyForRepository,
    branchesForRepository,
    commitsForRepository,
    filesForRepository,
    plansForRepository,
    subscriptionsForCurrentUser,
    toggleReadingList,
  } = useAppStore()
  const { t, formatDate, formatRelative, formatCurrency, formatNumber } = useI18n()
  const { toast } = useToast()
  const { openSubscribe } = useSubscribeModal()

  const policy = policyForRepository(repository.id)
  const branches = branchesForRepository(repository.id)
  const commits = commitsForRepository(repository.id)
  const files = filesForRepository(repository.id)
  const plans = plansForRepository(repository.id).filter((plan) => plan.isActive)
  const publisher = userById(repository.publisherId)
  const actualSubscription = getEntitledSubscription(subscriptionsForCurrentUser(), currentUser.id, repository.id)
  const isOwner = forcedAudience ? false : repository.publisherId === currentUser.id
  const hasEntitlement = forcedAudience ? forcedAudience === 'subscriber' : Boolean(actualSubscription)
  const inReadingList = db.readingList.some((item) => item.userId === currentUser.id && item.repositoryId === repository.id)
  const privateBlocked = repository.visibility === 'private' && !isOwner && !hasEntitlement
  const boundary = resolveAccessBoundary(repository, policy, commits)
  const monthlyPlan = plans.find((plan) => plan.billingCycle === 'monthly') ?? plans[0]
  const repoDiscussionCount = db.discussions.filter((discussion) => discussion.repositoryId === repository.id).length
  const defaultBranch = branches.find((branch) => branch.isDefault) ?? branches[0]

  const [searchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const initialTab: ReaderTab = requestedTab === 'files' || requestedTab === 'commits' || requestedTab === 'discussions' || requestedTab === 'about'
    ? requestedTab
    : 'readme'
  const [tab, setTab] = useState<ReaderTab>(initialTab)
  const [branchId, setBranchId] = useState(defaultBranch?.id ?? '')
  const [selectedPath, setSelectedPath] = useState('')
  const [selectedCommitId, setSelectedCommitId] = useState('')
  const [branchFilter, setBranchFilter] = useState('all')
  const [timeFilter, setTimeFilter] = useState('all')
  const [panelOpen, setPanelOpen] = useState(false)
  const [activeHeading, setActiveHeading] = useState('')
  const [forceTree, setForceTree] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [headHeight, setHeadHeight] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)
  const repoHeadRef = useRef<HTMLElement>(null)

  const commitById = useMemo(() => new Map(commits.map((commit) => [commit.id, commit])), [commits])
  const branchFiles = useMemo(() => files.filter((file) => file.branchId === branchId), [files, branchId])
  const activeBranch = branches.find((branch) => branch.id === branchId)
  const selectedFile = branchFiles.find((file) => file.path === selectedPath && file.type === 'file')
  const selectedCommit = commits.find((commit) => commit.id === selectedCommitId)

  const evaluate = (resource: { kind: 'readme' | 'commit' | 'file'; committedAt?: string; path?: string }): AccessResult =>
    evaluateContentAccess({
      repository,
      policy,
      commits,
      resource: { ...resource, branchId },
      isOwner,
      hasEntitlement,
    })

  const contentAccess: AccessEvaluator = (committedAt) => evaluate({ kind: 'commit', committedAt })
  const fileAccess = (file: RepositoryFile): AccessResult => {
    if (file.name === 'README.md' && file.path === 'README.md') return evaluate({ kind: 'readme' })
    const commit = commitById.get(file.lastCommitId)
    return evaluate({ kind: 'file', path: file.path, committedAt: commit?.committedAt })
  }

  const readmeHeadings = useMemo(
    () => extractHeadings(repository.readme).filter((heading) => heading.level <= 3),
    [repository.readme],
  )
  const readmeAllowed = evaluate({ kind: 'readme' }).allowed
  const freeCommitCount = commits.filter((commit) => contentAccess(commit.committedAt).allowed && !isOwner ? false : false).length
  const visibleFreeCommits = commits.filter((commit) => evaluate({ kind: 'commit', committedAt: commit.committedAt }).reason === 'before_boundary' || repository.accessModel === 'free' || isOwner).length
  const lockedCount = commits.length - visibleFreeCommits
  void freeCommitCount

  const headingForToc = readmeHeadings.filter((heading) => heading.level <= 3)
  const fileIsMarkdown = Boolean(
    selectedFile &&
    selectedFile.path !== 'README.md' &&
    selectedFile.name.endsWith('.md') &&
    fileAccess(selectedFile).allowed,
  )
  const fileHeadings = useMemo(
    () => (fileIsMarkdown && selectedFile ? extractHeadings(selectedFile.content).filter((heading) => heading.level <= 3) : []),
    [fileIsMarkdown, selectedFile],
  )
  const railKind: 'toc' | 'file-toc' | 'tree' | 'none' = privateBlocked
    ? 'none'
    : tab === 'readme'
      ? (readmeAllowed && headingForToc.length ? 'toc' : 'none')
      : tab === 'files'
        ? (fileIsMarkdown && fileHeadings.length > 0 && !forceTree ? 'file-toc' : 'tree')
        : 'none'

  useEffect(() => {
    setTab('readme')
    setBranchId(defaultBranch?.id ?? '')
    setSelectedPath('')
    setSelectedCommitId('')
    setForceTree(false)
    setExpanded(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository.id])

  useEffect(() => {
    const header = repoHeadRef.current
    if (!header) return
    const update = () => setHeadHeight(Math.round(header.getBoundingClientRect().height))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(header)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [repository.id])

  useEffect(() => {
    // Reset after the new tab has rendered, otherwise a shorter tab can be
    // clamped to a different scroll offset than a longer one.
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [tab])

  useEffect(() => {
    setActiveHeading('')
  }, [railKind, selectedPath, tab])

  useEffect(() => {
    if (railKind !== 'toc' && railKind !== 'file-toc') return
    const list = railKind === 'toc' ? headingForToc : fileHeadings
    const onScroll = () => {
      const headings = list
        .map((heading) => document.getElementById(heading.id))
        .filter((element): element is HTMLElement => Boolean(element))
      if (!headings.length) return
      let current = headings[0].id
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= 180) current = heading.id
        else break
      }
      setActiveHeading(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [railKind, headingForToc, fileHeadings])

  const openFile = (file: RepositoryFile) => {
    if (file.path === 'README.md') {
      setTab('readme')
      setSelectedPath('')
      setForceTree(false)
    } else {
      setSelectedPath(file.path)
      setTab('files')
      setForceTree(!file.name.endsWith('.md'))
    }
    setPanelOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openCommit = (commit: Commit) => {
    setSelectedCommitId(commit.id)
    setTab('commits')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openDiscussionFile = (path: string) => {
    const file = files.find((item) => item.path === path && item.type === 'file')
    if (!file) return
    setBranchId(file.branchId)
    setSelectedPath(file.path)
    setTab('files')
    setForceTree(!file.name.endsWith('.md'))
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const openDiscussionCommit = (commitId: string) => {
    const commit = commits.find((item) => item.id === commitId)
    if (!commit) return
    setBranchId(commit.branchId)
    setSelectedCommitId(commit.id)
    setTab('commits')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const selectTab = (next: ReaderTab) => {
    setTab(next)
    setSelectedCommitId(next === 'commits' ? '' : selectedCommitId)
    // Entering Files shows the file tree; a markdown file opens its outline only
    // after the reader explicitly picks it.
    setForceTree(true)
    // Each tab has a different content height. Start it at the same point instead
    // of leaving the page clamped or mid-scroll from the previous tab.
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleSubscribe = () => {
    if (previewMode) {
      toast(t('preview.subscribeDisabled'), 'info')
      return
    }
    openSubscribe(repository.id)
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/r/${repository.slug}`
    try {
      await navigator.clipboard.writeText(url)
      toast(t('toast.linkCopied'), 'success')
    } catch {
      toast(t('toast.copyFailed'), 'error')
    }
  }

  const handleCopyPath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path)
      toast(t('common.copied'), 'success')
    } catch {
      toast(t('toast.copyFailed'), 'error')
    }
  }

  const scrollToHeading = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const tree = (
    <RepoTree
      repository={repository}
      branches={branches}
      files={branchFiles}
      branchId={branchId}
      onBranchChange={(id) => { setBranchId(id); setSelectedPath(''); setForceTree(false) }}
      selectedPath={tab === 'files' ? selectedPath : ''}
      onSelectFile={openFile}
      isReadmeActive={tab === 'readme'}
      fileAccess={fileAccess}
    />
  )

  const renderRail = () => {
    if (railKind === 'none') return null
    if (railKind === 'tree') return tree
    const headings = railKind === 'toc' ? headingForToc : fileHeadings
    return (
      <div className={railKind === 'file-toc' ? 'repo-file-toc' : ''}>
        <div className="repo-rail__head">
          <span className="repo-toc__title">{t('reader.onThisPage')}</span>
          <span className="repo-rail__sep">/</span>
          <button
            type="button"
            className="repo-rail__back"
            onClick={() => (railKind === 'file-toc' ? setForceTree(true) : selectTab('files'))}
          >
            {railKind === 'file-toc' ? t('reader.backToFiles') : t('reader.filesTree')}
          </button>
        </div>
        {railKind === 'file-toc' && selectedFile ? (
          <span className="repo-file-toc__file">{selectedFile.path}</span>
        ) : null}
        <nav className="repo-toc" aria-label={t('reader.onThisPage')}>
          {headings.map((heading) => (
            <button
              key={heading.id}
              type="button"
              className={`repo-toc__link repo-toc__link--h${heading.level} ${activeHeading === heading.id ? 'repo-toc__link--active' : ''}`}
              onClick={() => { setActiveHeading(heading.id); scrollToHeading(heading.id) }}
            >
              {heading.text}
            </button>
          ))}
        </nav>
      </div>
    )
  }

  return (
    <div className="repo-view" style={{ '--repo-head-height': `${headHeight}px` } as React.CSSProperties}>
      <header ref={repoHeadRef} className={`repo-head ${expanded ? 'repo-head--expanded' : ''}`}>
        <div className="repo-bar">
          <img src={repository.avatar} alt="" className="repo-bar__logo" />
          <div className="repo-bar__identity">
            <div className="repo-bar__owner">
              <Link to={`/publishers/${publisher?.username}`}>{publisher?.username}</Link>
              <span>/</span>
              <span>{repository.slug}</span>
            </div>
            <h1>{repository.name}</h1>
          </div>
          <div className="repo-bar__actions">
            <button
              type="button"
              className="repo-expand"
              onClick={() => setExpanded((open) => !open)}
              aria-expanded={expanded}
              title={expanded ? t('reader.collapseDetails') : t('reader.expandDetails')}
            >
              <CaretDown size={15} className={`repo-expand__icon ${expanded ? 'repo-expand__icon--open' : ''}`} />
              <span className="repo-expand__label">{t('reader.expandDetails')}</span>
            </button>
            {isOwner ? (
              <Link to={`/studio/repositories/${repository.slug}/access`} className="button button--secondary button--sm">
                {t('reader.manageRepository')}
              </Link>
            ) : hasEntitlement ? (
              <Link to="/subscriptions" className="button button--secondary button--sm">
                <Check size={14} />{previewMode ? t('preview.subscriber') : t('common.subscribed')}
              </Link>
            ) : repository.accessModel === 'free' ? (
              <Badge variant="free" className="repo-header__free">{t('reader.freeForEveryone')}</Badge>
            ) : (
              <button type="button" className="button button--primary button--sm" onClick={handleSubscribe}>
                <Plus size={13} />
                {t('common.subscribe')}
                {monthlyPlan ? <span className="repo-header__price">{formatCurrency(monthlyPlan.price, monthlyPlan.currency)} {t('common.perMonth')}</span> : null}
              </button>
            )}
            <IconButton label={t('reader.share')} variant="secondary" onClick={handleShare}>
              <ShareNetwork size={15} />
            </IconButton>
            <details className="repo-menu">
              <summary aria-label={t('reader.more')} title={t('reader.more')}><DotsThree size={18} weight="bold" /></summary>
              <div className="repo-menu__panel">
                <button
                  type="button"
                  onClick={() => {
                    toggleReadingList(repository.id)
                    toast(inReadingList ? t('toast.readingRemoved') : t('toast.readingAdded'), 'success')
                  }}
                >
                  <BookmarkSimple size={14} weight={inReadingList ? 'fill' : 'regular'} />
                  {inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}
                </button>
                <button type="button" onClick={handleShare}>
                  <Copy size={14} />{t('common.copyLink')}
                </button>
                <Link to={`/publishers/${publisher?.username}`}>
                  <Users size={14} />{t('common.viewPublisher')}
                </Link>
                {isOwner ? (
                  <Link to={`/studio/repositories/${repository.slug}`}>
                    <ShieldCheck size={14} />{t('studio.manage.managePublication')}
                  </Link>
                ) : null}
              </div>
            </details>
          </div>
        </div>

        {expanded ? (
          <div className="repo-details">
            <p className="repo-header__description">{repository.description}</p>
            <div className="repo-header__meta">
              <span className="repo-header__access">
                {repository.accessModel === 'free' ? <Badge variant="free">{t('common.free')}</Badge> : <Badge variant="paid">{t('common.paid')}</Badge>}
              </span>
              <span><GitBranch size={13} />{repository.defaultBranch}</span>
              <span><GitCommit size={13} />{formatNumber(repository.commitCount)} {t('common.commitsShort')}</span>
              <span><Users size={13} />{formatNumber(repository.subscriberCount)} {t('common.subscribersShort')}</span>
              <span>{t('reader.updatedShort', { date: formatRelative(repository.updatedAt) })}</span>
              {repository.accessModel === 'paid' && boundary.iso ? (
                <span className="repo-header__boundary"><LockOpen size={13} />{t('reader.freeThroughShort', { date: formatDate(boundary.iso, { dateStyle: 'medium' }) })}</span>
              ) : null}
            </div>
            <div className="repo-header__topics">
              {repository.topics.map((topic) => (
                <Link key={topic} to={`/search?q=${encodeURIComponent(topic)}`} className="topic-chip topic-chip--sm">{topic}</Link>
              ))}
            </div>
          </div>
        ) : null}

        <nav className="repo-tabs" aria-label={repository.name}>
        {([
          ['readme', t('reader.readme'), <FileText key="r" size={14} />],
          ['files', t('reader.files'), <Folder key="f" size={14} />],
          ['commits', t('reader.commits'), <GitCommit key="c" size={14} />],
          ['discussions', t('discussions.tab'), <ChatCircle key="d" size={14} />],
          ['about', t('reader.about'), <Info key="a" size={14} />],
        ] as Array<[ReaderTab, string, React.ReactNode]>).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            className={`repo-tabs__item ${tab === id ? 'repo-tabs__item--active' : ''}`}
            onClick={() => selectTab(id)}
            aria-current={tab === id ? 'page' : undefined}
          >
            {icon}
            {label}
            {id === 'files' ? <span className="repo-tabs__count">{branchFiles.filter((file) => file.type === 'file').length}</span> : null}
            {id === 'commits' ? <span className="repo-tabs__count">{commits.length}</span> : null}
            {id === 'discussions' ? <span className="repo-tabs__count">{repoDiscussionCount}</span> : null}
          </button>
        ))}
        <span className="repo-tabs__spacer" />
        {railKind !== 'none' ? (
          <button type="button" className="repo-tabs__mobile" onClick={() => setPanelOpen(true)}>
            {railKind === 'tree' ? <Folder size={14} /> : <FileText size={14} />}
            {railKind === 'tree' ? t('reader.filesTree') : t('reader.onThisPage')}
          </button>
        ) : null}
        </nav>
      </header>

      {privateBlocked ? (
        <div className="repo-body repo-body--single">
          <div className="private-state">
            <div className="private-state__icon"><Lock size={22} /></div>
            <h2>{t('reader.privateTitle')}</h2>
            <p>{t('reader.privateBody')}</p>
            <div className="private-state__meta">
              <Badge variant="private">{t('common.private')}</Badge>
              <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
                {repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}
              </Badge>
            </div>
          </div>
        </div>
      ) : (
        <div className={`repo-body ${railKind === 'none' ? 'repo-body--wide' : 'repo-body--with-rail'}`}>
          <div className="repo-content" ref={contentRef}>
            {tab === 'readme' ? (
              <ReadmeView
                repository={repository}
                allowed={readmeAllowed}
                boundary={boundary}
                freeCommits={visibleFreeCommits}
                lockedCommits={lockedCount}
                onSubscribe={handleSubscribe}
                previewMode={previewMode}
                onInternalLink={(path) => {
                  const clean = decodeURIComponent(path).replace(/^\.\//, '').split('#')[0]
                  const file = files.find((item) => item.path === clean && item.type === 'file' && item.branchId === branchId)
                  if (file) openFile(file)
                }}
              />
            ) : null}
            {tab === 'files' ? (
              <FileView
                repository={repository}
                file={selectedFile}
                branch={activeBranch}
                commit={selectedFile ? commitById.get(selectedFile.lastCommitId) : undefined}
                access={selectedFile ? fileAccess(selectedFile) : undefined}
                onSubscribe={handleSubscribe}
                previewMode={previewMode}
                onOpenReadme={() => selectTab('readme')}
                onBackToTree={() => setForceTree(true)}
              />
            ) : null}
            {tab === 'commits' ? (
              <CommitsView
                repository={repository}
                branches={branches}
                commits={commits}
                files={files}
                boundary={boundary}
                branchFilter={branchFilter}
                timeFilter={timeFilter}
                onBranchFilter={setBranchFilter}
                onTimeFilter={setTimeFilter}
                selectedCommit={selectedCommit}
                onSelectCommit={openCommit}
                onBack={() => setSelectedCommitId('')}
                onSubscribe={handleSubscribe}
                previewMode={previewMode}
                evaluate={evaluate}
                userById={userById}
                formatDate={formatDate}
                formatRelative={formatRelative}
              />
            ) : null}
            {tab === 'discussions' ? (
              <DiscussionsView repository={repository} onOpenFile={openDiscussionFile} onOpenCommit={openDiscussionCommit} />
            ) : null}
            {tab === 'about' ? <AboutView repository={repository} boundary={boundary} plans={plans} /> : null}
          </div>

          {railKind !== 'none' ? <aside className="repo-rail">{renderRail()}</aside> : null}
        </div>
      )}

      {panelOpen ? (
        <div className="drawer" role="dialog" aria-label={railKind === 'tree' ? t('reader.filesTree') : t('reader.onThisPage')}>
          <button type="button" className="drawer__scrim" aria-label={t('common.close')} onClick={() => setPanelOpen(false)} />
          <div className={`drawer__panel ${railKind === 'tree' ? 'drawer__panel--left' : ''}`}>
            <div className="drawer__head">
              <strong>{railKind === 'tree' ? t('reader.filesTree') : t('reader.onThisPage')}</strong>
              <span className="drawer__head-actions">
                {railKind === 'file-toc' ? (
                  <button type="button" className="drawer__back" onClick={() => setForceTree(true)}>
                    {t('reader.backToFiles')}
                  </button>
                ) : null}
                <button type="button" onClick={() => setPanelOpen(false)} aria-label={t('common.close')}><X size={16} /></button>
              </span>
            </div>
            {renderRail()}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function RepoTree({
  repository,
  branches,
  files,
  branchId,
  onBranchChange,
  selectedPath,
  onSelectFile,
  isReadmeActive,
  fileAccess,
}: {
  repository: Repository
  branches: Branch[]
  files: RepositoryFile[]
  branchId: string
  onBranchChange: (id: string) => void
  selectedPath: string
  onSelectFile: (file: RepositoryFile) => void
  isReadmeActive: boolean
  fileAccess: (file: RepositoryFile) => AccessResult
}) {
  const { t } = useI18n()
  const directories = files.filter((file) => file.type === 'directory').map((file) => file.path)
  const [expanded, setExpanded] = useState<Set<string>>(new Set(directories))
  const fileCount = files.filter((file) => file.type === 'file').length

  useEffect(() => {
    setExpanded(new Set(directories))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, repository.id])

  const toggle = (path: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const renderChildren = (parent: string): React.ReactNode => {
    const entries = files
      .filter((file) => {
        const parts = file.path.split('/')
        parts.pop()
        return parts.join('/') === parent
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'directory' ? -1 : 1
        if (a.name === 'README.md') return -1
        if (b.name === 'README.md') return 1
        return a.name.localeCompare(b.name)
      })
    return entries.map((file) => {
      const open = expanded.has(file.path)
      const access = fileAccess(file)
      const isReadme = file.path === 'README.md'
      const selected = isReadme ? isReadmeActive : selectedPath === file.path
      if (file.type === 'directory') {
        return (
          <div key={file.id}>
            <button
              type="button"
              className="repo-tree__row repo-tree__row--dir"
              onClick={() => toggle(file.path)}
              aria-expanded={open}
              style={{ paddingLeft: `${8 + file.path.split('/').length * 10}px` }}
            >
              {open ? <CaretDown size={11} /> : <CaretRight size={11} />}
              {open ? <FolderOpen size={14} /> : <Folder size={14} />}
              <span className="repo-tree__name">{file.name}</span>
            </button>
            {open ? renderChildren(file.path) : null}
          </div>
        )
      }
      return (
        <button
          type="button"
          key={file.id}
          className={`repo-tree__row ${selected ? 'repo-tree__row--active' : ''}`}
          onClick={() => onSelectFile(file)}
          style={{ paddingLeft: `${22 + file.path.split('/').length * 10}px` }}
          title={file.path}
        >
          {file.name.endsWith('.md') ? <FileText size={13} /> : file.name.endsWith('.ts') || file.name.endsWith('.tsx') || file.name.endsWith('.py') || file.name.endsWith('.json') ? <FileCode size={13} /> : <FileIcon size={13} />}
          <span className="repo-tree__name">{file.name}</span>
          {!access.allowed ? <Lock size={11} className="repo-tree__lock" /> : null}
        </button>
      )
    })
  }

  return (
    <div className="repo-tree" aria-label={t('files.tree')}>
      <div className="repo-tree__head">
        <span>{t('files.tree')}</span>
        <span className="repo-tree__count">{fileCount}</span>
      </div>
      <label className="repo-tree__branch">
        <GitBranch size={13} />
        <select value={branchId} onChange={(event) => onBranchChange(event.target.value)} aria-label={t('files.branchSelector')}>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>{branch.name}{branch.isDefault ? ` · ${t('common.default')}` : ''}</option>
          ))}
        </select>
      </label>
      <div className="repo-tree__scroll">
        {renderChildren('')}
      </div>
      <div className="repo-tree__foot">
        <ShieldCheck size={12} />
        {t('files.accessNoteShort')}
      </div>
    </div>
  )
}

function LibraryPlans({ repository, onSubscribe, previewMode }: { repository: Repository; onSubscribe: () => void; previewMode: boolean }) {
  const { plansForRepository } = useAppStore()
  const { t, formatCurrency } = useI18n()
  const plans = plansForRepository(repository.id).filter((plan) => plan.isActive)
  const plan = plans.find((item) => item.billingCycle === 'monthly') ?? plans[0]
  return (
    <div className="locked-state">
      <div className="locked-state__icon"><Lock size={18} /></div>
      <div className="locked-state__body">
        <span className="locked-state__eyebrow">{t('paywall.subscriberOnly')}</span>
        <h3>{t('reader.lockedVersionTitle')}</h3>
        <p>{t('reader.lockedVersionBody')}</p>
        <div className="locked-state__actions">
          <button type="button" className="button button--primary button--sm" onClick={onSubscribe}>
            <Plus size={13} />
            {previewMode ? t('paywall.previewButton') : t('common.subscribe')}
          </button>
          {plan ? (
            <span className="locked-state__price">
              {formatCurrency(plan.price, plan.currency)} {plan.billingCycle === 'monthly' ? t('common.perMonth') : t('common.perYear')}
            </span>
          ) : null}
          <span className="locked-state__note">{t('paywall.priceNote')}</span>
        </div>
      </div>
    </div>
  )
}

function ReadmeView({
  repository,
  allowed,
  boundary,
  freeCommits,
  lockedCommits,
  onSubscribe,
  previewMode,
  onInternalLink,
}: {
  repository: Repository
  allowed: boolean
  boundary: AccessBoundary
  freeCommits: number
  lockedCommits: number
  onSubscribe: () => void
  previewMode: boolean
  onInternalLink: (path: string) => void
}) {
  const { t, formatDate } = useI18n()
  if (!allowed) {
    return <div className="private-state"><Lock size={22} /><h2>{t('reader.privateTitle')}</h2><p>{t('reader.privateBody')}</p></div>
  }
  return (
    <article className="readme">
      <div className="readme__banner">
        <div>
          {repository.accessModel === 'paid' && boundary.iso ? (
            <><LockOpen size={14} />{t('reader.readmeFreeBoundary', { date: formatDate(boundary.iso, { dateStyle: 'medium' }), free: freeCommits, locked: lockedCommits })}</>
          ) : (
            <><LockOpen size={14} />{t('reader.freeRepositoryHint')}</>
          )}
        </div>
        <span className="readme__banner-file">README.md</span>
      </div>
      <MarkdownContent markdown={repository.readme} onInternalLink={onInternalLink} />
      <footer className="readme__footer">
        <span>{t('reader.dataNote')}</span>
        <span>{t('reader.lastUpdated')}: {formatDate(repository.updatedAt)}</span>
      </footer>
    </article>
  )
}

function FileView({
  repository,
  file,
  branch,
  commit,
  access,
  onSubscribe,
  previewMode,
  onOpenReadme,
  onBackToTree,
}: {
  repository: Repository
  file?: RepositoryFile
  branch?: Branch
  commit?: Commit
  access?: AccessResult
  onSubscribe: () => void
  previewMode: boolean
  onOpenReadme: () => void
  onBackToTree: () => void
}) {
  const { t, formatDate } = useI18n()
  const [remoteContent, setRemoteContent] = useState('')
  const [remoteState, setRemoteState] = useState<'idle' | 'loading' | 'error'>('idle')

  useEffect(() => {
    setRemoteContent('')
    if (!file || !access?.allowed || file.content || !file.rawUrl || file.mediaType === 'image' || file.mediaType === 'binary') {
      setRemoteState('idle')
      return
    }
    let cancelled = false
    setRemoteState('loading')
    fetch(file.rawUrl)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.text()
      })
      .then((text) => {
        if (cancelled) return
        setRemoteContent(text)
        setRemoteState('idle')
      })
      .catch(() => {
        if (!cancelled) setRemoteState('error')
      })
    return () => { cancelled = true }
  }, [file, access?.allowed])

  if (!file) {
    return (
      <div className="file-empty">
        <FileCode size={22} />
        <h3>{t('files.choose')}</h3>
        <p>{t('files.chooseBody')}</p>
        <button type="button" className="button button--secondary button--sm" onClick={onOpenReadme}>{t('reader.readme')}</button>
      </div>
    )
  }
  const content = file.content || remoteContent
  const isMarkdown = file.name.endsWith('.md')
  const isImage = file.mediaType === 'image'
  const isBinary = file.mediaType === 'binary'
  return (
    <article className="file-view">
      <div className="file-view__head">
        <div className="file-view__path">
          {file.path.split('/').map((part, index, array) => {
            const isFile = index === array.length - 1
            return (
              <span key={`${part}-${index}`}>
                {isFile ? (
                  <span className="file-view__path-file">{part}</span>
                ) : (
                  <button
                    type="button"
                    className="file-view__path-dir"
                    onClick={onBackToTree}
                    title={t('reader.backToFiles')}
                  >
                    {part}
                  </button>
                )}
                {!isFile ? <CaretRight size={10} /> : null}
              </span>
            )
          })}
        </div>
        <div className="file-view__meta">
          <span><GitBranch size={12} />{branch?.name}</span>
          {commit ? <span><GitCommit size={12} />{commit.shortHash}</span> : null}
          <span>{formatBytes(file.size)}</span>
          <span>{formatDate(file.updatedAt)}</span>
          {access?.allowed ? <Badge variant="free">{t('common.free')}</Badge> : <Badge variant="paid"><Lock size={10} />{t('common.subscribersOnly')}</Badge>}
        </div>
      </div>
      {access?.allowed ? (
        isImage ? (
          <div className="file-view__image">
            <img src={file.rawUrl ?? file.content} alt={file.name} />
          </div>
        ) : isBinary ? (
          <div className="file-view__binary">
            <FileIcon size={22} />
            <h3>{t('files.binaryTitle')}</h3>
            <p>{t('files.binaryBody')}</p>
            {file.rawUrl ? <a className="button button--secondary button--sm" href={file.rawUrl} download>{t('files.download')}</a> : null}
          </div>
        ) : remoteState === 'loading' ? (
          <div className="file-remote-state">{t('files.loading')}</div>
        ) : remoteState === 'error' ? (
          <div className="file-remote-state file-remote-state--error">
            {t('files.loadError')}
            {file.rawUrl ? <a href={file.rawUrl} target="_blank" rel="noreferrer">{t('files.openRaw')}</a> : null}
          </div>
        ) : isMarkdown ? (
          <div className="file-view__markdown"><MarkdownContent markdown={content} compact /></div>
        ) : (
          <CodeLines content={content} filename={file.name} />
        )
      ) : (
        <div className="file-view__locked">
          <LibraryPlans repository={repository} onSubscribe={onSubscribe} previewMode={previewMode} />
        </div>
      )}
    </article>
  )
}

function CodeLines({ content, filename }: { content: string; filename: string }) {
  const { t } = useI18n()
  const lines = content.split('\n')
  return (
    <div className="file-code">
      <div className="file-code__head">
        <span>{filename}</span>
        <span>{lines.length} {t('files.linesSuffix')}</span>
      </div>
      <pre>{lines.map((line, index) => (
        <span className="file-code__line" key={index}>
          <span className="file-code__number">{index + 1}</span>
          <span className="file-code__content">{line || ' '}</span>
        </span>
      ))}</pre>
    </div>
  )
}

function CommitsView({
  repository,
  branches,
  commits,
  files,
  boundary,
  branchFilter,
  timeFilter,
  onBranchFilter,
  onTimeFilter,
  selectedCommit,
  onSelectCommit,
  onBack,
  onSubscribe,
  previewMode,
  evaluate,
  userById,
  formatDate,
  formatRelative,
}: {
  repository: Repository
  branches: Branch[]
  commits: Commit[]
  files: RepositoryFile[]
  boundary: AccessBoundary
  branchFilter: string
  timeFilter: string
  onBranchFilter: (value: string) => void
  onTimeFilter: (value: string) => void
  selectedCommit?: Commit
  onSelectCommit: (commit: Commit) => void
  onBack: () => void
  onSubscribe: () => void
  previewMode: boolean
  evaluate: (resource: { kind: 'readme' | 'commit' | 'file'; committedAt?: string; path?: string }) => AccessResult
  userById: ReturnType<typeof useAppStore>['userById']
  formatDate: (value: string | Date, options?: Intl.DateTimeFormatOptions) => string
  formatRelative: (value: string | Date) => string
}) {
  const { t } = useI18n()
  const [openVersionFile, setOpenVersionFile] = useState('')
  const thresholds: Record<string, number> = { all: 0, '30': 30, '90': 90, '365': 365 }
  const days = thresholds[timeFilter] ?? 0
  const threshold = days ? Date.now() - days * 86_400_000 : 0
  const filtered = commits
    .filter((commit) => (branchFilter === 'all' || commit.branchId === branchFilter) && Date.parse(commit.committedAt) >= threshold)
    .sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))
  const freeCount = commits.filter((commit) => evaluate({ kind: 'commit', committedAt: commit.committedAt }).allowed).length
  const lockedCount = commits.length - freeCount

  useEffect(() => {
    setOpenVersionFile('')
  }, [selectedCommit?.id])

  if (selectedCommit) {
    const access = evaluate({ kind: 'commit', committedAt: selectedCommit.committedAt })
    const author = userById(selectedCommit.authorId)
    const branch = branches.find((item) => item.id === selectedCommit.branchId)
    const versionFile = openVersionFile
      ? files.find((file) => file.path === openVersionFile && file.branchId === selectedCommit.branchId)
      : undefined
    const versionAccess = versionFile
      ? versionFile.path === 'README.md'
        ? evaluate({ kind: 'readme' })
        : evaluate({ kind: 'file', path: versionFile.path, committedAt: selectedCommit.committedAt })
      : undefined
    return (
      <div className="commit-detail">
        <button type="button" className="back-link" onClick={onBack}><ArrowLeft size={14} />{t('commits.back')}</button>
        <div className="commit-detail__head">
          <div>
            <div className="commit-detail__eyebrow">
              <code>{selectedCommit.shortHash}</code>
              <span>{branch?.name}</span>
              <span>{selectedCommit.version}</span>
              {access.allowed ? (
                <span className="commit-access commit-access--free"><LockOpen size={11} />{t('commits.freeAccess')}</span>
              ) : (
                <span className="commit-access commit-access--locked"><Lock size={11} />{t('commits.subscriberOnly')}</span>
              )}
            </div>
            <h2>{selectedCommit.message}</h2>
            <div className="commit-detail__meta">
              <img src={author?.avatar} alt="" />
              <span>{author?.name}</span>
              <span>·</span>
              <span>{formatDate(selectedCommit.committedAt, { dateStyle: 'long' })}</span>
              <span>·</span>
              <span>{formatRelative(selectedCommit.committedAt)}</span>
            </div>
            {selectedCommit.body ? <p className="commit-detail__body">{selectedCommit.body}</p> : null}
          </div>
          <div className="commit-detail__stats">
            <div><span>{t('commits.filesChanged', { count: selectedCommit.changedFiles.length })}</span></div>
            <div><span className="additions">+{selectedCommit.additions}</span><span className="deletions">−{selectedCommit.deletions}</span></div>
          </div>
        </div>

        <div className="commit-detail__section-title">{t('commits.changedFiles')}</div>
        <div className="changed-files">
          {selectedCommit.changedFiles.map((path) => (
            <button
              type="button"
              key={path}
              className={`changed-file ${openVersionFile === path ? 'changed-file--active' : ''}`}
              onClick={() => setOpenVersionFile(path)}
            >
              <FileCode size={13} />
              <span>{path}</span>
              <ArrowRight size={12} />
            </button>
          ))}
        </div>
        {!access.allowed && !versionFile ? (
          <div className="commit-detail__locked">
            <LibraryPlans repository={repository} onSubscribe={onSubscribe} previewMode={previewMode} />
          </div>
        ) : null}
        {versionFile && versionAccess ? (
          <div className="commit-version">
            <div className="commit-version__head">
              <span>{versionFile.path}</span>
              {versionAccess.allowed ? <Badge variant="free">{t('commits.freeAccess')}</Badge> : <Badge variant="paid"><Lock size={10} />{t('commits.subscriberOnly')}</Badge>}
            </div>
            {versionAccess.allowed ? (
              versionFile.name.endsWith('.md') ? (
                <div className="file-view__markdown"><MarkdownContent markdown={versionFile.content} compact /></div>
              ) : (
                <CodeLines content={versionFile.content} filename={versionFile.name} />
              )
            ) : (
              <div className="commit-version__locked">
                <LibraryPlans repository={repository} onSubscribe={onSubscribe} previewMode={previewMode} />
              </div>
            )}
            <p className="commit-version__note">{t('commits.snapshotDemoNote')}</p>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div className="commits">
      <div className="commits__head">
        <h2>{t('commits.history')}</h2>
        <div className="commits__controls">
          <label className="select-field select-field--compact">
            <span>{t('commits.branch')}</span>
            <select value={branchFilter} onChange={(event) => onBranchFilter(event.target.value)} aria-label={t('commits.branch')}>
              <option value="all">{t('commits.allBranches')}</option>
              {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
          </label>
          <label className="select-field select-field--compact">
            <span>{t('commits.time')}</span>
            <select value={timeFilter} onChange={(event) => onTimeFilter(event.target.value)} aria-label={t('commits.time')}>
              <option value="all">{t('commits.allTime')}</option>
              <option value="30">{t('commits.last30')}</option>
              <option value="90">{t('commits.last3Months')}</option>
              <option value="365">{t('commits.lastYear')}</option>
            </select>
          </label>
          <span className="commits__count">{t('commits.filtered', { count: filtered.length })}</span>
        </div>
      </div>
      <div className="commits__boundary-note">
        {repository.accessModel === 'free' ? (
          <><LockOpen size={12} />{t('reader.freeRepositoryBadge')}</>
        ) : (
          <><Lock size={12} />{t('commits.boundaryShort', { free: freeCount, locked: lockedCount })}</>
        )}
        <span>·</span>
        <span>{t('commits.metadataNote')}</span>
      </div>
      {filtered.length ? (
        <div className="commit-list">
          {filtered.map((commit) => {
            const access = evaluate({ kind: 'commit', committedAt: commit.committedAt })
            const author = userById(commit.authorId)
            const branch = branches.find((item) => item.id === commit.branchId)
            return (
              <button type="button" key={commit.id} className="commit-row" onClick={() => onSelectCommit(commit)}>
                <span className="commit-row__date">
                  <strong>{formatDate(commit.committedAt, { month: 'short', day: 'numeric', year: 'numeric' })}</strong>
                  <small>{formatRelative(commit.committedAt)}</small>
                </span>
                <span className="commit-row__main">
                  <span className="commit-row__message">{commit.message}</span>
                  <span className="commit-row__meta">
                    <img src={author?.avatar} alt="" />
                    {author?.name}
                    <code>{commit.shortHash}</code>
                    <span><GitBranch size={11} />{branch?.name}</span>
                    <span>{t('commits.filesChanged', { count: commit.changedFiles.length })}</span>
                    {access.allowed ? null : <span className="commit-row__lock"><Lock size={10} />{t('commits.subscriberOnly')}</span>}
                  </span>
                </span>
                <span className="commit-row__diff">
                  <span className="additions">+{commit.additions}</span>
                  <span className="deletions">−{commit.deletions}</span>
                </span>
                <span className={`commit-access ${access.allowed ? 'commit-access--free' : 'commit-access--locked'}`}>
                  {access.allowed ? <LockOpen size={11} /> : <Lock size={11} />}
                  {access.allowed ? t('commits.freeAccess') : t('commits.subscriberOnly')}
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={<GitCommit size={22} />} title={t('commits.noCommits')} body={t('commits.noCommitsBody')} />
      )}
      <p className="commits__note"><ShieldCheck size={13} />{t('commits.historyBody')}</p>
    </div>
  )
}

function AboutView({ repository, boundary, plans }: { repository: Repository; boundary: AccessBoundary; plans: SubscriptionPlan[] }) {
  const { userById } = useAppStore()
  const { t, formatDate, formatNumber, formatCurrency } = useI18n()
  const publisher = userById(repository.publisherId)
  return (
    <div className="about">
      <section className="about__section">
        <h2>{t('about.title')}</h2>
        <p>{repository.description}</p>
        <div className="about__topics">
          {repository.topics.map((topic) => <span className="topic-chip topic-chip--sm" key={topic}>{topic}</span>)}
        </div>
      </section>
      <section className="about__section">
        <h3>{t('about.publisher')}</h3>
        <Link to={`/publishers/${publisher?.username}`} className="about__publisher">
          <img src={publisher?.avatar} alt="" />
          <span>
            <strong>{publisher?.name}</strong>
            <small>@{publisher?.username}</small>
          </span>
          <ArrowUpRight size={14} />
        </Link>
        <p className="about__bio">{excerptFromMarkdown(publisher?.bio ?? '', 200)}</p>
      </section>
      <section className="about__section">
        <h3>{t('about.repository')}</h3>
        <dl className="about__dl">
          <div><dt>{t('about.defaultBranch')}</dt><dd><code>{repository.defaultBranch}</code></dd></div>
          <div><dt>{t('about.license')}</dt><dd>{repository.license}</dd></div>
          <div><dt>{t('about.accessModel')}</dt><dd>{repository.accessModel === 'paid' ? t('common.paidPublication') : t('common.freePublication')}</dd></div>
          <div><dt>{t('about.visibility')}</dt><dd>{repository.visibility === 'private' ? t('common.private') : t('common.public')}</dd></div>
          <div><dt>{t('about.created')}</dt><dd>{formatDate(repository.createdAt)}</dd></div>
          <div><dt>{t('about.updated')}</dt><dd>{formatDate(repository.updatedAt)}</dd></div>
          <div><dt>{t('about.freeAccessThrough')}</dt><dd>{repository.accessModel === 'free' ? t('about.everythingFree') : boundary.iso ? formatDate(boundary.iso) : t('access.noBoundary')}</dd></div>
          <div><dt>{t('access.readmeAlwaysFreeRow')}</dt><dd>{t('access.alwaysFree')}</dd></div>
          <div><dt>{t('about.videoIntroduction')}</dt><dd><Badge variant="demo">{t('about.future')}</Badge></dd></div>
        </dl>
      </section>
      <section className="about__section">
        <h3>{t('about.stats')}</h3>
        <div className="about__stats">
          <div><span>{t('about.views')}</span><strong>{formatNumber(repository.stats.views)}</strong></div>
          <div><span>{t('about.readers')}</span><strong>{formatNumber(repository.stats.readers)}</strong></div>
          <div><span>{t('about.commits')}</span><strong>{formatNumber(repository.commitCount)}</strong></div>
          <div><span>{t('about.files')}</span><strong>{formatNumber(repository.fileCount)}</strong></div>
          <div><span>{t('about.subscribers')}</span><strong>{formatNumber(repository.subscriberCount)}</strong></div>
          <div><span>{t('about.averageCompletion')}</span><strong>{formatPercent(repository.stats.completionRate)}</strong></div>
        </div>
      </section>
      {plans.length ? (
        <section className="about__section">
          <h3>{t('access.pricingTitle')}</h3>
          <div className="about__plans">
            {plans.map((plan) => (
              <div className="about__plan" key={plan.id}>
                <span>{plan.billingCycle === 'monthly' ? t('common.monthly') : t('common.yearly')}</span>
                <strong>{formatCurrency(plan.price, plan.currency)}<small>{plan.billingCycle === 'monthly' ? t('common.perMonth') : t('common.perYear')}</small></strong>
                {plan.description ? <p>{plan.description}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
