// Crea le versioni autonome (sito) dell'invito e dell'annuncio.
// Uso: node build-sito.js [cartella-di-uscita]   (default: ./sito)
const fs = require('fs');
const path = require('path');
const outRoot = process.argv[2] || path.join(__dirname, 'sito');
const pages = [
  { src: 'index.html', out: 'index.html',
    desc: "L'Universo ha emesso una sentenza che ti riguarda. Apri, tocca l'occhio e firma il patto.",
    ogTitle: "L'Universo ha emesso una sentenza che ti riguarda",
    ogDesc: "Tocca l'occhio, scopri la sentenza e firma il patto con la Dottoressa LBS." },
  { src: 'annuncio.html', out: 'annuncio/index.html',
    desc: "L'Universo ha un annuncio da farti. Apri, tocca l'occhio e manda la tua benedizione.",
    ogTitle: "L'Universo ha un annuncio da farti",
    ogDesc: "Tocca l'occhio, scopri l'annuncio e manda una benedizione a distanza alla Dottoressa LBS." }
];
for (const pg of pages) {
  const lines = fs.readFileSync(path.join(__dirname, pg.src), 'utf8').split('\n');
  const titleLine = lines.shift();
  const head = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${titleLine}
<meta name="description" content="${pg.desc}">
<meta property="og:title" content="${pg.ogTitle}">
<meta property="og:description" content="${pg.ogDesc}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#0b0a1f">
<style>[hidden]{display:none!important}body{margin:0}img{max-width:100%}:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}</style>
</head>
<body>
`;
  const out = path.join(outRoot, pg.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, head + lines.join('\n') + '\n</body>\n</html>\n');
  console.log('scritto', out);
}
