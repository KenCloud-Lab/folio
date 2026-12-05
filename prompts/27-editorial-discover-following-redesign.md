# Task: Redesign Discover & Following Feeds

## 1. Objective

Redesign the Discover and Following pages of the existing application.

Use **Bluesky and X (Twitter) desktop/mobile feeds** as the primary UX references.

The goal is to create a clean, editorial, content-first Repository discovery and subscription experience.

This is NOT a social media clone.

The core content object is a Git Repository, not a social post or article.

The product positioning is:

**A subscription network for continuously evolving knowledge repositories.**

The new design should combine:

- Bluesky's clean, lightweight, content-first feed.
- X's information hierarchy, compact layout and interaction efficiency.
- An editorial reading experience appropriate for knowledge repositories.
- The existing product's Git-native Repository concept.

## 2. Important Constraints

Before implementation:

1. Inspect the existing project structure.
2. Read `src/components/FeedItem.tsx`.
3. Read `src/design-v3.css`.
4. Inspect Discover and Following page components.
5. Inspect existing routing, global navigation, theme variables and responsive breakpoints.
6. Understand existing mock/real repository data structures.

Do not rewrite unrelated modules.

Do not change backend APIs, database schemas or authentication.

Do not remove existing functional interactions.

Do not introduce new dependencies unless absolutely necessary.

Preserve existing i18n and theme support.

All existing repository data must remain compatible.

## 3. Overall Desktop Layout

Target viewport: 1440px.

Use a three-column layout:

- Left navigation: approximately 240–256px.
- Main feed: approximately 640–660px.
- Right context sidebar: approximately 300–340px.

The central feed should have the strongest visual emphasis.

Use a clean, continuous timeline layout.

Avoid:

- Card-based dashboard layouts.
- Shadows around every feed item.
- Excessive rounded containers.
- Large decorative headers.
- Unnecessary background colors.
- Excessive borders.

Use subtle 1px separators between feed items.

The overall appearance should feel closer to Bluesky than a conventional SaaS dashboard.

## 4. Discover and Following Header

Create a sticky feed header.

Display two primary tabs:

- Discover
- Following

Requirements:

- Clear active-tab indicator.
- Subtle bottom border.
- Consistent typography.
- Sticky positioning while scrolling.
- Appropriate background opacity and backdrop behavior.
- No oversized page title.
- No unnecessary descriptions.

Do not introduce additional filters in this iteration.

## 5. Redesign FeedItem

Refactor `src/components/FeedItem.tsx`.

The FeedItem should contain the following sections.

### A. Publisher Identity

Layout:

- Avatar: 40px, circular.
- Publisher display name.
- Username.
- Relative publication/update time.
- More menu.

Typography:

- Publisher name: 13–14px, semibold.
- Username: 12px, secondary color.
- Timestamp: 12px, secondary color.

Avoid redundant identity information.

If publisher display name equals username, display the name only once.

The publisher identity should be visually lightweight.

More menu:

- Add to Reading List / Remove from Reading List.
- Copy Repository Link.
- View Publisher.

Preserve existing actions.

### B. Repository Title

Display the Repository title as the primary content heading.

Requirements:

- 17–19px.
- Semibold.
- Clear contrast.
- Natural line wrapping.
- Hover state uses the existing accent color.
- Click opens the Repository page.

Where available, use a human-readable display title rather than a raw Git repository slug.

Preserve the actual repository name elsewhere as secondary metadata when appropriate.

### C. Repository Description

Display the repository description directly below the title.

Requirements:

- 13–14px.
- Secondary text color.
- Line height approximately 1.55.
- Maximum 2–3 lines.
- Avoid redundant descriptions.

### D. README Content Preview

Do not blindly extract the first 230 characters of README.

Implement a better preview selection strategy using the existing repository data.

Priority:

1. Meaningful introductory paragraph.
2. Short README overview.
3. Selected section heading and description.
4. Repository description as fallback.

Skip:

- Markdown badges.
- Table of contents.
- Installation commands.
- Contribution instructions.
- License boilerplate.
- Empty or meaningless paragraphs.

Do not display duplicate content if the README introduction substantially repeats the repository description.

If no meaningful preview exists, omit this section.

The preview should feel like an editorial introduction, not a technical file dump.

### E. Repository Image / Cover

Remove the current requirement that every FeedItem must contain an image.

Image display rules:

- Only display meaningful cover images or content images.
- Prefer explicitly designated cover images if available.
- Use README images only when they provide meaningful visual information.
- Skip badges, logos, statistics widgets, tiny screenshots and decorative banners.
- Do not use GitHub OpenGraph images as a mandatory fallback.
- If there is no suitable image, render a text-only FeedItem.

Image layout:

- Maximum width: 100%.
- Prefer 16:9 aspect ratio.
- Allow natural aspect ratio where appropriate.
- Maximum height: approximately 220px.
- Use object-fit: cover only when appropriate.
- Use rounded corners around 8px.
- Prevent awkward cropping of screenshots and diagrams.

Do not generate placeholder images.

Do not create empty image containers.

Images should remain lazy-loaded.

### F. Repository Activity Information

Add a subtle metadata row when data is available.

Possible fields:

- Last updated time.
- Commit count.
- Number of files or topics, if meaningful.
- Repository visibility or subscription status.

Example:

`Updated 2 hours ago · 128 commits`

Do not invent activity data.

Do not display GitHub Stars as actual subscriber counts.

If using GitHub Stars in mock data, label them accurately as Stars.

Repository updates should be a meaningful content signal, not just a timestamp.

### G. Topics

Display no more than 2 meaningful topics by default.

Requirements:

- Small typography.
- Lightweight appearance.
- No heavy pill backgrounds.
- Use existing theme colors.
- Click filters Discover feed by topic.
- Preserve existing topic-filtering functionality.

