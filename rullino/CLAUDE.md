# Il rullino di Linda — contesto del progetto

Web app tipo "macchina fotografica usa e getta" per **tutta la giornata di laurea di Linda**, venerdì **4 dicembre 2026** a Padova: proclamazione al mattino a Palazzo Bo, festa alle 19 da "Agli Amici" (via Belzoni 22). Circa **17 ospiti**: alcuni vengono solo al mattino, altri solo la sera, altri a entrambe. Il progetto è ispirato all'app Werol, ma è una **web app senza installazione**: chi deve scaricare un'app di solito rinuncia.

**Obiettivo principale:** raccogliere quante più foto **belle di Linda** possibile, da postare il giorno dopo, e rendere lo sviluppo un **momento della festa**.

## Decisioni prese (non cambiarle senza chiedere)

- **Flusso:** l'ospite scansiona il QR, inserisce il nome (una sola volta, salvato nel localStorage) e si apre la fotocamera **nativa** del telefono (`<input type=file capture=environment>`). Niente fotocamera finta nella pagina.
- **Due rullini** (`RULLINI` in config): **proclamazione**, 10 scatti fino alle 17:00, e **festa**, 15 scatti dalle 17:00 allo sviluppo. Il rullino attivo dipende dall'ora del server; alle 17 i telefoni passano da soli al nuovo rullino. Gli scatti avanzati non passano al rullino dopo. Contati per dispositivo e per rullino nel localStorage (`used_<id>`). Solo lo scatto confermato consuma: **"Rifai" è gratis**.
- **Apertura** alle 7:30 del 4/12 (`APERTURA`, controllo solo lato client; chi ha la regia lo vede sempre aperto). Prima si vede una schermata con il conto alla rovescia.
- **Missioni per rullino**: 10 per la mattina (Palazzo Bo, proclamazione, corona, papiro, coro, famiglia) e 15 per la festa, quasi tutte centrate su Linda. Si possono cambiare con "Cambia missione" (a caso) oppure con **"📋 Scegli dalla lista"**, che mostra le missioni del rullino ancora da fare, personali comprese, per i momenti chiave (papiro, proclamazione, coro). Le d'oro restano nascoste. Quelle già fatte non si ripetono. Ogni rullino ha le sue **missioni d'oro** ✨ (rare, circa 1 su 15, non si ottengono con "Cambia"); le **missioni personali** 💌 valgono in tutti i rullini.
- **Orari** sempre in ora italiana (`Europe/Rome`), qualunque sia il fuso del telefono.
- **Galleria, Rivivi e provino divisi in capitoli** (Capitolo I · Proclamazione, Capitolo II · Festa). Un solo sviluppo, un solo podio e una sola candidata per ospite per tutta la giornata.
- **Nessuno vede le foto prima dello sviluppo.**
- **Sviluppo dal vivo, uno solo a fine festa:** Linda usa il **link di regia** (`?regia=CODICE`): 🎬, poi "Sviluppa" con doppio tocco. Il server fissa lo sviluppo a `now() + 30 s` e tutti i telefoni mostrano un **countdown sincronizzato** sull'ora del server. Allo zero parte la **camera oscura** e poi la galleria si "sviluppa". L'**ora di riserva** è mezzanotte, se nessuno preme.
- **Podio:** **niente proiezione** (al locale non si può proiettare) e **niente voto degli ospiti**. Ogni ospite **candida ⭐ una sola foto**, la sua migliore, mentre scatta (si può cambiare fino allo sviluppo). Linda guarda solo le circa 17 candidate, prepara il podio in privato e poi preme **📣 Annuncia**. Su tutti i telefoni l'annuncio va 🥉 → 🥈 → 🥇, a tutto schermo, con coriandoli.
- **Dediche:** una per ospite, **le legge solo Linda** e solo dopo lo sviluppo.
- **Premi automatici** (in aggiunta al podio): primo scatto, ultimo scatto, grilletto più veloce / più instancabile, missione più gettonata, cacciatore d'oro.
- **Effetto pellicola** solo in visione (CSS); i download restano originali.
- **Rivivi la serata:** slideshow sul telefono (non per TV).
- **Provino a contatto:** poster JPEG generato con canvas, in stile striscia di pellicola.
- **Download:** "Scarica tutte" crea uno zip (JSZip); per la regia include `dediche.txt`. La foto singola si salva con la Web Share API (su iPhone) o con un download.
- **Tutto gratis:** hosting su **GitHub Pages**, storage su **Supabase free**. Il deploy lo fa **Giulio** (il fidanzato di Linda, studia cybersecurity).
- **Niente diplomi** "Fotografo Ufficiale" in Canva (scartati).
- **Estetica:** coerente con l'invito "La Sentenza di LBS" (branch `claude/serene-wozniak-qar09f`, cartella `invito-laurea/`): font Bodoni Moda, Cinzel ed EB Garamond, oro `#d8b46a`, avorio `#f6efe3`, bordeaux `#7a1730`. Sobria, niente tarocchi o stelle. Due temi da `TEMA` in `config.js`: **"carta"** (chiaro: avorio e bordeaux) e **"sentenza"** (scuro: bordeaux profondo e oro). Per provarli: `?tema=carta` o `?tema=sentenza` nell'URL. Confronto in `proposte/`. **Scelta finale: "sentenza"** (scuro).

