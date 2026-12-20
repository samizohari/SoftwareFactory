// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { mountCalculator, readHistory } from "../docs/js/calculator.js";

function setup() {
  document.body.innerHTML = `<div class="calc-wrap">
    <div id="expression"></div><output id="display"></output>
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
    <section class="advanced-panel"><h2>Advanced</h2><button data-action="sqrt" aria-label="Square root">√x</button></section>
    <button id="clear-history"></button><p id="history-empty"></p><ul id="history-list"></ul></div>`;
  mountCalculator(document, localStorage, () => new Date("2026-12-20T12:00:00Z"));
}
const click = selector => document.querySelector(selector).click();
afterEach(() => { localStorage.clear(); document.body.innerHTML = ""; });

describe("calculator Advanced square root", () => {
  it("renders an Advanced section with an accessible square-root control", () => {
    setup();
    expect(document.querySelector(".advanced-panel h2").textContent).toBe("Advanced");
    expect(document.querySelector('[data-action="sqrt"]').getAttribute("aria-label")).toBe("Square root");
  });

  it("calculates square roots and stores successful unary calculations in history", () => {
    setup();
    click('[data-digit="9"]');
    click('[data-action="sqrt"]');
    expect(document.getElementById("display").textContent).toBe("3");
    expect(document.getElementById("expression").textContent).toBe("√(9) =");
    expect(readHistory(localStorage).map(item => [item.expression, item.result])).toEqual([["√(9)", "3"]]);
  });

  it("handles zero, decimals, and large values accurately", () => {
    setup();
    click('[data-action="sqrt"]');
    expect(document.getElementById("display").textContent).toBe("0");
    click('[data-digit="2"]'); click('[data-digit="5"]'); click('[data-action="sqrt"]');
    expect(document.getElementById("display").textContent).toBe("5");
    click('[data-digit="1"]'); click('[data-digit="0"]'); click('[data-digit="0"]'); click('[data-action="sqrt"]');
    expect(document.getElementById("display").textContent).toBe("10");
  });

  it("returns Error for a negative operand and does not add a failed calculation to history", () => {
    setup();
    click('[data-digit="9"]'); click('[data-action="sign"]'); click('[data-action="sqrt"]');
    expect(document.getElementById("display").textContent).toBe("Error");
    expect(readHistory(localStorage)).toEqual([]);
  });

  it("clears pending binary operations and allows a new number after square root", () => {
    setup();
    click('[data-digit="9"]'); click('[data-operator="+"]'); click('[data-digit="7"]');
    click('[data-action="sqrt"]');
    expect(document.getElementById("display").textContent).toBe("2.6457513111");
    click('[data-digit="4"]');
    expect(document.getElementById("display").textContent).toBe("4");
    click('[data-action="sqrt"]');
    expect(document.getElementById("display").textContent).toBe("2");
  });
});
