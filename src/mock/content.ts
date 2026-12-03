export const READMES: Record<string, string> = {
  r1: `# The Art of Thinking

*A field guide to asking better questions, holding uncertainty, and making decisions you can defend.*

![The Art of Thinking cover](/covers/thinking.svg)

> Thinking is not a performance of certainty. It is the practice of keeping your mind open long enough to find the better question.

## About this publication

**The Art of Thinking** is a living book, published as a Git repository. Each chapter is revised in public, and every meaningful change lives in the commit history. You can read the current edition here, follow the reading path, or subscribe to receive new chapters as they are written.

This is not a collection of productivity hacks. It is a working manual for the craft of thought: how to notice, how to question, how to reason under uncertainty, and how to change your mind without losing yourself.

## Table of contents

1. [The quality of attention](#the-quality-of-attention)
2. [Questions before answers](#questions-before-answers)
3. [Reasoning in the open](#reasoning-in-the-open)
4. [Writing as a thinking technology](#writing-as-a-thinking-technology)
5. [The discipline of changing your mind](#the-discipline-of-changing-your-mind)

## The quality of attention

Most thinking problems begin as attention problems. We answer the wrong question because we never noticed what we were actually asking. A useful practice is to separate three layers:

- **Signal**: what is being said or observed.
- **Interpretation**: the story we add immediately afterward.
- **Decision**: what we choose to do next.

The gap between signal and interpretation is where good thinking lives. It is small, but it is trainable.

## Questions before answers

A good question changes the shape of the search. Here is the working taxonomy used throughout the book:

| Question type | Purpose | Example |
| --- | --- | --- |
| Clarifying | Locate the real problem | What would change if we solved this? |
| Evidential | Test the belief | What would prove this wrong? |
| Strategic | Choose a direction | Which option preserves optionality? |
| Reflective | Learn from the attempt | What did we miss, and why? |

> The most expensive mistake is not a wrong answer. It is a precise answer to a question that did not deserve precision.

## Reasoning in the open

Reasoning becomes more reliable when it is visible. Write down the claim, the evidence, and the conditions under which you would abandon it. This turns opinion into a testable object.

We can describe the value of a belief under uncertainty as:

$$E[V] = \\sum_{i=1}^{n} p_i \\cdot v_i$$

where \\(p_i\\) is the subjective probability of a state and \\(v_i\\) is its value. The formula is not a machine for truth. It is a compact reminder that every confidence has weights.

## Writing as a thinking technology

Writing is not the record of thought; it is one of its instruments. A first draft is a hypothesis. Editing is the experiment. The repository model matters here: earlier versions are not mistakes to hide, but evidence of how an idea developed.

Some working rules:

1. Show the claim in the first three lines.
2. Name the strongest opposing argument.
3. Keep a decision log, not just a collection of conclusions.
4. Revise for clarity before revising for elegance.

## The discipline of changing your mind

Changing your mind is not a failure of conviction. It is usually a sign that your evidence changed. The aim is to move consistently with the evidence, not to look consistent to other people.

The repository includes an **archive branch** with early drafts and marginal notes. Reading both the current edition and its earlier forms is one way to see the thinking process rather than only its polished output.

---

### Reading notes

- Current edition: **Volume II**
- Average reading time: **42 minutes**
- License: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- Latest chapters and working notes are available to subscribers. The README and commits older than three months remain free.

*Published simultaneously to the web and the repository. Built for readers who prefer sources to summaries.*`,

  r2: `# Modern AI Engineering

*Practical patterns for building AI systems that survive contact with production.*

![Modern AI Engineering cover](/covers/ai.svg)

> The model is rarely the hard part. The system around the model is where products are made or broken.

## What this repository is

**Modern AI Engineering** is a continuously updated research publication about the engineering discipline behind reliable AI applications. It covers retrieval systems, evaluation, observability, prompt architecture, and the economics of inference.

The \`main\` branch contains the open reading guide. The \`research\` branch holds active experiments, benchmark notebooks, and lab notes available to subscribers.

## Start here

\`\`\`bash
git clone https://xinyuji.example/modern-ai-engineering.git
cd modern-ai-engineering
pip install -r requirements.txt
\`\`\`

### The four layers of an AI application

| Layer | Main concern | Common failure |
| --- | --- | --- |
| Model | capability and cost | silent regressions |
| Context | relevance and structure | context rot |
| Interface | trust and recoverability | false precision |
| Evaluation | observability | measuring the demo, not the product |

## A working loop

The loop below is deliberately boring. Boring loops ship.

1. Define the task in observable terms.
2. Build the smallest evaluation set that can falsify your idea.
3. Instrument every model call: input, output, latency, cost.
4. Compare two changes, never five.
5. Promote a change only when the evidence survives review.

\`\`\`ts
type EvalRun = {
  suite: string
  score: number
  latencyMs: number
  costUsd: number
  regressions: string[]
}

export function canShip(run: EvalRun): boolean {
  return run.score >= 0.82 && run.regressions.length === 0
}
\`\`\`

## Context is a budget, not a bucket

More context is not automatically better context. Retrieval quality, ordering, and compression all matter. A useful rule is to reserve roughly a third of the context window for reasoning and output, not just input.

The practical objective is:

$$\\text{utility} = \\frac{\\text{relevant information}}{\\text{tokens consumed}}$$

Measure both sides. Teams often improve one and quietly degrade the other.

## Evaluation notes

> If your evaluation set never changes, your product probably has stopped learning.

A mature eval practice has three layers:

- **Unit evals** for narrow, fast regression checks.
- **Scenario evals** for multi-step behavior.
- **Field review** for the long tail that no benchmark anticipated.

See [the evaluation guide](./guide/evaluation.md) for the full template.

## Research access

Subscribers receive:

- Weekly research notes and benchmark write-ups.
- The complete \`research\` branch with notebooks and raw results.
- Reproducible experiment scaffolds.

The open guide is updated regularly. The archive remains free for readers who want to understand how the ideas evolved.

---

*Maintained by Marcus Reed. Comments and corrections are accepted as patch files by email while this demo has no pull-request workflow.*`,

  r3: `# Personal Knowledge System

*A practical, Git-native system for collecting, connecting, and using what you learn.*

![Personal Knowledge System cover](/covers/pks.svg)

> A note is not valuable because it is stored. It becomes valuable when it changes a future decision.

## Why a repository?

Most knowledge tools optimize for capture. A repository optimizes for **lineage**: what changed, when, and why. Your notes become a body of work with history rather than a growing pile of documents.

This publication documents the system I use every day, including the templates, reviews, and maintenance rituals that keep it alive.

## The three loops

1. **Capture** — reduce friction, record context, do not organize yet.
2. **Synthesize** — connect notes into claims, questions, and decisions.
3. **Use** — retrieve at the moment of work and feed the result back.

\`\`\`text
inbox/       quick captures, unsorted
notes/       stable atomic notes
projects/    working surfaces with deadlines
public/      evergreen notes shared here
premium/     deep synthesis and paid working sessions
\`\`\`

## The structure

The repository is intentionally small. A system that requires constant maintenance will eventually be abandoned.

| Directory | Purpose | Review cadence |
| --- | --- | --- |
| \`public/\` | free guides and open notes | weekly |
| \`premium/\` | synthesis methods and private case studies | monthly |
| \`systems/\` | the mechanics of the system | quarterly |
| \`templates/\` | reusable capture formats | as needed |

## A note that earns its place

An atomic note should contain four things:

- **A claim** written in your own words.
- **The context** that makes the claim legible.
- **A link** to at least one adjacent idea.
- **A trigger** describing when you might use it.

> If a note only makes sense inside the tool that created it, it is not yet knowledge. It is inventory.

## The weekly review

The review is the operating system of the system. It takes twenty minutes and answers five questions:

1. What did I learn that changes a current project?
2. Which note is now obsolete?
3. What connection did I notice twice this week?
4. What should be deleted?
5. What is the next concrete question?

## What subscribers receive

The **public** directory is free and always will be. Subscribers also get access to the \`premium\` branch, deep synthesis templates, monthly case studies, and the complete working archive.

The goal is not to lock away basic knowledge. It is to fund the slow, careful work of synthesis.

---

### Start with three files

Create an inbox note, a weekly review, and one permanent note. That is enough to begin. The rest of the system can emerge from actual use.

*Maintained by Elena Chen. The system is updated in small, frequent commits.*`,

  r4: `# Open Source Data Toolkit

*Small, composable tools for the unglamorous work of cleaning, profiling, and understanding messy data.*

![Open Source Data Toolkit cover](/covers/data.svg)

## Install

\`\`\`bash
pip install git+https://xinyuji.example/open-source-data-toolkit.git
\`\`\`

\`\`\`python
from datakit import profile, clean

frame = clean.column_names(profile.load("sales.csv"))
summary = profile.describe(frame)
print(summary.missing)
\`\`\`

## Why another data toolkit?

Most data work is not modelling. It is discovering that a column called \`region\` contains four different spellings of the same region, that 12% of timestamps are in a different timezone, and that the file everyone trusts has a duplicated header row.

This project focuses on those first ten minutes:

- **Profile** a dataset without guessing.
- **Clean** common structural problems reproducibly.
- **Document** every transformation in plain text.
- **Export** a machine-readable report for review.

## Included tools

| Module | What it does | Status |
| --- | --- | --- |
| \`datakit.profile\` | Column types, missingness, distributions | stable |
| \`datakit.clean\` | Normalizing names and categories | stable |
| \`datakit.io\` | CSV, Parquet, and JSON adapters | beta |
| \`datakit.report\` | Human-readable data quality reports | experimental |

## Design principles

1. **Inspect before transform.** Never silently change user data.
2. **Every operation is reversible.** Log the recipe, not just the result.
3. **Plain Python in, plain Python out.** No required platform.
4. **Tests are documentation.** The tests show the intended contract.

\`\`\`python
def normalize_columns(frame: DataFrame) -> DataFrame:
    """Normalize names without destroying original labels."""
    renamed = {column: slugify(column) for column in frame.columns}
    return frame.rename(columns=renamed)
\`\`\`

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) first. Good first contributions include new fixture datasets, clearer error messages, and documentation examples based on real work.

> The best tool is the one you reach for without thinking. Keep the interface small.

## License

MIT. Use it, fork it, and make it boring in your own pipelines.

---

*Maintained by Daniel Kim and contributors. This publication is entirely free.*`,

  r5: `# Independent Research Journal

*Open questions, careful methods, and field notes from research that does not fit neatly inside a single discipline.*

![Independent Research Journal cover](/covers/research.svg)

> Research is a public act of attention. The publication is the record of what we noticed, what we missed, and what we decided to ask next.

## About the journal

The **Independent Research Journal** publishes long-form research in public. Issues combine essays, field observations, data appendices, and peer notes. Every issue is developed in a Git repository so the evolution of a claim remains visible.

Volume 03 is currently in progress. New research is published for subscribers; the full archive older than six months is open to everyone.

## Current issue

### The attention economy after measurement

How do we study attention when attention itself has become the product? This issue combines interviews with twelve independent publishers, a small analysis of reading behavior, and a methodological essay on refusing to over-interpret retention curves.

#### Contents

- [Field site and method](#field-site-and-method)
- [What the numbers can and cannot say](#what-the-numbers-can-and-cannot-say)
- [Open questions](#open-questions)
- [Replication notes](#replication-notes)

## Field site and method

The field work took place across three reading communities over six weeks. We used public reading lists, voluntary interviews, and repository-level activity as evidence. No private messages were collected.

\`\`\`text
interviews: 12
public reading lists: 48
observation window: 6 weeks
data retention: reported only at the aggregate level
\`\`\`

The sample is small. It is intended to generate questions, not to settle them. Where a claim rests on an interview, the relevant excerpt is paraphrased and included in the field notes.

## What the numbers can and cannot say

A retention curve is not a theory of attention. It describes the shape of a behavior under a particular interface. Without a counterfactual, an elegant curve is merely a description.

We report uncertainty with every aggregate:

$$\\hat{p}_{\\text{read}} = \\frac{1}{n}\\sum_{i=1}^{n} x_i \\quad \\text{with } n = 48$$

The confidence interval is wide enough to disqualify several claims that would have made better headlines. We keep those claims in the issue anyway, marked as unsupported.

> The most useful finding may be that readers return to a publication when the archive remains legible, not when new material arrives fastest.

## Open questions

- How does the presence of a visible archive change subscription decisions?
- Which kinds of updates create lasting reading habits?
- What does "completion" mean for work designed to be revisited?

## Replication notes

The repository contains the interview protocol, coding frame, data appendix, and a list of decisions that were revised. If you attempt a replication, begin with [the methods notes](./methods/2026-notes.md).

### Peer review

Review comments are kept in the \`reviews\` branch. Publication does not mean consensus; it means the work is legible enough to disagree with.

---

*Editor: Priya Sharma. Published independently with reader support.*`,

  r6: `# The Complete Cooking Notes

*Recipes, technique, and the small decisions that make everyday cooking feel generous.*

![The Complete Cooking Notes cover](/covers/cooking.svg)

> A recipe is a starting point. A kitchen is a system of attention, timing, and care.

## About the cookbook

**The Complete Cooking Notes** is a living cookbook. The basic recipes are free forever. The professional notes, advanced technique, costing sheets, and seasonal menus are available to subscribers.

Everything is tested at home before it appears here. Where a recipe changes, the commit history will show what changed and why.

## Start with the foundations

- [Knife skills and prep logic](./basics/knife-skills.md)
- [Stock, the quiet backbone](./basics/stock.md)
- [Three ways to cook an egg](./basics/eggs.md)
- [Building a pantry that works](./notes/seasonal-pantry.md)

## Weeknight formula

Most weeknight cooking can be described with four variables:

| Element | Question | Example |
| --- | --- | --- |
| Base | What carries the dish? | rice, noodles, bread |
| Protein | What gives it substance? | egg, beans, fish |
| Aromatic | What wakes it up? | garlic, ginger, scallion |
| Finish | What brings it together? | acid, herbs, toasted oil |

\`\`\`text
heat pan → bloom aromatics → add protein → deglaze → add base → finish off heat
\`\`\`

## A note on salt

Salt early when you want structure. Salt late when you want contrast. Taste at every stage. The recipe cannot taste for you.

> Professional cooking is mostly a relationship with timing. The ingredient list is the easy part.

## What is inside the free collection?

- The foundation notes.
- Weeknight recipes, updated seasonally.
- The pantry map.
- Every commit older than the current edition is available after subscriptions lapse.

## What subscribers receive

- Advanced fermentation and bread notes.
- Plating and menu design.
- Professional prep and costing sheets.
- The complete \`pro\` branch and new test-kitchen notes.

---

### Kitchen rules

1. Read the whole recipe before you begin.
2. Prep everything within reach.
3. Clean as you go.
4. Write down what you changed.

*Maintained by Sofia Alvarez. Recipes are tested in a very small kitchen with a very large bookshelf.*`,

  r7: `# The Interface Almanac

*Patterns for calm software, collected from real products and annotated with the reasoning behind them.*

![The Interface Almanac cover](/covers/almanac.svg)

> Good interface design is mostly the act of removing unnecessary decisions at the exact moment someone is trying to do something else.

## What this is

**The Interface Almanac** is a free, open publication of interface patterns, case notes, and audit checklists. It is meant to be read in the middle of a design review, not saved for a quiet afternoon.

This repository is fully free. If it is useful, share the link.

## Foundations

Every interface decision in this publication rests on four foundations:

1. **Space** creates hierarchy before type or color does.
2. **Type** should be legible before it is expressive.
3. **Color** is a signal, not a decoration budget.
4. **Motion** should explain a change, not perform one.

## Patterns

- [Navigation that does not compete with content](./patterns/navigation.md)
- [Forms with recoverable mistakes](./patterns/forms.md)
- [Empty states that tell the truth](./patterns/empty-states.md)

## A case note: the calm dashboard

The dashboard below began life with fourteen metrics, four charts, and no clear question. The final version has three metrics, one chart, and a sentence telling the reader what changed since yesterday.

| Before | After | What changed |
| --- | --- | --- |
| 14 metrics | 3 metrics | one decision per screen |
| 4 charts | 1 chart | a single comparison |
| no context | one summary sentence | interpretation instead of data |

\`\`\`tsx
export function Summary({ change }: { change: number }) {
  const growing = change >= 0
  return (
    <p className="summary">
      Subscriptions are {growing ? 'up' : 'down'} {Math.abs(change)}% this week.
    </p>
  )
}
\`\`\`

## Review checklist

- Can a new reader find the primary action in five seconds?
- Does every empty state explain what to do next?
- Is there a visible focus state for every interactive element?
- Does the interface still work at 375px?
- Are important states understandable without color?

> A calm interface is not an empty interface. It is one where nothing is asking for attention without a reason.

## License

Free to read and share under CC BY 4.0. Code samples are MIT.

---

*Curated by Noah Williams. Contributions are accepted as small, well-explained commits.*`,
}

