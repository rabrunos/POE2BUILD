'use strict';
// Runs only in a disposable worker. A costly user pattern must not block map input.
function treeMatcher(input) {
  const raw = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, '')
    .replace(/[“”]/g, '"')
    .trim();
  const oil = /^oil:/i.test(raw);
  const s = raw.replace(/^oil:\s*/i, '');
  if (!s) return (_, recipe) => !oil || !!recipe;
  let i = 0;
  const bad = () => {
    throw new Error('invalid');
  };
  const skip = () => {
    while (/\s/.test(s[i])) i++;
  };
  function token() {
    const quote = s[i] === '"' || s[i] === '/' ? s[i++] : null;
    let term = '',
      bracket = false;
    for (; i < s.length; i++) {
      const c = s[i];
      if (c === '\\' && i + 1 < s.length) {
        term += c + s[++i];
        continue;
      }
      if (quote && c === quote) break;
      if (!quote && !bracket) {
        if (/[\s|()&]/.test(c)) break;
        if (
          c === '+' &&
          term &&
          !/(?:%[dwas]|\\[dws]|\]|\.)$/i.test(term) &&
          /[\p{L}"(]/u.test(s[i + 1] || '')
        )
          break;
      }
      if (c === '[') bracket = true;
      if (c === ']') bracket = false;
      term += c;
    }
    if (!term || (quote && s[i++] !== quote)) bad();
    const negative = term.startsWith('!') && quote === '"';
    if (negative) term = term.slice(1);
    if (quote !== '/') {
      term = term
        .replace(
          /%([dDwWsSaAxX%.+*?^$()[\]-])/g,
          (_, k) =>
            ({
              a: '[a-z]',
              A: '[^a-z]',
              x: '[a-f0-9]',
              X: '[^a-f0-9]',
              '%': '%',
            })[k] || '\\' + k,
        )
        .replace(/^\+(?=\d|$)/, '\\+');
    }
    const rx = new RegExp(term, 'im');
    return (text) => negative !== rx.test(text);
  }
  function atom() {
    skip();
    if (s[i] === '!' || s[i] === '-') {
      i++;
      const next = atom();
      return (x) => !next(x);
    }
    if (s[i] === '(') {
      i++;
      const inside = or();
      skip();
      if (s[i++] !== ')') bad();
      return inside;
    }
    return token();
  }
  function and() {
    const rules = [atom()];
    skip();
    while (i < s.length && s[i] !== ')' && s[i] !== '|') {
      if (s[i] === '&' || (s[i] === '+' && !/\d/.test(s[i + 1]))) i++;
      rules.push(atom());
      skip();
    }
    return (x) => rules.every((f) => f(x));
  }
  function or() {
    const rules = [and()];
    while (s[i] === '|') {
      i++;
      rules.push(and());
    }
    return (x) => rules.some((f) => f(x));
  }
  const matches = or();
  if (i !== s.length) bad();
  return (text, recipe) => (oil ? !!recipe && matches(recipe) : matches(text));
}
self.onmessage = ({ data: { query, rows } }) => {
  try {
    const match = treeMatcher(query);
    self.postMessage(rows.filter(([, text, recipe]) => match(text, recipe)).map(([id]) => id));
  } catch {
    self.postMessage(null);
  }
};
