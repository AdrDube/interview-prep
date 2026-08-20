// Every trace* function below actually runs the real algorithm on a fixed
// sample input and records a snapshot at each meaningful step, so the
// step player is scrubbing through a genuine execution trace, not a scripted
// animation.

// ---------- Pattern 1: Hashing for O(1) lookup (Contains Duplicate) ----------
function traceContainsDuplicate(nums) {
  const steps = [];
  const seen = new Set();
  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    if (seen.has(num)) {
      steps.push({
        i,
        seenSnapshot: [...seen],
        match: true,
        caption: `<b>nums[${i}] = ${num}</b> is already in the seen set → duplicate found, return <b>True</b>.`,
      });
      break;
    }
    seen.add(num);
    steps.push({
      i,
      seenSnapshot: [...seen],
      match: false,
      caption: `<b>nums[${i}] = ${num}</b> not seen yet → add it to the hash set. Lookup and insert are both O(1).`,
    });
  }
  return steps;
}

function mountContainsDuplicate() {
  const el = document.getElementById("viz-hashing-lookup");
  if (!el) return;
  const nums = [1, 2, 3, 2, 5];
  const steps = traceContainsDuplicate(nums);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const row = vizRow(stage, "nums");
      nums.forEach((v, idx) => {
        let cls = "";
        if (idx === step.i) cls = step.match ? "match" : "current";
        else if (idx < step.i) cls = "seen";
        row.appendChild(vizBox(v, cls));
      });
      vizChipRow(
        stage,
        "hash set (seen so far)",
        step.seenSnapshot.map((v) => ({ text: v, cls: "new" }))
      );
    },
  });
}

// ---------- Pattern 2: Frequency counting (Valid Anagram) ----------
function traceValidAnagram(s, t) {
  const steps = [];
  const counts = {};
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    counts[c] = (counts[c] || 0) + 1;
    steps.push({
      phase: "build",
      char: c,
      counts: { ...counts },
      caption: `Counting <b>s</b>: seen '${c}' → count['${c}'] = ${counts[c]}.`,
    });
  }
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    counts[c] = (counts[c] || 0) - 1;
    const failed = counts[c] < 0;
    steps.push({
      phase: "check",
      char: c,
      counts: { ...counts },
      fail: failed,
      caption: failed
        ? `Checking <b>t</b>: '${c}' pushes count negative → not an anagram.`
        : `Checking <b>t</b>: '${c}' decrements count['${c}'] to ${counts[c]}.`,
    });
    if (failed) break;
  }
  const allZero = Object.values(counts).every((v) => v === 0);
  if (allZero) {
    steps.push({ phase: "done", counts: { ...counts }, caption: "Every count is back to 0 → <b>s</b> and <b>t</b> are anagrams." });
  }
  return steps;
}

function mountValidAnagram() {
  const el = document.getElementById("viz-freq-counting");
  if (!el) return;
  const s = "anagram";
  const t = "nagaram";
  const steps = traceValidAnagram(s, t);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const src = vizRow(stage, step.phase === "build" ? "s (building)" : "s");
      s.split("").forEach((c, idx) => {
        const active = step.phase === "build" && idx === Object.keys(step.counts).length - 1;
        src.appendChild(vizBox(c, active ? "current" : "seen"));
      });
      const tgt = vizRow(stage, step.phase !== "build" ? "t (checking)" : "t");
      t.split("").forEach((c, idx) => {
        const cls = step.phase === "check" && c === step.char ? (step.fail ? "discard" : "current") : step.phase === "check" ? "seen" : "";
        tgt.appendChild(vizBox(c, cls));
      });
      const chips = Object.entries(step.counts).map(([k, v]) => ({
        text: `${k}:${v}`,
        cls: k === step.char ? (step.fail ? "fail" : "new") : "",
      }));
      vizChipRow(stage, "character counts", chips);
    },
  });
}

