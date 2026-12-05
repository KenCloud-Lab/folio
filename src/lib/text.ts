export interface MarkdownHeading {
  id: string
  text: string
  level: number
}

export const slugifyHeading = (text: string): string =>
  text
    .toLowerCase()
    .trim()
    .replace(/[`*_~[\]()#>!]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

export const extractHeadings = (markdown: string): MarkdownHeading[] => {
  const headings: MarkdownHeading[] = []
  const seen = new Map<string, number>()
  let inCodeBlock = false
  for (const line of markdown.split('\n')) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock
      continue
    }
    if (inCodeBlock) continue
    const match = /^(#{1,3})\s+(.+)$/.exec(line.trim())
    if (!match) continue
    const text = match[2].replace(/[*_`~[\]]/g, '').trim()
    if (!text) continue
    const base = slugifyHeading(text)
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    const id = count > 0 ? `${base}-${count}` : base
    headings.push({ id, text, level: match[1].length })
  }
  return headings
}

export const stripMarkdown = (markdown: string): string => {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/\$[^$]*\$/g, ' ')
    .replace(/[*_~`]/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n\n')
    .trim()
}

export const excerptFromMarkdown = (markdown: string, length = 180): string => {
  const cleaned = stripMarkdown(markdown)
  const paragraphs = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 60 && !line.startsWith('http'))
  const source = paragraphs[0] ?? cleaned
  if (source.length <= length) return source
  return `${source.slice(0, length).replace(/\s+\S*$/, '')}…`
}

export const readmePreviewLines = (markdown: string, length = 160): string => {
  const noImages = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return noImages.length > length ? `${noImages.slice(0, length).replace(/\s+\S*$/, '')}…` : noImages
}

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const formatPercent = (value: number, digits = 0): string =>
  `${(value * 100).toFixed(digits)}%`

export const titleCase = (value: string): string =>
  value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

export const initials = (name: string): string =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

export const pluralize = (count: number, singular: string, plural = `${singular}s`): string =>
  count === 1 ? singular : plural

export const yearMonth = (iso: string): { year: number; month: number } => {
  const date = new Date(iso)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export const monthKey = (iso: string): string => {
  const date = new Date(iso)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}


export const textMatches = (haystack: string, query: string): boolean => {
  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return true
  const normalizedHaystack = haystack.toLowerCase()
  if (/\s/.test(normalizedQuery)) return normalizedHaystack.includes(normalizedQuery)
  const escaped = normalizedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  try {
    const endBoundary = normalizedQuery.length <= 3 ? '(?=$|[^\\p{L}\\p{N}])' : ''
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}${endBoundary}`, 'iu').test(normalizedHaystack)
  } catch {
    return normalizedHaystack.includes(normalizedQuery)
  }
}

export const extractMeaningfulImage = (markdown: string): { src: string; alt: string } | null => {
  const pattern = /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g
  const decorative = /(badge|shields\.io|badgen|hits|star-history|creativecommons|logo|icon|avatar|button|social|header|banner|sponsor|license|coverage|build-status|manhours|\/ico\/|favicon|qrcode|qr-code|wechat|gongzhong|public-account|promo|download-as-zip|v2ex\.co|imgur\.com)/i
  let match: RegExpExecArray | null
  while ((match = pattern.exec(markdown))) {
    const alt = match[1]
    const src = match[2]
    if (/^data:/i.test(src)) continue
    if (/\.gif(\?|$)/i.test(src)) continue
    if (decorative.test(src) || decorative.test(alt)) continue
    return { src, alt }
  }
  return null
}

const normalizePreviewText = (value: string): string =>
  value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const truncatePreview = (text: string, limit: number): string => {
  if (text.length <= limit) return text
  const slice = text.slice(0, limit).trim()
  const sentenceEnds = [...slice.matchAll(/[.!?。！？](?:\s|$)/g)]
  const last = sentenceEnds[sentenceEnds.length - 1]
  if (last && (last.index ?? 0) > 80) return slice.slice(0, (last.index ?? 0) + 1).trim()
  const lastSpace = slice.lastIndexOf(' ')
  return `${(lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trim()}…`
}

/**
 * Select an editorial README preview instead of blindly slicing the file.
 * It skips badge/TOC/install/contribution/license blocks, prefers a real
 * introductory paragraph, and drops the preview when it duplicates the
 * repository description.
 */
