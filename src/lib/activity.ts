import type { Commit, Repository } from '../mock/types'

export type ActivityKind = 'new_content' | 'documentation' | 'new_research' | 'code'

export interface RepositoryActivity {
  date: string | null
  message: string | null
  kind: ActivityKind | null
  filesChanged: number
  additions: number
  deletions: number
  isCommit: boolean
}

const DOC_EXTENSIONS = new Set(['md', 'mdx', 'rst', 'txt', 'adoc'])
const CODE_EXTENSIONS = new Set([
  'ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'vue', 'py', 'go', 'rs', 'java', 'kt',
  'swift', 'c', 'h', 'cpp', 'hpp', 'cs', 'rb', 'php', 'sh', 'bash', 'css', 'scss',
  'html', 'json', 'yml', 'yaml', 'toml', 'sql',
])

const extensionOf = (path: string): string => path.split('.').pop()?.toLowerCase() ?? ''

/**
 * Turn real commit data into an editorial activity signal. Technical or
 * auto-generated messages are discarded rather than shown as content updates.
 */
const cleanCommitMessage = (raw: string): string | null => {
  const line = raw.split('\n')[0].trim()
  if (!line) return null
  if (/(dependabot|renovate|auto[- ]?update|automatic|skip ci|signed-off-by|uncommited|localize|localise)/i.test(line)) return null
  if (/^(feat|fix|chore|ci|build|test|style|refactor)(\([^)]*\))?:/i.test(line)) return null
  if (/^docs?(\([^)]*\))?:/i.test(line) && !/^docs?(\([^)]*\))?:\s*(add|new|create)/i.test(line)) return null
  if (/^(merge|revert|chore|ci|build|test|style|init|initial|refactor)\b/i.test(line)) return null
  if (/^(meta tweaks?|wip|misc|minor changes?|changes?)$/i.test(line)) return null
  if (/^(新增|添加|更新|修改|删除|修复)(说明|内容|文件|提示信息|文档|代码)$/i.test(line)) return null

  let cleaned = line
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/^(feat|docs?|content|fix|chore|build|ci|test|style|refactor)(\([^)]*\))?:\s*/i, '')
    .replace(/\s*\(#\d+\)\s*$/, '')
    .trim()

  if (!cleaned) return null
  if (/^(update|updating|updated|fix|fixing|sync|syncing|restore|remove|refactor)\b/i.test(cleaned)) return null
  if (/^(update|add|create|delete|remove|rename|fix|edit)\s+[\w./@-]+\.\w+$/i.test(cleaned)) return null
  if (/^(update|fix|restore|sync|edit)\s+(readme|docs?|links?|typo|formatting|description|announcement|sponsorship|quiz|translation)/i.test(cleaned)) return null
  if (cleaned.length < 8) return null

  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
  return cleaned
}

const inferKind = (files: string[], rawMessage: string): ActivityKind | null => {
  if (!files.length) return null
  const addish = /^(add|new|create|init|新增|添加|创建|发布)/i.test(rawMessage)
  const docs = files.filter((path) => DOC_EXTENSIONS.has(extensionOf(path))).length
  const code = files.filter((path) => CODE_EXTENSIONS.has(extensionOf(path))).length
  const research = files.some((path) => /(^|\/)(papers?|research|studies)\//i.test(path))

  if (research && addish) return 'new_research'
  if (docs && docs >= files.length * 0.6) return addish ? 'new_content' : 'documentation'
  if (code) return 'code'
  if (addish) return 'new_content'
  return null
}

export const getRepositoryActivity = (
  repository: Repository,
  commits: Commit[],
): RepositoryActivity => {
  const repositoryCommits = commits
    .filter((commit) => commit.repositoryId === repository.id)
    .sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))
  const latest = repositoryCommits.find((commit) => commit.hash === repository.latestCommit?.hash) ?? repositoryCommits[0]

  const files = latest?.changedFiles ?? []
  const rawMessage = latest?.message ?? ''
  return {
    date: latest?.committedAt ?? repository.latestCommit?.committedAt ?? repository.updatedAt ?? null,
    message: latest ? cleanCommitMessage(rawMessage) : null,
    kind: inferKind(files, rawMessage),
    filesChanged: files.length,
    additions: latest?.additions ?? 0,
    deletions: latest?.deletions ?? 0,
    isCommit: Boolean(latest),
  }
}
