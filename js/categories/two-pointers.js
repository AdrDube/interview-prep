// Every trace* function below actually runs the real algorithm on a fixed
// sample input and records a snapshot at each meaningful step, so the step
// player is scrubbing through a genuine execution trace, not a scripted
// animation.

// ---------- Pattern 1: Converging pointers (Valid Palindrome) ----------
function traceValidPalindrome(s) {
  const steps = [];
  const alnum = (c) => /[a-z0-9]/i.test(c);
  let l = 0;
  let r = s.length - 1;

  while (l < r) {
    if (!alnum(s[l])) {
      steps.push({ l, r, kind: "skip-l", caption: `<b>s[${l}] = '${s[l]}'</b> isn't alphanumeric → skip it, <b>l++</b>. No extra filtered copy of the string needed.` });
      l++;
      continue;
    }
    if (!alnum(s[r])) {
      steps.push({ l, r, kind: "skip-r", caption: `<b>s[${r}] = '${s[r]}'</b> isn't alphanumeric → skip it, <b>r--</b>.` });
      r--;
      continue;
    }
    const a = s[l].toLowerCase();
    const b = s[r].toLowerCase();
    if (a !== b) {
      steps.push({ l, r, kind: "fail", caption: `<b>'${a}' ≠ '${b}'</b> → one mirrored pair disagrees, so return <b>False</b> immediately.` });
      return steps;
    }
    steps.push({ l, r, kind: "match", caption: `<b>'${a}' === '${b}'</b> → this mirrored pair holds. Move both pointers inward.` });
    l++;
    r--;
  }
  steps.push({ l, r, kind: "done", caption: `<b>l ≥ r</b> — the pointers met with every mirrored pair equal → return <b>True</b>. O(1) extra space.` });
  return steps;
}

function mountValidPalindrome() {
  const el = document.getElementById("viz-converging-ends");
  if (!el) return;
  const s = "Ab, ba";
  const steps = traceValidPalindrome(s);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const cells = s.split("").map((c, idx) => {
        let cls = "";
        let ptr = "";
        if (idx < step.l || idx > step.r) cls = "seen";
        if (idx === step.l) {
          ptr = "l";
          cls = step.kind === "fail" ? "discard" : step.kind === "match" ? "match" : "current";
        }
        if (idx === step.r) {
          ptr = ptr ? "l r" : "r";
          cls = step.kind === "fail" ? "discard" : step.kind === "match" ? "match" : "current";
        }
        if (step.kind === "skip-l" && idx === step.l) cls = "discard";
        if (step.kind === "skip-r" && idx === step.r) cls = "discard";
        return { text: c === " " ? "␣" : c, cls, ptr };
      });
      vizPointerRow(stage, "s", cells);
    },
  });
}

// ---------- Pattern 2: Sorted pair sum (Two Sum II) ----------
function traceTwoSumSorted(nums, target) {
  const steps = [];
  let l = 0;
  let r = nums.length - 1;

  while (l < r) {
    const sum = nums[l] + nums[r];
    if (sum === target) {
      steps.push({ l, r, sum, kind: "found", caption: `<b>${nums[l]} + ${nums[r]} = ${sum}</b> = target → answer is the 1-indexed pair <b>[${l + 1}, ${r + 1}]</b>.` });
      return steps;
    }
    if (sum > target) {
      steps.push({ l, r, sum, kind: "high", caption: `<b>${nums[l]} + ${nums[r]} = ${sum}</b> &gt; ${target}. The array is sorted, so every pair using nums[${r}] is at least this big → <b>r--</b>.` });
      r--;
    } else {
      steps.push({ l, r, sum, kind: "low", caption: `<b>${nums[l]} + ${nums[r]} = ${sum}</b> &lt; ${target}. Every pair using nums[${l}] is at most this big → <b>l++</b>.` });
      l++;
    }
  }
  steps.push({ l, r, kind: "none", caption: "Pointers crossed without hitting the target → no such pair exists." });
  return steps;
}

