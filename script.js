(() => {
    const MAX_INPUT_LENGTH = 15;
    const MAX_HISTORY_ITEMS = 50;
    const THEME_STORAGE_KEY = "calcnova-theme";
    const HISTORY_STORAGE_KEY = "calcnova-history";

    const OPERATOR_SYMBOLS = {
        "+": "+",
        "-": "−",
        "*": "×",
        "/": "÷",
    };

    const previousDisplay = document.getElementById("previous-operand");
    const currentDisplay = document.getElementById("current-operand");
    const keypad = document.querySelector(".keypad");
    const operatorButtons = Array.from(
        document.querySelectorAll('.key[data-action="operator"]')
    );

    const themeToggleBtn = document.getElementById("theme-toggle");
    const themeLabel = document.getElementById("theme-label");
    const historyToggleBtn = document.getElementById("history-toggle");
    const historyCountBadge = document.getElementById("history-count");
    const historyPanel = document.getElementById("history-panel");
    const historyBackdrop = document.getElementById("history-backdrop");
    const historyCloseBtn = document.getElementById("history-close");
    const clearHistoryBtn = document.getElementById("clear-history-btn");
    const historyConfirm = document.getElementById("history-confirm");
    const confirmClearCancelBtn = document.getElementById("confirm-clear-cancel");
    const confirmClearYesBtn = document.getElementById("confirm-clear-yes");
    const historyList = document.getElementById("history-list");
    const historyEmpty = document.getElementById("history-empty");

    const state = {
        currentOperand: "0",
        previousOperand: "",
        operator: null,
        lastOperator: null,
        lastOperand: null,
        shouldResetCurrent: false,
        isError: false,
        expressionText: "",
    };

    let historyItems = loadHistory();
    let isHistoryOpen = false;

    /* ---------------- Theme Management ---------------- */

    function getSavedTheme() {
        try {
            const saved = localStorage.getItem(THEME_STORAGE_KEY);
            return saved === "light" || saved === "dark" ? saved : "dark";
        } catch {
            return "dark";
        }
    }

    function applyTheme(theme) {
        const isLight = theme === "light";
        document.documentElement.setAttribute("data-theme", theme);

        if (themeToggleBtn) {
            themeToggleBtn.setAttribute("aria-pressed", String(isLight));
            themeToggleBtn.setAttribute(
                "aria-label",
                isLight ? "Switch to Dark Mode" : "Switch to Bright Mode"
            );
        }

        if (themeLabel) {
            themeLabel.textContent = isLight ? "Dark Mode" : "Bright Mode";
        }

        try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // Ignore storage errors in restricted browsing modes.
        }
    }

    /* ---------------- History Management ---------------- */

    function loadHistory() {
        try {
            const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            if (!raw) {
                return [];
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveHistory() {
        try {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyItems));
        } catch {
            // Ignore storage quota or privacy mode errors.
        }
    }

    function formatTimestamp(isoString) {
        const date = new Date(isoString);
        if (Number.isNaN(date.getTime())) {
            return "";
        }
        return date.toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
        });
    }

    function addHistoryEntry(expression, rawResult) {
        const entry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            expression,
            result: rawResult,
            timestamp: new Date().toISOString(),
        };
        historyItems.unshift(entry);
        if (historyItems.length > MAX_HISTORY_ITEMS) {
            historyItems = historyItems.slice(0, MAX_HISTORY_ITEMS);
        }
        saveHistory();
        renderHistory();
    }

    function renderHistory() {
        if (!historyList || !historyEmpty) {
            return;
        }

        const count = historyItems.length;
        if (historyCountBadge) {
            historyCountBadge.textContent = String(count);
            historyCountBadge.hidden = count === 0;
        }

        if (clearHistoryBtn) {
            clearHistoryBtn.disabled = count === 0;
        }

        historyList.innerHTML = "";
        historyEmpty.hidden = count > 0;

        if (count === 0 && historyConfirm) {
            historyConfirm.hidden = true;
        }

        historyItems.forEach((item) => {
            const li = document.createElement("li");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "history-item";
            btn.dataset.result = item.result;
            btn.setAttribute(
                "aria-label",
                `Reuse result ${formatNumber(item.result)} from ${item.expression}`
            );

            const meta = document.createElement("div");
            meta.className = "history-item__meta";

            const timeSpan = document.createElement("span");
            timeSpan.textContent = formatTimestamp(item.timestamp);

            const reuseSpan = document.createElement("span");
            reuseSpan.className = "history-item__reuse";
            reuseSpan.textContent = "Click to reuse";

            meta.append(timeSpan, reuseSpan);

            const exprDiv = document.createElement("div");
            exprDiv.className = "history-item__expr";
            exprDiv.textContent = item.expression;

            const resultDiv = document.createElement("div");
            resultDiv.className = "history-item__result";
            resultDiv.textContent = formatNumber(item.result);

            btn.append(meta, exprDiv, resultDiv);
            li.appendChild(btn);
            historyList.appendChild(li);
        });
    }

    function openHistoryPanel() {
        if (!historyPanel || isHistoryOpen) {
            return;
        }
        isHistoryOpen = true;
        if (historyBackdrop) {
            historyBackdrop.hidden = false;
            // Force reflow so opacity transition plays smoothly.
            void historyBackdrop.offsetWidth;
            historyBackdrop.classList.add("is-open");
        }
        historyPanel.classList.add("is-open");
        historyPanel.setAttribute("aria-hidden", "false");
        if (historyToggleBtn) {
            historyToggleBtn.setAttribute("aria-expanded", "true");
        }
        if (historyCloseBtn) {
            historyCloseBtn.focus();
        }
    }

    function closeHistoryPanel() {
        if (!historyPanel || !isHistoryOpen) {
            return;
        }
        isHistoryOpen = false;
        historyPanel.classList.remove("is-open");
        historyPanel.setAttribute("aria-hidden", "true");
        if (historyConfirm) {
            historyConfirm.hidden = true;
        }
        if (historyBackdrop) {
            historyBackdrop.classList.remove("is-open");
            window.setTimeout(() => {
                if (!isHistoryOpen) {
                    historyBackdrop.hidden = true;
                }
            }, 240);
        }
        if (historyToggleBtn) {
            historyToggleBtn.setAttribute("aria-expanded", "false");
            historyToggleBtn.focus();
        }
    }

    function reuseHistoryResult(rawResult) {
        state.currentOperand = String(rawResult);
        state.previousOperand = "";
        state.operator = null;
        state.lastOperator = null;
        state.lastOperand = null;
        state.shouldResetCurrent = true;
        state.isError = false;
        state.expressionText = "Reused from history";
        updateDisplay();
        closeHistoryPanel();
    }

    function formatNumber(rawValue) {
        if (rawValue === "" || rawValue === "-") {
            return rawValue;
        }

        const num = Number(rawValue);
        if (!Number.isFinite(num)) {
            return rawValue;
        }

        // Use exponential notation if the number is too large or too tiny for the screen.
        if (
            rawValue.includes("e") ||
            (Math.abs(num) >= 1e13 && !rawValue.endsWith(".")) ||
            (num !== 0 && Math.abs(num) < 1e-9 && !rawValue.endsWith("."))
        ) {
            return num.toExponential(6).replace(/\.?0+e/, "e");
        }

        const [integerPart, decimalPart] = rawValue.split(".");
        const isNegative = integerPart.startsWith("-");
        const unsignedInt = isNegative ? integerPart.slice(1) : integerPart;
        const formattedInt =
            unsignedInt === ""
                ? "0"
                : Number(unsignedInt).toLocaleString("en-US");
        const signedInt = isNegative ? `-${formattedInt}` : formattedInt;

        if (decimalPart !== undefined) {
            return `${signedInt}.${decimalPart}`;
        }

        return rawValue.endsWith(".") ? `${signedInt}.` : signedInt;
    }

    function normalizeResult(value) {
        // Eliminate IEEE-754 floating-point artifacts like 0.1 + 0.2 = 0.30000000000000004.
        const rounded = Number(value.toPrecision(12));
        return Object.is(rounded, -0) ? "0" : String(rounded);
    }

    function calculate(aStr, operator, bStr) {
        const a = Number(aStr);
        const b = Number(bStr);

        if (!Number.isFinite(a) || !Number.isFinite(b)) {
            return { error: "Invalid input" };
        }

        switch (operator) {
            case "+":
                return { value: normalizeResult(a + b) };
            case "-":
                return { value: normalizeResult(a - b) };
            case "*":
                return { value: normalizeResult(a * b) };
            case "/":
                if (b === 0) {
                    return { error: "Cannot divide by 0" };
                }
                return { value: normalizeResult(a / b) };
            default:
                return { error: "Unknown operator" };
        }
    }

    function updateDisplay() {
        if (state.isError) {
            previousDisplay.textContent = state.expressionText;
            currentDisplay.textContent = state.currentOperand;
            currentDisplay.classList.add("is-error");
            currentDisplay.classList.remove("is-compact");
        } else {
            const formattedCurrent = formatNumber(state.currentOperand);
            previousDisplay.textContent = state.expressionText;
            currentDisplay.textContent = formattedCurrent;
            currentDisplay.classList.remove("is-error");
            currentDisplay.classList.toggle("is-compact", formattedCurrent.length > 11);
        }

        operatorButtons.forEach((btn) => {
            const isSelected =
                !state.isError &&
                state.operator === btn.dataset.value &&
                state.shouldResetCurrent;
            btn.classList.toggle("is-active", isSelected);
        });

        currentDisplay.scrollLeft = currentDisplay.scrollWidth;
    }

    function clearAll() {
        state.currentOperand = "0";
        state.previousOperand = "";
        state.operator = null;
        state.lastOperator = null;
        state.lastOperand = null;
        state.shouldResetCurrent = false;
        state.isError = false;
        state.expressionText = "";
    }

    function setError(message, expression = "") {
        state.currentOperand = message;
        state.previousOperand = "";
        state.operator = null;
        state.lastOperator = null;
        state.lastOperand = null;
        state.shouldResetCurrent = true;
        state.isError = true;
        state.expressionText = expression;
    }

    function appendDigit(digit) {
        if (state.isError) {
            clearAll();
        }

        if (state.shouldResetCurrent) {
            state.currentOperand = digit;
            state.shouldResetCurrent = false;
            if (!state.operator) {
                state.expressionText = "";
            }
            return;
        }

        if (state.currentOperand === "0") {
            state.currentOperand = digit;
            return;
        }

        const digitCount = state.currentOperand.replace(/[^0-9]/g, "").length;
        if (digitCount >= MAX_INPUT_LENGTH) {
            return;
        }

        state.currentOperand += digit;
    }

    function appendDecimal() {
        if (state.isError) {
            clearAll();
        }

        if (state.shouldResetCurrent) {
            state.currentOperand = "0.";
            state.shouldResetCurrent = false;
            if (!state.operator) {
                state.expressionText = "";
            }
            return;
        }

        if (!state.currentOperand.includes(".")) {
            state.currentOperand += ".";
        }
    }

    function deleteLast() {
        if (state.isError) {
            clearAll();
            return;
        }

        if (state.shouldResetCurrent) {
            if (!state.operator) {
                state.expressionText = "";
            }
            state.currentOperand = "0";
            state.shouldResetCurrent = false;
            return;
        }

        if (
            state.currentOperand.length <= 1 ||
            (state.currentOperand.length === 2 && state.currentOperand.startsWith("-"))
        ) {
            state.currentOperand = "0";
            return;
        }

        state.currentOperand = state.currentOperand.slice(0, -1);
    }

    function chooseOperator(nextOperator) {
        if (state.isError) {
            return;
        }

        // Allow changing operator before typing the second operand.
        if (state.operator && state.shouldResetCurrent) {
            state.operator = nextOperator;
            state.expressionText = `${formatNumber(state.previousOperand)} ${OPERATOR_SYMBOLS[nextOperator]}`;
            return;
        }

        if (state.operator && !state.shouldResetCurrent) {
            const result = calculate(
                state.previousOperand,
                state.operator,
                state.currentOperand
            );

            if (result.error) {
                setError(
                    result.error,
                    `${formatNumber(state.previousOperand)} ${OPERATOR_SYMBOLS[state.operator]} ${formatNumber(state.currentOperand)} =`
                );
                return;
            }

            state.currentOperand = result.value;
        }

        state.previousOperand = state.currentOperand;
        state.operator = nextOperator;
        state.lastOperator = null;
        state.lastOperand = null;
        state.shouldResetCurrent = true;
        state.expressionText = `${formatNumber(state.previousOperand)} ${OPERATOR_SYMBOLS[nextOperator]}`;
    }

    function evaluateEquals() {
        if (state.isError) {
            return;
        }

        if (state.operator) {
            const left = state.previousOperand;
            const right = state.currentOperand;
            const op = state.operator;
            const result = calculate(left, op, right);

            const expr = `${formatNumber(left)} ${OPERATOR_SYMBOLS[op]} ${formatNumber(right)} =`;

            if (result.error) {
                setError(result.error, expr);
                return;
            }

            state.currentOperand = result.value;
            state.previousOperand = "";
            state.operator = null;
            state.lastOperator = op;
            state.lastOperand = right;
            state.shouldResetCurrent = true;
            state.expressionText = expr;
            addHistoryEntry(expr, result.value);
            return;
        }

        // Support repeated "=" presses using the last operator and operand.
        if (state.lastOperator && state.lastOperand !== null) {
            const left = state.currentOperand;
            const right = state.lastOperand;
            const op = state.lastOperator;
            const result = calculate(left, op, right);
            const expr = `${formatNumber(left)} ${OPERATOR_SYMBOLS[op]} ${formatNumber(right)} =`;

            if (result.error) {
                setError(result.error, expr);
                return;
            }

            state.currentOperand = result.value;
            state.shouldResetCurrent = true;
            state.expressionText = expr;
            addHistoryEntry(expr, result.value);
        }
    }

    function handleAction(action, value) {
        switch (action) {
            case "digit":
                appendDigit(value);
                break;
            case "decimal":
                appendDecimal();
                break;
            case "operator":
                chooseOperator(value);
                break;
            case "equals":
                evaluateEquals();
                break;
            case "delete":
                deleteLast();
                break;
            case "clear":
                clearAll();
                break;
            default:
                return;
        }

        updateDisplay();
    }

    function flashKey(keyButton) {
        if (!keyButton) {
            return;
        }
        keyButton.classList.add("is-pressed");
        window.setTimeout(() => {
            keyButton.classList.remove("is-pressed");
        }, 120);
    }

    keypad.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) {
            return;
        }
        handleAction(button.dataset.action, button.dataset.value);
    });

    document.addEventListener("keydown", (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }

        if (isHistoryOpen) {
            if (event.key === "Escape") {
                event.preventDefault();
                closeHistoryPanel();
            }
            return;
        }

        const { key } = event;
        let action = null;
        let value = null;
        let selectorKey = null;

        if (/^[0-9]$/.test(key)) {
            action = "digit";
            value = key;
            selectorKey = key;
        } else if (key === ".") {
            action = "decimal";
            value = ".";
            selectorKey = ".";
        } else if (key === "+" || key === "-" || key === "*" || key === "/") {
            action = "operator";
            value = key;
            selectorKey = key;
        } else if (key === "Enter" || key === "=") {
            action = "equals";
            selectorKey = "Enter";
        } else if (key === "Backspace") {
            action = "delete";
            selectorKey = "Backspace";
        } else if (key === "Escape" || key === "Delete") {
            action = "clear";
            selectorKey = "Escape";
        } else {
            return;
        }

        event.preventDefault();
        const button = keypad.querySelector(`[data-key="${selectorKey}"]`);
        flashKey(button);
        handleAction(action, value);
    });

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener("click", () => {
            const current =
                document.documentElement.getAttribute("data-theme") === "light"
                    ? "light"
                    : "dark";
            applyTheme(current === "dark" ? "light" : "dark");
        });
    }

    if (historyToggleBtn) {
        historyToggleBtn.addEventListener("click", () => {
            if (isHistoryOpen) {
                closeHistoryPanel();
            } else {
                openHistoryPanel();
            }
        });
    }

    if (historyCloseBtn) {
        historyCloseBtn.addEventListener("click", closeHistoryPanel);
    }

    if (historyBackdrop) {
        historyBackdrop.addEventListener("click", closeHistoryPanel);
    }

    if (clearHistoryBtn && historyConfirm) {
        clearHistoryBtn.addEventListener("click", () => {
            if (historyItems.length > 0) {
                historyConfirm.hidden = false;
            }
        });
    }

    if (confirmClearCancelBtn && historyConfirm) {
        confirmClearCancelBtn.addEventListener("click", () => {
            historyConfirm.hidden = true;
        });
    }

    if (confirmClearYesBtn) {
        confirmClearYesBtn.addEventListener("click", () => {
            historyItems = [];
            saveHistory();
            renderHistory();
            if (historyConfirm) {
                historyConfirm.hidden = true;
            }
        });
    }

    if (historyList) {
        historyList.addEventListener("click", (event) => {
            const itemBtn = event.target.closest(".history-item");
            if (!itemBtn || itemBtn.dataset.result === undefined) {
                return;
            }
            reuseHistoryResult(itemBtn.dataset.result);
        });
    }

    applyTheme(getSavedTheme());
    renderHistory();
    updateDisplay();
})();

