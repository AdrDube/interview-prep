// Every trace* function below actually runs the real algorithm on a fixed
// sample input and records a snapshot at each meaningful step, so the step
// player is scrubbing through a genuine execution trace, not a scripted
// animation.

// Shared: turn a plain array into vizWindowRow cells, marking the pointers.
// ptrs: { indexOrNull: "label" } — several labels on one index get joined.
function windowCells(values, ptrs, styleFor) {
  const labels = {};
  Object.entries(ptrs).forEach(([name, idx]) => {
    if (idx == null || idx < 0 || idx >= values.length) return;
    labels[idx] = labels[idx] ? `${labels[idx]} ${name}` : name;
  });
  return values.map((v, idx) => ({
    text: v,
    cls: styleFor ? styleFor(idx) : "",
    ptr: labels[idx] || "",
  }));
}

// ---------- Pattern 1: Best-so-far / degenerate window (Best Time to Buy and Sell Stock) ----------
function traceBestTimeToBuy(prices) {
  const steps = [];
  let buy = 0;
  let low = prices[0];
  let best = 0;

  steps.push({ i: 0, buy: 0, low, profit: 0, best, kind: "start", caption: `Day 0 opens the window at price <b>${prices[0]}</b>. Nothing to sell into yet, so profit is <b>0</b>.` });

  for (let i = 1; i < prices.length; i++) {
    if (prices[i] < low) {
      // The left edge never crawls — it teleports to any cheaper day, because a
      // higher buy price can never beat a lower one for any later sell day.
      const wasLow = low;
      buy = i;
      low = prices[i];
      steps.push({ i, buy, low, profit: 0, best, kind: "reset", caption: `<b>${prices[i]} &lt; ${wasLow}</b> — a cheaper buy day. Jump the left edge to day <b>${i}</b>: every later sell does better buying here.` });
    } else {
      const profit = prices[i] - low;
      const improved = profit > best;
      best = Math.max(best, profit);
      steps.push({ i, buy, low, profit, best, kind: improved ? "gain" : "hold", caption: `Sell on day <b>${i}</b>: <b>${prices[i]} − ${low} = ${profit}</b>${improved ? " — new best" : `, which doesn't beat ${best}`}.` });
    }
  }
  steps.push({ i: prices.length - 1, buy, low, best, kind: "done", caption: `One pass, one running minimum → max profit <b>${best}</b>. The whole idea in miniature: the left edge only moves forward.` });
  return steps;
}

function mountBestTimeToBuy() {
  const el = document.getElementById("viz-best-so-far");
  if (!el) return;
  const prices = [7, 1, 5, 3, 6, 4];
  const steps = traceBestTimeToBuy(prices);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const bars = prices.map((v, idx) => {
        let cls = "";
        let ptr = "";
        if (idx === step.buy) { ptr = "buy"; cls = step.kind === "reset" ? "current" : "seen"; }
        if (idx === step.i && step.kind !== "done") {
          ptr = ptr ? `${ptr} sell` : "sell";
          cls = step.kind === "gain" ? "match" : step.kind === "reset" ? "current" : cls || "current";
        }
        if (step.kind === "done") cls = idx === step.buy ? "seen" : cls;
        return { value: v, cls, ptr };
      });
      vizBars(stage, "prices", bars);
      vizChipRow(stage, "state", [
        { text: `lowest so far = ${step.low}`, cls: step.kind === "reset" ? "new" : "" },
        { text: `profit here = ${step.profit ?? "—"}`, cls: step.kind === "gain" ? "new" : "" },
        { text: `best = ${step.best}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 2: Fixed-size window (Number of Sub-arrays of Size K and Average >= Threshold) ----------
function traceFixedWindow(arr, k, threshold) {
  const steps = [];
  const need = k * threshold;
  let sum = 0;
  let count = 0;

  for (let r = 0; r < arr.length; r++) {
    sum += arr[r];
    if (r < k - 1) {
      steps.push({ l: 0, r, sum, count, complete: false, kind: "fill", caption: `Add <b>${arr[r]}</b>, running sum <b>${sum}</b>. Not ${k} wide yet, so nothing to score.` });
      continue;
    }
    if (r > k - 1) {
      const gone = arr[r - k];
      sum -= gone;
      steps.push({ l: r - k + 1, r, sum, count, complete: true, kind: "slide", evicted: r - k, caption: `Slide: <b>+${arr[r]}</b> right, <b>−${gone}</b> left → sum <b>${sum}</b>. One add, one subtract — never a re-sum of ${k} elements.` });
    } else {
      steps.push({ l: 0, r, sum, count, complete: true, kind: "first", caption: `The window is ${k} wide for the first time, sum <b>${sum}</b>. From here it only slides.` });
    }
    const hit = sum >= need;
    if (hit) count++;
    steps.push({ l: r - k + 1, r, sum, count, complete: true, kind: hit ? "hit" : "miss", caption: `Average <b>${sum}/${k} = ${(sum / k).toFixed(2)}</b> vs threshold ${threshold}, so the sum must reach <b>${need}</b>. ${hit ? `<b>${sum} ≥ ${need}</b> — counts, total <b>${count}</b>.` : `<b>${sum} &lt; ${need}</b> — skip it.`}` });
  }
  steps.push({ l: arr.length - k, r: arr.length - 1, sum, count, complete: true, kind: "done", caption: `One pass, every window scored: <b>${count}</b> qualify. Comparing sums against <b>k × threshold</b> avoids float division.` });
  return steps;
}

function mountFixedWindow() {
  const el = document.getElementById("viz-fixed-window");
  if (!el) return;
  const arr = [5, 1, 3, 4, 2];
  const k = 3;
  const threshold = 3;
  const steps = traceFixedWindow(arr, k, threshold);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const cells = windowCells(arr, { l: step.complete ? step.l : null, r: step.r }, (idx) => {
        if (idx === step.evicted) return "discard";
        if (idx === step.r) return "current";
        if (step.complete && idx >= step.l && idx <= step.r) return "seen";
        if (idx < step.l) return "";
        return "";
      });
      vizWindowRow(stage, `arr (k = ${k})`, cells, step.complete ? { l: step.l, r: step.r, cls: step.kind === "hit" ? "match" : step.kind === "miss" ? "fail" : "" } : null);
      vizChipRow(stage, "state", [
        { text: `window sum = ${step.sum}`, cls: step.kind === "hit" ? "new" : step.kind === "miss" ? "fail" : "" },
        { text: `needs ≥ ${k * threshold}`, cls: "" },
        { text: `qualifying windows = ${step.count}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 3: Longest valid window (Longest Substring Without Repeating Characters) ----------
function traceLongestUnique(s) {
  const steps = [];
  const seen = new Set();
  let l = 0;
  let best = 0;
  let bestAt = [0, -1];

  for (let r = 0; r < s.length; r++) {
    while (seen.has(s[r])) {
      // Shrinking is what keeps the window *valid*; it never rewinds, so every
      // index is added once and removed at most once — O(n), not O(n²).
      steps.push({ l, r, seen: [...seen], best, bestAt, kind: "shrink", drop: l, caption: `<b>'${s[r]}'</b> is already in the window. Drop <b>'${s[l]}'</b> at index <b>${l}</b> and advance <b>l</b> until the duplicate is gone.` });
      seen.delete(s[l]);
      l++;
    }
    seen.add(s[r]);
    const len = r - l + 1;
    const improved = len > best;
    if (improved) { best = len; bestAt = [l, r]; }
    steps.push({ l, r, seen: [...seen], best, bestAt, kind: improved ? "grow-best" : "grow", caption: `Add <b>'${s[r]}'</b> → window <b>"${s.slice(l, r + 1)}"</b> has length <b>${len}</b>${improved ? " — new longest" : len === best ? `, tying the best of ${best}` : `, still short of ${best}`}.` });
  }
  steps.push({ l, r: s.length - 1, seen: [...seen], best, bestAt, kind: "done", caption: `Longest unique substring is <b>"${s.slice(bestAt[0], bestAt[1] + 1)}"</b>, length <b>${best}</b>. Both pointers only move right: O(n) time, O(min(n, Σ)) space.` });
  return steps;
}

function mountLongestUnique() {
  const el = document.getElementById("viz-longest-valid");
  if (!el) return;
  const s = "abcabd";
  const steps = traceLongestUnique(s);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const chars = s.split("");
      const cells = windowCells(chars, { l: step.l, r: step.r }, (idx) => {
        if (step.kind === "shrink" && idx === step.drop) return "discard";
        if (step.kind === "shrink" && idx === step.r) return "discard";
        if (idx === step.r && step.kind !== "done") return "current";
        if (idx >= step.l && idx <= step.r) return "seen";
        return "";
      });
      vizWindowRow(stage, "s", cells, { l: step.l, r: step.r, cls: step.kind === "shrink" ? "fail" : step.kind === "grow-best" ? "match" : "" });
      vizChipRow(stage, "chars in window (a set)", step.seen.length ? step.seen.map((c) => ({ text: c, cls: c === s[step.r] ? "new" : "" })) : [{ text: "empty", cls: "" }]);
      vizChipRow(stage, "answer", [
        { text: `window length = ${step.r - step.l + 1}`, cls: step.kind === "grow-best" ? "new" : "" },
        { text: `longest = ${step.best}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 4: Window with a change budget (Longest Repeating Character Replacement) ----------
function traceCharReplacement(s, k) {
  const steps = [];
  const count = {};
  let l = 0;
  let maxFreq = 0;
  let best = 0;

  for (let r = 0; r < s.length; r++) {
    count[s[r]] = (count[s[r]] || 0) + 1;
    maxFreq = Math.max(maxFreq, count[s[r]]);
    let len = r - l + 1;
    steps.push({ l, r, count: { ...count }, maxFreq, best, need: len - maxFreq, kind: "grow", caption: `Add <b>'${s[r]}'</b>. Window <b>"${s.slice(l, r + 1)}"</b> is ${len} long and its most common letter appears <b>${maxFreq}</b> times → <b>${len} − ${maxFreq} = ${len - maxFreq}</b> to replace.` });

    if (len - maxFreq > k) {
      const dropped = s[l];
      count[dropped]--;
      l++;
      len = r - l + 1;
      steps.push({ l, r, count: { ...count }, maxFreq, best, need: len - maxFreq, kind: "shrink", drop: l - 1, caption: `<b>${len + 1} − ${maxFreq} &gt; k = ${k}</b> — over budget. Drop <b>'${dropped}'</b> at index <b>${l - 1}</b>. Note <b>maxFreq is never lowered</b>: too high a value can only flatter the window, and a better window has to raise it first.` });
    }
    const improved = len > best;
    if (improved) best = len;
    steps.push({ l, r, count: { ...count }, maxFreq, best, need: len - maxFreq, kind: improved ? "best" : "keep", caption: `Window <b>"${s.slice(l, r + 1)}"</b> is legal within ${k} replacement${k === 1 ? "" : "s"} → length <b>${len}</b>${improved ? " — new best" : `, best stays ${best}`}.` });
  }
  steps.push({ l, r: s.length - 1, count: { ...count }, maxFreq, best, need: s.length - l - maxFreq, kind: "done", caption: `Answer <b>${best}</b>. The whole problem is one inequality: <b>windowLength − maxFreq ≤ k</b>.` });
  return steps;
}

function mountCharReplacement() {
  const el = document.getElementById("viz-freq-budget");
  if (!el) return;
  const s = "AABABB";
  const k = 1;
  const steps = traceCharReplacement(s, k);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const chars = s.split("");
      const cells = windowCells(chars, { l: step.l, r: step.r }, (idx) => {
        if (step.kind === "shrink" && idx === step.drop) return "discard";
        if (idx === step.r && step.kind !== "done") return "current";
        if (idx >= step.l && idx <= step.r) return "seen";
        return "";
      });
      vizWindowRow(stage, "s", cells, { l: step.l, r: step.r, cls: step.kind === "shrink" ? "fail" : step.kind === "best" ? "match" : "" });
      vizChipRow(
        stage,
        "counts inside the window",
        Object.entries(step.count)
          .filter(([, n]) => n > 0)
          .map(([c, n]) => ({ text: `${c}: ${n}`, cls: n === step.maxFreq ? "new" : "" }))
      );
      vizChipRow(stage, `budget k = ${k}`, [
        { text: `replacements needed = ${step.need}`, cls: step.need > k ? "fail" : "" },
        { text: `maxFreq = ${step.maxFreq}`, cls: "" },
        { text: `best = ${step.best}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 5: Fixed window count matching (Permutation in String) ----------
function traceCountMatching(s1, s2) {
  const steps = [];
  const k = s1.length;
  if (k > s2.length) return [{ l: 0, r: 0, kind: "impossible", need: {}, have: {}, matches: 0, caption: "s1 is longer than s2 → no window can hold it." }];

  const need = {};
  for (const c of s1) need[c] = (need[c] || 0) + 1;
  const have = {};
  const keys = [...new Set([...s1, ...s2])].sort();
  const satisfied = () => keys.filter((c) => (need[c] || 0) === (have[c] || 0)).length;

  for (let i = 0; i < k; i++) have[s2[i]] = (have[s2[i]] || 0) + 1;
  let matches = satisfied();
  steps.push({ l: 0, r: k - 1, need: { ...need }, have: { ...have }, matches, total: keys.length, kind: matches === keys.length ? "match" : "no", caption: `Build the first ${k}-wide window <b>"${s2.slice(0, k)}"</b> and count its letters: <b>${matches} of ${keys.length}</b> already match.` });

  if (matches === keys.length) {
    steps.push({ l: 0, r: k - 1, need: { ...need }, have: { ...have }, matches, total: keys.length, kind: "found", caption: `Every count agrees → <b>"${s2.slice(0, k)}"</b> is a permutation of "${s1}". Return <b>True</b>.` });
    return steps;
  }

  for (let r = k; r < s2.length; r++) {
    const added = s2[r];
    const removed = s2[r - k];
    have[added] = (have[added] || 0) + 1;
    have[removed] -= 1;
    matches = satisfied();
    const l = r - k + 1;
    const hit = matches === keys.length;
    steps.push({ l, r, need: { ...need }, have: { ...have }, matches, total: keys.length, added, removed, kind: hit ? "match" : "no", caption: `Slide to <b>"${s2.slice(l, r + 1)}"</b>: <b>+'${added}'</b>, <b>−'${removed}'</b>. Two counts changed, so at most two letters can flip → <b>${matches} of ${keys.length}</b> match.` });
    if (hit) {
      steps.push({ l, r, need: { ...need }, have: { ...have }, matches, total: keys.length, kind: "found", caption: `All ${keys.length} counts agree → <b>"${s2.slice(l, r + 1)}"</b> is a permutation of "${s1}". Return <b>True</b>.` });
      return steps;
    }
  }
  steps.push({ l: s2.length - k, r: s2.length - 1, need: { ...need }, have: { ...have }, matches, total: keys.length, kind: "done", caption: "Every window checked, none matched → return <b>False</b>." });
  return steps;
}

function mountCountMatching() {
  const el = document.getElementById("viz-count-matching");
  if (!el) return;
  const s1 = "ab";
  const s2 = "eidba";
  const steps = traceCountMatching(s1, s2);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const chars = s2.split("");
      const cells = windowCells(chars, { l: step.l, r: step.r }, (idx) => {
        if (idx === step.r - (s1.length - 1) - 1 && step.removed) return "discard";
        if (idx === step.r) return "current";
        if (idx >= step.l && idx <= step.r) return "seen";
        return "";
      });
      vizWindowRow(stage, `s2 (k = ${s1.length})`, cells, { l: step.l, r: step.r, cls: step.kind === "match" || step.kind === "found" ? "match" : "" });
      const letters = [...new Set([...s1, ...s2])].sort();
      vizChipRow(
        stage,
        `need (from "${s1}") vs have (in the window)`,
        letters.map((c) => {
          const n = step.need[c] || 0;
          const h = step.have[c] || 0;
          return { text: `${c}: ${h}/${n}`, cls: h === n ? "new" : "fail" };
        })
      );
      vizChipRow(stage, "agreement", [
        { text: `${step.matches} / ${step.total} letters match`, cls: step.matches === step.total ? "new" : "" },
      ]);
    },
  });
}

// ---------- Pattern 6: Smallest window over a threshold (Minimum Size Subarray Sum) ----------
function traceMinSizeSubarray(nums, target) {
  const steps = [];
  let l = 0;
  let sum = 0;
  let best = Infinity;
  let bestAt = null;

  for (let r = 0; r < nums.length; r++) {
    sum += nums[r];
    steps.push({ l, r, sum, best, bestAt, kind: "grow", caption: `Add <b>${nums[r]}</b> → window sum <b>${sum}</b>${sum >= target ? `, which reaches ${target}` : `, still under ${target}`}.` });

    while (sum >= target) {
      const len = r - l + 1;
      // Compare before updating: a window that merely ties the recorded best is
      // not a new shortest, and saying so would be a lie on screen.
      const improved = len < best;
      if (improved) { best = len; bestAt = [l, r]; }
      // Shrinking a *valid* window is the mirror image of pattern 3: there we
      // shrank to restore validity, here we shrink while it still holds.
      steps.push({ l, r, sum, best, bestAt, kind: "record", caption: `<b>${sum} ≥ ${target}</b> at length <b>${len}</b>${improved ? " — new shortest" : `, no better than ${best}`}. It is valid, so try to shorten it: drop <b>${nums[l]}</b> and advance <b>l</b>.` });
      sum -= nums[l];
      l++;
    }
  }
  steps.push({ l, r: nums.length - 1, sum, best, bestAt, kind: "done", caption: best === Infinity ? "No window ever reached the target → return <b>0</b>." : `Shortest qualifying window is <b>[${nums.slice(bestAt[0], bestAt[1] + 1).join(", ")}]</b>, length <b>${best}</b>. Each index enters and leaves once → O(n).` });
  return steps;
}

function mountMinSizeSubarray() {
  const el = document.getElementById("viz-shrink-minimum");
  if (!el) return;
  const nums = [2, 3, 1, 2, 4, 3];
  const target = 7;
  const steps = traceMinSizeSubarray(nums, target);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const showWin = step.kind !== "done" && step.l <= step.r;
      const cells = windowCells(nums, { l: showWin ? step.l : null, r: step.kind === "done" ? null : step.r }, (idx) => {
        if (step.kind === "done" && step.bestAt && idx >= step.bestAt[0] && idx <= step.bestAt[1]) return "match";
        if (idx === step.r && step.kind !== "done") return "current";
        if (showWin && idx >= step.l && idx <= step.r) return "seen";
        return "";
      });
      vizWindowRow(stage, "nums", cells, showWin ? { l: step.l, r: step.r, cls: step.kind === "record" ? "match" : "" } : null);
      vizChipRow(stage, `target = ${target}`, [
        { text: `window sum = ${step.sum}`, cls: step.sum >= target ? "new" : "fail" },
        { text: `shortest so far = ${step.best === Infinity ? "∞" : step.best}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 7: Coverage counting with have/need (Minimum Window Substring) ----------
function traceMinWindowSubstring(s, t) {
  const steps = [];
  const need = {};
  for (const c of t) need[c] = (need[c] || 0) + 1;
  const keys = Object.keys(need).sort();
  const have = {};
  const needCount = keys.length;
  let haveCount = 0;
  let l = 0;
  let best = Infinity;
  let bestAt = null;

  for (let r = 0; r < s.length; r++) {
    const c = s[r];
    if (need[c]) {
      have[c] = (have[c] || 0) + 1;
      if (have[c] === need[c]) haveCount++;
    }
    steps.push({ l, r, have: { ...have }, haveCount, needCount, best, bestAt, kind: need[c] ? "useful" : "filler", caption: need[c]
      ? `Take <b>'${c}'</b> at index <b>${r}</b> → have['${c}'] = <b>${have[c]}</b>. Fully covered letters: <b>${haveCount} of ${needCount}</b>.`
      : `<b>'${c}'</b> at index <b>${r}</b> isn't in "${t}" — it just widens the window. haveCount stays <b>${haveCount}</b>.` });

    while (haveCount === needCount) {
      const len = r - l + 1;
      const improved = len < best;
      if (improved) { best = len; bestAt = [l, r]; }
      const dropped = s[l];
      steps.push({ l, r, have: { ...have }, haveCount, needCount, best, bestAt, kind: "valid", caption: `All ${needCount} letters covered by <b>"${s.slice(l, r + 1)}"</b> (length <b>${len}</b>)${improved ? " — new smallest" : `, no better than ${best}`}. Now shrink: drop <b>'${dropped}'</b>.` });
      if (need[dropped]) {
        have[dropped]--;
        // haveCount only drops when a letter falls *below* its requirement —
        // surplus copies can be discarded for free, which is why the shrink
        // loop can run several times before the window breaks.
        if (have[dropped] < need[dropped]) haveCount--;
      }
      l++;
      if (haveCount !== needCount) {
        steps.push({ l, r, have: { ...have }, haveCount, needCount, best, bestAt, kind: "broke", caption: `Dropping <b>'${dropped}'</b> ${need[dropped] ? `put have['${dropped}'] at <b>${have[dropped] || 0}</b>, below the required ${need[dropped]}` : "only narrowed the window"} → coverage <b>${haveCount}/${needCount}</b>. Grow again with <b>r</b>.` });
      }
    }
  }
  // On the final step, show the coverage of the window being announced rather
  // than the loop's leftover counters, which describe a window already discarded.
  const finalHave = {};
  if (bestAt) for (const c of s.slice(bestAt[0], bestAt[1] + 1)) if (need[c]) finalHave[c] = (finalHave[c] || 0) + 1;
  steps.push({ l, r: s.length - 1, have: bestAt ? finalHave : { ...have }, haveCount: bestAt ? needCount : haveCount, needCount, best, bestAt, kind: "done", caption: bestAt
    ? `Smallest covering window is <b>"${s.slice(bestAt[0], bestAt[1] + 1)}"</b>, length <b>${best}</b>. O(n), because r and l each cross s once.`
    : "No window ever covered t → return the empty string." });
  return steps;
}

function mountMinWindowSubstring() {
  const el = document.getElementById("viz-coverage-counting");
  if (!el) return;
  const s = "ABCBAC";
  const t = "ABC";
  const steps = traceMinWindowSubstring(s, t);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const chars = s.split("");
      const showWin = step.kind !== "done" && step.l <= step.r;
      const cells = windowCells(chars, { l: showWin ? step.l : null, r: step.kind === "done" ? null : step.r }, (idx) => {
        if (step.kind === "done") return step.bestAt && idx >= step.bestAt[0] && idx <= step.bestAt[1] ? "match" : "";
        if (idx === step.r) return "current";
        if (showWin && idx >= step.l && idx <= step.r) return "seen";
        return "";
      });
      vizWindowRow(stage, "s", cells, showWin ? { l: step.l, r: step.r, cls: step.kind === "valid" ? "match" : step.kind === "broke" ? "fail" : "" } : null);
      const need = {};
      for (const c of t) need[c] = (need[c] || 0) + 1;
      vizChipRow(
        stage,
        `have / need (t = "${t}")`,
        Object.keys(need).sort().map((c) => {
          const h = step.have[c] || 0;
          return { text: `${c}: ${h}/${need[c]}`, cls: h >= need[c] ? "new" : "fail" };
        })
      );
      vizChipRow(stage, "coverage", [
        { text: `haveCount = ${step.haveCount} / ${step.needCount}`, cls: step.haveCount === step.needCount ? "new" : "" },
        { text: `smallest = ${step.best === Infinity ? "∞" : step.best}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 8: Monotonic deque over the window (Sliding Window Maximum) ----------
function traceSlidingWindowMax(nums, k) {
  const steps = [];
  const dq = []; // indices, values strictly decreasing left → right
  const out = [];
  const snap = (extra) => ({ dq: [...dq], out: [...out], ...extra });

  for (let r = 0; r < nums.length; r++) {
    while (dq.length && nums[dq[dq.length - 1]] < nums[r]) {
      const dead = dq[dq.length - 1];
      steps.push(snap({ r, l: Math.max(0, r - k + 1), kind: "pop", dead, caption: `<b>nums[${dead}] = ${nums[dead]}</b> is older and smaller than <b>${nums[r]}</b>, so it can never be a window's max again → pop it.` }));
      dq.pop();
    }
    dq.push(r);
    steps.push(snap({ r, l: Math.max(0, r - k + 1), kind: "push", caption: `Push index <b>${r}</b> (value ${nums[r]}). The deque stays decreasing, so the front is always the largest live candidate.` }));

    if (dq[0] <= r - k) {
      const expired = dq[0];
      dq.shift();
      steps.push(snap({ r, l: r - k + 1, kind: "expire", expired, caption: `Index <b>${expired}</b> has fallen out of the window → <b>popleft</b>. This is the only reason the front is ever removed.` }));
    }
    if (r >= k - 1) {
      out.push(nums[dq[0]]);
      steps.push(snap({ r, l: r - k + 1, kind: "emit", caption: `Window <b>[${nums.slice(r - k + 1, r + 1).join(", ")}]</b> → the max is the deque's front, <b>nums[${dq[0]}] = ${nums[dq[0]]}</b>. Read in O(1), with no scan of ${k} elements.` }));
    }
  }
  steps.push(snap({ r: nums.length - 1, l: nums.length - k, kind: "done", caption: `Maxima <b>[${out.join(", ")}]</b>. Every index is pushed once and popped once → O(n) time, O(k) space.` }));
  return steps;
}

function mountSlidingWindowMax() {
  const el = document.getElementById("viz-monotonic-window");
  if (!el) return;
  const nums = [5, 3, 1, 2, 4];
  const k = 3;
  const steps = traceSlidingWindowMax(nums, k);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const complete = step.r >= k - 1;
      const cells = windowCells(nums, { r: step.kind === "done" ? null : step.r }, (idx) => {
        if (idx === step.dead || idx === step.expired) return "discard";
        if (step.kind === "emit" && idx === step.dq[0]) return "match";
        if (idx === step.r && step.kind !== "done") return "current";
        if (complete && idx >= step.l && idx <= step.r) return "seen";
        return "";
      });
      vizWindowRow(stage, `nums (k = ${k})`, cells, complete ? { l: step.l, r: step.r, cls: step.kind === "emit" ? "match" : "" } : null);
      vizChipRow(
        stage,
        "deque (index: value, decreasing)",
        step.dq.length ? step.dq.map((i, pos) => ({ text: `${i}: ${nums[i]}`, cls: pos === 0 ? "new" : "" })) : [{ text: "empty", cls: "" }]
      );
      vizChipRow(stage, "output", step.out.length ? step.out.map((v) => ({ text: v, cls: "new" })) : [{ text: "none yet", cls: "" }]);
    },
  });
}

document.addEventListener("DOMContentLoaded", () => {
  mountBestTimeToBuy();
  mountFixedWindow();
  mountLongestUnique();
  mountCharReplacement();
  mountCountMatching();
  mountMinSizeSubarray();
  mountMinWindowSubstring();
  mountSlidingWindowMax();
  Progress.bindCheckboxes();
});
