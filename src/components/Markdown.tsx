import { useState } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { Check, Copy } from '@phosphor-icons/react'
import { slugifyHeading } from '../lib/text'
import { useI18n } from '../i18n'

const nodeText = (node: React.ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (node && typeof node === 'object' && 'props' in node) {
    return nodeText((node as { props: { children?: React.ReactNode } }).props.children)
  }
  return ''
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const child = Array.isArray(children) ? children[0] : children
  const props = (child && typeof child === 'object' && 'props' in child)
    ? (child as { props: { className?: string; children?: React.ReactNode } }).props
    : { className: '', children: '' }
  const language = /language-([\w-]+)/.exec(props.className ?? '')?.[1] ?? 'text'
  const code = String(props.children ?? '').replace(/\n$/, '')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard may be unavailable in non-secure contexts; the code stays selectable.
    }
  }

  return (
    <div className="code-block">
      <div className="code-block__head">
        <span className="code-block__lang">{language}</span>
        <button type="button" className="code-block__copy" onClick={copy} aria-label={t('reader.copyCode')}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? t('common.copied') : t('reader.copyCode')}</span>
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  )
}

export function MarkdownContent({
  markdown,
  compact = false,
  onInternalLink,
  className = '',
}: {
  markdown: string
  compact?: boolean
  onInternalLink?: (path: string) => void
  className?: string
}) {
  const components: Components = {
    h1: ({ children }) => <h1 id={slugifyHeading(nodeText(children))} className="md-h1">{children}</h1>,
    h2: ({ children }) => <h2 id={slugifyHeading(nodeText(children))} className="md-h2">{children}</h2>,
    h3: ({ children }) => <h3 id={slugifyHeading(nodeText(children))} className="md-h3">{children}</h3>,
    h4: ({ children }) => <h5>{children}</h5>,
    h5: ({ children }) => <h6>{children}</h6>,
    h6: ({ children }) => <h6>{children}</h6>,
    p: ({ children }) => <p>{children}</p>,
    a: ({ href, children, title }) => {
      const target = href ?? ''
      if (target.startsWith('#')) {
        return (
          <a href={target} title={title} onClick={(event) => {
            const el = document.getElementById(target.slice(1))
            if (el) {
              event.preventDefault()
              el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
          }}>
            {children}
          </a>
        )
      }
      if (target.startsWith('http://') || target.startsWith('https://') || target.startsWith('mailto:')) {
        return (
          <a href={target} title={title} target="_blank" rel="noreferrer noopener">
            {children}
          </a>
        )
      }
      return (
        <a
          href={target}
          title={title}
          onClick={(event) => {
            event.preventDefault()
            if (onInternalLink) onInternalLink(target.replace(/^\.\//, ''))
          }}
        >
          {children}
        </a>
      )
    },
    img: ({ src, alt }) => (
      <span className="markdown__figure">
        <img src={typeof src === 'string' ? src : ''} alt={alt ?? ''} loading="lazy" />
        {alt ? <span className="markdown__figure-caption">{alt}</span> : null}
      </span>
    ),
    blockquote: ({ children }) => <blockquote>{children}</blockquote>,
    table: ({ children }) => (
      <div className="markdown__table-wrap">
        <table>{children}</table>
      </div>
    ),
    code: ({ className, children, ...props }) => {
      const isBlock = Boolean(className) || String(children).includes('\n')
      return (
        <code className={isBlock ? `markdown__code-block ${className ?? ''}` : 'markdown__inline-code'} {...props}>
          {children}
        </code>
      )
    },
    pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
    hr: () => <hr className="markdown__rule" />,
    input: (props) => <input {...props} disabled />,
  }

  return (
    <div className={`markdown ${compact ? 'markdown--compact' : ''} ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  )
}
