// Every trace* function below actually runs the real logic on a fixed sample
// input and records a snapshot at each meaningful step, so the step player is
// scrubbing through a genuine execution trace, not a scripted animation.
// (The aliasing demo in Pattern 10 even reproduces the bug with real JS
// aliasing rather than faking the output.)

// ---------- Pattern 1: Comprehensions & generator expressions ----------
function traceComprehension(nums) {
  const steps = [];
  const out = [];
  const status = nums.map(() => "");

  steps.push({
    i: -1,
    out: [],
    status: [...status],
    caption: `<b>[x * x for x in nums if x % 2]</b> — a comprehension is exactly this loop, fused into one expression. The result list starts empty.`,
  });

  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    const kept = x % 2 !== 0;
    if (kept) out.push(x * x);
    status[i] = kept ? "match" : "discard";
    steps.push({
      i,
      out: [...out],
      status: [...status],
      caption: kept
        ? `x = <b>${x}</b> → the <code>if x % 2</code> filter passes, so <b>${x * x}</b> is appended.`
        : `x = <b>${x}</b> → <code>${x} % 2 == 0</code> is falsy, so the filter drops it. Nothing appended.`,
    });
  }

  steps.push({
    i: nums.length,
    out: [...out],
    status: [...status],
    caption: `Done in one pass: <b>[${out.join(", ")}]</b>. Swap the brackets for parentheses and you get a <b>generator</b> — same loop, no list materialised.`,
  });
  return steps;
}

function mountComprehension() {
  const el = document.getElementById("viz-comprehensions");
  if (!el) return;
  const nums = [3, 8, 5, 2, 7];
  const steps = traceComprehension(nums);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      vizText(stage, "expression", `[x * x <b>for</b> x <b>in</b> nums <b>if</b> x % 2]`);
      const row = vizRow(stage, "nums");
      nums.forEach((v, idx) => {
        const cls = (step.status[idx] || "") + (idx === step.i ? " current" : "");
        row.appendChild(vizBox(v, cls.trim()));
      });
      vizChipRow(stage, "result", step.out.map((v) => ({ text: v, cls: "new" })));
    },
  });
}

// ---------- Pattern 2: defaultdict ----------
function traceAdjacency(edges, nodeCount) {
  const steps = [];
  const adj = {};
  const snapshot = () => {
    const copy = {};
    Object.keys(adj).forEach((k) => (copy[k] = [...adj[k]]));
    return copy;
  };

  steps.push({
    e: -1,
    adj: {},
    touched: [],
    caption: `<b>graph = defaultdict(list)</b> — zero keys so far. With a plain <code>dict</code>, the very next line would raise <b>KeyError</b>.`,
  });

  edges.forEach(([u, v], idx) => {
    (adj[u] = adj[u] || []).push(v);
    (adj[v] = adj[v] || []).push(u);
    steps.push({
      e: idx,
      adj: snapshot(),
      touched: [u, v],
      caption: `Edge <b>(${u}, ${v})</b> → <code>graph[${u}].append(${v})</code> and <code>graph[${v}].append(${u})</code>. Each missing key is created by the <b>list</b> factory on first touch — no existence check, no branch.`,
    });
  });

  steps.push({
    e: edges.length,
    adj: snapshot(),
    touched: [],
    caption: `Adjacency list built in <b>${edges.length} lines of loop body</b>, not ${edges.length} guarded ones. This is the standard opening move for every graph problem.`,
  });
  return steps;
}

function mountDefaultdict() {
  const el = document.getElementById("viz-defaultdict");
  if (!el) return;
  const edges = [[0, 1], [0, 2], [1, 2], [2, 3]];
  const nodeCount = 4;
  const steps = traceAdjacency(edges, nodeCount);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const row = vizRow(stage, "edges");
      edges.forEach(([u, v], idx) => {
        let cls = "";
        if (idx === step.e) cls = "match";
        else if (idx < step.e) cls = "seen";
        row.appendChild(vizBox(`${u}–${v}`, cls));
      });

      const buckets = [];
      for (let n = 0; n < nodeCount; n++) {
        const nbrs = step.adj[n] || [];
        buckets.push({
          label: `graph[${n}]`,
          items: nbrs.map((x) => ({ text: x, collected: step.touched.includes(n) })),
        });
      }
      vizBuckets(stage, "graph — node → neighbours", buckets);
    },
  });
}

