import realRepoData from './realRepos.json'
import type {
  AccessPolicy,
  Branch,
  Commit,
  Discussion,
  MockDatabase,
  Notification,
  Order,
  PublisherStats,
  ReadingListItem,
  Repository,
  RepositoryFile,
  Subscription,
  SubscriptionPlan,
  User,
} from './types'
import { COMMIT_BODIES, COMMIT_MESSAGES, READMES } from './content'

const NOW = new Date()
const DAY = 86_400_000
export const CURRENT_USER_ID = 'u0'

const ago = (days: number, hour = 10): string => {
  const date = new Date(NOW.getTime() - days * DAY)
  date.setHours(hour, 12, 0, 0)
  return date.toISOString()
}

const inDays = (days: number, hour = 10): string => ago(-days, hour)

const hashFrom = (value: string): string => {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < value.length; i += 1) {
    h1 ^= value.charCodeAt(i)
    h1 = Math.imul(h1, 0x01000193)
    h2 ^= h1 >>> 7
    h2 = Math.imul(h2, 0x85ebca6b)
  }
  let out = ''
  for (let i = 0; i < 5; i += 1) {
    h1 = Math.imul(h1 ^ (h1 >>> 16), 0x7feb352d)
    h2 = Math.imul(h2 ^ (h2 >>> 15), 0x846ca68b)
    out += (h1 >>> 0).toString(16).padStart(8, '0')
    out += (h2 >>> 0).toString(16).padStart(8, '0')
  }
  return out.slice(0, 40)
}

const titleFromPath = (path: string): string =>
  path
    .split('/')
    .pop()!
    .replace(/\.[^.]+$/, '')
    .replace(/^\d+-/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())

const directoryOf = (path: string): string => {
  const parts = path.split('/')
  parts.pop()
  return parts.join('/')
}

const allDirectories = (paths: string[]): string[] => {
  const directories = new Set<string>()
  for (const path of paths) {
    const parents = path.split('/')
    parents.pop()
    let current = ''
    for (const parent of parents) {
      current = current ? `${current}/${parent}` : parent
      directories.add(current)
    }
  }
  return [...directories].sort()
}

const users: User[] = [
  {
    id: 'u0',
    name: 'Elena Chen',
    username: 'elenachen',
    avatar: '/avatars/elena.svg',
    bio: 'Writer and systems designer. Publishing a living book about thinking clearly, and a practical manual for personal knowledge.',
    website: 'https://example.com/elena',
    location: 'Shanghai, China',
    joinedAt: ago(820),
    role: 'creator',
  },
  {
    id: 'u1',
    name: 'Marcus Reed',
    username: 'marcusreed',
    avatar: '/avatars/marcus.svg',
    bio: 'AI engineer and researcher. Writing about the systems behind reliable machine intelligence.',
    website: 'https://example.com/marcus',
    location: 'London, UK',
    joinedAt: ago(610),
    role: 'publisher',
  },
  {
    id: 'u2',
    name: 'Priya Sharma',
    username: 'priyasharma',
    avatar: '/avatars/priya.svg',
    bio: 'Independent researcher working across technology, labor, and public life. Editor of the Independent Research Journal.',
    website: 'https://example.com/priya',
    location: 'Bengaluru, India',
    joinedAt: ago(540),
    role: 'publisher',
  },
  {
    id: 'u3',
    name: 'Daniel Kim',
    username: 'danielkim',
    avatar: '/avatars/daniel.svg',
    bio: 'Maintainer of small open-source tools. Interested in data quality, boring software, and reproducible analysis.',
    website: 'https://example.com/daniel',
    location: 'Seoul, South Korea',
    joinedAt: ago(460),
    role: 'publisher',
  },
  {
    id: 'u4',
    name: 'Sofia Alvarez',
    username: 'sofialvarez',
    avatar: '/avatars/sofia.svg',
    bio: 'Cook, recipe tester, and former line cook. Keeping a living cookbook from a very small kitchen.',
    website: 'https://example.com/sofia',
    location: 'Mexico City, Mexico',
    joinedAt: ago(390),
    role: 'publisher',
  },
  {
    id: 'u5',
    name: 'Noah Williams',
    username: 'noahwilliams',
    avatar: '/avatars/noah.svg',
    bio: 'Product designer documenting interface patterns that make software feel calmer.',
    website: 'https://example.com/noah',
    location: 'Toronto, Canada',
    joinedAt: ago(325),
    role: 'publisher',
  },
  { id: 'u6', name: 'Amelia Wu', username: 'ameliawu', avatar: '/avatars/amelia.svg', bio: 'Research operations lead and serial note-taker.', website: 'https://example.com/amelia', location: 'Singapore', joinedAt: ago(240), role: 'reader' },
  { id: 'u7', name: 'Jonas Berg', username: 'jonasberg', avatar: '/avatars/jonas.svg', bio: 'Engineer, reader, and amateur baker.', website: 'https://example.com/jonas', location: 'Stockholm, Sweden', joinedAt: ago(220), role: 'reader' },
  { id: 'u8', name: 'Mei Lin', username: 'meilin', avatar: '/avatars/mei.svg', bio: 'Independent designer and researcher.', website: 'https://example.com/mei', location: 'Taipei, Taiwan', joinedAt: ago(195), role: 'reader' },
  { id: 'u9', name: 'Tomas Novak', username: 'tomasnovak', avatar: '/avatars/tomas.svg', bio: 'Reads widely, builds occasionally.', website: 'https://example.com/tomas', location: 'Prague, Czechia', joinedAt: ago(180), role: 'reader' },
  { id: 'u10', name: 'Lina Kaur', username: 'linakaur', avatar: '/avatars/lina.svg', bio: 'Writer and product researcher.', website: 'https://example.com/lina', location: 'Delhi, India', joinedAt: ago(160), role: 'reader' },
  { id: 'u11', name: 'Owen Park', username: 'owenpark', avatar: '/avatars/owen.svg', bio: 'Data scientist interested in public-interest technology.', website: 'https://example.com/owen', location: 'Vancouver, Canada', joinedAt: ago(140), role: 'reader' },
  { id: 'u12', name: 'Sara Mendes', username: 'saramendes', avatar: '/avatars/sara.svg', bio: 'Editor and lifelong learner.', website: 'https://example.com/sara', location: 'Lisbon, Portugal', joinedAt: ago(120), role: 'reader' },
  { id: 'u13', name: 'Hiro Tanaka', username: 'hirotanaka', avatar: '/avatars/hiro.svg', bio: 'Product engineer and home cook.', website: 'https://example.com/hiro', location: 'Tokyo, Japan', joinedAt: ago(95), role: 'reader' },
  { id: 'u14', name: 'Nora Bennett', username: 'norabennett', avatar: '/avatars/nora.svg', bio: 'Librarian, researcher, and collector of reading lists.', website: 'https://example.com/nora', location: 'Bristol, UK', joinedAt: ago(75), role: 'reader' },
  { id: 'u15', name: 'Kai Lee', username: 'kailee', avatar: '/avatars/kai.svg', bio: 'Designer in transition between disciplines.', website: 'https://example.com/kai', location: 'Los Angeles, USA', joinedAt: ago(52), role: 'reader' },
]

interface BranchSeed {
  name: string
  files: string[]
}