function mountTwoSumSorted() {
  const el = document.getElementById("viz-sorted-pair-sum");
  if (!el) return;
  const nums = [1, 3, 4, 6, 8, 11];
  const target = 10;
  const steps = traceTwoSumSorted(nums, target);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const cells = nums.map((v, idx) => {
        let cls = "";
        let ptr = "";
        if (idx < step.l || idx > step.r) cls = "discard";
        if (idx === step.l) { ptr = "l"; cls = step.kind === "found" ? "match" : "current"; }
        if (idx === step.r) { ptr = ptr ? "l r" : "r"; cls = step.kind === "found" ? "match" : "current"; }
        return { text: v, cls, ptr };
      });
      vizPointerRow(stage, "numbers", cells);
      vizChipRow(stage, `target = ${target}`, [
        { text: `sum = ${step.sum ?? "—"}`, cls: step.kind === "found" ? "new" : step.kind === "high" ? "fail" : "" },
      ]);
    },
  });
}

// ---------- Pattern 3: k-sum reduction (3Sum) ----------
function trace3Sum(input) {
  const steps = [];
  const nums = [...input].sort((a, b) => a - b);
  const found = [];

  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1]) {
      steps.push({ i, l: null, r: null, found: [...found], kind: "dup-i", caption: `<b>nums[${i}] = ${nums[i]}</b> repeats the previous anchor → skip it, or the same triplet gets emitted twice.` });
      continue;
    }
    let l = i + 1;
    let r = nums.length - 1;
    steps.push({ i, l, r, found: [...found], kind: "anchor", caption: `Fix the anchor <b>nums[${i}] = ${nums[i]}</b>. The rest reduces to two-sum on a sorted array for target <b>${-nums[i]}</b>.` });

    while (l < r) {
      const sum = nums[i] + nums[l] + nums[r];
      if (sum === 0) {
        found.push([nums[i], nums[l], nums[r]]);
        steps.push({ i, l, r, sum, found: [...found], kind: "hit", caption: `<b>${nums[i]} + ${nums[l]} + ${nums[r]} = 0</b> → record the triplet, then move <b>both</b> pointers past their duplicates.` });
        l++;
        r--;
        while (l < r && nums[l] === nums[l - 1]) l++;
      } else if (sum < 0) {
        steps.push({ i, l, r, sum, found: [...found], kind: "low", caption: `Sum <b>${sum}</b> &lt; 0 → need a bigger value, <b>l++</b>.` });
        l++;
      } else {
        steps.push({ i, l, r, sum, found: [...found], kind: "high", caption: `Sum <b>${sum}</b> &gt; 0 → need a smaller value, <b>r--</b>.` });
        r--;
      }
    }
  }
  steps.push({ i: null, l: null, r: null, found: [...found], kind: "done", caption: `Every anchor exhausted → <b>${found.length}</b> unique triplets. O(n²) total: one sort plus a linear scan per anchor.` });
  return steps;
}

function mount3Sum() {
  const el = document.getElementById("viz-ksum-reduction");
  if (!el) return;
  const input = [-1, 0, 1, 2, -1, -4];
  const sorted = [...input].sort((a, b) => a - b);
  const steps = trace3Sum(input);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const cells = sorted.map((v, idx) => {
        let cls = "";
        let ptr = "";
        if (idx === step.i) { ptr = "i"; cls = step.kind === "dup-i" ? "discard" : "seen"; }
        if (idx === step.l) { ptr = ptr ? `${ptr} l` : "l"; cls = step.kind === "hit" ? "match" : "current"; }
        if (idx === step.r) { ptr = ptr ? `${ptr} r` : "r"; cls = step.kind === "hit" ? "match" : "current"; }
        return { text: v, cls, ptr };
      });
      vizPointerRow(stage, "sorted", cells);
      vizChipRow(
        stage,
        "triplets found",
        step.found.length
          ? step.found.map((t) => ({ text: `[${t.join(", ")}]`, cls: "new" }))
          : [{ text: "none yet", cls: "" }]
      );
    },
  });
}

