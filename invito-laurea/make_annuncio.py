import sys, io
src_path, out_path = sys.argv[1], sys.argv[2]
s = io.open(src_path, encoding="utf-8").read()

def rep(old, new):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit("count %d for: %r" % (n, old[:90]))
    s = s.replace(old, new)

def rep_between(start, end, new):
    global s
    i = s.index(start); j = s.index(end, i)
    s = s[:i] + new + s[j:]

rep("<title>La Sentenza di LBS</title>", "<title>Annuncio di LBS</title>")
rep("Tribunale dell'Universo · Atto di convocazione", "Tribunale dell'Universo · Annuncio solenne")
rep("l'Universo ha emesso una sentenza che ti riguarda.", "l'Universo ha un annuncio da farti.")
rep("<small>per aprire la sentenza</small>", "<small>per aprire l'annuncio</small>")
rep('aria-label="Apri l\'occhio e scopri la sentenza"', 'aria-label="Apri l\'occhio e scopri l\'annuncio"')
rep("Salta il rituale e leggi l'invito", "Salta il rituale e leggi l'annuncio")
rep("hidden>Leggi la sentenza</button>", "hidden>Leggi l'annuncio</button>")

rep_between('    <section aria-labelledby="prog-title">', '    <section class="code"', '''    <section aria-labelledby="prog-title">
      <div class="section-head">
        <p class="eyebrow">Segna la data</p>
        <h2 id="prog-title"><span data-k="giornoCap"></span></h2>
      </div>
      <ol class="program">
        <li>
          <p class="time" data-k="procOre"></p>
          <div>
            <h3>Proclamazione</h3>
            <p><b data-k="procLuogo"></b>, <span data-k="procIndirizzo"></span></p>
            <p class="aside">Il momento solenne in cui LBS diventa Dottoressa. Tu, ovunque tu sia, pensala forte.</p>
          </div>
        </li>
      </ol>
      <div class="row">
        <a class="cta" id="gcal-proc" target="_blank" rel="noopener">Segna la data in calendario</a>
      </div>
    </section>

''')

rep_between('      <article class="art">\n        <h3><span>Art. 1</span>', '      <div class="final">', '''      <article class="art">
        <h3><span>Art. 1</span>Dell'annuncio</h3>
        <p>Il <span data-k="giornoBreve"></span>, a <span data-k="procLuogo"></span>, l'Universo proclama LBS Dottoressa in Giurisprudenza.</p>
      </article>
      <article class="art">
        <h3><span>Art. 2</span>Della distanza</h3>
        <p>La lontananza non costituisce impedimento: chi è lontano partecipa con il pensiero, che ha piena efficacia giuridica.</p>
      </article>
      <article class="art">
        <h3><span>Art. 3</span>Dell'ora esatta</h3>
        <p>Alle <span data-k="procInizio"></span> si raccomanda di incrociare le dita, ovunque ci si trovi.</p>
      </article>
      <article class="art">
        <h3><span>Art. 4</span>Della benedizione</h3>
        <p>Ogni augurio inviato alla Dottoressa vale come scudo contro il malocchio.</p>
      </article>
      <article class="art">
        <h3><span>Art. 5</span>Del brindisi</h3>
        <p>Il brindisi a distanza è consentito, anzi caldamente consigliato.</p>
      </article>
''')

rep('''<p class="eyebrow">Comparsa di risposta</p>
        <h2 id="pact-title">Il Patto con l'Universo</h2>
        <p>Conferma entro il <strong data-k="rsvp"></strong>. Prima firmi, più le stelle ti saranno favorevoli.</p>''',
'''<p class="eyebrow">Partecipazione a distanza</p>
        <h2 id="pact-title">La Benedizione a distanza</h2>
        <p>Non serve esserci per far arrivare la tua energia: scegli un portafortuna, firma e mandalo alla Dottoressa.</p>''')

rep_between('        <div class="field">\n          <span class="lbl" id="proc-lbl">', '        <div class="field">\n          <label for="p-msg">', '''        <div class="field">
          <span class="lbl" id="dono-lbl">Il tuo portafortuna<small>Scegli cosa mandare alla Dottoressa per il grande giorno</small></span>
          <div class="choices" role="radiogroup" aria-labelledby="dono-lbl">
            <label class="opt"><input type="radio" name="dono" id="dono-fortuna" value="fortuna"><span><b>Fortuna</b><small>Quadrifogli a pioggia</small></span></label>
            <label class="opt"><input type="radio" name="dono" id="dono-protezione" value="protezione"><span><b>Protezione</b><small>Scudo contro il malocchio</small></span></label>
            <label class="opt"><input type="radio" name="dono" id="dono-stelle" value="stelle"><span><b>Stelle favorevoli</b><small>Pianeti tutti allineati</small></span></label>
            <label class="opt"><input type="radio" name="dono" id="dono-brindisi" value="brindisi"><span><b>Brindisi</b><small>Un calice alzato da lontano</small></span></label>
          </div>
        </div>
''')

