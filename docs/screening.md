# Screening guide

**Goal for this step** · Go from a local caption file to a short list of scenes worth checking. The 135 broadcasts form the sampling frame. Eight were drawn without looking up famous predictions. The nine gallery cases stay separate.

## Try it in five minutes

Run from the repository root with Node.js 22 or newer. The default commands need no installation beyond Node.

| Command | Inputs | Open |
| --- | --- | --- |
| `node src/screen.mjs --demo` | Handwritten example in `examples/` | `.local/demo.html` |
| `node src/screen.mjs` | Eight pilot filenames | `.local/pilot.html` |
| `node src/screen.mjs --all` | All 135 broadcast filenames | `.local/roster.html` |

1. Run the demo. Inspect the cue at 00:11 and the two clues around 00:37. The first spans two captions. The scoreboard dialogue points to a written sign. Check whether these clues describe one event before counting anything.
2. Run the pilot command once to create `.local/inputs/` and see all expected names. Look up the title and original US air date in [pilot-sources.json](../data/pilot-sources.json). For *Why Must I Be a Crustacean in Love?*, the US broadcast is February 6, 2000. The archive says 02x05. Use `futurama-S02E09.srt` for a matching SRT file. Never rename by number alone.
3. Put one UTF-8 English dialogue file per episode in `.local/inputs/`. Use `.srt`, `.vtt` or `.txt` with one utterance per line. Timed captions are easiest to verify. Filenames identify the episode. Software cannot confirm which cut the file describes. Check the beginning, middle and end against the same version of the video. Check names, dates and negations at every retained cue.
4. Rerun. Expand an episode and prioritize the listed times. Export decisions **before closing or refreshing**. Save the matching report JSON alongside the export before another run replaces the HTML and JSON. The run ID ties decisions to the inputs and screening results. Exports contain cue keys and choices. They are working notes with no automatic import or grading.
5. Keep the input files, playback edition and reports private. The generated HTML and JSON contain evidence excerpts. Save them under the ignored `.local/` folder. Commit only original summaries, locators, source links and review decisions fit for publication. No command edits [review.csv](../data/review.csv), the gallery or its scores.

