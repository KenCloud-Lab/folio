import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ImageOff, X } from 'lucide-react'
import type { Repository } from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useToast } from './ui'

function resolveRepository(input: string, repositories: Repository[]): Repository | null {
  let value = input.trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value)
      value = url.pathname.startsWith('/r/') ? url.pathname.slice(3) : url.pathname.replace(/^\//, '')
    } catch {
      return null
    }
  } else if (value.startsWith('/r/')) {
    value = value.slice(3)
  } else if (/^github\.com\//i.test(value)) {
    value = value.slice('github.com/'.length)
  }
  value = value.split('?')[0].split('#')[0].replace(/\/+$/, '').replace(/\.git$/, '')
  if (!value) return null
  const normalized = value.toLowerCase()
  return repositories.find(
    (repository) => repository.fullName.toLowerCase() === normalized || repository.slug.toLowerCase() === normalized,
  ) ?? null
}

export function ComposePostDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, currentUser, createPost } = useAppStore()
  const { t } = useI18n()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [content, setContent] = useState('')
  const [repositoryInput, setRepositoryInput] = useState('')
  const [coverFailed, setCoverFailed] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const selectedRepository = useMemo(
    () => resolveRepository(repositoryInput, db.repositories),
    [repositoryInput, db.repositories],
  )
  const repositoryMissing = Boolean(repositoryInput.trim()) && !selectedRepository
  const canPublish = Boolean(selectedRepository || content.trim()) && !repositoryMissing

  useEffect(() => {
    if (!open) return
    setContent('')
    setRepositoryInput('')
    setCoverFailed(false)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = requestAnimationFrame(() => textareaRef.current?.focus())
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => { setCoverFailed(false) }, [selectedRepository?.id])

  if (!open) return null

  const publish = () => {
    if (!canPublish) return
    createPost({ content: content.trim(), repositoryId: selectedRepository?.id ?? null })
    toast(t('compose.posted'), 'success')
    onClose()
    navigate('/')
  }

  const title = selectedRepository?.displayTitle || selectedRepository?.name || ''

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal modal--lg compose-modal" role="dialog" aria-modal="true" aria-labelledby="compose-title">
        <header className="modal__header">
          <div>
            <h2 id="compose-title">{t('compose.title')}</h2>
            <p>{t('compose.subtitle')}</p>
          </div>
          <button type="button" className="compose-close" onClick={onClose} aria-label={t('common.close')} title={t('common.close')}>
            <X size={18} />
          </button>
        </header>

        <div className="modal__body compose-body">
          <div className="compose-author">
            <img src={currentUser.avatar} alt="" />
            <strong>{currentUser.name}</strong>
          </div>

          <textarea
            ref={textareaRef}
            className="compose-textarea"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={t('compose.placeholder')}
            rows={5}
            maxLength={1000}
          />

          <div className="compose-field">
            <label htmlFor="compose-repository">{t('compose.repositoryLabel')}</label>
            <input
              id="compose-repository"
              list="compose-repository-options"
              value={repositoryInput}
              onChange={(event) => setRepositoryInput(event.target.value)}
              placeholder={t('compose.repositoryPlaceholder')}
              autoComplete="off"
            />
            <datalist id="compose-repository-options">
              {db.repositories.map((repository) => (
                <option key={repository.id} value={repository.fullName}>{repository.displayTitle || repository.name}</option>
              ))}
            </datalist>
            <span className="compose-hint">{t('compose.repositoryHint')}</span>
            {repositoryMissing ? <span className="compose-error">{t('compose.repositoryNotFound')}</span> : null}
            {selectedRepository ? (
              <div className="compose-selected">
                <span>{selectedRepository.fullName}</span>
                <button type="button" onClick={() => setRepositoryInput('')}>
                  <X size={13} />{t('compose.removeRepository')}
                </button>
              </div>
            ) : null}
          </div>

          {(content.trim() || selectedRepository) ? (
            <div className="compose-preview">
              <span className="compose-preview__label">{t('compose.preview')}</span>
              {content.trim() ? <p className="compose-preview__text">{content.trim()}</p> : null}
              {selectedRepository ? (
                <div className="bfeed-repo-card compose-repo-card">
                  <div className="bfeed-repo-card__cover">
                    {!coverFailed ? (
                      <img
                        src={selectedRepository.coverImage}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setCoverFailed(true)}
                      />
                    ) : (
                      <div className="compose-cover-fallback">
                        <ImageOff size={18} />
                        <span>{title}</span>
                      </div>
                    )}
                  </div>
                  <div className="bfeed-repo-card__body">
                    <div className="bfeed-repo-card__title-row">
                      <span className="bfeed-repo-card__title">{title}</span>
                    </div>
                    {selectedRepository.description ? (
                      <p className="bfeed-repo-card__description">{selectedRepository.description}</p>
                    ) : null}
                    <span className="bfeed-repo-card__source">github.com / {selectedRepository.fullName}</span>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <footer className="modal__footer compose-footer">
          <span className="compose-hint">{t('compose.postHint')}</span>
          <button type="button" className="button button--secondary button--sm" onClick={onClose}>{t('common.cancel')}</button>
          <button type="button" className="button button--primary button--sm" onClick={publish} disabled={!canPublish}>{t('compose.publish')}</button>
        </footer>
      </div>
    </div>
  )
}