interface RepoSeed {
  id: string
  name: string
  slug: string
  description: string
  publisherId: string
  category: string
  topics: string[]
  license: string
  accessModel: 'free' | 'paid'
  freeAccessDaysAgo: number | null
  cardStyle: 'cover' | 'text' | 'data' | 'code'
  cover: string
  mark: string
  coverImage: string
  featured?: boolean
  createdAt: number
  publishedAt: number
  monthlyPrice: number
  yearlyPrice: number
  monthlyEnabled: boolean
  yearlyEnabled: boolean
  planDescription: string
  benefits: string[]
  branches: BranchSeed[]
  stats: { views: number; readers: number; completionRate: number; weeklyReads: number[] }
}

const branchTemplates = {
  r1: [
    {
      name: 'main',
      files: [
        'README.md',
        'LICENSE',
        '.gitignore',
        'chapters/00-preface.md',
        'chapters/01-attention.md',
        'chapters/02-questions.md',
        'chapters/03-uncertainty.md',
        'chapters/04-writing.md',
        'library/reading-map.md',
        'exercises/practice-set.md',
        'assets/notes-on-form.md',
      ],
    },
    {
      name: 'archive',
      files: ['chapters/01-attention-v1.md', 'notes/editor-notes.md', 'CHANGELOG.md', 'sources/bibliography.md'],
    },
    {
      name: 'field-notes',
      files: ['field-notes/observations.md', 'field-notes/interview-index.md', 'templates/thinking-log.md', 'templates/decision-log.md'],
    },
  ],
  r2: [
    {
      name: 'main',
      files: [
        'README.md',
        'LICENSE',
        'requirements.txt',
        '.gitignore',
        'guide/getting-started.md',
        'guide/evaluation.md',
        'src/pipeline.ts',
        'src/evals.ts',
        'examples/rag-eval.ts',
        'docs/architecture.md',
      ],
    },
    {
      name: 'research',
      files: ['research/context-rot.md', 'research/benchmark-notes.md', 'notebooks/token-budget.ipynb', 'data/eval-summary.csv'],
    },
    {
      name: 'playground',
      files: ['experiments/agent-loop.ts', 'experiments/prompt-set.md', 'README-playground.md'],
    },
  ],
  r3: [
    {
      name: 'main',
      files: [
        'README.md',
        'LICENSE',
        '.gitignore',
        'public/start-here.md',
        'public/tagging-guide.md',
        'public/weekly-review.md',
        'premium/idea-garden.md',
        'premium/synthesis-method.md',
        'systems/daily-capture.md',
        'templates/note-template.md',
        'assets/knowledge-map.svg',
      ],
    },
    {
      name: 'templates',
      files: ['templates/meeting-notes.md', 'templates/literature-note.md', 'guides/migration.md'],
    },
    {
      name: 'premium',
      files: ['premium/advanced-synthesis.md', 'premium/private-dashboard.md', 'premium/case-study.md', 'premium/reading-cadence.md'],
    },
  ],
  r4: [
    {
      name: 'main',
      files: [
        'README.md',
        'LICENSE',
        'CONTRIBUTING.md',
        '.gitignore',
        'pyproject.toml',
        'src/datakit/__init__.py',
        'src/datakit/clean.py',
        'src/datakit/profile.py',
        'tests/test_clean.py',
        'docs/quickstart.md',
        'docs/api.md',
        'examples/sales.csv',
      ],
    },
    {
      name: 'develop',
      files: ['src/datakit/io.py', 'tests/test_io.py', 'CHANGELOG.md'],
    },
    {
      name: 'docs',
      files: ['docs/recipes.md', 'docs/contributors.md', 'site/index.md'],
    },
  ],
  r5: [
    {
      name: 'main',
      files: [
        'README.md',
        'LICENSE',
        '.gitignore',
        'papers/attention-economy.md',
        'papers/civic-data.md',
        'papers/field-interviews.md',
        'methods/2026-notes.md',
        'methods/data-appendix.md',
        'journal/editorial.md',
        'references/reading-list.md',
        'assets/figure-01.svg',
      ],
    },
    {
      name: 'archive',
      files: ['papers/2024-urban-mobility.md', 'papers/2023-trust-networks.md', 'archive/index.md'],
    },
    {
      name: 'reviews',
      files: ['reviews/peer-notes.md', 'reviews/replication-guide.md', 'reviews/open-questions.md'],
    },
  ],
  r6: [
    {
      name: 'main',
      files: [
        'README.md',
        'LICENSE',
        '.gitignore',
        'basics/knife-skills.md',
        'basics/stock.md',
        'basics/eggs.md',
        'pro/fermentation.md',
        'pro/sourdough.md',
        'pro/plating.md',
        'notes/seasonal-pantry.md',
        'assets/kitchen-map.md',
      ],
    },
    {
      name: 'recipes',
      files: ['recipes/weeknight-pasta.md', 'recipes/roast-chicken.md', 'recipes/miso-soup.md'],
    },
    {
      name: 'pro',
      files: ['pro/advanced-sauce-work.md', 'pro/restaurant-prep.md', 'pro/costing-sheet.csv', 'pro/menu-notes.md'],
    },
  ],
  r7: [
    {
      name: 'main',
      files: [
        'README.md',
        'LICENSE',
        '.gitignore',
        'foundations/spacing.md',
        'foundations/type.md',
        'foundations/color.md',
        'patterns/navigation.md',
        'patterns/forms.md',
        'case-studies/calm-dashboard.md',
        'audits/checklist.md',
        'tokens/design-tokens.json',
        'examples/button.tsx',
      ],
    },
    {
      name: 'patterns',
      files: ['patterns/empty-states.md', 'patterns/onboarding.md', 'notes/pattern-review.md'],
    },
    {
      name: 'archive',
      files: ['archive/2024-interface-notes.md', 'archive/legacy-checklist.md', 'archive/README.md'],
    },
  ],
} satisfies Record<string, BranchSeed[]>