The [archive's terms](https://transcripts.foreverdreaming.org/app.php/copyright) restrict automated collection. This project links to the pages for manual reference. It never downloads scripts. Use local material available for processing. A title match confirms the catalog entry only.

### If you already have a local video

FFmpeg can extract an embedded text subtitle track. Run the pilot command first. Inspect the listed tracks and use the second command only if the first subtitle stream is the desired English text. Change `0:s:0` to `0:s:1` for the second subtitle stream. This example assumes the video matches the February 2000 Futurama episode.

```sh
ffprobe -v error -select_streams s -show_entries stream=index,codec_name:stream_tags=language,title .local/episode.mkv
ffmpeg -n -i .local/episode.mkv -map 0:s:0 -c:s srt .local/inputs/futurama-S02E09.srt
```

This needs a text stream. Scanned image subtitles and videos with no subtitle stream need a different source. The frame sampler below looks for visible text and cannot transcribe the audio.

## Read the queue

| Priority | What triggered it | Human check |
| --- | --- | --- |
| Review first | A bet or future wording with an event signal or possible year | Can you name a subject, observable event and failure condition? |
| Check context | A possible depiction, plan, sign, date or model-only suggestion | Is the scene depicting an outcome, proposing one or just making a reference? |
| No dialogue flag | Text parsed and no rule or completed model pass returned a dialogue lead | Inspect the spot checks and the visual track. |
| Missing or unreadable | No usable dialogue and no other lead | Correct the input or log the gap. Leave counts blank. |

The first two rows rank episodes by their strongest prompt. A missing dialogue track can coexist with an OCR lead. Check coverage warnings even on a quiet row. The program reports unmatched filenames, rejects competing files for one track and exits with a nonzero status after writing the report for invalid or empty inputs and failed model calls.

The English rules normalize markup, merge adjacent identical timed cues and group up to three close continuations. Cue IDs count normalized cues. Plain text keeps its source line numbers. Four-digit numbers at or after the broadcast year are hints only. A price can look like a year. The parser reports obvious clock errors and warns about untimed lines, a short track, a late first cue or a long gap. These checks cannot certify completeness. Up to three unflagged excerpts per track are spaced across the remaining material for quick checks.

## Two optional passes

**Written predictions.** The [Nobel pool](https://www.nprillinois.org/arts-life/2016-10-12/episode-of-the-simpsons-predicted-holstroms-nobel-win) is a good stress test. A name appeared briefly on paper. No one had to say it. For a local video with FFmpeg and Tesseract plus English language data on your path, try the commands below.

```sh
node src/ocr.mjs .local/episode.mp4 .local/inputs/futurama-S02E09.ocr.vtt 2
node src/screen.mjs
```

Use a matching video. The last argument is the interval in seconds. A two-second sample can miss a one-second insert. The sampler stops with an error above 1,800 frames and refuses to overwrite existing output. For a short excerpt use a smaller interval and record the offset, since the clock starts at the beginning of the supplied video. The OCR file contains all recognized text. Inspect it for names without dates, especially if the report is quiet. The report only flags selected patterns. Stylized or handwritten text may be lost entirely.

**Language model.** With a trusted local [Ollama](https://docs.ollama.com/capabilities/structured-outputs) server and an installed model supporting structured output, replace `MODEL_NAME` below. For strict local operation, set [OLLAMA_NO_CLOUD=1](https://docs.ollama.com/faq) in the server environment and restart it.

```sh
node src/screen.mjs --demo --model MODEL_NAME
node src/screen.mjs --model MODEL_NAME
```

Only the explicit model flag sends dialogue to the loopback server at `127.0.0.1:11434`. It examines all dialogue cues in overlapping batches, so it can surface things the rules miss. Model outputs must reference a supplied cue ID. Suggestions can still be wrong, or reflect knowledge of later events. Keep model-only discoveries separate. A failed model pass leaves the rule results visible with a warning. The automated model tests use mock responses.

## Measure what the screen misses

For the pilot, save the machine results first. Independently review the eight episodes from beginning to end, including signs and background jokes, ideally with a reviewer who has not seen the flags. Draft the claims before comparing notes. Log partial coverage if only clips were inspected. For a second-pass discovery, record the discovery route and check whether the first pass had a related cue.

- **Precision** = distinct reviewed candidate claims accepted / distinct proposed claims adjudicated. Merge duplicate clues first and report the number of visual checks separately.
- **Recall against the audit** = eligible claims caught by screening / all eligible claims in the independent review. Count claims missed altogether. Report dialogue-only and visual-only misses separately.
- **Work saved** = compare time spent on screening plus follow-up with time spent reviewing the same episodes in full. Include setup time. Give the denominators, and write “unavailable” when a denominator is zero.

Spot checks alone cannot measure recall. Eight reviews can reveal failure modes. Establishing a reliable confidence threshold would require a larger, separate validation sample. Follow [the study method](method.md) to freeze the criteria before looking up outcomes.

## Why the two timing sliders behave differently

For a hypothetical event with constant annual probability `p` conditional on no prior occurrence, the chance of survival through year `n` is `(1 − p)^n`. See [NIST on survival](https://www.itl.nist.gov/div898/handbook/apr/section1/apr122.htm). Surprisal is `−log₂ P(event)` in bits.

| Test at 5% annual risk | Probability | Surprisal |
| --- | ---: | ---: |
| First occurrence in year 1 | 5.00% | 4.32 bits |
| At least once by year 20 | 64.15% | 0.64 bits |
| First occurrence in year 20 | 1.89% | 5.73 bits |

A recurring contest in a given year is a different event again. Preserve the story deadline, the user's comparison cutoff and the eventual outcome as separate fields. **Any** only removes the scoring cutoff. It supplies no probability.

Use evidence available at broadcast and a matching reference class before estimating real odds. Leave odds blank if those data are absent. A surprising hit alone says little about forecasting skill. To test skill, record probabilities prospectively, score both successes and failures and compare against a baseline on the same held-out events.
