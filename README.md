# SGPL-TI Local

Abra `index.html` no navegador (duplo clique). Os dados ficam no navegador (localStorage, chave `sgpl-ti-local-v1`); use "Dados e backup" para exportar.

## Estilos
- Fonte: `scss/` (parciais `_tokens`, `_base`, `_layout`, `_components`, `_dashboard`, `_print`, `main.scss`).
- Gerar `css/main.css`: `node tools/build-css.js` (compilador simples, sem dependências) ou, com internet, `npm install && npm run css:sass` (Sass oficial).