export const COMMIT_MESSAGES: Record<string, string[]> = {
  r1: [
    'Revise the chapter on attention and add reading map',
    'Expand the uncertainty section with decision log examples',
    'Clarify the opening essay and tighten chapter transitions',
    'Add practice set for question taxonomy',
    'Prepare Volume II copy edit notes',
    'Add field notes on changing your mind',
  ],
  r2: [
    'Refresh the open reading guide and context budget section',
    'Add two failing eval cases for retrieval ordering',
    'Update main branch guide with the four-layer model',
    'Create reproducible evaluation scaffold',
    'Document a production regression caused by context rot',
    'Add lab notes on token budgets and tool calls',
  ],
  r3: [
    'Publish the weekly review workflow',
    'Rework public onboarding and note templates',
    'Add premium case study on synthesis cadence',
    'Document the difference between capture and use',
    'Create a migration guide from folder-based notes',
    'Refine the premium branch working dashboard',
  ],
  r4: [
    'Add missing value summaries to profile report',
    'Harden CSV adapter against duplicate headers',
    'Document normalization guarantees in the API guide',
    'Add recipes and contributor notes',
    'Improve test fixtures for mixed timestamps',
    'Prepare the 0.9 documentation release',
  ],
  r5: [
    'Publish attention economy issue with method appendix',
    'Annotate interview coding decisions and caveats',
    'Add replication guide and peer review branch notes',
    'Revise confidence section after data review',
    'Archive the 2024 urban mobility research',
    'Add open questions from the reading community',
  ],
  r6: [
    'Test winter stock recipe and update timing notes',
    'Publish basic knife skills and egg techniques',
    'Add pro branch cost sheet and prep sequence',
    'Refine sourdough hydration table after bake test',
    'Add seasonal pantry map and shopping notes',
    'Fix a wrong quantity in the weeknight pasta recipe',
  ],
  r7: [
    'Publish the interface almanac foundations',
    'Add navigation and form pattern notes',
    'Expand empty state guidance with examples',
    'Rework the calm dashboard case study',
    'Add a 375px review checklist',
    'Archive the first edition of the pattern index',
  ],
}

export const COMMIT_BODIES: string[] = [
  'This change revisits the reasoning, not just the wording. Earlier notes and the decision trail remain available in the history.',
  'Tested against the current working set. Added supporting examples and clarified the boundary of the claim.',
  'Small editorial pass: clearer transitions, fewer hedges, and a more explicit list of open questions.',
]
