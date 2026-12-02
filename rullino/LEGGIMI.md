# 📸 Il rullino di Linda — istruzioni per Giulio

Una web app tipo "macchina usa e getta" per **tutta la giornata di laurea** (venerdì 4 dicembre: proclamazione al mattino, festa alle 19). Gli ospiti scansionano un QR o aprono il link, scrivono il nome e trovano **due rullini**, ciascuno con una **missione** a caso per ogni scatto:

- **il rullino della proclamazione**: 10 scatti, valido fino alle 17, con missioni da mattina (Palazzo Bo, corona, papiro, coro, famiglia);
- **il rullino della festa**: 15 scatti, dalle 17 allo sviluppo, con missioni da festa (brindisi, amiche, look, balli).

Chi c'è tutto il giorno ha 25 scatti; chi viene solo la sera ne ha comunque 15. Gli scatti non usati al mattino non passano alla sera. Alle 17 i telefoni passano da soli al nuovo rullino. Prima dell'**apertura** (7:30 del 4 dicembre) il link mostra solo un conto alla rovescia.

Nessuno vede le foto finché **Linda non sviluppa tutto dal vivo** a fine festa:

1. Linda preme 🎬 **Sviluppa**: su tutti i telefoni parte un **countdown sincronizzato di 30 secondi** (negli ultimi 10 i numeri sono a tutto schermo). Durante il countdown si può ancora scattare.
2. Allo zero compare la **camera oscura** 🔴 e poi la galleria, con le foto che "affiorano" dal buio.
3. Ogni ospite ha **candidato ⭐ la sua foto migliore** mentre scattava, quindi Linda guarda solo quelle (circa 17) e sceglie 🥇🥈🥉.
4. Linda preme 📣 **Annuncia**: su tutti i telefoni il podio viene rivelato a sorpresa, dal terzo al primo posto, con rullo di tamburi e coriandoli.

Altre cose:
- **Missioni d'oro** ✨, rare, e **missioni personali** 💌 che compaiono solo a chi scrive un certo nome.
- **Dediche** 💌 per Linda: una per ospite, le legge solo lei dopo lo sviluppo.
- **Premi automatici** 🏅: primo e ultimo scatto, il grilletto più veloce, la missione più gettonata, il cacciatore d'oro.
- **Effetto pellicola** (grana, toni caldi, data arancione) solo in visione: i file scaricati restano originali.
- **Capitoli**: in galleria, nello slideshow "Rivivi la serata" e nel **provino a contatto** 🖨️ (il poster da stampare) le foto sono divise in *Capitolo I · Proclamazione* e *Capitolo II · Festa*.

Il resto: **Hosting** su GitHub Pages (gratis, https). **Storage** su Supabase, piano free: 1 GB; anche se tutti e 17 usassero tutti i 25 scatti, sarebbero circa 425 foto da 0,6 MB più le miniature, circa 290 MB. **Niente build**: HTML, CSS e JS puri; Supabase-js e JSZip arrivano da jsDelivr.

## File

| File | Cosa fa |
|---|---|
| `index.html`, `style.css`, `app.js` | l'app |
| `config.js` | **l'unico file da modificare**: chiavi Supabase, tema, apertura, ora di riserva, i due rullini (orari, scatti, missioni normali e d'oro), missioni personali |
| `supabase.sql` | crea tabelle, funzioni, bucket e regole di sicurezza. Si può rieseguire senza perdere dati |

## 1. Supabase ✅ (fatto il 2 dicembre)

Il progetto è creato, `supabase.sql` è stato eseguito e `config.js` contiene già la Project URL e la publishable key. La chiave è pubblica per design: la sicurezza la fanno le policy RLS e le funzioni.

Se serve rifarlo:
1. In **SQL Editor** incolla `supabase.sql` e, **solo nell'editor**, cambia `CAMBIAMI-alloro2026` con il codice di regia. Poi premi **Run**. Lo script si può rieseguire senza perdere dati, ma **sovrascrive il codice** con quello presente nell'editor.
   - ⚠️ **Il codice vero non va mai scritto nel file del repo**: il repo di Pages è pubblico. Chi conosce il codice può sviluppare, leggere le dediche e cambiare il podio. Meglio un codice lungo e poco indovinabile: Linda non deve digitarlo, apre solo il link una volta.
   - Per cambiare solo il codice: `update public.secret set codice = 'NUOVO' where id = 1;` (distingue maiuscole e minuscole).
2. Le chiavi: pulsante **Connect** in alto → **App Frameworks**, oppure **Project Settings → Data API** (URL) e **API Keys** (publishable `sb_publishable_…` o, in *Legacy API Keys*, la `anon`). **Mai** la secret o la service_role.
3. In Storage il bucket `rullino` deve essere **privato** (niente etichetta "Public").
4. L'ora di riserva in `reveal_at()` (`2026-12-05 00:00:00+01`) deve coincidere con `SVILUPPO` in `config.js`.

