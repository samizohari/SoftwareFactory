// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HISTORY_KEY, MAX_HISTORY, addHistory, calculate, clearHistory, format,
  mountCalculator, readHistory, removeHistory, writeHistory
} from "../docs/js/calculator.js";

const entry = (id = "1", expression = "2 + 3", result = "5") =>
  ({ id, expression, result, createdAt: "12/18/2026, 9:00:00 PM" });

function calculatorDom() {
  document.body.innerHTML = `
    <div class="calc-wrap"><div id="expression"></div><output id="display"></output>
    <div class="keypad">
      <button data-digit="0">0</button><button data-digit="1">1</button>
      <button data-digit="2">2</button><button data-digit="3">3</button>
      <button data-digit="4">4</button><button data-digit="5">5</button>
      <button data-digit="6">6</button><button data-digit="7">7</button>
      <button data-digit="8">8</button><button data-digit="9">9</button>
      <button data-action="clear">AC</button><button data-action="sign">±</button>
      <button data-action="percent">%</button><button data-action="decimal">.</button>
      <button data-action="equals">=</button><button data-operator="+">+</button>
      <button data-operator="−">−</button><button data-operator="×">×</button>
      <button data-operator="÷">÷</button>
    </div>
    <aside><button id="clear-history"></button><p id="history-empty"></p><ul id="history-list"></ul></aside></div>`;
  return document;
}
const click = selector => document.querySelector(selector).click();
afterEach(() => { localStorage.clear(); document.body.innerHTML = ""; vi.restoreAllMocks(); });

describe("arithmetic and formatting", () => {
  it.each([
    [7, 2, "+", 9], [7, 2, "−", 5], [7, 2, "×", 14],
    [8, 2, "÷", 4], [8, 0, "÷", null], [8, 2, "?", 2]
  ])("calculates %s %s %s", (a, b, op, expected) => expect(calculate(a, b, op)).toBe(expected));

  it("formats finite values and rejects invalid values", () => {
    expect(format(0.1 + 0.2)).toBe("0.3");
    expect(format(null)).toBe("Error");
    expect(format(Number.NaN)).toBe("Error");
    expect(format(Number.POSITIVE_INFINITY)).toBe("Error");
  });
});

describe("local history persistence", () => {
  it("returns empty history for missing, invalid JSON, non-array, and invalid records", () => {
    const storage = { getItem: vi.fn().mockReturnValueOnce(null).mockReturnValueOnce("{").mockReturnValueOnce("{}").mockReturnValueOnce(JSON.stringify([entry(), null, { id: 2 }, { id: "x" }, { id: "x", expression: 4 }, { id: "x", expression: "x", result: 4 }, { id: "x", expression: "x", result: "x" }])) };
    expect(readHistory(storage)).toEqual([]);
    expect(readHistory(storage)).toEqual([]);
    expect(readHistory(storage)).toEqual([]);
    expect(readHistory(storage)).toEqual([entry()]);
    expect(readHistory({ getItem() { throw new Error("blocked"); } })).toEqual([]);
  });

  it("writes capped history and handles storage errors", () => {
    const storage = { setItem: vi.fn() };
    expect(writeHistory(storage, Array.from({ length: MAX_HISTORY + 2 }, (_, i) => entry(String(i))))).toBe(true);
    expect(JSON.parse(storage.setItem.mock.calls[0][1])).toHaveLength(MAX_HISTORY);
    expect(writeHistory({ setItem() { throw new Error("full"); } }, [])).toBe(false);
  });

  it("adds newest entries, replaces duplicate ids, and caps the list", () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry("same"), entry("old")]));
    expect(addHistory(localStorage, entry("same", "9 + 1", "10")).map(x => x.id)).toEqual(["same", "old"]);
    const capped = addHistory(localStorage, entry("new"));
    expect(capped[0].id).toBe("new");
    localStorage.setItem(HISTORY_KEY, JSON.stringify(Array.from({ length: MAX_HISTORY }, (_, i) => entry(String(i)))));
    expect(addHistory(localStorage, entry("extra"))).toHaveLength(MAX_HISTORY);
  });

  it("removes one item and clears all history", () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry("a"), entry("b")]));
    expect(removeHistory(localStorage, "a").map(x => x.id)).toEqual(["b"]);
    expect(clearHistory(localStorage)).toBe(true);
    expect(readHistory(localStorage)).toEqual([]);
    expect(clearHistory({ removeItem() { throw new Error("blocked"); } })).toBe(false);
  });
});

