# PRICELY — Prompt completo per Base44 e specifica di ricostruzione Vercel

## Prompt da incollare in Base44

Ricostruisci e completa l'applicazione **Pricely** partendo dal progetto esistente, senza creare un sito nuovo con una grafica inventata. Il progetto originale e la sua interfaccia attuale sono la fonte di verità: conserva la stessa identità visiva, palette, font, spaziature, header, menu, card, bordi, icone, comportamento responsive e gerarchia delle sezioni. Non semplificare e non ridisegnare arbitrariamente. Prima di modificare, analizza tutte le pagine, i componenti, le entità, le funzioni backend, le automazioni e le integrazioni già presenti. Mantieni tutte le funzioni esistenti che non sono esplicitamente sostituite qui sotto.

### Scopo
Pricely è un radar di offerte Amazon. Deve mostrare le migliori occasioni realmente presenti nel feed di Pricely, ordinate per percentuale di sconto, e permettere all'utente di seguire prodotti tramite una Lista dei desideri e ricevere avvisi quando nel feed compare un'offerta migliore/disponibile.

### Homepage e gerarchia visiva
- Mantieni la grafica originale del progetto Base44, senza cambiare layout, colori o stile.
- La testata/hero deve mantenere il testo:
  - «Selezione pricely.»
  - «Le occasioni migliori, categoria per categoria»
  - «Solo 3 prodotti per categoria, ordinati dal maggiore sconto al minore.»
- Il titolo e il sottotitolo devono avere la stessa evidenza e dimensione/ampiezza già definite nel progetto originale.
- Subito sotto, mostra la sezione **BOMBA DELLA GIORNATA**, conservando il riquadro e il bordo rosso già richiesti e la relativa intestazione ben visibile.
- La Bomba della giornata mostra i 3 articoli con la percentuale di sconto più alta tra tutte le offerte valide del feed, in ordine decrescente. Non usare prodotti inventati o dati dimostrativi.
- Sotto la Bomba, mostra le categorie e per ciascuna un massimo di 3 prodotti, ordinati dal maggiore sconto al minore.
- Conserva gli altri elementi, pagine, filtri, controlli e sezioni presenti nella versione originale, anche se non elencati in questo prompt.

### Schede prodotto e link
- Ogni scheda deve mostrare i dati effettivi disponibili: immagine, titolo, prezzo attuale, prezzo precedente/listino, percentuale di sconto e categoria.
- Il pulsante di acquisto deve essere chiaramente identificabile e usare il link specifico dell'offerta, non una ricerca generica quando esiste un URL prodotto valido.
- Tutti i link Amazon devono mantenere il tag affiliato **affariradar0b-21**.
- Aprire i link Amazon in una nuova scheda/finestra in modo affidabile, anche fuori dall'anteprima/editor e su dispositivi mobili.
- Prima di aprire un link, verificare che ASIN, titolo e URL corrispondano allo stesso prodotto. Non indirizzare a un articolo diverso o a un accessorio non pertinente.
- Non mostrare prezzi, sconti, immagini o disponibilità inventati. Se un dato manca, non simularlo.

### Categorie e ordinamento
- Le categorie devono provenire dai dati reali delle offerte e mantenere le categorie già configurate nel progetto.
- Ogni categoria mostra massimo 3 articoli, scelti in base allo sconto percentuale più alto.
- L'ordinamento è decrescente per sconto.
- La ricerca e i filtri di categoria già presenti devono continuare a funzionare.
- Evitare duplicati dello stesso prodotto tra sezioni quando la logica originale li esclude.

