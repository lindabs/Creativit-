// ============================================================
//  IL RULLINO DI LINDA — configurazione
//  Questo è l'unico file da modificare (insieme alla data in supabase.sql)
// ============================================================

export const CONFIG = {
  // Da Supabase → Project Settings → API
  SUPABASE_URL: "https://gnxivjdnoulujwbuyfrx.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_yB0BWrM39LOV8-6GJtje0g_VQ58UJ0m",

  TITOLO: "Il rullino di Linda",
  SOTTOTITOLO: "Laurea · 4 dicembre",

  // Aspetto: "carta" (avorio e bordeaux, chiaro) oppure "sentenza" (bordeaux profondo e oro, come l'invito)
  TEMA: "sentenza",

  // ⏰ LA GIORNATA
  // Prima di APERTURA il rullino è chiuso (si vede solo un conto alla rovescia).
  // Per fare le prove nei giorni prima, metti qui una data passata e ricordati di rimetterla.
  // (Chi ha il link di regia lo vede sempre aperto.)
  APERTURA: "2026-12-04T07:30:00+01:00",

  // Il rullino lo sviluppa Linda dal vivo con il pulsante di regia, a fine festa:
  // parte un countdown sincronizzato di COUNTDOWN_SECONDI su tutti i telefoni.
  COUNTDOWN_SECONDI: 30,

  // Ora DI RISERVA, se nessuno preme il pulsante: mezzanotte dopo la festa.
  // ⚠️ Deve coincidere con la data in supabase.sql (funzione reveal_at)
  SVILUPPO: "2026-12-05T00:00:00+01:00",

  // 🎞️ I RULLINI DELLA GIORNATA, in ordine.
  // Ognuno vale fino all'ora "fino" (l'ultimo fino allo sviluppo) e ha i suoi scatti e le sue missioni.
  // Gli scatti non usati di un rullino non passano al successivo.
  // Chi c'è tutto il giorno ha 10 + 15 scatti, chi viene solo la sera ne ha comunque 15.
  RULLINI: [
    {
      id: "proclamazione",
      nome: "Il rullino della proclamazione",
      breve: "Proclamazione",
      per: "la proclamazione",
      fino: "2026-12-04T17:00:00+01:00",
      scatti: 10,
      consiglio: "Linda sempre al centro, telefono ben fermo ✨",
      missioni: [
        "Linda davanti a Palazzo Bo, con la corona d'alloro",
        "La faccia di Linda nel momento in cui diventa Dottoressa",
        "Un primo piano di Linda con la corona d'alloro",
        "Linda con la sua famiglia, tutti in posa",
        "Il primo abbraccio da Dottoressa",
        "Linda mentre legge il papiro (o mentre qualcuno glielo legge)",
        "Il coro \"Dottore, dottore…\": cattura la faccia di Linda",
        "Linda con i fiori o con il bouquet",
        "Un selfie tu e Linda, corona compresa",
        "Scatto libero: il momento più bello della mattina",
      ],
      // ✨ Missioni d'oro: rare, con grafica dorata
      oro: [
        "Linda nella sua posa da Dottoressa più solenne",
        "Linda e la persona che conosce da più tempo, abbracciate",
      ],
    },
    {
      id: "festa",
      nome: "Il rullino della festa",
      breve: "Festa",
      per: "la festa",
      scatti: 15,
      consiglio: "Come una vera usa e getta: flash acceso ⚡ e telefono ben fermo",
      missioni: [
        "Linda che ride di gusto",
        "Linda e Giulio insieme",
        "Il brindisi, con Linda al centro",
        "Linda mentre abbraccia qualcuno",
        "Un ritratto di Linda nella luce più bella del locale",
        "Linda colta di sorpresa: spontanea, senza posa",
        "Un dettaglio del look di Linda: scarpe, gioielli, borsa",
        "Linda dal basso, stile copertina di rivista",
        "Linda con gli amici, tutti insieme",
        "Linda di profilo mentre guarda la festa",
        "La reazione di Linda a un regalo o a un biglietto",
        "Linda che balla o che fa una faccia buffa",
        "Una foto di gruppo con Linda in mezzo",
        "Un selfie tu e Linda",
        "Scatto libero: il momento più bello della serata",
      ],
      oro: [
        "Fai ridere Linda fino alle lacrime e immortala il momento",
        "Linda che brinda guardando dritto nell'obiettivo",
      ],
    },
  ],

  // Le missioni d'oro escono circa una volta ogni ORO_OGNI scatti
  ORO_OGNI: 15,

  // 💌 Missioni personali: compaiono solo a chi scrive quel nome all'ingresso, in qualsiasi rullino.
  // La chiave è il nome (maiuscole e accenti non contano; "Marta" vale anche per "Marta Rossi").
  // Sostituisci gli esempi con le persone vere.
  MISSIONI_PERSONALI: {
    // 💑 Fidanzato
    "giulio": [
      "Rifate con Linda la vostra prima foto insieme",
      "Linda vista con i tuoi occhi: il ritratto che solo tu sai farle",
    ],
    // 👩 Mamma (vale sia scrivendo "Mamma" sia, quando lo aggiungi, il suo nome)
    "mamma": [
      "Tu e Linda guancia a guancia",
      "Le mani di Linda strette nelle tue: solo il dettaglio",
    ],
    // 👨 Papà ("Papà" e "Papa" valgono uguale)
    "papà": [
      "Tu e Linda, braccio sotto braccio, come al ballo delle debuttanti",
      "Il ritratto più solenne della Dottoressa: sei tu il fotografo ufficiale di famiglia",
    ],

    // ⬇️ DA COMPLETARE: togli le // e metti il nome di battesimo al posto di NOME
    // (per mamma e papà basta ripetere la loro lista con il loro nome come chiave)

    // 👦 Fratello
    // "NOME": [
    //   "Rifate una vostra foto da bambini (stessa posa, vent'anni dopo)",
    //   "Una foto tra fratelli dove nessuno dei due riesce a restare serio",
    // ],
    // 🧑‍🤝‍🧑 Cugino/a 1
    // "NOME": [
    //   "Linda e i cugini: la foto \"albero genealogico\", dal più alto al più basso",
    //   "Linda che fa la sua faccia da Dottoressa severa mentre tu ridi",
    // ],
    // 🧑‍🤝‍🧑 Cugino/a 2
    // "NOME": [
    //   "Tu e Linda che vi scambiate gli occhiali (o un accessorio)",
    //   "Un selfie con Linda in cui imitate la stessa espressione",
    // ],
    // 🌸 Madrina
    // "NOME": [
    //   "Tu e la tua figlioccia, con la corona bene in vista",
    //   "Linda mentre ti abbraccia: scatta tu, a braccio teso",
    // ],
    // 👯 Amici
    // "NOME": ["Linda e te nella vostra posa di sempre, quella delle foto vecchie", "Linda che ti racconta qualcosa, colta mentre gesticola"],
    // "NOME": ["Linda che ride per una cosa che le hai detto tu", "Un ritratto di Linda in controluce"],
    // "NOME": ["Il vostro \"segno\" segreto o il vostro saluto, con Linda", "Linda vista dal basso, come una statua in piazza"],
    // "NOME": ["Linda che fa finta di firmare autografi", "Linda che guarda in camera come in un ritratto d'altri tempi"],
    // "NOME": ["Il dettaglio preferito del look di Linda, scelto da te", "Tu e Linda schiena contro schiena, a braccia incrociate"],
    // "NOME": ["Linda che brinda con te, bicchieri in primo piano", "Linda con la corona storta (aggiustala solo dopo lo scatto)"],
  },
};
