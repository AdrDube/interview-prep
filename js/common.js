// ===== Theme =====
const Theme = {
  key: "ip-theme",
  init() {
    const saved = localStorage.getItem(this.key) || "dark";
    document.documentElement.setAttribute("data-theme", saved);
    document.addEventListener("DOMContentLoaded", () => this.bindToggle());
  },
  bindToggle() {
    const btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;
    this.updateLabel(btn);
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(this.key, next);
      this.updateLabel(btn);
    });
  },
  updateLabel(btn) {
    const current = document.documentElement.getAttribute("data-theme");
    btn.textContent = current === "dark" ? "☀️ Light" : "🌙 Dark";
  },
};
Theme.init();

// ===== Progress tracking (per-pattern checkboxes -> localStorage) =====
const Progress = {
  storageKey: "ip-progress",
  read() {
    try {
      return JSON.parse(localStorage.getItem(this.storageKey)) || {};
    } catch {
      return {};
    }
  },
  write(data) {
    localStorage.setItem(this.storageKey, JSON.stringify(data));
  },
  isDone(id) {
    return !!this.read()[id];
  },
  setDone(id, done) {
    const data = this.read();
    if (done) data[id] = true;
    else delete data[id];
    this.write(data);
  },
  // Wires up every [data-progress-id] checkbox on the page to localStorage,
  // and fires onChange(categoryKey) whenever a checkbox in that category flips.
  bindCheckboxes(onChange) {
    document.querySelectorAll("[data-progress-id]").forEach((box) => {
      const id = box.getAttribute("data-progress-id");
      box.checked = this.isDone(id);
      box.addEventListener("change", () => {
        this.setDone(id, box.checked);
        if (onChange) onChange(id);
      });
    });
  },
  // Returns {done, total} for every data-progress-id starting with prefix (a category key).
  countFor(prefix, allIds) {
    const data = this.read();
    const ids = allIds.filter((id) => id.startsWith(prefix));
    const done = ids.filter((id) => data[id]).length;
    return { done, total: ids.length };
  },
};

// ===== Step player widget =====
// Drives an array of arbitrary "step" objects with a range slider + play/pause,
// calling render(step, index, steps) whenever the visible step changes.
function createStepPlayer(container, { steps, render, stepLabel }) {
  const wrap = document.createElement("div");
  wrap.className = "viz";

  const stage = document.createElement("div");
  stage.className = "viz-stage";
  wrap.appendChild(stage);

  const caption = document.createElement("div");
  caption.className = "viz-caption";
  wrap.appendChild(caption);

  const controls = document.createElement("div");
  controls.className = "viz-controls";

  const playBtn = document.createElement("button");
  playBtn.className = "viz-btn";
  playBtn.type = "button";
  playBtn.textContent = "▶ Play";

  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = String(Math.max(steps.length - 1, 0));
  slider.value = "0";
  slider.step = "1";

  const count = document.createElement("div");
  count.className = "viz-step-count";

  controls.appendChild(playBtn);
  controls.appendChild(slider);
  controls.appendChild(count);
  wrap.appendChild(controls);

  container.appendChild(wrap);

  let playTimer = null;

  function renderAt(i) {
    const step = steps[i];
    render(stage, step, i, steps);
    caption.innerHTML = stepLabel ? stepLabel(step, i, steps) : step?.caption || "";
    count.textContent = `${i + 1} / ${steps.length}`;
    slider.value = String(i);
  }

  function stopPlaying() {
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
      playBtn.textContent = "▶ Play";
    }
  }

  slider.addEventListener("input", () => {
    stopPlaying();
    renderAt(Number(slider.value));
  });

  playBtn.addEventListener("click", () => {
    if (playTimer) {
      stopPlaying();
      return;
    }
    playBtn.textContent = "⏸ Pause";
    playTimer = setInterval(() => {
      const next = Number(slider.value) + 1;
      if (next >= steps.length) {
        stopPlaying();
        return;
      }
      slider.value = String(next);
      renderAt(next);
    }, 900);
  });

  renderAt(0);

  return { renderAt, stage };
}

