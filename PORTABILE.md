# RisparmioFiscale — edizione locale portabile

## Avvio

1. Metti l'intera cartella **RisparmioFiscale-Portable** in una posizione scrivibile del PC (per esempio Documenti).
2. Fai doppio clic su **Avvia.cmd**.
3. Il browser si apre su `http://127.0.0.1:3100`. Se la porta è occupata, viene usata automaticamente una delle successive.
4. Crea la prima azienda oppure premi **Carica dati di esempio** per una prova.

Non servono Internet, account, Node.js installato, npm o un database esterno. Runtime e applicazione sono già inclusi. Richiede **Windows 10/11 x64** e un browser moderno. Non usare direttamente l'applicazione dentro uno ZIP: estrai prima tutta la cartella.

## Chiusura e trasferimento

Chiudere il browser non arresta l'applicazione. Fai doppio clic su **Chiudi.cmd** per chiudere il servizio e consolidare il database.

Per trasferire l'applicazione con tutti i dati:

1. Esegui **Chiudi.cmd** e attendi il messaggio di chiusura.
2. Copia **l'intera cartella**, compresa `data`, sull'altro PC Windows x64 (USB, disco esterno o copia file).
3. Esegui **Avvia.cmd** sul nuovo PC. Non modificare i percorsi e non installare dipendenze.

Le due copie sono indipendenti: le modifiche non vengono sincronizzate fra i PC. Non eseguire lo stesso database direttamente da una cartella di rete, OneDrive o una sincronizzazione attiva. Per usare il programma su un altro PC, copia prima la cartella sul suo disco locale.

## Dove sono i dati

- `data/risparmio-fiscale.sqlite`: database locale con aziende, bilanci, scenari e registro delle modifiche.
- `data/backup/`: copie consistenti del database. Una copia è creata automaticamente al primo avvio della giornata quando sono presenti dati. Puoi crearne altre da **Regole e metodologia → Crea backup SQLite**.
- `data/server.log`: log per risolvere problemi di avvio.
- `data/runtime.json`: informazioni temporanee sull'applicazione in esecuzione; non è il database.

I file Excel/CSV originali non vengono archiviati: vengono salvati gli importi normalizzati e il nome del file sorgente. I report si scaricano dal browser. Conserva separatamente i documenti originali.

Per ripristinare un backup: arresta con **Chiudi.cmd**, conserva una copia della cartella `data` attuale, quindi copia il backup scelto al posto di `data/risparmio-fiscale.sqlite`. Il ripristino deve avvenire con l'applicazione arrestata. I backup nella stessa cartella non proteggono dal guasto del disco: conserva periodicamente una copia su un altro supporto.

## Aggiornamenti

Chiudi l'applicazione e salva un backup prima di aggiornare. Un aggiornamento del programma deve sostituire soltanto codice, runtime e interfaccia, mantenendo la tua cartella `data`. Il comando di packaging del progetto preserva `data`.

## Accesso locale

Il servizio ascolta soltanto su `127.0.0.1`: non è un portale di rete e non si collega a un server esterno. Non è richiesto un login. Chi può accedere alla cartella e al tuo account Windows può leggere i dati: usa le protezioni del PC per limitarne l'accesso. Il database non è cifrato.

## Problemi comuni

- Se non si apre il browser, leggi l'indirizzo mostrato da Avvia.cmd e incollalo nel browser.
- Se l'avvio fallisce, controlla `data/server.log` e che la cartella sia scrivibile.
- Se Windows o un antivirus blocca l'esecuzione, non disattivare le protezioni: fai verificare i file dal responsabile IT. Questo pacchetto non dispone di un installer firmato.
- Se una seconda finestra ha modificato il bilancio, ricarica il portale prima di salvare.

## Perimetro fiscale

Questa è una prima versione operativa del software con **regole di simulazione dimostrative da validare**. Gestisce aziende/esercizi, bilanci, import CSV/XLSX, simulazioni IRES, scenari e report HTML stampabili in PDF. Non è una certificazione fiscale: le norme e i requisiti devono essere validati da un professionista prima dell'uso reale. Non include IRAP, paghe, bandi o professionisti.