rep("<small>La firma comparirà sul patto e sulla tua sentenza.</small>", "<small>La firma comparirà sulla tua benedizione.</small>")
rep(">Sigilla il patto</button>", ">Sigilla la benedizione</button>")
rep('<p class="eyebrow">Patto sigillato · Ultimo passo</p>', '<p class="eyebrow">Benedizione sigillata · Ultimo passo</p>')
rep("hidden>Invia il patto a LBS su WhatsApp</a>", "hidden>Invia la benedizione a LBS su WhatsApp</a>")
rep('id="copy-pact">Copia il testo del patto</button>', 'id="copy-pact">Copia il testo della benedizione</button>')
rep('aria-label="Testo del patto da copiare"', 'aria-label="Testo della benedizione da copiare"')
rep('''<h3>La tua sentenza</h3>
          <p>Dentro ci sono orari e indirizzi: salvala nelle foto e non te li scorderai.</p>
          <img id="share-img" alt="La tua sentenza: Dottoressa LBS, il programma del giorno e la tua firma" hidden>''',
'''<h3>Il tuo annuncio</h3>
          <p>Dentro ci sono data e ora: salvalo nelle foto e quel giorno ricordati di pensarla.</p>
          <img id="share-img" alt="Il tuo annuncio: Dottoressa LBS, data e ora della proclamazione e la tua firma" hidden>''')
rep('id="edit-pact">Modifica il patto</button>', 'id="edit-pact">Modifica la benedizione</button>')
rep(".opt b { font-family: var(--f-display); font-weight: 500; font-size: 21px; }",
    ".opt b { font-family: var(--f-display); font-weight: 500; font-size: 21px; }\n.opt small { display: block; margin-top: 2px; font-style: italic; font-size: 15px; line-height: 1.3; color: var(--muted); }")

rep('const STORE_KEY = "lbs-pact-v2";', 'const STORE_KEY = "lbs-annuncio-v1";')
rep("  festaOra: hm(F0),", "  procInizio: hm(P0),\n  festaOra: hm(F0),")
rep('const mapsUrl = (q) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);\n$("#maps").href = mapsUrl(CONFIG.festa.mappa);\n$("#maps-proc").href = mapsUrl(CONFIG.proclamazione.mappa);\n', "")
rep_between('$("#gcal-festa").href', '\n\n/* ---------- Firma', '')
rep('"Laurea in Giurisprudenza della Dottoressa LBS.", CONFIG.proclamazione.luogo',
    '"Oggi LBS diventa Dottoressa in Giurisprudenza: incrocia le dita e mandale un pensiero.", CONFIG.proclamazione.luogo')

rep_between('document.querySelectorAll(\'input[name="proc"], input[name="festa"]\')', '\nlet currentPact = null', r'''const DONI = {
  fortuna: { label: "Fortuna", emoji: "🍀", frase: "ti mando tutta la fortuna dell'Universo" },
  protezione: { label: "Protezione dal malocchio", emoji: "🧿", frase: "ti mando uno scudo contro il malocchio" },
  stelle: { label: "Stelle favorevoli", emoji: "✨", frase: "ti mando i pianeti tutti allineati" },
  brindisi: { label: "Un brindisi a distanza", emoji: "🥂", frase: "alzerò un calice per te da lontano" }
};
function shortStatus(p) { const d = DONI[p.dono]; return "Ha inviato: " + (d ? d.label : "una benedizione"); }
function messageText(p) {
  const d = DONI[p.dono] || DONI.fortuna;
  return `⚖️ BENEDIZIONE A DISTANZA n. ${p.rep}\n`
    + `Da: ${p.name}\n`
    + `${d.emoji} ${d.label}: ${d.frase}\n`
    + (p.msg ? `💬 ${p.msg}\n` : "")
    + `\nPer la proclamazione della Dottoressa LBS, ${T.giorno}, ore ${T.procOre}.`;
}
''')

rep("Premi il pulsante e poi <strong>Invia</strong> su WhatsApp: solo così LBS riceve la tua conferma.",
    "Premi il pulsante e poi <strong>Invia</strong> su WhatsApp: solo così la tua benedizione arriva a LBS.")
rep("Copia il testo del patto e <strong>incollalo nella chat con LBS</strong>: solo così riceve la tua conferma.",
    "Copia il testo della benedizione e <strong>incollalo nella chat con LBS</strong>: solo così le arriva.")
rep('  const proc = radioVal("proc"), festa = radioVal("festa");', '  const dono = radioVal("dono");')
rep('  if (!proc || !festa) { err.textContent = "Dimmi se ci sarai alla proclamazione e alla festa: all\'Universo servono entrambe le risposte."; return; }',
    '  if (!dono) { err.textContent = "Scegli un portafortuna: l\'Universo vuole sapere cosa mandi."; return; }')
