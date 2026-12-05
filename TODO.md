# TODO

## Repository language metadata and consistent language bar

**Status:** Planned · **Priority:** P1 · **Scope:** Feed / Repository cards

### Context

Some Repository Preview Cards show a language colour strip while others do not. The strip is not
rendered by the app: it is baked into the GitHub OpenGraph cover image
(`public/repos/real-covers/<slug>.png`). GitHub only draws it when it detects a primary language.

Current catalogue:

- 23 / 39 repositories have a primary language.
- 16 / 39 have `language: null` (for example `awesome`, `coding-interview-university`, `996.ICU`,
  `HowToCook`, `the-art-of-command-line`, `You-Dont-Know-JS`, `dan-koe-notes-zh`).
- The `Repository` model has no `language` field, so the UI cannot normalise this.

### Tasks

- [ ] Add `language: string | null` to the `Repository` type.
- [ ] Populate it from the cached GitHub metadata for all 39 repositories.
- [ ] Optionally add `languages: Record<string, number>` from GitHub's `/languages` endpoint for a
      multi-segment bar (TypeScript 68%, CSS 21%, Other 11%).
- [ ] Render the language indicator in the Repository Preview Card independently of the cover image
      (dot + language label, or a segmented bar if breakdown data exists).
- [ ] Define one consistent fallback for repositories without a detected language
      (`Documentation`, `Mixed`, or an explicitly hidden state).
- [ ] Add i18n strings and verify light/dark themes and mobile/desktop layouts.
- [ ] Verify all 39 repositories, including doc-only repositories and repos whose cover has no strip.

### Acceptance

- Every card follows the same language-display rule.
- The card no longer depends on whatever GitHub happens to bake into the OpenGraph image.
- Language labels use existing theme tokens and remain secondary metadata.
- No fabricated language percentages; missing data is explicit.

### Relevant files

- `src/mock/types.ts`
- `src/mock/realDatabase.ts`
- `src/mock/realCatalog.json`
- `scripts/import_real_catalog.py`
- `src/components/FeedItem.tsx`
- `src/feed-bluesky.css`
