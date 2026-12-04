# XINYUJI (新语集)

**A living collection of digital creations.**

*Create. Publish. Discover. Subscribe. Contribute.*

A complete front-end prototype of a repository subscription platform, published as **XINYUJI** in English and **新语集** in Chinese. Repository is
the only subscription object: readers discover repositories, read the free history,
and subscribe to newer versions; creators set the free boundary and pricing, then
watch mock subscribers and earnings.

**Everything runs locally with mock data.** No Git remote, backend, analytics tracker,
or payment provider is connected. State is persisted in `localStorage` under
`folio.mock-database.v4`.

## Run

```bash
npm install
npm run dev      # http://localhost:5187
npm run build    # type-check + production build
```

## What is inside

**Repository is the subscription object.** There is no blog, article, or separate content object:
the README is the repository's own introduction, the commit history is its version record, and the
subscription unlocks versions after a single free-access boundary.

The interface follows a quiet, technical design system: a centered shell with a sticky left
navigation for the Reader Space (no top navigation), a three-column Discover/Following layout, and
a GitHub-like repository page that hides the navigation and uses the full reading width.

| Area | Routes |
| --- | --- |
| Reader Space | `/` (Discover), `/following`, `/search`, `/subscriptions`, `/notifications`, `/publishers/:username`, `/r/:slug`, `/settings` |
| Creator Studio | `/studio`, `/studio/repositories`, `/studio/repositories/:slug/:tab`, `/studio/subscribers`, `/studio/earnings`, `/studio/payments` |
| Repository Preview | `/preview/:slug?identity=visitor\|subscriber` |

### Real repository mirrors

Two real public repositories are mirrored into the prototype and merged into the mock database:

- `itsMelo/dan-koe-notes-zh` — DanKoe Top 100 文章的中文概括总结翻译
- `liu-ziting/what-to-eat` — 一饭封神，一个基于 AI 的智能菜谱生成平台

`scripts/import_real_repos.py` walks local checkouts under `data/real-repos/`, reads GitHub's REST
API for metadata and commit history, copies the complete repository trees to
`public/repos/<slug>/`, and writes the typed data to `src/mock/realRepos.json`. Real file bodies are
rehydrated from that generated bundle on load and are deliberately omitted from `localStorage`, so
the saved session stays small.

The supplied GitData OpenAPI file declares only a relative `/api/v1` server and no host or session,
so this importer targets the GitHub public API. When a deployed GitData URL is available it can be
pointed at that host instead.

### Discover and Following

Both pages share one centered three-column shell: a sticky 256px left sidebar, a 620px continuous
feed, and a 340px context rail. Both vertical rules span the full viewport height. There is no top navigation. The repository detail page hides the
left sidebar entirely so the document can use the full width.

- The centered shell keeps the sidebar next to the feed instead of pinning it to the browser edge.
- The left sidebar starts with the current user's avatar, then Discover, Following, Search,
  Subscriptions and Notifications, followed by Creator Studio, Profile, Settings and a New
  repository entry.
- The feed header has only the two Bluesky-style tabs, Discover and Following. There is no filter
  control in the feed itself; topics in the context rail drive discovery.
- The right panel is a stack of rounded, background-only boxes (search, trending topics, popular
  publishers, popular repositories). Language/theme and the XINYUJI wordmark + tagline sit after a
  rule at the bottom, without a background box.
- Both rails use the same order and behavior: search, trending topics, publishers, repositories.
  Topic clicks filter the current feed in place on both pages.
- Feed items include the first image from the repository README when one exists; otherwise the
  excerpt carries the post.
- **Following** uses the same feed item component, fed by the publishers you follow and sorted by
  update time. It is deliberately separate from the subscription library. Its rail suggests
  publishers and repositories instead of repeating the Discover charts.
- On laptops the sidebar collapses to an icon rail; on mobile it becomes a bottom navigation with
  a More sheet, and the context rail is hidden.
- Creator Studio uses the same centered shell with a sticky 216px sidebar.
- Publisher profiles drop the decorative banner and start directly with the identity block.
- A feed item shows only: publisher, repository name, description, a short README excerpt, up to
  three topics, free/paid with the monthly price, and one read or subscribe action. No covers,
  commit counts, branch names, hashes, or subscriber counts.
- Topic selection filters the stream; the rail stays lightweight with text lists only.

### Discussions

Every repository has its own Discussions, built on a single Issue-like object rather than a separate
issue tracker:

- Types: Question, Idea, Feedback, Research; status Open / Closed; optional labels.
- Optional reference to the whole repository, a file path, or a commit.
- Description and comments rendered as Markdown, with reactions, reply, close and reopen actions.
- Create discussions from the repository tab, filter by status/type, search, and sort by recently
  updated, newest, or most discussed.
- Discussion state is mock data persisted in `localStorage`; it never creates a repository file or
  commit.

### Repository page

- Repository header: a sticky compact bar with the repository logo, `owner / repository-name`, the
  repository title, and the actions. The README/Files/Commits/About tabs sit directly below it.
- Description, metadata and topics are collapsed by default; the Details button (before the manage
  action) expands them. Once opened manually they stay open while scrolling. The page-top spacing
  is part of the sticky header, so the logo, owner/name and title never move between collapsed,
  expanded, or scrolled states.
