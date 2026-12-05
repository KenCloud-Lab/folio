import catalog from './realCatalog.json'
import type {
  AccessPolicy,
  Branch,
  Commit,
  Discussion,
  DiscussionComment,
  DiscussionReaction,
  DiscussionStatus,
  DiscussionType,
  MockDatabase,
  Order,
  PublisherStats,
  ReadingListItem,
  Repository,
  Post,
  PostInteraction,
  RepositoryFile,
  Subscription,
  User,
} from './types'

export const CURRENT_USER_ID = 'u0'
export const COMMISSION_RATE = 0.15

const currentUser: User = {
  id: CURRENT_USER_ID,
  name: 'Elena Chen',
  username: 'elenachen',
  avatar: '/avatars/elena.svg',
  bio: 'Reader, writer, and the local demo account for this prototype.',
  website: 'https://example.com/elena',
  location: 'Berlin, Germany',
  joinedAt: '2023-03-14T09:00:00.000Z',
  role: 'reader',
}

const catalogUsers = catalog.users as unknown as User[]
const DISPLAY_TITLES: Record<string, string> = {
  'free-programming-books': 'Free Programming Books',
  'coding-interview-university': 'Coding Interview University',
  'system-design-primer': 'System Design Primer',
  'awesome': 'Awesome',
  'public-apis': 'Public APIs',
  'developer-roadmap': 'Developer Roadmap',
  'build-your-own-x': 'Build Your Own X',
  '996.ICU': '996.ICU',
  'nocode': 'No Code',
  'chinese-poetry': 'Chinese Poetry',
  'HowToCook': 'How to Cook',
  'the-book-of-secret-knowledge': 'The Book of Secret Knowledge',
  'every-programmer-should-know': 'Every Programmer Should Know',
  'document-style-guide': 'Document Style Guide',
  'the-art-of-command-line': 'The Art of Command Line',
  'GitHub-Chinese-Top-Charts': 'GitHub Chinese Top Charts',
  'papers-we-love': 'Papers We Love',
  'project-based-learning': 'Project-Based Learning',
  'free-for-dev': 'Free for Dev',
  'CS-Notes': 'CS Notes',
  'JavaGuide': 'Java Guide',
  'weekly': 'Weekly',
  'awesome-chatgpt-prompts': 'Awesome ChatGPT Prompts',
  'awesome-design-md': 'Awesome Design MD',
  'andrej-karpathy-skills': 'Andrej Karpathy Skills',
  'Prompt-Engineering-Guide': 'Prompt Engineering Guide',
  'remote-jobs': 'Remote Jobs',
  'LeetCodeAnimation': 'LeetCode Animation',
  'You-Dont-Know-JS': "You Don't Know JS",
  'Front-end-Developer-Interview-Questions': 'Front-end Developer Interview Questions',
  'tldr': 'tldr',
  'linux-command': 'Linux Command',
  'hacker-laws': 'Hacker Laws',
  'OpenYourMouth': 'Open Your Mouth',
  'awesome-open-source-alternatives': 'Awesome Open Source Alternatives',
  'awesome-for-non-programmers': 'Awesome for Non-Programmers',
  'Github-Ranking': 'GitHub Ranking',
  'dan-koe-notes-zh': 'Dan Koe 中文笔记',
  'what-to-eat': '一饭封神 · What to Eat',
}
const repositories = (catalog.repositories as unknown as Repository[]).map((repository) => ({
  ...repository,
  displayTitle: DISPLAY_TITLES[repository.slug] ?? repository.name,
}))
const branches = catalog.branches as unknown as Branch[]
const commits = catalog.commits as unknown as Commit[]
const files = catalog.files as unknown as RepositoryFile[]
const accessPolicies = catalog.accessPolicies as unknown as AccessPolicy[]
const publisherStats = catalog.publisherStats as unknown as PublisherStats[]