const repoSeeds: RepoSeed[] = [
  {
    id: 'r1',
    name: 'The Art of Thinking',
    slug: 'the-art-of-thinking',
    description: 'A living book about attention, better questions, and making decisions you can defend. Published chapter by chapter from a Git repository.',
    publisherId: 'u0',
    category: 'knowledge',
    topics: ['Thinking', 'Decision Making', 'Writing', 'Philosophy'],
    license: 'CC BY-NC-SA 4.0',
    accessModel: 'paid',
    freeAccessDaysAgo: 92,
    cardStyle: 'cover',
    cover: 'thinking',
    mark: 'thinking-mark',
    coverImage: '/covers/thinking.svg',
    featured: true,
    createdAt: 310,
    publishedAt: 292,
    monthlyPrice: 29,
    yearlyPrice: 299,
    monthlyEnabled: true,
    yearlyEnabled: true,
    planDescription: 'A living book about thinking clearly, delivered as it is revised.',
    benefits: ['Every chapter and revision after the free boundary', 'The complete field-notes branch', 'Subscriber reading notes and updates'],
    branches: branchTemplates.r1,
    stats: { views: 12840, readers: 3120, completionRate: 0.74, weeklyReads: [182, 204, 198, 236, 219, 264, 251, 287] },
  },
  {
    id: 'r2',
    name: 'Modern AI Engineering',
    slug: 'modern-ai-engineering',
    description: 'Practical patterns for the systems around the model: retrieval, evaluation, observability, and cost. An open guide with a paid research branch.',
    publisherId: 'u1',
    category: 'engineering',
    topics: ['AI Engineering', 'Evaluation', 'LLM Systems', 'Research'],
    license: 'Apache-2.0',
    accessModel: 'paid',
    freeAccessDaysAgo: 45,
    cardStyle: 'code',
    cover: 'ai',
    mark: 'ai-mark',
    coverImage: '/covers/ai.svg',
    createdAt: 260,
    publishedAt: 244,
    monthlyPrice: 39,
    yearlyPrice: 399,
    monthlyEnabled: true,
    yearlyEnabled: true,
    planDescription: 'Research notes, evaluation scaffolds, and the working notebook branch.',
    benefits: ['Weekly research notes and benchmark write-ups', 'The complete research branch', 'Reproducible experiment scaffolds'],
    branches: branchTemplates.r2,
    stats: { views: 18320, readers: 4650, completionRate: 0.68, weeklyReads: [310, 287, 342, 361, 329, 388, 410, 397] },
  },
  {
    id: 'r3',
    name: 'Personal Knowledge System',
    slug: 'personal-knowledge-system',
    description: 'A practical, Git-native system for collecting, connecting, and using what you learn. Public foundations with a premium synthesis library.',
    publisherId: 'u0',
    category: 'productivity',
    topics: ['Knowledge Management', 'Note-taking', 'Workflow', 'Templates'],
    license: 'CC BY 4.0',
    accessModel: 'paid',
    freeAccessDaysAgo: 120,
    cardStyle: 'data',
    cover: 'pks',
    mark: 'pks-mark',
    coverImage: '/covers/pks.svg',
    createdAt: 226,
    publishedAt: 214,
    monthlyPrice: 19,
    yearlyPrice: 190,
    monthlyEnabled: true,
    yearlyEnabled: true,
    planDescription: 'The complete working system, including synthesis methods and case studies.',
    benefits: ['The complete current system sync', 'Monthly synthesis case study', 'Templates and the private working dashboard'],
    branches: branchTemplates.r3,
    stats: { views: 21460, readers: 5380, completionRate: 0.81, weeklyReads: [402, 421, 389, 447, 463, 438, 471, 492] },
  },
  {
    id: 'r4',
    name: 'Open Source Data Toolkit',
    slug: 'open-source-data-toolkit',
    description: 'Small, composable tools for profiling and cleaning messy data. Open source, free to read, and maintained in public.',
    publisherId: 'u3',
    category: 'developer-tools',
    topics: ['Open Source', 'Data Quality', 'Python', 'Developer Tools'],
    license: 'MIT',
    accessModel: 'free',
    freeAccessDaysAgo: null,
    cardStyle: 'code',
    cover: 'data',
    mark: 'data-mark',
    coverImage: '/covers/data.svg',
    createdAt: 380,
    publishedAt: 372,
    monthlyPrice: 0,
    yearlyPrice: 0,
    monthlyEnabled: false,
    yearlyEnabled: false,
    planDescription: '',
    benefits: [],
    branches: branchTemplates.r4,
    stats: { views: 26740, readers: 7310, completionRate: 0.86, weeklyReads: [514, 532, 548, 501, 583, 610, 594, 621] },
  },
  {
    id: 'r5',
    name: 'Independent Research Journal',
    slug: 'independent-research-journal',
    description: 'Long-form independent research in public. Essays, field notes, methods, and the evidence behind the claims. Archive beyond six months is open.',
    publisherId: 'u2',
    category: 'research',
    topics: ['Independent Research', 'Field Notes', 'Methods', 'Publishing'],
    license: 'CC BY-NC 4.0',
    accessModel: 'paid',
    freeAccessDaysAgo: 200,
    cardStyle: 'text',
    cover: 'journal',
    mark: 'journal-mark',
    coverImage: '/covers/journal.svg',
    createdAt: 340,
    publishedAt: 326,
    monthlyPrice: 35,
    yearlyPrice: 350,
    monthlyEnabled: true,
    yearlyEnabled: true,
    planDescription: 'Every new issue, the complete methods archive, and reviewer notes.',
    benefits: ['New issues as they are published', 'Complete methods and review branches', 'Annual research index and reading guide'],
    branches: branchTemplates.r5,
    stats: { views: 9320, readers: 2410, completionRate: 0.71, weeklyReads: [132, 156, 147, 161, 178, 164, 189, 201] },
  },
  {
    id: 'r6',
    name: 'The Complete Cooking Notes',
    slug: 'the-complete-cooking-notes',
    description: 'A living cookbook of recipes and technique. Basic recipes stay free; the professional branch, costing sheets, and advanced notes are for subscribers.',
    publisherId: 'u4',
    category: 'lifestyle',
    topics: ['Cooking', 'Recipes', 'Technique', 'Food'],
    license: 'CC BY-NC 4.0',
    accessModel: 'paid',
    freeAccessDaysAgo: 90,
    cardStyle: 'cover',
    cover: 'cooking',
    mark: 'cooking-mark',
    coverImage: '/covers/cooking.svg',
    createdAt: 195,
    publishedAt: 182,
    monthlyPrice: 25,
    yearlyPrice: 249,
    monthlyEnabled: true,
    yearlyEnabled: false,
    planDescription: 'The full test kitchen: advanced technique, professional prep, and seasonal menus.',
    benefits: ['Every test-kitchen update after the free boundary', 'New recipe tests every month', 'Professional prep and costing sheets'],
    branches: branchTemplates.r6,
    stats: { views: 15680, readers: 4890, completionRate: 0.79, weeklyReads: [260, 278, 294, 281, 310, 322, 301, 338] },
  },
  {
    id: 'r7',
    name: 'The Interface Almanac',
    slug: 'the-interface-almanac',
    description: 'Patterns for calm software, collected from real products and annotated with the reasoning behind them. Free to read and share.',
    publisherId: 'u5',
    category: 'design',
    topics: ['Product Design', 'Interface', 'Accessibility', 'Patterns'],
    license: 'CC BY 4.0',
    accessModel: 'free',
    freeAccessDaysAgo: null,
    cardStyle: 'text',
    cover: 'almanac',
    mark: 'almanac-mark',
    coverImage: '/covers/almanac.svg',
    createdAt: 165,
    publishedAt: 154,
    monthlyPrice: 0,
    yearlyPrice: 0,
    monthlyEnabled: false,
    yearlyEnabled: false,
    planDescription: '',
    benefits: [],
    branches: branchTemplates.r7,
    stats: { views: 19820, readers: 6030, completionRate: 0.83, weeklyReads: [348, 362, 390, 411, 387, 418, 436, 429] },
  },
]

const repositories: Repository[] = []
const branches: Branch[] = []
const commits: Commit[] = []
const files: RepositoryFile[] = []
const accessPolicies: AccessPolicy[] = []
const plans: SubscriptionPlan[] = []

const branchOffsets = [
  [1, 9, 34, 77, 133, 215],
  [6, 55, 188],
  [17, 96, 302],
]

const extraBranchMessages = (branchName: string, repoName: string): string[] => [
  `Add ${branchName} working notes for ${repoName}`,
  'Refine structure from the latest review',
  `Update ${branchName} index and revision metadata`,
]

const thirdBranchMessages = (branchName: string): string[] => [
  `Archive earlier draft in ${branchName} with context`,
  'Add source notes, references, and open questions',
  'Prepare the next revision checklist',
]

