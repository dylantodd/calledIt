# How to identify a prediction

A candidate is a specific, externally checkable event or state depicted or described before its real-world counterpart. A forecast, a fictional product and a sight gag are distinct kinds of claims. Sort them before calculating any rates.

## Three ways in

1. **Known claims.** Search the title and episode code with terms such as “predicted”, “already happened”, “edited” or “debunked”. Trace fan claims to the original release. Keep discredited examples for the fact-check section.
2. **Fresh episode review.** Start with the frozen queue. Extract candidates from the original broadcast before searching for matches. Then run the same fan-source search for every episode, including those with no candidates. Log discoveries made on the second pass separately.
3. **Open watchlist.** Record the literal prediction, the original air date, when it entered the watchlist, the target date or range, a proposed resolution source and what would settle it. Publish a dated record before the event. Append later decisions with reasons. An old episode discovered after the event remains retrospective.

A claim discovered only after seeing the outcome cannot count as a prospectively registered prediction. Someone may already know the outcome of an old episode. Record that familiarity. A two-pass review reduces hindsight bias but cannot erase it.

## Where to look

| Source | Best use |
| --- | --- |
| [Springfield Oracle](https://www.springfieldoracle.com/) and its [repository](https://github.com/ishachakraborty96-sketch/springfield-oracle) | Find Simpsons leads, including pending claims. Recheck the episode ID and event date independently. |
| [South Park Archives](https://southpark.wiki.gg/wiki/List_of_South_Park_Predictions) | Find an episode for a suggested match. |
| [Inverse on Futurama](https://www.inverse.com/article/13552-9-predictions-futurama-got-right-about-the-future) and [WatchMojo on Family Guy](https://www.watchmojo.com/amp/articles/top-10-times-family-guy-predicted-the-future) | Generate search terms and counterexamples. |
| [A Reddit timeline](https://www.reddit.com/r/cartoons/comments/1qba1lc/in_cartoons_what_are_examples_of_upcoming_dates/) | Look for future dates. This thread gives 2028 for petroleum depletion. [The transcript](https://transcripts.foreverdreaming.org/viewtopic.php?t=62358) gives 2038. |
| [TVmaze](https://www.tvmaze.com/api) | Establish series, broadcast order and air dates. Check anomalies against network guides. |

No list here supplies a complete denominator. Count each distinct claim once, even if it appears in dozens of posts. Record disagreements between sources. A Reddit upvote is evidence of attention only.

## Fixed pilot

The 135-row input contains 40 Simpsons, 32 South Park, 34 Family Guy and 29 Futurama episodes. The two calendar years give all four series a full 20 years of historical follow-up. Specials are excluded. US broadcast seasons can differ from production or streaming order. Use the title and original air date as cross-checks.

Within each show and calendar year, rank each episode by the hexadecimal SHA-256 digest of the UTF-8 string `calledIt-pilot-v1|SHOW|SxxExx`, substituting the exact show and broadcast ID from the roster. Choose the lowest value. The seed is fixed in [draw.mjs](../src/draw.mjs). Changes to ordering have no effect. If an episode is unavailable, mark it missing and preserve the selection.

One episode per show-year gives each stratum equal weight. The draw is a test of feasibility. Eight episodes cannot support a credible ranking of four series. Do not pool these episodes into the curated gallery to estimate accuracy.

### Pass 1 · Find claims

Use the [screening guide](screening.md) to prioritize scenes. Keep screening priority, historical probability and the eventual verdict separate. A predictable event still qualifies if it meets the criteria. Record the evidence for its difficulty independently.

Record actual reviewed minutes in [the log](../data/review.csv). Review captions and the full visual track. Pause on signs, tickers, calendars, lists, product names and jumps in time. A transcript alone misses visual jokes. Mark partial coverage. An unreviewed episode cannot receive a zero.

An assistant can make the first pass over an available caption file. Save candidate notes and evidence locators. Keep the underlying media out of the repository.

> Work only from the supplied episode material. Do not look up or supply real-world outcomes. Extract specific claims that a viewer could have written down on the broadcast date. For each, return the timecode or line locator, a concise paraphrase, named entities, required action, stated or inferred dates, claim type, ambiguity, and a concrete condition that would disprove it. Flag frames needing visual review. Separate a plan that fails in the story from an event shown to occur. Return an empty list if nothing qualifies. Never invent dates, dialogue or timecodes.

A reviewer should check every proposed claim in context. Merge repeated references within an episode. Split independently testable outcomes. When an event was already known, publicly announced or previously realized, tag it separately. Keep only specific prior forecasts and clearly defined fictional depictions in the eligible set. Commit the criteria before searching for later events.

### Pass 2 · Test claims

For every candidate, seek evidence that contradicts it as well as evidence that supports it. Prefer the original episode and a timestamp for the scene. Prefer the named institution's release, an official result or dated records for the outcome. Confirm both dates. Record the exact event rather than a later article date.

After freezing the first pass, search the fan sources for omissions. Tag items found only then as secondary leads. Compare overlap by distinct claim, not number of posts. Have a second reader independently inspect a subset if possible. State the actual review coverage.

## Scoring rules

- **Realized** means the defined event occurred after broadcast and on or before the evidence snapshot. Store it even if it was late or inspired by the show. Flag influence separately.
- **Window** gives credit to realized events through the selected calendar anniversary, inclusive. A February 29 anniversary in a common year falls on February 28. Any removes only this elapsed-time limit. Five-year steps run from 5 to 30 years. The default is 20.
- **Story timing** compares the occurrence with the target interval in the scene. Separate explicit dates, inferred dates and the absence of a date. A match to the general event can still fail the timing test. For a specific named contest, a later edition cannot substitute.
- **Open** means the original target remains pending. Its date can lie beyond the comparison cutoff. Do not treat an expired cutoff or missing data as evidence of a miss.
- **Review due** means an open target date has passed. Look for positive evidence of a miss or hit. Leave genuinely indeterminate outcomes unresolved.
- **Partial** and **excluded** examples remain visible, even under Any. Neither counts as a realized event. Altered footage fails eligibility.

For the episode audit preserve time-limited misses and ambiguous cases. Summarize counts, reviewed hours, eligible claims per hour and any verified matches per eligible claim with raw denominators. Exclude cases whose stated event cannot yet occur within the horizon. List those separately. Report a zero denominator as unavailable. With sparse data, stop at counts and explain the uncertainty.

## Watchlist snapshot · 2026-12-20

| Lead | What to check | Resolution evidence |
| --- | --- | --- |
| Petroleum reserves, 2038 | Global proved crude oil reserves under the chosen proxy. Keep the original wording and acknowledge the ambiguity. | Check the edition of OPEC’s Annual Statistical Bulletin covering 2038 and independent energy statistics. See [table 3.1 of the 2024 edition](https://www.opec.org/assets/assetdb/asb-2024.pdf#page=24) for the measure. A reserve estimate is not a direct measure of all oil in the ground. |
| Human residents on Mars, 2051 | People residing in a surface habitat during 2051. A probe or a proposed launch cannot settle this. | Check [NASA Mars](https://science.nasa.gov/mars/), the responsible mission operator and independent mission coverage. |

These are research leads based on source review. Neither is a claim of an independently verified video timestamp. No automated monitoring or reminders are active.