// ===== Small render helpers shared across pattern visualizations =====
function vizRow(stage, label) {
  const row = document.createElement("div");
  row.className = "viz-row";
  if (label) {
    const l = document.createElement("div");
    l.className = "viz-row-label";
    l.textContent = label;
    row.appendChild(l);
  }
  stage.appendChild(row);
  return row;
}

function vizBox(value, stateClass) {
  const box = document.createElement("div");
  box.className = "viz-box" + (stateClass ? ` ${stateClass}` : "");
  box.textContent = value;
  return box;
}

function clearStage(stage) {
  stage.innerHTML = "";
}

// A row of small labeled chips, e.g. a hash-set/counter's contents.
// chips: [{ text, cls }]
function vizChipRow(stage, label, chips) {
  const wrap = document.createElement("div");
  if (label) {
    const l = document.createElement("div");
    l.className = "viz-panel-title";
    l.textContent = label;
    wrap.appendChild(l);
  }
  const row = document.createElement("div");
  row.className = "viz-chip-row";
  chips.forEach(({ text, cls }) => {
    const chip = document.createElement("div");
    chip.className = "viz-chip" + (cls ? ` ${cls}` : "");
    chip.textContent = text;
    row.appendChild(chip);
  });
  wrap.appendChild(row);
  stage.appendChild(wrap);
  return wrap;
}

// A single row showing monospace text that grows/changes across steps.
function vizText(stage, label, text) {
  const wrap = document.createElement("div");
  if (label) {
    const l = document.createElement("div");
    l.className = "viz-panel-title";
    l.textContent = label;
    wrap.appendChild(l);
  }
  const box = document.createElement("div");
  box.className = "viz-caption mono";
  box.style.minHeight = "auto";
  box.style.margin = "0";
  box.innerHTML = text || "&nbsp;";
  wrap.appendChild(box);
  stage.appendChild(wrap);
  return wrap;
}

// Vertical buckets keyed by an arbitrary label (frequency or a grouping key).
// buckets: [{ label, items: [{ text, collected }] }], ordered left-to-right as given.
function vizBuckets(stage, label, buckets) {
  const wrap = document.createElement("div");
  if (label) {
    const l = document.createElement("div");
    l.className = "viz-panel-title";
    l.textContent = label;
    wrap.appendChild(l);
  }
  const row = document.createElement("div");
  row.className = "viz-buckets";
  buckets.forEach((b) => {
    const col = document.createElement("div");
    col.className = "viz-bucket";
    b.items.forEach((it) => {
      const item = document.createElement("div");
      item.className = "viz-bucket-item" + (it.collected ? " collected" : "");
      item.textContent = it.text;
      col.appendChild(item);
    });
    const lab = document.createElement("div");
    lab.className = "viz-bucket-label";
    lab.textContent = b.label;
    col.appendChild(lab);
    row.appendChild(col);
  });
  wrap.appendChild(row);
  stage.appendChild(wrap);
  return wrap;
}

// A row of boxes with a pointer label underneath each cell — the shape every
// two-pointer / sliding-window trace needs (L·R, slow·fast, read·write).
// cells: [{ text, cls, ptr }]  — cls is any .viz-box state, ptr is a short label.
function vizPointerRow(stage, label, cells) {
  const row = vizRow(stage, label);
  cells.forEach(({ text, cls, ptr }) => {
    const cell = document.createElement("div");
    cell.className = "viz-cell";
    cell.appendChild(vizBox(text, cls));
    const p = document.createElement("div");
    p.className = "viz-ptr";
    p.innerHTML = ptr || "&nbsp;";
    cell.appendChild(p);
    row.appendChild(cell);
  });
  return row;
}