const users: User[] = [currentUser, ...catalogUsers.filter((user) => user.id !== CURRENT_USER_ID)]
const repoBySlug = new Map(repositories.map((repo) => [repo.slug, repo]))
const filesByRepo = new Map<string, RepositoryFile[]>()
files.forEach((file) => {
  const list = filesByRepo.get(file.repositoryId) ?? []
  list.push(file)
  filesByRepo.set(file.repositoryId, list)
})
const commitsByRepo = new Map<string, Commit[]>()
commits.forEach((commit) => {
  const list = commitsByRepo.get(commit.repositoryId) ?? []
  list.push(commit)
  commitsByRepo.set(commit.repositoryId, list)
})

const userByUsername = (username: string): string =>
  users.find((user) => user.username.toLowerCase() === username.toLowerCase())?.id ?? CURRENT_USER_ID

const repo = (slug: string): Repository => {
  const found = repoBySlug.get(slug)
  if (!found) throw new Error(`Missing real repository ${slug}`)
  return found
}
const readmePath = (slug: string): string | undefined => {
  const repository = repo(slug)
  return filesByRepo.get(repository.id)?.find((file) => file.type === 'file' && /^readme\.md$/i.test(file.name))?.path
}
const latestCommitId = (slug: string): string | undefined => {
  const repository = repo(slug)
  return commitsByRepo.get(repository.id)?.[0]?.id
}
const ownerId = (slug: string): string => repo(slug).publisherId

const reaction = (key: DiscussionReaction['key'], userIds: string[]): DiscussionReaction => ({ key, userIds })

const comment = (
  id: string,
  discussionId: string,
  authorId: string,
  body: string,
  daysBefore: number,
  reactions: DiscussionReaction[] = [],
): DiscussionComment => ({
  id,
  discussionId,
  authorId,
  body,
  createdAt: daysAgo(daysBefore, 11),
  reactions,
})

const daysAgo = (days: number, hour = 10): string => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, 12, 0, 0)
  return date.toISOString()
}

const makeDiscussion = (
  id: string,
  slug: string,
  authorId: string,
  title: string,
  description: string,
  type: DiscussionType,
  status: DiscussionStatus,
  labels: string[],
  createdDaysAgo: number,
  updatedDaysAgo: number,
  reference: Discussion['reference'],
  reactions: DiscussionReaction[],
  comments: DiscussionComment[],
): Discussion => ({
  id,
  repositoryId: repo(slug).id,
  authorId,
  title,
  description,
  type,
  reference,
  status,
  reactions,
  labels,
  createdAt: daysAgo(createdDaysAgo, 9),
  updatedAt: daysAgo(updatedDaysAgo, 18),
  comments: comments.map((item) => ({ ...item, discussionId: id })),
})

