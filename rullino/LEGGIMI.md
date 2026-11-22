# 📸 Il rullino di Linda — istruzioni per Giulio

Una web app tipo "macchina usa e getta" per la festa di laurea. Gli ospiti scansionano un QR, scrivono il nome e hanno **20 scatti**, con una **missione** a caso per ogni scatto. Nessuno vede le foto finché **Linda non sviluppa il rullino dal vivo** a fine festa:

1. Linda preme 🎬 **Sviluppa**: su tutti i telefoni parte un **countdown sincronizzato di 30 secondi** (negli ultimi 10 i numeri sono a tutto schermo). Durante il countdown si può ancora scattare.
2. Allo zero compare la **camera oscura** 🔴 e poi la galleria, con le foto che "affiorano" dal buio.
3. Ogni ospite ha **candidato ⭐ la sua foto migliore** mentre scattava, quindi Linda guarda solo quelle (circa 17) e sceglie 🥇🥈🥉.
4. Linda preme 📣 **Annuncia**: su tutti i telefoni il podio viene rivelato a sorpresa, dal terzo al primo posto, con rullo di tamburi e coriandoli.

Altre cose:
- **Missioni d'oro** ✨, rare, e **missioni personali** 💌 che compaiono solo a chi scrive un certo nome.
- **Dediche** 💌 per Linda: una per ospite, le legge solo lei dopo lo sviluppo.
- **Premi automatici** 🏅: primo e ultimo scatto, il grilletto più veloce, la missione più gettonata, il cacciatore d'oro.
- **Effetto pellicola** (grana, toni caldi, data arancione) solo in visione: i file scaricati restano originali.
- **Rivivi la serata**: slideshow sul telefono. **Provino a contatto** 🖨️: un poster con tutte le foto in stile striscia di pellicola, da stampare.

Il resto: **Hosting** su GitHub Pages (gratis, https). **Storage** su Supabase, piano free: 1 GB, e 340 foto da circa 0,6 MB più le miniature fanno circa 230 MB. **Niente build**: HTML, CSS e JS puri; Supabase-js e JSZip arrivano da jsDelivr.

## File

| File | Cosa fa |
|---|---|
| `index.html`, `style.css`, `app.js` | l'app |
| `config.js` | **l'unico file da modificare**: chiavi Supabase, data di riserva, numero di scatti, missioni (normali, d'oro, personali) |
| `supabase.sql` | crea tabelle, funzioni, bucket e regole di sicurezza. Si può rieseguire senza perdere dati |

## 1. Supabase (10 min)

1. Crea un account su supabase.com e poi un nuovo progetto (piano Free, regione EU).
2. Apri `supabase.sql` e:
   - **cambia il codice di regia** (`CAMBIAMI-alloro2026`) con una parola che sapete solo voi
   - imposta l'**ora di riserva** nella funzione `reveal_at()` (es. festa il 5/12, quindi `2026-12-06 00:00:00+01`)
3. Incollalo in **SQL Editor** e premi **Run**.
4. Da **Project Settings → API** copia la **Project URL** e la **anon / publishable key** in `config.js`. La chiave è pubblica per design: la sicurezza la fanno le policy RLS e le funzioni.
5. In `config.js` imposta `SVILUPPO` alla **stessa data** dell'SQL.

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

1. Crea un nuovo repo **pubblico** (es. `rullino`) e carica nella root tutti i file di questa cartella.
2. Vai in **Settings → Pages → Deploy from a branch → main / (root)**.
3. Dopo un minuto il sito è su `https://<utente>.github.io/rullino/`.

## 3. Test (da fare qualche giorno prima)

1. Apri il link da due telefoni (iPhone e Android), inserisci un nome e fai 2-3 scatti, candidandone uno. Lascia una dedica. Controlla in Supabase (Table Editor → `photos`, `dediche`; Storage → `rullino`).
2. Scrivi come nome una delle chiavi di `MISSIONI_PERSONALI` e controlla che esca la missione 💌.
3. Apri il link di regia e premi "Sviluppa": il countdown deve comparire anche sull'altro telefono, allineato al secondo. Poi prova il podio con "Annuncia".
4. Per ripartire da zero esegui in SQL Editor:
   `update public.settings set revealed_at = null, podio = '{}' where id = 1; delete from public.photos; delete from public.dediche;`
   poi svuota il bucket da Storage.
5. Sui telefoni usati per il test cancella i dati del sito dal browser: contatore, candidata, dedica e "podio già visto" stanno nel localStorage.

## 4. QR code

Genera un QR con l'URL di GitHub Pages e stampalo sui cartoncini per i tavoli, con una frase tipo *"Hai 20 scatti per tutta la serata 📸 Candida la tua migliore ⭐"*.

## Note

- **Pausa del piano free:** Supabase mette in pausa i progetti free dopo circa 7 giorni senza attività. Fai un test 1-2 giorni prima della festa e **scarica le foto nei giorni subito dopo**.
- **Limite di scatti:** è per dispositivo, salvato nel localStorage. Chi cancella i dati del browser riceve altri scatti, cosa accettabile per una festa.
- **Chiunque abbia il link può caricare foto** finché il rullino non viene sviluppato, quindi condividilo solo tramite il QR.
- **Foto:** vengono salvate a 2048 px sul lato lungo (JPEG, qualità 0,86) più una miniatura da 640 px, usata da galleria e provino. Si modifica in cima ad `app.js`.
- **"Rifai" non consuma scatti:** viene contato solo lo scatto confermato.
- **Countdown:** la durata si cambia con `COUNTDOWN_SECONDI` in `config.js` (massimo 120). I telefoni chiedono lo stato ogni 10 secondi, quindi con 30 secondi tutti vedono almeno gli ultimi 20.
- **Suono dello scatto:** su iPhone non si sente se il telefono è in modalità silenziosa.
- **Telefono bloccato durante lo sviluppo:** appena l'ospite riapre la pagina, va direttamente alla galleria.
