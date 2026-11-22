# Il rullino di Linda — contesto del progetto

Web app tipo "macchina fotografica usa e getta" per la **festa di laurea di Linda**: aperitivo con circa **20 ospiti** a Padova centro, inizio dicembre 2026, fine prevista verso le 21. Il progetto è ispirato all'app Werol, ma è una **web app senza installazione**: chi deve scaricare un'app di solito rinuncia.

**Obiettivo principale:** raccogliere quante più foto **belle di Linda** possibile, da postare il giorno dopo.

## Decisioni prese (non cambiarle senza chiedere)

- **Flusso:** l'ospite scansiona il QR, inserisce il nome (una sola volta, salvato nel localStorage) e si apre la fotocamera **nativa** del telefono (`<input type=file capture=environment>`). Niente fotocamera finta nella pagina.
- **30 scatti a testa** per tutta la giornata, contati per dispositivo nel localStorage. Solo lo scatto confermato consuma: **"Rifai" è gratis**.
- **Missioni:** una a caso per ogni scatto, quasi tutte centrate su Linda. Si possono cambiare con "Cambia missione" e quelle già fatte non si ripetono.
- **Nessuno vede le foto prima dello sviluppo.**
- **Sviluppo dal vivo:** Linda lo fa con un **link di regia** (`?regia=CODICE`): pulsante 🎬, poi "Sviluppa il rullino ora" con doppio tocco. Tutti i telefoni passano alla galleria entro circa 10 secondi (polling). L'**ora di riserva** è mezzanotte, se nessuno preme.
- **Podio 🥇🥈🥉 scelto da Linda** (non a voto degli ospiti: secondo lei alla gente non interesserebbe continuare a giocare). Lo assegna dal vivo in galleria e il podio compare a tutti.
- **Proiezione:** slideshow a schermo intero, una foto ogni 4 secondi, per la TV del locale.
- **Download:** "Scarica tutte" crea uno zip (JSZip). La foto singola si salva con la Web Share API (su iPhone) o con un download.
- **Annuncio premio** nell'app: "Le 3 foto più belle vincono un premio".
- **Tutto gratis:** hosting su **GitHub Pages**, storage su **Supabase free**. Il deploy lo fa **Giulio** (il fidanzato di Linda, studia cybersecurity).

## Architettura

Sito statico in HTML, CSS e JS vanilla, senza build. Moduli ES. `@supabase/supabase-js@2` e `jszip` vengono importati da jsDelivr.

| File | Ruolo |
|---|---|
| `index.html` | schermate: loading, error, welcome, camera, preview, uploading, done, gallery; più lightbox, slides e pannello di regia |
| `style.css` | palette bordeaux `#7a1f2b`, crema, oro; font Playfair Display + Inter; mobile first, max 480px |
| `app.js` | tutta la logica. La foto viene compressa a 2048 px in JPEG con qualità 0,86 e caricata nel bucket `rullino`, poi si fa l'insert in `photos` |
| `config.js` | **unico file da configurare**: URL e anon key di Supabase, titolo, scatti, ora di riserva `SVILUPPO`, lista `MISSIONI` |
| `supabase.sql` | tabelle `photos`, `settings` (revealed, podio jsonb), `secret` (codice di regia, senza policy). Funzioni `reveal_at()`, `is_revealed()`, `sviluppa(codice, stato)`, `premia(codice, posizione, foto)` (security definer). Policy RLS: insert solo prima dello sviluppo, select solo dopo. Bucket privato `rullino`, che dopo lo sviluppo si legge con signed URL |
| `LEGGIMI.md` | istruzioni passo passo per Giulio (Supabase, GitHub Pages, test, QR, note) |

**Nei test** (`window.__mockSupabase`) si può iniettare un client finto: se esiste, `app.js` lo usa al posto di Supabase.

## Stato

- ✅ App completa e testata in Chrome headless con un Supabase **simulato**: nome, scatto, anteprima, upload, contatore, sviluppo da regia, podio, proiezione, schermata dell'ospite.
- ⏳ **Mai provata con Supabase vero**: è il prossimo passo.

## Da fare

1. Creare il progetto Supabase ed eseguire `supabase.sql` dopo aver **cambiato il codice di regia** (`CAMBIAMI-alloro2026`) e impostato la data in `reveal_at()`.
2. Compilare `config.js` con URL e anon key, e con `SVILUPPO` uguale alla data dell'SQL.
3. Fare il deploy su GitHub Pages (repo pubblico, branch main, root).
4. Test reale da iPhone e Android: scatto, sviluppo, podio, proiezione, download dello zip. Poi reset (le query sono in fondo all'SQL).
5. Fare il QR con l'URL **senza** `?regia=` e preparare il cartoncino per i tavoli.
6. (Opzionale) Preparare in Canva i diplomi "Fotografo Ufficiale" per i 3 vincitori.

## Informazioni ancora da avere

- **Data esatta della festa:** serve per l'ora di riserva, in `config.js` e in `supabase.sql`.
- **Codice di regia** scelto da Linda e Giulio.

## Premi decisi (budget bassissimo, circa 15 €)

- 🥇 La foto vincitrice stampata e incorniciata, con dedica
- 🥈 Una bottiglietta di prosecco
- 🥉 Medaglie di cioccolato
- Per tutti e tre: il diploma "Fotografo Ufficiale" e il tag nel post su Instagram

## Note e limiti noti

- Supabase free mette in pausa il progetto dopo circa 7 giorni di inattività: fare un test 1-2 giorni prima e scaricare le foto subito dopo la festa.
- Il limite di scatti è per dispositivo: chi cancella i dati del browser riceve altri scatti. Per una festa è accettabile.
- Chiunque abbia il link può caricare foto fino allo sviluppo: condividerlo solo tramite il QR.
- L'interfaccia è tutta in italiano.
