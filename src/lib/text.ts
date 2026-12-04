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

export const extractFirstImage = (markdown: string): { src: string; alt: string } | null => {
  const pattern = /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g
  const badge = /(shields\.io|badgen\.net|badge|vercel\.com\/button|netlify\.com\/img|star-history)/i
  let match: RegExpExecArray | null
  while ((match = pattern.exec(markdown))) {
    if (!badge.test(match[2])) return { alt: match[1], src: match[2] }
  }
  return null
}