describe("calculator interface", () => {
  it("does not mount when required elements are missing", () => {
    document.body.innerHTML = "";
    expect(mountCalculator(document, localStorage)).toBeNull();
  });

  it("handles entry, decimal, sign, percent, arithmetic, chained operations and clear", () => {
    calculatorDom();
    const clock = () => new Date("2026-12-18T18:00:00Z");
    mountCalculator(document, localStorage, clock);
    click('[data-action="sign"]');
    expect(document.getElementById("display").textContent).toBe("0");
    const unknown = document.createElement("button");
    document.querySelector(".keypad").append(unknown);
    unknown.click();
    click('[data-digit="1"]'); click('[data-action="decimal"]'); click('[data-action="decimal"]'); click('[data-digit="5"]');
    expect(document.getElementById("display").textContent).toBe("1.5");
    click('[data-action="sign"]'); expect(document.getElementById("display").textContent).toBe("-1.5");
    click('[data-action="sign"]'); expect(document.getElementById("display").textContent).toBe("1.5");
    click('[data-action="sign"]');
    click('[data-action="percent"]'); expect(document.getElementById("display").textContent).toBe("-0.015");
    click('[data-action="clear"]');
    click('[data-digit="2"]'); click('[data-operator="+"]'); click('[data-digit="3"]'); click('[data-action="equals"]');
    expect(document.getElementById("display").textContent).toBe("5");
    expect(readHistory(localStorage)).toHaveLength(1);
    click('[data-digit="4"]'); click('[data-operator="+"]'); click('[data-digit="2"]');
    click('[data-operator="×"]'); click('[data-digit="3"]'); click('[data-action="equals"]');
    expect(document.getElementById("display").textContent).toBe("18");
    click('[data-action="clear"]');
    "123456789012345".split("").forEach(digit => click('[data-digit="' + digit + '"]'));
    expect(document.getElementById("display").textContent).toHaveLength(14);
    click('[data-action="clear"]');
    click('[data-digit="8"]'); click('[data-operator="÷"]'); click('[data-digit="0"]'); click('[data-action="equals"]');
    expect(document.getElementById("display").textContent).toBe("Error");
    click('[data-operator="+"]');
    expect(document.getElementById("display").textContent).toBe("Error");
    click('[data-action="sign"]');
    expect(document.getElementById("display").textContent).toBe("Error");
    click('[data-action="percent"]');
    expect(document.getElementById("display").textContent).toBe("Error");
    click('[data-action="decimal"]');
    expect(document.getElementById("display").textContent).toBe("0.");
    click('[data-action="clear"]');
    click('[data-digit="8"]'); click('[data-operator="÷"]'); click('[data-digit="0"]'); click('[data-operator="+"]');
    expect(document.getElementById("display").textContent).toBe("Error");
    click('[data-action="clear"]');
    click('[data-operator="+"]');
    expect(document.getElementById("display").textContent).toBe("0");
    click('[data-action="clear"]');
    expect(document.getElementById("display").textContent).toBe("0");
  });

  it("ignores non-buttons, supports result recall, deletion and clear-all", () => {
    calculatorDom();
    mountCalculator(document, localStorage, () => new Date("2026-12-18T18:00:00Z"));
    document.querySelector(".keypad").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    click('[data-digit="2"]'); click('[data-operator="+"]'); click('[data-digit="3"]'); click('[data-action="equals"]');
    const recall = document.querySelector("[data-recall]");
    expect(recall).not.toBeNull();
    recall.click();
    expect(document.getElementById("display").textContent).toBe("5");
    const stale = document.createElement("button"); stale.dataset.recall = "missing";
    document.getElementById("history-list").append(stale); stale.click();
    document.getElementById("history-list").click();
    document.querySelector("[data-delete-history]").click();
    expect(readHistory(localStorage)).toEqual([]);
    expect(document.getElementById("history-empty").hidden).toBe(false);
    click('[data-digit="1"]'); click('[data-operator="+"]'); click('[data-digit="1"]'); click('[data-action="equals"]');
    click("#clear-history");
    expect(readHistory(localStorage)).toEqual([]);
    expect(document.getElementById("clear-history").disabled).toBe(true);
  });

  it("covers each incomplete mount requirement", () => {
    const stages = [
      '<output id="display"></output>',
      '<output id="display"></output><div id="expression"></div>',
      '<output id="display"></output><div id="expression"></div><div class="keypad"></div>',
      '<output id="display"></output><div id="expression"></div><div class="keypad"></div><ul id="history-list"></ul>',
      '<output id="display"></output><div id="expression"></div><div class="keypad"></div><ul id="history-list"></ul><p id="history-empty"></p>'
    ];
    stages.forEach(html => { document.body.innerHTML = html; expect(mountCalculator(document, localStorage)).toBeNull(); });
  });

  it("deletes one digit on a left swipe and ignores non-swipe gestures", () => {
    calculatorDom();
    mountCalculator(document, localStorage);
    const display = document.getElementById("display");
    display.setPointerCapture = vi.fn();
    const swipe = (fromX, fromY, toX, toY) => {
      display.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: fromX, clientY: fromY }));
      display.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: toX, clientY: toY }));
    };

    click('[data-digit="1"]'); click('[data-digit="2"]'); click('[data-digit="3"]');
    swipe(150, 20, 90, 22);
    expect(display.textContent).toBe("12");
    expect(display.setPointerCapture).toHaveBeenCalled();

    // Pointer capture keeps the gesture alive outside the display and ignores another pointer.
    click('[data-action="clear"]'); click('[data-digit="1"]'); click('[data-digit="2"]');
    const down = new MouseEvent("pointerdown", { bubbles: true, clientX: 100, clientY: 10 });
    Object.defineProperty(down, "pointerId", { value: 7 });
    display.dispatchEvent(down);
    const wrongUp = new MouseEvent("pointerup", { bubbles: true, clientX: 40, clientY: 10 });
    Object.defineProperty(wrongUp, "pointerId", { value: 8 });
    display.dispatchEvent(wrongUp);
    expect(display.textContent).toBe("12");
    const rightUp = new MouseEvent("pointerup", { bubbles: true, clientX: 40, clientY: 10 });
    Object.defineProperty(rightUp, "pointerId", { value: 7 });
    display.dispatchEvent(rightUp);
    expect(display.textContent).toBe("1");

    const lostDown = new MouseEvent("pointerdown", { bubbles: true, clientX: 100, clientY: 10 });
    Object.defineProperty(lostDown, "pointerId", { value: 9 });
    display.dispatchEvent(lostDown);
    display.dispatchEvent(new Event("lostpointercapture", { bubbles: true }));
    const lostUp = new MouseEvent("pointerup", { bubbles: true, clientX: 40, clientY: 10 });
    Object.defineProperty(lostUp, "pointerId", { value: 9 });
    display.dispatchEvent(lostUp);
    expect(display.textContent).toBe("1");
    click('[data-action="clear"]'); click('[data-digit="1"]'); click('[data-digit="2"]');
    swipe(90, 20, 150, 22);
    expect(display.textContent).toBe("12");
    swipe(150, 20, 145, 22);
    expect(display.textContent).toBe("12");
    swipe(150, 20, 90, 100);
    expect(display.textContent).toBe("12");

    display.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 150, clientY: 20 }));
    display.dispatchEvent(new Event("pointercancel", { bubbles: true }));
    display.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 90, clientY: 20 }));
    expect(display.textContent).toBe("12");

    display.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, button: 1, clientX: 150, clientY: 20 }));
    display.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 90, clientY: 20 }));
    expect(display.textContent).toBe("12");
    const nonPrimary = new MouseEvent("pointerdown", { bubbles: true, clientX: 150, clientY: 20 });
    Object.defineProperty(nonPrimary, "isPrimary", { value: false });
    display.dispatchEvent(nonPrimary);
    display.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 90, clientY: 20 }));
    expect(display.textContent).toBe("12");

    click('[data-action="clear"]'); click('[data-digit="1"]');
    swipe(100, 10, 40, 10);
    expect(display.textContent).toBe("0");

    click('[data-digit="8"]'); click('[data-operator="÷"]'); click('[data-digit="0"]'); click('[data-action="equals"]');
    expect(display.textContent).toBe("Error");
    swipe(100, 10, 40, 10);
    expect(display.textContent).toBe("0");

    click('[data-action="clear"]'); click('[data-digit="5"]'); click('[data-operator="+"]');
    swipe(100, 10, 40, 10);
    expect(display.textContent).toBe("0");
    click('[data-digit="2"]'); swipe(100, 10, 40, 10);
    expect(display.textContent).toBe("0");

    click('[data-action="clear"]'); click('[data-digit="1"]'); click('[data-action="sign"]');
    swipe(100, 10, 40, 10);
    expect(display.textContent).toBe("0");
    click('[data-action="decimal"]'); click('[data-action="sign"]');
    swipe(100, 10, 40, 10);
    expect(display.textContent).toBe("0");
  });

  it("supports swipe when pointer capture is unavailable", () => {
    calculatorDom();
    mountCalculator(document, localStorage);
    const display = document.getElementById("display");
    expect(display.setPointerCapture).toBeUndefined();
    click('[data-digit="4"]'); click('[data-digit="5"]'); click('[data-digit="6"]');
    display.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 120, clientY: 10 }));
    display.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 60, clientY: 10 }));
    expect(display.textContent).toBe("45");
  });

  it("handles touch swipes, cancelled touches, and pointer-touch fallback", () => {
    calculatorDom();
    mountCalculator(document, localStorage);
    const display = document.getElementById("display");
    const touchEvent = (type, touches) => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, "changedTouches", { value: touches });
      return event;
    };

    // Empty touch lists are ignored safely.
    display.dispatchEvent(touchEvent("touchstart", []));
    document.dispatchEvent(touchEvent("touchend", []));

    click('[data-digit="4"]'); click('[data-digit="5"]'); click('[data-digit="6"]');
    display.dispatchEvent(touchEvent("touchstart", [{ clientX: 150, clientY: 20 }]));
    document.dispatchEvent(touchEvent("touchend", [{ clientX: 90, clientY: 22 }]));
    expect(display.textContent).toBe("45");

    // A touch pointer must use the Touch Events fallback, not leave pointer state stuck.
    click('[data-digit="6"]');
    const touchPointer = new MouseEvent("pointerdown", { bubbles: true, clientX: 150, clientY: 20 });
    Object.defineProperty(touchPointer, "pointerType", { value: "touch" });
    display.dispatchEvent(touchPointer);
    display.dispatchEvent(touchEvent("touchstart", [{ clientX: 150, clientY: 20 }]));
    document.dispatchEvent(touchEvent("touchend", [{ clientX: 90, clientY: 20 }]));
    expect(display.textContent).toBe("45");

    // Touch Events must not compete with an active mouse/pen pointer gesture.
    const mouseDown = new MouseEvent("pointerdown", { bubbles: true, clientX: 150, clientY: 20 });
    display.dispatchEvent(mouseDown);
    display.dispatchEvent(touchEvent("touchstart", [{ clientX: 150, clientY: 20 }]));
    document.dispatchEvent(touchEvent("touchend", [{ clientX: 90, clientY: 20 }]));
    display.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 90, clientY: 20 }));
    expect(display.textContent).toBe("4");

    display.dispatchEvent(touchEvent("touchstart", [{ clientX: 150, clientY: 20 }]));
    document.dispatchEvent(new Event("touchcancel", { bubbles: true }));
    document.dispatchEvent(touchEvent("touchend", [{ clientX: 90, clientY: 20 }]));
    expect(display.textContent).toBe("4");
  });

  it("uses the default clock when recording a calculation", () => {
    calculatorDom();
    mountCalculator(document, localStorage);
    click('[data-digit="1"]'); click('[data-operator="+"]'); click('[data-digit="1"]'); click('[data-action="equals"]');
    expect(readHistory(localStorage)).toHaveLength(1);
  });

  it("does not create history for an incomplete expression or a failed calculation", () => {
    calculatorDom();
    mountCalculator(document, localStorage);
    click('[data-digit="7"]'); click('[data-action="equals"]');
    expect(readHistory(localStorage)).toEqual([]);
    click('[data-operator="÷"]'); click('[data-digit="0"]'); click('[data-action="equals"]');
    expect(readHistory(localStorage)).toEqual([]);
  });
});