const discussions: Discussion[] = [
  makeDiscussion(
    'd-1', 'free-programming-books', CURRENT_USER_ID,
    'Which book should I start with for systems programming?',
    'The list is enormous. If I want a solid foundation in systems programming without getting lost, which three books would you pick first?\n\nI have a background in Python and want to go deeper into memory, processes, and networking.',
    'question', 'open', ['books', 'systems'],
    14, 2,
    { type: 'repository' },
    [reaction('like', [ownerId('awesome'), ownerId('tldr'), ownerId('linux-command')]), reaction('insight', [CURRENT_USER_ID])],
    [
      comment('dc-1-1', 'd-1', ownerId('system-design-primer'), 'Start with *Computer Systems: A Programmer\'s Perspective*, then read the networking chapters in *CSAPP* alongside a small TCP server you write yourself.', 10, [reaction('like', [CURRENT_USER_ID, ownerId('linux-command')])]),
      comment('dc-1-2', 'd-1', ownerId('linux-command'), 'For the Linux side, *The Linux Programming Interface* is the reference I keep coming back to. Read it selectively rather than cover to cover.', 7),
      comment('dc-1-3', 'd-1', CURRENT_USER_ID, 'The "write a small TCP server" advice is exactly what I needed. I will start there and use the books as references.', 2, [reaction('heart', [ownerId('system-design-primer')])]),
    ],
  ),
  makeDiscussion(
    'd-2', 'system-design-primer', ownerId('system-design-primer'),
    'Feedback on the URL shortener walkthrough',
    'I followed the URL shortener chapter and built a small version with a cache in front of the database. The write path was the part that surprised me.\n\nWould it be useful to add a short section on hot-key skew and cache stampedes?',
    'feedback', 'open', ['system-design', 'caching'],
    9, 3,
    { type: 'file', path: readmePath('system-design-primer') },
    [reaction('like', [CURRENT_USER_ID, ownerId('coding-interview-university')]), reaction('heart', [ownerId('free-programming-books')])],
    [
      comment('dc-2-1', 'd-2', CURRENT_USER_ID, 'Yes please. A worked example of a stampede and the lock/early-refresh fixes would make the chapter much more concrete.', 6, [reaction('like', [ownerId('system-design-primer')])]),
      comment('dc-2-2', 'd-2', ownerId('system-design-primer'), 'That is a fair gap. I will add a short "failure modes" subsection rather than expanding the whole chapter.', 3),
    ],
  ),
  makeDiscussion(
    'd-3', 'coding-interview-university', ownerId('coding-interview-university'),
    'A 12-week plan for someone with a full-time job',
    'The full curriculum is excellent but ambitious. I am trying to build a realistic 12-week plan around 8 hours per week.\n\nHas anyone mapped the topics to a weekly schedule they actually finished?',
    'question', 'open', ['study-plan', 'interview'],
    8, 1,
    { type: 'repository' },
    [reaction('like', [CURRENT_USER_ID, ownerId('CS-Notes'), ownerId('JavaGuide')]), reaction('insight', [ownerId('free-programming-books')])],
    [
      comment('dc-3-1', 'd-3', ownerId('CS-Notes'), 'I would cut the optional advanced topics from the first pass. Data structures, algorithms, and one systems project are enough for most entry-level loops.', 5, [reaction('like', [CURRENT_USER_ID, ownerId('coding-interview-university')])]),
      comment('dc-3-2', 'd-3', ownerId('JavaGuide'), 'Block two evenings for practice problems and one weekend block for a project. Consistency beats a perfect topic order.', 2),
      comment('dc-3-3', 'd-3', CURRENT_USER_ID, 'This is helpful. I was trying to cover everything and losing momentum.', 1),
    ],
  ),
  makeDiscussion(
    'd-4', 'HowToCook', ownerId('HowToCook'),
    'How do you scale the recipes for one person?',
    'Most recipes are written for two to four people. I live alone and end up with leftovers for days.\n\nWould a "one-person" column be useful in the recipe tables, or is it better to add a separate note about freezing and reheating?',
    'idea', 'open', ['recipes', 'scaling'],
    17, 4,
    { type: 'file', path: readmePath('HowToCook') },
    [reaction('heart', [CURRENT_USER_ID, ownerId('OpenYourMouth')]), reaction('like', [ownerId('chinese-poetry')])],
    [
      comment('dc-4-1', 'd-4', ownerId('OpenYourMouth'), 'A separate note is more maintainable. Scaling tables are easy to get wrong because pan size and cooking time do not scale linearly.', 12, [reaction('insight', [CURRENT_USER_ID, ownerId('HowToCook')])]),
      comment('dc-4-2', 'd-4', ownerId('HowToCook'), 'That matches my experience. I will add a short note for the recipes where freezing works well.', 4),
    ],
  ),
  makeDiscussion(
    'd-5', 'chinese-poetry', ownerId('chinese-poetry'),
    'Full-text search over the poems: what index do you use?',
    'I am building a small local search over the JSON files. A simple inverted index works, but CJK tokenization is the hard part.\n\nAny recommendations for a lightweight index that handles classical Chinese well?',
    'research', 'open', ['search', 'cjk'],
    11, 2,
    { type: 'repository' },
    [reaction('insight', [CURRENT_USER_ID, ownerId('free-programming-books')]), reaction('like', [ownerId('weekly')])],
    [
      comment('dc-5-1', 'd-5', CURRENT_USER_ID, 'For a local prototype I have had good results with a character bigram index and a tiny BM25 implementation. It avoids a heavy tokenizer dependency.', 8, [reaction('like', [ownerId('chinese-poetry')])]),
      comment('dc-5-2', 'd-5', ownerId('chinese-poetry'), 'Character bigrams are a sensible baseline for this corpus. I would love to see the evaluation set you use.', 2),
    ],
  ),
  makeDiscussion(
    'd-6', 'awesome-chatgpt-prompts', ownerId('awesome-chatgpt-prompts'),
    'Keeping role prompts consistent across models',
    'The same role prompt behaves differently across model families. Has anyone found a small set of instructions that keeps the persona stable without making every prompt enormous?',
    'feedback', 'open', ['prompts', 'models'],
    6, 1,
    { type: 'commit', commitId: latestCommitId('awesome-chatgpt-prompts') },
    [reaction('like', [CURRENT_USER_ID, ownerId('Prompt-Engineering-Guide')]), reaction('insight', [ownerId('andrej-karpathy-skills')])],
    [
      comment('dc-6-1', 'd-6', ownerId('Prompt-Engineering-Guide'), 'Separate the stable role definition from the task instructions. Repeat only the constraints that matter for the current turn.', 4, [reaction('like', [CURRENT_USER_ID, ownerId('awesome-chatgpt-prompts')])]),
      comment('dc-6-2', 'd-6', ownerId('awesome-chatgpt-prompts'), 'That is a good structure. I will add a short example of a stable role block to the README.', 1),
    ],
  ),
  makeDiscussion(
    'd-7', 'tldr', ownerId('tldr'),
    'Contributing a page for a tool that changes flags often',
    'Some CLI tools rename flags between versions. What is the preferred way to keep a tldr page useful without turning it into a version matrix?',
    'question', 'open', ['contributing', 'cli'],
    5, 3,
    { type: 'file', path: readmePath('tldr') },
    [reaction('like', [ownerId('linux-command'), ownerId('the-art-of-command-line')])],
    [
      comment('dc-7-1', 'd-7', ownerId('linux-command'), 'Keep the most common current flags in the examples and put version-specific notes in the description. Readers mostly need the common path.', 3, [reaction('insight', [CURRENT_USER_ID, ownerId('tldr')])]),
    ],
  ),
  makeDiscussion(
    'd-8', 'linux-command', ownerId('linux-command'),
    'A worked example for find would be useful',
    'The `find` page has a lot of options but few realistic examples. I would like to add one that combines `-name`, `-type`, and `-exec` with a safe delete workflow.\n\nWould that fit the page?',
    'idea', 'open', ['find', 'examples'],
    4, 1,
    { type: 'file', path: readmePath('linux-command') },
    [reaction('like', [CURRENT_USER_ID, ownerId('tldr'), ownerId('the-book-of-secret-knowledge')])],
    [
      comment('dc-8-1', 'd-8', ownerId('tldr'), 'Yes, especially if the delete example first prints the matches and only then runs `-delete`. That is the safer pattern.', 2, [reaction('heart', [CURRENT_USER_ID])]),
    ],
  ),
  makeDiscussion(
    'd-9', 'CS-Notes', ownerId('CS-Notes'),
    'Suggested order for the operating systems notes',
    'I have an interview in six weeks. Should I read the OS notes before or after the networking notes? I have limited time and want the highest-leverage path.',
    'question', 'closed', ['interview', 'operating-systems'],
    20, 12,
    { type: 'repository' },
    [reaction('like', [CURRENT_USER_ID, ownerId('JavaGuide')])],
    [
      comment('dc-9-1', 'd-9', ownerId('CS-Notes'), 'Start with processes and memory, then move to networking. The OS concepts make the networking material easier to retain.', 16, [reaction('like', [ownerId('JavaGuide'), CURRENT_USER_ID])]),
      comment('dc-9-2', 'd-9', CURRENT_USER_ID, 'That order worked for me. I am closing this after mapping the six weeks.', 12),
    ],
  ),
  makeDiscussion(
    'd-10', '996.ICU', CURRENT_USER_ID,
    'How should a team document overtime without turning it into a scoreboard?',
    'I want to document excessive overtime without creating a metric that punishes people who leave on time.\n\nAny examples of teams that tracked the problem without gamifying hours?',
    'research', 'open', ['culture', 'work'],
    13, 2,
    { type: 'repository' },
    [reaction('heart', [ownerId('free-programming-books'), ownerId('weekly')]), reaction('insight', [ownerId('every-programmer-should-know')])],
    [
      comment('dc-10-1', 'd-10', ownerId('every-programmer-should-know'), 'Track patterns by team and week, not by individual. The goal is to find structural causes, not to rank people.', 9, [reaction('like', [CURRENT_USER_ID, ownerId('996.ICU')])]),
      comment('dc-10-2', 'd-10', ownerId('weekly'), 'Publish the response as well as the number. A metric without a follow-up action becomes theatre.', 4, [reaction('insight', [CURRENT_USER_ID])]),
    ],
  ),
]

