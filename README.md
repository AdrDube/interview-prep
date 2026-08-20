# Interview Prep — Build Reference

Working reference for continuing this site across sessions. Read this first after a context clear.

---

## 1. Context

**The brief.** A comprehensive learning pathway/website for technical interview concepts — patterns, when/why/how they're used, and the LeetCode problems that drill each one. Structured the way NeetCode's roadmap orders it and *Elements of Programming Interviews* organizes it: **pattern first, problems second**.

**The audience is you** — someone who already solves problems. The goal is refinement, refreshing memory, revision, layering new concepts on top, and coding in a more **pythonic** way. Not a first-time-learner tutorial.

**Everything must be genuinely interactive** — sliders, step-throughs, animations — not static prose with a screenshot.

### Decisions already locked in

| Decision | Choice |
|---|---|
| Stack | Plain static HTML/CSS/JS. No build step, no framework, no npm, no CDN deps. Open `index.html` directly. |
| Structure | One HTML page per category + one JS file per category. Added **one category at a time**, not all 18 at once. |
| Ordering | NeetCode 150's 18 categories in its recommended study order. |
| Links | Every NeetCode/LeetCode URL is **web-search-verified at build time**. Never write a URL from memory — video IDs and slugs are exactly what's easy to misremember. |
| Theme | Dark-first (matches the NeetCode/LeetCode aesthetic), with a working light toggle. Minimal and legible over decorative — this is a tool used repeatedly. |

### The categories, in order

0. Need to Know ✅ **built** — the Python fluency layer (not a NeetCode category; added as `00`)
1. Arrays & Hashing ✅ **built**
2. Two Pointers ✅ **built**
3. Sliding Window ✅ **built**
4. Stack ← **next**
5. Binary Search
6. Linked List
7. Trees
8. Heap / Priority Queue
9. Backtracking
10. Tries
11. Graphs
12. Advanced Graphs
13. 1-D Dynamic Programming
14. 2-D Dynamic Programming
15. Greedy
16. Intervals
17. Math & Geometry
18. Bit Manipulation

---

## 2. Current state

```
InterviewPrep/
  README.md                      ← this file
  index.html                     roadmap of all 18 categories + live progress dots
  css/
    styles.css                   the whole design system (587 lines) — shared by every page
  js/
    common.js                    Theme, Progress, createStepPlayer, viz render helpers (377 lines)
    categories/
      arrays-hashing.js          7 trace* + 7 mount* functions
      need-to-know.js            10 trace* + 10 mount* functions
      two-pointers.js            8 trace* + 8 mount* functions
      sliding-window.js          8 trace* + 8 mount* functions + a windowCells() local helper
  categories/
    arrays-hashing.html          7 patterns, full template each
    need-to-know.html            10 topics + a standard-library cheat-sheet appendix
    two-pointers.html            8 patterns, full template each
    sliding-window.html          8 patterns, full template each
```

Nothing is generated or bundled. Every page links `css/styles.css` + `js/common.js` + its own `js/categories/<key>.js`, so **adding a category never requires touching an existing category page** — only one line in `index.html`.

---

## 3. What's on each page

### `index.html` — the roadmap

A single `CATEGORIES` array inline in a `<script>` at the bottom drives the whole page. Each entry:

```js
{ key: "arrays-hashing", title: "Arrays & Hashing", desc: "...", href: "categories/arrays-hashing.html", live: true, patternCount: 7 }
```

- The displayed number is the **array index**, not `i + 1` — that is what lets Need to Know sit at `00` while Arrays & Hashing stays `01`. Prepending another category would renumber everything, so append.
- `live: false` entries render as a dimmed non-clickable "Coming soon" row.
- `live: true` entries render as an `<a>` with a `done/total patterns` count and a row of progress dots, both read from `localStorage` via `Progress.countFor(key, ids)` where ids are `` `${key}-0` `` … `` `${key}-${patternCount-1}` ``.