// ---------- Pattern 3: Counter ----------
function traceCounterMath(magazine, note) {
  const steps = [];
  const counts = {};
  const order = [];
  const snap = () => ({ ...counts });

  for (let i = 0; i < magazine.length; i++) {
    const c = magazine[i];
    if (!(c in counts)) order.push(c);
    counts[c] = (counts[c] || 0) + 1;
    steps.push({
      phase: "build",
      idx: i,
      char: c,
      counts: snap(),
      short: null,
      caption: `Building <b>Counter(magazine)</b>: '${c}' → <b>${counts[c]}</b>. One C-speed pass over the string.`,
    });
  }

  for (let i = 0; i < note.length; i++) {
    const c = note[i];
    if (!(c in counts)) order.push(c);
    counts[c] = (counts[c] || 0) - 1;
    const short = counts[c] < 0;
    steps.push({
      phase: "spend",
      idx: i,
      char: c,
      counts: snap(),
      short: short ? c : null,
      caption: short
        ? `Subtracting <b>Counter(note)</b>: '${c}' drops to <b>${counts[c]}</b> — the magazine ran out. <code>counter_a - counter_b</code> would simply omit this key; a negative only shows up with <code>.subtract()</code>.`
        : `Subtracting <b>Counter(note)</b>: '${c}' → <b>${counts[c]}</b> left over.`,
    });
  }

  const failed = Object.values(counts).some((v) => v < 0);
  steps.push({
    phase: "verdict",
    idx: -1,
    char: null,
    counts: snap(),
    short: null,
    caption: failed
      ? `Some count went negative → the note is <b>not</b> spellable. The whole check is <code>not (Counter(note) - Counter(magazine))</code>.`
      : `No count went negative → the note <b>is</b> spellable, in one expression: <code>not (Counter(note) - Counter(magazine))</code>.`,
  });
  return { steps, order };
}

function mountCounter() {
  const el = document.getElementById("viz-counter");
  if (!el) return;
  const magazine = "aabbc";
  const note = "abcc";
  const { steps, order } = traceCounterMath(magazine, note);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);

      const magRow = vizRow(stage, "magazine");
      magazine.split("").forEach((c, i) => {
        let cls = "";
        if (step.phase === "build" && i === step.idx) cls = "current";
        else if (step.phase !== "build" || i < step.idx) cls = "seen";
        magRow.appendChild(vizBox(c, cls));
      });

      const noteRow = vizRow(stage, "note");
      note.split("").forEach((c, i) => {
        let cls = "";
        if (step.phase === "spend" && i === step.idx) cls = step.short ? "discard" : "current";
        else if (step.phase === "verdict" || (step.phase === "spend" && i < step.idx)) cls = "seen";
        else cls = "ghost";
        noteRow.appendChild(vizBox(c, cls));
      });

      vizBuckets(
        stage,
        "Counter — remaining stock",
        order.map((c) => ({
          label: `'${c}' = ${step.counts[c] ?? 0}`,
          items: Array.from({ length: Math.max(step.counts[c] || 0, 0) }, () => ({
            text: c,
            collected: step.counts[c] > 0,
          })),
        }))
      );

      if (step.short) {
        vizChipRow(stage, "shortfall", [{ text: `'${step.short}' → ${step.counts[step.short]}`, cls: "fail" }]);
      }
    },
  });
}

