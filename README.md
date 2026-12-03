# Folio — Repository Publishing & Subscription Network

A complete front-end prototype of a publishing platform for Git-native knowledge.
Repositories are the publication: readers discover, read, bookmark, and subscribe;
creators set free/paid boundaries, pricing, and watch mock subscribers and earnings.

**Everything runs locally with mock data.** No Git remote, backend, analytics tracker,
or payment provider is connected. State is persisted in `localStorage` under
`folio.mock-database.v1`.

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

| Area | Routes |
| --- | --- |
| Reader Space | `/` (Discover), `/following`, `/search`, `/subscriptions`, `/notifications`, `/publishers/:username`, `/r/:slug`, `/settings` |
| Creator Studio | `/studio`, `/studio/repositories`, `/studio/repositories/:slug/:tab`, `/studio/subscribers`, `/studio/earnings`, `/studio/payments` |
| Repository Preview | `/preview/:slug?identity=visitor\|subscriber` |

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
  components/  layout, UI primitives, charts, markdown, cards, checkout
  pages/       Reader Space pages, Studio pages, preview
  styles.css   design tokens (light/dark/system) + all component styles
```

## Prototype limits

Publish/unpublish, checkout, renewals, settlement, and notifications are simulated.
Content editing, uploads, Git operations, collaboration, and real payments are out of scope and
marked as demo in the UI. Git clone/fetch authorization is intentionally out of scope: it would have
to be enforced at the Git protocol layer, not by hiding files in the web reader.
