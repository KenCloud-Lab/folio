import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  ChatCircle,
  Heart,
  Lightbulb,
  MagnifyingGlass,
  PaperPlaneTilt,
  Plus,
  ThumbsDown,
  ThumbsUp,
  X,
} from '@phosphor-icons/react'
import type {
  Discussion,
  DiscussionReference,
  DiscussionStatus,
  DiscussionType,
  ReactionKey,
  Repository,
} from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { excerptFromMarkdown } from '../lib/text'
import { Avatar, EmptyState, Modal, useToast } from './ui'
import { MarkdownContent } from './Markdown'

type SortMode = 'updated' | 'newest' | 'discussed'
type StatusFilter = 'all' | DiscussionStatus
type TypeFilter = 'all' | DiscussionType

const TYPES: DiscussionType[] = ['question', 'idea', 'feedback', 'research']
const STATUSES: DiscussionStatus[] = ['open', 'closed']

function ReactionBar({
  reactions,
  onToggle,
  small = false,
}: {
  reactions: { key: ReactionKey; userIds: string[] }[]
  onToggle: (key: ReactionKey) => void
  small?: boolean
}) {
  const { t } = useI18n()
  const { currentUser } = useAppStore()
  const items: Array<{ key: ReactionKey; icon: React.ReactNode }> = [
    { key: 'like', icon: <ThumbsUp size={small ? 12 : 14} /> },
    { key: 'heart', icon: <Heart size={small ? 12 : 14} /> },
    { key: 'insight', icon: <Lightbulb size={small ? 12 : 14} /> },
    { key: 'disagree', icon: <ThumbsDown size={small ? 12 : 14} /> },
  ]
  return (
    <div className={`reaction-bar ${small ? 'reaction-bar--small' : ''}`}>
      {items.map(({ key, icon }) => {
        const reaction = reactions.find((item) => item.key === key)
        const count = reaction?.userIds.length ?? 0
        const active = reaction?.userIds.includes(currentUser.id) ?? false
        return (
          <button
            key={key}
            type="button"
            className={`reaction ${active ? 'reaction--active' : ''}`}
            onClick={() => onToggle(key)}
            aria-pressed={active}
            aria-label={t(`discussions.reaction.${key}`)}
            title={t(`discussions.reaction.${key}`)}
          >
            {icon}
            <span>{count}</span>
          </button>
        )
      })}
    </div>
  )
}

