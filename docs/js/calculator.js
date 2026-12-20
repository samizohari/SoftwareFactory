export const HISTORY_KEY = "software-factory.calculator.history";
export const MAX_HISTORY = 50;

export function calculate(a, b, operator) {
  switch (operator) {
    case "+": return a + b;
    case "−": return a - b;
    case "×": return a * b;
    case "÷": return b === 0 ? null : a / b;
    default: return b;
  }
}

export function format(value) {
  if (value === null || !Number.isFinite(value)) return "Error";
  return String(Number(value.toPrecision(11)));
}

export function readHistory(storage) {
  try {
    const value = storage.getItem(HISTORY_KEY);
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(item =>
      item && typeof item.id === "string" &&
      typeof item.expression === "string" &&
      typeof item.result === "string" &&
      typeof item.createdAt === "string"
    ) : [];
  } catch {
    return [];
  }
}

export function writeHistory(storage, history) {
  try {
    storage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
    return true;
  } catch {
    return false;
  }
}

export function addHistory(storage, entry) {
  const history = readHistory(storage);
  const next = [entry, ...history.filter(item => item.id !== entry.id)].slice(0, MAX_HISTORY);
  writeHistory(storage, next);
  return next;
}

export function removeHistory(storage, id) {
  const next = readHistory(storage).filter(item => item.id !== id);
  writeHistory(storage, next);
  return next;
}

export function clearHistory(storage) {
  try {
    storage.removeItem(HISTORY_KEY);
    return true;
  } catch {
    return false;
  }
}