const makeMarkdownNote = (repo: RepoSeed, path: string): string => {
  const title = titleFromPath(path)
  const directory = directoryOf(path) || 'the repository'
  return `# ${title}

*Working note from **${repo.name}**, maintained inside \`${path}\`.*

> This note is part of a living publication. Its history is as important as its current form.

## Purpose

This document develops one part of ${repo.description.toLowerCase()} It belongs to the \`${directory}\` working area and is revised when the argument, evidence, or examples change.

## What this note covers

- The premise and the boundary of the claim.
- Evidence gathered from practical work.
- A short list of decisions that remained difficult.
- The next question worth testing.

## Working notes

The first useful move is to separate observation from interpretation. A note becomes reliable when another reader can tell what was observed, what was inferred, and what remains uncertain.

| Stage | Question | Output |
| --- | --- | --- |
| Observe | What actually happened? | A dated record |
| Interpret | What might explain it? | One or more hypotheses |
| Decide | What will we change? | A reversible next step |

## A small exercise

Write the strongest version of the idea in three sentences. Then write the condition under which you would abandon it. If the condition cannot be stated, the idea is not yet ready to guide a decision.

## Revision notes

This file was changed alongside the latest edition. Earlier versions remain available through the commit history, subject to the repository's access policy.

---

*Maintained by ${repo.publisherId === 'u0' ? 'Elena Chen' : repo.id === 'r2' ? 'Marcus Reed' : repo.id === 'r5' ? 'Priya Sharma' : repo.id === 'r4' ? 'Daniel Kim' : repo.id === 'r6' ? 'Sofia Alvarez' : 'Noah Williams'}.*
`
}

const makeCodeContent = (repo: RepoSeed, path: string): string => {
  const title = titleFromPath(path)
  if (path.endsWith('.py')) {
    if (path.includes('clean')) {
      return `"""Reversible cleaning helpers for tabular data."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

import pandas as pd


@dataclass(frozen=True)
class CleaningStep:
    name: str
    rows_affected: int
    note: str


def normalize_columns(frame: pd.DataFrame) -> tuple[pd.DataFrame, CleaningStep]:
    """Normalize column names while preserving the original labels."""
    renamed = {
        column: str(column).strip().lower().replace(" ", "_")
        for column in frame.columns
    }
    changed = sum(original != normalized for original, normalized in zip(frame.columns, renamed.values()))
    return frame.rename(columns=renamed), CleaningStep(
        name="normalize_columns",
        rows_affected=changed,
        note="Column labels normalized to snake case.",
    )


def report_missing(frame: pd.DataFrame, threshold: float = 0.2) -> pd.DataFrame:
    ratio = frame.isna().mean().sort_values(ascending=False)
    return ratio[ratio >= threshold].rename("missing_ratio").to_frame()
`
    }
    if (path.includes('io')) {
      return `"""Optional adapters for reading and writing datasets."""
from pathlib import Path
import pandas as pd


SUPPORTED = {".csv", ".json", ".parquet"}


def read_table(path: str) -> pd.DataFrame:
    suffix = Path(path).suffix.lower()
    if suffix not in SUPPORTED:
        raise ValueError(f"Unsupported input: {suffix}")
    if suffix == ".csv":
        return pd.read_csv(path)
    if suffix == ".json":
        return pd.read_json(path)
    return pd.read_parquet(path)
`
    }
    if (path.startsWith('tests')) {
      return `import pandas as pd

from datakit.clean import normalize_columns, report_missing


def test_normalize_columns_is_reversible() -> None:
    frame = pd.DataFrame({" First Name ": ["Ada"], "Last Name": ["Lovelace"]})
    cleaned, step = normalize_columns(frame)
    assert list(cleaned.columns) == ["first_name_", "last_name"]
    assert step.rows_affected == 2


def test_report_missing_uses_threshold() -> None:
    frame = pd.DataFrame({"a": [1, None, 3], "b": [1, 2, 3]})
    report = report_missing(frame, threshold=0.2)
    assert list(report.index) == ["a"]
`
    }
    if (path.endsWith('.tsx')) {
      return `type ButtonProps = {
  children: React.ReactNode
  intent?: 'primary' | 'quiet'
  onPress?: () => void
}

export function Button({ children, intent = 'quiet', onPress }: ButtonProps) {
  return (
    <button className={\`button button--\${intent}\`} onClick={onPress}>
      {children}
    </button>
  )
}
`
    }
    if (path.endsWith('.ts')) {
      if (path.includes('eval')) {
        return `export type EvalCase = {
  id: string
  input: string
  expected: string[]
  tags: string[]
}

export type EvalResult = {
  caseId: string
  passed: boolean
  latencyMs: number
  costUsd: number
}

export function summarize(results: EvalResult[]) {
  const passed = results.filter((result) => result.passed).length
  return {
    passRate: results.length ? passed / results.length : 0,
    p95LatencyMs: percentile(results.map((result) => result.latencyMs), 0.95),
    totalCostUsd: results.reduce((sum, result) => sum + result.costUsd, 0),
  }
}

function percentile(values: number[], p: number): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.ceil(p * sorted.length) - 1]
}
`
      }
      if (path.includes('pipeline')) {
        return `export type PipelineStage<I, O> = {
  name: string
  run: (input: I) => Promise<O>
}

export class Pipeline<I, O> {
  constructor(private readonly stages: PipelineStage<unknown, unknown>[]) {}

  async execute(input: I): Promise<O> {
    let current: unknown = input
    for (const stage of this.stages) {
      const started = performance.now()
      current = await stage.run(current)
      const elapsed = performance.now() - started
      console.info('stage_complete', { stage: stage.name, elapsed })
    }
    return current as O
  }
}
`
      }
      return `export const experiment = {
  name: '${title}',
  branch: '${repo.id}',
  observations: [
    'The smallest useful experiment is usually enough.',
    'Record the failure mode before recording the score.',
    'Prefer reversible changes while the signal is weak.',
  ],
}
`
    }
    return ''
  }
  return ''

}

const makeFallbackContent = (repo: RepoSeed, path: string): string => {
  if (path === 'LICENSE') {
    return `${repo.license}

Copyright (c) ${new Date(NOW.getFullYear(), 0, 1).getFullYear()} ${repo.publisherId === 'u0' ? 'Elena Chen' : repo.id === 'r2' ? 'Marcus Reed' : repo.id === 'r5' ? 'Priya Sharma' : repo.id === 'r4' ? 'Daniel Kim' : repo.id === 'r6' ? 'Sofia Alvarez' : 'Noah Williams'}

Permission is granted to read, share, and adapt this work with attribution, for non-commercial purposes, unless the repository states otherwise. This is demo license text for the XINYUJI prototype.`
  }
  if (path === '.gitignore') {
    return `# local tools
.DS_Store
.env.local
node_modules/
__pycache__/
*.log

# working files
.drafts/
.cache/
`
  }
  if (path.endsWith('.gitignore')) return makeFallbackContent(repo, '.gitignore')
  if (path.endsWith('.md')) return makeMarkdownNote(repo, path)
  if (path.endsWith('.ipynb')) {
    return JSON.stringify({
      cells: [
        { cell_type: 'markdown', metadata: {}, source: [`# ${titleFromPath(path)}\n`, '\nA small notebook used to inspect token budgets across evaluation runs.'] },
        { cell_type: 'code', metadata: {}, execution_count: 1, outputs: [], source: ['import json\n', 'from pathlib import Path\n', '\nruns = json.loads(Path("data/runs.json").read_text())\n', 'len(runs)'] },
      ],
      metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } },
      nbformat: 4,
      nbformat_minor: 5,
    }, null, 2)
  }
  if (path.endsWith('.csv')) {
    if (path.includes('cost')) {
      return 'component,quantity,unit_cost,total\nsourdough starter,240g,0.42,1.01\nflour,1000g,1.80,1.80\nsalt,22g,0.03,0.03\nlabour,1.5h,18.00,27.00\n'
    }
    if (path.includes('eval')) {
      return 'case_id,suite,passed,latency_ms,cost_usd\nc-01,retrieval,true,812,0.0021\nc-02,retrieval,true,795,0.0020\nc-03,tool-use,false,1344,0.0034\nc-04,long-context,true,2210,0.0068\nc-05,long-context,false,2098,0.0061\n'
    }
    return 'order_id,region,revenue,orders\nA-1042,APAC,4200,31\nA-1043,EMEA,3180,24\nA-1044,AMER,5520,38\n'
  }
  if (path.endsWith('.json')) {
    return JSON.stringify({
      color: {
        background: { light: '#f7f5f0', dark: '#141917' },
        surface: { light: '#fcfbf8', dark: '#1a201d' },
        text: { light: '#1e2421', dark: '#ecebe4' },
        accent: { light: '#2d5d4d', dark: '#8fbba6' },
      },
      space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 40 },
      radius: { small: 6, medium: 12, large: 20 },
    }, null, 2)
  }
  if (path.endsWith('.toml')) {
    return `[project]
name = "datakit"
version = "0.9.0"
description = "Small, composable tools for messy data."
requires-python = ">=3.11"
dependencies = ["pandas>=2.2", "polars>=1.0"]

[tool.pytest.ini_options]
testpaths = ["tests"]
`
  }
  if (path.endsWith('.txt')) {
    return `pandas>=2.2
polars>=1.0
pytest>=8.0
jupyterlab>=4.0
`
  }
  if (path.endsWith('.svg')) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#f2eee5"/>
  <g fill="none" stroke="#2b332d" stroke-width="1.2">
    <circle cx="320" cy="180" r="118"/>
    <circle cx="320" cy="180" r="72"/>
    <path d="M160 180h320M320 40v280"/>
  </g>
  <text x="320" y="186" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#2b332d">field notes</text>