// ---------- Pattern 4: deque ----------
function traceQueueCost(items) {
  const steps = [];
  const listQ = [...items];
  const dq = [...items];
  let listMoves = 0;
  let dequeMoves = 0;

  steps.push({
    listQ: [...listQ],
    dq: [...dq],
    listMoves,
    dequeMoves,
    popped: null,
    caption: `Same ${items.length} items in a <code>list</code> and a <code>deque</code>. Watch what each one pays to pop from the <b>front</b>.`,
  });

  while (listQ.length) {
    const v = listQ.shift();
    listMoves += listQ.length; // every survivor physically shifts one slot left
    dq.shift();
    dequeMoves += 1; // deque just re-points the head block
    steps.push({
      listQ: [...listQ],
      dq: [...dq],
      listMoves,
      dequeMoves,
      popped: v,
      caption: `Popped <b>${v}</b>. <code>list.pop(0)</code> memmoves the remaining <b>${listQ.length}</b> element(s) left — running total <b>${listMoves}</b>. <code>deque.popleft()</code> moves <b>1</b> pointer — total <b>${dequeMoves}</b>.`,
    });
  }

  steps.push({
    listQ: [],
    dq: [],
    listMoves,
    dequeMoves,
    popped: null,
    caption: `Final tally: <b>${listMoves}</b> element moves vs <b>${dequeMoves}</b>. That is O(n²) vs O(n) — the difference between a BFS that TLEs and one that doesn't.`,
  });
  return steps;
}

function mountDeque() {
  const el = document.getElementById("viz-deque");
  if (!el) return;
  const items = [1, 2, 3, 4, 5];
  const steps = traceQueueCost(items);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const a = vizRow(stage, "list");
      if (step.listQ.length === 0) a.appendChild(vizBox("∅", "ghost"));
      step.listQ.forEach((v, i) => a.appendChild(vizBox(v, i === 0 ? "current" : "")));

      const b = vizRow(stage, "deque");
      if (step.dq.length === 0) b.appendChild(vizBox("∅", "ghost"));
      step.dq.forEach((v, i) => b.appendChild(vizBox(v, i === 0 ? "current" : "")));

      vizText(
        stage,
        "cost so far",
        `list.pop(0) element moves: <b>${step.listMoves}</b> &nbsp;·&nbsp; deque.popleft() pointer moves: <b>${step.dequeMoves}</b>`
      );
    },
  });
}

// ---------- Pattern 5: heapq ----------
function traceHeapPush(values) {
  const steps = [];
  const heap = [];

  values.forEach((v) => {
    heap.push(v);
    let i = heap.length - 1;
    steps.push({
      heap: [...heap],
      hi: i,
      caption: `<b>heappush(heap, ${v})</b> — append at index ${i}, then sift up while it beats its parent.`,
    });

    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p] <= heap[i]) {
        steps.push({
          heap: [...heap],
          hi: i,
          caption: `parent <b>${heap[p]}</b> ≤ <b>${heap[i]}</b> → the heap invariant already holds, stop. At most ⌊log₂ n⌋ comparisons.`,
        });
        break;
      }
      const tmp = heap[p];
      heap[p] = heap[i];
      heap[i] = tmp;
      steps.push({
        heap: [...heap],
        hi: p,
        caption: `<b>${heap[p]}</b> &lt; parent <b>${heap[i]}</b> → swap up to index ${p}.`,
      });
      i = p;
    }

    if (i === 0) {
      steps.push({
        heap: [...heap],
        hi: 0,
        caption: `Root reached — <b>${heap[0]}</b> is the current minimum, readable in O(1) as <code>heap[0]</code>.`,
      });
    }
  });

  return steps;
}

function mountHeapq() {
  const el = document.getElementById("viz-heapq");
  if (!el) return;
  const steps = traceHeapPush([5, 3, 8, 1, 4]);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);

      const flat = vizRow(stage, "heap list");
      step.heap.forEach((v, i) => flat.appendChild(vizBox(v, i === step.hi ? "current" : i === 0 ? "match" : "")));

      let start = 0;
      let width = 1;
      let level = 0;
      while (start < step.heap.length) {
        const row = vizRow(stage, `level ${level}`);
        step.heap.slice(start, start + width).forEach((v, k) => {
          const idx = start + k;
          row.appendChild(vizBox(v, idx === step.hi ? "current" : idx === 0 ? "match" : ""));
        });
        start += width;
        width *= 2;
        level += 1;
      }

      vizText(stage, "index math", `parent(i) = <b>(i - 1) // 2</b> &nbsp;·&nbsp; children(i) = <b>2i + 1</b>, <b>2i + 2</b>`);
    },
  });
}