## Architettura

Sito statico in HTML, CSS e JS vanilla, senza build. Moduli ES. `@supabase/supabase-js@2` e `jszip` vengono importati da jsDelivr.

| File | Ruolo |
|---|---|
| `index.html` | schermate: loading, error, welcome, camera, preview, uploading, done, gallery. Overlay: countdown, camera oscura, annuncio, lightbox, slides, fogli (candidata, dedica, dediche), barra del podio in preparazione, pannello di regia |
| `style.css` | due temi a variabili CSS (`:root` = carta, `[data-tema="sentenza"]`); font dell'invito più Share Tech Mono (data stampata); mobile first, max 480px. Gli overlay (countdown, camera oscura, annuncio, lightbox) sono scuri in entrambi i temi |
| `app.js` | tutta la logica. Ogni scatto viene caricato a 2048 px (q 0,86) più una miniatura da 640 px (`…-t.jpg`). Una mini-anteprima da 220 px resta nel localStorage per scegliere la candidata. L'id della foto è generato dal client (serve per `candida`, perché prima dello sviluppo gli ospiti non possono rileggere le righe). Polling di `stato()` ogni 10 s più tick locale ogni 250 ms per il countdown |
| `config.js` | **unico file da configurare**: Supabase, titolo, `TEMA`, `APERTURA`, `COUNTDOWN_SECONDI`, ora di riserva `SVILUPPO` (5/12 00:00), `RULLINI` (id, nome, breve, per, fino, scatti, consiglio, missioni, oro), `ORO_OGNI`, `MISSIONI_PERSONALI` |
| `supabase.sql` | tabelle `photos` (con `thumb`, `golden`, `candidata`, `rullino`), `settings` (`revealed_at`, `podio`), `secret`, `dediche`. Funzioni security definer: `reveal_at()`, `reveal_time()`, `is_revealed()`, `stato()`, `sviluppa(codice, stato, secondi)`, `candida(dispositivo, foto)`, `imposta_podio(codice, scelta)`, `scrivi_dedica(dispositivo, nome, messaggio)`, `leggi_dediche(codice)`. Policy RLS: insert solo prima dello sviluppo (con `candidata = false`), select solo dopo. Bucket privato `rullino`, letto con signed URL dopo lo sviluppo. Lo script si può rieseguire |
| `LEGGIMI.md` | istruzioni passo passo per Giulio |