export const extractReadmePreview = (markdown: string, description = '', limit = 240): string => {
  let source = markdown.replace(/\r/g, '')
  source = source.replace(/^---[\s\S]*?---\s*/, '')
  source = source.replace(/<!--[\s\S]*?-->/g, ' ')
  source = source.replace(/<details[\s\S]*?<\/details>/gi, ' ')
  source = source.replace(/```[\s\S]*?```/g, '\n\n')
  source = source.replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, ' ')
  source = source.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  source = source.replace(/^\[[^\]]+\]:\s*\S+.*$/gm, ' ')
  source = source.replace(/<[^>]*>/g, ' ')

  const blocks = source.split(/\n{2,}/)
  const skipSection = /^(table of contents|contents|installation|install|setup|usage|contributing|contribution|license|licence|credits|acknowledg|changelog|faq|support|sponsor|sponsors|star history|references?|related|resources?)\b/i
  const skipPromo = /(sponsor|sponsored|special thanks|open source work is supported|support me|check out my|my (macos|ios|android) app|buy me|affiliate|patreon|advertisement|apilayer|unified suite|one dashboard|one api key|欢迎\s*star|点个\s*star|star\s*支持|公众号|扫码|关注公众号|join our discord|community calls|easy-to-read website|clicking on \.|付费订阅墙|未翻译[^。]*付费|付费[^。]*未翻译)/i
  const startsWithCommand = /^(npm|yarn|pnpm|npx|git clone|pip|pip3|docker|brew|curl|wget|cd |mkdir|sudo|composer|go get|cargo)\b/i
  const descriptionNormalized = normalizePreviewText(description)
  let section = ''

  for (const raw of blocks) {
    let block = raw.trim()
    if (!block) continue
    const heading = /^(#{1,6})[ \t]+(.+)$/m.exec(block)
    if (heading) {
      section = heading[2].replace(/[*_`#[\]]/g, '').trim()
      block = block.replace(/^#{1,6}[ \t]+.*$/gm, '').trim()
    }
    if (!block) continue
    if (skipSection.test(section)) continue
    if (/^(?:[-*+]\s|\d+\.\s|\||>|<\/?[a-z])/im.test(block)) continue

    const linkCount = (block.match(/\]\(/g) ?? []).length
    const withoutLinks = block.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    const clean = withoutLinks.replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim()
    if (clean.length < 60) continue
    if (linkCount >= 2 && clean.split(/\s+/).length < 30) continue
    const separators = (clean.match(/[∙·|]/g) ?? []).length
    if (separators >= 4 && clean.length < 400) continue
    if ((block.match(/\n/g) ?? []).length >= 3 && clean.length < 500) continue
    if (/^[^\n]{2,}\s+[=\-]{3,}/.test(block)) continue
    if (/^search the list at\b/i.test(clean)) continue
    if (skipPromo.test(clean)) continue
    if (startsWithCommand.test(clean)) continue
    if (/\b(badges?|shields\.io|sponsors?|contributors?|license)\b/i.test(clean) && clean.length < 220) continue

    if (descriptionNormalized) {
      const candidate = normalizePreviewText(clean)
      if (descriptionNormalized.length > 40 && (candidate.includes(descriptionNormalized) || descriptionNormalized.includes(candidate))) continue
      const descriptionTokens = new Set(descriptionNormalized.split(' ').filter((token) => token.length > 3))
      const candidateTokens = new Set(candidate.split(' ').filter((token) => token.length > 3))
      if (descriptionTokens.size && candidateTokens.size) {
        let intersection = 0
        descriptionTokens.forEach((token) => { if (candidateTokens.has(token)) intersection += 1 })
        if (intersection / Math.min(descriptionTokens.size, candidateTokens.size) >= 0.65) continue
      }
    }
    return truncatePreview(clean, limit)
  }
  return ''
}


/** Bluesky-style compact engagement numbers: 114, 2.9K, 9.1K, 1.2M. */
export const formatCompactCount = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) return ''
  if (value < 1000) return String(Math.round(value))
  const units = [
    { size: 1_000_000_000, suffix: 'B' },
    { size: 1_000_000, suffix: 'M' },
    { size: 1_000, suffix: 'K' },
  ]
  const unit = units.find((candidate) => value >= candidate.size)!
  const scaled = value / unit.size
  const digits = scaled >= 100 ? 0 : 1
  return `${scaled.toFixed(digits).replace(/\.0$/, '')}${unit.suffix}`
}
