// Синхронизация bc2 с редактором настроек.
//   npm i acorn   (один раз, в любой папке)   →   node tools/bc2-sync.mjs [путь к acorn.mjs]
// Берёт из bc2/index.html константы-таблицы (const X = [...] / {...}) и находит в них все значения,
// которые можно править: тексты, числа, флаги (в том числе внутри таблиц с кодом; сам код не трогается).
// После каждой такой константы вставляет вызов BC2_CFG("X", X) и пишет описание в functions/_bc2defaults.js.
// Запуск идемпотентен: прежние вставки удаляются и ставятся заново.
import fs from 'node:fs'; import vm from 'node:vm'; import { pathToFileURL } from 'node:url';
const acorn = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : 'acorn');
const FILE = new URL('../bc2/index.html', import.meta.url), OUT = new URL('../functions/_bc2defaults.js', import.meta.url);
const MAX_ONE = 80 * 1024;
const RUNTIME = '/*bc2cfg-runtime*/function BC2_CFG(n,t){try{var c=window.BC2_CFG_DATA,o=c&&c.bc2&&Object.prototype.hasOwnProperty.call(c.bc2,n)?c.bc2[n]:null;if(!o)return;if(o.m==="r"){var v=o.v;if(Array.isArray(t)&&Array.isArray(v)){t.length=0;Array.prototype.push.apply(t,v);}else if(t&&v&&typeof t==="object"&&typeof v==="object"&&!Array.isArray(t)&&!Array.isArray(v)){Object.keys(t).forEach(function(k){delete t[k];});Object.keys(v).forEach(function(k){t[k]=v[k];});}}else if(o.m==="p"){(o.s||[]).forEach(function(e){var p=e.p,x=t,i,k;if(!Array.isArray(p)||!p.length)return;for(i=0;i<p.length;i++){k=String(p[i]);if(k==="__proto__"||k==="constructor"||k==="prototype")return;}for(i=0;i<p.length-1;i++){if(x==null||typeof x!=="object")return;x=x[p[i]];}if(x==null||typeof x!=="object")return;k=p[p.length-1];if(!Object.prototype.hasOwnProperty.call(x,k)||typeof x[k]==="function"||(x[k]!==null&&typeof x[k]==="object"))return;x[k]=e.v;});}}catch(e){}}\n';

let html = fs.readFileSync(FILE, 'utf8');
html = html.replace(/;?\n?\/\*bc2cfg\*\/BC2_CFG\("[A-Za-z0-9_$]+",[A-Za-z0-9_$]+\);/g, '').replace(/\/\*bc2cfg-runtime\*\/function BC2_CFG[^\n]*\n/, '');

const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g; let m, main = null;
while ((m = re.exec(html))) { const code = m[1]; if (!main || code.length > main.code.length) main = { code, start: m.index + m[0].indexOf('>') + 1 }; }
const src = main.code;
const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });

const BADKEY = new Set(['__proto__', 'constructor', 'prototype']);
const code = n => ({ $code: src.slice(n.start, n.end).replace(/\s+/g, ' ').slice(0, 70) });
// выражение только из чисел и строк (например 110*12) — считаем и даём править как обычное значение
function constExpr(n) {
  if (n.type === 'Literal') return !n.regex && typeof n.value !== 'bigint';
  if (n.type === 'UnaryExpression') return ['-', '+'].includes(n.operator) && constExpr(n.argument);
  if (n.type === 'BinaryExpression') return ['+', '-', '*', '/', '%'].includes(n.operator) && constExpr(n.left) && constExpr(n.right);
  return false;
}
let locked;
function project(n) {
  if (n.type === 'TemplateLiteral' && n.expressions.length === 0) return n.quasis[0].value.cooked;
  if (constExpr(n)) { try { const v = vm.runInNewContext('(' + src.slice(n.start, n.end) + ')', Object.create(null), { timeout: 100 }); if (v === null || ['string', 'boolean'].includes(typeof v) || (typeof v === 'number' && Number.isFinite(v) && !Object.is(v, -0))) return v; } catch {} }
  if (n.type === 'ArrayExpression') return n.elements.map(e => { if (!e || e.type === 'SpreadElement') { locked++; return { $code: 'пропуск' }; } return project(e); });
  if (n.type === 'ObjectExpression') {
    const o = {};
    for (const p of n.properties) {
      if (p.type !== 'Property' || p.computed || p.kind !== 'init') { locked++; continue; }
      const k = p.key.type === 'Identifier' ? p.key.name : String(p.key.value);
      if (BADKEY.has(k)) { locked++; continue; }
      if (p.method || p.shorthand) { o[k] = code(p.value); locked++; continue; }
      o[k] = project(p.value);
    }
    return o;
  }
  locked++; return code(n);
}
const stats = v => { let leaves = 0, codes = 0; (function w(x) { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === 'object') { if ('$code' in x) codes++; else Object.values(x).forEach(w); } else leaves++; })(v); return { leaves, codes }; };

const found = [], seen = new Set();
for (const n of ast.body) {
  if (n.type !== 'VariableDeclaration' || n.kind !== 'const') continue;
  for (const d of n.declarations) {
    if (d.id.type !== 'Identifier' || !d.init || !['ArrayExpression', 'ObjectExpression'].includes(d.init.type) || seen.has(d.id.name)) continue;
    locked = 0; const value = project(d.init); const s = stats(value);
    if (!s.leaves || JSON.stringify(value).length > MAX_ONE) continue;
    seen.add(d.id.name);
    found.push({ name: d.id.name, end: n.end, line: src.slice(0, d.start).split('\n').length, pure: locked === 0 && s.codes === 0, leaves: s.leaves, codes: s.codes, value });
  }
}

let out = src;
for (const f of found.slice().sort((a, b) => b.end - a.end)) out = out.slice(0, f.end) + ';\n/*bc2cfg*/BC2_CFG("' + f.name + '",' + f.name + ');' + out.slice(f.end);
out = RUNTIME + out;
html = html.slice(0, main.start) + out + html.slice(main.start + src.length);
fs.writeFileSync(FILE, html);

const defaults = {}; for (const f of found.sort((a, b) => a.line - b.line)) defaults[f.name] = { line: f.line, pure: f.pure, leaves: f.leaves, codes: f.codes, value: f.value };
fs.writeFileSync(OUT, '// Создано tools/bc2-sync.mjs — не править вручную.\nexport default ' + JSON.stringify(defaults) + ';\n');
const pure = found.filter(f => f.pure).length;
console.log(`bc2-sync: таблиц ${found.length} (чистых данных ${pure}, с кодом ${found.length - pure}), значений ${found.reduce((a, f) => a + f.leaves, 0)}, defaults ${Math.round(fs.statSync(OUT).size / 1024)} КБ`);