### Lista dei desideri
- Conserva la funzione e il nome **Lista dei desideri**.
- L'utente deve poter aggiungere e rimuovere prodotti dalla lista, sia dalle schede prodotto sia dalla funzione di inserimento manuale, se già presente.
- Non deve esserci una soglia di sconto impostabile dall'utente: rimuovere il vecchio campo/filtro soglia, se presente.
- Per ogni elemento della lista, cercare corrispondenze esclusivamente tra le offerte già presenti nel feed Pricely. Non effettuare ricerche indiscriminate sull'intero catalogo Amazon.
- Identificare prima la corrispondenza tramite ASIN esatto. Se l'ASIN non è disponibile, usare il titolo con un controllo rigoroso di somiglianza e coerenza, evitando accessori, varianti incompatibili e prodotti diversi.
- Se esistono più offerte corrispondenti nel feed, selezionare e mostrare quella con la percentuale di sconto più alta disponibile.
- Il pulsante dell'offerta nella Lista dei desideri deve aprire proprio il prodotto corrispondente selezionato, con il link Amazon affiliato corretto. Non deve limitarsi a mostrare il nome dell'articolo o aprire una ricerca generica quando è disponibile un link specifico.
- Mostrare uno stato chiaro quando non esiste ancora un'offerta corrispondente nel feed.

### Avvisi e notifiche
- Gli avvisi sono collegati alla Lista dei desideri.
- Quando un prodotto desiderato compare nel feed o la sua offerta migliora, aggiornare lo stato dell'avviso e mostrare l'offerta con lo sconto massimo disponibile.
- Evitare notifiche ripetute per la stessa identica offerta; notificare nuovamente solo quando cambia realmente l'offerta rilevante secondo la logica del progetto.
- Conservare il pannello/contatore degli avvisi già esistente.
- Se sono già implementate notifiche browser, conservarle e gestire correttamente la richiesta di autorizzazione.
- Distinguere chiaramente le notifiche utilizzabili solo mentre il sito è aperto dalle push in background. Non dichiarare attive push in background se non sono state implementate con service worker e infrastruttura push.
- Gestire errori e permessi negati senza bloccare il resto del sito.

### Dati, feed e backend
- Recuperare e riutilizzare il feed e le funzioni backend originali di Pricely, comprese le fonti e le trasformazioni dei dati.
- Non sostituire il feed originale con un array statico, prodotti demo o un feed fittizio.
- Mantenere la logica di normalizzazione dei campi (ASIN, titolo, immagine, prezzo, prezzo precedente, sconto, categoria, URL e titolo Amazon).
- Calcolare lo sconto in modo coerente: se il feed fornisce uno sconto valido, usarlo; altrimenti calcolarlo dal prezzo precedente e dal prezzo attuale.
- Gestire paginazione, errori, timeout, dati mancanti e feed temporaneamente non disponibile.
- Conservare eventuali segreti e credenziali lato server; non esporli nel browser.
- Se il feed originale o una credenziale non è disponibile, segnalare esattamente quale configurazione manca. Non inventare una nuova sorgente.

