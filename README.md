# XINYUJI (新语集)

**A living collection of digital creations.**

*Create. Publish. Discover. Subscribe. Contribute.*

A complete front-end prototype of a repository subscription platform, published as **XINYUJI** in English and **新语集** in Chinese. Repository is
the only subscription object: readers discover repositories, read the free history,
and subscribe to newer versions; creators set the free boundary and pricing, then
watch mock subscribers and earnings.

**The catalogue is real.** 39 public GitHub repositories are mirrored into the prototype and every
synthetic demo repository has been removed. The app is still a frontend prototype: there is no
backend, Git protocol, analytics tracker or payment provider. Mutable state is persisted in
`localStorage` under `folio.mock-database.v6`.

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

### Real repository catalogue

The prototype uses 39 real public GitHub repositories, grouped as a browsable knowledge catalogue:

- **Learning & references** — free-programming-books, coding-interview-university,
  system-design-primer, awesome, public-apis, developer-roadmap, build-your-own-x.
- **Culture & data** — 996.ICU, nocode, chinese-poetry, GitHub-Chinese-Top-Charts, hacker-laws.
- **Practical guides** — HowToCook, the-book-of-secret-knowledge, every-programmer-should-know,
  document-style-guide, the-art-of-command-line, tldr, linux-command, OpenYourMouth.
- **Research & interviews** — papers-we-love, project-based-learning, free-for-dev, CS-Notes,
  JavaGuide, LeetCodeAnimation, You-Dont-Know-JS, Front-end-Developer-Interview-Questions.
- **AI & writing** — awesome-chatgpt-prompts, awesome-design-md, andrej-karpathy-skills,
  Prompt-Engineering-Guide, weekly.
- **Community & discovery** — remote-jobs, awesome-open-source-alternatives,
  awesome-for-non-programmers, Github-Ranking, dan-koe-notes-zh, what-to-eat.

`scripts/import_real_catalog.py` performs partial clones (trees and commit metadata only) into
`data/real-repos2/`, then writes the local catalogue to `src/mock/realCatalog.json`. Repository
trees, READMEs and commit metadata are mirrored; non-README file bodies are loaded on demand from
`raw.githubusercontent.com`. Covers and avatars are downloaded locally.

A few listed URLs had moved or disappeared, so their closest active publics were used:
`dwmkerr/hacker-laws` for hacker-laws, `nilbuild/developer-roadmap` for developer-roadmap,
`ChHsiching/GitHub-Chinese-Top-Charts` for the deleted GrowingGit repository, `f/prompts.chat` for
awesome-chatgpt-prompts, and `rikai/OpenYourMouth` for the missing heyman/heisenberg recipe repo.

The supplied GitData OpenAPI file only declares a relative `/api/v1` server with no host or session,
so the importer uses GitHub's public API and mirrors. It can be pointed at a deployed GitData host
when one is available.

### Discover and Following

Both pages share one centered three-column shell: a sticky 256px left sidebar, a 660px Bluesky-style
post timeline, and a 300px context rail. Both vertical rules span the full viewport height. There is
no top navigation. The repository detail page hides the left sidebar entirely so the document can
use the full width.

- The centered shell keeps the sidebar next to the feed instead of pinning it to the browser edge.
- The left sidebar starts with the current user's avatar, then Discover, Following, Search,
  Subscriptions and Notifications, followed by Creator Studio, Profile, Settings and a New
  repository entry.
- The feed header has only the two Bluesky-style tabs, Discover and Following. There is no filter
  control in the feed itself; topics in the context rail drive discovery.
- The right panel is a flat stack of sections separated by fine rules: compact search, trending
  topics, publishers, repositories. Language/theme and the XINYUJI wordmark + tagline sit after a
  rule at the bottom, without a boxed background.
- Discover topics filter the feed in place; Following shows the same topic links as search entries.
- Discover and Following each carry one quiet context line under the tabs. The rule between the feed
  and the right rail is a page-level divider that reaches both the top and bottom of the viewport,
  matching the left navigation rule.
- A feed item is a user-authored Post with an optional X/Twitter-style Repository Preview Card. A
  fixed 44px avatar rail and one content column hold the author row, the post copy and the card. A
  post can contain copy, a repository, or both; text-only posts are supported.
- The entire Preview Card is a link: cover, title, description, source, and card whitespace all open
  the repository. The title has explicit link styling and an external-link icon. The card uses a
  1.91:1 cover, a 15–16px title, a two-line description and a `github.com / owner / repo` source.
- Covers use the repository social preview image first, then a meaningful README image, then a
  generated local cover built from the title and topics. Image failures fall through the same chain;
  cards never show a gray placeholder.