rep('"Manca la firma. Senza firma il patto è nullo."', '"Manca la firma. Senza firma la benedizione non parte."')
rep("    name, proc, festa,", "    name, dono,")
rep('    $("#proc-" + p.proc).checked = true;\n    $("#festa-" + p.festa).checked = true;\n    $("#warn").hidden = !(p.proc === "no" || p.festa === "no");',
    '    if (p.dono && $("#dono-" + p.dono)) $("#dono-" + p.dono).checked = true;')
rep("if (p && p.name && p.sig && p.proc && p.festa)", "if (p && p.name && p.sig && p.dono)")

rep("TRIBUNALE DELL'UNIVERSO · SENTENZA", "TRIBUNALE DELL'UNIVERSO · ANNUNCIO")
rep_between("    const fy = CONFIG.proclamazione.luogo ? 1416 : 1395;", "    const tx = 130,", '''    c.fillStyle = "#f1dfae"; c.font = 'italic 400 40px "EB Garamond", Garamond, Georgia, serif';
    c.fillText("Ovunque tu sia, alle " + T.procInizio + " incrocia le dita.", 540, 1432);

''')
rep("const tx = 130, ty = 1570, tw = 820, th = 240;", "const tx = 130, ty = 1490, tw = 820, th = 240;")
rep('const rep = "PATTO N. " + p.rep;', 'const rep = "BENEDIZIONE N. " + p.rep;')
rep("+ toRoman(year), 540, 1862, 6);", "+ toRoman(year), 540, 1782, 6);")
rep("const W = 1080, H = 1380,", "const W = 1080, H = 1300,")

# --- Annuncio senza orari: resta solo la data ---
rep('''        <li>
          <p class="time" data-k="procOre"></p>
          <div>
            <h3>Proclamazione</h3>''', '''        <li style="grid-template-columns: minmax(0, 1fr)">
          <div>
            <h3>Proclamazione</h3>''')
rep('''<h3><span>Art. 3</span>Dell'ora esatta</h3>
        <p>Alle <span data-k="procInizio"></span> si raccomanda di incrociare le dita, ovunque ci si trovi.</p>''',
    '''<h3><span>Art. 3</span>Del gran giorno</h3>
        <p>Il <span data-k="giornoBreve"></span> si raccomanda di incrociare le dita, ovunque ci si trovi.</p>''')
rep('<p class="count-done" id="count-done" hidden>I pianeti si sono allineati. È Dottoressa.</p>',
    '<p class="count-done" id="count-done" hidden>Il gran giorno è arrivato. Incrocia le dita.</p>')
rep("  let ms = P0 - new Date();", "  let ms = new Date(P0.getFullYear(), P0.getMonth(), P0.getDate()) - new Date();")
rep_between('$("#gcal-proc").href = gcal(', '\n', '''{
  const d0 = new Date(P0.getFullYear(), P0.getMonth(), P0.getDate()), d1 = new Date(d0.getTime() + 864e5);
  const day = (d) => d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  $("#gcal-proc").href = "https://calendar.google.com/calendar/render?action=TEMPLATE"
    + "&text=" + encodeURIComponent("Laurea della Dottoressa LBS")
    + "&dates=" + day(d0) + "/" + day(d1)
    + "&details=" + encodeURIComponent("Oggi LBS diventa Dottoressa in Giurisprudenza: incrocia le dita e mandale un pensiero.");
}''')
rep("c.fillText(`${T.giornoCap} · ore ${T.procOre}`, 540, 1306);", "c.fillText(T.giornoCap, 540, 1306);")
rep('c.fillText("Ovunque tu sia, alle " + T.procInizio + " incrocia le dita.", 540, 1432);',
    'c.fillText("Ovunque tu sia, quel giorno incrocia le dita.", 540, 1432);')
rep("+ `\\nPer la proclamazione della Dottoressa LBS, ${T.giorno}, ore ${T.procOre}.`;",
    "+ `\\nPer la proclamazione della Dottoressa LBS, ${T.giorno}.`;")
rep('inizio: "2026-12-04T10:00:00", fine: "2026-12-04T12:00:00", luogo: "Palazzo Bo"',
    'inizio: "2026-12-04T00:00:00", fine: "2026-12-04T23:59:00", luogo: "Palazzo Bo"')
for leftover in ['data-k="procOre"', 'data-k="procInizio"', 'T.procOre', 'T.procInizio', 'gcal("']:
    if leftover in s:
        raise SystemExit("orario rimasto: " + leftover)

for leftover in ['id="warn"', 'id="maps"', 'gcal-festa', 'radioVal("proc")', 'p.festa']:
    if leftover in s:
        raise SystemExit("leftover: " + leftover)
io.open(out_path, "w", encoding="utf-8").write(s)
print("ok")
