# Pricely

Ricostruzione Vercel del sito Pricely originale, recuperato dal sorgente Base44.

## Stack
- React + Vite
- Vercel Functions per il feed e le immagini
- Lucide icons
- PWA con service worker e manifest

## Sviluppo
```bash
npm install
npm run dev
npm run build
```

## Feed offerte originale
`api/offers.js` porta su Vercel il parser del feed originale Base44. Legge 17 canali Telegram pubblici, estrae titolo, prezzo, prezzo precedente, sconto, link e immagine, risolve l'ASIN e recupera i dettagli Amazon quando disponibili. Deduplica per ASIN e mantiene solo offerte recenti e con sconto valido.

Endpoint:
- `GET /api/offers`: feed delle offerte.
- `GET /api/public-routes/product-image?url=...`: proxy sicuro per immagini Telegram/Amazon.
- `GET /api/public-routes/amazon?asin=...` oppure `?q=...`: redirect affiliato Amazon.

Il feed si aggiorna automaticamente ogni 5 minuti e quando la pagina torna visibile.

## Funzioni Pricely
- Hero originale chiaro/viola e sezione **BOMBA DELLA GIORNATA** con le 3 offerte globali migliori, in riquadro rosso.
- Fino a 3 offerte per categoria, ordinate per percentuale di sconto.
- Categorie originali, ricerca con suggerimenti e filtri.
- Schede prodotto con prezzi, immagini, sconto e link Amazon affiliato.
- Lista dei desideri persistente in browser.
- Matching wishlist solo sul feed Pricely, ASIN prima e titolo come fallback.
- Nessuna soglia di sconto nella Lista dei desideri: per ogni prodotto viene selezionata l'offerta con sconto massimo disponibile.
- Avvisi browser collegati ai prodotti salvati/inseriti. Le notifiche funzionano mentre Pricely è aperto; non è configurato un sistema push in background.
- PWA installabile su dispositivi compatibili.

## Amazon Associates / Creators API
Tag affiliato: `affariradar0b-21`.

## Specifica Base44
Il prompt completo per Base44 e i dettagli del sorgente originale recuperato sono in [PRICELY_BASE44_PROMPT.md](./PRICELY_BASE44_PROMPT.md).

## Nota di rilascio
Il build Vercel è stato verificato tramite il controllo commit Vercel. Il collegamento del dominio `pricely.site` e la verifica manuale del sito pubblicato restano passaggi separati.
