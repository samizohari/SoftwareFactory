(() => {
    const display = document.getElementById("display");
    const expression = document.getElementById("expression");
    if (!display || !expression) return;

    let current = "0";
    let stored = null;
    let operator = null;
    let replaceNext = false;

    const render = () => { display.textContent = current; };
    const calculate = (a, b, op) => {
        switch (op) {
            case "+": return a + b;
            case "−": return a - b;
            case "×": return a * b;
            case "÷": return b === 0 ? null : a / b;
            default: return b;
        }
    };
    const format = value => {
        if (value === null || !Number.isFinite(value)) return "Error";
        return String(Number(value.toPrecision(11)));
    };

    document.querySelector(".keypad").addEventListener("click", event => {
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
        } else if (key.dataset.operator) {
            if (current === "Error") return;
            if (operator && !replaceNext) {
                const result = calculate(stored, Number(current), operator);
                current = format(result);
                if (current === "Error") { stored = null; operator = null; render(); return; }
            } else stored = Number(current);
            operator = key.dataset.operator;
            expression.textContent = current + " " + operator;
            replaceNext = true;
        } else if (key.dataset.action === "equals") {
            if (operator && stored !== null && current !== "Error") {
                const left = stored, right = Number(current), op = operator;
                current = format(calculate(left, right, op));
                expression.textContent = left + " " + op + " " + right + " =";
                stored = null; operator = null; replaceNext = true;
            }
        }
        render();
    });
    render();
})();
