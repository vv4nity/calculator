// === DOM Elements ===
const display = document.getElementById('display');
const expressionEl = document.getElementById('expression');
const historyList = document.getElementById('history');
const modeToggle = document.getElementById('modeToggle');
const clearHistoryButton = document.getElementById('clearHistory');

let expression = '';
let hasEvaluated = false;
let isDegMode = true;
let previousAnswer = '';
let memory = 0;
let baseConverted = false;

// === Helper Functions ===
function toRadians(deg) {
  return deg * (Math.PI / 180);
}

function factorial(n) {
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  return n * factorial(n - 1);
}

function safeEval(expr) {
  try {
    return eval(expr);
  } catch {
    return '';
  }
}

function preprocess(expr) {
  const openCount = (expr.match(/\(/g) || []).length;
  const closeCount = (expr.match(/\)/g) || []).length;
  const missingClosings = openCount - closeCount;

  if (missingClosings > 0) {
    expr += ')'.repeat(missingClosings);
  }

  expr = expr
    .replace(/\u00d7/g, '*')
    .replace(/\u00f7/g, '/')
    .replace(/\u03c0/g, 'Math.PI')
    .replace(/\be\b/g, 'Math.E')
    .replace(/\u221a/g, 'Math.sqrt')
    .replace(/log\(/g, 'Math.log10(')
    .replace(/ln\(/g, 'Math.log(')
    .replace(/(\d+)!/g, (_, n) => `factorial(${n})`)
    .replace(/\^/g, '**')
    .replace(/Ans/g, previousAnswer || '0')
    .replace(/sin\(([^)]+)\)/g, (_, val) => `Math.sin(${isDegMode ? `toRadians(${val})` : val})`)
    .replace(/cos\(([^)]+)\)/g, (_, val) => `Math.cos(${isDegMode ? `toRadians(${val})` : val})`)
    .replace(/tan\(([^)]+)\)/g, (_, val) => `Math.tan(${isDegMode ? `toRadians(${val})` : val})`);

  expr = expr
    .replace(/(\d)\(/g, '$1*(')
    .replace(/\)(\d)/g, ')*$1')
    .replace(/([e\u03c0])(\d)/g, '$1*$2')
    .replace(/(\d)([e\u03c0])/g, '$1*$2')
    .replace(/\)([e\u03c0])/g, ')*$1')
    .replace(/([e\u03c0])\(/g, '$1*(');

  return expr;
}

function evaluateExpression(expr) {
  const processed = preprocess(expr);
  const result = safeEval(processed);
  return isFinite(result) ? result : '';
}

function updateDisplay() {
  expressionEl.textContent = expression || '0';
  if (hasEvaluated) {
    display.textContent = expression || '0';
    display.classList.remove('preview');
    return;
  }
  const result = evaluateExpression(expression);
  if (result !== '' && expression) {
    display.textContent = result;
    display.classList.add('preview');
  } else {
    display.textContent = '0';
    display.classList.remove('preview');
  }
}

function addToHistory(expr, result) {
  const li = document.createElement('li');
  li.textContent = `${expr} = ${result}`;
  historyList.prepend(li);
  updateHistoryButtonText();
}

function updateHistoryButtonText() {
  clearHistoryButton.textContent = historyList.children.length > 0 ? 'Clear History' : 'No History';
}

// === Button Events ===
document.querySelectorAll('.buttons button').forEach(button => {
  button.addEventListener('click', () => {
    const value = button.textContent;
    button.classList.add('active');
    setTimeout(() => button.classList.remove('active'), 150);

    const skipInputButtons = ['BIN', 'OCT', 'HEX', 'MS', 'MR', 'MC', 'M+', 'M-'];

    if (baseConverted && !['BIN', 'OCT', 'HEX'].includes(value)) {
      expression = '';
      baseConverted = false;
    }

    if (value === '=') {
      const result = evaluateExpression(expression);
      if (result !== '') {
        addToHistory(expression, result);
        display.textContent = result;
        expressionEl.textContent = expression;
        display.classList.remove('preview');
        display.classList.add('final');
        setTimeout(() => display.classList.remove('final'), 400);
        previousAnswer = result.toString();
        expression = result.toString();
        hasEvaluated = true;
      } else {
        display.textContent = 'Error';
        expression = '';
        hasEvaluated = true;
      }

    } else if (value === 'DEL') {
      expression = expression.slice(0, -1);
      hasEvaluated = false;
      updateDisplay();

    } else if (value === 'C') {
      expression = '';
      hasEvaluated = false;
      updateDisplay();

    } else if (value === 'Ans') {
      if (hasEvaluated) expression = '';
      expression += 'Ans';
      hasEvaluated = false;
      updateDisplay();

    } else {
      if (skipInputButtons.includes(value)) return;

      if (hasEvaluated) expression = '';

      const funcs = ['sin', 'cos', 'tan', 'log', 'ln', '√'];
      if (funcs.includes(value)) {
        expression += value === '√' ? '√(' : `${value}(`;
      } else if (['π', 'e', '!'].includes(value)) {
        expression += value;
      } else if (value === '.') {
        const lastNumber = expression.split(/[^0-9.]/).pop();
        if (!lastNumber.includes('.')) {
          expression += '.';
        }
      } else {
        expression += value;
      }

      hasEvaluated = false;
      updateDisplay();
    }
  });
});

