// ============================================================
//  IL RULLINO DI LINDA — configurazione
//  Questo è l'unico file da modificare (insieme alla data in supabase.sql)
// ============================================================

export const CONFIG = {
  // Da Supabase → Project Settings → API
  SUPABASE_URL: "https://INSERISCI-QUI.supabase.co",
  SUPABASE_ANON_KEY: "INSERISCI-QUI-LA-ANON-O-PUBLISHABLE-KEY",

  TITOLO: "Il rullino di Linda",
  SOTTOTITOLO: "Festa di laurea",

  // Aspetto: "carta" (avorio e bordeaux, chiaro) oppure "sentenza" (bordeaux profondo e oro, come l'invito)
  TEMA: "carta",

  // Scatti a testa, validi per tutta la giornata (17 ospiti × 20 ≈ 340 foto)
  SCATTI_PER_OSPITE: 20,

  // Il rullino lo sviluppa Linda dal vivo con il pulsante di regia:
  // parte un countdown sincronizzato di COUNTDOWN_SECONDI su tutti i telefoni.
  COUNTDOWN_SECONDI: 30,

  // Questa è solo l'ora DI RISERVA, se nessuno preme il pulsante (es. mezzanotte dopo la festa).
  // ⚠️ Deve coincidere con la data in supabase.sql (funzione reveal_at)
  SVILUPPO: "2026-12-06T00:00:00+01:00",

  // Le 20 missioni: una a caso per ogni scatto. Modificale liberamente.
  MISSIONI: [
    "Linda che ride di gusto",
    "Un primo piano di Linda con la corona d'alloro",
    "Linda e Giulio insieme",
    "Il brindisi, con Linda al centro",
    "Un selfie tu e Linda",
    "Linda mentre abbraccia qualcuno",
    "Un ritratto di Linda nella luce più bella del locale",
    "Linda colta di sorpresa: spontanea, senza posa",
    "Un dettaglio del look di Linda: scarpe, gioielli, borsa",
    "Linda dal basso, stile copertina di rivista",
    "Linda con la sua famiglia",
    "Linda con le amiche, tutte insieme",
    "Linda di profilo mentre guarda la festa",
    "La reazione di Linda a un regalo o a un biglietto",
    "Linda che balla o che fa una faccia buffa",
    "Una foto di gruppo con Linda in mezzo",
    "Linda mentre legge il papiro (o mentre qualcuno glielo legge)",
    "Il coro \"Dottore, dottore…\": cattura la faccia di Linda",
    "Linda con il bouquet o con i fiori",
    "Scatto libero: il momento più bello della serata",
  ],

  // ✨ Missioni d'oro: rare (escono circa una volta ogni ORO_OGNI scatti), con grafica dorata.
  ORO_OGNI: 15,
  MISSIONI_ORO: [
    "Fai ridere Linda fino alle lacrime e immortala il momento",
    "Linda e la persona che conosce da più tempo, abbracciate",
    "Linda nella sua posa da dottoressa più solenne",
  ],

  // 💌 Missioni personali: compaiono solo a chi scrive quel nome all'ingresso.
  // La chiave è il nome (maiuscole e accenti non contano; "Marta" vale anche per "Marta Rossi").
  // Sostituisci gli esempi con le persone vere.
  MISSIONI_PERSONALI: {
    "giulio": [
      "Rifate con Linda la vostra prima foto insieme",
      "Linda vista con i tuoi occhi: il ritratto che solo tu sai farle",
    ],
    "mamma": [
      "Tu e Linda guancia a guancia",
    ],
    // "marta": ["Rifate la vostra foto più vecchia insieme"],
  },
};
