
// ─── PHASE 1: TOKENIZER ───────────────────────────────────────────────────────
function tokenize(input) {
  let tokens = [];
  let i = 0;

  while (i < input.length) {
    let char = input[i];

    if (char === ' ') { i++; continue; }

    if (!isNaN(parseInt(char))) {
      let num = '';
      while (i < input.length && !isNaN(parseInt(input[i]))) {
        num += input[i];
        i++;
      }
      tokens.push({ type: 'NUMBER', value: parseInt(num), lexeme: num });
      continue;
    }

    if ('+-*/'.includes(char)) {
      tokens.push({ type: 'OPERATOR', value: char, lexeme: char });
      i++; continue;
    }

    if (char === '(' || char === ')') {
      tokens.push({ type: 'PAREN', value: char, lexeme: char });
      i++; continue;
    }

    throw new Error('Unknown character: ' + char);
  }

  return tokens;
}

// ─── PHASE 2: PARSER ─────────────────────────────────────────────────────────
function parse(tokens) {
  let i = 0;

  function parseExpression() {
    let left = parseTerm();
    while (i < tokens.length && (tokens[i].value === '+' || tokens[i].value === '-')) {
      let operator = tokens[i].value;
      i++;
      let right = parseTerm();
      left = { operator, left, right };
    }
    return left;
  }

  function parseTerm() {
    let left = parsePrimary();
    while (i < tokens.length && (tokens[i].value === '*' || tokens[i].value === '/')) {
      let operator = tokens[i].value;
      i++;
      let right = parsePrimary();
      left = { operator, left, right };
    }
    return left;
  }

  function parsePrimary() {
    let token = tokens[i];
    if (token.type === 'NUMBER') { i++; return { value: token.value }; }
    if (token.value === '(') {
      i++;
      let result = parseExpression();
      i++;
      return result;
    }
    throw new Error('Unexpected token: ' + token.value);
  }

  return parseExpression();
}

// ─── PHASE 3: EVALUATOR ──────────────────────────────────────────────────────
function evaluate(node) {
  if (node.value !== undefined) return node.value;
  let left  = evaluate(node.left);
  let right = evaluate(node.right);
  switch (node.operator) {
    case '+': return left + right;
    case '-': return left - right;
    case '*': return left * right;
    case '/': return left / right;
  }
}

// ─── PARSE TREE LAYOUT ───────────────────────────────────────────────────────
function layoutTree(node, depth = 0, counter = { val: 0 }) {
  let id = counter.val++;
  let label = node.operator || String(node.value);
  let children = [];
  if (node.operator) {
    children.push(layoutTree(node.left,  depth + 1, counter));
    children.push(layoutTree(node.right, depth + 1, counter));
  }
  return { id, label, depth, children };
}

function assignX(node, nextLeaf = { val: 0 }) {
  if (node.children.length === 0) {
    node.x = nextLeaf.val++;
  } else {
    node.children.forEach(c => assignX(c, nextLeaf));
    node.x = (node.children[0].x + node.children[node.children.length - 1].x) / 2;
  }
}

function collectNodes(node, all = []) {
  all.push(node);
  node.children.forEach(c => collectNodes(c, all));
  return all;
}

function drawTree(root) {
  assignX(root);
  const nodes    = collectNodes(root);
  const maxDepth = Math.max(...nodes.map(n => n.depth));
  const maxX     = Math.max(...nodes.map(n => n.x));
  const W        = Math.max(400, (maxX + 1) * 80);
  const H        = (maxDepth + 1) * 80 + 40;
  const xScale   = (W - 60) / Math.max(maxX, 1);
  const yStep    = 70;

  let edges = '', circles = '';

  nodes.forEach(n => {
    const cx = 30 + n.x * xScale;
    const cy = 30 + n.depth * yStep;

    n.children.forEach(c => {
      const cx2 = 30 + c.x * xScale;
      const cy2 = 30 + c.depth * yStep;
      edges += `<line x1="${cx}" y1="${cy}" x2="${cx2}" y2="${cy2}" stroke="#d1d5db" stroke-width="1.5"/>`;
    });

    circles += `
      <circle cx="${cx}" cy="${cy}" r="20" fill="white" stroke="#374151" stroke-width="1.5"/>
      <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central"
            font-family="monospace" font-size="13" font-weight="600" fill="#111827">${n.label}</text>`;
  });

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    ${edges}${circles}
  </svg>`;
}

// ─── COMPILE ─────────────────────────────────────────────────────────────────
function compile() {
  const input = document.getElementById('exprInput').value.trim();
  if (!input) return;

  try {
    const tokens = tokenize(input);
    const tree   = parse(tokens);
    const result = evaluate(tree);

    // Lexemes
    document.getElementById('lexemesOut').innerHTML =
      tokens.map(t => `<span class="inline-block border border-gray-300 rounded px-2 py-0.5 mr-1 mb-1 text-gray-700">${t.lexeme}</span>`).join('');

    // Tokens table
    document.getElementById('tokensOut').innerHTML =
      `<table class="text-sm border-collapse w-full">
        <thead>
          <tr class="text-left text-xs text-gray-400">
            <th class="pr-6 pb-1">#</th>
            <th class="pr-6 pb-1">Lexeme</th>
            <th class="pr-6 pb-1">Type</th>
            <th class="pb-1">Value</th>
          </tr>
        </thead>
        <tbody>
          ${tokens.map((t, i) => `
            <tr class="border-t border-gray-100">
              <td class="pr-6 py-1 text-gray-400">${i + 1}</td>
              <td class="pr-6 py-1">${t.lexeme}</td>
              <td class="pr-6 py-1 text-gray-500">${t.type}</td>
              <td class="py-1">${t.value}</td>
            </tr>`).join('')}
        </tbody>
      </table>`;

    // Parse Tree
    document.getElementById('treeOut').innerHTML =
      `<div class="overflow-x-auto">${drawTree(layoutTree(tree))}</div>`;

    // Result
    document.getElementById('resultOut').innerHTML =
      `<span class="text-3xl font-bold text-gray-900">${result}</span>
       <span class="text-gray-400 ml-3 text-sm">${input} = ${result}</span>`;

  } catch (e) {
    ['lexemesOut','tokensOut','treeOut','resultOut'].forEach(id => {
      document.getElementById(id).innerHTML = `<span class="text-red-500">Error: ${e.message}</span>`;
    });
  }
}

function loadExample(expr) {
  document.getElementById('exprInput').value = expr;
  compile();
}

document.getElementById('exprInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') compile();
});
