# Called It?

**How much of a great TV prediction comes down to taking more shots?**

In 2010, four kids on *The Simpsons* picked four economists for the Nobel. Nobody got that year's prize right. Six years later, Milhouse's pick won. How often would four names from a public list do at least that well?

![By 2016, 21.9% of individual names and 64.8% of four-name groups from the Thomson list included a winner.](docs/nobel.svg)

**[Interactive report](dist/index.html)** · [Study data](data/nobel.json) · [All 34 comparisons](data/nobel-results.csv) · [Methods](docs/method.md)

Open `dist/index.html` in a browser. Drag the year back to 2010, switch the comparison list, or draw four names. Everything except source links works offline.

## What the headline leaves out

All four economics picks were already public contenders. By 2016, seven of 32 eligible names on Thomson’s list had won. **23,310 of the 35,960** possible groups of four contained a winner. Swap in an earlier bookmaker’s list and the share rises to **85.9%**.

These are historical comparisons. The lists were chosen after the outcome and tell us nothing about the writers’ actual process. [See the names, exclusions and math](docs/method.md#the-economics-pool).

## Beyond Springfield

The gallery tracks nine claims from *The Simpsons*, *South Park*, *Family Guy* and *Futurama*. The pilot starts with a separate draw of eight episodes to look for misses and less famous predictions.

<details>
<summary>Explore the 20-year rule</summary>

![Time from broadcast to five selected events. Three occurred within 20 years. Two took longer.](docs/wait.svg)

## What changed when we moved the cutoff?

Of the five deliberately selected events that eventually happened, **three** occurred within 20 years. Set the window to **Any** and all five count. This is a demonstration of how scoring works. The selection tells us nothing about the proportion of all predictions that came true.

- **The studio sign.** Disney completed its purchase of the business containing the Fox film studio 20 years and 132 days after the episode. Signing a deal would have landed inside the cutoff. Ownership landed outside it.
- **The betting pool.** Milhouse picked the right economist. The pick was six years early if the pool was for the 2010 awards. The report keeps both facts visible.
- **The concert.** Cypress Hill and the London Symphony Orchestra performed together after the episode helped inspire them. A match can be real and still tell us little about independent foresight.

Each case has a test, a short rationale and [dated sources](data/cases.json). The report also includes two future leads, one partial resemblance and one edited clip. The nine examples come from source research. Full-episode review is pending.

</details>

<details>
<summary>Screen local captions for possible predictions</summary>


**Screening preview · v0.2.0-alpha.1**. Run this from the repository root with Node.js 22 or later.

```sh
node src/screen.mjs --demo
```

Open `.local/demo.html`. Try the two timing sliders and inspect the scoreboard. The fictional clip produces five prompts, including two clues to the same scene. Export your decisions if you want to keep them.

Run `node src/screen.mjs` for the eight-episode pilot. It creates `.local/inputs/` and a private report with filenames and source links. Add local captions and rerun. The [screening guide](docs/screening.md) covers transcript quality, optional local AI, on-screen text and the full roster. No real episodes have been marked reviewed.

</details>

## A pilot with a finish line

| Milestone | Deliverable | Done when |
| --- | --- | --- |
| v0.1.0 · Gallery | Nine cases, seven window settings, a reproducible draw and an offline report | Complete. Regeneration and tests pass. |
| v0.2.0-alpha.1 · Screening | Private queue, fictional example, decision export and timing calculator | Reproduce the demo and keep missing inputs separate from quiet tracks. |
| Nobel case study | Every economics pick from one scene, checked against two pre-broadcast lists | Complete. Exact counts match independent enumeration. |
| v0.2.0 · Episode audit | Four review sessions, each covering one show's two episodes | All eight episodes have a review status. Preserve zeroes and missing footage. Freeze candidate criteria before searching for outcomes. |
| v1.0.0 · Findings | A short report comparing what the episode review found with what fans listed | Publish coverage, candidate yield, unresolved records and one reproducible chart. If evidence is sparse, report that finding and close the pilot. |

The public examples and private screening queue stay separate. A larger comparative study requires a new sampling plan. A show leaderboard, automatic scraping and a complete series archive are outside the pilot.

## Reproduce it

Use Node.js 22 or later. No packages, accounts, database or API keys are required.

```sh
node --test
node src/build.mjs --check
```

After editing the data, run `node src/build.mjs` and commit the refreshed report, figures, CSV and JSON outputs together. The GitHub Actions workflow checks consistency on pushes and pull requests. For static hosting, publish the tracked `dist/` directory with no build command.

<details>
<summary>Repository guide</summary>

| File | Purpose |
| --- | --- |
| [cases.json](data/cases.json) | Event tests, dates, verdicts, sources and open leads |
| [roster.json](data/roster.json) | Frozen frame of 135 regular US broadcasts from 2000 and 2001 |
| [queue.json](data/queue.json) | Eight deterministic selections and their pool sizes |
| [pilot-sources.json](data/pilot-sources.json) | US episode identifiers, alternate numbering and manual reference links |
| [review.csv](data/review.csv) | Editable episode log. Blank counts mean unreviewed. |
| [results.json](data/results.json) | Recomputed counts and case IDs at each window |
| [method.md](docs/method.md) | Eligibility, sampling, evidence checks and an extraction prompt |

</details>

## Sources and tools

The episode roster, selection and pilot source map are adapted from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Those data remain under that license. Every row links to its listing. Changes include filtering, date normalization, episode codes, cross-references and sample selection. Evidence links and original summaries take the place of redistributed scripts or footage.

Research and development used AI assistance. Source links, decision rules, input data and tests are included so a reader can check the work and challenge a decision.