// ---------- Pattern 6: bisect ----------
function traceBisectLeft(arr, target) {
  const steps = [];
  let lo = 0;
  let hi = arr.length;

  steps.push({
    lo,
    hi,
    mid: null,
    done: false,
    caption: `<b>bisect_left(arr, ${target})</b> — the search window is the half-open range <b>[0, ${arr.length})</b>. Every step halves it.`,
  });

  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] < target) {
      lo = mid + 1;
      steps.push({
        lo,
        hi,
        mid,
        done: false,
        caption: `arr[${mid}] = <b>${arr[mid]}</b> &lt; ${target} → everything through index ${mid} is too small. <b>lo = ${lo}</b>.`,
      });
    } else {
      hi = mid;
      steps.push({
        lo,
        hi,
        mid,
        done: false,
        caption: `arr[${mid}] = <b>${arr[mid]}</b> ≥ ${target} → the leftmost slot is at or before ${mid}. <b>hi = ${hi}</b>.`,
      });
    }
  }

  steps.push({
    lo,
    hi,
    mid: null,
    done: true,
    caption: `lo == hi == <b>${lo}</b> — the leftmost index where ${target} can be inserted with the list still sorted. <code>bisect_right</code> would return <b>${(() => {
      let l = 0;
      let h = arr.length;
      while (l < h) {
        const m = (l + h) >> 1;
        if (arr[m] <= target) l = m + 1;
        else h = m;
      }
      return l;
    })()}</b> — the slot just past the last equal element.`,
  });
  return steps;
}

function mountBisect() {
  const el = document.getElementById("viz-bisect");
  if (!el) return;
  const arr = [1, 3, 3, 5, 8, 13];
  const target = 3;
  const steps = traceBisectLeft(arr, target);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const row = vizRow(stage, "arr");
      arr.forEach((v, i) => {
        let cls = "";
        if (i < step.lo || i >= step.hi) cls = "ghost";
        if (i === step.mid) cls = "current";
        if (step.done && i === step.lo) cls = "match";
        row.appendChild(vizBox(v, cls));
      });
      const idxRow = vizRow(stage, "index");
      arr.forEach((_, i) => {
        const cell = document.createElement("div");
        cell.className = "viz-index";
        cell.textContent = i;
        idxRow.appendChild(cell);
      });
      vizText(stage, "window", `lo = <b>${step.lo}</b> &nbsp;·&nbsp; hi = <b>${step.hi}</b> &nbsp;·&nbsp; width = <b>${step.hi - step.lo}</b>`);
    },
  });
}

// ---------- Pattern 7: namedtuple & tuple ordering ----------
function traceTupleCompare(a, b, fields, all) {
  const steps = [];
  const fmt = (v) => (typeof v === "string" ? `"${v}"` : v);

  steps.push({
    f: -1,
    verdict: null,
    order: null,
    caption: `A <b>namedtuple</b> <i>is</i> a tuple, so comparing two of them compares <b>field by field, left to right</b> — which is exactly why tuple keys give you multi-level sorting for free.`,
  });

  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) {
      steps.push({
        f: i,
        verdict: "tie",
        order: null,
        caption: `<b>${fields[i]}</b>: ${fmt(a[i])} == ${fmt(b[i])} → tie, move to the next field.`,
      });
    } else {
      const first = a[i] < b[i];
      steps.push({
        f: i,
        verdict: first ? "a" : "b",
        order: null,
        caption: `<b>${fields[i]}</b>: ${fmt(a[i])} ${first ? "&lt;" : "&gt;"} ${fmt(b[i])} → decided here. Remaining fields are <b>never looked at</b>.`,
      });
      break;
    }
  }

  const sorted = [...all].sort((x, y) => {
    for (let i = 0; i < x.length; i++) {
      if (x[i] === y[i]) continue;
      return x[i] < y[i] ? -1 : 1;
    }
    return 0;
  });

  steps.push({
    f: -1,
    verdict: null,
    order: sorted,
    caption: `Apply that to the whole list and <code>sorted(tasks)</code> sorts by ${fields.join(", then ")} — no <code>key=</code> needed at all.`,
  });
  return steps;
}

