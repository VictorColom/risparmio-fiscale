# RisparmioFiscale — sorgenti dell'applicazione locale

## Versione GitHub Pages

La versione pubblica è una build statica. Salva aziende, bilanci e scenari in IndexedDB, nell'archivio del browser e del profilo in uso. Ogni browser ha un archivio separato. In **Regole e metodologia** puoi esportare e importare un backup JSON per trasferire i dati.

```powershell
$env:NEXT_PUBLIC_STORAGE = 'browser'
$env:NEXT_PUBLIC_BASE_PATH = '/risparmio-fiscale'
npm ci
npm run build
```

Pubblica il contenuto di `out` con un file vuoto `.nojekyll`. Per creare nuovamente una build portabile SQLite, rimuovi entrambe le variabili prima di compilare e confezionare il pacchetto.

React/Next.js e TypeScript, backend Node.js locale, database SQLite incorporato. Nessun Python, PostgreSQL, servizio cloud o font remoto. Il prodotto destinato all'utente è la cartella sorella `RisparmioFiscale-Portable`, con runtime Windows x64 incluso.

## Uso senza installazione

Leggere [PORTABILE.md](PORTABILE.md). Fare doppio clic su `Avvia.cmd` nella cartella portabile. Usare `Chiudi.cmd` prima di copiare la cartella su un altro PC. Il database viene creato vuoto al primo avvio; i dati dimostrativi sono opzionali.

## Sviluppo e confezionamento

Richiede Node.js 22.17.1 x64 (runtime verificato) o compatibile con `node:sqlite`.

```powershell
npm ci
npm test
npm run typecheck
npm run build
npm run package:portable
```

Il packaging genera `../RisparmioFiscale-Portable`, con Node, backend compilato, interfaccia statica e comandi di avvio/arresto. **Non modifica mai la cartella data già esistente**. Non serve copiare node_modules o i sorgenti sull'altro PC.

`npm run server` avvia il backend dal progetto dopo la build. Per verifiche con aggiornamento dell'interfaccia ricompilare con `npm run build`. `npm run dev` avvia il servizio Next.js per sviluppo dell'interfaccia: l'accesso al database richiede il backend e un proxy `/api` se si usano porte diverse. Per i test funzionali usare la build con `npm run server` o il pacchetto portabile.

## Persistenza e isolamento

`server/db.ts` usa SQLite incorporato nel runtime Node. Archivio JSON validato con Zod, transazioni, revisione per evitare sovrascritture concorrenti, log aggiornamenti, WAL con sincronizzazione FULL e backup consistenti tramite VACUUM INTO. All'arresto il WAL viene consolidato. Il salvataggio non usa localStorage: chiudere il browser o cambiare browser non elimina i dati.

Il backend ascolta soltanto su loopback. Controlla Host e Origin per limitare richieste da pagine esterne e attacchi di DNS rebinding. Non sono previsti login, accessi LAN o più studi remoti. L'arresto usa un token per singola esecuzione custodito nel file di stato locale. La cartella richiede accesso in scrittura; i dati non sono cifrati e sono protetti dall'accesso al PC.

## Funzioni

- Aziende/esercizi, inserimento manuale e ricerca.
- CSV/XLSX, primo foglio, 5 MB / 10.000 righe, anteprima e associazioni confermate. Le formule Excel vanno convertite in valori.
- Motore IRES con Decimal, capienza, quattro leve dimostrative, confronto imposte/spese.
- Fotografie degli scenari, esportazione HTML stampabile in PDF e archivio JSON.
- Backup SQLite su richiesta e giornaliero all'avvio.

Colonne CSV: `conto;descrizione;importo;categoria`. Modello scaricabile dall'interfaccia. Le categorie omesse si azzerano durante l'importazione, tranne l'aliquota. I numeri possono essere `1234.56` oppure `1.234,56`.

## Verifica e limiti

I test coprono il motore, i casi di capienza, CSV, persistenza SQLite, conflitti e backup copiato in un altro percorso. Il pacchetto va provato dopo ogni cambiamento del runtime. SQLite è contrassegnato sperimentale da Node 22.17.1; la versione del runtime è fissata e inclusa nel pacchetto.

Le regole `2026-demo.1` sono **dimostrative e non validate per uso professionale**. Non basta cambiare l'anno per applicare norme storiche. Non sono inclusi IRAP, IVA, contributi, recuperi pregressi, paghe, bandi, professionisti, fiscalità differita o riconciliazione fiscale automatica. Riferimenti e requisiti sono visibili nel portale. La spesa non equivale al risparmio, e le deduzioni anticipate non sono benefici permanenti.

La prima anteprima privata online, creata prima della scelta locale, è indipendente da questa versione: non riceve i dati del database locale e non viene aggiornata da questi comandi. Il flusso di pubblicazione è stato abbandonato; `.openai/hosting.json` resta solo come traccia della precedente anteprima.
