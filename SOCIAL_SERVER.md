# Pricely — regia social Vercel

- 06:00 Europe/Rome: Instagram feed e storia tramite il job esistente; Threads e Telegram in coda, anche se la storia fallisce. Telegram usa il canale broadcast privato Pricely, senza discussione collegata.
- 06:10: TikTok foto statica; 06:20: Facebook foto statica.
- 06:30: recupero storia Instagram esistente, solo se manca.
- `/api/tiktok-daily` non restituisce mai un articolo sostitutivo rispetto a Instagram. `/api/social-status` espone `serverDispatch`, senza credenziali.

## Attivazione graduale (nessun acquisto)

Le uscite aggiuntive sono disattivate per impostazione predefinita. Non sospendere i job ChatGPT prima del collaudo delle rispettive credenziali e del registro. Usare esclusivamente variabili di produzione Vercel, variabili segrete per i token; non inserirli nel repository o nei messaggi.

| Variabile | Valore/funzione |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` oppure `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Registro durevole con SET NX, servizio già autorizzato o piano gratuito, prima dell'attivazione. |
| `THREADS_ACCESS_TOKEN` | Token Threads abilitato alla lettura e pubblicazione per il profilo autorizzato. |
| `THREADS_USER_ID` | ID app-scoped confermato per il nuovo token, solo se diverso dall'ID noto. Il nome utente è comunque verificato. |
| `FACEBOOK_PAGE_ACCESS_TOKEN` | Token della pagina Facebook autorizzata, permessi lettura post e pubblicazione. |
| `METRICOOL_API_TOKEN` | Solo se l'account possiede già accesso REST abilitato; non acquistare un piano. Gli account Free/Starter non offrono API REST. Il connettore MCP ChatGPT non fornisce al server il token necessario. |
| `TELEGRAM_BOT_TOKEN` | Token segreto BotFather del bot amministratore con il solo diritto necessario a pubblicare. |
| `TELEGRAM_CHAT_ID`, `TELEGRAM_BOT_USERNAME` | ID del canale broadcast autorizzato e username del bot. |
| `PRICELY_SERVER_TELEGRAM` | Impostare `1` solo dopo verifica di connessione e permessi; il bot non può leggere la cronologia canale, quindi è obbligatorio mantenere il registro anti-duplicati e non pubblicare manualmente la stessa offerta. |
| `PRICELY_SERVER_THREADS`, `PRICELY_SERVER_FACEBOOK`, `PRICELY_SERVER_TIKTOK` | Impostare `1` **separatamente**, solo dopo aver verificato permessi, credenziali, registro e compatibilità API, e disabilitato la corrispondente pubblicazione esterna. |

Token Threads longevi richiedono rinnovo periodico. Per TikTok la Direct Post API non verificata consente solo pubblicazioni private e le utility interne non sono ammesse al percorso di audit: usare un servizio autorizzato già idoneo o mantenere il connettore esistente. Nessun acquisto è necessario per usare il sito e Instagram. Non tentare di aggirare limiti o procedure OAuth.

Le pubblicazioni future richiedono una corrispondenza univoca dell'articolo e dei prezzi con il feed Instagram e un JPEG firmato effettivamente raggiungibile. Il registro atomico è obbligatorio per i nuovi invii; se un esito è incerto mantiene il blocco per la giornata. Il planner Metricool viene controllato prima di creare una bozza; il job non la rende pubblicabile se il singolo allegato non è verificato. Le ricevute non confermate non sono dichiarate pubblicate. I test simulano le API: l'esito reale va confermato nel feed dopo l'attivazione.

Test: `node --test test/social-dispatch.test.js`.