### `categories/<key>.html` — a category page

Page shell: `.topnav` (brand + Roadmap link + theme toggle) → `main.page` → `.page-hero` (eyebrow `Category NN · Title`, `h1`, intro `p`) → N × `<section class="pattern">` → `.site-footer` → the two `<script>` tags.

**Each pattern section follows the same 7-part template, in this order:**

| # | Part | Markup |
|---|---|---|
| 1 | **Definition** | `.pattern-header` with `.eyebrow` ("Pattern 3 of 7"), `h2`, `p.definition` — one-liner |
| 2 | **Variants** | `.pattern-section > h3` "Variants", then one `.variant` block per variant: `h4` name, `p.when` ("Reach for this when… `<b>`signal`</b>`"), `.examples` with one `<span>` per example problem |
| 3 | **Interactive walkthrough** | `.pattern-section` with `h3` "Interactive walkthrough — Problem Name" and an empty `<div id="viz-<pattern-id>">` that the category JS mounts into |
| 4 | **Complexity** | `.complexity-grid` with two `.complexity-card`s — brute force, and `.complexity-card.optimized` |
| 5 | **Pythonic idiom** | `<pre><code>` Python snippet, followed by `.idiom-callout` starting `<b>Pythonic refinement:</b>` naming the specific idiom (walrus, `Counter`, comprehension, `zip`, `join`, unpacking…) |
| 6 | **Problems** | `table.problems` — columns Problem / Difficulty (`span.tag.easy|medium|hard`) / Variant (`td.variant-tag`, ties back to part 2) / Links (`td.links-cell` with LeetCode + NeetCode `<a>`) |
| 7 | **Mark reviewed** | `<label><input type="checkbox" data-progress-id="<key>-<n>" /> Mark reviewed</label>` — `n` is the 0-based pattern index |

The 7 patterns already covered in Arrays & Hashing: `hashing-lookup`, `freq-counting`, `bucket-sort`, `prefix-suffix`, `grouping-key`, `streak-detection`, `string-encoding`.

The 8 in Two Pointers: `converging-ends`, `sorted-pair-sum`, `ksum-reduction`, `greedy-shrink`, `boundary-maxima`, `fast-slow`, `read-write`, `two-sequences`.

The 8 in Sliding Window: `best-so-far`, `fixed-window`, `longest-valid`, `freq-budget`, `count-matching`, `shrink-minimum`, `coverage-counting`, `monotonic-window`.

### `js/categories/<key>.js`

Two functions per pattern, plus one mount block at the end:

- `traceXxx(input)` — **actually runs the real algorithm** on a fixed sample input and pushes a snapshot object at each meaningful step. Every step carries a `caption` (HTML string, `<b>` is auto-accented). The visualizations are genuine execution traces, not hand-scripted animations — keep it that way.
- `mountXxx()` — grabs `document.getElementById("viz-...")`, bails if absent, builds the steps, and calls `createStepPlayer` with a `render(stage, step)` that redraws the stage from that step's snapshot.
- Footer:

```js
document.addEventListener("DOMContentLoaded", () => {
  mountA(); mountB(); /* …one per pattern… */
  Progress.bindCheckboxes();
});
```

---

## 4. Shared API (`js/common.js`)

**`Theme`** — self-initializing. Reads `localStorage["ip-theme"]` (default `dark`), sets `data-theme` on `<html>`, binds any `[data-theme-toggle]` button. Nothing to call.

**`Progress`** — `localStorage["ip-progress"]`, a flat `{ id: true }` map.
- `Progress.bindCheckboxes(onChange?)` — wires every `[data-progress-id]` on the page.
- `Progress.isDone(id)` / `setDone(id, bool)` / `countFor(prefix, allIds)` → `{done, total}`.

**`createStepPlayer(container, { steps, render, stepLabel })`** — builds `.viz` (stage + caption + play button + range slider + `i / n` counter), autoplays at 900ms/step, stops on manual scrub. Calls `render(stage, step, i, steps)` on every change. Returns `{ renderAt, stage }`.

