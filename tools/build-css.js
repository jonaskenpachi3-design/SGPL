#!/usr/bin/env node
/*
 * Compilador mínimo de SCSS para o SGPL-TI Local.
 * Entende só o subconjunto usado em scss/: @use "x" as *, $variáveis, aninhamento com &,
 * @mixin/@include sem argumentos, @media (inclusive dentro de regras) e @keyframes.
 * Para o Sass completo, use: npm install && npm run css:sass
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'scss');
const OUT = path.join(__dirname, '..', 'css', 'main.css');
const seen = new Set();
const vars = {};
const mixins = {};

function strip(s) {
  return s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'(])\/\/.*$/gm, '$1');
}
function inline(src) {
  return src.replace(/@use\s+["']([^"']+)["']\s+as\s+\*\s*;/g, (m, name) => {
    if (seen.has(name)) return '';
    seen.add(name);
    return inline(strip(fs.readFileSync(path.join(ROOT, '_' + name + '.scss'), 'utf8')));
  });
}
function subst(s) {
  return s.replace(/\$([A-Za-z0-9_-]+)/g, (m, n) => {
    if (!(n in vars)) throw new Error('Variável não definida: $' + n);
    return vars[n];
  });
}

function parse(src) {
  let i = 0;
  function block() {
    const nodes = [];
    while (i < src.length) {
      while (i < src.length && /\s/.test(src[i])) i++;
      if (i >= src.length) break;
      if (src[i] === '}') { i++; return nodes; }
      const c = [['{', src.indexOf('{', i)], [';', src.indexOf(';', i)], ['}', src.indexOf('}', i)]]
        .filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1])[0];
      if (!c) break;
      const [ch, pos] = c;
      const text = src.slice(i, pos).trim();
      if (ch === '{') {
        i = pos + 1;
        const kids = block();
        if (text.startsWith('@mixin')) mixins[text.replace('@mixin', '').trim()] = kids;
        else nodes.push({ type: 'rule', pre: text, kids });
      } else {
        i = ch === ';' ? pos + 1 : pos;
        if (!text) continue;
        if (text.startsWith('$')) {
          const k = text.indexOf(':');
          vars[text.slice(1, k).trim()] = subst(text.slice(k + 1).replace(/!default/, '').trim());
        } else if (text.startsWith('@include')) {
          nodes.push({ type: 'include', name: text.replace('@include', '').trim() });
        } else {
          const k = text.indexOf(':');
          nodes.push({ type: 'decl', prop: text.slice(0, k).trim(), value: subst(text.slice(k + 1).trim()) });
        }
      }
    }
    return nodes;
  }
  return block();
}

function expand(nodes) {
  const out = [];
  for (const n of nodes) {
    if (n.type === 'include') {
      if (!mixins[n.name]) throw new Error('Mixin não definido: ' + n.name);
      out.push(...expand(mixins[n.name]));
    } else out.push(n);
  }
  return out;
}
function resolve(pre, parents) {
  const parts = pre.split(',').map(s => s.trim()).filter(Boolean);
  const res = [];
  for (const p of parts) {
    if (!parents) { res.push(p); continue; }
    for (const par of parents) res.push(p.includes('&') ? p.split('&').join(par) : par + ' ' + p);
  }
  return res;
}

const rules = [];
function emit(nodes, sels, media) {
  let cur = null;
  const flush = () => { if (cur && cur.decls.length) rules.push(cur); cur = null; };
  for (const n of expand(nodes)) {
    if (n.type === 'decl') {
      if (!sels) throw new Error('Declaração fora de regra: ' + n.prop);
      if (!cur) cur = { media, sels, decls: [] };
      cur.decls.push(n);
    } else {
      flush();
      if (n.pre.startsWith('@media')) emit(n.kids, sels, media.concat(subst(n.pre.slice(6).trim())));
      else if (n.pre.startsWith('@keyframes')) rules.push({ media, keyframes: n.pre, kids: n.kids });
      else emit(n.kids, resolve(n.pre, sels), media);
    }
  }
  flush();
}

const src = inline(strip(fs.readFileSync(path.join(ROOT, 'main.scss'), 'utf8')));
emit(parse(src), null, []);

const fmt = (decls, ind) => decls.map(d => `${ind}${d.prop}: ${d.value};`).join('\n');
let css = '/* Gerado por tools/build-css.js a partir de scss/main.scss. Não edite este arquivo. */\n';
let openMedia = null;
for (const r of rules) {
  const key = r.media.join(' and ');
  if (key !== openMedia) {
    if (openMedia) css += '}\n';
    openMedia = key;
    css += key ? `\n@media ${r.media.join(' and ')} {\n` : '\n';
  }
  const ind = key ? '  ' : '';
  if (r.keyframes) {
    css += `${ind}${r.keyframes} {\n`;
    for (const k of expand(r.kids)) css += `${ind}  ${k.pre} {\n${fmt(expand(k.kids), ind + '    ')}\n${ind}  }\n`;
    css += `${ind}}\n`;
  } else {
    css += `${ind}${r.sels.join(',\n' + ind)} {\n${fmt(r.decls, ind + '  ')}\n${ind}}\n`;
  }
}
if (openMedia) css += '}\n';
fs.writeFileSync(OUT, css);
console.log('css/main.css gerado (' + css.split('\n').length + ' linhas)');