</svg>`
  }
  if (path.endsWith('.ts') || path.endsWith('.tsx') || path.endsWith('.py')) {
    return makeCodeContent(repo, path)
  }
  if (path.endsWith('.pyproject.toml')) return makeFallbackContent(repo, 'pyproject.toml')
  return `# ${titleFromPath(path)}

This working file is maintained as part of **${repo.name}**.

It contains notes, examples, and decisions that support the current edition. Changes are tracked in the repository history so readers can see how the material evolved.
`
}

const fileContent = (repo: RepoSeed, path: string): string => {
  if (path === 'README.md') return READMES[repo.id]
  return makeFallbackContent(repo, path)
}

repoSeeds.forEach((seed, repoIndex) => {
  const policyId = `policy-${seed.id}`
  const seedBoundaryIso = seed.freeAccessDaysAgo === null ? null : ago(seed.freeAccessDaysAgo)
  const accessForCommit = (committedAt: string): 'free' | 'paid' => {
    if (seed.accessModel === 'free' || !seedBoundaryIso) return 'free'
    return Date.parse(committedAt) <= Date.parse(seedBoundaryIso) ? 'free' : 'paid'
  }
  const branchesForRepo: Branch[] = []
  const repoCommits: Commit[] = []
  let commitIndex = 0

  seed.branches.forEach((branchSeed, branchIndex) => {
    const branchId = `b-${seed.id}-${branchSeed.name}`
    const offsets = branchOffsets[branchIndex]
    const primaryMessages = COMMIT_MESSAGES[seed.id]
    const messages =
      branchIndex === 0
        ? primaryMessages
        : branchIndex === 1
          ? extraBranchMessages(branchSeed.name, seed.name)
          : thirdBranchMessages(branchSeed.name)

    const branchCommitList: Commit[] = offsets.map((offset, index) => {
      const filesInBranch = branchSeed.files
      const changeCount = 1 + ((index + repoIndex) % 2)
      const changedFiles = Array.from({ length: changeCount }, (_, changeIndex) =>
        filesInBranch[(index * 3 + changeIndex * 2 + repoIndex) % filesInBranch.length],
      )
      const id = `c-${seed.id}-${branchIndex}-${index}`
      const hash = hashFrom(id)
      commitIndex += 1
      const commit: Commit = {
        id,
        hash,
        shortHash: hash.slice(0, 7),
        message: messages[index % messages.length],
        body: COMMIT_BODIES[(index + repoIndex) % COMMIT_BODIES.length],
        authorId: seed.publisherId,
        branchId,
        repositoryId: seed.id,
        committedAt: ago(offset, 9 + (index % 6)),
        additions: 14 + ((index * 17 + repoIndex * 11) % 96),
        deletions: 2 + ((index * 5 + repoIndex * 3) % 28),
        changedFiles: [...new Set(changedFiles)],
        version: `v${branchIndex === 0 ? 2 : 1}.${Math.max(0, messages.length - index)}.${repoIndex}`,
      }
      repoCommits.push(commit)
      return commit
    })

    const latest = [...branchCommitList].sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))[0]
    const branch: Branch = {
      id: branchId,
      name: branchSeed.name,
      isDefault: branchIndex === 0,
      latestCommit: latest.id,
      updatedAt: latest.committedAt,
      accessPolicyId: policyId,
      repositoryId: seed.id,
    }
    branchesForRepo.push(branch)
    branches.push(branch)

    const dirs = allDirectories(branchSeed.files)
    dirs.forEach((directoryPath, directoryIndex) => {
      files.push({
        id: `d-${seed.id}-${branchIndex}-${directoryIndex}-${directoryPath.replace(/\//g, '-')}`,
        repositoryId: seed.id,
        path: directoryPath,
        name: directoryPath.split('/').pop()!,
        type: 'directory',
        content: '',
        size: 0,
        updatedAt: latest.committedAt,
        lastCommitId: latest.id,
        accessLevel: accessForCommit(latest.committedAt),
        branchId,
      })
    })

    branchSeed.files.forEach((path, fileIndex) => {
      const commit = branchCommitList[fileIndex % branchCommitList.length]
      const content = fileContent(seed, path)
      files.push({
        id: `f-${seed.id}-${branchIndex}-${fileIndex}-${path.replace(/[^a-zA-Z0-9]/g, '-')}`,
        repositoryId: seed.id,
        path,
        name: path.split('/').pop()!,
        type: 'file',
        content,
        size: new Blob([content]).size,
        updatedAt: commit.committedAt,
        lastCommitId: commit.id,
        accessLevel: accessForCommit(commit.committedAt),
        branchId,
      })
    })
  })

  commits.push(...repoCommits)
  const sortedCommitList = [...repoCommits].sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))
  const latestCommit = sortedCommitList[0]
  const defaultBranch = branchesForRepo[0]
  const repositoryFiles = branchSeedFilesCount(seed)
  const repoCurrency = 'CNY'

  const boundaryCommit = seed.freeAccessDaysAgo === null
    ? undefined
    : [...repoCommits]
        .sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))
        .find((commit) => Date.parse(commit.committedAt) <= Date.parse(ago(seed.freeAccessDaysAgo!)))
  const policy: AccessPolicy = {
    id: policyId,
    repositoryId: seed.id,
    accessModel: seed.accessModel,
    readmeFree: true,
    freeAccessMode: 'date',
    freeAccessDate: seed.freeAccessDaysAgo === null ? null : boundaryCommit?.committedAt ?? ago(seed.freeAccessDaysAgo),
    freeAccessCommitId: boundaryCommit?.id ?? null,
    createdAt: ago(seed.createdAt),
    updatedAt: ago(Math.max(2, seed.publishedAt - 1)),
  }
  accessPolicies.push(policy)

  repositories.push({
    id: seed.id,
    name: seed.name,
    fullName: `xinyuji/${seed.slug}`,
    slug: seed.slug,
    description: seed.description,
    readme: READMES[seed.id],
    coverImage: seed.coverImage,
    avatar: `/covers/${seed.mark}.svg`,
    publisherId: seed.publisherId,
    category: seed.category,
    topics: seed.topics,
    visibility: 'public',
    accessModel: seed.accessModel,
    defaultBranch: defaultBranch.name,
    branches: branchesForRepo.map((branch) => branch.id),
    latestCommit: {
      hash: latestCommit.hash,
      shortHash: latestCommit.shortHash,
      message: latestCommit.message,
      authorId: latestCommit.authorId,
      committedAt: latestCommit.committedAt,
    },
    commitCount: repoCommits.length,
    fileCount: repositoryFiles,
    subscriberCount: 0,
    monthlyPrice: seed.monthlyPrice,
    yearlyPrice: seed.yearlyPrice,
    currency: repoCurrency,
    createdAt: ago(seed.createdAt),
    updatedAt: latestCommit.committedAt,
    publishedAt: ago(seed.publishedAt),
    license: seed.license,
    stats: seed.stats,
    status: 'published',
    cardStyle: seed.cardStyle,
    featured: seed.featured,
  })

  if (seed.accessModel === 'paid') {
    const monthlyPlanId = `plan-${seed.id}-monthly`
    const yearlyPlanId = `plan-${seed.id}-yearly`
    plans.push(
      {
        id: monthlyPlanId,
        repositoryId: seed.id,
        name: 'Reader Monthly',
        billingCycle: 'monthly',
        price: seed.monthlyPrice,
        currency: repoCurrency,
        description: seed.planDescription,
        benefits: [...seed.benefits, 'Cancel anytime; access continues until the end of the billing period'],
        isActive: seed.monthlyEnabled,
      },
      {
        id: yearlyPlanId,
        repositoryId: seed.id,
        name: 'Reader Yearly',
        billingCycle: 'yearly',
        price: seed.yearlyPrice,
        currency: repoCurrency,
        description: seed.planDescription,
        benefits: [...seed.benefits, 'Two months free compared with monthly billing'],
        isActive: seed.yearlyEnabled,
      },
    )
  }
})

