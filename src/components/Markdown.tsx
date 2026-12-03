import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { slugifyHeading } from '../lib/text'

const nodeText = (node: React.ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (node && typeof node === 'object' && 'props' in node) {
    return nodeText((node as { props: { children?: React.ReactNode } }).props.children)
  }
  return ''
}

export function MarkdownContent({
  markdown,
  compact = false,
  onInternalLink,
}: {
  markdown: string
  compact?: boolean
  onInternalLink?: (path: string) => void
}) {
  const components: Components = {
    h1: ({ children }) => <h1 id={slugifyHeading(nodeText(children))}>{children}</h1>,
    h2: ({ children }) => <h2 id={slugifyHeading(nodeText(children))}>{children}</h2>,
    h3: ({ children }) => <h3 id={slugifyHeading(nodeText(children))}>{children}</h3>,
    h4: ({ children }) => <h4>{children}</h4>,
    h5: ({ children }) => <h5>{children}</h5>,
    h6: ({ children }) => <h6>{children}</h6>,
    p: ({ children }) => <p>{children}</p>,
    a: ({ href, children, title }) => {
      const target = href ?? ''
      if (target.startsWith('#')) {
        return (
          <a href={target} title={title} className="markdown__anchor">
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
          className="markdown__internal-link"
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
    pre: ({ children }) => <pre className="markdown__pre">{children}</pre>,
    hr: () => <hr className="markdown__rule" />,
    input: (props) => <input {...props} disabled />,
  }

  return (
    <div className={`markdown ${compact ? 'markdown--compact' : ''}`}>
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
