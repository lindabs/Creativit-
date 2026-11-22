# 📸 Il rullino di Linda — istruzioni per Giulio

Una web app tipo "macchina usa e getta" per la festa di laurea. Gli ospiti scansionano un QR, scrivono il nome e hanno **30 scatti** con una **missione** a caso per ogni scatto. Nessuno vede le foto finché **Linda non sviluppa il rullino dal vivo** a fine festa, con un pulsante di regia. A quel punto, sui telefoni di tutti compare la galleria (entro circa 10 secondi). Linda sceglie il **podio 🥇🥈🥉** in diretta e c'è una modalità **Proiezione** per mostrare le foto su una TV. Se nessuno preme il pulsante, il rullino si sviluppa da solo all'ora di riserva (es. mezzanotte).

- **Hosting:** GitHub Pages (sito statico, https gratis)
- **Storage:** Supabase, piano free (1 GB di file: 20 ospiti × 30 scatti ≈ 600 foto da circa 0,6 MB, quindi circa 400 MB)
- **Niente build:** HTML, CSS e JS puri. Supabase-js e JSZip arrivano da jsDelivr.

## File

| File | Cosa fa |
|---|---|
| `index.html`, `style.css`, `app.js` | l'app |
| `config.js` | **l'unico file da modificare**: chiavi Supabase, data di sviluppo, numero di scatti, missioni |
| `supabase.sql` | crea la tabella, il bucket e le regole di sicurezza |

## 1. Supabase (10 min)

1. Crea un account su supabase.com e poi un nuovo progetto (piano Free, regione EU).
2. Apri `supabase.sql` e:
   - **cambia il codice di regia** (`CAMBIAMI-alloro2026`) con una parola che sapete solo voi
   - imposta l'**ora di riserva** nella funzione `reveal_at()` (es. festa il 5/12, quindi `2026-12-06 00:00:00+01`)
3. Incollalo in **SQL Editor** e premi **Run**.
4. Da **Project Settings → API** copia la **Project URL** e la **anon / publishable key** in `config.js`. La chiave è pubblica per design: la sicurezza la fanno le policy RLS.
5. In `config.js` imposta `SVILUPPO` alla **stessa data** dell'SQL.

Come funzionano le regole:
- prima dello sviluppo, chiunque abbia il link può solo **aggiungere** foto: non può leggere né elencare quelle degli altri
- dopo lo sviluppo, si possono solo **vedere**: niente più caricamenti
- sviluppare il rullino e assegnare il podio richiede il codice di regia, controllato lato server (funzioni `sviluppa` e `premia`, security definer). La tabella `secret` non è leggibile dagli ospiti.

## 🎬 Link di regia per Linda

Linda apre **una volta** dal suo telefono: `https://<utente>.github.io/rullino/?regia=IL-CODICE`

Il codice viene ricordato dal telefono e il parametro sparisce dall'URL. Da quel momento vede in basso a destra il pulsante 🎬:
1. 🎬, poi **Sviluppa il rullino ora** (va toccato due volte, per sicurezza). Le foto compaiono a tutti.
2. Nella galleria tocca una foto e scegli 🥇, 🥈 o 🥉. Il podio si aggiorna dal vivo anche sui telefoni degli ospiti.
3. **▶ Proiezione** fa partire lo slideshow a schermo intero (una foto ogni 4 secondi). Si chiude con un tocco. Va bene da un portatile collegato alla TV del locale, oppure da un telefono con duplicazione dello schermo.

⚠️ Non mandate a nessuno il link con `?regia=`: il QR va fatto con il link **senza** codice.

## 2. GitHub Pages (5 min)

1. Crea un nuovo repo **pubblico** (es. `rullino`) e carica tutti i file nella root.
2. Vai in **Settings → Pages → Deploy from a branch → main / (root)**.
3. Dopo un minuto il sito è su `https://<utente>.github.io/rullino/`.

## 3. Test (da fare qualche giorno prima)

1. Apri il link dal telefono (iPhone e Android), inserisci un nome e fai 2-3 scatti. Controlla che compaiano in Supabase (Table Editor → `photos` e Storage → `rullino`).
2. Apri il link di regia e premi "Sviluppa": controlla che la galleria compaia anche su un altro telefono e prova il podio.
3. Per ripartire da zero: `update public.settings set revealed = false, podio = '{}' where id = 1;` e `delete from public.photos;`, poi svuota il bucket da Storage.
4. Per ridare gli scatti al tuo telefono dopo i test, cancella i dati del sito dal browser (il contatore sta nel localStorage).

## 4. QR code

Genera un QR con l'URL di GitHub Pages e stampalo sui cartoncini per i tavoli, con una frase tipo *"Hai 30 scatti per tutta la giornata 📸"*.

## Note

- **Pausa del piano free:** Supabase mette in pausa i progetti free dopo circa 7 giorni senza attività. Fai un test 1-2 giorni prima della festa e **scarica le foto nei giorni subito dopo**.
- **Limite di scatti:** è per dispositivo, salvato nel localStorage. Chi cancella i dati del browser riceve altri scatti, cosa accettabile per una festa.
- **Chiunque abbia il link può caricare foto** finché il rullino non viene sviluppato, quindi condividilo solo tramite il QR.
- **Foto:** vengono ridimensionate a 2048 px sul lato lungo, in JPEG con qualità 0,86. Si modifica in cima ad `app.js`.
- **"Rifai" non consuma scatti:** viene contato solo lo scatto confermato.
- **Dopo lo sviluppo** l'app passa da sola alla galleria (controlla ogni 10 secondi). Toccando una foto si può salvarla (su iPhone tramite il menu di condivisione), oppure con "Scarica tutte" si ottiene uno zip.