const hashString = (value: string): number =>
  Array.from(value).reduce((hash, character) => ((hash << 5) - hash + character.charCodeAt(0)) | 0, 0)

const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString()

const POST_CONTENTS: Record<string, string> = {
  'free-programming-books': 'A living index that keeps getting better. I use the subject lists whenever I need a reading path, not just a single book.\n\n#Learning',
  'system-design-primer': 'The diagrams are the fastest way I have found to make system-design trade-offs click. Start with the scaling chapter.',
  'build-your-own-x': 'The fastest way to demystify a tool is to rebuild a tiny version of it.',
  HowToCook: 'Still my favorite example of turning everyday knowledge into a maintainable repository. The step-by-step style is the point.',
  'awesome-chatgpt-prompts': 'I keep coming back to this when I need a prompt pattern, not just another list of ideas. #AI',
  tldr: 'The man-page replacement I actually remember to use.',
  'dan-koe-notes-zh': '收藏很久的中文笔记库，适合慢慢读。建议先看目录，再挑自己关心的主题。',
  'developer-roadmap': 'A useful map for conversations about what to learn next. I disagree with parts of the order, but the map itself is valuable.',
  'chinese-poetry': 'A remarkable data collection. I use it for exploring classical poetry, not for a quick read.',
  '996.ICU': 'A historical record that is still worth understanding.',
  'papers-we-love': 'The reading-group format makes this more than a paper list. Go to the discussions.',
  'awesome-design-md': 'Design-system notes in a form I can actually reuse with an AI coding assistant. #Design',
  'what-to-eat': '周末试了里面的一个菜谱，步骤比大多数美食博客更清楚。',
}