**Render helpers** (call inside `render`, after `clearStage(stage)`):

| Helper | Renders |
|---|---|
| `clearStage(stage)` | wipes the stage — always call first |
| `vizRow(stage, label)` → row | a labeled horizontal row; append boxes to it |
| `vizBox(value, stateClass)` | one array cell. State: `current`, `seen`, `match`, `discard`, `ghost`, or `""` |
| `vizChipRow(stage, label, chips)` | labeled chip row for set/map contents. `chips: [{text, cls}]`, cls `new` or `fail` |
| `vizText(stage, label, html)` | labeled monospace line for a growing string |
| `vizBuckets(stage, label, buckets)` | vertical bar-style buckets. `buckets: [{label, items:[{text, collected}]}]` |
| `vizPointerRow(stage, label, cells)` | a box row with a pointer label under each cell. `cells: [{text, cls, ptr}]` — `ptr` is a short label like `l`, `r`, `slow`, `w`. Put both names in one string (`"l r"`) when two pointers land on the same index |
| `vizBars(stage, label, bars)` | vertical bars scaled to the tallest column, each with an optional translucent `water` block stacked on top and a pointer label under it. `bars: [{value, cls, water, ptr}]`. Values are labelled *below* the bar, so a height of 0 renders as nothing and still reads |
| `vizLinkedList(stage, label, nodes, {cycleTo})` | nodes joined by `→`, pointer labels underneath, plus a "tail.next points back to node N" note when `cycleTo` is given. `nodes: [{text, cls, ptr}]` |
| `vizWindowRow(stage, label, cells, win)` | a pointer row with a **band bracketed around the live window**. `cells: [{text, cls, ptr}]`, `win: {l, r, cls}` inclusive — `cls` is `match` (window satisfies the condition), `fail` (about to shrink), or `""`. Pass `win: null` while no window exists yet (e.g. the fill phase of a fixed window). The band is a real wrapper element, so the window reads as one object even when its cells carry different state classes |

If a new category needs a shape none of these cover (a tree, a linked list, a grid), **add the helper to `common.js`** so later categories reuse it — don't bury it in the category file.

---

## 5. Design system (`css/styles.css`)

All color goes through CSS variables defined on `:root[data-theme="dark"]` / `[data-theme="light"]`. **Never hardcode a hex** in a page or category JS — use the variable.

Tokens: `--bg`, `--bg-elevated`, `--bg-elevated-2`, `--border`, `--text`, `--text-dim`, `--text-faint`, `--accent` (green), `--accent-dim`, `--link`, `--easy` / `--medium` / `--hard`, `--box-default` / `--box-current` / `--box-seen` / `--box-match` / `--box-discard`, `--shadow`, `--radius`, `--mono`, `--sans`.

Class inventory already styled and ready to reuse: `.topnav` `.brand` `.theme-toggle` `.page` `.page-hero` `.eyebrow` · `.roadmap` `.roadmap-item.live|.soon` `.roadmap-index` `.roadmap-body` `.roadmap-status` `.progress-dots` `.progress-dot.on` · `.pattern` `.pattern-header` `.definition` `.pattern-section` · `.variant` `.when` `.examples` · `.viz` `.viz-stage` `.viz-row` `.viz-row-label` `.viz-box` `.viz-index` `.viz-caption` `.viz-controls` `.viz-btn` `.viz-step-count` `.viz-panel-title` `.viz-chip-row` `.viz-chip` `.viz-buckets` `.viz-bucket` `.viz-bucket-item` `.viz-cell` `.viz-ptr` `.viz-bars` `.viz-bar-col` `.viz-bar` `.viz-bar.water` `.viz-bar-value` `.viz-arrow` `.viz-cycle-note` `.viz-window` `.viz-window.match` `.viz-window.fail` · `.complexity-grid` `.complexity-card.optimized` · `.idiom-callout` · `.note` (small dim footnote under a section) · `table.problems` `td.mono` `.tag.easy|.medium|.hard` `.variant-tag` `.links-cell` · `.site-footer`.