export function mountCalculator(doc = document, storage = window.localStorage, clock = () => new Date()) {
  const display = doc.getElementById("display");
  const expression = doc.getElementById("expression");
  const keypad = doc.querySelector(".keypad");
  const historyList = doc.getElementById("history-list");
  const historyEmpty = doc.getElementById("history-empty");
  const clearHistoryButton = doc.getElementById("clear-history");
  if (!display || !expression || !keypad || !historyList || !historyEmpty || !clearHistoryButton) return null;

  let current = "0";
  let stored = null;
  let operator = null;
  let replaceNext = false;

  const render = () => { display.textContent = current; };

  // A deliberate left swipe on the display removes exactly one character.
  // Pointer Events are preferred; Touch Events provide a fallback on mobile browsers
  // or automation environments that do not deliver the expected pointer sequence.
  let swipeStart = null;
  let touchStart = null;
  const applySwipe = (start, x, y) => {
    const deltaX = x - start.x;
    const deltaY = y - start.y;
    if (deltaX > -40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    if (operator && replaceNext) current = "0";
    else if (current === "Error" || current.length <= 1) current = "0";
    else current = current.slice(0, -1);
    if (current === "-" || current === "-0") current = "0";
    replaceNext = false;
    render();
  };
  display.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch" || event.isPrimary === false || event.button !== 0) return;
    swipeStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    // Keep receiving the gesture even when the finger leaves the display.
    if (typeof display.setPointerCapture === "function") {
      display.setPointerCapture(event.pointerId);
    }
  });
  display.addEventListener("pointerup", event => {
    if (!swipeStart || event.pointerId !== swipeStart.pointerId) return;
    const start = swipeStart;
    swipeStart = null;
    applySwipe(start, event.clientX, event.clientY);
  });
  display.addEventListener("pointercancel", () => { swipeStart = null; });
  display.addEventListener("lostpointercapture", () => { swipeStart = null; });

  display.addEventListener("touchstart", event => {
    if (swipeStart || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  doc.addEventListener("touchend", event => {
    if (swipeStart || !touchStart || !event.changedTouches.length) {
      touchStart = null;
      return;
    }
    const start = touchStart;
    touchStart = null;
    const touch = event.changedTouches[0];
    applySwipe(start, touch.clientX, touch.clientY);
  }, { passive: true });
  doc.addEventListener("touchcancel", () => { touchStart = null; });
  const renderHistory = () => {
    historyList.replaceChildren();
    const history = readHistory(storage);
    historyEmpty.hidden = history.length !== 0;
    clearHistoryButton.disabled = history.length === 0;
    history.forEach(item => {
      const row = doc.createElement("li");
      row.className = "history-item";
      const recall = doc.createElement("button");
      recall.type = "button";
      recall.className = "history-recall";
      recall.dataset.recall = item.id;
      recall.textContent = item.expression + " = " + item.result;
      const time = doc.createElement("time");
      time.textContent = item.createdAt;
      const remove = doc.createElement("button");
      remove.type = "button";
      remove.className = "history-delete";
      remove.dataset.deleteHistory = item.id;
      remove.textContent = "Delete";
      remove.setAttribute("aria-label", "Delete " + item.expression);
      row.append(recall, time, remove);
      historyList.append(row);
    });
  };

  const record = (left, op, right, result) => {
    const resultText = format(result);
    addHistory(storage, {
      id: String(clock().getTime()) + "-" + Math.random().toString(36).slice(2),
      expression: left + " " + op + " " + right,
      result: resultText,
      createdAt: clock().toLocaleString()
    });
    renderHistory();
  };

  // Delegate from the calculator control wrapper so Advanced keys are handled too.
  keypad.parentElement.addEventListener("click", event => {
    const key = event.target.closest("button");
    if (!key) return;

    if (key.dataset.digit !== undefined) {
      if (replaceNext || current === "0" || current === "Error") current = key.dataset.digit;
      else if (current.length < 14) current += key.dataset.digit;
      replaceNext = false;
    } else if (key.dataset.action === "clear") {
      current = "0"; stored = null; operator = null; replaceNext = false;
      expression.textContent = "Ready";
    } else if (key.dataset.action === "decimal") {
      if (replaceNext || current === "Error") { current = "0."; replaceNext = false; }
      else if (!current.includes(".")) current += ".";
    } else if (key.dataset.action === "sign") {
      if (current !== "0" && current !== "Error") current = current.startsWith("-") ? current.slice(1) : "-" + current;
    } else if (key.dataset.action === "percent") {
      if (current !== "Error") current = format(Number(current) / 100);
    } else if (key.dataset.action === "sqrt") {
      if (current === "Error") return;
      const operand = Number(current);
      const result = operand < 0 ? null : Math.sqrt(operand);
      current = format(result);
      expression.textContent = "√(" + operand + ") =";
      if (current !== "Error") {
        addHistory(storage, {
          id: String(clock().getTime()) + "-" + Math.random().toString(36).slice(2),
          expression: "√(" + operand + ")", result: current,
          createdAt: clock().toLocaleString()
        });
        renderHistory();
      }
      stored = null; operator = null; replaceNext = true;
    } else if (key.dataset.operator) {
      if (current === "Error") return;
      if (operator && !replaceNext) {
        const result = calculate(stored, Number(current), operator);
        current = format(result);
        if (current === "Error") { stored = null; operator = null; render(); return; }
        stored = Number(current);
      } else stored = Number(current);
      operator = key.dataset.operator;
      expression.textContent = current + " " + operator;
      replaceNext = true;
    } else if (key.dataset.action === "equals") {
      if (operator && stored !== null && current !== "Error") {
        const left = stored, right = Number(current), op = operator;
        const result = calculate(left, right, op);
        current = format(result);
        expression.textContent = left + " " + op + " " + right + " =";
        if (current !== "Error") record(left, op, right, result);
        stored = null; operator = null; replaceNext = true;
      }
    }
    render();
  });

  historyList.addEventListener("click", event => {
    const recall = event.target.closest("[data-recall]");
    const remove = event.target.closest("[data-delete-history]");
    if (recall) {
      const item = readHistory(storage).find(entry => entry.id === recall.dataset.recall);
      if (item) { current = item.result; stored = null; operator = null; replaceNext = true; expression.textContent = item.expression + " ="; render(); }
    } else if (remove) {
      removeHistory(storage, remove.dataset.deleteHistory);
      renderHistory();
    }
  });

  clearHistoryButton.addEventListener("click", () => {
    clearHistory(storage);
    renderHistory();
  });

  render();
  renderHistory();
  return { renderHistory };
}