export function DiscussionsView({
  repository,
  onOpenFile,
  onOpenCommit,
}: {
  repository: Repository
  onOpenFile: (path: string) => void
  onOpenCommit: (commitId: string) => void
}) {
  const {
    db,
    currentUser,
    userById,
    filesForRepository,
    commitsForRepository,
    createDiscussion,
    setDiscussionStatus,
    addDiscussionComment,
    toggleDiscussionReaction,
    toggleCommentReaction,
  } = useAppStore()
  const { t, formatDate, formatRelative } = useI18n()
  const { toast } = useToast()

  const discussions = useMemo(
    () => db.discussions.filter((discussion) => discussion.repositoryId === repository.id),
    [db.discussions, repository.id],
  )
  const commits = commitsForRepository(repository.id)
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [sort, setSort] = useState<SortMode>('updated')
  const [composerOpen, setComposerOpen] = useState(false)
  const [replyTo, setReplyTo] = useState('')

  const typeLabel = (type: DiscussionType) => t(`discussions.type.${type}`)
  const statusLabel = (status: DiscussionStatus) => t(`discussions.status.${status}`)

  const referenceLabel = (reference: DiscussionReference | null): string => {
    if (!reference || reference.type === 'repository') return t('discussions.wholeRepository')
    if (reference.type === 'file') return reference.path ?? t('discussions.referenceFile')
    const commit = commits.find((item) => item.id === reference.commitId)
    return commit ? `${commit.shortHash} · ${commit.message.slice(0, 48)}` : t('discussions.referenceCommit')
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = discussions.filter((discussion) => {
      if (statusFilter !== 'all' && discussion.status !== statusFilter) return false
      if (typeFilter !== 'all' && discussion.type !== typeFilter) return false
      if (!needle) return true
      const author = userById(discussion.authorId)
      return [discussion.title, discussion.description, discussion.labels.join(' '), author?.name ?? '', author?.username ?? '']
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
    return list.sort((a, b) => {
      if (sort === 'newest') return Date.parse(b.createdAt) - Date.parse(a.createdAt)
      if (sort === 'discussed') return b.comments.length - a.comments.length || Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
    })
  }, [discussions, query, statusFilter, typeFilter, sort, userById])

  const selected = discussions.find((discussion) => discussion.id === selectedId)

  const openNew = () => setComposerOpen(true)

  if (selected) {
    const author = userById(selected.authorId)
    const canManage = currentUser.id === selected.authorId || currentUser.id === repository.publisherId
    return (
      <div className="discussions">
        <button type="button" className="discussion-back" onClick={() => { setSelectedId(''); setReplyTo(''); window.scrollTo({ top: 0, behavior: 'auto' }) }}>
          <ArrowLeft size={14} />{t('discussions.back')}
        </button>

        <header className="discussion-detail__head">
          <div className="discussion-detail__badges">
            <span className={`discussion-type discussion-type--${selected.type}`}>{typeLabel(selected.type)}</span>
            <span className={`discussion-status discussion-status--${selected.status}`}>{statusLabel(selected.status)}</span>
          </div>
          <h1>{selected.title}</h1>
          <div className="discussion-detail__byline">
            <Avatar src={author?.avatar} name={author?.name ?? ''} size="xs" />
            <strong>{author?.name}</strong>
            <span>@{author?.username}</span>
            <span>·</span>
            <span>{t('discussions.created', { date: formatDate(selected.createdAt) })}</span>
          </div>
          <div className="discussion-detail__tools">
            {selected.reference ? (
              selected.reference.type === 'file' && selected.reference.path ? (
                <button type="button" className="discussion-ref" onClick={() => onOpenFile(selected.reference!.path!)}>
                  <ArrowUpRight size={12} />{referenceLabel(selected.reference)}
                </button>
              ) : selected.reference.type === 'commit' && selected.reference.commitId ? (
                <button type="button" className="discussion-ref" onClick={() => onOpenCommit(selected.reference!.commitId!)}>
                  <ArrowUpRight size={12} />{referenceLabel(selected.reference)}
                </button>
              ) : (
                <span className="discussion-ref"><ArrowUpRight size={12} />{referenceLabel(selected.reference)}</span>
              )
            ) : null}
            {selected.labels.map((label) => <span className="discussion-label" key={label}>{label}</span>)}
            {canManage ? (
              <button
                type="button"
                className="button button--secondary button--sm discussion-detail__status-button"
                onClick={() => {
                  const next: DiscussionStatus = selected.status === 'open' ? 'closed' : 'open'
                  setDiscussionStatus(selected.id, next)
                  toast(t(next === 'closed' ? 'discussions.closedToast' : 'discussions.reopenedToast'), 'success')
                }}
              >
                {selected.status === 'open' ? t('discussions.close') : t('discussions.reopen')}
              </button>
            ) : null}
          </div>
        </header>

        <section className="discussion-detail__body">
          <MarkdownContent markdown={selected.description} />
        </section>

        <div className="discussion-detail__reactions">
          <ReactionBar
            reactions={selected.reactions}
            onToggle={(key) => toggleDiscussionReaction(selected.id, key)}
          />
        </div>

        <section className="discussion-comments">
          <h2>{t('discussions.comments')} <span>{selected.comments.length}</span></h2>
          {selected.comments.length ? [...selected.comments].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)).map((comment) => {
            const commentAuthor = userById(comment.authorId)
            return (
              <article className="discussion-comment" key={comment.id}>
                <Avatar src={commentAuthor?.avatar} name={commentAuthor?.name ?? ''} size="sm" />
                <div className="discussion-comment__main">
                  <div className="discussion-comment__head">
                    <strong>{commentAuthor?.name}</strong>
                    <span>@{commentAuthor?.username}</span>
                    <span>·</span>
                    <span>{formatRelative(comment.createdAt)}</span>
                  </div>
                  <div className="discussion-comment__body">
                    <MarkdownContent markdown={comment.body} compact />
                  </div>
                  <div className="discussion-comment__actions">
                    <ReactionBar
                      reactions={comment.reactions}
                      small
                      onToggle={(key) => toggleCommentReaction(selected.id, comment.id, key)}
                    />
                    <button type="button" className="discussion-reply" onClick={() => setReplyTo(commentAuthor?.username ?? '')}>
                      {t('discussions.reply')}
                    </button>
                  </div>
                </div>
              </article>
            )
          }) : <p className="discussion-empty-comments">{t('discussions.noComments')}</p>}
        </section>

        <CommentComposer
          replyTo={replyTo}
          onCancelReply={() => setReplyTo('')}
          onSubmit={(body) => {
            addDiscussionComment(selected.id, body)
            toast(t('discussions.commentAdded'), 'success')
            setReplyTo('')
          }}
          t={t}
        />
      </div>
    )
  }

  return (
    <div className="discussions">
      <header className="discussions__head">
        <div>
          <h2>
            {t('discussions.title')}
            <span className="discussions__count">{discussions.length}</span>
          </h2>
          <p>{t('discussions.subtitle')}</p>
        </div>
        <button type="button" className="button button--primary button--sm" onClick={openNew}>
          <Plus size={14} />{t('discussions.new')}
        </button>
      </header>

      <div className="discussions__toolbar">
        <label className="discussions__search">
          <MagnifyingGlass size={14} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('discussions.searchPlaceholder')}
            aria-label={t('discussions.searchPlaceholder')}
          />
        </label>
        <div className="discussions__status" role="group" aria-label={t('discussions.status.open')}>
          {(['all', ...STATUSES] as StatusFilter[]).map((status) => (
            <button
              key={status}
              type="button"
              className={statusFilter === status ? 'is-active' : ''}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'all' ? t('discussions.all') : statusLabel(status)}
            </button>
          ))}
        </div>
        <label className="discussions__select">
          <span>{t('discussions.sort')}</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)} aria-label={t('discussions.sort')}>
            <option value="updated">{t('discussions.sortUpdated')}</option>
            <option value="newest">{t('discussions.sortNewest')}</option>
            <option value="discussed">{t('discussions.sortDiscussed')}</option>
          </select>
        </label>
        <label className="discussions__select">
          <span>{t('discussions.typeField')}</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as TypeFilter)} aria-label={t('discussions.typeField')}>
            <option value="all">{t('discussions.allTypes')}</option>
            {TYPES.map((type) => <option value={type} key={type}>{typeLabel(type)}</option>)}
          </select>
        </label>
      </div>

      <div className="discussions__result-line">{t('discussions.count', { count: filtered.length })}</div>

      {discussions.length === 0 ? (
        <EmptyState
          icon={<ChatCircle size={22} />}
          title={t('discussions.emptyTitle')}
          body={t('discussions.emptyBody')}
          action={<button type="button" className="button button--secondary button--sm" onClick={openNew}><Plus size={13} />{t('discussions.new')}</button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MagnifyingGlass size={22} />}
          title={t('discussions.noResultsTitle')}
          body={t('discussions.noResultsBody')}
          action={<button type="button" className="button button--secondary button--sm" onClick={() => { setQuery(''); setStatusFilter('all'); setTypeFilter('all') }}>{t('discussions.clearFilters')}</button>}
        />
      ) : (
        <div className="discussions__list">
          {filtered.map((discussion) => {
            const author = userById(discussion.authorId)
            return (
              <button
                type="button"
                className="discussion-row"
                key={discussion.id}
                onClick={() => { setSelectedId(discussion.id); setReplyTo(''); window.scrollTo({ top: 0, behavior: 'auto' }) }}
              >
                <Avatar src={author?.avatar} name={author?.name ?? ''} size="sm" />
                <span className="discussion-row__main">
                  <span className="discussion-row__byline">
                    <strong>{author?.name}</strong>
                    <span>@{author?.username}</span>
                    <span>·</span>
                    <span>{formatRelative(discussion.updatedAt)}</span>
                  </span>
                  <span className="discussion-row__title">{discussion.title}</span>
                  <span className="discussion-row__desc">{excerptFromMarkdown(discussion.description, 240)}</span>
                  <span className="discussion-row__meta">
                    <span className={`discussion-type discussion-type--${discussion.type}`}>{typeLabel(discussion.type)}</span>
                    {discussion.reference ? <span className="discussion-ref discussion-ref--inline"><ArrowUpRight size={11} />{referenceLabel(discussion.reference)}</span> : null}
                    <span className="discussion-row__replies"><ChatCircle size={12} />{t('discussions.replies', { count: discussion.comments.length })}</span>
                    {discussion.labels.slice(0, 2).map((label) => <span className="discussion-label" key={label}>{label}</span>)}
                    <span className={`discussion-status discussion-status--${discussion.status}`}>{statusLabel(discussion.status)}</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      <NewDiscussionModal
        open={composerOpen}
        repository={repository}
        onClose={() => setComposerOpen(false)}
        onCreated={() => {
          setQuery('')
          setStatusFilter('all')
          setTypeFilter('all')
          setSort('newest')
        }}
        createDiscussion={createDiscussion}
        filesForRepository={filesForRepository}
        commitsForRepository={commitsForRepository}
      />
    </div>
  )
}

function CommentComposer({
  replyTo,
  onCancelReply,
  onSubmit,
  t,
}: {
  replyTo: string
  onCancelReply: () => void
  onSubmit: (body: string) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}) {
  const [body, setBody] = useState('')
  const [preview, setPreview] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  return (
    <form
      className="discussion-composer"
      onSubmit={(event) => {
        event.preventDefault()
        if (!body.trim()) return
        onSubmit(body.trim())
        setBody('')
        setPreview(false)
      }}
    >
      {replyTo ? (
        <div className="discussion-composer__reply">
          <span>{t('discussions.replyingTo', { name: replyTo })}</span>
          <button type="button" onClick={onCancelReply} aria-label={t('discussions.cancelReply')}><X size={12} /></button>
        </div>
      ) : null}
      <div className="discussion-composer__tabs">
        <button type="button" className={!preview ? 'is-active' : ''} onClick={() => setPreview(false)}>{t('discussions.write')}</button>
        <button type="button" className={preview ? 'is-active' : ''} onClick={() => setPreview(true)}>{t('discussions.preview')}</button>
        <span className="discussion-composer__hint">{t('discussions.markdownHint')}</span>
      </div>
      {preview ? (
        <div className="discussion-composer__preview">
          {body.trim() ? <MarkdownContent markdown={body} compact /> : <span>{t('discussions.commentPlaceholder')}</span>}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={t('discussions.commentPlaceholder')}
          rows={4}
          onFocus={() => { if (replyTo && !body) textareaRef.current?.setSelectionRange(0, 0) }}
        />
      )}
      <div className="discussion-composer__actions">
        <button type="submit" className="button button--primary button--sm" disabled={!body.trim()}>
          <PaperPlaneTilt size={13} />{t('discussions.addComment')}
        </button>
      </div>
    </form>
  )
}

function NewDiscussionModal({
  open,
  repository,
  onClose,
  onCreated,
  createDiscussion,
  filesForRepository,
  commitsForRepository,
}: {
  open: boolean
  repository: Repository
  onClose: () => void
  onCreated: () => void
  createDiscussion: ReturnType<typeof useAppStore>['createDiscussion']
  filesForRepository: ReturnType<typeof useAppStore>['filesForRepository']
  commitsForRepository: ReturnType<typeof useAppStore>['commitsForRepository']
}) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState<DiscussionType>('question')
  const [refType, setRefType] = useState<'repository' | 'file' | 'commit'>('repository')
  const [filePath, setFilePath] = useState('')
  const [commitId, setCommitId] = useState('')
  const [labels, setLabels] = useState('')
  const [error, setError] = useState('')

  const files = useMemo(() => {
    const seen = new Set<string>()
    return filesForRepository(repository.id)
      .filter((file) => file.type === 'file' && !seen.has(file.path) && seen.add(file.path))
      .sort((a, b) => a.path.localeCompare(b.path))
  }, [filesForRepository, repository.id])
  const commits = useMemo(
    () => [...commitsForRepository(repository.id)].sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt)),
    [commitsForRepository, repository.id],
  )

  const reset = () => {
    setTitle('')
    setDescription('')
    setType('question')
    setRefType('repository')
    setFilePath('')
    setCommitId('')
    setLabels('')
    setError('')
  }

  const submit = () => {
    if (!title.trim() || !description.trim()) {
      setError(t('discussions.required'))
      return
    }
    const reference: DiscussionReference | null = refType === 'file'
      ? (filePath || files[0]?.path ? { type: 'file', path: filePath || files[0].path } : null)
      : refType === 'commit'
        ? (commitId || commits[0]?.id ? { type: 'commit', commitId: commitId || commits[0].id } : null)
        : { type: 'repository' }
    createDiscussion({
      repositoryId: repository.id,
      title,
      description,
      type,
      reference,
      labels: labels.split(',').map((label) => label.trim()).filter(Boolean),
    })
    toast(t('discussions.createdToast'), 'success')
    onCreated()
    onClose()
    reset()
  }

  return (
    <Modal
      open={open}
      onClose={() => { onClose(); reset() }}
      title={t('discussions.createTitle')}
      subtitle={t('discussions.createSubtitle')}
      size="lg"
      footer={
        <>
          <button type="button" className="button button--secondary" onClick={() => { onClose(); reset() }}>{t('discussions.cancel')}</button>
          <button type="button" className="button button--primary" onClick={submit}>{t('discussions.create')}</button>
        </>
      }
    >
      <div className="discussion-form">
        <label className="form-field">
          <span>{t('discussions.titleField')}</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('discussions.titlePlaceholder')} />
        </label>
        <label className="form-field">
          <span>{t('discussions.descriptionField')}</span>
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t('discussions.descriptionPlaceholder')} rows={6} />
          <small>{t('discussions.markdownHint')}</small>
        </label>
        <div className="discussion-form__row">
          <label className="form-field">
            <span>{t('discussions.typeField')}</span>
            <select value={type} onChange={(event) => setType(event.target.value as DiscussionType)}>
              {TYPES.map((item) => <option value={item} key={item}>{t(`discussions.type.${item}`)}</option>)}
            </select>
          </label>
          <label className="form-field">
            <span>{t('discussions.referenceField')}</span>
            <select value={refType} onChange={(event) => setRefType(event.target.value as typeof refType)}>
              <option value="repository">{t('discussions.referenceRepository')}</option>
              <option value="file">{t('discussions.referenceFile')}</option>
              <option value="commit">{t('discussions.referenceCommit')}</option>
            </select>
          </label>
        </div>
        {refType === 'file' ? (
          <label className="form-field">
            <span>{t('discussions.selectFile')}</span>
            <select value={filePath || files[0]?.path || ''} onChange={(event) => setFilePath(event.target.value)}>
              {files.map((file) => <option value={file.path} key={file.path}>{file.path}</option>)}
            </select>
          </label>
        ) : null}
        {refType === 'commit' ? (
          <label className="form-field">
            <span>{t('discussions.selectCommit')}</span>
            <select value={commitId || commits[0]?.id || ''} onChange={(event) => setCommitId(event.target.value)}>
              {commits.map((commit) => <option value={commit.id} key={commit.id}>{commit.shortHash} · {commit.message.slice(0, 64)}</option>)}
            </select>
          </label>
        ) : null}
        <label className="form-field">
          <span>{t('discussions.labelsField')}</span>
          <input value={labels} onChange={(event) => setLabels(event.target.value)} placeholder={t('discussions.labelsPlaceholder')} />
        </label>
        {error ? <p className="discussion-form__error">{error}</p> : null}
      </div>
    </Modal>
  )
}