// Vertical bars scaled to the tallest column, with an optional translucent
// "water" block stacked on top and a pointer label underneath.
// bars: [{ value, cls, water, ptr }]
function vizBars(stage, label, bars) {
  const wrap = document.createElement("div");
  if (label) {
    const l = document.createElement("div");
    l.className = "viz-panel-title";
    l.textContent = label;
    wrap.appendChild(l);
  }
  const row = document.createElement("div");
  row.className = "viz-bars";
  const max = Math.max(1, ...bars.map((b) => b.value + (b.water || 0)));
  bars.forEach(({ value, cls, water, ptr }) => {
    const col = document.createElement("div");
    col.className = "viz-bar-col";

    if (water) {
      const w = document.createElement("div");
      w.className = "viz-bar water";
      w.style.height = `${(water / max) * 100}%`;
      w.textContent = water;
      col.appendChild(w);
    }
    const bar = document.createElement("div");
    bar.className = "viz-bar" + (cls ? ` ${cls}` : "");
    bar.style.height = `${(value / max) * 100}%`;
    col.appendChild(bar);

    // The value sits under the bar, not inside it, so a height of 0 can render
    // as literally nothing without losing its label.
    const val = document.createElement("div");
    val.className = "viz-bar-value";
    val.textContent = value;
    col.appendChild(val);

    const p = document.createElement("div");
    p.className = "viz-ptr";
    p.innerHTML = ptr || "&nbsp;";
    col.appendChild(p);
    row.appendChild(col);
  });
  wrap.appendChild(row);
  stage.appendChild(wrap);
  return wrap;
}

// A singly linked list: nodes joined by arrows, pointer labels underneath, and
// an optional note showing the tail linking back into the list (a cycle).
// nodes: [{ text, cls, ptr }], opts: { cycleTo }
function vizLinkedList(stage, label, nodes, opts = {}) {
  const row = vizRow(stage, label);
  nodes.forEach(({ text, cls, ptr }, idx) => {
    if (idx > 0) {
      const arrow = document.createElement("div");
      arrow.className = "viz-arrow";
      arrow.textContent = "→";
      row.appendChild(arrow);
    }
    const cell = document.createElement("div");
    cell.className = "viz-cell";
    cell.appendChild(vizBox(text, cls));
    const p = document.createElement("div");
    p.className = "viz-ptr";
    p.innerHTML = ptr || "&nbsp;";
    cell.appendChild(p);
    row.appendChild(cell);
  });
  if (opts.cycleTo != null) {
    const note = document.createElement("div");
    note.className = "viz-cycle-note";
    note.textContent = `↩ tail.next points back to node ${opts.cycleTo}`;
    row.appendChild(note);
  }
  return row;
}

// A box row with a bracketed band drawn around the current window, plus a
// pointer label under each cell — the shape every sliding-window trace needs.
// The band is a real wrapper element around the in-window cells, so the window
// reads as one object even when its cells carry different state classes.
// cells: [{ text, cls, ptr }], win: { l, r, cls } inclusive; pass null for none.
function vizWindowRow(stage, label, cells, win) {
  const row = vizRow(stage, label);
  const hasWin =
    win && win.l != null && win.r != null && win.r >= win.l && win.l < cells.length;
  let band = null;

  cells.forEach(({ text, cls, ptr }, idx) => {
    if (hasWin && idx === win.l) {
      band = document.createElement("div");
      band.className = "viz-window" + (win.cls ? ` ${win.cls}` : "");
      row.appendChild(band);
    }
    const cell = document.createElement("div");
    cell.className = "viz-cell";
    cell.appendChild(vizBox(text, cls));
    const p = document.createElement("div");
    p.className = "viz-ptr";
    p.innerHTML = ptr || "&nbsp;";
    cell.appendChild(p);
    (band && idx >= win.l && idx <= win.r ? band : row).appendChild(cell);
  });
  return row;
}