function branchSeedFilesCount(seed: RepoSeed): number {
  return seed.branches.reduce((sum, branch) => sum + branch.files.length, 0)
}

const repoById = new Map(repositories.map((repo) => [repo.id, repo]))
const planById = new Map(plans.map((plan) => [plan.id, plan]))

const subscriptions: Subscription[] = []
const orders: Order[] = []

interface SubscriptionSeed {
  user: string
  repo: string
  cycle: 'monthly' | 'yearly'
  status: Subscription['status']
  startedDaysAgo: number
  endsInDays: number
  archived?: boolean
}

const subscriptionSeeds: SubscriptionSeed[] = [
  { user: 'u0', repo: 'r2', cycle: 'monthly', status: 'active', startedDaysAgo: 22, endsInDays: 8 },
  { user: 'u0', repo: 'r5', cycle: 'monthly', status: 'expired', startedDaysAgo: 400, endsInDays: -10 },
  { user: 'u0', repo: 'r6', cycle: 'monthly', status: 'cancelled', startedDaysAgo: 45, endsInDays: 15 },
  { user: 'u6', repo: 'r1', cycle: 'monthly', status: 'active', startedDaysAgo: 12, endsInDays: 18 },
  { user: 'u7', repo: 'r1', cycle: 'yearly', status: 'active', startedDaysAgo: 95, endsInDays: 270 },
  { user: 'u8', repo: 'r1', cycle: 'monthly', status: 'expired', startedDaysAgo: 60, endsInDays: -5 },
  { user: 'u9', repo: 'r1', cycle: 'monthly', status: 'cancelled', startedDaysAgo: 40, endsInDays: 20 },
  { user: 'u10', repo: 'r1', cycle: 'monthly', status: 'active', startedDaysAgo: 5, endsInDays: 25 },
  { user: 'u11', repo: 'r1', cycle: 'monthly', status: 'expired', startedDaysAgo: 95, endsInDays: -30 },
  { user: 'u12', repo: 'r3', cycle: 'monthly', status: 'active', startedDaysAgo: 9, endsInDays: 21 },
  { user: 'u13', repo: 'r3', cycle: 'yearly', status: 'active', startedDaysAgo: 120, endsInDays: 245 },
  { user: 'u14', repo: 'r3', cycle: 'monthly', status: 'cancelled', startedDaysAgo: 55, endsInDays: 10 },
  { user: 'u15', repo: 'r3', cycle: 'monthly', status: 'expired', startedDaysAgo: 180, endsInDays: -90 },
  { user: 'u6', repo: 'r3', cycle: 'monthly', status: 'active', startedDaysAgo: 30, endsInDays: 2, archived: true },
  { user: 'u6', repo: 'r2', cycle: 'monthly', status: 'expired', startedDaysAgo: 100, endsInDays: -10 },
  { user: 'u11', repo: 'r2', cycle: 'monthly', status: 'active', startedDaysAgo: 18, endsInDays: 12 },
  { user: 'u12', repo: 'r2', cycle: 'yearly', status: 'active', startedDaysAgo: 160, endsInDays: 205 },
  { user: 'u7', repo: 'r2', cycle: 'monthly', status: 'cancelled', startedDaysAgo: 44, endsInDays: 9 },
  { user: 'u8', repo: 'r5', cycle: 'monthly', status: 'active', startedDaysAgo: 35, endsInDays: 13 },
  { user: 'u9', repo: 'r5', cycle: 'monthly', status: 'expired', startedDaysAgo: 90, endsInDays: -20 },
  { user: 'u10', repo: 'r5', cycle: 'yearly', status: 'active', startedDaysAgo: 210, endsInDays: 155 },
  { user: 'u7', repo: 'r6', cycle: 'monthly', status: 'active', startedDaysAgo: 30, endsInDays: 5 },
  { user: 'u13', repo: 'r6', cycle: 'monthly', status: 'active', startedDaysAgo: 80, endsInDays: 10 },
  { user: 'u14', repo: 'r6', cycle: 'monthly', status: 'expired', startedDaysAgo: 150, endsInDays: -60 },
]

subscriptionSeeds.forEach((seed, index) => {
  const plan = planById.get(`plan-${seed.repo}-${seed.cycle}`)
  const repo = repoById.get(seed.repo)
  if (!plan || !repo) return
  const subscriptionId = `sub-${String(index + 1).padStart(2, '0')}`
  const startedAt = ago(seed.startedDaysAgo)
  const expiresAt = seed.endsInDays >= 0 ? inDays(seed.endsInDays) : ago(-seed.endsInDays)
  subscriptions.push({
    id: subscriptionId,
    userId: seed.user,
    repositoryId: seed.repo,
    planId: plan.id,
    status: seed.status,
    startedAt,
    expiresAt,
    amount: plan.price,
    currency: plan.currency,
    billingCycle: plan.billingCycle,
    archived: seed.archived ?? false,
  })
  orders.push({
    id: `ord-${String(index + 1).padStart(2, '0')}`,
    userId: seed.user,
    repositoryId: seed.repo,
    planId: plan.id,
    amount: plan.price,
    currency: plan.currency,
    status: 'paid',
    createdAt: startedAt,
    paidAt: startedAt,
  })
})

orders.push({
  id: 'ord-failed-demo',
  userId: 'u0',
  repositoryId: 'r2',
  planId: 'plan-r2-monthly',
  amount: 39,
  currency: 'CNY',
  status: 'failed',
  createdAt: ago(41),
  paidAt: null,
})

const nowTime = NOW.getTime()
const isAccessValid = (subscription: Subscription): boolean =>
  subscription.status === 'active' || (subscription.status === 'cancelled' && Date.parse(subscription.expiresAt) > nowTime)

