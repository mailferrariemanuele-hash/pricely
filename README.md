# Pricely

Ricostruzione indipendente di Pricely con React, Vite, JavaScript e CSS. Il progetto non utilizza Base44.

## Stack
- React + Vite
- JavaScript e CSS
- Vercel Functions per le API server-side
- Lucide icons
- PWA con manifest e service worker

## Sviluppo
```bash
npm install
npm run dev
npm run build
```

## Fonti offerte: Amazon.it e Awin
`api/offers.js` utilizza l'API ufficiale Amazon Creators API (`https://creatorsapi.amazon/catalog/v1/searchItems`). Recupera titoli, immagini, prezzo attuale, prezzo di riferimento e risparmio dichiarati da Amazon. Deduplica i prodotti per ASIN e non genera offerte dimostrative.

Variabili d'ambiente da configurare nel progetto Vercel:
- `AMAZON_CREATORS_API_CLIENT_ID`
- `AMAZON_CREATORS_API_CLIENT_SECRET`
- `AMAZON_CREATORS_API_VERSION` (normalmente `3.2` per credenziali europee)
- `AMAZON_PARTNER_TAG` (facoltativa; predefinita: `affariradar0b-21`)

Il tag affiliato è già impostato nel codice e viene applicato ai link prodotto e alla ricerca Amazon. Il tag da solo non consente però di leggere il catalogo, i prezzi o le immagini: per questo serve l'accesso Amazon Creators API e la relativa coppia di credenziali. Se le credenziali non sono presenti, l'endpoint restituisce comunque le offerte Awin disponibili, senza inventare prodotti o dati Amazon.

Endpoint:
- `GET /api/offers`: catalogo ufficiale Amazon + Awin.
- `GET /api/public-routes/amazon?asin=...` oppure `?q=...`: redirect affiliato Amazon.
- `GET /api/public-routes/product-image?url=...`: proxy immagini mantenuto per compatibilità.

Il catalogo si aggiorna ogni 5 minuti e quando la pagina torna visibile.

## Funzioni Pricely
- Identità visiva chiara con palette viola, header bianco, card arrotondate e ombre leggere.
- Sezione **BOMBA DELLA GIORNATA** con le 3 offerte globali dal maggiore sconto.
- Nove riquadri con tre posti ciascuno, ordinati per percentuale di sconto; le offerte mancanti non sono inventate.
- Categorie Pricely, ricerca con suggerimenti e filtri.
- Schede prodotto con dati ricevuti da Amazon e link affiliati.
- Lista dei desideri persistente nel browser.
- Matching della wishlist tramite ASIN esatto e fallback sul titolo, con regole dedicate per evitare accessori TV.
- Nessuna soglia di sconto nella Lista dei desideri: viene scelta la migliore offerta corrispondente presente nel catalogo.
- Avvisi browser collegati ai prodotti salvati. Le notifiche funzionano mentre Pricely è aperto; non è configurato un sistema push in background.
- PWA installabile su dispositivi compatibili.

## Affiliazione
Tag Amazon: `affariradar0b-21`.

## Stato pubblicazione
Il repository GitHub è la sorgente del codice. Il deployment Vercel e il collegamento del dominio `pricely.site` devono essere verificati separatamente; non considerare il sito pubblicato finché non è raggiungibile.

## Feed Awin
Il server legge `AWIN_PRODUCT_FEED_URL` e, se presente, `AWIN_EXTRA_FEED_URL` dalle variabili segrete di Vercel. Il secondo catalogo comprende solo cosmetici consentiti di Guenda e mobili di Dowinx EU; i feed sono caricati in parallelo e gestiti indipendentemente. Il link è generato da Create-a-Feed con formato CSV (gzip), lingua italiana e colonne obbligatorie, prezzi originali, RRP e disponibilità. Il parser verifica ID publisher 3201924 nei link di tracciamento, merchant ID dei cataloghi scelti (Marco Cerullo, New Marine IT, Perletti, Guenda e Dowinx EU), valuta EUR, esclusioni, prezzi positivi e differenza verificabile. Nessun URL privato o chiave è nel repository; il client riceve solo link di affiliazione pubblici. I prezzi di listino consigliati sono distinti dai prezzi originali. Se un feed non risponde, l'altra fonte continua a funzionare.

## Suggerimenti Amazon in assenza di sconti verificati
Il file `src/amazonDiscovery.js` contiene modelli selezionati dalle inserzioni di Amazon.it. Sono collegamenti di ricerca Amazon con il tag dell'affiliato, non link ASIN verificati. Riempiono soltanto gli spazi delle categorie non coperte dal feed di offerte reali, in assenza di filtro sconto. Non mostrano prezzi, immagini, disponibilità o sconti non autorizzati/verificabili. Non entrano nella Bomba della giornata né generano notifiche finché il feed non trova un'offerta reale.

## Segnalazioni Telegram
Sono ripristinati i 17 canali pubblici della versione precedente. Solo post recenti con identificazione univoca Amazon.it e ASIN ricavabile sono inclusi. I link brevi vengono risolti con una allowlist HTTPS, senza visitare le pagine Amazon, e rigenerati con il tag Pricely. Nessun prezzo, percentuale o foto da Telegram è pubblicato; le segnalazioni alimentano esclusivamente i posti da consultare, non Bomba, filtro sconto o notifiche da offerte verificate. In assenza di ASIN restano i suggerimenti di ricerca Amazon. Awin e Creators API restano le fonti dei prezzi verificati.