A `@media (max-width: 720px)` block at the bottom handles mobile. New shared components go in `styles.css`; per-category one-offs are acceptable inline but prefer a class.

---

## 6. Process — adding a new category page

Run these in order for, say, `two-pointers`.

**1. Research the content (do not skip, do not use memory).**
- Web-search the category's NeetCode 150 problem list to confirm which problems belong to it.
- Decide the pattern breakdown — group the problems into 5–8 named patterns, each with 2–3 named *variants*. Variants are the point: sub-approaches are what actually blank out in an interview.
- Web-search and verify **every** LeetCode and NeetCode URL you plan to insert. NeetCode solution pages follow `https://neetcode.io/solutions/<leetcode-slug>` but confirm rather than assume.

**2. Write `js/categories/two-pointers.js` first.** Deciding the trace forces the pattern list to be concrete. One `traceXxx` + one `mountXxx` per pattern, plus the `DOMContentLoaded` block calling all of them and `Progress.bindCheckboxes()`. Traces must run the real algorithm.

**3. Write `categories/two-pointers.html`.** Copy `arrays-hashing.html` as the skeleton and replace content — the page shell, section order, and class names should be byte-identical in shape. Per pattern: unique `section id`, matching `viz-<id>` div, `data-progress-id="two-pointers-<n>"` numbered from 0, and "Pattern N of M" eyebrows. Update `<title>`, hero eyebrow (`Category 02 · …`), and the footer's "X is next" line.

**4. Register it in `index.html`.** Flip that category's entry to `live: true`, add `href: "categories/two-pointers.html"` and `patternCount: <M>`. That's the only edit to an existing file.

**5. Verify — actually verify, don't eyeball.**
- Open the page in the browser tool; **scrub at least two sliders** and confirm the stage and caption change to the correct traced state at each step.
- `read_console_messages` → zero errors.
- Toggle the theme; confirm both themes are legible.
- Tick a checkbox, reload, confirm it persists; go back to `index.html` and confirm the count/dots updated.
- Spot-check a LeetCode and a NeetCode link actually resolve.
- `resize_window` to 375px — no horizontal overflow.

**Known environment caveat:** this sandbox's preview pane treats `file://` pages outside its live project root as static snapshots, so its screenshots and reloads can look stale even when the page is fine. Verify through direct JS execution in the page (authoritative) rather than trusting a stale-looking screenshot. Opening the file in a real browser shows it live.