function mountRecords() {
  const el = document.getElementById("viz-records");
  if (!el) return;
  const fields = ["priority", "name"];
  const a = [2, "ship"];
  const b = [2, "plan"];
  const all = [[2, "ship"], [1, "wake"], [2, "plan"], [1, "brew"]];
  const steps = traceTupleCompare(a, b, fields, all);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);

      const head = vizRow(stage, "fields");
      fields.forEach((f, i) => head.appendChild(vizBox(f, i === step.f ? "current" : "ghost")));

      const rowA = vizRow(stage, "Task(…)");
      a.forEach((v, i) => {
        let cls = i === step.f ? "current" : "";
        if (step.verdict === "a" && i === step.f) cls = "match";
        if (step.verdict === "b" && i === step.f) cls = "discard";
        rowA.appendChild(vizBox(v, cls));
      });

      const rowB = vizRow(stage, "Task(…)");
      b.forEach((v, i) => {
        let cls = i === step.f ? "current" : "";
        if (step.verdict === "b" && i === step.f) cls = "match";
        if (step.verdict === "a" && i === step.f) cls = "discard";
        rowB.appendChild(vizBox(v, cls));
      });

      if (step.order) {
        vizChipRow(
          stage,
          "sorted(tasks)",
          step.order.map((t) => ({ text: `(${t[0]}, ${t[1]})`, cls: "new" }))
        );
      }
    },
  });
}

// ---------- Pattern 8: sorting with key= ----------
function traceSortKey(words) {
  const steps = [];
  const keys = [];

  steps.push({
    i: -1,
    keys: [],
    order: null,
    caption: `<b>sorted(words, key=lambda w: (len(w), w))</b> — Python calls the key function <b>once per item</b>, caches the results, sorts those, then discards them. That is the decorate–sort–undecorate pattern, built in.`,
  });

  words.forEach((w, i) => {
    keys.push([w.length, w]);
    steps.push({
      i,
      keys: keys.map((k) => [...k]),
      order: null,
      caption: `key(<b>${w}</b>) → <b>(${w.length}, "${w}")</b> — computed once, never recomputed during the sort.`,
    });
  });

  const order = words
    .map((_, i) => i)
    .sort((x, y) => keys[x][0] - keys[y][0] || (keys[x][1] < keys[y][1] ? -1 : keys[x][1] > keys[y][1] ? 1 : 0));

  steps.push({
    i: words.length,
    keys: keys.map((k) => [...k]),
    order,
    caption: `Sorted by the tuple key: <b>${order.map((i) => words[i]).join(" · ")}</b>. Length first, alphabetical to break ties — and Timsort is <b>stable</b>, so equal keys keep their original order.`,
  });
  return steps;
}

function mountSortKey() {
  const el = document.getElementById("viz-sort-key");
  if (!el) return;
  const words = ["pear", "fig", "banana", "kiwi", "date"];
  const steps = traceSortKey(words);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const row = vizRow(stage, "words");
      words.forEach((w, i) => row.appendChild(vizBox(w, i === step.i ? "current" : i < step.i ? "seen" : "")));

      vizChipRow(
        stage,
        "computed keys",
        step.keys.map((k) => ({ text: `(${k[0]}, "${k[1]}")`, cls: "new" }))
      );

      if (step.order) {
        vizChipRow(
          stage,
          "result",
          step.order.map((i) => ({ text: words[i], cls: "new" }))
        );
      }
    },
  });
}