// ---------- Pattern 3: Bucket sort (Top K Frequent Elements) ----------
function traceTopKFrequent(nums, k) {
  const steps = [];
  const count = {};
  for (const n of nums) count[n] = (count[n] || 0) + 1;

  const buckets = Array.from({ length: nums.length + 1 }, () => []);
  for (const [numStr, freq] of Object.entries(count)) {
    buckets[freq].push(Number(numStr));
    steps.push({
      phase: "bucket",
      buckets: buckets.map((b) => [...b]),
      caption: `count[${numStr}] = ${freq} → place ${numStr} into bucket[${freq}].`,
    });
  }

  const result = [];
  for (let freq = buckets.length - 1; freq >= 1 && result.length < k; freq--) {
    for (const num of buckets[freq]) {
      result.push(num);
      steps.push({
        phase: "collect",
        buckets: buckets.map((b) => [...b]),
        collectedFreq: freq,
        result: [...result],
        caption: `Scanning bucket[${freq}] (highest remaining frequency) → collect ${num}. Result so far: [${result.join(", ")}].`,
      });
      if (result.length === k) break;
    }
  }
  return steps;
}

function mountTopKFrequent() {
  const el = document.getElementById("viz-bucket-sort");
  if (!el) return;
  const nums = [1, 1, 1, 2, 2, 3];
  const k = 2;
  const steps = traceTopKFrequent(nums, k);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const cols = step.buckets
        .map((items, freq) => ({ freq, items }))
        .filter((b) => b.freq > 0)
        .reverse()
        .map((b) => ({
          label: `f=${b.freq}`,
          items: b.items.map((n) => ({
            text: n,
            collected: step.phase === "collect" && step.result && step.result.includes(n) && b.freq <= (step.collectedFreq ?? 0),
          })),
        }));
      vizBuckets(stage, `buckets (index = frequency, k = ${k})`, cols);
      if (step.result) {
        vizChipRow(stage, "result", step.result.map((v) => ({ text: v, cls: "new" })));
      }
    },
  });
}

// ---------- Pattern 4: Prefix/suffix products (Product of Array Except Self) ----------
function traceProductExceptSelf(nums) {
  const n = nums.length;
  const res = new Array(n).fill(1);
  const steps = [];

  let prefix = 1;
  for (let i = 0; i < n; i++) {
    res[i] = prefix;
    steps.push({
      phase: "prefix",
      i,
      res: [...res],
      scalar: prefix,
      caption: `Forward pass: res[${i}] = running prefix product = ${prefix}. Then multiply prefix by nums[${i}] = ${nums[i]}.`,
    });
    prefix *= nums[i];
  }

  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    res[i] *= suffix;
    steps.push({
      phase: "suffix",
      i,
      res: [...res],
      scalar: suffix,
      caption: `Backward pass: res[${i}] *= running suffix product (${suffix}) → ${res[i]}. Then multiply suffix by nums[${i}] = ${nums[i]}.`,
    });
    suffix *= nums[i];
  }
  return steps;
}

function mountProductExceptSelf() {
  const el = document.getElementById("viz-prefix-suffix");
  if (!el) return;
  const nums = [1, 2, 3, 4];
  const steps = traceProductExceptSelf(nums);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const numsRow = vizRow(stage, "nums");
      nums.forEach((v, idx) => numsRow.appendChild(vizBox(v, idx === step.i ? "current" : "")));

      const resRow = vizRow(stage, "res");
      step.res.forEach((v, idx) => resRow.appendChild(vizBox(v, idx === step.i ? "current" : "seen")));

      vizChipRow(stage, step.phase === "prefix" ? "running prefix" : "running suffix", [
        { text: step.scalar, cls: "new" },
      ]);
    },
  });
}

// ---------- Pattern 5: Grouping by canonical key (Group Anagrams) ----------
function traceGroupAnagrams(strs) {
  const steps = [];
  const groups = {};
  for (const s of strs) {
    const key = s.split("").sort().join("");
    const isNewGroup = !(key in groups);
    if (isNewGroup) groups[key] = [];
    groups[key].push(s);
    steps.push({
      word: s,
      key,
      isNewGroup,
      groups: Object.entries(groups).map(([k, v]) => ({ key: k, items: [...v] })),
      caption: isNewGroup
        ? `"${s}" sorted → key "${key}" not seen before → start a new group.`
        : `"${s}" sorted → key "${key}" already has a group → append to it.`,
    });
  }
  return steps;
}

function mountGroupAnagrams() {
  const el = document.getElementById("viz-grouping-key");
  if (!el) return;
  const strs = ["eat", "tea", "tan", "ate", "nat", "bat"];
  const steps = traceGroupAnagrams(strs);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const wordRow = vizRow(stage, "strs");
      strs.forEach((w) => wordRow.appendChild(vizBox(w, w === step.word ? "current" : "")));

      const cols = step.groups.map((g) => ({
        label: `"${g.key}"`,
        items: g.items.map((w) => ({ text: w, collected: w === step.word })),
      }));
      vizBuckets(stage, "groups (keyed by sorted string)", cols);
    },
  });
}