**What actually worked for verification (do this):**
- `python3 -m http.server 8777` from the project root, then point the preview at `http://localhost:8777/...`. Live reloads work; append a `?v=N` cache-buster after editing JS/CSS or you will screenshot the old build.
- **A `?v=N` on the *page* does not revalidate the *scripts*.** The browser keeps serving `js/categories/<key>.js` from memory cache — even with a forced reload — and the server log proves it (no new GET). Two fixes that do work: (a) **restart the server on a different port** (`8791`), since the new origin is a new cache key and the real page then loads the real files; or (b) `fetch(url + '?bust=' + Date.now(), {cache:'reload'})`, `(0,eval)` the text, clear each `viz-*` div and call the mounts again. Always prove which build is live before trusting a dump — e.g. `/no better than/.test(traceMinSizeSubarray.toString())`.
- Verify at 375px by asserting, not squinting: `document.documentElement.scrollWidth === innerWidth`, then list `el.scrollWidth > el.clientWidth` under `main` — only `<pre>` and `table.problems` should appear, and both must compute `overflow-x: auto`.
- The preview pane blanks out and `scroll` times out once you are thousands of pixels down a long page. Screenshot the top, then check the rest with JS. For a visual check of a viz that sits far down, write a throwaway `_viz-check.html` at the project root containing only the `viz-*` divs plus the two `<script>` tags, screenshot that, and delete it.
- Drive the sliders from JS (`slider.value = i; slider.dispatchEvent(new Event("input"))`) and dump caption + pointer labels + box classes per step. That is what caught the real bugs; eyeballing did not.
- **Run the Python snippets too.** Every idiom that goes on the page belongs in a throwaway `idioms.py` checked against a brute force on a few hundred random inputs, plus the canonical LeetCode examples. That is how the `Counter` zero-count claim in Pattern 5 was confirmed rather than asserted: `Counter({"a":1,"b":0}) == Counter({"a":1})` is `False`, so the `del` on a zeroed key is load-bearing.
- Sanity-check traces headlessly before touching the browser: `node -e` with a `document` stub, `eval` the category file, and assert each `trace*`'s final state against the known LeetCode answer. `scratchpad/check.js` did this for all 8.
- Verify LeetCode slugs and difficulties against the GraphQL endpoint rather than by loading the page — `leetcode.com/problems/<slug>/` returns 403 to curl either way, while a POST to `https://leetcode.com/graphql` with `query q($t:String!){question(titleSlug:$t){questionFrontendId title difficulty}}` returns `null` for a bad slug. For NeetCode, `curl` the solution page and grep `<title>`: a valid slug echoes the problem name, a bad one falls back to the generic site title (the status code is 200 either way, so it proves nothing).

---

## 7. Conventions worth not re-deriving

- **Progress IDs are positional**: `<category-key>-<0-based pattern index>`. Reordering patterns after the fact silently re-maps someone's ticked boxes — decide the order before you ship the page.
- `patternCount` in `index.html` must match the real number of patterns or the roadmap count lies.
- Captions in trace steps are **HTML strings**; `<b>` renders in the accent color, so wrap the value being acted on.
- Every `mount*` must early-return if its target div is missing, so a partially-written page still loads.
- Sample inputs in traces should be small (4–6 elements) — the viz has to fit on a phone.
- **Plain wording.** Short sentences, one idea each. No sentence should carry two em-dash asides, and none should run past about 25 words. Prefer the ordinary word: "the limit" over "the binding constraint", "that is why you can shrink" over "that is what licenses the shrink". Simplify without dropping a claim — the specific facts (`maxFreq` is never lowered, `Counter` equality is dict equality) are the whole value of the page.
- Keep the pythonic callout **specific**. "Uses a dict" is not a refinement; "walrus lets you compute and test in one `if`" is.
- **Compute "new best" *before* updating best.** `${len === best ? " — new best" : ""}` fires on every tie, so a window that merely equals the recorded answer claims to have beaten it. Stash `const improved = len < best` before the assignment and branch on that — and give the tie its own honest wording (`, no better than 3` / `, tying the best of 3`). This bit both minimum-window traces.
- **A "done" step must describe the answer, not the loop's leftovers.** When the final snapshot reuses the live counters, the page announces `"ABC"` next to a have/need panel reading `B: 0/1`. Recompute the closing panel from the recorded answer.
- **Two steps with byte-identical captions read as a frozen player.** If the same event recurs with the same numbers, name the index it happened at. Assert it: dump every caption and count duplicates.
- **Check that the sample input exercises every branch you claim.** The obvious Sliding Window Maximum input `[1,3,-1,-3,5]` never fires `popleft` — the front is always dominated away first — so half the pattern is invisible. `[5,3,1,2,4]` with `k=3` fires back-pop, front expiry, and a double pop. Add a headless assertion (`steps.some(st => st.kind === "expire")`) so a later input change can't silently lose the coverage.
- **Snapshot pointers with the meaning the code gives them.** A caption that quotes a variable the step already mutated reads as nonsense (`leftMax (5) < rightMax (5)`) — stash the pre-update value for the caption. Likewise a `write` pointer should be snapshotted *after* its increment so it means "next free slot", matching the invariant printed beside it; track the slot just written separately.
