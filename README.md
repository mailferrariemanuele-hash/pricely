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
- Matching wishlist sull'intero catalogo: ASIN o ID offerta esatti per prodotti salvati, ricerca per nome per desideri generici, senza sostituire i modelli.
- Nessuna soglia di sconto nella Lista dei desideri: viene scelta la migliore offerta corrispondente presente nel catalogo.
- Avvisi browser collegati ai prodotti salvati. Le notifiche funzionano mentre Pricely è aperto; non è configurato un sistema push in background.
- PWA installabile da Android Chrome, iOS Safari e browser desktop compatibili; icone PNG 192/512, icona maskable e Apple touch icon, apertura standalone, navigazione mobile dedicata, accessi rapidi e shell offline. I prezzi non vengono aggiornati senza connessione.

## Affiliazione
Tag Amazon: `affariradar0b-21`.

## Stato pubblicazione
Il repository GitHub è la sorgente del codice. Il deployment Vercel e il collegamento del dominio `pricely.site` devono essere verificati separatamente; non considerare il sito pubblicato finché non è raggiungibile.

## Feed Awin – solo grandi catene
Pricely accetta esclusivamente le catene nazionali con negozi fisici individuate nella directory Awin IT, per ora Unieuro (10139), MediaWorld (18529), Cisalfa Sport (16259), Toys Center (29895), OVS (37020) e Pinalli (16713). La presenza in directory non equivale ad adesione. Prima di attivare un catalogo, verificare nel profilo del publisher che il programma risulti approvato. Configurare quindi in Vercel `AWIN_JOINED_CHAIN_IDS` con i soli ID effettivamente approvati e `AWIN_CHAIN_FEED_URL` (eventualmente anche `AWIN_CHAIN_EXTRA_FEED_URL`) con il feed ufficiale Create-a-Feed CSV/gzip, valuta EUR. I precedenti feed generici non vengono più scaricati. Se nessuna catena è abilitata, la fonte Awin resta vuota senza sostituzioni con piccoli rivenditori; la fonte Amazon continua a funzionare. Il parser verifica insieme ID e nome della catena, adesione configurata, ID publisher 3201924/ID merchant nei link di tracciamento, disponibilità, valuta, prezzo scontato e riferimento esplicito, foto e categorie. Nessuna chiave privata è inserita nel repository.

## Suggerimenti Amazon in assenza di sconti verificati
Il file `src/amazonDiscovery.js` contiene modelli selezionati dalle inserzioni di Amazon.it. Sono collegamenti di ricerca Amazon con il tag dell'affiliato, non link ASIN verificati. Riempiono soltanto gli spazi delle categorie non coperte dal feed di offerte reali, in assenza di filtro sconto. Non mostrano prezzi, immagini, disponibilità o sconti non autorizzati/verificabili. Non entrano nella Bomba della giornata né generano notifiche finché il feed non trova un'offerta reale.

## Segnalazioni Telegram
Sono ripristinati i 17 canali pubblici della versione precedente. Solo post recenti con identificazione univoca Amazon.it e ASIN ricavabile sono inclusi. I link brevi vengono risolti con una allowlist HTTPS, senza visitare le pagine Amazon, e rigenerati con il tag Pricely. Nessun prezzo, percentuale o foto da Telegram è pubblicato; le segnalazioni alimentano esclusivamente i posti da consultare, non Bomba, filtro sconto o notifiche da offerte verificate. In assenza di ASIN restano i suggerimenti di ricerca Amazon. Awin e Creators API restano le fonti dei prezzi verificati.

## Ricerca nel catalogo
La barra usa tutte le offerte ufficiali e tutte le segnalazioni Amazon con ASIN identificato, non soltanto i tre articoli selezionati per categoria. I prodotti duplicati per ASIN sono unificati; la ricerca supporta termini, sinonimi (TV/televisore), marca e dimensione/modello. I risultati sono mostrati in una griglia dedicata senza limite di tre, con prezzo, foto e sconti quando presenti. Le segnalazioni non sono verificate in tempo reale da Amazon. Se non ci sono corrispondenze, il collegamento esterno Amazon è una scelta esplicita, non un reindirizzamento automatico. Il limite operativo delle risoluzioni dei link brevi Telegram è mantenuto per compatibilità con il timeout del server; tutti gli ASIN già identificati nelle pagine scansionate entrano nel catalogo.


## Pubblicazione sociale giornaliera
Vercel Schedules avvia la funzione privata `api/daily-social` alle 06:00, fuso Europe/Rome (anche in ora legale). Il job rilegge le fonti effettive del catalogo, sceglie il maggior ribasso completo di foto e coppia di prezzi, usa il tag affiliato già presente e pubblica su @pricely.site. Le segnalazioni Telegram sono marcate come tali, non come prezzi verificati in tempo reale; offerte condizionali, foto non disponibili e rilevazioni oltre 24 ore sono escluse. Le schede social usano il collegamento esatto `/?offer=ID&name=...` e non sostituiscono il prodotto se non disponibile.
Variabili segrete sulla sola produzione: `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_USER_ID`; il primo non va mai scritto nel repository o nel browser client. Il profilo viene verificato prima di pubblicare. `/api/social-status` è un controllo in sola lettura della connessione e dei contenuti pubblici del giorno. Il job verifica i post/storie prima di inviarli e non ripubblica alla cieca un invio incerto. Le storie e i post includono un QR per la pagina del prodotto; Meta non permette di aggiungere uno sticker link alla storia via API. L'invito a installare l'app dirige a Pricely (installazione PWA dal sito).