repositories.forEach((repo) => {
  repo.subscriberCount = subscriptions.filter(
    (subscription) => subscription.repositoryId === repo.id && isAccessValid(subscription),
  ).length
})

const readingList: ReadingListItem[] = [
  { id: 'read-1', userId: 'u0', repositoryId: 'r2', addedAt: ago(20) },
  { id: 'read-2', userId: 'u0', repositoryId: 'r5', addedAt: ago(12) },
]

const followingPublisherIds = ['u1', 'u3']

const notifications: Notification[] = [
  {
    id: 'n-1',
    userId: 'u0',
    type: 'new_commit',
    repositoryId: 'r2',
    actorId: 'u1',
    read: false,
    createdAt: ago(1, 11),
  },
  {
    id: 'n-2',
    userId: 'u0',
    type: 'subscription_expiring',
    repositoryId: 'r2',
    subscriptionId: 'sub-01',
    read: false,
    createdAt: ago(1, 8),
  },
  {
    id: 'n-3',
    userId: 'u0',
    type: 'publisher_announcement',
    repositoryId: 'r5',
    actorId: 'u2',
    announcement: 'The attention economy issue is now complete. Field notes, the replication guide, and the full methods appendix are included in this release.',
    read: false,
    createdAt: ago(3, 13),
  },
  {
    id: 'n-4',
    userId: 'u0',
    type: 'new_commit',
    repositoryId: 'r6',
    actorId: 'u4',
    read: true,
    createdAt: ago(1, 7),
  },
  {
    id: 'n-5',
    userId: 'u0',
    type: 'payment_success',
    repositoryId: 'r6',
    subscriptionId: 'sub-03',
    orderId: 'ord-03',
    read: true,
    createdAt: ago(65),
  },
  {
    id: 'n-6',
    userId: 'u0',
    type: 'repository_published',
    repositoryId: 'r7',
    actorId: 'u5',
    read: true,
    createdAt: ago(5, 15),
  },
  {
    id: 'n-7',
    userId: 'u0',
    type: 'payment_failed',
    repositoryId: 'r2',
    orderId: 'ord-failed-demo',
    read: false,
    createdAt: ago(41),
  },
]

const paymentSettings = {
  provider: 'WeChat Pay',
  integrationStatus: 'demo' as const,
  merchantName: 'Elena Chen — Demo Merchant',
  merchantId: 'DEMO-WX-209418',
  commissionRate: 0.15,
  settlementCycle: 'monthly' as const,
  currency: 'CNY',
  payoutAccount: 'Demo settlement account •••• 8821',
  notifyEmail: 'elena@xinyuji.example',
}

const followerBase: Record<string, number> = {
  u0: 1284,
  u1: 2418,
  u2: 1096,
  u3: 1732,
  u4: 2054,
  u5: 894,
}

const publisherIds = ['u0', 'u1', 'u2', 'u3', 'u4', 'u5']
const publisherStats: PublisherStats[] = publisherIds.map((userId) => {
  const ownedRepos = repositories.filter((repository) => repository.publisherId === userId)
  const ownedRepoIds = new Set(ownedRepos.map((repository) => repository.id))
  const creatorOrders = orders.filter(
    (order) => order.status === 'paid' && ownedRepoIds.has(order.repositoryId),
  )
  const gross = creatorOrders.reduce((sum, order) => sum + order.amount, 0)
  const subscriptionsForCreator = subscriptions.filter((subscription) => ownedRepoIds.has(subscription.repositoryId) && isAccessValid(subscription))
  const monthlyRevenue = subscriptionsForCreator.reduce((sum, subscription) => {
    const plan = planById.get(subscription.planId)
    if (!plan) return sum
    return sum + (plan.billingCycle === 'yearly' ? plan.price / 12 : plan.price)
  }, 0)
  return {
    userId,
    repositoryCount: ownedRepos.length,
    subscriberCount: ownedRepos.reduce((sum, repository) => sum + repository.subscriberCount, 0),
    totalReads: ownedRepos.reduce((sum, repository) => sum + repository.stats.readers, 0),
    followers: followerBase[userId] ?? 0,
    monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
    totalEarnings: Math.round(gross * (1 - paymentSettings.commissionRate) * 100) / 100,
  }
})

export const COMMISSION_RATE = paymentSettings.commissionRate

