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

  // Scatti a testa, validi per tutta la giornata
  SCATTI_PER_OSPITE: 30,

  // Il rullino lo sviluppa Linda dal vivo con il pulsante di regia.
  // Questa è solo l'ora DI RISERVA, se nessuno preme il pulsante (es. mezzanotte dopo la festa).
  // ⚠️ Deve coincidere con la data in supabase.sql (funzione reveal_at)
  SVILUPPO: "2026-12-06T00:00:00+01:00",

  // Le missioni: una a caso per ogni scatto. Modificale liberamente.
  MISSIONI: [
    "Linda che ride di gusto",
    "Un primo piano di Linda con la corona d'alloro",
    "Linda e Giulio insieme",
    "Il brindisi, con Linda al centro",
    "Un selfie tu e Linda",
    "Linda con la persona che conosce da più tempo",
    "Linda mentre abbraccia qualcuno",
    "Un ritratto di Linda nella luce più bella del locale",
    "Linda colta di sorpresa: spontanea, senza posa",
    "Un dettaglio del look di Linda: scarpe, gioielli, borsa",
    "Linda dal basso, stile copertina di rivista",
    "Le mani di Linda che alzano il calice",
    "Linda con la sua famiglia",
    "Linda con le amiche, tutte insieme",
    "Linda mentre parla con qualcuno (senza che se ne accorga)",
    "Linda di profilo mentre guarda la festa",
    "La reazione di Linda a un regalo o a un biglietto",
    "Linda che balla o che fa una faccia buffa",
    "Una foto di gruppo con Linda in mezzo",
    "Linda e il suo sorriso più bello: falla ridere tu!",
    "Linda con il bouquet o con i fiori",
    "Scatto libero: il momento più bello della serata",
  ],
};