- Post time belongs to the author row. Repository Activity sits below the card and carries its own
  repository-update timestamp, a meaningful latest-commit message and file/type scale. Post and
  repository times are deliberately separate; merge, chore, auto-update and technical commit
  messages are suppressed, so no fake activity is generated.
- Topics are plain inline links, not pills. The six-action bar follows Bluesky exactly: Discuss,
  Repost, Like, Bookmark, Share, More. Discussion counts come from real discussion data; Like and
  Repost counts are simulated platform engagement stored separately from GitHub Stars. Free / paid /
  subscribed is kept as quiet secondary text.
- Repost, Like and Bookmark persist per user and toggle without double-counting. Repost is an
  in-product state, not a copy-link action. More contains Open repository, Copy link, View publisher,
  reading-list controls and clearly labelled `Soon` entries for hide/mute/report.
- **Following** shows Posts by the people you follow, including their Reposts, sorted by post time.
  A Repost displays the original author, original copy and original card with a `Reposted by` line.
  It remains separate from the subscription library.
- **New post** in the left sidebar (and the mobile bottom bar) opens a composer. Paste a GitHub URL,
  an app `/r/slug` link or choose a repository; add optional recommendation copy; preview the final
  post; publish. Repository and copy are both optional individually, but one is required.
- On laptops the sidebar collapses to an icon rail; on mobile it becomes a bottom navigation with
  a More sheet, and the context rail is hidden.
- Creator Studio uses the same centered shell with a sticky 216px sidebar.
- Publisher profiles drop the decorative banner and start directly with the identity block.
- A post shows only what exists: de-duplicated author identity, optional user copy, optional
  Repository Preview Card, optional activity, up to two topics, quiet access status and the
  six-action Bluesky bar. Stars are never presented as subscribers.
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
  repository title, and the actions. The README/Files/Commits/Discussions/About tabs sit directly
  below it.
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

`src/mock/realCatalog.json` is generated from the real repositories: 39 repositories, 38 real
maintainers plus the demo reader account, branches, five real commits per repository, access
policies and file trees (the tree is capped at 220 entries per repository; READMEs are mirrored in
full up to 160 KB). `realDatabase.ts` adds the demo account, seeded Posts, Post interactions,
discussions, reading list and follow graph. Posts and Repositories are independent entities; multiple
Posts can point at the same Repository, and Reposts reference an original Post.

All catalogued repositories are free. There are no synthetic paid repositories, plans,
subscriptions, orders or notifications in this dataset. Creator Studio therefore has no repositories
for the demo reader; switch to a real maintainer account in Settings to inspect their profile.

## Demo flows worth trying

1. **Browse the feed** — Discover is a chronological stream of user Posts, including text-only posts.
   Open a repository from its Preview Card, then switch README / Files / Commits / Discussions / About.
2. **Read real content** — the README, file tree and commit history come from the mirror. Click a
   non-README text file to load its real body from the repository mirror; images open in place.
3. **Discuss** — open Discussions, filter by status/type, create a discussion, add a comment with
   preview, react, and close/reopen your own discussion.
4. **Follow maintainers** — follow a real publisher from the context rail; Following is fed by their
   Posts and Reposts, not by subscriptions.
5. **Share a public page** — repository and publisher pages open in a new tab, hide the reader
   sidebar and offer a share action.
6. **Publish a post** — choose New post, paste a repository URL or pick from the datalist, add optional
   recommendation copy, preview and publish. Text-only posts are allowed.
7. **Inspect the catalogue mirror** — `python3 scripts/import_real_catalog.py` regenerates
   `realCatalog.json` and local covers/avatars from the partial clones.

## Structure

```
src/
  mock/        real repository catalogue, real-only database, shared types
  lib/         access evaluator, markdown/text helpers
  store/       AppStore (state + actions + lightweight localStorage persistence)
  i18n.tsx     English/简体中文 dictionaries and locale-aware formatters
  components/  reader/studio shells, discussions, UI primitives, markdown
  pages/       Reader Space, Studio, preview
  styles.css   base component styles
  design-v3.css  current design system
scripts/       real catalogue importer
prompts/       product and design briefs
```

## Prototype limits

Publish/unpublish, checkout, renewals, settlement, and notifications are simulated. All current
repositories are free, so paid-access and subscription flows have no seeded data in this catalogue;
the access evaluator remains in place for future fixtures. Content editing, uploads, Git operations,
and real payments are out of scope. File bodies beyond READMEs are fetched from the public mirror
on demand, so the reader needs network access for those files.
