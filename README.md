# Pricely

Web app React + Vite pronta per deploy su Vercel.

## Avvio

```bash
npm install
npm run dev
```

## Feed offerte

La route `/api/offers` legge il feed JSON indicato dalla variabile ambiente `PRICELY_FEED_URL`. Il feed può essere un array di offerte oppure un oggetto `{ "offers": [...] }` / `{ "items": [...] }`.

Campi consigliati per ogni offerta: `asin`, `title`, `image`, `price`, `originalPrice`, `discount`, `category`, `url`, `amazonTitle`.

Il sito mostra i tre sconti percentuali maggiori globali nella sezione Bomba della giornata e fino a tre prodotti per categoria, ordinati per sconto. La Lista dei desideri abbina esclusivamente offerte presenti nel feed e seleziona quella con lo sconto massimo.

Amazon Associates: tag `affariradar0b-21`. Per la piena operatività vanno configurati il feed originale e le eventuali credenziali/variabili server che erano presenti nell'app Base44. Non sono incluse credenziali segrete.