const basePosts: Post[] = repositories.map((repository, index) => ({
  id: `p-${repository.id}`,
  authorId: repository.publisherId,
  content: POST_CONTENTS[repository.slug] ?? '',
  createdAt: daysAgo(2 + (index % 28), 8 + (index % 9)),
  repositoryId: repository.id,
  repostOfId: null,
}))

const systemDesignRepository = repo('system-design-primer')
const currentSystemPost: Post = {
  id: 'p-u0-system-1',
  authorId: CURRENT_USER_ID,
  content: 'Re-reading this for an interview loop. The consistency chapter is the one I keep coming back to — @jwasham’s study plan pairs well with it.\n\nhttps://github.com/donnemartin/system-design-primer\n#SystemDesign',
  createdAt: hoursAgo(2),
  repositoryId: systemDesignRepository.id,
  repostOfId: null,
}
const currentSystemPostTwo: Post = {
  id: 'p-u0-system-2',
  authorId: CURRENT_USER_ID,
  content: 'If you only read one section, start with scaling. The diagrams make the trade-offs much easier to discuss in an interview.',
  createdAt: hoursAgo(5),
  repositoryId: systemDesignRepository.id,
  repostOfId: null,
}
const javaGuideRecommendation: Post = {
  id: 'p-javaguide-system-1',
  authorId: ownerId('JavaGuide'),
  content: 'The distributed-systems trade-off tables are a good complement to the Java backend notes.',
  createdAt: hoursAgo(26),
  repositoryId: systemDesignRepository.id,
  repostOfId: null,
}
const currentTextPost: Post = {
  id: 'p-u0-text-1',
  authorId: CURRENT_USER_ID,
  content: 'Looking for a reading list on distributed systems that sits between a primer and a collection of papers. Any favorites?',
  createdAt: hoursAgo(1),
  repositoryId: null,
  repostOfId: null,
}
const jwashamRepost: Post = {
  id: 'p-repost-1',
  authorId: ownerId('coding-interview-university'),
  content: '',
  createdAt: hoursAgo(3),
  repositoryId: systemDesignRepository.id,
  repostOfId: currentSystemPost.id,
}