### Persistenza e qualità
- La Lista dei desideri e le preferenze devono essere persistenti secondo il sistema già previsto dal progetto (account/database o storage locale, in base all'implementazione originale).
- Evitare perdita dei dati al refresh.
- Mantenere compatibilità desktop e mobile.
- Gestire stati di caricamento, lista vuota, nessun risultato ed errori.
- Non introdurre modifiche non richieste alle funzionalità esistenti.
- Verificare tutte le azioni principali: ricerca, filtri, ordinamento, aggiunta/rimozione wishlist, abbinamento dell'offerta migliore, apertura link Amazon e notifiche.
- Prima di concludere, fornire un riepilogo delle funzioni mantenute, delle funzioni corrette e delle eventuali dipendenze/credenziali mancanti.

### Vincoli assoluti
1. Non cambiare la grafica originale.
2. Non creare un nuovo sito semplificato.
3. Non usare offerte o prodotti dimostrativi.
4. Non impostare soglie di sconto nella Lista dei desideri.
5. Le offerte della wishlist devono provenire solo dal feed Pricely e deve essere scelta quella con sconto massimo.
6. Ogni link Amazon deve aprire il prodotto corretto e includere il tag affiliato.
7. Non dichiarare completata una funzione che non è stata realmente testata.

---

## Specifica tecnica per la ricostruzione su Vercel

Repository: https://github.com/mailferrariemanuele-hash/pricely  
Deploy Vercel già esistente: https://pricely-aacgy60q0-mailferrariemanuele-5482.vercel.app  
Dominio previsto: https://pricely.site  
Tag Amazon Associates: `affariradar0b-21`

### Funzioni obbligatorie
- Home con hero originale e sezione Bomba della giornata rossa.
- Tre migliori offerte globali.
- Massimo tre offerte per categoria, ordinate per sconto.
- Schede prodotto con dati reali e CTA Amazon.
- Ricerca e filtri.
- Lista dei desideri persistente.
- Matching wishlist solo sul feed Pricely, ASIN prima e titolo come fallback rigoroso.
- Selezione automatica della migliore percentuale di sconto disponibile per ogni desiderio, senza soglia configurabile.
- Link diretto e verificato alla specifica offerta, con tag affiliato.
- Avvisi/contatore collegati alla wishlist.
- Notifiche browser solo se correttamente autorizzate e implementate.
- Layout responsive e stati di caricamento/errore/vuoto.

### Dipendenze da recuperare prima del rilascio
- Feed originale Pricely e relativo URL/endpoint.
- Variabili ambiente e segreti backend non trasferibili automaticamente.
- Eventuali entità/database, funzioni server, automazioni e configurazioni di notifica presenti in Base44.
- Screenshot della homepage e delle sezioni originali, se il codice/stili originali non sono esportabili, per riprodurre fedelmente la grafica.

### Criterio di completamento
Pricely su Vercel è pronto solo quando la UI corrisponde alla versione originale e tutte le funzioni obbligatorie sono collegate ai dati reali e testate. Un deploy verde con una pagina dimostrativa non è un completamento.


## Dettagli verificati recuperati dal sorgente originale Base44

Questi elementi non sono ipotesi: sono stati letti dal codice effettivo dell'app Base44.

- Framework originale: TanStack Start / React 19, route home in `src/routes/index.jsx`.
- Aspetto originale: pagina chiara `#f7f8fc`, header bianco sticky con effetto blur, palette viola (CTA principale `violet-600`), testo slate, card bianche arrotondate, ombre leggere. I pulsanti principali e le categorie usano il viola; la scheda della migliore offerta usa una barra e CTA rosse.
- Navigazione: Offerte, Categorie, Lista dei desideri, pulsante avvisi, installazione Pricely.
- Categorie originali: Elettronica, Casa e cucina, Informatica, Moda, Bellezza e cura persona, Sport e tempo libero, Giochi e giocattoli, Auto e moto, Altre occasioni. Il filtro include anche Tutte.
- La home include l'introduzione «Selezione pricely.» e «Le occasioni migliori, categoria per categoria», l'esplorazione per passione/categoria, la selezione offerte e il riquadro Lista dei desideri.
- Feed originale: scraping di 17 canali Telegram pubblici, con post recenti (finestra massima 4 giorni), estrazione di titolo, prezzo, prezzo precedente, percentuale di sconto, data, link e immagine.
- Il feed risolve l'ASIN da link Amazon o redirect abbreviati, verifica la pagina Amazon e recupera titolo e immagine ufficiale quando disponibili. Deduplica per ASIN e restituisce fino a 500 offerte.
- Endpoint originali: `/api/public-routes/offers`, `/api/public-routes/amazon`, `/api/public-routes/product-image`.
- La pagina aggiorna il feed ogni 5 minuti e quando la scheda torna visibile.
- La PWA usa `public/manifest.webmanifest` e `public/sw.js`, con installazione su dispositivo.
- La ricerca originale prevede suggerimenti e, quando non trova corrispondenze nel feed, può aprire la ricerca Amazon con tag affiliato.
- I prodotti salvati e gli articoli inseriti manualmente sono distinti nella Lista dei desideri. Il matching deve scegliere la migliore percentuale di sconto nel feed, senza soglia personale, e deve restare limitato alle offerte raccolte da Pricely.
- Le notifiche browser sono basate sui permessi del browser e sulle offerte trovate per i prodotti salvati/inseriti. Non vanno presentate come push garantite in background se non esiste un'infrastruttura push completa.

Il sito Vercel deve mantenere questi dettagli e le modifiche successive concordate (in particolare la **Bomba della giornata con 3 offerte** e l'eliminazione della soglia di sconto nella Lista dei desideri).
