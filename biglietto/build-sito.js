// Crea la versione autonoma (sito) del biglietto, pronta da caricare su GitHub Pages.
// Uso: node build-sito.js [cartella-di-uscita]   (default: ./sito)
// L'indirizzo pubblico previsto è https://lindabs.github.io/biglietto/
const fs = require('fs');
const path = require('path');
const outDir = process.argv[2] || path.join(__dirname, 'sito');
const BASE = 'https://lindabs.github.io/biglietto/';

const lines = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').split('\n');
lines.shift(); // il <title> dell'artifact, sostituito qui sotto
const favicon = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#6b1430"/>' +
  '<text x="32" y="43" font-family="Georgia,serif" font-style="italic" font-size="30" fill="#efd6b8" text-anchor="middle">L</text></svg>');

const head = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>LBS · Biglietto da visita</title>
<meta name="description" content="Idee, progetti ed eventi che prendono forma e diventano esperienze. Gira il biglietto e scopri il mondo di LBS.">
<meta property="og:title" content="LBS · Dall'idea all'identità">
<meta property="og:description" content="Gira il biglietto e scopri il mondo che c'è dietro.">
<meta property="og:type" content="website">
<meta property="og:url" content="${BASE}">
<meta property="og:image" content="${BASE}anteprima.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#22050e">
<link rel="icon" href="${favicon}">
<style>[hidden]{display:none!important}img{max-width:100%}:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}</style>
</head>
<body>
`;
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), head + lines.join('\n') + '\n</body>\n</html>\n');
console.log('scritto', path.join(outDir, 'index.html'));