const posts: Post[] = [...basePosts, currentSystemPost, currentSystemPostTwo, javaGuideRecommendation, currentTextPost, jwashamRepost]
const originalPosts = posts.filter((post) => !post.repostOfId)

// Simulated platform engagement for each original Post. These are intentionally
// not derived from GitHub stars, forks or watchers.
const postInteractions: PostInteraction[] = originalPosts.map((post, index) => {
  const hash = Math.abs(hashString(post.id))
  return {
    postId: post.id,
    likeCount: 90 + (hash % 4800),
    repostCount: 4 + ((hash >>> 3) % 900),
    likedUserIds: index % 7 === 0 ? [CURRENT_USER_ID] : [],
    repostedUserIds: index % 11 === 0 ? [CURRENT_USER_ID] : [],
  }
})
const repostedSeed = postInteractions.find((interaction) => interaction.postId === currentSystemPost.id)
if (repostedSeed) {
  const reposterId = ownerId('coding-interview-university')
  repostedSeed.repostCount += 1
  if (!repostedSeed.repostedUserIds.includes(reposterId)) repostedSeed.repostedUserIds.push(reposterId)
}

const readingList: ReadingListItem[] = ['free-programming-books', 'system-design-primer', 'dan-koe-notes-zh'].map((slug, index) => ({
  id: `rl-${index + 1}`,
  userId: CURRENT_USER_ID,
  repositoryId: repo(slug).id,
  addedAt: daysAgo(12 - index * 3),
}))

const followingPublisherIds = Array.from(new Set(repositories.slice(0, 5).map((item) => item.publisherId))).slice(0, 3)

const currentPublisherStat: PublisherStats = {
  userId: CURRENT_USER_ID,
  repositoryCount: 0,
  subscriberCount: 0,
  totalReads: 0,
  followers: 0,
  monthlyRevenue: 0,
  totalEarnings: 0,
}

export const createMockDatabase = (): MockDatabase => ({
  version: 6,
  currentUserId: CURRENT_USER_ID,
  users,
  publisherStats: [currentPublisherStat, ...publisherStats],
  repositories,
  branches,
  commits,
  files,
  accessPolicies,
  plans: [],
  subscriptions: [] as Subscription[],
  orders: [] as Order[],
  notifications: [],
  readingList,
  posts,
  postInteractions,
  discussions,
  followingPublisherIds,
  paymentSettings: {
    provider: 'Stripe (demo)',
    integrationStatus: 'demo',
    merchantName: 'XINYUJI Studio',
    merchantId: 'acct_demo',
    commissionRate: COMMISSION_RATE,
    settlementCycle: 'monthly',
    currency: 'CNY',
    payoutAccount: '•••• 4242',
    notifyEmail: 'elena@xinyuji.example',
  },
  preferences: { locale: 'en', theme: 'system' },
})