- The README outline stays pinned to the right below the measured height of the sticky header,
  instead of sliding underneath the tabs.
- Repository and publisher pages open in a new tab, hide the reader sidebar, use the full 1240px
  width, and offer a share action; both are public, directly linkable pages.
- Tabs: README, Files, Commits, Discussions, About. README and Files use a two-column grid with
  the side panel; Commits, Discussions and About use the full content width (1176px at 1440). The
  page always reserves the scrollbar track and each tab starts at the top.
- The content and side panel align to the tab divider: content starts at its left edge,
  the panel ends at its right edge (the panel block, not its text).
- One sticky side panel whose content follows the current view:
  - README → an "On this page" outline generated from the README headings, with scroll-spy.
  - Files → the file tree (branch selector, expandable directories, lock icons for subscriber-only
    files). Choosing a markdown file swaps the panel for that file's outline, with an inline
    `On this page / Back to files` link; the directory in the file header also returns to the tree.
    Choosing any other file keeps the tree.
  - Commits and About → no panel; they use the full content width, with commit filters in the
    content header.
- README renders as technical documentation: 820px measure, compact headings, tables, code blocks
  with language label and copy action, images, task lists, and KaTeX math.
- The panel becomes a drawer on tablet/mobile; a single button in the tab bar opens whatever the
  current panel would show.

### Access & Pricing

`/studio/repositories/:slug/access` has three parts only:

1. **Access model** — Free repository or Paid repository.
2. **Free access** — README is always free; the creator picks **Free access through** a date or a
   specific commit. Everything committed at or before that point is readable by visitors; newer
   commits keep their metadata visible but their file contents and diffs require a subscription.
3. **Subscription pricing** — monthly and/or yearly price, currency, optional plan description.

The page previews the resulting visitor and subscriber views with the real evaluator, shows the
free/locked commit split on a timeline, and saves the boundary + plans to the mock data layer.

### Access Policy Evaluator

`src/lib/access.ts` is the single decision point used by the reader, files, commit history,
historical versions, previews, and studio summaries:

1. Private repository gate (visibility is separate from monetization).
2. Owner access.
3. README → always free.
4. Free repository → everything free.
5. Commit content at or before the boundary → free.
6. Content after the boundary → requires an active entitlement.
7. Content without a timestamp or without a boundary → paid (fail closed).

Commit **metadata** (message, author, date, hash, changed file paths) is always visible; only the
content and diffs after the boundary are locked. Historical access always uses each commit's own
`committedAt`, so moving a commit moves the free window with it.

## Mock data

`src/mock/` contains a single relational dataset: 16 users (1 current reader/creator,
5 further publishers, 10 readers), 7 repositories, 3 branches and 12 commits each,
15+ files/directories per repository, access policies, plans, subscriptions, orders,
notifications, reading list, publisher stats, and payment settings.

READMEs are real long-form Markdown (tables, quotes, code, math, images, links).
Commit messages, dates, authors, and changed files are generated with a deterministic
hash so history stays coherent. Each repository has a free-access boundary derived from its seed
configuration (free repositories have none).

## Demo flows worth trying

1. **Set the free boundary** — Studio → *The Art of Thinking* → Access & Pricing: choose *By date*
   or *By commit*, watch the free/subscriber split update on the timeline, save, then open the
   Visitor and Subscriber previews.
   On the repository page, switch README / Files / Commits and watch the right-hand tree stay in
   place while the outline changes to file metadata or commit filters.
2. **Read as a visitor** — open *Independent Research Journal* as a reader: README is readable, the
   commit list shows every version, but selecting a commit after the boundary reveals only its
   metadata and a lock.
3. **Buy a subscription** — from that locked version, subscribe with a failed demo payment (no
   access granted), retry with success, and the same commit unlocks in place.
4. **Delayed publication** — Studio → *The Art of Thinking* → Content → “Make older” moves a mock
   commit 120 days back; the boundary (date or commit mode) recalculates immediately.
5. **Free repository** — *Open Source Data Toolkit* and *The Interface Almanac* have no boundary:
   every commit and file is open.
6. **Creator economics** — switch the demo publisher in the Studio top bar (or Settings) to see each
   publisher's own subscribers, MRR, and simulated earnings.

## Structure

```
src/
  mock/        types, relational seed data, README/commit content
  lib/         boundary-based access evaluator, markdown/text helpers
  store/       AppStore (state + actions + localStorage persistence)
  i18n.tsx     English/简体中文 dictionaries and locale-aware formatters
  components/  top navigation, studio shell, UI primitives, charts, markdown, checkout
  pages/       Reader Space pages, Studio pages, preview
  styles.css   base component styles and legacy surfaces
  design-v3.css  current design system: tokens, top nav, feed, three-column reader, studio
prompts/        the product and design briefs this prototype was built from
```

## Prototype limits

Publish/unpublish, checkout, renewals, settlement, and notifications are simulated.
Content editing, uploads, Git operations, collaboration, and real payments are out of scope and
marked as demo in the UI. Git clone/fetch authorization is intentionally out of scope: it would have
to be enforced at the Git protocol layer, not by hiding files in the web reader.