// ---------- Pattern 4: Greedy shrink on the limiting side (Container With Most Water) ----------
function traceMaxArea(heights) {
  const steps = [];
  let l = 0;
  let r = heights.length - 1;
  let best = 0;

  while (l < r) {
    const h = Math.min(heights[l], heights[r]);
    const area = h * (r - l);
    const improved = area > best;
    best = Math.max(best, area);
    const movingLeft = heights[l] < heights[r];
    steps.push({
      l,
      r,
      h,
      area,
      best,
      improved,
      caption: `Width <b>${r - l}</b> × height <b>min(${heights[l]}, ${heights[r]}) = ${h}</b> → area <b>${area}</b>${improved ? " — new best" : ""}. The shorter wall (index <b>${movingLeft ? l : r}</b>) caps this pair, and every narrower pair with it is worse → move it in.`,
    });
    if (movingLeft) l++;
    else r--;
  }
  steps.push({ l, r, best, done: true, caption: `Pointers met — max area is <b>${best}</b> in a single O(n) pass instead of O(n²) pairs.` });
  return steps;
}

function mountMaxArea() {
  const el = document.getElementById("viz-greedy-shrink");
  if (!el) return;
  const heights = [1, 8, 6, 2, 5, 4];
  const steps = traceMaxArea(heights);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const bars = heights.map((v, idx) => {
        let cls = "";
        let ptr = "";
        let water = 0;
        if (idx === step.l) { ptr = "l"; cls = "current"; }
        if (idx === step.r) { ptr = ptr ? "l r" : "r"; cls = "current"; }
        if (!step.done && idx > step.l && idx < step.r) water = Math.max(0, step.h - v);
        return { value: v, cls, ptr, water };
      });
      vizBars(stage, "heights (water shown between the walls)", bars);
      vizChipRow(stage, "area", [
        { text: `this pair = ${step.area ?? "—"}`, cls: step.improved ? "new" : "" },
        { text: `best = ${step.best}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 5: Running boundary maxima (Trapping Rain Water) ----------
function traceTrappingRainWater(heights) {
  const steps = [];
  const water = new Array(heights.length).fill(0);
  let l = 0;
  let r = heights.length - 1;
  let leftMax = heights[l];
  let rightMax = heights[r];
  let total = 0;

  steps.push({ l, r, leftMax, rightMax, total, water: [...water], caption: `Start with <b>leftMax = ${leftMax}</b>, <b>rightMax = ${rightMax}</b>. Water above a column depends only on the max wall on each side.` });

  while (l < r) {
    // The captions must quote the maxima as they were *at the decision*, not
    // after the move updates them — otherwise a step reads "5 < 5".
    const wasLeft = leftMax;
    const wasRight = rightMax;
    if (leftMax < rightMax) {
      l++;
      leftMax = Math.max(leftMax, heights[l]);
      const add = leftMax - heights[l];
      total += add;
      water[l] = add;
      steps.push({ l, r, leftMax, rightMax, total, water: [...water], side: "l", caption: `<b>leftMax (${wasLeft}) &lt; rightMax (${wasRight})</b> → the left side is the binding constraint, so move <b>l</b> in. Column ${l} (height ${heights[l]}) traps <b>${add}</b>; total <b>${total}</b>.` });
    } else {
      r--;
      rightMax = Math.max(rightMax, heights[r]);
      const add = rightMax - heights[r];
      total += add;
      water[r] = add;
      steps.push({ l, r, leftMax, rightMax, total, water: [...water], side: "r", caption: `<b>rightMax (${wasRight}) ≤ leftMax (${wasLeft})</b> → the right side binds, so move <b>r</b> in. Column ${r} (height ${heights[r]}) traps <b>${add}</b>; total <b>${total}</b>.` });
    }
  }
  steps.push({ l, r, leftMax, rightMax, total, water: [...water], done: true, caption: `Pointers met — <b>${total}</b> units trapped, with no prefix/suffix max arrays: O(1) space.` });
  return steps;
}

function mountTrappingRainWater() {
  const el = document.getElementById("viz-boundary-maxima");
  if (!el) return;
  const heights = [4, 2, 0, 3, 2, 5];
  const steps = traceTrappingRainWater(heights);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const bars = heights.map((v, idx) => {
        let cls = "";
        let ptr = "";
        if (idx === step.l) { ptr = "l"; cls = step.side === "l" ? "current" : "seen"; }
        if (idx === step.r) { ptr = ptr ? "l r" : "r"; cls = step.side === "r" ? "current" : "seen"; }
        return { value: v, cls, ptr, water: step.water[idx] };
      });
      vizBars(stage, "heights + trapped water", bars);
      vizChipRow(stage, "state", [
        { text: `leftMax = ${step.leftMax}`, cls: step.side === "l" ? "new" : "" },
        { text: `rightMax = ${step.rightMax}`, cls: step.side === "r" ? "new" : "" },
        { text: `total = ${step.total}`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 6: Fast & slow pointers (Linked List Cycle) ----------
// The list is modelled as values + a next() function so the cycle is real:
// node 5's next is node 2, exactly like a `tail.next = node2` in memory.
function traceFastSlow(values, cycleTo) {
  const steps = [];
  const next = (i) => (i === values.length - 1 ? cycleTo : i + 1);
  let slow = 0;
  let fast = 0;

  steps.push({ slow, fast, caption: `Both pointers start at the head. <b>slow</b> takes 1 step per turn, <b>fast</b> takes 2 — so the gap between them grows by exactly 1 each turn.` });

  while (true) {
    if (fast === null || next(fast) === null) {
      steps.push({ slow, fast, done: true, caption: "fast ran off the end → no cycle." });
      return steps;
    }
    slow = next(slow);
    fast = next(next(fast));
    if (slow === fast) {
      steps.push({ slow, fast, meet: true, caption: `<b>slow and fast are both at node ${slow}</b> → they met, so the list has a cycle. Reset one pointer to the head and step both by 1 to find the entrance.` });
      return steps;
    }
    steps.push({ slow, fast, caption: `slow → node <b>${slow}</b>, fast → node <b>${fast}</b>. Inside a cycle of length L the gap closes by 1 each turn, so a meeting is guaranteed in ≤ L turns.` });
  }
}

function mountFastSlow() {
  const el = document.getElementById("viz-fast-slow");
  if (!el) return;
  const values = [3, 2, 0, -4, 7, 9];
  const cycleTo = 2;
  const steps = traceFastSlow(values, cycleTo);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const nodes = values.map((v, idx) => {
        let cls = "";
        let ptr = "";
        if (idx === step.slow) { ptr = "slow"; cls = step.meet ? "match" : "current"; }
        if (idx === step.fast) { ptr = ptr ? "slow+fast" : "fast"; cls = step.meet ? "match" : "seen"; }
        return { text: v, cls, ptr };
      });
      vizLinkedList(stage, "list", nodes, { cycleTo });
    },
  });
}

// ---------- Pattern 7: Read/write compaction in place (Move Zeroes) ----------
function traceMoveZeroes(input) {
  const steps = [];
  const nums = [...input];
  let write = 0;

  for (let read = 0; read < nums.length; read++) {
    if (nums[read] !== 0) {
      const swapped = write !== read;
      const slot = write;
      [nums[write], nums[read]] = [nums[read], nums[write]];
      write++;
      // `write` is snapshotted *after* the increment so it always means "next
      // free slot" — the same thing the invariant nums[0:write] claims.
      steps.push({ read, write, slot, nums: [...nums], kind: swapped ? "swap" : "keep", caption: swapped
        ? `<b>nums[${read}] = ${nums[slot]}</b> is non-zero → swap it down into slot <b>${slot}</b>, then <b>write++</b>.`
        : `<b>nums[${read}] = ${nums[slot]}</b> is non-zero and read === write → nothing moves, just <b>write++</b>.` });
    } else {
      steps.push({ read, write, slot: null, nums: [...nums], kind: "skip", caption: `<b>nums[${read}] = 0</b> → the read pointer advances alone. The write pointer stays put, marking where the next kept value lands.` });
    }
  }
  steps.push({ read: nums.length, write, slot: null, nums: [...nums], done: true, caption: `Read pointer finished — everything left of <b>write = ${write}</b> is the kept prefix, everything from there on is zeros. One pass, O(1) space.` });
  return steps;
}

function mountMoveZeroes() {
  const el = document.getElementById("viz-read-write");
  if (!el) return;
  const input = [0, 1, 0, 3, 12];
  const steps = traceMoveZeroes(input);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const cells = step.nums.map((v, idx) => {
        let cls = idx < step.write ? "seen" : "";
        let ptr = "";
        if (idx === step.slot) cls = "match";
        if (idx === step.write) { ptr = "w"; cls = "current"; }
        if (idx === step.read) { ptr = ptr ? "w r" : "r"; cls = step.kind === "skip" ? "discard" : cls || "current"; }
        if (step.done) { cls = idx < step.write ? "match" : "discard"; }
        return { text: v, cls, ptr };
      });
      vizPointerRow(stage, "nums", cells);
      vizChipRow(stage, "invariant", [
        { text: `nums[0:${step.write}] = non-zeros, in order`, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 8: One pointer per sequence (Merge Sorted Array, filled backwards) ----------
function traceMergeSortedArray(a, m, b, n) {
  const steps = [];
  const nums1 = [...a];
  let i = m - 1;
  let j = n - 1;
  let k = m + n - 1;

  steps.push({ i, j, k, nums1: [...nums1], caption: `Filling <b>backwards</b> from index ${k} is the trick: the tail of nums1 is free space, so nothing that still needs reading ever gets overwritten.` });

  while (j >= 0) {
    if (i >= 0 && nums1[i] > b[j]) {
      nums1[k] = nums1[i];
      steps.push({ i, j, k, from: "a", nums1: [...nums1], caption: `<b>nums1[${i}] = ${nums1[i]}</b> &gt; <b>nums2[${j}] = ${b[j]}</b> → the larger one takes slot ${k}. <b>i--</b>.` });
      i--;
    } else {
      nums1[k] = b[j];
      steps.push({ i, j, k, from: "b", nums1: [...nums1], caption: `<b>nums2[${j}] = ${b[j]}</b> is the larger remaining value → it takes slot ${k}. <b>j--</b>.` });
      j--;
    }
    k--;
  }
  steps.push({ i, j, k, nums1: [...nums1], done: true, caption: `<b>j &lt; 0</b> → every nums2 value is placed, and anything still in nums1[0:${i + 1}] is already sorted and already in position. Done in O(m+n) with no extra array.` });
  return steps;
}

function mountMergeSortedArray() {
  const el = document.getElementById("viz-two-sequences");
  if (!el) return;
  const a = [1, 4, 7, 0, 0];
  const m = 3;
  const b = [2, 6];
  const n = 2;
  const steps = traceMergeSortedArray(a, m, b, n);

  createStepPlayer(el, {
    steps,
    stepLabel: (st) => st.caption,
    render(stage, step) {
      clearStage(stage);
      const cells = step.nums1.map((v, idx) => {
        let cls = idx > step.k ? "match" : idx < m ? "" : "ghost";
        let ptr = "";
        if (idx === step.k && !step.done) { ptr = "k"; cls = "current"; }
        if (idx === step.i && step.i >= 0) { ptr = ptr ? `${ptr} i` : "i"; cls = step.from === "a" ? "seen" : cls; }
        return { text: v, cls, ptr };
      });
      vizPointerRow(stage, "nums1", cells);
      const bCells = b.map((v, idx) => {
        const used = idx > step.j;
        return { text: v, cls: used ? "seen" : idx === step.j ? "current" : "", ptr: idx === step.j ? "j" : "" };
      });
      vizPointerRow(stage, "nums2", bCells);
    },
  });
}

document.addEventListener("DOMContentLoaded", () => {
  mountValidPalindrome();
  mountTwoSumSorted();
  mount3Sum();
  mountMaxArea();
  mountTrappingRainWater();
  mountFastSlow();
  mountMoveZeroes();
  mountMergeSortedArray();
  Progress.bindCheckboxes();
});
