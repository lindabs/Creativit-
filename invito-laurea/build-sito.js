// Crea sito/index.html: la versione autonoma dell'invito, da pubblicare su qualsiasi hosting.
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/index.html', 'utf8');
const lines = src.split('\n');
const titleLine = lines.shift(); // <title>…</title>
const head = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${titleLine}
<meta name="description" content="L'Universo ha emesso una sentenza che ti riguarda. Apri, tocca l'occhio e firma il patto.">
<meta property="og:title" content="L'Universo ha emesso una sentenza che ti riguarda">
<meta property="og:description" content="Tocca l'occhio, scopri la sentenza e firma il patto con la Dottoressa LBS.">
<meta property="og:type" content="website">
<meta name="theme-color" content="#0b0a1f">
<style>[hidden]{display:none!important}body{margin:0}img{max-width:100%}:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}</style>
</head>
<body>
`;
fs.writeFileSync(__dirname + '/sito/index.html', head + lines.join('\n') + '\n</body>\n</html>\n');
console.log('ok');