Come funzionano le regole (verificate su un Postgres vero, nel ruolo `anon`):
- prima dello sviluppo, chiunque abbia il link può solo **aggiungere** foto: non può leggere né elencare quelle degli altri
- dopo lo sviluppo, si possono solo **vedere**: niente più caricamenti, candidature o dediche
- ⭐ la candidatura passa da `candida(dispositivo, foto)`: funziona solo sulle proprie foto (servono l'id del dispositivo **e** l'id della foto, che prima dello sviluppo conosce solo chi l'ha scattata), al massimo una per dispositivo
- 💌 le dediche stanno in una tabella senza policy: si scrivono con `scrivi_dedica` e si leggono solo con `leggi_dediche(codice)`, quindi solo Linda e solo dopo lo sviluppo
- sviluppare (`sviluppa`) e pubblicare il podio (`imposta_podio`) richiede il codice di regia, controllato lato server. La tabella `secret` non è leggibile dagli ospiti
- i telefoni chiedono lo stato con `stato()`, che restituisce anche l'ora del server: così il countdown è uguale per tutti anche se gli orologi dei telefoni non coincidono

## 🎬 Link di regia per Linda

Linda apre **una volta** dal suo telefono: `https://<utente>.github.io/rullino/?regia=IL-CODICE`

Il codice viene ricordato dal telefono e il parametro sparisce dall'URL. Da quel momento vede in basso a destra il pulsante 🎬:
1. 🎬, poi **Sviluppa il rullino ora** (va toccato due volte, per sicurezza). Parte il countdown di 30 secondi per tutti.
2. In galleria vede subito il filtro **⭐ Candidate**. Tocca una foto e assegna 🥇, 🥈 o 🥉. Con ‹ › o con uno swipe passa alla foto successiva. Il podio resta **privato**, nella barra in basso, finché non lo annuncia.
3. **📣 Annuncia** (doppio tocco): il podio compare a sorpresa su tutti i telefoni entro circa 10 secondi. Se poi cambia qualcosa, il pulsante diventa **📣 Aggiorna**.
4. **💌 Dediche** per leggerle, **🖨️ Provino a contatto** per scaricare il poster. Conviene farlo da un **computer**: su iPhone l'immagine viene più piccola per i limiti di Safari. Il suo "Scarica tutte" include anche `dediche.txt`.

Se un ospite non ha candidato niente, Linda può comunque premiare qualsiasi foto dal filtro **Tutte**.

⚠️ Non mandate a nessuno il link con `?regia=`: il QR va fatto con il link **senza** codice.

## 2. GitHub Pages (5 min)

1. Crea un nuovo repo **pubblico** (es. `rullino`) e carica nella root **solo** `index.html`, `style.css`, `app.js` e `config.js`. `supabase.sql`, `CLAUDE.md`, `LEGGIMI.md` e `proposte/` al sito non servono.
2. Vai in **Settings → Pages → Deploy from a branch → main / (root)**.
3. Dopo un minuto il sito è su `https://<utente>.github.io/rullino/`.

## 3. Test (da fare qualche giorno prima)

0. **Prima dei test** il rullino è chiuso fino al 4 dicembre. In `config.js` metti `APERTURA` a una data passata e, per provare anche il cambio di rullino, il `fino` del primo rullino a pochi minuti da adesso. **Dopo i test rimetti `2026-12-04T07:30:00+01:00` e `2026-12-04T17:00:00+01:00`.**
1. Apri il link da due telefoni (iPhone e Android), inserisci un nome e fai 2-3 scatti, candidandone uno. Lascia una dedica. Controlla in Supabase (Table Editor → `photos`, con la colonna `rullino`, e `dediche`; Storage → `rullino`). Allo scadere del primo rullino il telefono deve passare da solo al rullino della festa.
2. Scrivi come nome una delle chiavi di `MISSIONI_PERSONALI` e controlla che esca la missione 💌.
3. Apri il link di regia e premi "Sviluppa": il countdown deve comparire anche sull'altro telefono, allineato al secondo. Poi prova il podio con "Annuncia".
4. Per ripartire da zero esegui in SQL Editor:
   `update public.settings set revealed_at = null, podio = '{}' where id = 1; delete from public.photos; delete from public.dediche;`
   poi svuota il bucket da Storage.
5. Sui telefoni usati per il test cancella i dati del sito dal browser: contatori dei rullini, candidata, dedica e "podio già visto" stanno nel localStorage.

## 4. QR code

Genera un QR con l'URL di GitHub Pages. Per la mattina conviene **mandare il link su WhatsApp** a chi viene alla proclamazione (anche la sera prima: fino alle 7:30 vedranno solo il conto alla rovescia). Per la festa stampa il QR sui cartoncini dei tavoli, con una frase tipo *"Il rullino della festa: 15 scatti 📸 Candida la tua migliore ⭐"*.

## Note

- **Pausa del piano free:** Supabase mette in pausa i progetti free dopo circa 7 giorni senza attività. Fai un test 1-2 giorni prima della festa e **scarica le foto nei giorni subito dopo**.
- **Orari:** sono sempre mostrati in ora italiana e seguono l'orologio del server, non quello del telefono.
- **Limite di scatti:** è per dispositivo e per rullino, salvato nel localStorage. Chi cancella i dati del browser riceve altri scatti, cosa accettabile per una festa.
- **Chiunque abbia il link può caricare foto** finché il rullino non viene sviluppato, quindi condividilo solo tramite il QR.
- **Foto:** vengono salvate a 2048 px sul lato lungo (JPEG, qualità 0,86) più una miniatura da 640 px, usata da galleria e provino. Si modifica in cima ad `app.js`.
- **"Rifai" non consuma scatti:** viene contato solo lo scatto confermato.
- **Countdown:** la durata si cambia con `COUNTDOWN_SECONDI` in `config.js` (massimo 120). I telefoni chiedono lo stato ogni 10 secondi, quindi con 30 secondi tutti vedono almeno gli ultimi 20.
- **Suono dello scatto:** su iPhone non si sente se il telefono è in modalità silenziosa.
- **Telefono bloccato durante lo sviluppo:** appena l'ospite riapre la pagina, va direttamente alla galleria.