// === Keyboard Support ===
document.addEventListener('keydown', (e) => {
  const keyMap = {
    '*': '\u00d7', '/': '/', '+': '+', '-': '-', '.': '.', 'Enter': '=', 'Backspace': 'DEL',
  };

  if (!isNaN(e.key) || keyMap[e.key]) {
    const value = keyMap[e.key] || e.key;
    document.querySelectorAll('.buttons button').forEach(btn => {
      if (btn.textContent === value) btn.click();
    });
  }
});

// === Mode Toggle ===
modeToggle.addEventListener('click', () => {
  isDegMode = !isDegMode;
  modeToggle.textContent = isDegMode ? 'DEG' : 'RAD';
  modeToggle.classList.toggle('active', !isDegMode);
  updateDisplay();
});

// === Clear History ===
clearHistoryButton.addEventListener('click', () => {
  historyList.innerHTML = '';
  updateHistoryButtonText();
});

// === Base Conversion ===
function convertBase(baseLabel, base) {
  let val;
  if (hasEvaluated) {
    val = parseFloat(previousAnswer);
  } else {
    const result = evaluateExpression(expression);
    if (result === '' || isNaN(result)) {
      display.textContent = 'Invalid input';
      return;
    }
    val = parseFloat(result);
  }

  if (!isNaN(val)) {
    const intVal = Math.floor(val);
    display.textContent = `${baseLabel}: ${intVal.toString(base).toUpperCase()}`;
    display.classList.remove('preview');
    baseConverted = true;
  } else {
    display.textContent = 'Invalid input';
  }
}

document.getElementById('toBin').addEventListener('click', () => convertBase('BIN', 2));
document.getElementById('toOct').addEventListener('click', () => convertBase('OCT', 8));
document.getElementById('toHex').addEventListener('click', () => convertBase('HEX', 16));

// === Memory Functions ===
document.getElementById('ms').addEventListener('click', () => {
  const val = evaluateExpression(expression);
  if (!isNaN(val)) memory = val;
});

document.getElementById('mr').addEventListener('click', () => {
  const latestHistory = historyList.querySelector('li');
  if (latestHistory) {
    const resultMatch = latestHistory.textContent.match(/=\s*(.+)$/);
    if (resultMatch) {
      const recalledValue = resultMatch[1];
      display.textContent = recalledValue;
      expression += recalledValue;
      updateDisplay();
      baseConverted = true;
    }
  } else {
    display.textContent = 'No history';
    baseConverted = true;
  }
});

document.getElementById('mc').addEventListener('click', () => {
  memory = 0;
  if (historyList.firstChild) {
    historyList.removeChild(historyList.firstChild);
    updateHistoryButtonText();
  }
});

document.getElementById('mplus').addEventListener('click', () => {
  const val = evaluateExpression(expression);
  if (!isNaN(val)) {
    memory += val;
    display.textContent = memory;
    display.classList.remove('preview');
    addToHistory(`M+ (${val})`, memory);
    updateDisplay();
  }
});

document.getElementById('mminus').addEventListener('click', () => {
  const val = evaluateExpression(expression);
  if (!isNaN(val)) {
    memory -= val;
    display.textContent = memory;
    display.classList.remove('preview');
    addToHistory(`M- (${val})`, memory);
    updateDisplay();
  }
});

// === Initialize ===
updateHistoryButtonText();