// ---------- Pattern 6: Hash-set streak detection (Longest Consecutive Sequence) ----------
function traceLongestConsecutive(nums) {
  const steps = [];
  const numSet = new Set(nums);
  let longest = 0;
  for (const n of numSet) {
    if (numSet.has(n - 1)) {
      steps.push({
        n,
        isStart: false,
        chain: [],
        longest,
        caption: `${n}: ${n - 1} is in the set → ${n} is not the start of a streak, skip.`,
      });
      continue;
    }
    const chain = [n];
    while (numSet.has(n + chain.length)) chain.push(n + chain.length);
    longest = Math.max(longest, chain.length);
    steps.push({
      n,
      isStart: true,
      chain: [...chain],
      longest,
      caption: `${n}: ${n - 1} is not in the set → start of a streak. Walk forward: [${chain.join(", ")}] → length ${chain.length}.`,
    });
  }
  return steps;
}

function mountLongestConsecutive() {
  const el = document.getElementById("viz-streak-detection");
  if (!el) return;
  const nums = [100, 4, 200, 1, 3, 2];
  const steps = traceLongestConsecutive(nums);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const setRow = vizRow(stage, "hash set");
      [...new Set(nums)].forEach((v) => {
        let cls = "";
        if (v === step.n) cls = step.isStart ? "current" : "discard";
        else if (step.chain.includes(v)) cls = "match";
        setRow.appendChild(vizBox(v, cls));
      });
      if (step.chain.length) {
        const chainRow = vizRow(stage, "streak");
        step.chain.forEach((v) => chainRow.appendChild(vizBox(v, "match")));
      }
      vizChipRow(stage, "longest so far", [{ text: step.longest, cls: "new" }]);
    },
  });
}

// ---------- Pattern 7: Custom string encoding (Encode and Decode Strings) ----------
function traceEncodeDecode(strs) {
  const steps = [];
  let encoded = "";
  strs.forEach((s, idx) => {
    encoded += `${s.length}#${s}`;
    steps.push({
      phase: "encode",
      wordIndex: idx,
      encoded,
      caption: `Encode "${s}" as <b>${s.length}#${s}</b> and append → encoded so far: <span class="mono">${encoded}</span>`,
    });
  });

  const decoded = [];
  let i = 0;
  while (i < encoded.length) {
    const hashIdx = encoded.indexOf("#", i);
    const length = Number(encoded.slice(i, hashIdx));
    const word = encoded.slice(hashIdx + 1, hashIdx + 1 + length);
    decoded.push(word);
    steps.push({
      phase: "decode",
      from: i,
      to: hashIdx + 1 + length,
      encoded,
      decoded: [...decoded],
      caption: `Read length "<b>${length}</b>" before the '#', then take the next ${length} chars → "<b>${word}</b>".`,
    });
    i = hashIdx + 1 + length;
  }
  return steps;
}

function mountEncodeDecode() {
  const el = document.getElementById("viz-string-encoding");
  if (!el) return;
  const strs = ["neet", "code", "love", "you"];
  const steps = traceEncodeDecode(strs);

  createStepPlayer(el, {
    steps,
    stepLabel: (s) => s.caption,
    render(stage, step) {
      clearStage(stage);
      const wordRow = vizRow(stage, "strs");
      strs.forEach((w, idx) =>
        wordRow.appendChild(vizBox(w, step.phase === "encode" && idx === step.wordIndex ? "current" : ""))
      );

      let display = step.encoded;
      if (step.phase === "decode") {
        display = step.encoded.slice(0, step.from) + "<mark style=\"background:var(--box-current);color:#06131f;border-radius:3px;\">" + step.encoded.slice(step.from, step.to) + "</mark>" + step.encoded.slice(step.to);
      }
      vizText(stage, "encoded string", display || "&nbsp;");

      if (step.decoded) {
        vizChipRow(stage, "decoded so far", step.decoded.map((w) => ({ text: w, cls: "new" })));
      }
    },
  });
}

document.addEventListener("DOMContentLoaded", () => {
  mountContainsDuplicate();
  mountValidAnagram();
  mountTopKFrequent();
  mountProductExceptSelf();
  mountGroupAnagrams();
  mountLongestConsecutive();
  mountEncodeDecode();

  Progress.bindCheckboxes();
});