**Nei test** (`window.__mockSupabase`) si può iniettare un client finto: se esiste, `app.js` lo usa al posto di Supabase. Le chiamate usate sono `rpc`, `from().insert`, `from().select().order`, `storage.from().upload` e `storage.from().createSignedUrls`.

## Stato

- ✅ `supabase.sql` eseguito su PostgreSQL 16, con uno schema `storage` simulato. Regole verificate nel ruolo `anon`: niente lettura prima dello sviluppo, niente caricamenti dopo, candidatura solo sulle proprie foto, dediche leggibili solo con il codice e solo dopo, validazione del podio, countdown.
- ✅ App testata in Chromium headless, con entrambi i temi, con un backend simulato condiviso fra 6 "telefoni" e un orologio spostabile: rullino chiuso prima delle 7:30, apertura, rullino della proclamazione, fine dei 10 scatti, passaggio automatico al rullino della festa alle 17, capitoli. Inoltre: scatti, candidata, dedica, missioni personali e d'oro, countdown sincronizzato, camera oscura, galleria, filtri, premi automatici, podio privato e poi annunciato, annuncio ricevuto dagli ospiti e non ripetuto dopo il ricarico, effetto pellicola, Rivivi, provino a contatto, zip con le dediche.
- ✅ **Online (2/12)** su `https://lindabs.github.io/Creativit-/rullino/`. GitHub Pages pubblica il branch dell'invito `claude/serene-wozniak-qar09f`, nella cartella `rullino/`. **A ogni modifica dell'app vanno aggiornati tutti e due i branch** (il lavoro si fa qui, poi si copiano `index.html`, `style.css`, `app.js` e `config.js` in `rullino/` sul branch dell'invito, senza toccare `invito-laurea/`).
- ✅ Test reale da telefono: schermata del nome e caricamento delle foto su Supabase. Poi reset fatto e orari veri in config, si vede il conto alla rovescia.

## Da fare

1. ✅ Progetto Supabase creato e `supabase.sql` eseguito (il 2/12), con il codice di regia cambiato solo nell'editor. `config.js` ha già URL e publishable key.
2. Compilare `config.js`: URL e anon key, `SVILUPPO` uguale alla data dell'SQL, **nomi veri nelle missioni personali**.
3. ✅ Deploy su GitHub Pages fatto.
4. Test reale da iPhone e Android: scatto, candidata, dedica, countdown su due telefoni, podio, provino, zip. Poi reset (le query sono in `LEGGIMI.md`).
5. Fare il QR con l'URL **senza** `?regia=` e preparare il cartoncino per i tavoli.
6. Dopo la festa: video ricordo di 60 secondi dalle foto migliori (dallo zip).

## Informazioni ancora da avere

- Codice di regia: impostato da Giulio direttamente su Supabase (non va scritto nel repo).
- ✅ Missioni personali inserite (2/12) per Giulio, genitori (nome + "mamma"/"papà"), Sergio, Sofia, Giusy, Domenico, Mauro, Leticia (le missioni degli amici includono sempre l'amico nella foto). Nessuna per Andrea: sono due (cugino e amico) e il nome sarebbe ambiguo.

## Premi decisi (budget bassissimo, circa 15 €)

- 🥇 La foto vincitrice stampata e incorniciata, con dedica
- 🥈 Una bottiglietta di prosecco
- 🥉 Medaglie di cioccolato
- Per tutti e tre: il tag nel post su Instagram

## Note e limiti noti

- Supabase free mette in pausa il progetto dopo circa 7 giorni di inattività: fare un test 1-2 giorni prima e scaricare le foto subito dopo la festa.
- Il limite di scatti è per dispositivo: chi cancella i dati del browser riceve altri scatti. Per una festa è accettabile.
- Chiunque abbia il link può caricare foto fino allo sviluppo: condividerlo solo tramite il QR.
- Il provino a contatto su iPhone viene generato più piccolo (limite di circa 16 megapixel per il canvas di Safari): meglio farlo da computer.
- L'interfaccia è tutta in italiano.