// ---------- Pattern 9: itertools & the iteration toolkit ----------
function traceAccumulate(nums) {
  const steps = [];
  const out = [];
  let total = 0;

  steps.push({
    i: -1,
    out: [],
    caption: `<b>list(accumulate(nums))</b> — a lazy running total. The same three lines you keep hand-writing for prefix sums, already in the standard library.`,
  });

  nums.forEach((n, i) => {
    total += n;
    out.push(total);
    steps.push({
      i,
      out: [...out],
      caption: `+ <b>${n}</b> → running total <b>${total}</b>. Yielded immediately; nothing is stored unless you wrap it in <code>list()</code>.`,
    });
  });

  steps.push({
    i: nums.length,
    out: [...out],
    caption: `Prefix sums: <b>[${out.join(", ")}]</b>. Pass <code>operator.mul</code> for running products, or <code>initial=0</code> for the leading identity most prefix-sum problems want.`,
  });
  return steps;
}

function mountItertools() {
  const el = document.getElementById("viz-itertools");
  if (!el) return;
  const nums = [2, 3, 1, 4, 2];
  const steps = traceAccumulate(nums);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const row = vizRow(stage, "nums");
      nums.forEach((v, i) => row.appendChild(vizBox(v, i === step.i ? "current" : i < step.i ? "seen" : "")));
      vizChipRow(stage, "accumulate(nums)", step.out.map((v) => ({ text: v, cls: "new" })));
      vizText(stage, "equivalent", `total = 0<br />for n in nums: total += n; out.append(total)`);
    },
  });
}

// ---------- Pattern 10: gotchas (the aliasing bug, reproduced for real) ----------
function traceAliasing() {
  const steps = [];

  // Genuine aliasing: one array object referenced twice, exactly like [[0]*3]*2.
  const sharedRow = [0, 0, 0];
  const bad = [sharedRow, sharedRow];

  steps.push({
    code: `g = [[0] * 3] * 2`,
    grid: bad.map((r) => [...r]),
    shared: true,
    caption: `<code>* 2</code> copies the <b>reference</b>, not the row. <code>g[0] is g[1]</code> → <b>True</b>. Both entries point at one list.`,
  });

  bad[0][0] = 9;
  steps.push({
    code: `g[0][0] = 9`,
    grid: bad.map((r) => [...r]),
    shared: true,
    caption: `Writing one cell mutated <b>every row</b> — because there is only one row. This is the silent bug that eats DP-table and grid problems.`,
  });

  const good = Array.from({ length: 2 }, () => [0, 0, 0]);
  steps.push({
    code: `g = [[0] * 3 for _ in range(2)]`,
    grid: good.map((r) => [...r]),
    shared: false,
    caption: `The comprehension re-evaluates <code>[0] * 3</code> <b>once per row</b>, producing two distinct lists.`,
  });

  good[0][0] = 9;
  steps.push({
    code: `g[0][0] = 9`,
    grid: good.map((r) => [...r]),
    shared: false,
    caption: `Now only row 0 changes. <b>Always build 2-D grids with the comprehension.</b>`,
  });

  return steps;
}

function mountGotchas() {
  const el = document.getElementById("viz-gotchas");
  if (!el) return;
  const steps = traceAliasing();

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      vizText(stage, "code", `<b>${step.code}</b>`);
      step.grid.forEach((r, i) => {
        const row = vizRow(stage, `g[${i}]`);
        r.forEach((v) => row.appendChild(vizBox(v, v === 9 ? (step.shared ? "discard" : "match") : "")));
      });
      vizText(
        stage,
        "identity",
        step.shared ? `g[0] is g[1] → <b>True</b> (one list, two names)` : `g[0] is g[1] → <b>False</b> (two independent lists)`
      );
    },
  });
}

document.addEventListener("DOMContentLoaded", () => {
  mountComprehension();
  mountDefaultdict();
  mountCounter();
  mountDeque();
  mountHeapq();
  mountBisect();
  mountRecords();
  mountSortKey();
  mountItertools();
  mountGotchas();

  Progress.bindCheckboxes();
});