const discussions: Discussion[] = [
  {
    id: 'd-1',
    repositoryId: 'r1',
    authorId: 'u2',
    title: 'How do you know when a question is good enough to keep?',
    description: 'The chapter on questions suggests keeping a small set of live questions, but I struggle to tell a good question from a merely interesting one.\n\nHow do you decide when to stop sharpening and start answering?',
    type: 'question',
    reference: { type: 'file', path: 'chapters/02-questions.md' },
    status: 'open',
    reactions: [{ key: 'like', userIds: ['u1', 'u4', 'u7'] }, { key: 'insight', userIds: ['u0'] }],
    labels: ['questions', 'practice'],
    createdAt: ago(12, 14),
    updatedAt: ago(2, 18),
    comments: [
      {
        id: 'dc-1-1',
        discussionId: 'd-1',
        authorId: 'u0',
        body: 'I use a simple test: can I state what would make the question obsolete? If not, it is usually still a theme rather than a question.',
        createdAt: ago(9, 11),
        reactions: [{ key: 'like', userIds: ['u2', 'u4', 'u6'] }],
      },
      {
        id: 'dc-1-2',
        discussionId: 'd-1',
        authorId: 'u4',
        body: 'That test is useful. I also ask whether the answer would change a decision this month; if not, it goes in the parking lot.',
        createdAt: ago(7, 9),
        reactions: [{ key: 'insight', userIds: ['u0', 'u2'] }],
      },
      {
        id: 'dc-1-3',
        discussionId: 'd-1',
        authorId: 'u2',
        body: 'The decision test is the missing piece for me. Thanks both — I will try it on the three questions I have been carrying around.',
        createdAt: ago(2, 18),
        reactions: [{ key: 'heart', userIds: ['u0'] }],
      },
    ],
  },
  {
    id: 'd-2',
    repositoryId: 'r1',
    authorId: 'u0',
    title: 'A small addition to the uncertainty exercise',
    description: 'I tried the uncertainty exercise with a group and added a step: write down the cost of being wrong before writing the probability. It made the conversation much more concrete.\n\nI closed this thread after folding the idea into the working notes.',
    type: 'idea',
    reference: { type: 'commit', commitId: 'c-r1-0-1' },
    status: 'closed',
    reactions: [{ key: 'heart', userIds: ['u2', 'u5'] }],
    labels: ['exercises', 'facilitation'],
    createdAt: ago(30, 10),
    updatedAt: ago(14, 16),
    comments: [
      {
        id: 'dc-2-1',
        discussionId: 'd-2',
        authorId: 'u1',
        body: 'The cost-of-being-wrong step is a good addition. I would keep it optional for solo readers, but it works well in a group.',
        createdAt: ago(22, 12),
        reactions: [{ key: 'like', userIds: ['u0', 'u3'] }],
      },
      {
        id: 'dc-2-2',
        discussionId: 'd-2',
        authorId: 'u0',
        body: 'Agreed. I added it as an optional variation instead of changing the main exercise.',
        createdAt: ago(14, 16),
        reactions: [],
      },
    ],
  },
  {
    id: 'd-3',
    repositoryId: 'r2',
    authorId: 'u4',
    title: 'Evaluation harness for small local models',
    description: 'The guide focuses on hosted models. Does anyone have a minimal harness for comparing small local models on the same evaluation set?\n\nIdeally something that can run on a laptop and produce the same summary table.',
    type: 'question',
    reference: { type: 'file', path: 'guide/evaluation.md' },
    status: 'open',
    reactions: [{ key: 'like', userIds: ['u1', 'u4', 'u7'] }, { key: 'insight', userIds: ['u0'] }],
    labels: ['evaluation', 'local-models'],
    createdAt: ago(18, 9),
    updatedAt: ago(5, 13),
    comments: [
      {
        id: 'dc-3-1',
        discussionId: 'd-3',
        authorId: 'u1',
        body: 'I have a small script that runs each model through the same YAML cases and writes a CSV. I will clean it up and share it in the next revision.',
        createdAt: ago(15, 15),
        reactions: [{ key: 'heart', userIds: ['u0', 'u4'] }],
      },
      {
        id: 'dc-3-2',
        discussionId: 'd-3',
        authorId: 'u4',
        body: 'That would be perfect. A CSV plus the prompt set is enough for our team.',
        createdAt: ago(5, 13),
        reactions: [],
      },
    ],
  },
  {
    id: 'd-4',
    repositoryId: 'r3',
    authorId: 'u3',
    title: 'Which capture tool actually survives a busy week?',
    description: 'I have tried three note systems this year and all of them collapsed by Friday. What is the smallest capture workflow that has survived a real week for you?',
    type: 'research',
    reference: { type: 'repository' },
    status: 'open',
    reactions: [{ key: 'heart', userIds: ['u2', 'u5'] }],
    labels: ['workflow', 'capture'],
    createdAt: ago(8, 8),
    updatedAt: ago(1, 20),
    comments: [
      {
        id: 'dc-4-1',
        discussionId: 'd-4',
        authorId: 'u0',
        body: 'One inbox, one weekly review, and no more than three active projects. The constraint matters more than the tool.',
        createdAt: ago(6, 10),
        reactions: [{ key: 'like', userIds: ['u3', 'u7', 'u10'] }],
      },
      {
        id: 'dc-4-2',
        discussionId: 'd-4',
        authorId: 'u7',
        body: 'A plain text file has been the most durable for me. Search is good enough, and there is no migration cost.',
        createdAt: ago(4, 17),
        reactions: [{ key: 'insight', userIds: ['u3', 'u4'] }],
      },
      {
        id: 'dc-4-3',
        discussionId: 'd-4',
        authorId: 'u10',
        body: 'The weekly review is the part I keep skipping. I am going to try putting it on the calendar as a fixed appointment.',
        createdAt: ago(3, 9),
        reactions: [],
      },
      {
        id: 'dc-4-4',
        discussionId: 'd-4',
        authorId: 'u3',
        body: 'The calendar idea is probably the real answer. Tools are not the bottleneck.',
        createdAt: ago(1, 20),
        reactions: [{ key: 'like', userIds: ['u0'] }],
      },
    ],
  },
  {
    id: 'd-5',
    repositoryId: 'r5',
    authorId: 'u1',
    title: 'Replication notes for the civic data paper',
    description: 'We reran the analysis on a newer municipal dataset. The direction holds, but the effect size is smaller once we control for reporting lag.\n\nI would love feedback on whether the appendix should include the updated table.',
    type: 'research',
    reference: { type: 'file', path: 'papers/civic-data.md' },
    status: 'open',
    reactions: [{ key: 'like', userIds: ['u1', 'u4', 'u7'] }, { key: 'insight', userIds: ['u0'] }],
    labels: ['replication', 'civic-data'],
    createdAt: ago(16, 12),
    updatedAt: ago(3, 11),
    comments: [
      {
        id: 'dc-5-1',
        discussionId: 'd-5',
        authorId: 'u0',
        body: 'Yes, please include it. The reporting-lag control is exactly the kind of detail that makes the result reusable.',
        createdAt: ago(13, 14),
        reactions: [{ key: 'like', userIds: ['u1', 'u8'] }],
      },
      {
        id: 'dc-5-2',
        discussionId: 'd-5',
        authorId: 'u1',
        body: 'I will add the updated table and a short note on the difference from the original run.',
        createdAt: ago(3, 11),
        reactions: [],
      },
    ],
  },
  {
    id: 'd-6',
    repositoryId: 'r8',
    authorId: 'u7',
    title: 'Would a glossary of recurring terms help?',
    description: 'The articles repeat a handful of terms around attention, leverage, and one-person businesses. A small glossary at the top of the README could make the collection easier to enter.\n\nI can draft it from the existing notes if that is useful.',
    type: 'idea',
    reference: { type: 'file', path: 'README.md' },
    status: 'open',
    reactions: [{ key: 'heart', userIds: ['u2', 'u5'] }],
    labels: ['glossary', 'onboarding'],
    createdAt: ago(6, 10),
    updatedAt: ago(2, 15),
    comments: [
      {
        id: 'dc-6-1',
        discussionId: 'd-6',
        authorId: 'u16',
        body: 'That would be useful. Keep it short — maybe ten terms with one-line definitions and links to the relevant essays.',
        createdAt: ago(4, 9),
        reactions: [{ key: 'like', userIds: ['u7', 'u0'] }],
      },
    ],
  },
  {
    id: 'd-7',
    repositoryId: 'r9',
    authorId: 'u0',
    title: 'Prompt quality for seasonal menus',
    description: 'I tried the recipe generator with a seasonal ingredient list. The structure was good, but the prompt sometimes ignored the dietary constraints.\n\nHas anyone found a reliable way to keep constraints pinned across retries?',
    type: 'feedback',
    reference: { type: 'file', path: 'src/services/aiService.ts' },
    status: 'open',
    reactions: [{ key: 'like', userIds: ['u1', 'u4', 'u7'] }, { key: 'insight', userIds: ['u0'] }],
    labels: ['prompting', 'dietary'],
    createdAt: ago(5, 11),
    updatedAt: ago(1, 9),
    comments: [
      {
        id: 'dc-7-1',
        discussionId: 'd-7',
        authorId: 'u17',
        body: 'I moved the dietary constraints into a separate system message and repeat them in the final instruction. It reduced the misses a lot.',
        createdAt: ago(3, 13),
        reactions: [{ key: 'insight', userIds: ['u0', 'u13'] }],
      },
      {
        id: 'dc-7-2',
        discussionId: 'd-7',
        authorId: 'u13',
        body: 'For home use I also add a hard validation step before showing the recipe. It catches most of the obvious conflicts.',
        createdAt: ago(1, 9),
        reactions: [{ key: 'like', userIds: ['u0'] }],
      },
    ],
  },
]

const realUsers = realRepoData.users as unknown as User[]
const realPublisherStats = realRepoData.publisherStats as unknown as PublisherStats[]
const realRepositories = realRepoData.repositories as unknown as Repository[]
const realBranches = realRepoData.branches as unknown as Branch[]
const realCommits = realRepoData.commits as unknown as Commit[]
const realFiles = realRepoData.files as unknown as RepositoryFile[]
const realAccessPolicies = realRepoData.accessPolicies as unknown as AccessPolicy[]

export const createMockDatabase = (): MockDatabase => ({
  version: 4,
  currentUserId: CURRENT_USER_ID,
  users: [...users, ...realUsers],
  publisherStats: [...publisherStats, ...realPublisherStats],
  repositories: [...repositories, ...realRepositories],
  branches: [...branches, ...realBranches],
  commits: [...commits, ...realCommits],
  files: [...files, ...realFiles],
  accessPolicies: [...accessPolicies, ...realAccessPolicies],
  plans,
  subscriptions,
  orders,
  notifications,
  readingList,
  discussions,
  followingPublisherIds,
  paymentSettings,
  preferences: { locale: 'en', theme: 'system' },
})