Do not force exactly three topics.

If there are no useful topics, omit the topic section.

### H. Footer Actions

Redesign the footer to reduce visual repetition.

Primary actions:

- Read.
- Save.
- Share.

Use lightweight icon + label interactions.

The primary action should be Read.

Subscription status:

- Free.
- Paid.
- Subscribed.

Display status subtly.

For paid repositories, show the subscription price when relevant.

Do not display a prominent Free badge and a separate Read button on every item.

Suggested behavior:

- Free, not subscribed: Read.
- Paid, not subscribed: Subscribe.
- Subscribed: Read.
- Own repository: Read.

Preserve the existing subscription logic and routing.

Avoid excessive button styling.

### I. More Menu

Preserve the existing menu actions.

Use a clean dropdown menu with consistent spacing and hover states.

## 6. Feed Density and Rhythm

The current FeedItem height is approximately 410px.

Reduce unnecessary vertical space.

Target:

- Text-only repositories: approximately 160–230px.
- Repositories with meaningful cover images: approximately 280–360px.

These are design targets, not fixed heights.

Do not force all items to have the same height.

Use consistent vertical spacing between content sections.

Prioritize readability over aggressive compression.

## 7. Right Context Sidebar

Keep the existing sidebar functionality but redesign its visual presentation.

Sections:

### Search

- Compact search input.
- Subtle border.
- Clear focus state.

### Trending Topics

- Topic name.
- Repository count when available.
- Lightweight list presentation.

### Popular Publishers

- Small avatar.
- Display name.
- Username.
- Follow action if supported.

### Popular Repositories

- Repository title.
- Publisher name.
- Subscriber or reader statistics only when the data genuinely represents those metrics.

Do not use GitHub Stars as subscriber counts.

Visual requirements:

- Avoid nested cards.
- Avoid heavy colored backgrounds.
- Use whitespace and subtle dividers.
- Keep sidebar sections visually distinct but lightweight.

## 8. Discover vs Following

Discover:

- Display repositories recommended for discovery.
- Preserve existing Featured and ranking logic.
- Provide topic filtering.
- Prioritize diversity and content quality.

Following:

- Display repositories from followed publishers and subscribed repositories according to existing data relationships.
- Show meaningful repository updates.
- Make it clear why a repository appears in the feed.
- Avoid introducing social activity that does not exist in the data model.

Do not fabricate user activity or engagement.

## 9. Interaction Behavior

Preserve existing navigation behavior unless there is a clear UX improvement.

Use consistent navigation behavior across the application.

Recommended:

- Publisher avatar/name: open Publisher page.
- Repository title: open Repository page.
- Repository preview: open Repository page.
- Cover image: open Repository page.
- Read: open Repository page.
- Topic: filter Discover.
- Save: toggle Reading List.
- Share: copy/share Repository URL.
- More menu: display available actions.

Do not accidentally trigger parent navigation when clicking nested actions.

Use accessible keyboard navigation and visible focus states.

## 10. Responsive Design

Desktop:

- Three-column layout.
- Fixed/sticky left navigation.
- Center feed.
- Right sidebar.

Tablet:

- Hide or collapse right sidebar.
- Preserve comfortable feed width.
- Maintain readable typography.

Mobile:

- Hide desktop sidebars.
- Use full-width feed.
- Keep Discover/Following tabs sticky.
- Optimize avatar and metadata spacing.
- Avoid horizontal overflow.
- Images should preserve appropriate aspect ratios.
- Footer actions should remain compact and accessible.
- Consider a mobile navigation pattern consistent with the existing application.

## 11. Visual Design Language

Reference:

- Bluesky: clean social timeline and readable content.
- X: efficient information hierarchy and compact metadata.
- Editorial publications: readable titles, meaningful previews and natural content rhythm.

Use the existing design system and CSS variables.

Do not introduce a new unrelated color palette.

Support all existing themes.

Maintain light/dark theme compatibility.

Use subtle hover transitions.

Avoid excessive animation.

## 12. Code Quality

- Keep FeedItem reusable.
- Separate content presentation from data interpretation where appropriate.
- Avoid duplicating Discover and Following implementations.
- Reuse existing components.
- Preserve TypeScript types.
- Handle missing descriptions, missing README, missing images and missing metadata.
- Avoid unnecessary re-rendering.
- Add clear comments around non-obvious preview extraction and image-selection rules.
- Do not hardcode mock repository content inside UI components.

## 13. Acceptance Criteria

The redesign is complete only when:

1. Discover and Following both use the new FeedItem design.
2. The layout is visually balanced at 1440px.
3. The page has a clean Bluesky-inspired timeline appearance.
4. No image is forced when a repository has no meaningful image.
5. README preview does not blindly use the first 230 characters.
6. Duplicate publisher names are eliminated.
7. Free repository actions no longer create repetitive visual noise.
8. Paid, subscribed and free states are visually distinguishable.
9. Existing navigation, filtering, saving and subscription actions still work.
10. No fake subscriber counts are displayed.
11. Mobile and tablet layouts work correctly.
12. All themes and i18n remain functional.
13. No unrelated pages or functionality are broken.

## 14. Final Verification

Run the project and inspect:

- Discover with mixed repository data.
- Following with mixed repository data.
- Repositories with cover images.
- Repositories without images.
- Repositories with long descriptions.
- Repositories with poor README formatting.
- Free repositories.
- Paid repositories.
- Already subscribed repositories.
- Mobile viewport.
- Dark theme.

Take screenshots before and after if screenshot tooling is available.

Fix obvious spacing, alignment, typography and responsive issues before completing.

Finally, provide a concise summary of modified files, design decisions and remaining limitations.

完成后添加新的提示词文件，并推送远程
