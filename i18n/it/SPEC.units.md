<!-- nac3-translation-store
locale: it
source: SPEC.md
source_version: 2.11.2
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 NAC3 -- Native Agent Contract | heading -->
# NAC3 -- Native Agent Contract

<!-- u 407f10063f17 | 1 NAC3 -- Native Agent Contract | prose -->
**Versione:** 2.11.2 (stabile -- la superficie v2.5, i ganci di estensione di plugin della v2.6 (scoperta, autodescrizione, emitter-listen), la superficie di autenticità della v2.7 (manifest verificati con HMAC, provenienza dello smistamento, il validatore che sonda, le porte di superficie di 15.12, il profilo senza schermo), il vocabolario della v2.8 (45 ruoli di superficie, 7 alias dichiarati, la tabella completa degli eventi di 6.4, e `register_role`), il vocabolario di documento della v2.9 e le foglie della v2.10: gli otto ruoli che completano una famiglia che questo documento aveva già dichiarato, più `declare_completion_event` -- la porta che permette a un host di dire quale evento conferma un ruolo canonico che il protocollo dichiara senza nessuno, e la porta della v2.11 per l'interno del canvas: la riga del canvas di disegno in 15.12 con l'indice dell'interno di 15.12.8, e il raster dichiarato fuori ambito)
**Stato:** Versione stabile. L'etichetta di distribuzione `latest` di npm punta qui; la sezione 9.1 dice cosa garantisce e cosa non garantisce una preversione. Questo documento dichiara la sua versione in esattamente un posto, la riga sopra. Gli RFC pubblicati e la loro evidenza di Livello 2 + Livello 3 sono elencati in `README.md` e `runtime/CHANGELOG.md`.
**Licenza:** Apache-2.0
**Editore:** Yujin (yujin.app)
<!-- u 0b1780790faf | 2 0. Purpose | heading -->
## 0. Scopo

<!-- u 582895d698d2 | 2 0. Purpose | prose -->
NAC3 è un contratto fra le interfacce web e gli agenti che le
guidano. Fra gli agenti ci sono gli esecutori vocali, gli intermediari
LLM, i bot RPA, gli strumenti di accessibilità e gli esecutori di test
end-to-end. Il contratto specifica:

<!-- u 7c6c7f420b83 | 2 0. Purpose | prose -->
1. **Come vengono nominati gli elementi** -- perché un agente possa
   chiedere "fai clic sul pulsante salva" e risolverlo a un unico nodo
   del DOM.
2. **Come si applicano i verbi** -- perché un agente possa chiamare
   `NAC.click(id)`, `NAC.fill(id, value)`, `NAC.tab(plugin, key)`,
   ecc., senza collante per applicazione.
3. **Come viene segnalato il completamento** -- perché un agente sappia
   quando un passo è finito, con una famiglia di eventi deterministica
   per ruolo.
4. **Come viene preservata la provenienza** -- perché un sistema a
   valle possa distinguere un clic reale dell'utente da uno
   sintetizzato.

<!-- u 878edf1e669e | 2 0. Purpose | prose -->
NAC3 aggiunge uno strato sottile sopra il framework con cui già
renderizzi. Non sostituisce ARIA, React, Vue né il tuo design system.

<!-- u c5107b92723f | 3 1. Roles | heading -->
## 1. Ruoli

<!-- u 1c95af0b21ce | 3 1. Roles | prose -->
Ogni elemento del DOM rilevante per un agente porta `data-nac-role`.

<!-- u bee50613ffdc | 4 1.1 Core roles | heading -->
### 1.1 Ruoli del nucleo

<!-- u 345f9daa4832 | 4 1.1 Core roles | prose -->
I ruoli qui sotto sono il vocabolario che il protocollo dichiara dalla
v1.0, più le aggiunte che ogni riga annota:

<!-- u dfae9890f1ae | 4 1.1 Core roles | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `plugin` | Un modulo di interfaccia autonomo (una pagina, un pannello, un insieme di widget). | `<article data-nac-plugin="invoice">` |
| `section` | Un punto di riferimento dentro un plugin (intestazione, corpo, piè di pagina, barra laterale). | `<section data-nac-role="section">` |
| `region` | Un'area nominabile dentro una sezione (un gruppo di schede, un elenco di risultati). | `<div data-nac-role="region">` |
| `action` | Un widget cliccabile che innesca un verbo (pulsante, link usato come pulsante). | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | Un input che l'utente digita o commuta (testo, numero, casella, radio, data, file). | `<input data-nac-role="field">` |
| `option` | Un'opzione selezionabile dentro un campo (figlio di combobox / select / gruppo di radio). | `<li data-nac-role="option">` |
| `tab` | Un selettore di pannello commutabile. **Obbligatorio quando `data-nac-id` corrisponde a `^tab\.`** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | Un salto del percorso di navigazione. | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | Un controllo di espansione/chiusura. | `<button data-nac-role="accordion-toggle">` |
| `step` | Un indicatore di passo di una procedura guidata. | `<li data-nac-role="step">` |
| `pagination-item` | Un controllo di salto pagina in un elenco paginato. | `<button data-nac-role="pagination-item">` |
| `confirm-button` | Un pulsante conferma/annulla dentro una finestra di conferma. | `<button data-nac-role="confirm-button">` |
| `sort-control` | Un'intestazione di colonna che ordina. | `<th data-nac-role="sort-control">` |
| `filter-control` | Un innesco di filtro di colonna. | `<button data-nac-role="filter-control">` |
| `data-table` | L'host di una tabella di dati (dalla 2.1). | `<table data-nac-role="data-table">` |
| `navigation` | Una regione di navigazione di riferimento. **Non è una scheda.** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | La finestra modale di una richiesta di conferma. | `<div data-nac-role="confirm-dialog">` |
| `draggable` | Un elemento che l'utente può prendere e spostare (dalla 1.6.2). | `<li data-nac-role="draggable">` |
| `drop-target` | Un posto dove un `draggable` può essere rilasciato (dalla 1.6.2). | `<ul data-nac-role="drop-target">` |
| `button` | **Tollerato, non raccomandato.** Un pulsante legacy che deve solo essere cliccabile, senza contratto d'azione. Il runtime lo tratta come `action`. Preferisci `action` con un `data-nac-action` esplicito. | `<button data-nac-role="button">` |

<!-- u 988c0b6a685f | 5 1.2 Surface roles (v2.8) | heading -->
### 1.2 Ruoli di superficie (v2.8)

<!-- u a4388c047bf2 | 5 1.2 Surface roles (v2.8) | prose -->
I venti ruoli qui sopra sono il vocabolario che il protocollo
dichiarava fino alla v2.7. Non sono il vocabolario che il protocollo
*usava*: misurato su questo albero il 2026-11-25, **c'erano 67 ruoli
distinti in uso e 52 di essi non erano dichiarati in nessun posto** --
né in questa tabella, né nell'insieme dei ruoli noti al runtime, né
nella mappa degli eventi di completamento di un clic. Il runtime
emetteva già 121 eventi `nac:*` distinti, dei quali questo documento
ne nominava 16.

<!-- u 231048d67d49 | 5 1.2 Surface roles (v2.8) | prose -->
Quel buco non era cosmetico. `NAC.click()` scegle l'evento che
aspetta a partire dal ruolo dell'elemento, e un ruolo che non conosce
ricade sulla famiglia `action` -- quindi un clic su un widget che
risponde con `nac:map:marker_selected` aspettava cinque secondi
`nac:action:succeeded`, scadeva, e segnalava che *il widget* non aveva
confermato. Il protocollo incolpava la pagina per non parlare una
parola che il protocollo non aveva.

<!-- u 26e025b5fa1f | 5 1.2 Surface roles (v2.8) | prose -->
I ruoli qui sotto chiudono quel buco. Sono **additivi**: niente della
tabella sopra ha cambiato significato, e la promessa 3 della sezione
12 (l'insieme dei ruoli canonici non si restringe mai) resta valida.
La sezione 1.5 dichiara le sette ortografie ereditate che questo
albero aveva fatto crescere, ognuna mappata al ruolo canonico che
significa, così che nessun markup che funzionava smetta di
funzionare.

<!-- u d049c22c52e4 | 5 1.2 Surface roles (v2.8) | prose -->
**Mappe.** L'interno di una mappa è disegnato, non marcato. L'host
indirizza ciò che gli appartiene; i pixel restano fuori portata
(sezione 15.12).

<!-- u 6c194b68656f | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `map` | La vista di una mappa. Il suo stato proprio (centro, zoom) è leggibile; il suo interno si raggiunge con gli elementi qui sotto, mai con coordinate dentro un id. | `<div data-nac-role="map">` |
| `map-layer` | Un livello di una mappa che si può accendere e spegnere. | `<li data-nac-role="map-layer">` |
| `map-marker` | Un punto di interesse su una mappa. | `<button data-nac-role="map-marker">` |

<!-- u 9ceb27eaf8a3 | 5 1.2 Surface roles (v2.8) | prose -->
**Grafici.** L'unica famiglia in cui ciò che un agente ha bisogno è
*leggere*, non premere. `chart-series` è la parte operabile;
`chart-point` porta il dato ed è di sola lettura.

<!-- u bc59f3226da8 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `chart` | L'host di un grafico. | `<figure data-nac-role="chart">` |
| `chart-series` | Una serie di un grafico. Cliccabile: accendere e spegnere una serie è l'operazione che un grafico offre. | `<li data-nac-role="chart-series">` |
| `chart-point` | Un dato di una serie. Sola lettura: è indirizzabile perché un agente possa leggere un valore che altrimenti dovrebbe dedurre dai pixel. | `<circle data-nac-role="chart-point">` |

<!-- u 8f10ca044288 | 5 1.2 Surface roles (v2.8) | prose -->
**Calendario.**

<!-- u 1420c3628355 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `calendar` | L'host di un calendario. Porta il suo stato di vista (mese / settimana / giorno), che cambia senza che nessun elemento venga operato. | `<div data-nac-role="calendar">` |
| `calendar-event` | Una voce di un calendario. | `<li data-nac-role="calendar-event">` |

<!-- u 548c83ffab37 | 5 1.2 Surface roles (v2.8) | prose -->
**Albero.**

<!-- u 58a05037409e | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `tree` | L'host di un albero. | `<ul data-nac-role="tree">` |
| `tree-node` | Un nodo di un albero. Il suo stato di espansione è `data-nac-state`, non un ruolo a parte. | `<li data-nac-role="tree-node">` |
| `tree-children` | Il contenitore che porta i figli di un `tree-node`. Esiste come ruolo perché un sottoalbero chiuso è presente nel DOM e non è operabile, che è esattamente la distinzione che un agente deve poter fare. | `<ul data-nac-role="tree-children">` |

<!-- u a486631e029d | 5 1.2 Surface roles (v2.8) | prose -->
**Timeline.** Una timeline è di solito paginata, ed è per questo che i
suoi eventi di caricamento sono normativi (sezione 6.4): un agente che
non può sentire `nac:timeline:loaded_more` segnala la prima pagina
come se fosse tutto il registro.

<!-- u 4933f83f5171 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `timeline` | Un flusso cronologico. | `<ol data-nac-role="timeline">` |
| `timeline-item` | Una voce di una timeline. | `<li data-nac-role="timeline-item">` |

<!-- u b8b82138205f | 5 1.2 Surface roles (v2.8) | prose -->
**Carousel.** L'unica famiglia in cui il protocollo deve parlare del
tempo: un carousel con autoplay cambia senza che nessuno lo tocchi,
quindi ciò che un agente ha letto un istante prima può smettere di
essere vero. La sezione 6.4 tiene `nac:carousel:advanced` (il verbo si
è compiuto) distinto da `nac:carousel:slide_changed` (lo stato si è
spostato, e può essersi spostato da solo).

<!-- u 44c1490066a6 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `carousel` | Un contenitore di diapositive che PUÒ avanzare da solo. | `<div data-nac-role="carousel">` |
| `carousel-slide` | Una diapositiva di un carousel. | `<li data-nac-role="carousel-slide">` |

<!-- u 9edfa8bfe4be | 5 1.2 Surface roles (v2.8) | prose -->
**Live regions.** Ciò che l'agente non ha chiesto e di cui deve
accorgersi comunque. Queste mappano uno a uno su ARIA, ed è
deliberato: `docs/ACCESSIBILITY.md` afferma che ciò che rende
un'interfaccia navigabile da un agente la rende navigabile da uno
screen reader, e qui questo smette di essere una frase.

<!-- u a0ea3fbd52d5 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `status` | Una dichiarazione breve dello stato attuale, sostituita sul posto (ARIA `role="status"`, polite). | `<span data-nac-role="status">` |
| `log` | Un registro che solo cresce, dove le voci nuove arrivano alla fine (ARIA `role="log"`). | `<div data-nac-role="log">` |
| `toast` | Una notifica transitoria che scompare da sola. Cliccarla la scarta. | `<div data-nac-role="toast">` |
| `toast-region` | Il contenitore a cui viene aggiunto un `toast`. La stessa coppia elemento/contenitore di `data-table` e `row`. | `<div data-nac-role="toast-region">` |
| `banner` | Una notifica che persiste finché non viene scartata. | `<div data-nac-role="banner">` |
| `feedback` | L'esito di una operazione, attaccato al controllo che l'ha prodotto: uno stato, un messaggio e un errore opzionale. Più stretto di `status`, e lo legge `NAC.read_feedback()`, che è il motivo per cui è un ruolo a sé. | `<span data-nac-role="feedback">` |

<!-- u 54e246da42a7 | 5 1.2 Surface roles (v2.8) | prose -->
**Sovrapposizioni.** Una sovrapposizione crea l'unico problema che un
agente non può aggirare da solo: ciò che stava dietro è ancora nel DOM
e non è più operabile. Un host che sovrappone DOVREBBE dichiarare
`undrivable_until` (sezione 19.1) sulle voci che copre, perché un
rifiuto nomini il cancello invece di segnalare un elemento nascosto.

<!-- u 9314531be574 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `modal` | Una sovrapposizione che copre tutta la superficie che ha dietro. `confirm-dialog` è il caso particolare di un modal che chiede una conferma; `modal` è quello generale. | `<div data-nac-role="modal">` |
| `drawer` | Una sovrapposizione ancorata a un bordo. L'unico ruolo con uno stato intermedio proprio (`peek`: parzialmente aperto, e cosa sia operabile in quello stato lo dichiara l'host). | `<aside data-nac-role="drawer">` |
| `bottom-sheet` | Una sovrapposizione ancorata al bordo inferiore. | `<div data-nac-role="bottom-sheet">` |

<!-- u 9c18297a2133 | 5 1.2 Surface roles (v2.8) | prose -->
**Controlli il cui valore non è il loro testo.** Un combobox mostra
"Argentina" e manda `AR`; uno slider mostra una posizione e manda un
numero. Questi dichiarano che il campo ha opzioni risolvibili o un
intervallo numerico, che è ciò che dice a un agente di passare per
`NAC.options()` / `NAC.set_options_resolver()` (sezione 5.1.3) invece
di digitare ciò che vede.

<!-- u e72cee8c354b | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `combobox` | Un campo il cui testo visibile non è il suo valore. | `<input data-nac-role="combobox">` |
| `listbox` | Una lista di opzioni la cui selezione è il valore. I suoi figli sono `option`. | `<ul data-nac-role="listbox">` |
| `slider` | Un controllo di valore continuo. | `<input type="range" data-nac-role="slider">` |
| `richtext` | Un editor di testo ricco. Le sue operazioni (formato, link, menzione) non sono modifiche di valore e hanno eventi propri. | `<div data-nac-role="richtext">` |

<!-- u 453155eab296 | 5 1.2 Surface roles (v2.8) | prose -->
**Schede, passi e fisarmoniche: i contenitori che mancavano al
protocollo.** Ognuna di queste tre famiglie dichiarava il suo
*controllo* e non il suo *contenuto*, quindi un agente poteva attivare
una scheda e non aveva modo di nominare ciò che era apparso.

<!-- u 397c19426e94 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `tablist` | Il contenitore dei controlli `tab` (ARIA `role="tablist"`). | `<div data-nac-role="tablist">` |
| `tabpanel` | Il contenuto che un `tab` rivela (ARIA `role="tabpanel"`). | `<section data-nac-role="tabpanel">` |
| `stepper` | Il contenitore degli indicatori `step`. | `<ol data-nac-role="stepper">` |
| `accordion-section` | Il contenuto che un `accordion-toggle` rivela. | `<section data-nac-role="accordion-section">` |

<!-- u c31c92728c79 | 5 1.2 Surface roles (v2.8) | prose -->
**Contenitori di navigazione.** Misurato, non supposto: in questo
albero `breadcrumb` sta su un `<nav>` e `pagination-control` sul
contenitore del paginatore, quindi nessuno dei due era un'ortografia
rivale di `breadcrumb-item` / `pagination-item`. Erano i contenitori,
e i contenitori non erano mai stati dichiarati.

<!-- u f1121cb255a1 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `breadcrumb` | Il contenitore dei salti `breadcrumb-item`. | `<nav data-nac-role="breadcrumb">` |
| `pagination-control` | Il contenitore dei controlli `pagination-item`. | `<div data-nac-role="pagination-control">` |

<!-- u 359def68c468 | 5 1.2 Surface roles (v2.8) | prose -->
**Identità, e lo stato dell'interfaccia stessa.** Gli ultimi due sono
quelli che contano più per un agente e quelli che è costato più dire:
la differenza fra "non ha ancora caricato", "qui non c'è niente, e
questo non è un errore" e "è fallito" è la differenza fra aspettare,
andare avanti, e segnalare un problema. Nessuno dei quattro è
cliccabile, e nessuno è nella mappa degli eventi di completamento --
metterli lì farebbe promettere a `click()` un completamento che
nessuno emette.

<!-- u ad24c5e4a1f0 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `avatar` | L'identità visiva di una persona o di un account. Sola lettura. | `<span data-nac-role="avatar">` |
| `presence-indicator` | La disponibilità di una persona o di un account. Cambia senza essere operata; il suo valore è in `data-nac-state`. | `<span data-nac-role="presence-indicator">` |
| `skeleton` | Un riempimento che sta dove sarà il contenuto reale. Significa **non ha ancora caricato**, mai "vuoto". | `<div data-nac-role="skeleton">` |
| `empty-state` | L'elemento mostrato al posto del contenuto quando non ce n'è. Significa **non c'è niente da mostrare, e questo non è un errore**. | `<div data-nac-role="empty-state">` |

<!-- u bb800d052357 | 5 1.2 Surface roles (v2.8) | prose -->
**Struttura.** L'ultimo gruppo è quello in cui il lavoro è stato
soprattutto su ciò che NON si dichiara (gli scarti stanno nella
sezione 1.5). Questi sette sono rimasti perché ognuno è consumato da
qualcosa: tre vengono interrogati dal runtime di riferimento stesso,
uno è l'host di un verbo documentato, e uno è la porta che la sezione
15.12 ha deciso.

<!-- u b7d8debe6b8a | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `list` | Una collezione ordinata. L'host di `NAC.reorder()`, il cui evento di completamento è `nac:list:reordered`. | `<ul data-nac-role="list">` |
| `row` | Una riga di una `data-table`. La legge il runtime di riferimento per collocare gli id delle celle. | `<tr data-nac-role="row">` |
| `menu` | Un menu a comparsa. **Non è un landmark `navigation`**: un menu è transitorio e copre, un landmark è permanente. | `<div data-nac-role="menu">` |
| `label` | Il nome umano di un controllo. Lo legge il runtime di riferimento quando deriva un'etichetta per un elemento che non ce l'ha. | `<span data-nac-role="label">` |
| `value` | Il valore reso di un dato. Sola lettura, e la ragione per cui esiste: un agente senza schermo (sezione 19) non ha altro modo di indirizzare un numero che sta solo sullo schermo. | `<strong data-nac-role="value">` |
| `paragraph` | Un blocco di prosa indirizzabile per la lettura. Dichiarato per la stessa ragione di `value`: sotto la sezione 19 leggere è una capacità, non un effetto collaterale dell'avere uno schermo. | `<p data-nac-role="paragraph">` |
| `canvas` | Un host il cui interno **non è nel DOM**. Un ruolo non basta per operarlo: il suo interno si raggiunge con il contratto di estensione di plugin della sezione 15, che è la porta che la sezione 15.12 ha assegnato a questa superficie. Dichiarare `canvas` senza quel contratto sarebbe promettere ciò che non si può consegnare. | `<div data-nac-role="canvas">` |

<!-- u d84bd2aa5c48 | 5 1.2 Surface roles (v2.8) | prose -->
**Documento (v2.9).** Il gruppo che misurare il sito stesso di questo
progetto ha messo nella tabella. Il generatore che rende questa
specifica come pagina NAC3 dipinge questi cinque su ogni pagina che
emette -- 45 677 elementi su 526 pagine, misurato il 2026-11-27 con il
validatore pubblicato -- e fino alla v2.9 il vocabolario non li aveva,
cosi il documento che dichiara il vocabolario veniva servito marcato
con parole che esso stesso non dichiarava. Sono **additivi** e di sola
lettura: la promessa 3 della sezione 12 regge, e nessuno di essi ha un
evento di completamento (sezione 6.4).

<!-- u fed2b3d641e3 | 5 1.2 Surface roles (v2.8) | prose -->
Sono dichiarati invece di essere s-dipinti perche la struttura di un
documento e una capacita, non un ornamento. Sotto la sezione 19
leggere non e un effetto collaterale dell'avere uno schermo: un agente
senza schermo naviga la prosa per titoli, e `code` e la differenza tra
un testo che si puo riassumere e uno che va riprodotto. `list` e
`paragraph` erano gia dichiarati, quindi `list-item` e `heading`
assenti erano mezza famiglia -- ed e per questo che la misura e
tornata in decine di migliaia e non in dozzine.

<!-- u 6f49b176dcd8 | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `heading` | Un titolo di sezione. La sua profondita viaggia in `data-nac-level`, cosi i titoli di un documento sono un indice che un agente puo percorrere senza interpretare la prosa. | `<h2 data-nac-role="heading" data-nac-level="2">` |
| `list-item` | Una voce di una `list`. Dichiarato perche l'ospite era gia dichiarato e le sue voci sono cio che un agente indirizza. | `<li data-nac-role="list-item">` |
| `code` | Un blocco di codice, o di qualunque testo che va letto **alla lettera**. Sola lettura. La distinzione da `paragraph` e normativa per chi legge: una parafrasi di un blocco di codice e sbagliata. | `<pre data-nac-role="code">` |
| `code-inline` | La stessa promessa dentro una riga di prosa. Dichiarato separatamente da `code` perche comprimere gli spazi e corretto per uno e sbagliato per l'altro. | `<code data-nac-role="code-inline">` |
| `note` | Un inciso: un'osservazione che appartiene alla pagina ma non al suo flusso principale. Sola lettura. | `<blockquote data-nac-role="note">` |

<!-- u 0648b16c1b16 | 5 1.2 Surface roles (v2.8) | prose -->
**Le foglie di un host dichiarato (v2.10).** Otto parole, e ognuna di
esse è il membro che mancava a una famiglia che questo documento aveva
già dichiarato. Ogni riga porta la misura di come il suo concetto è
scritto OGGI in questo albero, presa il 2026-11-28 sulle 307 pagine
tracciate fuori da `docs/`.

<!-- u 361eab6b31c0 | 5 1.2 Surface roles (v2.8) | prose -->
`data-table` e `row` erano dichiarati e `cell` e `column-header` no --
mentre `NAC.dt_set_cell()` e `nac:dt:cell_edited` esistono dalla v2.1,
così che l'implementazione leggeva un concetto che il vocabolario non
poteva nominare. `menu` era dichiarato e `menu-item` no, e l'albero
aveva accumulato 113 voci scritte come `option`, la cui stessa
definizione in 1.1 dice *dentro un campo*. `avatar` è un'immagine
specializzata e il caso generale non aveva nome, che è la stessa forma
di mezza famiglia che ha reso `list-item` e `heading` necessari nella
v2.9. E le tre annotazioni che un agente legge *prima* di operare un
controllo -- che cosa conta un badge, che cosa spiega un suggerimento,
fin dove è arrivato un indicatore di avanzamento -- non avevano nessuna
parola.

<!-- u ea1f45456019 | 5 1.2 Surface roles (v2.8) | prose -->
Tutti e otto sono **additivi** (promessa 3 della sezione 12). Sette
sono di sola lettura e non hanno evento di completamento, perciò sono
nell'elenco di 6.4; `menu-item` è quello che viene operato, e risponde
con il contratto `action` per la stessa ragione di `button`. **Nulla
viene deprecato:** una pagina che scrive `option` per le voci del suo
menu continua a funzionare esattamente come prima.

<!-- u 1fd6e3fa2be2 | 5 1.2 Surface roles (v2.8) | prose -->
Un candidato è stato considerato e **non** dichiarato, e resta
registrato qui perché la domanda non venga riaperta come se fosse una
dimenticanza: `validation-message`. La parola per questo è `feedback`,
che `NAC.read_feedback()` consuma già e che la v2.8 ha mantenuto di
proposito come ruolo a sé. Due parole per un concetto è la deriva che
le sette grafie di 1.5 esistono per chiudere.

<!-- u f3b7cedec29f | 5 1.2 Surface roles (v2.8) | prose -->
| Ruolo | Significato | Esempio |
|------|---------|---------|
| `cell` | Un valore di una `row`, dentro una `data-table`. Di sola lettura come ruolo: una cella modificabile si opera con `NAC.edit_field()` o con i verbi di tabella dati, che nominano questo concetto dalla v2.1. Misurato: 8263 `<td>` in questo albero, nessuno di essi indirizzabile. | `<td data-nac-role="cell">` |
| `column-header` | Il nome di una colonna. Distinto da `sort-control`, che è un'intestazione che *ordina*: un agente ha bisogno del nome di una colonna per trovare una cella, che quell'intestazione sia operabile o no. Misurato: 1429 `<th>`, dei quali esattamente uno portava un ruolo. | `<th data-nac-role="column-header">` |
| `form` | L'unità a cui punta una sequenza di riempimento e invio. `region` è un'area nominabile e non dice nulla sull'invio; il controllo che invia resta un `action`. Misurato: 11 `<form>`, uno di essi indirizzabile. | `<form data-nac-role="form">` |
| `menu-item` | Una voce di un `menu`. **Operato:** risponde con `nac:action:succeeded` / `nac:action:failed`. Usa `option` quando la voce è un *valore* di un campo (1.1) e `menu-item` quando innesca qualcosa. Misurato: 113 voci scritte oggi come `option`, che continuano a funzionare. | `<li data-nac-role="menu-item">` |
| `badge` | Un conteggio o uno stato breve attaccato a un altro elemento -- i tre non letti, i due errori. Di sola lettura, e distinto da `status`, che è una regione viva dove la pagina scrive frasi. Misurato: 256 occorrenze di una classe CSS di badge contro cinque `status` dichiarati. | `<span data-nac-role="badge">` |
| `tooltip` | Aiuto transitorio attaccato a un controllo: ciò che un agente legge prima di operare qualcosa che non riconosce. Distinto da `label` (il nome del controllo) e da `note` (un a parte in un documento). Misurato: 12 attributi `title=` e nessun'altra grafia, perciò è dichiarato per le applicazioni che ne hanno uno. | `<div data-nac-role="tooltip">` |
| `progress` | Fin dove è arrivata un'operazione, così come la pagina lo dice: una percentuale, un conteggio o una fase. Di sola lettura, ed è ciò che legge un agente che aspetta un'operazione lunga invece di sondare alla cieca. Misurato: il concetto non esiste in questo albero -- zero `<progress>`, zero `role="progressbar"`. | `<div data-nac-role="progress">` |
| `image` | Un'immagine che porta significato, con la sua descrizione in `alt` o `aria-label`. Il caso generale di `avatar`, che è stato dichiarato nella v2.8. Sotto la sezione 19 una descrizione è contenuto, non decorazione. Misurato: zero `<img>` in questo albero, che è il motivo per cui il caso generale è sfuggito. | `<img data-nac-role="image" alt="...">` |

<!-- u 86ae7c840023 | 6 1.3 Unknown roles | heading -->
### 1.3 Ruoli sconosciuti

<!-- u b08cd46560d8 | 6 1.3 Unknown roles | prose -->
I ruoli fuori da questo elenco sono riservati per usi futuri. Un
runtime NAC-strict DOVREBBE rifiutare i ruoli sconosciuti al momento
della registrazione (v2.2). Un runtime NAC-permissive PUÒ trattare i
ruoli sconosciuti come `action` per compatibilità con il passato (il
comportamento predefinito in v1.9 e v2.0).

<!-- u 4252e24a246a | 6 1.3 Unknown roles | prose -->
Questa tabella è l'elenco normativo, ed è pubblicata come dato: il
catalogo leggibile da una macchina in `api/latest/contract.json` porta
tutti i ruoli che il runtime di riferimento accetta, ciascuno marcato
con `declared_in_spec_table` perché i due elenchi si possano
confrontare senza leggere prosa. Coincidono alla v2.5. Ogni divergenza
futura è visibile in quel marcatore, invece di restare nascosta in una
differenza di opinione fra un documento e un'implementazione.

<!-- u 1f17ca5ff263 | 7 1.4 Registering a role (v2.8) | heading -->
### 1.4 Registrare un ruolo (v2.8)

<!-- u b78da57c7ca2 | 7 1.4 Registering a role (v2.8) | prose -->
Le sezioni 1.1 e 1.2 sono un vocabolario **chiuso**, e la sezione 1.3
dice cosa fa un runtime con una parola che non ne fa parte. Quella
chiusura è ciò che rende un ruolo degno di essere letto: un agente che
incontra `data-nac-role="action"` sa cosa significa senza chiederlo
alla pagina.

<!-- u 7f336908fc0b | 7 1.4 Registering a role (v2.8) | prose -->
Significava anche che estendere il vocabolario richiedeva di
modificare questo documento, il runtime di riferimento, il validatore
statico e nove traduzioni -- quindi nessuno fuori da questo
repository poteva farlo. Non è un limite teorico. È la causa misurata
dei cinquantadue ruoli non dichiarati che questa versione ha
assorbito: a qualcuno serviva una parola, l'unica porta aperta era
scriverla nell'HTML, e nessuna regola confrontava il markup con il
vocabolario, quindi ha funzionato per quattro anni.

<!-- u a047a5f0a81e | 7 1.4 Registering a role (v2.8) | prose -->
Dalla v2.8 c'è una porta:

<!-- u 0871780942cd | 7 1.4 Registering a role (v2.8) | prose -->
Da quella chiamata in avanti, dentro quella pagina: il validatore di
manifesti accetta il ruolo invece di segnalare
`manifest_role_unknown`, `NAC.click()` aspetta `nac:gantt:bar_moved`
invece di ricadere sulla famiglia `action` e scadere, e `NAC.roles()`
segnala il ruolo con `source: "registered"`, così che un consumatore
possa sempre dire da quale metà del contratto viene una parola.

<!-- u e022136a3b62 | 7 1.4 Registering a role (v2.8) | prose -->
Una registrazione viene rifiutata, lanciando, quando il nome è un
ruolo canonico (una pagina non può ridefinire `action`: un agente che
si è fidato del significato che gli dà il protocollo starebbe leggendo
un contratto diverso su ogni pagina), quando è un alias dichiarato
della sezione 1.5, quando il nome non rispetta `^[a-z][a-z0-9-]*$`, o
quando un evento di completamento non è un nome `nac:`. Registrare lo
stesso ruolo due volte con la stessa definizione è idempotente -- una
pagina che registra a ogni render non deve fallire al secondo.
Registrarlo con una definizione *diversa* lancia, perché due
definizioni di una parola è proprio la deriva che questo registro
esiste per prevenire.

<!-- u d1e85319019d | 7 1.4 Registering a role (v2.8) | prose -->
**La metà statica, e perché non è opzionale.** Un ruolo registrato
esiste solo mentre la pagina è caricata, e `npx nac3 lint` gira senza
pagina: legge file. Un ruolo dichiarato in JavaScript gli è
invisibile, quindi il lint segnalerebbe una pagina come sbagliata per
aver usato un ruolo che quella pagina stessa dichiara. Far eseguire al
lint la pagina che valida non è un'opzione -- un validatore che esegue
il suo soggetto ha smesso di essere un validatore. Quindi una pagina
che registra ruoli li dichiara una seconda volta, in un
`nac3.roles.json` che il lint può leggere:

<!-- u aab466dca5b7 | 7 1.4 Registering a role (v2.8) | prose -->
Due dichiarazioni dello stesso fatto è esattamente l'asimmetria
produttore/consumatore che il resto di questa versione si è dedicato a
togliere, quindi non è lasciata alla buona volontà: il lint segnala
`role_registration_undeclared` quando una pagina chiama
`register_role` per un ruolo che il suo `nac3.roles.json` non porta, e
`role_registration_orphan` nella direzione opposta. Un ruolo
registrato è **dell'ambito della pagina**: non è una proposta di
aggiungere una parola a questo documento, e non porta nessuna delle
garanzie di stabilità della sezione 12.

<!-- u 734e152fd57e | 8 1.4.1 Declaring a completion event (v2.10) | heading -->
### 1.4.1 Dichiarare un evento di completamento (v2.10)

<!-- u 41c687857bd6 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
La sezione 6.4 nomina i ruoli canonici che **non hanno un evento di
completamento proprio**, e dice che l'assenza fa parte del contratto e
non è una dimenticanza. Lo è -- e aveva un costo che nessuno aveva
misurato fino al 2026-11-28: dei settanta ruoli della v2.9,
ventiquattro avevano un evento di completamento e quarantasei no, e
cinque di quei quarantasei sono cliccabili in qualunque applicazione
reale -- `row`, `list-item`, `menu`, `chart-point`, `timeline-item`.
Un agente che cliccava uno di essi aspettava `default_timeout_ms`
intero, cinque secondi, e poi riceveva un rifiuto.

<!-- u f4e4d363aed8 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Il rifiuto era **corretto**. Questo protocollo non ha un evento per la
selezione di una riga, e dichiararne uno qui sarebbe stato il difetto
peggiore: un evento che questo documento nomina e che il runtime non
emette è esattamente ciò che una corsa di conformità deve rifiutare
(sezione 10), e in questo repository lo rifiuta un lucchetto.

<!-- u a86df460786c | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
L'host è quello che sa quale evento innesca il suo widget. Così il
contratto di completamento riceve lo stesso tipo di porta che il
vocabolario dei ruoli ha ricevuto in 1.4:

<!-- u 9c2c6c686448 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Si conservano al massimo due eventi, successo e poi fallimento, che è
la forma di ogni riga di 6.4. La dichiarazione è dell'**ambito della
pagina**, come un ruolo registrato: non è una proposta di spostare una
parola in questo documento, e non porta nessuna delle garanzie di
stabilità della sezione 12. `NAC.roles()` la riporta sotto
`host_click_events`, separata da `click_events` perché un consumatore
non debba mai indovinare da quale metà del contratto è venuta una
risposta.

<!-- u a8c336f77769 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**Che cosa rifiuta, e perché ogni rifiuto non è negoziabile:**

<!-- u f6ed924eb9b3 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
* un ruolo che **ha già** un evento di completamento canonico. Una
  pagina che potesse ridefinire cosa significa `click()` per `tab`
  pubblicherebbe un altro protocollo con lo stesso nome -- la stessa
  cosa che 1.4 rifiuta un livello più sopra.
* un ruolo che **non è canonico** per nulla. Quella è la porta di 1.4,
  che porta anche il nome del ruolo, la sua descrizione e il
  `nac3.roles.json` che il validatore statico può leggere; arrivare
  qui al suo posto salterebbe tutte e tre le cose.
* un **nome di evento che non è `nac:*`**. Un evento di completamento
  che non appartiene a questo protocollo non può essere atteso da nulla
  che lo parli.
* una **lista vuota**. Dichiarare nulla non è una dichiarazione, e
  accettarla in silenzio lascerebbe il chiamante a credere che
  l'attesa di cinque secondi fosse stata risolta.

<!-- u 12ff9a8e9700 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Ridichiarare lo stesso ruolo con gli stessi eventi è idempotente --
una pagina che dichiara a ogni render non deve fallire alla seconda.
Ridichiararlo con eventi **diversi** solleva: due risposte a *che cosa
conferma questo ruolo* in una pagina è la deriva che questa porta
esiste per evitare.

<!-- u d4a731fb1b76 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Questo verbo non tocca nessun elemento, perciò funziona sotto il
profilo senza schermo della sezione 19. Emette
`nac:completion_event_declared` (6.4), per la stessa ragione per cui
1.4 emette `nac:role_registered`: una dichiarazione che non lascia
traccia è invisibile a un audit (sezione 7).

<!-- u d7c8eb6de300 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**Che cosa non è cambiato.** Un host che non dichiara nulla ottiene
esattamente il comportamento della v2.9: `click()` continua a
cliccare, continua ad ascoltare la famiglia `action`, e continua a
dire nel suo scadere quale delle due cose è successa. Questa versione
aggiunge una porta; non sposta un comportamento predefinito.

<!-- u d767e35941ab | 9 1.5 Declared aliases | heading -->
## 1.5 Alias dichiarati

<!-- u d8e590d1e1c4 | 9 1.5 Declared aliases | prose -->
Sette ortografie erano in uso in questo albero per ruoli che avevano
già un nome, o per concetti che non sono ruoli. Si dichiarano qui
invece di cancellarle, per la ragione che dà la sezione 12: un'ortografia
che una volta ha funzionato continua a funzionare. Il runtime risolve
un alias al suo ruolo canonico prima che qualunque altra cosa lo
guardi; il lint statico segnala `dom_role_legacy_spelling` (severità
`warn`) perché un albero possa essere migrato di proposito invece che
tutto in una volta.

<!-- u edefdbe27ed3 | 9 1.5 Declared aliases | prose -->
| Ortografia in uso | Ruolo canonico | Perché non è un ruolo a sé |
|-----------------|----------------|----------------------------|
| `treenode` | `tree-node` | Ogni ruolo canonico di più di una parola della sezione 1 porta il trattino (`breadcrumb-item`, `accordion-toggle`, `sort-control`, `data-table`, `drop-target`). L'ortografia senza trattino era l'eccezione, non un concetto diverso. |
| `timeline-entry` | `timeline-item` | Il suffisso `-item` è già canonico due volte (`breadcrumb-item`, `pagination-item`). Un suffisso per "uno di questi", non due. |
| `input` | `field` | `field` è il ruolo canonico per qualunque cosa l'utente digiti o commuti, e lo è dalla v1.0. |
| `textbox` | `field` | Lo stesso. Il nome del ruolo in ARIA è `textbox`; il nome del ruolo in NAC3 è `field`, e la sezione 1 è l'autorità sui nomi di ruolo di NAC3. |
| `panel` | `region` | Un'area nominabile dentro una sezione è una `region`. `panel` ne era una seconda parola. |
| `fab` | `action` | Un pulsante di azione flottante è un pulsante. Dove flotta è presentazione; il contratto è `action`. |
| `dropzone` | `drop-target` | `drop-target` è canonico dalla 1.6.2 ed è quello che `NAC.drag_drop()` risolve. |

<!-- u 1e41a0c18441 | 9 1.5 Declared aliases | prose -->
Due candidati sono stati **rifiutati come alias e tenuti come ruoli**.
`label` sembrava presentazione, e poi la misura ha mostrato che il
runtime di riferimento interroga `[data-nac-role="label"]` per
derivare un nome per un elemento che non ce l'ha. Un ruolo che
l'implementazione legge fa parte del contratto anche se il documento
non lo dice, che è la regola 10 di `docs/WORKING_AGREEMENT.md`
applicata a un ruolo invece che a una frase. E `feedback`, che
sembrava una seconda parola per `status` finché la stessa misura non
ha trovato `NAC.read_feedback()` ---un verbo pubblicato, dalla
v1.3--- che filtra su di esso. La stessa misura ha tenuto `row`,
`toast`, `toast-region` e `banner`.

<!-- u 8dacbd939348 | 9 1.5 Declared aliases | prose -->
Quattro concetti sono stati scartati di netto invece di diventare
alias, perché niente nell'albero li usava e inventargli un ruolo
sarebbe stato il contrario di questo lavoro: un pixel, una coordinata,
uno scostamento di vista e un fotogramma sono **argomenti**, non nomi.
La sezione 15.12 lo ha già deciso: un istante, una coordinata o
un'area viaggiano come argomento di un verbo e mai come parte di un
id.

<!-- u ae2acf06f5be | 10 2. Names | heading -->
## 2. Nomi

<!-- u d732bc7953d1 | 10 2. Names | prose -->
Ogni elemento risolvibile da un agente porta `data-nac-id`. L'id è:

<!-- u 4984c2cad541 | 10 2. Names | prose -->
- **Un percorso con punti** (per esempio
  `deals.list.row.42.actions.delete`). I punti separano livelli
  semantici; il runtime non li interpreta, ma le persone e gli LLM sì.
- **Univoco a livello globale dentro l'ambito di un
  `data-nac-plugin`.** Due plugin diversi POSSONO condividere un id; il
  runtime risolve per la coppia `(plugin, id)`.
- **Stabile fra un render e l'altro.** I framework che producono un id
  nuovo a ogni render (hash casuali, contatori di istanza) rompono il
  contratto.
- **Stabile fra le riprogettazioni dell'interfaccia.** Un pulsante
  passa dalla barra degli strumenti a un menu a tendina; il suo id DEVE
  restare lo stesso.

<!-- u 889014ee5ece | 10 2. Names | prose -->
Prefissi di id riservati (dalla 2.1):

<!-- u 1c4cc568753b | 10 2. Names | prose -->
| Prefisso | Riservato per |
|--------|--------------|
| `tab.` | Pulsanti di scheda. Il ruolo DEVE essere `tab`. |
| `modal.` | Elementi con ambito modale. Il ruolo è quello del widget foglia. |
| `field.` | Forma abbreviata di un campo di modulo. Il ruolo DEVE essere `field` oppure `option`. |
| `confirm.` | Finestre di conferma. |

<!-- u 3a3ce6b9816d | 11 2.5 The attribute vocabulary (v2.10) | heading -->
## 2.5 Il vocabolario di attributi (v2.10)

<!-- u 904c0d8ca09a | 11 2.5 The attribute vocabulary (v2.10) | prose -->
`data-nac-*` è riservato a questo protocollo. Le due tabelle qui sotto
dichiarano ogni attributo che il runtime di riferimento legge da un
documento o scrive su un documento, e insieme sono il vocabolario di
attributi completo di questa versione -- nello stesso senso in cui la
sezione 1 è il vocabolario di ruoli completo.

<!-- u a9bd535d3def | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Un attributo che non sia in queste tabelle non fa parte del contratto:
il runtime non lo legge, e una versione successiva PUÒ prendere il
nome.

<!-- u a818a8bc19fe | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Solo `data-nac-id` (sezione 2) e `data-nac-role` (sezione 1) sono
obbligatori su un elemento risolvibile da un agente. Tutti gli altri
attributi sono opzionali e li legge la singola primitiva che ne ha
bisogno, nominata nella sua riga.

<!-- u 3d5da5dc2b7f | 11 2.5 The attribute vocabulary (v2.10) | prose -->
**Perché questa sezione esiste, e cosa non cambia.** Fino alla 2.10
questo documento nominava undici attributi `data-nac-*` in prosa di
passaggio mentre il runtime ne leggeva quarantaquattro, cosicché un
adottante che scriveva `data-nac-value` -- che `click()` legge per
decidere se il `nac:field:changed` che segue appartiene all'elemento
cliccato -- dipendeva da qualcosa che il contratto non aveva mai
promesso. Dichiarare quel che il runtime già leggeva non cambia alcun
comportamento: un documento scritto contro la 2.9 si comporta in modo
identico. `scripts/check-attribute-registries.mjs` mette queste
tabelle a confronto con il sorgente del runtime e con l'array
`attributes` della API di contratto pubblicata, nelle due direzioni.

<!-- u 25ff6d91687d | 12 2.5.1 Attributes the runtime reads | heading -->
### 2.5.1 Attributi che il runtime legge

<!-- u b123aa59d069 | 12 2.5.1 Attributes the runtime reads | prose -->
| Attributo | Cosa porta |
|---|---|
| `data-nac-a11y-hint` | Etichette di suggerimento separate da barre che il ponte ARIA localizza verso una regione viva. Questa tabella dichiara l'attributo; il vocabolario delle etichette e il suo ordine di priorità esistono solo nel runtime. |
| `data-nac-a11y-hint-span-id` | L'id dello span di regione viva che porta il suggerimento di quell'elemento. Mantenuto dal runtime: viene creato quando manca. |
| `data-nac-action` | Il verbo che applica un elemento `action` (sezione 3). |
| `data-nac-braille-label` | Un'etichetta specifica per il braille. `describe()` la riporta come `braille_label`. |
| `data-nac-cell` | Su una cella di una `data-table`, l'id della colonna a cui appartiene. `dt_set_cell()` risolve per esso. |
| `data-nac-default-hidden` | Presente su un elemento che il ripristino di un'istantanea DEVE nascondere di nuovo. |
| `data-nac-default-state` | Il valore di `data-nac-state` a cui il ripristino di un'istantanea riporta l'elemento. |
| `data-nac-default-value` | Il valore di campo a cui il ripristino di un'istantanea riporta l'elemento. |
| `data-nac-drag-accept` | I tipi di trascinamento che un bersaglio di rilascio accetta: `*`, o un elenco separato da virgole. |
| `data-nac-drag-type` | Il tipo di trascinamento che porta un elemento `draggable`. |
| `data-nac-drop-placeholder` | Un selettore del segnaposto che un bersaglio di rilascio mostra mentre un trascinamento gli passa sopra. |
| `data-nac-end` | L'istante finale di un `timeline-item`. |
| `data-nac-error` | L'errore che un elemento sta segnalando adesso. `describe()` lo riporta. |
| `data-nac-field-type` | Il tipo di input di un `field` (`text`, `tag-input`, ...). Lo leggono sia `fill()` sia il validatore. |
| `data-nac-focus-pulse` | Presente mentre il runtime fa pulsare il fuoco su un elemento; il suo stesso foglio di stile lo seleziona. Mantenuto dal runtime. |
| `data-nac-id` | Il nome risolvibile da un agente (sezione 2). OBBLIGATORIO. |
| `data-nac-label` | L'etichetta esplicita dell'autore (sezioni 2 e 17). |
| `data-nac-lat` | La latitudine di un segnaposto di mappa. |
| `data-nac-leaf` | Presente quando un nodo d'albero non ha figli (sezione 16). |
| `data-nac-level` | La profondità di un nodo d'albero o di fisarmonica. |
| `data-nac-lng` | La longitudine di un segnaposto di mappa. |
| `data-nac-opens` | Lo slug figlio che apre un nodo d'albero (sezione 16). |
| `data-nac-ordering` | L'ordinamento di un feed. In sua assenza vale `newest_first`. |
| `data-nac-plugin` | L'ambito di plugin a cui appartiene un elemento (sezioni 1 e 2). |
| `data-nac-plugin-bus` | `enabled` quando l'istanza di plugin accetta eventi consegnati dal bus. |
| `data-nac-plugin-id` | L'id di istanza che tiene distinguibili due montaggi di uno stesso plugin. Uno slug su più di una radice senza di esso alza `duplicate_plugin_no_instance_id`, vedi la sezione "Runtime: `NAC.validate_global()`" (10.1). |
| `data-nac-plugin-state` | Se una radice di plugin è pronta: `idle` o `ready`. |
| `data-nac-position` | Il bordo da cui si apre un cassetto. In sua assenza vale `right`. |
| `data-nac-role` | Il ruolo (sezione 1). OBBLIGATORIO. |
| `data-nac-scope` | L'ambito di risoluzione che un antenato dichiara per la derivazione brownfield. |
| `data-nac-severity` | La severità di un toast o di un elemento di feedback. In sua assenza vale `info`. |
| `data-nac-shadow` | `closed` quando la radice shadow dell'elemento è chiusa (sezione 5). |
| `data-nac-skip-reason` | OBBLIGATORIO insieme a `data-nac-validate="skip"`: perché la validazione viene saltata. |
| `data-nac-soft` | `true` su una modale che non blocca la superficie sottostante. |
| `data-nac-start` | L'istante iniziale di un `timeline-item`. |
| `data-nac-state` | Lo stato corrente dell'elemento (sezioni 1 e 6). Scritto dall'autore con il suo valore iniziale e mantenuto dal runtime in seguito. |
| `data-nac-tab` | Lo slug di scheda a cui appartiene un pannello. |
| `data-nac-ts` | Il timestamp di un elemento di feed. |
| `data-nac-validate` | `skip` esclude un elemento dalla validazione, e allora `data-nac-skip-reason` è obbligatorio. |
| `data-nac-value` | Il valore che porta un elemento. `click()` lo mette in cache perché il `nac:field:changed` che segue possa essere appaiato all'elemento cliccato, anche se l'elemento si stacca prima. |
| `data-nac-verb` | Nominato nel filtro di attributi del MutationObserver dei plugin: un suo cambiamento fa rileggere la radice del plugin. |
| `data-nac-was-expanded` | Presente su un nodo di fisarmonica che torna a `expanded` dopo che un'apertura esclusiva ha chiuso gli altri. |
| `data-nac-x` | La coordinata x di un `chart-point`. |
| `data-nac-y` | La coordinata y di un `chart-point`. |

<!-- u 3a526cc98331 | 13 2.5.2 Attributes the runtime writes | heading -->
### 2.5.2 Attributi che il runtime scrive

<!-- u cedc1e1884c1 | 13 2.5.2 Attributes the runtime writes | prose -->
Riservati. Il runtime li registra sul documento; un autore NON DEVE
scriverli, e nessuna primitiva li rilegge.

<!-- u 0d96eb56513a | 13 2.5.2 Attributes the runtime writes | prose -->
| Attributo | Cosa ci registra il runtime |
|---|---|
| `data-nac-date` | La data che rappresenta una cella di calendario. |
| `data-nac-irreversible` | Posto dalla derivazione brownfield su un'azione che ha giudicato irreversibile. |
| `data-nac-parent` | La catena di antenati che la derivazione brownfield ha registrato per un elemento. |
| `data-nac-peek-pct` | L'altezza a cui è stato aperto un cassetto che sbircia. |
| `data-nac-section-visited` | Posto per 1500 ms dopo `go_to_section()` perché il CSS dell'ospite possa evidenziare una sezione anche quando lo scorrimento non fa nulla. |
| `data-nac-view` | La vista che sta mostrando un calendario. |
| `data-nac-zoom` | Lo zoom a cui è stato collocato un segnaposto di mappa. |

<!-- u 2a54888e0697 | 14 3. Verbs | heading -->
## 3. Verbi

<!-- u d70d8aad531c | 14 3. Verbs | prose -->
Un elemento con `data-nac-role="action"` PUÒ portare
`data-nac-action="<verb>"` che nomina ciò che fa. Il verbo è un
identificatore libero in snake-case concordato fra host e agente. Verbi
comuni:

<!-- u 746c48370f66 | 14 3. Verbs | prose -->
`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

<!-- u 956edf53a876 | 14 3. Verbs | prose -->
`NAC.click_by_verb(plugin, verb)` risolve un verbo all'unica azione
sotto quel plugin e ci fa clic. Che più azioni condividano lo stesso
verbo sotto un unico plugin è un errore di manifesto (lint:
`duplicate_verb`).

<!-- u 28e680935920 | 15 4. Manifest | heading -->
## 4. Manifesto

<!-- u 6b623deee5e0 | 15 4. Manifest | prose -->
Ogni plugin PUÒ registrare un manifesto tramite:

<!-- u d0d1394734ea | 15 4. Manifest | prose -->
Il manifesto è la fonte di verità rivolta all'agente. Un intermediario
LLM che decide che "l'utente ha detto 'guardar'" consulta il manifesto
del plugin, trova il verbo `save` ed emette
`NAC.click_by_verb('invoice', 'save')`.

<!-- u a6be4d566708 | 16 4.1 Required fields | heading -->
### 4.1 Campi obbligatori

<!-- u d190057894b0 | 16 4.1 Required fields | prose -->
- `plugin_slug` -- corrisponde al `data-nac-plugin` dell'elemento host.
- `nac_version` -- la versione di NAC3 con cui questo manifesto
  dichiara di essere conforme. Il runtime rifiuta i manifesti che
  dichiarano una versione più alta della propria.

<!-- u 58cac67a09e6 | 17 4.2 Optional fields | heading -->
### 4.2 Campi facoltativi

<!-- u 87ea0145c2ce | 17 4.2 Optional fields | prose -->
- `elements[]` -- il catalogo dei widget con nome. Ogni voce DEVE avere
  `id` e `role`.
- `tabs[]` -- un array di primo livello separato, per le schede.
  Equivale a voci di `elements[]` con `role:'tab'`. Entrambe le forme
  sono valide.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` --
  sottocollezioni tipizzate; stessa semantica di `elements[]` filtrato
  per ruolo. Le demo scelgono la forma che si legge meglio per una
  persona.

<!-- u 861bb13de4fc | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | heading -->
#### `undrivable_until` -- una superficie con cancello, dichiarata (2.7.0)

<!-- u 028323761f17 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Una voce di `elements[]` PUÒ portare `undrivable_until: '<nac_id>'`:
l'id dell'elemento che va azionato prima di questo. È la dichiarazione
onesta di una superficie dipinta e dichiarata che però vive dietro un
pannello chiuso, un cassetto richiuso o un passo non ancora raggiunto.

<!-- u 3b4fa5a36825 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Da questo seguono tre cose, e nessuna allenta niente:

<!-- u f19302d0ce42 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
- `NAC.click()` continua a **rifiutare** l'elemento finché è nascosto.
  È davvero irraggiungibile, e fingere il contrario è il danno
  silenzioso che questo protocollo esiste per eliminare. Quello che
  cambia è il rifiuto: `NacError('hidden')` ora porta `.gate` e un
  messaggio che nomina l'id da azionare prima, e
  `nac:command:rejected` porta la stessa cosa in `detail.gate`.
- `NAC.validate_global({probe: true})` smette di segnalarlo come
  `nac_id_declared_not_reachable` e lo segnala nel cesto `gated` come
  `nac_id_undrivable_until_gate` (severità `info`), che non è una
  segnalazione (sezione 10.1).
- la dichiarazione viene **verificata**. Se `undrivable_until` nomina
  un id che non è un ingresso usabile -- nessun manifest lo dichiara,
  non è montato, è su due nodi e allora `find()` sceglie per ordine
  del documento, o è esso stesso irraggiungibile -- il validatore
  segnala `nac_id_undrivable_gate_unusable` con severità **error**, e
  `gate_problem` dice quale delle quattro. È una segnalazione più dura
  dell'avviso che ha sostituito. Un ingresso promesso che non si apre
  è peggio di nessuna promessa, perché un agente lo aspetterà.

<!-- u 0256a2626323 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Senza il campo niente cambia, quindi ogni manifest pubblicato prima
della 2.7.0 conserva il comportamento che aveva. Il campo è stato
aggiunto perché la pagina di presentazione di questo progetto non
aveva modo di esprimerlo: il sondaggio ha segnalato sette
segnalazioni corrette e inutili per un pannello di chat che è chiuso
di proposito, e le sole alternative erano smettere di dichiarare la
superficie -- peggio per l'agente -- o smettere di dipingerla fino
all'apertura, che vuol dire riscrivere un widget pubblicato (audit
N-39).

<!-- u 3a8b6f4f8129 | 19 4.3 i18n | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 19 4.3 i18n | prose -->
Ogni `label_i18n` DEVE coprire tutte le 10 locale di NAC3:

<!-- u fa9df7559758 | 19 4.3 i18n | prose -->
`i18n_strict: 'permissive'` su `NAC.autoRegister.watch()` ammette una
copertura parziale durante una migrazione brownfield; i manifesti di
produzione dovrebbero pubblicare tutte le 10 locale.

<!-- u 8e091f9449e8 | 19 4.3 i18n | prose -->
**La catena di fallback, quando la copertura è parziale (normativa
dalla 2.7.0).** Un manifest che copre i 10 locale non arriva mai a
questa regola; uno che non li copre, sì. Quando gli si chiede
un'etichetta in un locale che la mappa non porta, il runtime risponde
in quest'ordine: **il locale richiesto, poi `es`, poi `en`, poi il
primo locale che la mappa porta**, e solo allora la chiave stessa.
L'ordine non è alfabetico e non mette l'inglese per primo: è l'ordine
che il runtime di riferimento risolve dalla 2.0, scritto qui perché
per due anni è vissuto solo nel codice, e un ordine di risoluzione
non documentato è un lancio di moneta che un adottante scopre in
produzione (decisione D-14). Non contraddice la sezione 4.3.2: quella
sezione parla della lingua di QUESTO DOCUMENTO, non di quale stringa
serve il catalogo proprio di un host.

<!-- u 672b32007192 | 20 4.3.1 What the ten locales are a requirement ON | heading -->
#### 4.3.1 Su che cosa ricade il requisito delle dieci locale

<!-- u e01d2e357587 | 20 4.3.1 What the ten locales are a requirement ON | prose -->
Il requisito qui sopra ricade sul **manifesto di chi adotta**: la mappa
`label_i18n` che un agente legge per nominare un elemento nella lingua
dell'utente. NON ricade sulla lingua di questo documento, e niente in
NAC3 obbliga un'implementazione a pubblicare la propria documentazione
in dieci lingue.

<!-- u 6345c3141c02 | 21 4.3.2 Normative language of this specification | heading -->
#### 4.3.2 Lingua normativa di questa specifica

<!-- u 0496b01c0221 | 21 4.3.2 Normative language of this specification | prose -->
Il testo normativo di NAC3 è quello **inglese**: il `SPEC.md` nella
radice del repository della specifica, reso in
`https://yujin.app/nac-spec/SPEC.html`.

<!-- u 5ac523ec3a00 | 21 4.3.2 Normative language of this specification | prose -->
La specifica è pubblicata anche come traduzioni automatiche sotto
`i18n/<locale>/SPEC.md`. Quelle traduzioni sono **non normative**. Ognuna
dichiara, in un cartello che il lettore vede e in un frontmatter
leggibile da una macchina, quale revisione inglese traduce e quanta ne
copre; il cartello è obbligatorio, e una traduzione pubblicata senza
cartello è un difetto della pubblicazione, non della traduzione. Quando
una traduzione e il testo inglese non concordano, vale il testo inglese,
e una dichiarazione di conformità è una dichiarazione rispetto al testo
inglese.

<!-- u 22e3daff7a29 | 21 4.3.2 Normative language of this specification | prose -->
Una traduzione in ritardo rispetto all'inglese **non blocca mai la
pubblicazione dell'inglese**. Il testo normativo esce quando è pronto;
una traduzione vecchia viene segnalata, unità per unità, e la versione
parte. Nove artefatti automatici non hanno potere di veto sul documento
che traducono. Fino alla 2.5.1 le nove coprivano 34 delle 83 sezioni e
niente lo diceva; ora vengono prodotte da un archivio per lingua, e la
procedura è `docs/TRANSLATION_PASS.md`.

<!-- u a168e1e445ba | 22 5. Public API | heading -->
## 5. API pubblica

<!-- u e99a6820076b | 23 5.1 Imperative | heading -->
### 5.1 Imperativa

<!-- u 935555476ddb | 24 5.1.1 Conformance helper (v2.2) | heading -->
### 5.1.1 Aiuto alla conformità (v2.2)

<!-- u 61773eab5781 | 24 5.1.1 Conformance helper (v2.2) | prose -->
`NAC.bindAction(el, handler, ctx)` è il modo conforme alla specifica di
collegare un gestore di clic. Emette `nac:action:succeeded` (oppure
`:failed`) automaticamente dopo l'esecuzione del gestore (sincrono, con
eccezione o Promise). Restituisce una funzione per scollegarlo. Usalo
invece di un `addEventListener('click', ...)` nudo ogni volta che
l'host lo permette; il codice brownfield può continuare a emettere
l'evento a mano come prima.

<!-- u f3cb221e90bf | 25 5.1.3 Field editor (v2.3) | heading -->
### 5.1.3 Editor di campo (v2.3)

<!-- u d53a2b25eb60 | 25 5.1.3 Field editor (v2.3) | prose -->
`NAC.edit_field(nac_id)` apre una finestra modale che permette a una
persona (o a un agente a suo nome) di modificare qualsiasi campo di
testo con strumenti in stile elaboratore di testi:

<!-- u 7bdd9e99f71e | 25 5.1.3 Field editor (v2.3) | prose -->
La finestra si registra sotto `plugin_slug='nac_editor'` con questi
verbi invocabili da NAC3:

<!-- u 223097f9e322 | 25 5.1.3 Field editor (v2.3) | prose -->
| Verbo | Effetto |
|------|--------|
| `select_word` | selezionare la parola dove sta il cursore |
| `select_sentence` | selezionare la frase dove sta il cursore |
| `select_all` | ctrl-A dentro l'editor |
| `replace` | sostituire la selezione con il testo dato |
| `delete_selection` | rimuovere la selezione corrente |
| `ai_correct_syntax` | fare POST del valore corrente all'intermediario LLM con il prompt di sistema "fix grammar + spelling, return only fixed text"; sostituire il valore con la risposta |
| `save` | riscrivere nel campo di origine, inviare gli eventi input e change, chiudere |
| `cancel` | scartare, chiudere |

<!-- u 9b5784a95c17 | 25 5.1.3 Field editor (v2.3) | prose -->
Esc chiude (annulla). Ctrl/Cmd+Invio salva. Un clic sullo sfondo
dell'overlay annulla.

<!-- u 4a9ebc2b57dd | 25 5.1.3 Field editor (v2.3) | prose -->
La sezione 13 della specifica formalizzerà il contratto nella v2.3; il
runtime v2.2 pubblica un'implementazione di riferimento funzionante
perché chi adotta possa collegarla già oggi. Disponibile su qualsiasi
campo tramite:

<!-- u 8aff4d81ab57 | 26 5.1.4 Action payload + invoke (v2.3) | heading -->
### 5.1.4 Payload dell'azione + invoke (v2.3)

<!-- u 8dbd703fb6af | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
Le azioni di NAC v2.2 sono del tipo clic-e-via: un agente innesca
`NAC.click(id)` oppure `NAC.click_by_verb(plugin, verb)` e l'host fa
quello che fa. Funziona per le azioni di verbo e stato (`save`,
`cancel`, `submit`, `delete`) ma crolla quando un'azione ha bisogno di
**dati** dall'agente -- `utter(text)`, `search(query)`,
`send_message(body)`, `upload(file)`, `schedule(date)`,
`translate(text, target_lang)`. L'host non ha modo di ricevere il
payload dell'agente tramite un clic sintetico.

<!-- u 121175aff245 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
La v2.3 chiude quel buco. Il contratto è additivo: i verbi in stile
clic continuano a funzionare senza cambiamenti.

<!-- u 1e70a9ba51ec | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.invoke` invia un `CustomEvent` `nac:action:requested`
sull'elemento host (risale fino a document) con:

<!-- u af505024f97e | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
L'host ascolta `nac:action:requested`, elabora il payload ed emette
`nac:action:succeeded` (oppure `nac:action:failed`) con lo stesso
`request_id` nel dettaglio. Il runtime correla per `request_id` e
risolve la Promise dell'agente.

<!-- u abc54909999b | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
Il timeout predefinito è di **30 secondi** (contro 5 s per il clic). Si
cambia con `opts.timeout`. Alla scadenza la Promise viene rifiutata con
`NacError('timeout', ...)`. Come per il clic, una scadenza significa un
fallimento reale: chi chiama DEVE trattarla come tale, a meno che non
abbia la prova dell'effetto per un altro canale.

<!-- u f20ea060f5a1 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.utter(id, opts)` è la scorciatoia ergonomica per il verbo con
payload più comune. Equivale a:

<!-- u 494cdb0b8183 | 27 Manifest declaration | heading -->
#### Dichiarazione nel manifesto

<!-- u 237fe9674ed4 | 27 Manifest declaration | prose -->
Un'azione che porta un payload dichiara lo schema di quel payload nella
sua voce di manifesto, per tracciabilità e per gli strumenti:

<!-- u 6332c86c203d | 27 Manifest declaration | prose -->
`payload_schema` è **informativo alla v2.5**, e il runtime di
riferimento non lo legge affatto: il campo viene accettato in un
manifesto, viaggia in `NAC.manifest()` e non viene mai validato contro
nulla. `NAC.STRICT_VALIDATION` -- il cui valore predefinito è
effettivamente passato a `true` nella 2.3.0 -- copre soltanto i
riscontri di ruolo del manifesto e del DOM; non ha mai coperto i
payload. Quindi un agente NON DEVE supporre che un payload sia stato
verificato perché è stato dichiarato uno schema: oggi l'unica
validazione che avviene è quella che fa l'agente prima di inviare.

<!-- u 5f7dd2251b4c | 27 Manifest declaration | prose -->
Gli schemi sono volutamente semplici (un sottoinsieme con la forma di
JSON-Schema) perché un runtime possa validare senza imbarcare un
validatore JSON-Schema completo, e quella resta l'intenzione di
progetto per quando il requisito verrà applicato.

<!-- u ae2f311ea77f | 27 Manifest declaration | prose -->
Una revisione precedente di questa sezione prometteva, per la release
2.4, di formalizzare la grammatica dello schema e di rendere
l'imposizione il comportamento predefinito. **Non è accaduto nella
2.4 e non è accaduto fino alla 2.5.** La frase viene rimossa invece
che ridatata: una promessa con un numero di versione attaccato,
lasciata in piedi oltre quella versione, un agente la legge come una
capacità su cui può contare. **Dalla 2.7.0 la domanda è chiusa, non
aperta**: `payload_schema` resta informativo, imporlo non fa parte
del protocollo, e la riga della sezione 13 registra la decisione e le
sue ragioni. Un agente legge il campo come DOCUMENTAZIONE di ciò che
un host si aspetta, mai come garanzia che qualcuno l'abbia
verificato.

<!-- u a8a904fe4f7c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading -->
#### Semantica dello stato disabilitato (correzione v2.3 arrivata da alpha.2)

<!-- u 1c4abe1b856c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.invoke` NON rifiuta quando l'elemento di destinazione ha impostato
`disabled` oppure `aria-disabled='true'`. L'attributo HTML `disabled` è
una protezione del clic a livello di interfaccia; `invoke` è una
richiesta logica che porta un payload, non un clic sintetico. Gli host
che hanno bisogno di rifiutare un invoke in base allo stato
dell'interfaccia DEVONO farlo nel loro ascoltatore di
`nac:action:requested` ed emettere `nac:action:failed` con un codice di
errore che significhi qualcosa.

<!-- u 6840d6a4d6c1 | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.click`, al contrario, rifiuta ANCORA sugli elementi disabilitati
(la semantica del clic è preservata). Copertura di test:
`runtime/test/v23-invoke.mjs` T7/T8/T9.

<!-- u 81d52460e217 | 29 Conformance: hosts that support invoke MUST | heading -->
#### Conformità: gli host che supportano invoke DEVONO

<!-- u 55f1c3270fad | 29 Conformance: hosts that support invoke MUST | prose -->
1. Dichiarare `actions[].payload_schema` nella voce del manifesto.
2. Ascoltare `nac:action:requested` (oppure usare un ascoltatore
   generico che filtri per `detail.action_id` + `detail.verb`).
3. Emettere `nac:action:succeeded` -- con `detail.request_id`
   restituito uguale -- dopo l'elaborazione, oppure
   `nac:action:failed` (con il codice in `detail.error`) in caso di
   fallimento.
4. MAI emettere un evento `:succeeded` con un `request_id` che non
   hanno ricevuto (evita l'incrocio fra invocazioni concorrenti).

<!-- u baa88e13de62 | 29 Conformance: hosts that support invoke MUST | prose -->
Gli host che NON supportano invoke continuano a funzionare normalmente
con `NAC.click()` e `NAC.click_by_verb()`. Gli agenti che chiamano
`NAC.invoke()` contro un host senza una voce
`actions[].payload_schema` riceveranno comunque un `request_id`, ma il
runtime non può garantire la consegna; il timeout scatta dopo 30 s.

<!-- u eeaad94068b6 | 30 Why this matters | heading -->
#### Perché questo conta

<!-- u 282e3ea6a073 | 30 Why this matters | prose -->
L'intera superficie agentica smette di essere "un elenco di pulsanti" e
diventa "un elenco di pulsanti + input strutturati". Un annuncio vocale
diventa invocabile con NAC.invoke. Una barra di ricerca diventa
invocabile con NAC.invoke. Un caricamento di file diventa invocabile con
NAC.invoke. Stesso protocollo, stessa provenienza, stessa semantica di
conferma.

<!-- u 828f3eb13a49 | 30 Why this matters | prose -->
Il primo adottante di riferimento è **Atlas Pro**: il suo elemento
`atlas_pro_ad.mic` dichiara sia il verbo `listen` (solo clic, quello
che già c'era) sia `utter` (con payload). Lo stesso ciclo
conversazionale di `/parse` + `/tts` guida in entrambi i casi; gli
agenti che hanno il riconoscimento vocale chiamano `listen`, quelli che
hanno un proprio modello linguistico chiamano `utter`.

<!-- u 3e2476dc9b6d | 31 Forward modalities (anticipated, no spec change require | heading -->
#### Modalità future (previste, senza cambio di specifica)

<!-- u 96e747f48094 | 31 Forward modalities (anticipated, no spec change require | prose -->
`invoke` è volutamente agnostico rispetto alla modalità, perché le
famiglie di input che arriveranno si innestino senza rompere il
contratto:

<!-- u 7b40b2227261 | 31 Forward modalities (anticipated, no spec change require | prose -->
| Modalità | Verbo (bozza)         | Payload (bozza)                                  |
|----------|-----------------------|--------------------------------------------------|
| Testo    | `utter`               | `{text, lang?}`                                  |
| Ricerca  | `search`              | `{query, scope?, limit?}`                        |
| File     | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| Immagine | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| Video    | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| Agenda   | `schedule`            | `{datetime, duration_min, attendees?}`           |
| Codice   | `apply_diff`          | `{file_path, unified_diff}`                      |
| Voce     | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 31 Forward modalities (anticipated, no spec change require | prose -->
Ogni modalità segue lo stesso protocollo di eventi
`nac:action:requested` -> `nac:action:succeeded` / `:failed`, la stessa
correlazione per `request_id`, la stessa semantica di timeout. Il
runtime resta piccolo; il vocabolario dei verbi cresce per convenzione
fra host e agenti. Le scorciatoie ergonomiche (`NAC.utter`,
`NAC.search`, `NAC.watch`, ecc.) si possono aggiungere più tardi senza
rispecificare nulla, perché ognuna è un involucro sottile sopra
`invoke`.

<!-- u 0b074c9e1737 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading -->
### 5.1.5 Risoluzione nello shadow DOM -- radici aperte (v2.3)

<!-- u 1636464273f9 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose -->
Il runtime risolve i riferimenti `data-nac-id` attraverso le radici
shadow aperte, in modo ricorsivo. Una pagina può montare Web Components
con `attachShadow({mode:'open'})`, mettere attributi `data-nac-*` su
elementi dentro l'albero shadow, e qualsiasi chiamante NAC3
(`NAC.click`, `NAC.fill`, `NAC.invoke`, ecc.) risolve la destinazione
in modo trasparente.

<!-- u b3a1385f2a5d | 33 Resolution algorithm | heading -->
#### Algoritmo di risoluzione

<!-- u 9b00de664df3 | 33 Resolution algorithm | prose -->
Per un selettore `S` (tipicamente `[data-nac-id="..."]`) contro una
radice `R` (tipicamente `document`):

<!-- u 5f20e7f1e3d3 | 33 Resolution algorithm | prose -->
1. `R.querySelector(S)` -> se non è nullo, restituire subito.
2. Per ogni discendente `el` di `R`:
   - Se `el.shadowRoot` non è nullo (cioè radice shadow aperta):
     ricorrere con `R := el.shadowRoot`, profondità +1.
   - Altrimenti, se `el.nac3` è un oggetto che espone un metodo
     `query`, delegare (vedi la sezione 5.1.6).
3. La ricorsione è **limitata a 10 livelli di profondità**. Le
   destinazioni più profonde di 10 sono irraggiungibili; chi chiama
   riceve `code='not_found'`. Il limite esiste per evitare percorsi
   patologici; in pratica nessuna base di codice in produzione annida
   più di 3-4 livelli di shadow.
4. Il percorso segue l'ordine del DOM in ampiezza: prima i fratelli,
   poi gli shadow annidati. Vince la prima corrispondenza.

<!-- u bde7cd44c2f1 | 34 Event propagation | heading -->
#### Propagazione degli eventi

<!-- u 872114c02287 | 34 Event propagation | prose -->
Gli eventi emessi da host dentro radici shadow DEVONO impostare
`composed: true` perché gli ascoltatori a livello di document li
ricevano. Il runtime di NAC3 emette già tutti i propri eventi con
`composed:true`; il codice dell'host che emette eventi `nac:*` a mano è
responsabile della stessa cosa. Senza `composed:true` l'evento si
ferma al confine dello shadow e il meccanismo di correlazione del
runtime non lo vede mai.

<!-- u 4fd85059ee08 | 35 Author responsibility | heading -->
#### Responsabilità di chi scrive il componente

<!-- u fa8b14bc2a42 | 35 Author responsibility | prose -->
Chi scrive il componente deve:

<!-- u 29626dc95548 | 35 Author responsibility | prose -->
1. Mettere `data-nac-id`, `data-nac-role`, `data-nac-action` sugli
   elementi operabili dentro la radice shadow.
2. Impostare `composed:true` su qualsiasi evento personalizzato che
   l'host emetta per segnalare un contratto NAC3
   (`nac:action:succeeded`, `nac:field:changed`, ecc.).
3. Evitare `<slot>` per gli elementi che devono restare isolati nello
   shadow -- i nodi messi in uno slot vivono nel light DOM e vengono
   risolti lì.

<!-- u 818fc31bb7f1 | 35 Author responsibility | prose -->
Per le radici shadow aperte non serve nessun suggerimento nel manifesto
né nessuna attivazione nel runtime; la risoluzione è automatica.

<!-- u 465f7ae635af | 36 Reference implementation | heading -->
#### Implementazione di riferimento

<!-- u 2a8c8ecad562 | 36 Reference implementation | prose -->
Il runtime di riferimento espone due aiuti interni,
`_deepQuery(selector, root)` e `_deepQueryAll(selector, root)`, che
fanno il percorso. Gli aiuti pubblici `NAC.click`, `NAC.fill`,
`NAC.invoke`, `NAC.describe`, ecc., passano tutti dalle varianti
profonde.

<!-- u cce9bcee3ad4 | 37 Demos and tests | heading -->
#### Demo e test

<!-- u 3d3ef999b0ae | 37 Demos and tests | prose -->
- `example-v23-shadow-open.php` -- demo di shadow aperto annidato a 1,
  2 e 3 livelli.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- copertura unitaria,
  compreso il limite di profondità.

<!-- u 27cadaa47199 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | heading -->
### 5.1.6 Risoluzione nello shadow DOM -- radici chiuse, esposizione volontaria (v2.3)

<!-- u e1bdc1f1cb70 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | prose -->
Le radici shadow chiuse (`attachShadow({mode:'closed'})`) sono opache
da fuori il codice di chi ha scritto il componente: è un confine di
sicurezza del browser, non una decisione di NAC3. NAC3 non può arrivare
dentro se chi ha scritto il componente non espone volontariamente una
superficie interrogabile tramite il contratto qui sotto.

<!-- u cc5e4a5b830e | 39 The `el.nac3` interface contract | heading -->
#### Il contratto di interfaccia `el.nac3`

<!-- u 76ac0cb03f1e | 39 The `el.nac3` interface contract | prose -->
Un elemento personalizzato PUÒ esporre un oggetto di interfaccia sul
proprio host, tramite un getter chiamato `nac3`:

<!-- u 9d8b08a63d0f | 39 The `el.nac3` interface contract | prose -->
I componenti aderiscono implementando il getter. I componenti che NON
aderiscono restano inaccessibili ai chiamanti NAC3 (le loro parti
interne restano private, come il browser intende).

<!-- u d267ac2618bd | 40 Resolution semantics | heading -->
#### Semantica della risoluzione

<!-- u d5f238d3820d | 40 Resolution semantics | prose -->
Durante `_deepQuery(selector)`, per ogni elemento visitato `el` con
`el.shadowRoot === null`:

<!-- u 3955816b33aa | 40 Resolution semantics | prose -->
1. Se `typeof el.nac3 === 'object'` e `el.nac3.query` è una funzione,
   il runtime chiama `el.nac3.query(selector)`:
   - Il valore restituito è un Element -> risolto.
   - Il valore restituito è `null` -> nessuna corrispondenza in questo
     shadow.
   - Il valore restituito è qualsiasi altra cosa -> emette
     `nac:shadow_protocol_violation` (una volta per host) e salta.
   - Solleva un'eccezione -> emette `nac:shadow_blocked` (motivo
     `'exposure_threw'`, una volta per host) e salta.
2. Altrimenti, se `el.hasAttribute('data-nac-shadow') === true` e il
   valore dell'attributo è `'closed'` E non è presente nessuna
   interfaccia `nac3`, il runtime emette `nac:shadow_blocked` (motivo
   `'not_exposed'`, una volta per host). È l'adesione di chi scrive il
   componente al segnale di debug "sono un componente deliberatamente
   chiuso".
3. Altrimenti: l'elemento viene trattato come un normale elemento del
   light DOM, senza radice shadow.

<!-- u 75f86a587f3d | 41 Error event detail shapes | heading -->
#### Forma del dettaglio degli eventi di errore

<!-- u d89cbc6658d3 | 41 Error event detail shapes | prose -->
Dettaglio di `nac:shadow_blocked`:

<!-- u c01abbbc2bac | 41 Error event detail shapes | prose -->
Dettaglio di `nac:shadow_protocol_violation`:

<!-- u cdc7ee5d5dc1 | 41 Error event detail shapes | prose -->
Entrambi gli eventi risalgono (`bubbles: true`) e attraversano i
confini dello shadow (`composed: true`). La deduplicazione è per host,
tramite un WeakSet tenuto dal runtime; uno stesso host emette ciascun
evento **al massimo una volta per caricamento di pagina**.

<!-- u 5fd63d2eb19d | 42 Why voluntary | heading -->
#### Perché è volontaria

<!-- u 64413da3b9b6 | 42 Why voluntary | prose -->
L'opacità dello shadow chiuso è imposta dal browser. Anche se NAC3
definisse un meccanismo non volontario, il browser lo impedirebbe.
L'esposizione volontaria lascia a chi scrive il componente il controllo
completo di come appare la sua superficie pubblica per gli agenti.

<!-- u 374ef204681b | 42 Why voluntary | prose -->
Il costo è l'adesione componente per componente; il beneficio è che gli
agenti conformi a NAC3 funzionano contro design system con componenti a
shadow chiuso (Salesforce Lightning, alcuni componenti di GitHub
Primer, widget sensibili per sicurezza) senza codice adattatore per
componente.

<!-- u 08aa8d40de06 | 43 Demos and tests | prose -->
- `example-v23-shadow-closed.php` -- il caso positivo
  (`<todo-card-closed-exposed>`) e quello negativo
  (`<todo-card-closed-blind>`) uno accanto all'altro, con pannelli di
  verdetto + registro eventi in tempo reale.
- `runtime/test/v23-shadow.mjs` T4-T9 -- copertura unitaria di ogni
  famiglia di eventi di errore, più la semantica di deduplicazione.
- `guides/SHADOW_DOM_CLOSED.md` -- guida per chi scrive componenti.

<!-- u 230b5b4555fa | 44 5.1.7 Auth-aware capabilities (v2.3) | heading -->
### 5.1.7 Capacità consapevoli dell'autorizzazione (v2.3)

<!-- u eb36568e63b4 | 44 5.1.7 Auth-aware capabilities (v2.3) | prose -->
NAC3 v2.3 permette al manifesto di dichiarare, azione per azione, quali
capacità sono richieste, e con questo blocca `NAC.click` e `NAC.invoke`
prima dell'invio. L'agente riceve un rifiuto rapido
(`code='capability_required'`) invece di un andata e ritorno che
fallisce sul server.

<!-- u 3394e13a69f2 | 45 Manifest declaration | prose -->
Un requisito di capacità si attacca al livello dell'elemento o al
livello del verbo. Se ci sono entrambi, vince quello del verbo.

<!-- u ed181c92022d | 45 Manifest declaration | prose -->
Per una semantica di E logico ("all'utente servono TUTTE queste
capacità"), dichiarale una per una tramite azioni bloccate separate,
oppure componi sull'host nell'ascoltatore di `nac:action:requested`.

<!-- u 41895cfbb955 | 46 Public API | heading -->
#### API pubblica

<!-- u 5c22e765201e | 46 Public API | prose -->
`setCapabilities` sostituisce l'insieme intero (usalo per il login o il
rinnovo della sessione). `grantCapability` / `revokeCapability` sono
incrementali. `userCapabilities` restituisce un array con
un'istantanea. `setCapabilities(null)` svuota l'insieme.

<!-- u 519e43ca0c04 | 46 Public API | prose -->
Gli host chiamano questi metodi ogni volta che cambia il ruolo
dell'utente. L'insieme vive nel runtime; non serve ricaricare nessun
manifesto.

<!-- u 4147b564fd7d | 47 Gate semantics | heading -->
#### Semantica del blocco

<!-- u b7a3a617e58d | 47 Gate semantics | prose -->
Prima dell'invio, `NAC.click(id)` e `NAC.invoke(id, payload)` cercano
la voce di manifesto corrispondente (elemento + verbo), leggono
`requires_capability` e chiamano `_hasCapability`:

<!-- u 55539817baee | 47 Gate semantics | prose -->
- Nessun requisito dichiarato -> consentito.
- Requisito dichiarato e l'insieme corrente lo soddisfa -> consentito.
- Requisito dichiarato e l'insieme corrente NON lo soddisfa -> rifiuto
  con `NacError('capability_required', ...)` E emissione di
  `nac:command:rejected` con
  `detail.reason='capability_required'`.

<!-- u 61bc21f3c289 | 47 Gate semantics | prose -->
Il blocco scatta DOPO i controlli di `not_found` / `disabled` /
`hidden` su `click`, perché emerga il fallimento più specifico. Su
`invoke`, il blocco scatta prima che parta l'evento di richiesta
(l'host non vede mai un tentativo non autorizzato).

<!-- u 03badbc3eb0d | 48 Why this matters | prose -->
Senza il blocco, un agente che chiama `NAC.click('finance.delete')` o
riesce (nessun blocco di autorizzazione -> falla di sicurezza) o
fallisce sul server con un 403 diversi secondi dopo. Con il blocco,
l'agente scopre in modo sincrono che gli manca la capacità e può
reagire come si deve (chiedere un altro percorso, chiedere
un'elevazione di permessi, mostrare il vincolo all'utente).

<!-- u e2ef7786fa19 | 48 Why this matters | prose -->
Questo completa -- non sostituisce -- l'autorizzazione sul server. Gli
host DEVONO continuare a far valere i permessi sul server. Il blocco
sul client è un'ottimizzazione dell'esperienza e un segnale a livello di
intenzione, non un confine di sicurezza.

<!-- u cda6b9e803c0 | 49 Demos and tests | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 asserzioni che coprono
  lettura e scrittura dell'insieme, concessione e revoca, il blocco del
  clic, il blocco dell'invoke, la risoluzione fra livello di verbo e
  livello di elemento, la semantica di O logico, lo svuotamento con
  null, il rifiuto degli input non validi, e la regressione delle
  azioni senza blocco.

<!-- u 79530c72b823 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | heading -->
### 5.1.2 Flag di validazione stretta (v2.2; valore predefinito invertito nella v2.3)

<!-- u 7206e583b3eb | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
`NAC.STRICT_VALIDATION` (booleano). Quando vale `true`,
`NAC.register()` solleva un `Error` con `code='strict_validation'` e un
array `findings` in uno qualsiasi di questi casi:

<!-- u 1f68e4a109ee | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `manifest_role_unknown` -- il ruolo della voce è fuori dall'insieme
  canonico.
- `tab_id_manifest_role_drift` -- l'id corrisponde a `^tab\.` ma il
  ruolo non è `'tab'`.
- `manifest_dom_role_mismatch` -- il `data-nac-role` dell'elemento
  montato nel DOM è diverso dal ruolo della voce del manifesto.

<!-- u c981b4852469 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
**Valore predefinito:**

<!-- u 1aa996774f91 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- **v2.2.x:** `false` (solo avviso). A chi adottava serviva una
  finestra di migrazione.
- **v2.3.x:** **`true`** (solleva). La finestra di migrazione si è
  chiusa con la linea v2.2. Chi adotta con manifesti pieni di
  scostamenti si tira fuori impostando
  `NAC.STRICT_VALIDATION = false` PRIMA di qualsiasi chiamata a
  `register()`.
- **v3.0:** il flag viene rimosso (stretto è l'unica modalità).

<!-- u cf1e1b799422 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Vedi `guides/MIGRATION_v2.2_to_v2.3.md` per il copione di pulizia dei
riscontri di scostamento.

<!-- u cdd2e2a2034f | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Tutti i metodi asincroni rifiutano con un `NacError` il cui `code` è
uno di questi:

<!-- u 7cdfcbe3b161 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `not_found` -- l'elemento, il ruolo o il verbo nominato non è nel
  DOM.
- `invalid` -- la forma dell'argomento è sbagliata.
- `disabled` -- l'elemento ha `disabled` oppure
  `aria-disabled='true'` (solo `NAC.click`; `NAC.invoke` non controlla
  più dalla correzione della v2.3, vedi la sezione 5.1.4).
- `hidden` -- l'elemento è fuori schermo, oppure ha
  `aria-hidden='true'`, oppure ha dimensione zero.
- `capability_required` -- il manifesto ha dichiarato
  `requires_capability` e l'insieme corrente di
  `NAC.userCapabilities()` non lo soddisfa (v2.3, vedi la sezione
  5.1.7).
- `timeout` -- l'effetto è stato inviato ma l'evento di conferma di
  conformità non è arrivato entro 5 secondi (30 secondi per `invoke`).
  **Una scadenza significa un fallimento reale**: il gestore può
  essersi bloccato, la conferma può non essere mai stata collegata, può
  esserci stata una corsa di rete. Chi chiama DEVE trattare la scadenza
  come un fallimento, a meno che non abbia la prova dell'effetto per un
  altro canale.

<!-- u d50c9290e353 | 51 5.2 Introspection | heading -->
### 5.2 Introspezione

<!-- u d5cd48dfcb8d | 51 5.2 Introspection | prose -->
Tutto ciò che un agente può CHIEDERE senza cambiare niente. Tutto
questo è sincrono: legge il documento e il registro e non raggiunge
nessuna superficie.

<!-- u 02ab2f4c8184 | 51 5.2 Introspection | prose -->
`find` è quello che vale la pena indicare, perché è il risolutore su
cui sono costruiti tutti gli altri verbi ed è stato pubblicato per
sette versioni minori senza che questo documento lo nominasse.
`find(id)` risponde *che cos'è questo id, e c'è* ---senza cliccarlo,
senza dargli il fuoco, senza toccare la pagina. Un agente che vuole
controllare una precondizione prima di agire ha avuto bisogno
esattamente di questo dall'inizio; fino alla v2.8 doveva leggere
`js/nac.js` per sapere che il verbo esisteva. Audit PND-129.

<!-- u 4e55faa95ce9 | 51 5.2 Introspection | prose -->
`list(role)` ne è il plurale: tutti gli elementi che la pagina dichiara
con quel ruolo, o tutti gli elementi dichiarati quando l'argomento è
omesso. Entrambe restituiscono la stessa forma di elemento che usano i
cesti di 10.1.

<!-- u 68e75bf70e68 | 52 5.3 Data tables (since 2.1) | heading -->
### 5.3 Tabelle di dati (dalla 2.1)

<!-- u e835e9440f25 | 52 5.3 Data tables (since 2.1) | prose -->
Le primitive di tabella di dati NON fanno parte del runtime centrale
(`js/nac.js` / il `nac.mjs` di `@nac3/runtime`). Arrivano nel modulo di
estensioni per brownfield `js/nac-v2-extensions.js` (pubblicato come
`@nac3/runtime/extensions`), che le attacca allo stesso oggetto
`window.NAC` dopo essersi caricato. Carica il modulo di estensioni dopo
il runtime centrale per avere la superficie `dt_*`:

<!-- u 1702f2abb7ea | 52 5.3 Data tables (since 2.1) | prose -->
I metodi qui sotto esistono solo quando il modulo di estensioni è
caricato; chiamarli su un runtime con il solo nucleo non fa niente /
restituisce `undefined`.

<!-- u ebe9fa027ecd | 52 5.3 Data tables (since 2.1) | prose -->
Una tabella di dati ha un `subkind`:

<!-- u 731086aa49b1 | 52 5.3 Data tables (since 2.1) | prose -->
- `collection` -- righe ordinate, con conferma transazionale
  facoltativa. Usata per le righe di una fattura, gli articoli di un
  carrello, le voci di un registro.
- `matrix` -- una griglia riga x colonna in cui ogni cella porta un
  valore. Usata per le matrici di permessi, le griglie di orari.
- `matrix-singletree` -- una matrice in cui ogni riga si ripiega in un
  albero (raro).

<!-- u bf57d7617b5a | 53 5.4 Strict resolution + disambiguation (v2.4) | heading -->
### 5.4 Risoluzione stretta + disambiguazione (v2.4)

<!-- u 5ce8d66447ea | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
NAC3 v2.4 rende **stretta** la risoluzione di id, verbo, qualificatore
ed etichetta. I verbi che risolvono una richiesta a un unico elemento
del DOM -- `click_by_verb`, `tab` (nella forma a un argomento) e
`tab_by_label` -- non tirano più a indovinare. Quando una richiesta
risolve a zero candidati o a più di uno, il runtime solleva un
`NacError` che porta l'elenco dei candidati E emette un evento
`nac:disambiguation_requested`, invece di inviare in silenzio al primo
che somiglia.

<!-- u 1360c72f2adf | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
Questo è l'invariante di **zero danno silenzioso**. Esiste per il
software di assistenza e per gli agenti, dove un invio silenzioso
all'elemento sbagliato senza via di recupero è un bloccante di
sicurezza. Il comportamento indulgente di prima della 2.4 -- un
ripiego con `indexOf` per sottostringa che risolveva al primo che
somigliava -- è stato rimosso.

<!-- u 61c212ab5c75 | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
> Compatibilità con il passato: la v2.4 è un cambiamento del
> *comportamento del contratto*. I percorsi di codice che già
> passavano argomenti senza ambiguità continuano a funzionare
> identici. I percorsi di codice che dipendevano dal ripiego
> indulgente con `indexOf` per risolvere al primo che somigliava ora
> solleveranno un'eccezione -- per scelta.

<!-- u 9ded25436c09 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | heading -->
#### 5.4.1 Corrispondenza stretta del qualificatore (`click_by_verb`)

<!-- u 03e301b58109 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`click_by_verb(plugin, verb, opts?)` sceglie fra i nodi del DOM che
condividono `data-nac-action="<verb>"`. Quando viene fornito
`opts.qualifier` (una stringa), un elemento corrisponde **solo** se il
suo `data-nac-id` soddisfa:

<!-- u 3c202d4daa0e | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
Cioè: uguaglianza esatta dell'id, oppure un suffisso ancorato dopo un
separatore `__`. **Non c'è nessun ripiego per sottostringa**. Un
qualificatore che è soltanto una sottostringa di un id (non uguale, non
un `__suffix` ancorato) NON corrisponde.

<!-- u a814e14491fc | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
- 0 corrispondenze -> solleva
  `NacError('no_matching_instance', ...)`.
- esattamente 1 corrispondenza -> risolve e fa clic.
- >1 corrispondenze -> solleva
  `NacError('ambiguous_qualifier', ...)`.

<!-- u 4218e75d95da | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`opts.qualifier_ordinal` (un numero) sceglie per posizione fra tutti
gli elementi del DOM che condividono il verbo, scavalcando la
corrispondenza di qualificatore.

<!-- u d62dc6b56ca3 | 55 5.4.2 Strict id resolution (`tab`) | heading -->
#### 5.4.2 Risoluzione stretta di id (`tab`)

<!-- u 1a464a4756f3 | 55 5.4.2 Strict id resolution (`tab`) | prose -->
Forma a un argomento di `tab(plugin, id)`: vince una corrispondenza
esatta di `data-nac-id` nel DOM. Altrimenti il runtime cerca le
istanze il cui id comincia con `id + "__"`:

<!-- u 2cae0a8b088f | 55 5.4.2 Strict id resolution (`tab`) | prose -->
- 0 istanze qualificate e nessun id esatto ->
  `no_matching_instance`.
- esattamente 1 -> risolve.
- >1 -> `ambiguous_tab` (passa l'id qualificato completo).

<!-- u 9dd62e535c05 | 56 5.4.3 Strict label resolution (`tab_by_label`) | heading -->
#### 5.4.3 Risoluzione stretta per etichetta (`tab_by_label`)

<!-- u 6bd19a3dd928 | 56 5.4.3 Strict label resolution (`tab_by_label`) | prose -->
`tab_by_label(plugin, label)` risolve un'etichetta leggibile da una
persona a una scheda, provando, in quest'ordine: corrispondenza esatta
con l'etichetta del manifesto, corrispondenza sfumata o per
sottostringa nel manifesto, corrispondenza esatta con il testo del DOM,
corrispondenza sfumata con il testo del DOM. Se uno qualsiasi di questi
livelli dà più di una corrispondenza, solleva
`NacError('ambiguous_label', ...)`; se nessun livello corrisponde,
solleva `NacError('not_found', ...)`. Il campo `reason` dell'evento
emesso registra quale livello era ambiguo (`ambiguous_label_exact`,
`ambiguous_label_fuzzy`, `ambiguous_label_exact_dom`,
`ambiguous_label_fuzzy_dom` oppure `no_matching_label`).

<!-- u 4da1ef43f342 | 57 5.4.4 Error codes | heading -->
#### 5.4.4 Codici di errore

<!-- u b30b09fb4fb9 | 57 5.4.4 Error codes | prose -->
| `err.code` | Sollevato da | Significato |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (qualificatore), `tab` | nessun elemento corrisponde al qualificatore / id |
| `ambiguous_qualifier`  | `click_by_verb` | più di 1 elemento corrisponde al qualificatore |
| `ambiguous_tab`        | `tab`           | più di 1 istanza qualificata `id__` corrisponde |
| `ambiguous_label`      | `tab_by_label`  | più di 1 scheda corrisponde all'etichetta (a qualsiasi livello) |
| `not_found`            | `tab_by_label`  | nessuna scheda corrisponde all'etichetta |

<!-- u 2eacef367ba7 | 58 5.4.5 The `err.candidates` shape | heading -->
#### 5.4.5 La forma di `err.candidates`

<!-- u d9e50d2513fb | 58 5.4.5 The `err.candidates` shape | prose -->
Ogni errore di disambiguazione porta un array `candidates`. Ogni
candidato è esattamente:

<!-- u bc9f0faf0ccb | 58 5.4.5 The `err.candidates` shape | prose -->
`nac_id` è il `data-nac-id` dell'elemento. `label` si risolve
preferendo `aria-label`, poi il `textContent` ripulito (tagliato a 120
caratteri), e infine ricadendo sul `data-nac-id`. L'elenco è validato
contro il DOM: nomina gli elementi reali fra cui chi chiama può
scegliere. `NacError` fonde `candidates` nell'`Error` sollevato, quindi
`err.code`, `err.message` ed `err.candidates` sono tutti e tre
popolati.

<!-- u 652f14fc6baa | 59 5.4.6 The `nac:disambiguation_requested` event | heading -->
#### 5.4.6 L'evento `nac:disambiguation_requested`

<!-- u 595fd49c77a0 | 59 5.4.6 The `nac:disambiguation_requested` event | prose -->
Ogni volta che una chiamata di risoluzione stretta fallisce (nessuna
corrispondenza OPPURE troppe), il runtime invia un `CustomEvent`
`nac:disambiguation_requested` su `document` *oltre a* sollevare
l'eccezione. L'emissione è al meglio possibile: se l'invio fallisce, il
runtime solleva comunque.

<!-- u e258631d1e18 | 60 5.4.7 How a caller disambiguates | heading -->
#### 5.4.7 Come disambigua chi chiama

<!-- u 4277d2b1e5ff | 60 5.4.7 How a caller disambiguates | prose -->
Con l'elenco dei candidati in mano (da `err.candidates` oppure da
`event.detail.candidates`), chi chiama ne sceglie uno e rinvia per
una di queste vie:

<!-- u 874e8bd6dc4a | 60 5.4.7 How a caller disambiguates | prose -->
1. **Il `nac_id` completo** -- `NAC.click(candidate.nac_id)`. È la via
   canonica di recupero: il candidato porta già l'id esatto.
2. **Il `__suffix` ancorato** -- passa a `click_by_verb` il suffisso
   esatto dell'istanza come qualificatore.
3. **`opts.qualifier_ordinal`** -- selezione per posizione fra gli
   elementi che condividono il verbo (nell'ordine del DOM).

<!-- u 830efd33c855 | 60 5.4.7 How a caller disambiguates | prose -->
Il riferimento lavorato è `example-v24-disambiguation.php`; il
contratto è coperto da `runtime/test/stage2-disambiguation.mjs` e
`runtime/test/stage7-strict-resolution.mjs`.

<!-- u 9a85added5a4 | 61 6. Events | heading -->
## 6. Eventi

<!-- u 3a66eff18a73 | 61 6. Events | prose -->
Ogni azione emette un evento di completamento deterministico. Il
`NAC.click()` del runtime sta in ascolto di quell'evento e si risolve
quando parte.

<!-- u 97fd131e3759 | 61 6. Events | prose -->
| Ruolo | Evento di successo | Evento di fallimento |
|------|---------------|---------------|
| `action` | `nac:action:succeeded` | `nac:action:failed` |
| `field` | `nac:field:changed` | -- |
| `option` | `nac:field:changed` | -- |
| `tab` | `nac:tab:activated` | -- |
| `breadcrumb-item` | `nac:breadcrumb:navigated` | -- |
| `accordion-toggle` | `nac:accordion:expanded` / `:collapsed` | -- |
| `step` | `nac:step:advanced` | -- |
| `pagination-item` | `nac:table:page_changed` | -- |
| `confirm-button` | `nac:confirm:resolved` / `:cancelled` | -- |
| `sort-control` | `nac:table:sort_changed` | -- |
| `filter-control` | `nac:table:filter_changed` | -- |

<!-- u eb2d7524dae3 | 61 6. Events | prose -->
| `map-layer` | `nac:map:layer_toggled` | -- |
| `map-marker` | `nac:map:marker_selected` | -- |
| `chart-series` | `nac:chart:series_toggled` | -- |
| `calendar-event` | `nac:calendar:event_selected` | -- |
| `tree-node` | `nac:tree:selected` | -- |
| `carousel-slide` | `nac:carousel:slide_changed` | -- |
| `toast` | `nac:toast:dismissed` | -- |
| `banner` | `nac:banner:dismissed` | -- |
| `combobox` | `nac:field:changed` | -- |
| `listbox` | `nac:field:changed` | -- |
| `slider` | `nac:slider:value_changed` | -- |
| `richtext` | `nac:richtext:format_applied` | -- |
| `menu-item` | `nac:action:succeeded` | `nac:action:failed` |

<!-- u 18bba87f10e0 | 61 6. Events | prose -->
La riga `menu-item` è della v2.10, e risponde con il contratto
`action` per la stessa ragione di `button`: una voce di menu è un
innesco di azione, perciò gli eventi con cui conferma sono quelli che
esistevano già ed erano già emessi.

<!-- u 4687546eac51 | 61 6. Events | prose -->
La riga `tab` qui sopra ha guadagnato il suo evento di fallimento
nella v2.8: `nac:tab:activation_failed` esisteva nel runtime dalla
v2.2 e non era in questa tabella, quindi `NAC.click()` su una scheda
la cui attivazione veniva rifiutata esauriva tutto il suo tempo invece
di rifiutare subito.

<!-- u 5b70f1f9dbaf | 61 6. Events | prose -->
**I cinquantatré ruoli senza un evento di completamento proprio.** Sono
elencati perché l'assenza fa parte del contratto, non è una
dimenticanza: `plugin`, `section`, `region`, `navigation`,
`data-table`, `confirm-dialog`, `draggable`, `drop-target`, `map`,
`chart`, `chart-point`, `calendar`, `tree`, `tree-children`,
`timeline`, `timeline-item`, `carousel`, `status`, `log`,
`toast-region`, `feedback`, `modal`, `drawer`, `bottom-sheet`,
`tablist`, `tabpanel`, `stepper`, `accordion-section`, `breadcrumb`,
`pagination-control`, `avatar`, `presence-indicator`, `skeleton`,
`empty-state`, `list`, `row`, `menu`, `label`, `value`, `paragraph`,
`canvas`, `heading`, `list-item`, `code`, `code-inline`, `note`,
`cell`, `column-header`, `form`, `badge`, `tooltip`, `progress` e
`image`.

<!-- u 8f6ab6813084 | 61 6. Events | prose -->
Quattro di questi sono host strutturali, due sono guidati da
`NAC.drag_drop()` e non da un clic, e il resto è di sola lettura o
sono contenitori il cui controllo porta l'evento. Ciò che `NAC.click()`
ne fa non è cambiato: clicca, e continua ad ascoltare la famiglia
`action`, perché un host è libero di rendere cliccabile una regione e
di emettere `nac:action:succeeded`. Ciò che è cambiato nella v2.7 è
che lo scadere del tempo dice quale delle due cose è avvenuta invece
di incolpare il widget, e ciò che è cambiato nella v2.8 è che la lista
qui sopra è completa -- prima di essa, un clic su uno qualunque dei
trentatré ruoli che la v2.8 le ha aggiunto ricadeva sulla famiglia
`action` in modo indistinguibile da un ruolo a cui nessuno aveva
pensato.

<!-- u 9ad754878dd9 | 61 6. Events | prose -->
Ciò che è cambiato nella **v2.10** è che l'assenza non è più un vicolo
cieco. Cinque dei ruoli sopra sono cliccabili in qualunque applicazione
reale -- `row`, `list-item`, `menu`, `chart-point`, `timeline-item` --
e fino alla v2.9 un agente che cliccava uno di essi pagava lo scadere
intero prima che gli si dicesse, a ragione, che questo protocollo non
ha un evento per quello. L'host sa quale evento innesca il suo widget,
così ora può dirlo: `NAC.declare_completion_event(role, events)`,
sezione 1.4.1. Dichiarare un evento **qui** invece sarebbe stato
peggio -- un evento che questo documento nomina e che nessun runtime
emette è ciò che una corsa di conformità deve rifiutare. Sette dei
ruoli dell'elenco sono nuovi nella v2.10 e di sola lettura (`cell`,
`column-header`, `form`, `badge`, `tooltip`, `progress`, `image`);
l'ottavo ruolo di quella versione, `menu-item`, è nella tabella delle
famiglie sopra perché viene operato.

<!-- u d6c1e7b3214b | 62 6.1 Event detail shape | heading -->
### 6.1 Forma del dettaglio dell'evento

<!-- u 963657156129 | 62 6.1 Event detail shape | prose -->
Il dettaglio di ogni evento porta il campo id canonico, più `plugin`:

<!-- u 1c1a163a8447 | 63 6.2 Emitting from a host handler | heading -->
### 6.2 Emettere da un gestore dell'host

<!-- u e16fdbe62bd6 | 63 6.2 Emitting from a host handler | prose -->
Un gestore di clic DEVE emettere l'evento di successo corrispondente
dopo il suo effetto sincrono:

<!-- u 495a09517d94 | 63 6.2 Emitting from a host handler | prose -->
Se il lavoro è asincrono, emetti dopo la risoluzione. Se il lavoro
fallisce, emetti `nac:action:failed` con `{detail: {plugin, action_id,
error: <message>}}`.

<!-- u 6edbabccfab8 | 63 6.2 Emitting from a host handler | prose -->
Il runtime v2.2 fornirà `NAC.bindAction(el, handler, ctx)`, che
avvolge `addEventListener` ed emette automaticamente.

<!-- u 7160fc51611b | 64 6.3 Why not use the click event itself? | heading -->
### 6.3 Perché non usare l'evento di clic stesso?

<!-- u 1baa670f9949 | 64 6.3 Why not use the click event itself? | prose -->
Un evento `click` del DOM parte prima che il gestore venga eseguito. Il
contratto di NAC3 ha bisogno di sapere quando **l'effetto è finito**,
non quando è cominciato il clic. Da qui la famiglia di eventi separata.

<!-- u 28fa675f88b7 | 65 6.4 The complete event vocabulary (v2.8) | heading -->
### 6.4 Il vocabolario completo degli eventi (v2.8)

<!-- u ec9318016d0c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Fino alla v2.7 questo documento nominava **16** eventi e il runtime di
riferimento ne emetteva **121**. Gli altri 105 erano segnali che il
sistema produceva e che nessun consumatore poteva conoscere leggendo
la specifica -- solo leggendo l'implementazione, che è l'unica cosa
che un protocollo esiste per rendere inutile.

<!-- u 8dd88b44663e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Le tabelle qui sotto sono tutto il vocabolario. Sono normative nello
stesso senso della sezione 1: un evento che il runtime di riferimento
emette e che questa sezione non nomina è un difetto, e
`scripts/check-event-vocabulary.mjs` rifiuta la build quando questo
succede -- in entrambe le direzioni, così che un nome ritirato dal
codice non possa nemmeno restare dichiarato qui.

<!-- u 9540dcd16d67 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Tre convenzioni, dette una volta perché ritornano:

<!-- u a0c17a3b6c6a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
- **Un completamento non è uno stato.** `nac:carousel:advanced` dice
  che un verbo ha finito; `nac:carousel:slide_changed` dice che la
  vista si è spostata, e scatta da solo quando l'autoplay gira. Solo
  il primo è qualcosa che un agente può aspettare.
- **Quattro coppie sono doppioni, tenuti di proposito.** Ogni coppia
  qui sotto marca un'ortografia come **canonica** e tiene l'altra
  emessa, perché entrambe sono state pubblicate e un listener può
  essere legato a una delle due. La promessa 2 della sezione 12 è il
  motivo per cui non vengono cancellate.
- **Un nome a due segmenti non è membro di una famiglia.** Parla del
  runtime o della pagina e non di un elemento, quindi non ha una
  famiglia a cui appartenere.

<!-- u 98043a420ee9 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`action` -- il contratto per impostazione predefinita**

<!-- u f5d9948c5ce3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
La famiglia con cui risponde ogni `action` e ogni `button`. `requested` e `dispatching` sono le due metà della chiamata che parte; `succeeded` e `failed` sono l'effetto che atterra. Un host che emette `nac:action:confirmed` ha risolto un cancello di conferma (sezione 5.1.4).

<!-- u a643539c348d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:action:requested` | È stato chiesto un verbo. Emesso prima di qualunque effetto; qui è dove un host valida un payload. |
| `nac:action:dispatching` | La richiesta ha passato la validazione ed è in viaggio verso l'handler dell'host. |
| `nac:action:succeeded` | L'effetto è avvenuto. L'evento di completamento di `action` e di `button`. |
| `nac:action:failed` | L'effetto non è avvenuto. Porta il motivo. |
| `nac:action:confirmed` | Un cancello di conferma davanti a un'azione è stato risolto in modo affermativo. |

<!-- u eec05ae7e5b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`command` -- ciò che il runtime stesso ha rifiutato**

<!-- u b09d48d83b89 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Questi non vengono da un widget: il runtime li emette sui propri verbi, perché un fallimento silenzioso possa essere sentito invece che solo lanciato (v1.8).

<!-- u c9343a846923 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:command_pending` | Un verbo è stato accettato e non ha ancora risolto. |
| `nac:command_done` | Un verbo ha risolto. |
| `nac:command_failed` | Un verbo ha rifiutato dopo aver raggiunto il suo bersaglio. |
| `nac:command_rejected` | Un verbo è stato rifiutato prima di raggiungere un bersaglio (non trovato, nascosto, disabilitato, con cancello). |
| `nac:command:failed` | L'ortografia a tre segmenti di `nac:command_failed`, emessa insieme a essa dalla v1.8 per i listener che filtrano per famiglia. |
| `nac:command:rejected` | L'ortografia a tre segmenti di `nac:command_rejected`. |

<!-- u 2bd4ba2b70c3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`field` e i controlli di valore**

<!-- u 55bb0f4b3111 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Un solo evento per un cambio di valore, qualunque sia il controllo. Uno `slider` ha il suo perché il valore è continuo e l'host può raggrupparli.

<!-- u 6e72b83701cd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:field:changed` | Il valore di un `field`, di un `option`, di un `combobox` o di un `listbox` è cambiato. |
| `nac:slider:value_changed` | Il valore di uno `slider` è cambiato. |
| `nac:tags:added` | Un'etichetta è stata aggiunta a un campo a più valori. |
| `nac:tags:removed` | Un'etichetta è stata togliuta da un campo a più valori. |

<!-- u fed6f3bf105a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`richtext` -- modificare senza cambiare un valore**

<!-- u 789a25253586 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Formattare non è digitare: il documento ha cambiato forma, non contenuto. `format_applied` è il completamento canonico di un clic su un `richtext`; `formatted` si conserva perché è stato pubblicato prima e un listener può esservi legato.

<!-- u fe4d3ced6936 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:richtext:format_applied` | Un'operazione di formato si è completata. **Canonico.** |
| `nac:richtext:formatted` | Ortografia obsoleta di `format_applied`, ancora emessa. |
| `nac:richtext:link_inserted` | È stato inserito un link. |
| `nac:richtext:mention_picked` | È stata scelta una menzione dal selettore dell'editor. Questa è una risoluzione di opzioni che avviene mentre si digita (sezione 5.1.3). |

<!-- u c934896bcd72 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tab`, `step`, `accordion` e `section` -- rivelazione progressiva**

<!-- u 16eb7ed9b1fd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Le tre famiglie il cui controllo era dichiarato e il cui contenuto non lo è stato fino alla v2.8. `section:reached` è l'unico che scatta senza che nessuno operi niente: significa che uno scorrimento ha portato un landmark nella vista.

<!-- u 6a39462f52af | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:tab:activated` | Una scheda è stata attivata. L'evento di completamento di `tab`. |
| `nac:tab:changed` | La scheda attiva di un `tablist` è cambiata, anche quando l'ha cambiata l'host da sé. |
| `nac:tab:activation_failed` | Una scheda ha rifiutato l'attivazione. L'evento di fallimento di `tab`. |
| `nac:step:advanced` | Una procedura guidata è avanzata. |
| `nac:step:back` | Una procedura guidata è tornata indietro. |
| `nac:step:completed` | L'ultimo passo di uno `stepper` è stato completato. |
| `nac:accordion:expanded` | Una `accordion-section` si è aperta. |
| `nac:accordion:collapsed` | Una `accordion-section` si è chiusa. |
| `nac:section:expanded` | Una `section` richiudibile si è aperta. |
| `nac:section:collapsed` | Una `section` richiudibile si è chiusa. |
| `nac:section:reached` | Una `section` è entrata nella vista. Stato, non completamento: nessuno l'ha chiesto. |

<!-- u 2f670fecb192 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`table` e `dt` -- la superficie di tabella di dati**

<!-- u 7a75131a81c0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:table:*` sono i tre completamenti che produce un'intestazione di colonna o un paginatore. Gli undici `nac:dt:*` sono la superficie di tabella modificabile della 2.1 e parlano del *modello*, non di un clic: un agente che modifica una cella deve poter distinguere una modifica validata da una scritta.

<!-- u ea215cc6f03d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:table:sort_changed` | L'ordinamento di una colonna è cambiato. L'evento di completamento di `sort-control`. |
| `nac:table:filter_changed` | Il filtro di una colonna è cambiato. L'evento di completamento di `filter-control`. |
| `nac:table:page_changed` | La pagina di una tabella paginata è cambiata. L'evento di completamento di `pagination-item`. |
| `nac:dt:registered` | Una tabella di dati è stata registrata nel runtime. |
| `nac:dt:unregistered` | Una tabella di dati è stata rimossa. |
| `nac:dt:cell_edited` | Una cella ha preso un valore nuovo nel buffer di modifica. Non ancora scritta. |
| `nac:dt:validation_failed` | Il validatore della tabella ha rifiutato una modifica; il buffer tiene ancora il valore vecchio. |
| `nac:dt:committed` | Il buffer di modifica è stato scritto in fondo. |
| `nac:dt:discarded` | Il buffer di modifica è stato scartato senza scrivere. |
| `nac:dt:row_added` | È stata aggiunta una riga. |
| `nac:dt:row_removed` | È stata rimossa una riga. |
| `nac:dt:selection_changed` | Le righe selezionate sono cambiate. |
| `nac:dt:aggregate_changed` | Un aggregato di piede è stato ricalcolato. |
| `nac:dt:matrix_cell_set` | Una cella di una tabella a forma di matrice ha preso un valore. |

<!-- u 62142f707d31 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`map` -- sei eventi per una superficie senza DOM dentro**

<!-- u 2d51fc9db1a2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`marker_selected` è il completamento canonico di un clic su un `map-marker`; `marker_clicked` si conserva perché è stato pubblicato prima. `moved` e `zoom_changed` sono stato e arrivano senza che nessuno operi un elemento, ed è per questo che un agente non deve trattare due letture di una mappa come comparabili (sezione 15.12).

<!-- u 2a427fbf119e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:map:marker_selected` | Un marcatore è diventato la selezione. Completamento **canonico** di `map-marker`. |
| `nac:map:marker_clicked` | Ortografia obsoleta di `marker_selected`, ancora emessa. |
| `nac:map:layer_toggled` | Una `map-layer` è stata accesa o spenta. Completamento di `map-layer`. |
| `nac:map:focused` | La mappa si è centrata su qualcosa che le è stato chiesto di inquadrare. |
| `nac:map:moved` | La vista si è spostata. Stato. |
| `nac:map:zoom_changed` | Il livello di zoom è cambiato. Stato. |

<!-- u a6765a36ee18 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`chart` -- leggere, non premere**

<!-- u 25c64e6fac8d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:chart:series_toggled` | Una `chart-series` è stata mostrata o nascosta. Completamento di `chart-series`. |
| `nac:chart:filtered` | I dati del grafico sono stati filtrati. |
| `nac:chart:data_loaded` | Sono arrivati dati nuovi. Ogni `chart-point` letto prima di questo evento è vecchio. |

<!-- u 4212df6c4f1e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`calendar`**

<!-- u af0036f71488 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
La stessa forma della mappa: una coppia doppione, e un evento che parla di tutta la vista e non di un elemento.

<!-- u d88d48792350 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:calendar:event_selected` | Un `calendar-event` è diventato la selezione. Completamento **canonico** di `calendar-event`. |
| `nac:calendar:event_clicked` | Ortografia obsoleta di `event_selected`, ancora emessa. |
| `nac:calendar:date_selected` | È stata selezionata una data. |
| `nac:calendar:view_changed` | Il calendario ha cambiato vista (mese / settimana / giorno). Stato del `calendar`, non di un elemento. |

<!-- u 914354a6f318 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tree`**

<!-- u f8ef65687534 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`invalidated` è quello facile da fraintendere: è un'invalidazione di cache, non un successo. Un agente che lo legge come un completamento crede che qualcosa sia finito quando non è mai partito.

<!-- u f29618dadfae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:tree:selected` | Un `tree-node` è diventato la selezione. Completamento di `tree-node`. |
| `nac:tree:expanded` | Un nodo si è aperto; il suo `tree-children` è ormai operabile. |
| `nac:tree:collapsed` | Un nodo si è chiuso; il suo `tree-children` è nel DOM e non è operabile. |
| `nac:tree:invalidated` | La forma in cache dell'albero non è più valida. **Non è un completamento.** |

<!-- u 96ab1c312c1f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`timeline` -- i due eventi che impediscono a un agente di segnalare una pagina come se fosse tutto il registro**

<!-- u 727524d38e96 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:timeline:loaded` | È arrivata la prima pagina di una timeline. |
| `nac:timeline:loaded_more` | È arrivata un'altra pagina. Finché questo evento può ancora scattare, il registro è incompleto. |

<!-- u 18e088ed7410 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`carousel` -- l'unica famiglia in cui il protocollo parla del tempo**

<!-- u 870038005009 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`advanced` e `slide_changed` non sono lo stesso evento con due nomi, e questa è la distinzione che rende la coppia degna di essere tenuta: uno è *il verbo compiuto*, l'altro è *lo stato che si è spostato*, e lo stato si sposta da solo quando l'autoplay sta girando.

<!-- u 90c52ab3592c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:carousel:advanced` | Un carousel è avanzato perché gliel'hanno chiesto. Il verbo compiuto. |
| `nac:carousel:slide_changed` | La diapositiva visibile è cambiata, anche se è cambiata da sola. Completamento di `carousel-slide`. |
| `nac:carousel:autoplay_paused` | L'autoplay si è fermato. Da qui una lettura del carousel resta vera. |
| `nac:carousel:autoplay_resumed` | L'autoplay è ripartito. Da qui non resta vera. |

<!-- u b6f044c715f2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`toast`, `banner` -- ciò che l'agente non ha chiesto**

<!-- u 95ad2eeff9b8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`shown` è l'apparizione canonica; `fired` si conserva perché è stato pubblicato prima e viene emesso al momento della chiamata e non a quello del disegno.

<!-- u c388c1490f9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:toast:shown` | Un `toast` è apparso. **Canonico.** |
| `nac:toast:fired` | È stato chiesto un toast. Obsoleto come segnale di apparizione, ancora emesso. |
| `nac:toast:dismissed` | Un toast è andato via, per clic o per tempo. Completamento di `toast`. |
| `nac:banner:dismissed` | Un `banner` è stato scartato. Completamento di `banner`. |

<!-- u f505a4f04265 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drawer`, `editor`, `plugin` -- contenitori che si aprono e si chiudono**

<!-- u da58ee8846a6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:drawer:peek` è l'unico stato intermedio di contenitore che il protocollo ha: né aperto né chiuso. Cosa sia operabile in quello stato lo dichiara l'host, con `undrivable_until` (sezione 19.1).

<!-- u 7de51fb7e1d6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:drawer:opened` | Un `drawer` si è aperto. |
| `nac:drawer:closed` | Un `drawer` si è chiuso. |
| `nac:drawer:peek` | Un drawer è parzialmente aperto. |
| `nac:editor:opened` | L'editor di campo della sezione 5.1.3 si è aperto. |
| `nac:editor:closed` | L'editor di campo si è chiuso. |
| `nac:plugin:opened` | Una superficie di plugin si è aperta. |
| `nac:plugin:closed` | Una superficie di plugin si è chiusa. |
| `nac:plugin:minimized` | Una superficie di plugin è stata minimizzata. |
| `nac:plugin:maximized` | Una superficie di plugin è stata massimizzata. |
| `nac:plugin:restored` | Una superficie di plugin è tornata alla sua dimensione precedente. |
| `nac:plugin:reset` | Una superficie di plugin è stata riportata al suo stato iniziale. |
| `nac:plugin:invalidated` | Una superficie di plugin ha dichiarato vecchia la sua descrizione in cache. |
| `nac:plugin:invoked` | Una primitiva della sezione 15 è stata invocata su un plugin registrato. |
| `nac:plugin:read` | Un `read` della sezione 15 ha risolto. |
| `nac:plugin:event` | Un `subscribe` della sezione 15 ha consegnato un evento. |

<!-- u a554b22888ee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Gli ultimi tre si compongono al momento di emettere
(`'nac:plugin:' + kind`) e non si scrivono come letterali, quindi una
scansione delle costanti di testo del runtime non riesce a vederli.
Nove nomi di questa sezione sono così -- questi tre più la famiglia
`nac:authority:*` e `nac:action:confirmed`.
`scripts/check-event-vocabulary.mjs` non ne porta una lista: legge le
varianti nei punti in cui vengono chiamati i tre emettitori che li
compongono, così che uno nuovo non possa sfuggire a un lucchetto
meccanico per il fatto di essere dinamico.

<!-- u a08c1b7a1c38 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`confirm` -- il cancello davanti a un'azione distruttiva**

<!-- u 5b4d3bb9006b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:confirm:requested` | È stata chiesta una conferma; un `confirm-dialog` è ora la superficie. |
| `nac:confirm:confirmed` | È stato preso il ramo affermativo. |
| `nac:confirm:cancelled` | È stato preso il ramo negativo. Evento di fallimento di `confirm-button`. |
| `nac:confirm:resolved` | Il cancello si è chiuso, per uno dei due rami. Completamento di `confirm-button`. |
| `nac:action:confirm:requested` | Si è aperto un cancello di conferma davanti a un'azione nominata (famiglia della v1.9, quattro segmenti). |
| `nac:action:confirm:granted` | Il cancello è stato concesso. |
| `nac:action:confirm:denied` | Il cancello è stato negato. |

<!-- u 660f08bf48ae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drag` -- i quattro eventi di `NAC.drag_drop()`**

<!-- u 18fad47cf9bc | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Il verbo è documentato dalla 1.6.2 e i suoi eventi non lo erano. I quattro parlano dello stesso gesto e solo gli ultimi due sono terminali.

<!-- u d2fac91e34be | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:drag:started` | Un `draggable` è stato sollevato. |
| `nac:drag:over` | Il puntatore è sopra un `drop-target` che accetterebbe il rilascio. |
| `nac:drag:dropped` | Il rilascio è avvenuto. Terminale. |
| `nac:drag:cancelled` | Il gesto è finito senza rilascio. Terminale. |

<!-- u bd99c941e354 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`list` -- l'evento di `NAC.reorder()`**

<!-- u dd7a141639d1 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:list:reordered` | Una `list` ha preso un ordine nuovo. Porta l'indice che è stato davvero applicato, che non è necessariamente quello chiesto (sezione 5.1). |

<!-- u 71c592c19a9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Navigazione e fuoco**

<!-- u a145550e3a3f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:breadcrumb:navigated` | È stato seguito un `breadcrumb-item`. Completamento di `breadcrumb-item`. |
| `nac:focus:moved` | Il runtime ha spostato il fuoco (sezione 17). |
| `nac:state:changed` | Un valore di `data-nac-state` è cambiato su un elemento indirizzabile. |
| `nac:mode:requested` | È stato chiesto un cambio di modo definito dall'host. |
| `nac:authority:requested` | È stato chiesto un passo di autorità elevata (sezione 5.1.7). |
| `nac:authority:granted` | L'ambito è stato concesso. Un `high` concesso soddisfa `medium` e `low`; un `low` concesso non soddisfa nessuno dei due più alti. |
| `nac:authority:denied` | L'ambito è stato rifiutato. |
| `nac:authority:revoked` | Un ambito concesso prima è stato ritirato. Idempotente: revocare ciò che non è mai stato concesso non emette niente. |
| `nac:authority:expired` | Un ambito concesso ha raggiunto il suo limite di tempo. Questo arriva senza che nessuno faccia niente, quindi un agente che ha messo in cache una capacità deve ascoltarlo. |

<!-- u 695a818312d8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Ciclo di vita del runtime stesso**

<!-- u f1475a0bf694 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Nomi a due segmenti, ed è deliberato: non parlano di nessun elemento, quindi non c'è una famiglia in cui metterli.

<!-- u 4160e0283fee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:installed` | Il runtime si è installato sulla pagina. |
| `nac:v2_installed` | Il modulo di estensioni v2 si è installato. |
| `nac:registered` | È stato registrato un manifesto. |
| `nac:locale_changed` | La lingua attiva è cambiata (sezione 4.3). |
| `nac:role_registered` | Un host ha dichiarato un ruolo dell'ambito della pagina con `NAC.register_role()` (sezione 1.4). Da questo evento in avanti, quel ruolo risolve. |
| `nac:completion_event_declared` | Un host ha dichiarato quale evento conferma un ruolo canonico che non ne ha nessuno, con `NAC.declare_completion_event()` (sezione 1.4.1). Da questo evento in poi, `click()` su quel ruolo aspetta quello dichiarato. |
| `nac:source_changed` | La fonte di provenienza per le azioni sintetiche è cambiata (sezione 15.7). |
| `nac:fatal` | Il runtime ha raggiunto uno stato da cui non continuerà. |

<!-- u db0f499ca481 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Avvisi di risoluzione -- il protocollo che denuncia la pagina**

<!-- u 7b7e083164f8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Questi sono quelli da leggere accanto a una passata di conformità: ognuno è il runtime che dice di aver potuto rispondere, e che la risposta si è appoggiata su qualcosa che la pagina dovrebbe correggere.

<!-- u 5522a8d4e140 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:duplicate_warn` | Due elementi portavano lo stesso `data-nac-id`; è stato usato il primo nell'ordine del documento. |
| `nac:depth_warn` | La risoluzione ha attraversato più livelli di annidamento di quelli che il protocollo si aspetta. |
| `nac:disambiguation_requested` | Un nome ha corrisposto a più di un elemento e il runtime si è rifiutato di scegliere (sezione 5.4). |
| `nac:autoregister_orphan_warn` | Un elemento si è autoregistrato perché nessun manifesto lo ha reclamato. |
| `nac:adopt_failed` | Un elemento non è potuto essere adottato dentro un manifesto. |
| `nac:autoregister_role_underivable` | Nessun ruolo dichiarato ha potuto essere derivato per un elemento, quindi non ne è stato scritto alcuno (sezione 1). |
| `nac:i18n_skipped` | Un'etichetta non è stata tradotta perché mancava la sua voce di catalogo (sezione 4.3). |
| `nac:virtual_resolver_slow` | Un risolutore di superficie virtualizzata ha richiesto più del suo budget (sezione 15.12). |

<!-- u 5ae7feeef364 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Shadow DOM**

<!-- u eb81b979b6b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:shadow_blocked` | La risoluzione si è fermata a una radice shadow chiusa che non aveva offerto esposizione (sezione 5.1.6). |
| `nac:shadow_depth_exceeded` | L'annidamento shadow ha superato il limite configurato. |
| `nac:shadow_protocol_violation` | Una radice shadow ha esposto qualcosa che il protocollo non permette. |

<!-- u c2c2294dccbe | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Tra riquadri**

<!-- u c7872622fbe0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Sette eventi per una sola domanda: il documento di quel riquadro parla questo protocollo, e si può fidarsi di ciò che afferma (sezione 7).

<!-- u 1c49b1833dc8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | Cosa significa |
|-------|---------------|
| `nac:iframe_describe_received` | Un documento in riquadro ha risposto a una richiesta di descrizione. |
| `nac:iframe_handshake_timeout` | Un documento in riquadro non ha risposto in tempo. |
| `nac:iframe_version_mismatch` | Un documento in riquadro gira una versione diversa del protocollo. |
| `nac:iframe_untrusted` | È arrivato un messaggio da un'origine che non è nella lista di fiducia. |
| `nac:iframe_signature_missing` | È arrivata un'affermazione in riquadro senza firma dove una firma è richiesta. |
| `nac:iframe_signature_invalid` | È arrivata un'affermazione in riquadro con una firma che non ha verificato. |
| `nac:iframe_no_secret_at_nac3` | Una firma non è potuta essere verificata perché non c'era nessun segreto registrato. |

<!-- u 8c146906a8b5 | 66 7. Provenance | heading -->
## 7. Provenienza

<!-- u cda1f0fe1033 | 67 7.1 isTrusted | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 67 7.1 isTrusted | prose -->
`event.isTrusted` vale `true` per i clic avviati da una persona (mouse
vero, tasto vero, attivazione da uno screen reader) e `false` per i
clic sintetizzati (`element.click()`, il dispatchEvent di un MouseEvent
costruito a mano, l'automazione).

<!-- u a62b76a788d4 | 67 7.1 isTrusted | prose -->
NAC3 DEVE esporlo tramite `event.detail.is_trusted` dentro l'evento di
successo. Gli host che eseguono azioni sensibili per la sicurezza
(pagamento, cancellazione) POSSONO esigere `is_trusted === true` e
rifiutare i clic sintetici. La demo di riferimento
`example-v20-full.php` include una coppia di pulsanti
(`v20_panel.istrusted_real` e `v20_panel.istrusted_fake`) che dimostra
la distinzione.

<!-- u 99edfdf1816d | 68 7.2 HMAC-signed manifests | heading -->
### 7.2 Manifesti firmati con HMAC

<!-- u eaddcc19c68b | 68 7.2 HMAC-signed manifests | prose -->
Un manifesto PUÒ portare un blocco `provenance`:

<!-- u a1e273bf09d9 | 68 7.2 HMAC-signed manifests | prose -->
Il runtime calcola l'HMAC atteso su una serializzazione stabile del
manifesto (esclusa la firma stessa) e rifiuta i manifesti la cui firma
non corrisponde. Usato dai dispiegamenti multi-inquilino per impedire
che un inquilino falsifichi il manifesto di un altro.

<!-- u 42eadfcaf1d4 | 69 7.3 Threat model | heading -->
### 7.3 Modello di minaccia

<!-- u e7fda825444a | 69 7.3 Threat model | prose -->
Vedi `SECURITY.md` per il modello di minaccia completo. Versione
breve:

<!-- u e1934c89ce6b | 69 7.3 Threat model | prose -->
- NAC3 non autentica l'**utente**. Quello è il lavoro del tuo livello
  di autenticazione.
- NAC3 autentica il **manifesto** (HMAC).
- NAC3 distingue i clic reali da quelli sintetizzati (isTrusted), così
  un host può rifiutare i secondi per i verbi sensibili.
- NAC3 non protegge da un agente malevolo che gira con l'accesso
  dell'utente. Un agente così può fare tutto quello che può fare
  l'utente.

<!-- u 4f92477e8bbc | 70 8. Conformance levels | heading -->
## 8. Livelli di conformità

<!-- u f5b96249fe7b | 70 8. Conformance levels | prose -->
Un livello si scrive **NAC3 Conformance Level 1**, **2** oppure **3**.
Il nome di un livello non è il nome del protocollo: un validatore, un
rapporto o una dichiarazione di conformità DEVE citare un livello con
l'identificatore `nac3-conformance-level-<1|2|3>` pubblicato in
`api/latest/levels.json`, mai con un nome visualizzato. La sezione 8.1
registra i nomi che questi livelli portavano prima della 2.5.0.

<!-- u d73a01bfbec7 | 70 8. Conformance levels | prose -->
Una pagina è al **NAC3 Conformance Level 1** se:

<!-- u c1930925a457 | 70 8. Conformance levels | prose -->
- Ogni widget cliccabile che un agente dovrebbe poter manovrare porta
  `data-nac-id` e `data-nac-role`.
- Ogni elemento con `data-nac-role="action"` emette
  `nac:action:succeeded` dopo il suo effetto -- **tranne quando quell'
  effetto è una navigazione che scarica il documento**, dove non esiste
  un «dopo»: non resta nessuno a emettere l'evento né nessuno ad
  ascoltarlo. Un elemento così PUÒ emettere PRIMA di navigare, che è
  ciò che permette a un agente di attendere una conferma, e un
  validatore DEVE segnalare quelli che non lo fanno come naviganti e
  non come falliti. (Fino alla 2.6 questo punto non portava
  l'eccezione, così una pagina le cui azioni sono semplici link
  `<a href>` non poteva raggiungere il livello 1 per nulla -- 31 delle
  39 azioni della pagina iniziale di questo stesso progetto sono quei
  link. Il validatore di riferimento li separava già e rispondeva
  `unverified`; quello che mancava era la frase. Audit N-38, chiuso
  nella 2.7.0.)
- La pagina registra almeno un manifesto di plugin tramite
  `NAC.register()`.
- `NAC.click(id)` funziona per ogni id annunciato.

<!-- u 8fea90259550 | 70 8. Conformance levels | prose -->
Una pagina è al **NAC3 Conformance Level 2** se inoltre:

<!-- u 5e795ab46846 | 70 8. Conformance levels | prose -->
- Dichiara la propria superficie ESPLICITAMENTE nel manifest invece
  di lasciarla dedurre dal DOM, in una qualsiasi delle due forme
  pubblicate: `elements[]` con un `role` su ogni voce, che è la forma
  canonica della sezione 4, oppure gli array ereditati `tabs[]` /
  `fields[]` / `actions[]`. (Fino alla 2.6 questo punto nominava solo i
  tre array ereditati, così una pagina scritta come la sezione 4
  documenta falliva il livello 2 così come era redatto -- compresa la
  pagina iniziale di questo stesso progetto, i cui due manifest usano
  `elements[]`. Audit N-37, chiuso nella 2.7.0.)
- Fornisce `label_i18n` che copre tutte le 10 locale di NAC3 per ogni
  etichetta visibile all'utente.
- Implementa le primitive brownfield della v2.0: albero di ambito,
  cattura effimera, autoRegister.watch.
- Passa `NAC.validate_global({probe: false})` con zero riscontri di
  severità `error`.

<!-- u f9a2abaf6fbe | 70 8. Conformance levels | prose -->
Una pagina è al **NAC3 Conformance Level 3** se inoltre:

<!-- u 31ae71ba8c81 | 70 8. Conformance levels | prose -->
- Porta manifesti firmati con HMAC.
- Distingue `isTrusted` per i verbi sensibili per la sicurezza.
- Passa `NAC.validate_global({probe: true})` con zero riscontri.

<!-- u c76a5cbd0d90 | 70 8. Conformance levels | prose -->
La riga di comando del pacchetto NPM (`npx nac3 validate <url>`)
riporta il livello più alto che una pagina raggiunge. (Il pacchetto
pubblica i binari `nac3` e `nac`; entrambi portano alla stessa riga di
comando.)

<!-- u 45c18bc89776 | 71 8.1 Historical level names (v2.5) | heading -->
### 8.1 Nomi storici dei livelli (v2.5)

<!-- u e497f12e1675 | 71 8.1 Historical level names (v2.5) | prose -->
Prima della 2.5.0 i tre livelli si scrivevano `NAC-1`, `NAC-2` e
`NAC-3`. Quei nomi stanno a un trattino di distanza dal nome del
protocollo, `NAC3`, quindi "questa pagina è conforme a NAC-3" non si
poteva distinguere da "questa pagina implementa NAC3", e un agente a
cui si chiedeva di riportare un livello non aveva nessuna stringa senza
ambiguità da riportare.

<!-- u 4da6a2838062 | 71 8.1 Historical level names (v2.5) | prose -->
I nomi vecchi restano leggibili come alias storici:
`api/latest/levels.json` pubblica ciascuno come
`legacy_display_name` accanto al livello a cui apparteneva, così un
documento scritto prima della 2.5.0 si può ancora ricondurre a un
livello. NON sono normativi. Il testo nuovo, l'output dei validatori e
le dichiarazioni di conformità usano il numero del livello o
l'identificatore pubblicato.

<!-- u 25cf5f341851 | 72 9. Versioning | heading -->
## 9. Versionamento

<!-- u f434370102cd | 72 9. Versioning | prose -->
NAC3 segue semver:

<!-- u 21961e924493 | 72 9. Versioning | prose -->
- Salto **maggiore**: cambiamento incompatibile dell'API pubblica o dei
  formati di trasporto. Chi adotta modifica il codice.
- Salto **minore**: funzionalità nuove, compatibili con il passato. Il
  codice vecchio continua a funzionare.
- Salto di **patch**: correzioni di difetti, cambiamenti di sola
  documentazione.

<!-- u 354961fe88c7 | 72 9. Versioning | prose -->
Politica di deprecazione: una funzionalità marcata `@deprecated` nella
versione `X.Y.0` non viene rimossa prima di `(X+1).0.0`. Le note di
rilascio documentano esplicitamente ogni rimozione.

<!-- u 6040a078d2c9 | 72 9. Versioning | prose -->
La versione del pacchetto NPM rispecchia la versione della specifica:
`@nac3/runtime@X.Y.Z` implementa NAC3 vX.Y, con Z revisioni di patch
sopra. L'esempio è scritto con dei segnaposto di proposito: una
versione concreta in questa frase invecchia alla versione successiva, e
questo documento ha portato `2.1.3` molto dopo che il pacchetto era
andato avanti.

<!-- u db4793e191d0 | 73 9.1 Prereleases and dist-tags | heading -->
### 9.1 Prerelease e dist-tag

<!-- u c525c183f446 | 73 9.1 Prereleases and dist-tags | prose -->
Una versione con una coda di prerelease (`-alpha.N`, `-beta.N`,
`-rc.N`) **non** è una versione pubblicata di questa specifica. Esiste
perché un cambiamento possa essere esercitato prima di essere promesso.

<!-- u 06f01c7dd1c2 | 73 9.1 Prereleases and dist-tags | prose -->
- **`latest` punta sempre e soltanto a una versione stabile.** Un
  `npm install @nac3/runtime` senza tag DEVE risolvere a una versione
  senza coda di prerelease. Chi adotta e installa il valore
  predefinito non riceve mai una prerelease per sbaglio.
- **Le prerelease vengono pubblicate sotto il proprio dist-tag**
  (`alpha`, `beta`, `rc`). Aderirvi è esplicito: `npm install
  @nac3/runtime@alpha`.
- **Niente in una prerelease è una promessa.** Qualsiasi superficie
  introdotta in una di esse può cambiare o scomparire prima della
  versione stabile che la porta. Le garanzie di stabilità della sezione
  10 e le garanzie sui codici di riscontro della sezione 12 cominciano
  alla versione stabile.
- **Le prerelease non vengono mai ritirate** e mai rietichettate come
  `latest` in modo retroattivo. La traccia di quello che è stato
  pubblicato resta leggibile.

<!-- u 5ff3ab15b820 | 73 9.1 Prereleases and dist-tags | prose -->
La versione autoritativa del runtime di riferimento è la costante
`NAC.version` in `js/nac.js`, e viene pubblicata come dato:
`api/latest.json` porta un puntatore `stable` e uno `prerelease`
separati (uno dei due può valere `null`), e ogni artefatto pubblicato
porta il proprio campo `channel`. Un consumatore che esige un contratto
stabile legge un campo e rifiuta, senza nessuna stringa di versione da
analizzare e nessun tag di cui fidarsi.

<!-- u 5f55983494b3 | 74 10. Validators | heading -->
## 10. Validatori

<!-- u 2f3408ca1b03 | 75 10.1 Runtime: `NAC.validate_global()` | heading -->
### 10.1 Runtime: `NAC.validate_global()`

<!-- u ace4de89e478 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
Percorre il DOM vivo + i manifesti registrati e restituisce un
**oggetto di gruppi con nome**: un gruppo per condizione, ciascuno un
array di riscontri. Dalla 2.5.0 ogni riscontro di ogni gruppo porta
`code` e `severity`, così un'integrazione di CI può bloccare su un
codice senza analizzare un messaggio:

<!-- u b70bb1413747 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
I codici, la loro severità e cosa fare per ciascuno sono
pubblicati come dato in `api/latest/findings.json`, sotto
`global_buckets`. I codici di segnalazione sono stabili tra le
release di patch; codici nuovi solo negli scatti minori, e un codice
non viene mai riusato per un'altra condizione (sezione 12, promessa
4). Gli ultimi quattro sono arrivati nella 2.7.0 e vengono segnalati
solo quando si chiede al validatore di sondare.

<!-- u 192d0942f2ba | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**`gated` non è un cesto di segnalazioni.** Un elemento che dichiara
cosa lo apre sta rispettando il contratto, non rompendolo, quindi
`gated` resta fuori da `ok`, da `has_errors` e dalla soglia di "zero
segnalazioni" del livello di conformità 3 (sezione 8). Viene
segnalato perché un agente che legge un rapporto di validazione è
proprio chi ha bisogno di sapere che un id che vede richiede di
aprire prima un pannello.

<!-- u ffa48b4fd1d1 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**L'opzione `probe` (2.7.0).** `probe: false` è il valore predefinito
ed è tutto ciò che faceva la 2.5: confrontare i manifest registrati
con gli id presenti nel DOM, che è un confronto tra due elenchi.
`probe: true` chiede inoltre se ogni elemento dichiarato può essere
OPERATO, e a questa domanda rispondono i due nuovi gruppi:
`ambiguous` -- lo stesso id su più di un nodo, così `find()` lo
risolve per ordine del documento e riordinare il markup cambia ciò
che fa un agente -- e `unreachable` -- montato, ma dietro
`aria-hidden="true"`, dietro `inert`, o non visualizzato, che è
esattamente ciò che `NAC.click()` rifiuta con `NacError('hidden')`.
Sondare legge il DOM e lo stile calcolato; non clicca nulla e non
muta nulla. Fino alla 2.6 il runtime di riferimento dichiarava questa
funzione SENZA PARAMETRI e ignorava `probe` del tutto, così il
controllo di livello 3 della sezione 8 era quello di livello 2 con
una soglia più stretta invece dell'ispezione più profonda che la
frase suggerisce (audit N-35, chiuso nella 2.7.0).

<!-- u ab93934bfc7f | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Le versioni precedenti alla 2.5.0 non attaccavano nessun codice a
questi gruppi**, e questa sezione descriveva un array piatto di
riscontri che il runtime di riferimento non ha mai restituito (audit
N-14, N-34).

<!-- u 656369a32729 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Cambiamento di comportamento nella 2.5.0 (audit N-33).** Prima della
2.5.0 il raccoglitore dietro questo validatore leggeva soltanto i
gruppi legacy del manifesto (`actions`, `fields`, `tabs`, `kpis`,
`charts`, con chiave `nac_id`) e mai la forma canonica
`elements: [{ id }]` della sezione 4. Contro un manifesto scritto nel
modo documentato, quindi, riportava `total_ids: 0`, elencava ogni
elemento dichiarato come orfano, non riusciva a riportare né un
duplicato, né un id non montato, né una violazione di convenzione, e
rispondeva comunque `ok: true`. Dalla 2.5.0 in avanti vengono lette
entrambe le forme. Un host che bloccava la propria CI su `has_errors`
può vedere il primo fallimento dopo l'aggiornamento: quello è un vero
positivo che c'è sempre stato, non una regola nuova.

<!-- u 8cb460800177 | 76 10.2 CLI: `npx nac3 validate <target>` | heading -->
### 10.2 CLI: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Avvolge `validate_global` più un lint statico di coerenza fra HTML e
manifesto. Codici di uscita:

<!-- u 54affecdb5b9 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
- `0` -- nessun riscontro di severità >= alla soglia configurata.
- `1` -- ci sono riscontri.
- `2` -- la destinazione stessa non si è potuta caricare.

<!-- u 62c5dfe68407 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Utile in CI: `npx nac3 validate ./dist/index.html --severity=error`. Il
pacchetto espone la CLI sotto due nomi di binario, `nac3` e `nac`; usa
quello che non entra in conflitto con un altro strumento del tuo PATH.

<!-- u 01fa36c8d26c | 77 11. The system around NAC3 | heading -->
## 11. Il sistema intorno a NAC3

<!-- u 7ad464281bfd | 77 11. The system around NAC3 | prose -->
NAC3 è uno strato di contratto. Per trasformare una pagina conforme a
NAC3 in un'applicazione guidata dalla voce servono anche:

<!-- u 10116f319016 | 77 11. The system around NAC3 | prose -->
1. **Una fonte di riconoscimento vocale** (lo SpeechRecognition del
   browser, l'API di Whisper, ecc).
2. **Un intermediario LLM** che prende il testo dell'utente + lo
   scatto che `NAC.describe()` dà della pagina + un suggerimento di
   i18n ed emette azioni strutturate: `[{kind: 'click', nac_id: 'X'},
   {kind: 'fill', nac_id: 'Y', value: 'Z'}]`. Vedi
   `guides/LLM_WIRING.md`.
3. **Un client di chat** che tiene la conversazione e invia le azioni.
   Il riferimento è `js/nac-chat-client.js`.
4. **Una destinazione di sintesi vocale** per le risposte parlate (lo
   SpeechSynthesis del browser, ElevenLabs, ecc).

<!-- u 400f6554acb4 | 77 11. The system around NAC3 | prose -->
NAC3 standardizza soltanto la forma di ingresso e uscita del passo 2
(lo scatto di `NAC.describe()` + la forma delle azioni). I passi 1, 3 e
4 sono fuori dalla specifica; componi quello che preferisci.

<!-- u 8fdddb8efd47 | 78 11.1 A screenless assistant routes through the intermed | heading -->
### 11.1 Un assistente senza schermo passa per l'intermediario (v2.7)

<!-- u a1d3dbe29a30 | 78 11.1 A screenless assistant routes through the intermed | prose -->
Chi chiama senza schermo -- un IVR web, un assistente incorporato in un
dispositivo, un interprete vocale senza nessuna pagina aperta -- usa le
stesse quattro pezze. Cambiano esattamente due cose, e nessuna delle
due è un primitivo nuovo:

<!-- u 53c30ad543d7 | 78 11.1 A screenless assistant routes through the intermed | prose -->
1. **L'ingresso del passo 2 è il MANIFESTO.** Non c'è pagina da
   fotografare, quindi l'istantanea delle capacità è
   `NAC.describePlugin(slug)` più lo stato dichiarato letto con
   `NAC.read` -- non `NAC.describe()`. Le etichette, i suggerimenti, i
   parametri e le unità di 15.11 sono ciò che rende dicibile
   quell'istantanea, ed è per questo che esistono.
2. **Il dispacciatore usa `NAC.call` / `read` / `subscribe`** dove una
   pagina avrebbe usato `click` / `fill` / `tab`. Cambia il verbo; il
   contratto no.

<!-- u 039f62950e37 | 78 11.1 A screenless assistant routes through the intermed | prose -->
L'USCITA del passo 2 non cambia: la stessa forma di intenzione
strutturata. I passi 1 e 4 -- il riconoscitore e il sintetizzatore --
restano fuori da questa specifica, e questa sezione non li porta
dentro.

<!-- u 2c54f0c053b4 | 78 11.1 A screenless assistant routes through the intermed | prose -->
L'applicazione dall'altra parte deve stare nel profilo senza schermo
(sezione 19) perché la chiamata sia verificabile: senza documento e
senza canale di eventi non c'è nessuno che riceva la riga di
provenienza, e 19.4 rifiuta invece di agire senza testimone.

<!-- u 6e0906f8770c | 78 11.1 A screenless assistant routes through the intermed | prose -->
Riferimento: `demos/v27-headless-voice/voice-broker.mjs`, la cui
intestazione dice quale delle quattro pezze un dispiegamento sostituisce
e quale conserva. La decisione del proprietario D-26 (2026-11-25) ha
scritto questa porta; esisteva prima, senza documentazione.

<!-- u 9bd0d10006ac | 79 12. Stability guarantees | heading -->
## 12. Garanzie di stabilità

<!-- u d448e3d3251d | 79 12. Stability guarantees | prose -->
Quello che questa specifica promette:

<!-- u 299877632664 | 79 12. Stability guarantees | prose -->
1. L'insieme dei ruoli canonici della sezione 1 non si restringerà.
   POSSONO essere aggiunti ruoli nuovi nelle versioni minori.
2. La famiglia di eventi della sezione 6 non verrà rinominata.
   POSSONO essere aggiunti eventi nuovi nelle versioni minori.
3. I verbi di `NAC.click`, `NAC.fill`, ecc., non cambieranno forma
   nelle versioni minori. POSSONO comparire campi facoltativi nuovi in
   `opts`.
4. I codici di riscontro di `validate_global` non verranno riutilizzati
   per condizioni diverse fra una versione minore e l'altra. Dalla
   2.5.0 ogni gruppo di quel validatore porta un codice, e tutti sono
   pubblicati con la loro severità in `api/latest/findings.json`:
   confronta due versioni pubblicate e un codice riutilizzato è
   visibile senza leggere nemmeno un sorgente.

<!-- u 7401ca7e951e | 79 12. Stability guarantees | prose -->
Quello che questa specifica NON promette:

<!-- u 0f44826d96f1 | 79 12. Stability guarantees | prose -->
1. La formulazione esatta dei messaggi di errore (sono stringhe del
   catalogo i18n; le localizzazioni possono spostarsi).
2. La strategia DOM per trovare gli elementi (`querySelector` oggi;
   più avanti può diventare un indice più veloce).
3. La disposizione interna della cache dei manifesti. Tratta i
   manifesti come di sola scrittura dal lato host, e di sola lettura
   dal lato agente.

<!-- u a6934dd2b815 | 80 13. Open questions | heading -->
## 13. Domande aperte

<!-- u f9ce60b69c5c | 80 13. Open questions | prose -->
Vengono tracciate **qui**, in questa sezione. Una revisione precedente
intitolava questo "Domande aperte (tracciate separatamente)" e non
diceva mai dove fosse quel "separatamente"; non c'era nessun altro
registro. Una domanda che arriva a una decisione esce dalla tabella
qui sotto ed entra nella sezione che riguarda. Una domanda che diventa
una proposta concreta riceve un RFC, e quelli sono indicizzati in
[`rfcs/README.md`](rfcs/README.md), con il processo in
[`CONTRIBUTING.md`](CONTRIBUTING.md).

<!-- u dcb4765e57ff | 80 13. Open questions | prose -->
Ogni riga porta la versione in cui è stata valutata l'ultima volta,
così chi legge distingue una domanda viva da una abbandonata.
**Nessuna riga porta una versione obiettivo**: una promessa con una
data che supera la sua data è peggio di una senza data, che è
l'errore che la sezione 5 commetteva su `payload_schema`.

<!-- u 7ba7f85b6358 | 80 13. Open questions | prose -->
| Domanda | Stato | Ultima valutazione | Come sta |
|----------|-------|---------------|-----------------|
| `data-nac-role="navigation"` dovrebbe mai risolvere a una scheda? | **DECISO: no** | v2.5 | Deciso nella 2.2.0 e imposto da allora: un id con prefisso `tab.` e ruolo `navigation` solleva `tab_id_manifest_role_drift`, e con `STRICT_VALIDATION` (predefinito `true` dalla 2.3.0) `NAC.register` solleva. `tab_by_label` risolve le schede soltanto da `m.tabs[]` ed `elements[role=='tab']`. `navigation` è una regione di riferimento, mai un pannello commutabile. Vedi le sezioni 1 e 10. |
| `NAC.click()` dovrebbe accettare id relativi (per esempio `'./save'`)? | **APERTA, non implementata** | v2.5 | Il risolutore fa corrispondere `data-nac-id` in modo esatto e delimita per plugin: quello attivo, o quello di `opts.plugin`. Quella delimitazione copre già il caso che la domanda chiedeva (`NAC.click('save', {plugin:'invoice'})`), quindi la pressione per una sintassi relativa è bassa e niente è in corso. Deciderla vorrebbe dire aggiungere una grammatica di percorsi alla sezione 2, dove gli id sono dichiarati opachi per il runtime. |
| I manifesti dovrebbero supportare ereditarietà / estensione fra plugin (un manifesto di base esteso da un inquilino)? | **APERTA, candidata per la prossima maggiore** | v2.5 | Non implementata. **Non va confusa con la sezione 15**, il "contratto di estensione di plugin": quello è stato pubblicato nella v2.5 ed è un meccanismo di instradamento verso il backend (`registerPlugin` / `call` / `read` / `subscribe`), non ereditarietà di manifesti. La domanda qui riguarda un manifesto che deriva da un altro, cosa che tocca le regole di unicità degli id della sezione 2 ed è il motivo per cui resta riservata a una maggiore. |
| L'imposizione di `payload_schema` dovrebbe essere formalizzata e attivata? | **DECISO: no -- resta informativo** | v2.7.0 | Deciso nella 2.7.0 (D-15), dopo tre release da aperta e senza data. Tre ragioni, per peso. (1) Un agente non può distinguere un host che valida da uno che non valida, quindi uno schema che ALCUNI runtime impongono è peggio di uno che nessuno impone: l'agente deve validare prima di inviare in entrambi i casi, che è ciò che la sezione 5 gli dice già. (2) Attivare l'imposizione renderebbe candidato al rifiuto, all'aggiornamento, ogni manifest già in campo: il campo è stato accettato e mai verificato dalla 2.3, quindi lo schema di nessuno ha mai dovuto essere giusto. (3) La grammatica è un sottoinsieme con la forma di JSON-Schema proprio perché un runtime non debba portarsi un validatore; formalizzarla disfa questo. Un host che vuole validare il payload lo fa nel suo ascoltatore di `nac:action:requested`, dove ha anche il contesto applicativo che lo schema non ha. |
| I riscontri di `validate_global()` dovrebbero portare un codice dal catalogo pubblicato? | **DECISO: sì, pubblicato nella 2.5.0** | v2.5 | Ogni voce di ogni gruppo porta `code` + `severity`, quindi la promessa 4 della sezione 12 ora copre un insieme reale invece di uno vuoto. I cinque codici sono pubblicati sotto `global_buckets` in `api/latest/findings.json`, e il generatore li LEGGE da un caso di prova che provoca ogni gruppo, invece di scriverli a mano: la versione precedente scriveva `code: null` per un gruppo che portava un codice dalla 2.5.0 e pubblicava entrambe le affermazioni nello stesso file. Costruire quel caso di prova è anche ciò che ha trovato l'audit N-33: il validatore non riusciva a vedere un manifesto scritto nella forma canonica. Vedi 10.1. |

<!-- u 1ba12333695c | 81 13.5 Governance | heading -->
## 13.5 Governance

<!-- u 091136995f4a | 81 13.5 Governance | prose -->
Oggi NAC3 è curato da Yujin. La specifica, la documentazione e il
runtime di riferimento sono pubblicati tutti sotto Apache-2.0. (Il
runtime era etichettato MIT nell'era dei due repository, prima della
2.5; è stato armonizzato ad Apache-2.0 su tutti gli artefatti di NAC3
nel consolidamento del 2026-05-23. Vedi `LICENSE` e
`runtime/LICENSE`.) Yujin si impegna a spostare NAC3 presso una
fondazione neutrale (un gruppo comunitario del W3C, la Linux
Foundation, o un organismo industriale equivalente) se e quando
l'adozione giustificherà una governance neutrale. Fino ad allora, i
cambiamenti della specifica seguono il processo RFC documentato in
`CONTRIBUTING.md`, con un periodo di commento pubblico di almeno 14
giorni per qualsiasi cambiamento che tocchi l'API pubblica o i formati
di trasporto.

<!-- u fd9fc738b52c | 81 13.5 Governance | prose -->
Per chi adotta: la licenza uniforme Apache-2.0 garantisce che la
specifica e il runtime sopravvivano a qualsiasi cambiamento nella
situazione societaria di Yujin. Puoi biforcare l'uno o l'altro, far
girare l'uno o l'altro e pubblicare l'uno o l'altro, oggi e dopo che
non ci saremo più. Questo documento registra l'impegno perché la strada
verso quella sopravvivenza sia esplicita, non implicita.

<!-- u 4d62e1227df1 | 82 14. Reference implementation | heading -->
## 14. Implementazione di riferimento

<!-- u 52d4fad55b7e | 82 14. Reference implementation | prose -->
L'implementazione canonica è il runtime di riferimento distribuito come
il pacchetto NPM `@nac3/runtime`. La fonte normativa della versione è
la costante `NAC.version` del runtime stesso, pubblicata come dato in
`api/latest.json` (vedi la sezione 9.1). Questa sezione
deliberatamente non ripete un numero di versione: portava
`2.5.0-alpha.5` quando il pacchetto era già andato avanti, che è la
stessa classe di difetto degli esempi vecchi rimossi dalle sezioni
5 e 9. Pubblica:

<!-- u 65f8174ff33b | 82 14. Reference implementation | prose -->
- `js/nac.js` -- il runtime centrale: l'API pubblica imperativa + di
  introspezione della sezione 5 (click/fill/select/tab,
  click_by_verb/tab_by_label, invoke/utter, edit_field,
  setCapabilities, syncPlugin, request_authority/confirm_action,
  registerPlugin/call/read/subscribe, narrate/context/tree,
  expect/diff, describe, validate_global, ...). Pubblicato come
  l'ingresso `main`/`module`/`browser` del pacchetto
  (`dist/nac.mjs`).
- `js/nac-v2-extensions.js` -- le primitive brownfield + di tabella di
  dati che si attaccano allo stesso `window.NAC` dopo il caricamento
  del nucleo: albero di ambito, autoRegister, cattura effimera, HMAC,
  attestazione di isTrusted, catalogo i18n (`t`/`locale`), e tutta la
  famiglia `registerDataTable` / `dt_*` delle tabelle di dati (sezione
  5.3). Pubblicato come `@nac3/runtime/extensions`
  (`dist/nac-v2-extensions.mjs`). Il runtime centrale NON porta la
  superficie `dt_*`; carica questo modulo per averla.
- `js/nac-chat-client.js` -- un client di chat di riferimento che
  collega voce + LLM + dispatcher. Pubblicato come
  `@nac3/runtime/chat-client`.

<!-- u 3267a25cd9bb | 82 14. Reference implementation | prose -->
Il pacchetto espone anche una CLI sotto i nomi di binario `nac3` e
`nac` (`dist/cli.js`, sezione 10.2).

<!-- u ada8333c036b | 82 14. Reference implementation | prose -->
Altre implementazioni sono benvenute (Python per esecutori di
automazione nativi, Rust per agenti embedded, ecc). L'autorità è la
specifica, non il codice JS.

<!-- u 7f5696ea67d1 | 83 15. Plugin extension contract -- canvas + API surfaces  | heading -->
## 15. Contratto di estensione plugin -- superfici canvas + API (v2.5, esteso nella v2.6 e nella v2.7)

<!-- u 7d116da9b14a | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Le sezioni 1-14 presuppongono che la superficie rilevante per l'agente
sia il **DOM**. Ogni elemento indirizzabile ha un attributo
`data-nac-id`, ogni verbo parte attraverso `el.click()`, ogni lettura
di stato viene da `el.getAttribute(...)`. Questo funziona per le
applicazioni la cui cornice E il cui contenuto vivono in nodi del DOM.

<!-- u 0551bce3d392 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Non funziona per le applicazioni in cui parte della superficie è un
**canvas** (LibreOffice / Collabora Online, Figma, Excalidraw, Miro,
qualsiasi editor WebGL fatto in casa). La cornice può restare DOM
(barre degli strumenti, finestre di dialogo), ma i comandi spesso
devono passare per l'API pubblica dell'applicazione stessa
(postMessage, SDK dei plugin, ponte di scripting), e lo stato può non
essere leggibile dal DOM per niente.

<!-- u 72264fb0f469 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
La v2.5 aggiunge un piccolo insieme di primitive che permettono a un
plugin NAC3 di dichiarare il proprio contratto di instradamento verso
superfici del genere. Il runtime resta agnostico rispetto a qualsiasi
applicazione specifica: impara a parlare con una soltanto leggendo il
manifesto del plugin.

<!-- u a0c38306ba57 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
La v2.6 non aggiunge alcun modo nuovo di RAGGIUNGERE un'applicazione: i
backend di 15.4 coprono già quelli che esistono. Quello che aggiunge è
la metà che mancava perché un plugin viva in un repository proprio --
come un agente TROVA un plugin che non ha registrato lui (15.10) e
CAPISCE che cosa prendono i suoi verbi (15.11), una sorgente di eventi
reale che non è postMessage (`emitter-listen`, 15.4), le due portate
che mancavano a `sdk-call` (un oggetto di API fuori da `window`, e
argomenti posizionali), una regola di fallimento chiuso per un
osservatore che non ha niente da osservare, e uno spazio di codici
dichiarato per gli errori propri di un plugin (15.9). Un manifesto
scritto contro la v2.5 non ha bisogno di modifiche.

<!-- u eb9b5da3f8a1 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Nemmeno la v2.7 aggiunge una primitiva, né un campo di manifest. Quello
che aggiunge è 15.12: QUALE superficie entra da quale delle tre porte,
e perché -- così che un adottante che arriva con una griglia
virtualizzata, una mappa, un lettore, un PDF incorporato o una scena 3D
trovi il proprio caso nominato invece di dedurlo dal silenzio. Nulla di
ciò che fa un manifest v2.5 o v2.6 cambia.

<!-- u 6d9a90384f28 | 84 15.1 Why a new primitive set | heading -->
### 15.1 Perché un nuovo insieme di primitive

<!-- u a7e9cf90c978 | 84 15.1 Why a new primitive set | prose -->
Il `NAC.click(id)` che conosce solo il DOM non può:

<!-- u 38b34f7795c3 | 84 15.1 Why a new primitive set | prose -->
- Mandare un postMessage `Send_UNO_Command` a un iframe di Collabora
  in sandbox.
- Chiamare `figma.currentPage.selection = [...]` dentro la sandbox dei
  plugin di Figma.
- Invocare `excalidrawAPI.setElements(...)` su una ref di React.
- Leggere se Grassetto è attivo sulla selezione corrente di Collabora
  (la barra degli strumenti lo riflette; il canvas lo nasconde).

<!-- u 7495e48dfe8c | 84 15.1 Why a new primitive set | prose -->
La soluzione **non** è estendere `NAC.click` con euristiche di
individuazione del backend. La soluzione è aggiungere un verbo
esplicito e agnostico che prenda uno slug di plugin e un percorso di
verbo, e che lasci al manifesto del plugin dichiarare come quel verbo
viene instradato.

<!-- u d450f22a1934 | 85 15.2 The primitives | heading -->
### 15.2 Le primitive

<!-- u 2eeaa810cab5 | 85 15.2 The primitives | prose -->
- `registerPlugin(slug, manifest)` registra un plugin v2.5. Uno stesso
  `slug` PUÒ comparire sia nel registro dei manifesti del DOM (sezione
  5) sia nel registro delle estensioni v2.5; i due coesistono. Le
  chiamate v2.5 risolvono soltanto attraverso il registro v2.5.
- `call` invoca un verbo dichiarato. L'instradamento lo sceglie il
  manifesto, non l'agente. Si risolve con quello che il backend ha
  restituito (spesso `undefined` / `{ok: true}`); rifiuta con
  `NacError` se il verbo è sconosciuto, se il backend fallisce, o se la
  forma della risposta non è valida.
- `read` restituisce un valore di stato dichiarato. Il runtime percorre
  la catena di ripieghi dello stato nell'ordine dichiarato e
  restituisce la prima fonte che si risolve; rifiuta soltanto quando
  tutte le fonti della catena hanno fallito.
- `subscribe` attacca un ascoltatore a un evento dichiarato.
  Restituisce un identificatore che chi chiama passa a `unsubscribe`
  per fare pulizia. Gli eventi POSSONO essere sostenuti da una vera
  fonte di eventi a monte oppure sintetizzati con interrogazione
  periodica / MutationObserver -- il manifesto dichiara quale.

<!-- u 7772ddc10dc0 | 85 15.2 The primitives | prose -->
- `plugins()` restituisce un descrittore per ogni plugin v2.5
  registrato, ordinati per slug; `describePlugin(slug)` ne restituisce
  uno. Entrambe sono di sola lettura: il descrittore è una COPIA, così
  chi chiama non può raggiungere il registro vivo attraverso di esso
  (sez. 15.10).
- `registerApiHandle(name, obj)` pubblica un oggetto di API sotto un
  nome che un manifesto può referenziare con `handle`. L'oggetto in sé
  non entra mai nel manifesto -- i manifesti restano JSON puro.

<!-- u 067147ad40b2 | 85 15.2 The primitives | prose -->
- `profile(slug)` risponde se un plugin registrato ha bisogno di un
  documento, MISURATO dai suoi binding e non da ciò che ha dichiarato
  (sez 19.1). `setEventSink(fn)` installa l'unico canale che non è il
  DOM, così la famiglia `nac:plugin:*` sopravvive dove nessun documento
  esiste; `provenanceStatus()` riferisce quali canali sono vivi e conta
  ogni riga che non è arrivata a nessuno (sez 19.4). Tutte e quattro
  sono SINCRONE: leggono o scrivono stato locale e non raggiungono
  nessuna superficie.

<!-- u 044a0193b3ae | 85 15.2 The primitives | prose -->
`call` e `read` raggiungono una superficie e per questo sono
asincroni (restituiscono una Promise). `subscribe` è **sincrono**:
valida il plugin, il percorso dell'evento e il backend, attacca il
listener e restituisce l'handle, tutto prima di ritornare -- quindi
segnala il fallimento LANCIANDO un `NacError`, non rifiutando.
`unsubscribe`, `plugins`, `describePlugin` e il registro degli handle
toccano solo stato locale e sono sincroni anche loro; `unsubscribe` è
inoltre idempotente.

<!-- u 252dad493731 | 85 15.2 The primitives | prose -->
Che `subscribe` sia sincrono vale la pena dirlo di petto, perché
questo documento diceva il contrario fino alla v2.7 mentre la firma,
tre paragrafi più su, dichiarava la verità. Un consumatore che credesse
alla prosa scriverebbe `await NAC.subscribe(...)` ---che funziona, dato
che attendere qualcosa che non è una Promise è gratis--- e poi lo
proteggerebbe con `.catch()`, che non funziona: l'eccezione sfugge
senza essere catturata e la pagina perde proprio l'errore che questo
protocollo si è preso la briga di nominarle.

<!-- u 3a61a03890f1 | 86 15.3 Plugin manifest shape | heading -->
### 15.3 Forma del manifesto di plugin

<!-- u 5420f520d0d4 | 86 15.3 Plugin manifest shape | prose -->
I manifesti sono JSON puro (nessun callback JS). Forge, Sumi e
qualsiasi strumento futuro li generano come dato; il runtime
interpreta i nomi dei backend a partire da un vocabolario fisso.

<!-- u c81d6471a0ab | 86 15.3 Plugin manifest shape | prose -->
I verbi e gli eventi hanno **esattamente un** legame. Lo stato ha un
**array ordinato** di legami: il runtime percorre la catena in ordine e
restituisce la prima fonte che si è risolta con successo.

<!-- u 1d9c40764bd2 | 86 15.3 Plugin manifest shape | prose -->
Anche `headless` (v2.7) è opzionale, e dichiararlo è l'UNICO modo di
entrare nel profilo della sezione 19 -- non viene mai dedotto. Quando è
dichiarato, ogni binding viene verificato contro il profilo al momento
della registrazione (19.1); quando è assente, il manifesto si comporta
esattamente come in 2.5 e 2.6.

<!-- u 7144328b4a20 | 86 15.3 Plugin manifest shape | prose -->
Ogni campo marcato `v2.6` è OPZIONALE: un manifesto scritto contro la
v2.5 resta valido senza modifiche. Quello che non è opzionale è essere
ben formato QUANDO è dichiarato -- una `label` che non è una stringa, o
una voce di `params` di un tipo fuori dal vocabolario qui sopra, viene
rifiutata al momento della registrazione con `invalid` (sez. 15.11).

<!-- u 673180462720 | 87 15.4 Backend vocabulary | heading -->
### 15.4 Vocabolario dei backend

<!-- u 0adb57d301bd | 87 15.4 Backend vocabulary | prose -->
| Tipo | Usato per | Campi obbligatori |
|------|----------|-----------------|
| `postmessage` | Verbo: inviare un messaggio a un iframe tramite `postMessage`. | `target` (selettore CSS dell'iframe a cui inviare), `message` (la stringa MessageId), `values` (oggetto letterale interpolato con gli argomenti), `values_from_args` (array facoltativo di chiavi di argomento inoltrate così come sono) |
| `postmessage-listen` | Evento: ascoltare un `MessageId` entrante preciso su `window.message`. | `source` (selettore CSS dell'iframe con cui filtrare l'origine; se omesso, si accetta qualsiasi origine), `message` (il MessageId da far corrispondere), `extract` (il DSL di estrazione sui dati del messaggio) |
| `sdk-call` | Verbo o stato: chiamare o leggere una funzione / proprietà JS esposta su `window` o su un handle di API registrato (un plugin di Figma, l'API di Excalidraw, un'istanza di mappa). | `path` (percorso puntato, per esempio `figma.currentPage.selection`), `mode` (`assign` per fissare il percorso al valore degli argomenti, `invoke` per chiamarlo come funzione, `read` per restituire il valore che si trova nel percorso) e, dalla v2.6: `handle` (opzionale -- il nome di un oggetto registrato con `NAC.registerApiHandle`; il `path` viene percorso contro QUELL'oggetto invece che contro quello globale, ed è così che si raggiunge un'API che non atterra mai su `window`), `args_order` (opzionale -- un array di nomi di argomento che compita la lista degli argomenti POSIZIONALI, così che una firma come `map.setView(center, zoom)` diventi esprimibile; senza di esso l'oggetto degli argomenti viaggia come un unico argomento, che è quello che fa ogni manifesto della v2.5) |
| `script-bridge` | Verbo o stato: invocare il ponte di scripting di un'applicazione (il `CallPythonScript` di Collabora, il ponte UNO di LibreOffice, Google Apps Script). | `bridge` (un identificatore proprio del backend, come `collabora.python`), `script` (identificatore dello script), `function` (nome della funzione da eseguire), `args` (oggetto letterale interpolato con gli argomenti della chiamata), `response_match` (per lo stato: il MessageId di risposta da attendere), `timeout_ms` (facoltativo, 5000 per impostazione predefinita) |
| `dom-mirror` | Stato: leggere da un elemento del DOM il cui attributo / classe / testo rispecchia uno stato interno del canvas (per esempio un pulsante della barra degli strumenti evidenziato quando la sua formattazione è attiva sulla selezione corrente). | `selector` (selettore CSS da interrogare), `extract` (il DSL di estrazione, vedi 15.5) |
| `same-origin-window` | Stato: leggere da `iframe.contentWindow.<path>` quando l'iframe è della stessa origine. Il runtime individua l'origine incrociata e passa al ripiego successivo. | `target` (selettore CSS dell'iframe), `path` (percorso con punti dentro `contentWindow`) |
| `synthetic-mutation` | Evento: sintetizzare un evento osservando le mutazioni del DOM su una o più sorgenti di stato e riemettendo quando il valore osservato cambia. | `observe` (array di percorsi di stato da sorvegliare; il runtime chiama `read` su ciascuno e li confronta fra le mutazioni), `throttle_ms` (opzionale, 100 di default), `root` (opzionale, v2.6 -- un selettore CSS di un contenitore da osservare al posto dei nodi specchio stessi; vedi la regola di fallimento chiuso qui sotto) |
| `synthetic-poll` | Evento: sintetizzare un evento interrogando periodicamente le fonti di stato. | `observe` (array di percorsi di stato), `interval_ms` (250 per impostazione predefinita) |
| `emitter-listen` | Evento (v2.6): ascoltare una sorgente di eventi REALE che non è postMessage -- un emettitore di eventi JS esposto da una libreria (`map.on('moveend')`, `video.addEventListener('timeupdate')`, il `pagechanging` di pdf.js, l'`onresult` di un riconoscitore). | `event` (obbligatorio -- il nome dell'evento della libreria), `handle` (opzionale -- un handle di API registrato su cui ascoltare), `path` (opzionale -- percorso puntato fino all'emettitore; risolto contro l'handle quando ne è dichiarato uno, contro l'oggetto globale altrimenti; ometterlo significa che l'handle stesso è l'emettitore), `method` / `off_method` (opzionale -- i nomi dei metodi di sottoscrizione / cancellazione; quando sono omessi il runtime rileva `on`/`off`, `addEventListener`/`removeEventListener` oppure `addListener`/`removeListener`, in quest'ordine), `extract` (DSL di estrazione opzionale sul carico che la libreria consegna all'ascoltatore), `observe` (array opzionale di percorsi di stato: invece del carico grezzo, il runtime rilegge quegli stati nel momento dell'evento e il callback riceve quell'istantanea -- la forma utile per una superficie continua, dove l'evento dice "si è mosso" e lo stato dice verso dove) |

<!-- u c1e508051c97 | 87 15.4 Backend vocabulary | prose -->
Ogni backend DEVE essere implementato dal runtime come un dispatcher
autonomo (`dispatch(binding, args, context) -> Promise<value>`).
Aggiungere un tipo di backend nuovo alla specifica richiede di alzare
la versione della specifica; i runtime che ignorano i backend
sconosciuti DEVONO rifiutare i manifesti che li dichiarano (nessun
salto silenzioso).
`emitter-listen` è il motivo per cui questo documento è 2.6 e non
2.5.3.

<!-- u 0c57ed7d9d5d | 87 15.4 Backend vocabulary | prose -->
**Regola di fallimento chiuso per un osservatore che non ha niente da
osservare (v2.6).** `synthetic-mutation` risolve ogni percorso di stato
osservato all'elemento del DOM che seleziona il suo binding
`dom-mirror` primario. Quando un selettore non corrisponde a nessun
elemento, `subscribe` DEVE rifiutare con `backend_target_missing`
---lanciando, perché è sincrono (15.2)--- nominando i percorsi di stato
e i selettori che non hanno risolto. NON DEVE restituire un handle: una
sottoscrizione che non osserva niente risolve con successo e poi non
scatta mai, che è precisamente il danno silenzioso che questo
protocollo esiste per rimuovere ---e fino alla 2.5.2 è quello che
faceva il runtime di riferimento.

<!-- u dd34fa1bbdf2 | 87 15.4 Backend vocabulary | prose -->
Un manifesto il cui nodo osservato compare e scompare legittimamente --
la riga di una griglia virtualizzata, che esiste solo mentre è scorsa
dentro la vista -- dichiara `root`: un contenitore che SOPRAVVIVE al
nodo. Il runtime osserva allora quel contenitore con `subtree: true` e
risolve di nuovo i selettori a ogni mutazione, così che una
sottoscrizione presa mentre il nodo era assente scatta quando il nodo
si monta. `root` stesso deve risolvere, per la stessa ragione. Quando
una sottoscrizione parte senza niente di leggibile e lo stato osservato
diventa leggibile più tardi, quella transizione è essa stessa
un'emissione: il passaggio da sconosciuto a conosciuto è il cambiamento
che chi chiama sta aspettando. Finché uno stato osservato non è
leggibile non viene emesso nessun evento, perciò un manifesto per cui
l'ASSENZA è significativa la dichiara come dato -- un estrattore
`present`, oppure un binding di riserva nella catena.

<!-- u 269f89fd3507 | 88 15.5 Extractor mini-DSL | heading -->
### 15.5 Mini-DSL di estrazione

<!-- u d4919abaffe4 | 88 15.5 Extractor mini-DSL | prose -->
I backend di stato e il backend di evento `postmessage-listen` hanno
spesso bisogno di estrarre un campo da un oggetto più grande. Il
runtime porta un minuscolo DSL dichiarativo perché i manifesti restino
soltanto JSON:

<!-- u edfb3ecdcba7 | 88 15.5 Extractor mini-DSL | prose -->
| Sintassi | Significato | Esempio di ingresso -> uscita |
|--------|---------|-------------------------|
| `field.path.to.value` | Percorso con punti. | `{a:{b:1}}` con `a.b` -> `1` |
| `attribute:NAME` | Solo DOM: leggere `el.getAttribute(NAME)`. | `<i data-x="hi">` con `attribute:data-x` -> `'hi'` |
| `text` | Solo DOM: leggere `el.textContent`. | `<span>hi</span>` con `text` -> `'hi'` |
| `classList.contains:CLASS` | Solo DOM: `el.classList.contains(CLASS)` -> booleano. | `<button class="active">` con `classList.contains:active` -> `true` |
| `value` | Solo DOM: leggere `el.value`. | `<input value="x">` con `value` -> `'x'` |
| `present` | Solo DOM: restituisce `true` se il selettore ha risolto un elemento, `false` altrimenti. | il selettore ha corrisposto -> `true` |

<!-- u c21d2cceb93f | 88 15.5 Extractor mini-DSL | prose -->
Nella v2.5 la composizione non è supportata; un estrattore è
esattamente una delle righe qui sopra. Un manifesto che ha bisogno di
una trasformazione complessa dichiara invece un `script-bridge`.

<!-- u 8eaa22faba63 | 89 15.6 Fallback chain semantics for `state` | heading -->
### 15.6 Semantica della catena di ripieghi per `state`

<!-- u c1e30df97123 | 89 15.6 Fallback chain semantics for `state` | prose -->
`state[path]` è un array di legami. `NAC.read(plugin, path)` percorre
l'array in ordine. Per ogni legame:

<!-- u 9b9d10966d70 | 89 15.6 Fallback chain semantics for `state` | prose -->
1. Il runtime invoca il dispatcher del backend.
2. Se il dispatcher si risolve con un valore (compresi `false`, `0` e
   la stringa vuota, ma NON `undefined`), `read` restituisce quel
   valore.
3. Se il dispatcher rifiuta, oppure si risolve con `undefined`, il
   runtime passa al legame successivo dell'array.
4. Se nessun legame ha prodotto un valore, `read` rifiuta con
   `NacError('state_unreadable', ...)`, il cui
   `err.attempts: [...]` porta una voce per ogni backend tentato, con
   `{backend, reason}`.

<!-- u 68f0476ca245 | 89 15.6 Fallback chain semantics for `state` | prose -->
Motivazione: la catena codifica l'ordine di preferenza di chi ha
scritto il manifesto. La fonte più rapida, più economica e più fresca
viene dichiarata per prima; i ripieghi degradano con eleganza. Il
runtime non sceglie mai in silenzio una fonte peggiore per prima.

<!-- u ffedb5b06a01 | 90 15.7 Provenance for synthetic actions | heading -->
### 15.7 Provenienza delle azioni sintetiche

<!-- u bc6190f2e478 | 90 15.7 Provenance for synthetic actions | prose -->
Ogni invio di `NAC.call` emette un evento `nac:plugin:invoked` su
`document` dopo che il backend ha restituito. Il carico del dettaglio:

<!-- u b527bd4cadd8 | 90 15.7 Provenance for synthetic actions | prose -->
Stessa forma per `nac:plugin:read` (dopo un `read`) e per
`nac:plugin:event` (la riemissione di un evento sintetizzato). `source`
vale `'agent'` per impostazione predefinita; gli host che avvolgono il
runtime in un'interfaccia utente POSSONO cambiarlo con il meccanismo
che già esiste, `NAC.set_source(...)` (sezione 7).

<!-- u 07f550e23dcf | 91 15.8 Worked example -- Collabora Writer | heading -->
### 15.8 Esempio svolto -- Collabora Writer

<!-- u cae1093b9441 | 91 15.8 Worked example -- Collabora Writer | prose -->
L'agente chiama `NAC.call('collabora.writer', 'uno.Bold')`; il runtime
instrada attraverso il backend `postmessage` e invia
`Send_UNO_Command` all'iframe. Per confermare che l'effetto è avvenuto
(vedi la sezione 17), l'agente chiama
`await NAC.read('collabora.writer', 'selection.isBold')`; il runtime
prova prima lo specchio della barra degli strumenti (veloce, gratis) e
ripiega sul ponte di script Python se lo specchio non è disponibile.
L'agente non sa mai e non gli interessa mai quale fonte ha risposto.

<!-- u 35fc88c5f8c4 | 92 15.9 Errors | heading -->
### 15.9 Errori

<!-- u 850b72f10944 | 92 15.9 Errors | prose -->
`NAC.call` e `NAC.read` rifiutano, e `subscribe` lancia (15.2), con un
`NacError` il cui `code` è uno di:

<!-- u 4e985b2669c3 | 92 15.9 Errors | prose -->
- `plugin_not_registered` -- lo slug non ha manifesto v2.5.
- `verb_not_declared` -- il percorso del verbo non è nel manifesto.
- `state_not_declared` -- il percorso dello stato non è nel manifesto.
- `event_not_declared` -- il percorso dell'evento non è nel manifesto.
- `backend_unknown` -- il manifesto dichiara un backend che il runtime
  non implementa. Il manifesto DEVE essere rifiutato al momento della
  registrazione; questo errore emerge solo se un runtime accetta un
  formato di manifesto futuro che poi non riesce a instradare.
- `backend_target_missing` -- la destinazione del backend (iframe,
  percorso JS, selettore DOM) non si trova.
- `cross_origin_blocked` -- si è tentato un `same-origin-window`
  contro un iframe di origine incrociata.
- `state_unreadable` -- tutti i legami di una catena di stato hanno
  fallito; vedi 15.6.
- `timeout` -- un backend non ha risposto entro il suo `timeout_ms`
  dichiarato. Il valore predefinito è **5000 per i verbi e 5000 per
  le letture di stato**, e un binding imposta il proprio con
  `timeout_ms`. Fino alla 2.6 questa riga pubblicava «1000 per le
  letture di stato», che nessuna release ha mai implementato: il
  solo backend che può andare in timeout (`script-bridge`) legge
  `binding.timeout_ms || 5000` e non guarda mai chi lo ha chiamato. Si corregge il testo e non
  il codice (D-16): tagliare a 1000 il valore predefinito di una
  lettura farebbe sì che un backend che risponde in 1.4 s inizi ad
  andare in timeout all'aggiornamento, senza che nulla cambi nel
  codice dell'adottante, e una lettura che fallisce più lentamente di
  quanto annunciato costa latenza dove la direzione opposta costa
  correttezza.
- `invalid` -- la forma dell'argomento è sbagliata (slug non valido,
  manifesto mal formato al momento della registrazione, ecc).
- `no_document` (v2.7) -- è stato dispacciato un backend che raggiunge
  la sua superficie ATTRAVERSO il documento dove non c'è documento: non
  c'è pagina, non c'è iframe, non c'è selettore da risolvere. Lo
  sollevano i sei backend di 15.4 che hanno bisogno del DOM e -- fuori
  da questo contratto -- i primitivi del DOM delle sezioni da 1 a 14,
  che fino alla 2.6 lasciavano passare un `ReferenceError` crudo. Vedi
  19.3.
- `provenance_unobservable` (v2.7) -- è stato raggiunto un plugin che
  dichiara `headless: true` dove la sua riga `nac:plugin:*` non può
  arrivare in nessun posto: non c'è documento NÉ ricevitore di eventi.
  Viene rifiutato PRIMA dell'effetto, perché un'azione che nessuno può
  verificare è il danno silenzioso che questo protocollo esiste per
  eliminare. Vedi 19.4.

<!-- u 70f6361618ed | 92 15.9 Errors | prose -->
**Lo spazio di codici di plugin (v2.6).** I dodici codici qui sopra sono
tutto il vocabolario del contratto, e riguardano deliberatamente
l'INSTRADAMENTO: dicono che il protocollo non è riuscito ad arrivare,
mai perché l'applicazione ha detto di no. Un plugin che ha bisogno di
un codice proprio -- `row_not_materialized` come qualcosa di
distinguibile da "quella riga non esiste", un documento bloccato,
un'esportazione ancora in rendering -- lo solleva sotto il prefisso
riservato `plugin.`:

<!-- u e55e6c0fb293 | 92 15.9 Errors | prose -->
`NAC.call` e `NAC.subscribe` espongono un codice simile tale e quale su
`err.code`. Un codice che NON è nessuno dei dodici NÉ sta sotto il
prefisso `plugin.` viene rifiutato come `invalid`, con la stringa
rifiutata conservata su `err.offending_code`: un codice non dichiarato
che ha viaggiato lo stesso è esattamente il modo in cui un vocabolario
smette di essere un vocabolario. Il prefisso è riservato -- i codici del
contratto non lo prenderanno mai, così un codice di plugin
non può mai entrare in collisione con uno futuro.

<!-- u 15fbbc821ab2 | 93 15.10 Discovery of the registry (v2.6) | heading -->
### 15.10 Scoperta del registro (v2.6)

<!-- u a097aa2c62cf | 93 15.10 Discovery of the registry (v2.6) | prose -->
Le sezioni da 15.2 a 15.9 richiedono tutte che chi chiama conosca già
lo slug e il percorso. Fino alla 2.5.2 quella era l'UNICA porta: il
registro era leggibile da esattamente tre funzioni (`call`, `read`,
`subscribe`), così un agente che non aveva registrato il plugin lui
stesso non poteva venire a sapere che esiste. Leggeva il manifesto del
DOM (sezione 5), trovava il chrome, e la superficie canvas era
invisibile. Per una superficie che non dichiara DOM del tutto -- un
plugin di sola voce -- non c'era assolutamente niente da trovare.

<!-- u 09e09762d2d1 | 93 15.10 Discovery of the registry (v2.6) | prose -->
Regole:

<!-- u 63aa5ffa5e9c | 93 15.10 Discovery of the registry (v2.6) | prose -->
1. Entrambe sono SINCRONE. Leggono un oggetto locale; niente viene
   spedito a una superficie, quindi non c'è ragione perché un agente
   aspetti un giro di andata e ritorno per sapere che cosa c'è.
2. Il descrittore è una **copia**. Chi chiama NON DEVE poter
   raggiungere il registro vivo attraverso di esso e riscrivere
   l'instradamento di un altro plugin.
3. I verbi, i percorsi di stato e gli eventi tornano ordinati per
   percorso, così due letture dello stesso registro sono confrontabili
   byte per byte.
4. Un `label` / `hint` / `params` non dichiarato si legge come `null`,
   mai come una chiave mancante: chi legge non deve distinguere
   "assente" da "non dichiarato".
5. `describePlugin` su uno slug non registrato rifiuta con
   `plugin_not_registered` (sez. 15.9).

<!-- u b5e736795954 | 93 15.10 Discovery of the registry (v2.6) | prose -->
La scoperta è deliberatamente una lettura di quello che il manifesto
DICHIARA, non un sondaggio della superficie. Dice a un agente che cosa
esiste e come nominarlo; se la superficie risponde oggi è per questo
che ci sono `call` e `read`.

<!-- u b84b352e07b2 | 94 15.11 Self-description (v2.6) | heading -->
### 15.11 Autodescrizione (v2.6)

<!-- u 6dc4462ec38a | 94 15.11 Self-description (v2.6) | prose -->
La metà DOM di questo protocollo porta un nome umano e una lista di
campi tipizzata fin dalla v1 (`data-nac-label`, `data-nac-a11y-hint`,
`fields[]` con un tipo, sezione 6). La metà plugin non ne portava
nessuno: un manifesto dichiarava DOVE viene instradato un verbo e
niente su come si chiama né su che cosa prende. Su una superficie
continua la cosa azionabile È l'argomento -- una coordinata e uno zoom,
un istante su una linea del tempo, una pagina e un campo di modulo, una
posa in tre dimensioni -- e niente ne dichiarava la forma, l'unità o
l'intervallo. Un esecutore vocale non poteva nemmeno nominare il verbo
ad alta voce.

<!-- u 522e41246c77 | 94 15.11 Self-description (v2.6) | prose -->
`label`, `hint`, `params` (verbi), `label` / `hint` / `unit` (stato ed
eventi) colmano questo. Tutti opzionali; tutti riletti attraverso
15.10.

<!-- u 2f2e60b59631 | 94 15.11 Self-description (v2.6) | prose -->
1. Un `label`, `hint` o `unit` dichiarato DEVE essere una stringa non
   vuota; altrimenti il manifesto viene rifiutato al momento della
   registrazione con `invalid`.
2. `params` DEVE essere un array. Ogni voce DEVE portare un `name`
   (unico dentro il verbo) e un `type` fra
   `string | number | boolean | object | array`. `required`, `unit`,
   `min`, `max`, `enum`, `label` e `hint` sono opzionali, e il loro
   tipo viene verificato quando sono presenti. Qualunque altra cosa è
   `invalid`.
3. L'etichetta di un PERCORSO di stato è la prima che la sua catena
   dichiara. Un percorso di stato è un valore con una lista ordinata di
   sorgenti (sez. 15.6), perciò viene nominato una sola volta, dalla
   sorgente che lo nomina.
4. `params` dichiara la forma dell'oggetto `args` che `NAC.call`
   riceve. Il runtime NON valida gli argomenti contro di esso: la
   dichiarazione esiste perché un agente possa comporre una chiamata e
   un esecutore vocale possa pronunciarla, e una superficie che ha
   bisogno che i suoi argomenti siano imposti li impone dove
   atterrano.
5. Niente di tutto questo viene tradotto dal runtime. Un'etichetta è
   scritta nella lingua dell'applicazione; un host che ne parla
   un'altra localizza al proprio livello (sezione 4.3).

<!-- u a52fa1c39c18 | 95 15.12 Which surface enters by which door (v2.7) | heading -->
### 15.12 Quale superficie entra da quale porta (v2.7)

<!-- u 58d2df275836 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Le sezioni da 15.1 a 15.11 dicono COME un plugin raggiunge una
superficie. Non hanno mai detto QUALI superfici un adottante è atteso
portare, così un valutatore che arrivava con una griglia virtualizzata,
una mappa, un lettore video, un PDF incorporato o una scena WebXR non
trovava il proprio caso in nessuna delle due liste -- né in ciò che il
protocollo copre, né in ciò che dichiara fuori portata -- e doveva
indovinare. Indovinare a favore del protocollo è la direzione costosa:
si scopre dopo la migrazione, non prima.

<!-- u 89fb80dcb7f5 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Questa sezione è la risposta, superficie per superficie. Non aggiunge
alcuna primitiva, alcun backend e alcun campo di manifest: un manifest
scritto contro la v2.5 o la v2.6 non ha bisogno di modifiche. Quello
che aggiunge è una porta per ogni superficie, e la ragione.

<!-- u bc236975a142 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Ci sono tre porte e solo tre:

<!-- u aa7f88b00c42 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
- **DOM** (sezioni 1-14). Ciò che è azionabile è un nodo; il nome si
  risolve interrogando il documento.
- **Questo contratto di estensione** (sezione 15). Ciò che è azionabile
  non è un nodo, oppure l'azione non è un clic. Un plugin dichiara il
  routing e il runtime resta agnostico rispetto all'applicazione.
- **Fuori portata**, dichiarato. La superficie viene nominata come un
  limite pubblicato e il protocollo rifiuta invece di degradare. Un
  limite dichiarato è una virtù di un protocollo la cui intera
  affermazione è che non fa danno in silenzio.

<!-- u 52a69f10082e | 95 15.12 Which surface enters by which door (v2.7) | prose -->
| Superficie | Porta | Dove |
|---|---|---|
| Collezioni virtualizzate (react-window, TanStack Virtual, ag-grid) | contratto di estensione | 15.12.1 |
| Canvas di mappa (Leaflet, Mapbox GL, Google Maps) | contratto di estensione | 15.12.3 |
| Lettori raggiungibili via script (Video.js, Plyr, l'API iframe di YouTube, un `<video>` o `<audio>` nudo) | contratto di estensione | 15.12.4 |
| La barra di controlli propria del browser | fuori portata | 15.12.4 |
| PDF incorporato in un visore basato sul DOM (pdf.js e parenti) | contratto di estensione | 15.12.5 |
| PDF incorporato nel visore interno del browser | fuori portata | 15.12.5 |
| Scene XR e 3D (WebXR, Three.js, Babylon, Unity WebGL) | fuori portata | 15.12.6 |
| Interfacce di sola voce senza documento (un IVR web, un assistente senza schermo, un dispositivo vocale) | contratto di estensione, nel profilo senza schermo della sezione 19 -- e l'intermediario di 11.1 | 15.12.7 |
| Canvas di disegno e di scena (Excalidraw, Figma, Miro, Collabora, un grafico dipinto in un `<canvas>`) | contratto di estensione | 15.12.8 |
| Il raster di un canvas (leggere la mappa di bit, OCR su di essa, puntare al pixel) | fuori ambito | 15.12.8 |
<!-- u f311d8b01d82 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
La riga della sola voce è quella che questa tabella non riuscì a
riempire quando fu pubblicata, e la ragione per cui si prese una
decisione propria sta in 15.12.7: non è mai stata una questione di
instradamento. Le ultime due righe sono arrivate con la v2.11 e sono
una sola superficie vista dai suoi due lati: gli oggetti di un canvas
entrano, i pixel di un canvas no (15.12.8).
<!-- u 1b08735f2960 | 96 15.12.1 Virtualised collections | heading -->
#### 15.12.1 Collezioni virtualizzate

<!-- u 89a7be5cbf1b | 96 15.12.1 Virtualised collections | prose -->
La superficie più comune nel software gestionale, e quella in cui
questo protocollo somiglia di più al proprio nemico: le prime venti
righe rispondono, la riga 4000 no, perché il virtualizzatore non l'ha
mai montata. Un nome che funziona finché l'utente non scorre è
esattamente il danno silenzioso che NAC3 esiste per eliminare.

<!-- u 381211d999de | 96 15.12.1 Virtualised collections | prose -->
Il routing non è la parte difficile -- un virtualizzatore ha un'API e
`sdk-call` la raggiunge. La parte difficile è che in una collezione
virtualizzata L'IDENTITÀ SOPRAVVIVE AL NODO, mentre la sezione 7
risolve i nomi interrogando il documento. Le regole:

<!-- u a108628cc0c1 | 96 15.12.1 Virtualised collections | prose -->
1. Il nome di una riga deriva dalla sua chiave nei DATI -- una chiave
   primaria, un ordinale stabile -- e mai dalla sua posizione sullo
   schermo. Un nome che significa «la terza riga visibile» non è
   indirizzabile: dopo uno scorrimento punta a un'altra riga.
2. Le primitive del DOM (sezione 5) mantengono esattamente il loro
   significato. Con la riga smontata, `NAC.find` non risolve nulla e
   `NAC.click` fallisce chiudendosi. Questo è corretto, e un runtime
   NON DEVE aggirarlo scorrendo da sé: muovere la finestra dell'utente
   per soddisfare una ricerca è un effetto collaterale che nessuno ha
   chiesto.
3. Raggiungere una riga che i DATI hanno e il DOM no è una chiamata di
   plugin, e il plugin DEVE distinguere i due fallimenti con due codici
   propri (15.9):
   - `plugin.row_not_materialized` -- la riga esiste nella collezione e
     non è montata. Si può riprovare dopo averla materializzata.
   - `plugin.row_not_found` -- non esiste una riga così. Riprovare non
     funzionerà mai.
   Un solo codice per entrambi è il difetto che questa regola vieta:
   con un codice unico un agente non può distinguere «scorri e riprova»
   da «fermati».
4. La materializzazione è un VERBO DICHIARATO del plugin e
   l'adottante ne è il proprietario, perché solo l'adottante sa quale
   contenitore scorre e quale API porta dentro una riga. Il verbo DEVE
   essere idempotente: chiedere una riga già sullo schermo riesce senza
   muovere nulla.
5. Una sottoscrizione che riguarda una riga non montata è una scelta
   dichiarata e mai un incidente. Dichiarata SENZA `root`, DEVE essere
   rifiutata con `backend_target_missing` (15.4): un handle che non
   scatta mai è un fallimento silenzioso con la forma di un successo.
   Dichiarata CON `root` -- un contenitore che sopravvive alla riga --
   è accettata e scatta quando la riga monta, e quella è la forma che
   una collezione virtualizzata dovrebbe pubblicare.
6. Un nome preso mentre la riga era sullo schermo e usato dopo che si è
   smontata si comporta come dicono (2) e (3): il nome resta valido, il
   nodo no, e la risposta dice quale delle due cose è accaduta.

<!-- u 0126582ef59c | 96 15.12.1 Virtualised collections | prose -->
**`declareVirtual` e la strada che esisteva prima di questa porta, e
continua a funzionare.** `NAC.declareVirtual(spec)` e nel modulo delle
estensioni dalla 2.0 -- uno schema di slug con `{i}`, un conteggio e un
resolver -- e risponde a questa stessa superficie dalla porta del DOM.
Risolve una riga in una sola chiamata e restituisce `null` per TUTTI E DUE i
fallimenti: lo schema che non ha trovato nulla, e l'indice fuori dalla
collezione. Questo e un solo codice per due risposte, che e esattamente
quello che la regola 3 vieta. Il proprietario ha benedetto QUESTA porta
(D-30, 2026-11-27): una collezione virtualizzata entra dal contratto di
estensione della sezione 15, ed e quello che scrive un nuovo adottante.
`declareVirtual` non viene rimosso ne deprecato a un avviso -- la promessa 7
della sezione 12 significa che il codice scritto contro di esso nella 2.0
continua a girare senza modifiche -- ma non soddisfa la regola 3, quindi un
agente che guida una collezione attraverso di esso puo solo riprovare alla
cieca. I due non sono equivalenti, e quale ne usi un albero non e una
questione di gusto.

<!-- u e76018f0da87 | 96 15.12.1 Virtualised collections | prose -->
Plugin di riferimento e ricevuta: `demos/v27-virtual-grid/`, 10,000
righe su un virtualizzatore scritto a mano, guidato da
`scripts/run-demo-v27-virtual-grid.mjs`.

<!-- u df82cffa9cd1 | 97 15.12.2 Positions, instants and areas are arguments, no | heading -->
#### 15.12.2 Le posizioni, gli istanti e le aree sono argomenti, non nomi

<!-- u e7815238fc61 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
Tre superfici della tabella -- le mappe, le linee del tempo dei lettori
e le scene 3D -- condividono un problema che non ha niente a che fare
con il modo di raggiungerle: ciò su cui l'utente vuole agire è UN PUNTO
IN UNO SPAZIO CONTINUO. «Centra su Berlino.» «Vai al minuto quattro.»
«Seleziona tutto ciò che sta entro questo raggio.» Un nome non può dire
questo, e quei punti sono infiniti, quindi nessun registro di nomi può
enumerarli.

<!-- u 5d0b538d5da4 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
NAC3 NON aggiunge uno schema di indirizzamento continuo. È una
decisione, non una omissione. Il vocabolario è quello che 15.11
pubblica già:

<!-- u 6728245d35db | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
- L'ELEMENTO è nominato: la mappa, il lettore, la scena. Un id.
- La POSIZIONE è un ARGOMENTO di un verbo dichiarato -- tipizzato, con
  la sua unità e il suo intervallo in `params` (15.11). `view.set`
  prende gradi; `media.seek` prende secondi; un raggio prende metri.
- Un agente compone la chiamata a partire da quella dichiarazione e non
  deve mai indovinare l'unità, che è l'intera ragione per cui `unit`
  esiste.

<!-- u e5aba4edecf5 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
**Confermare un effetto su un valore che si muove.** Le sezioni 6 e 18
confermano un'azione osservando un cambiamento discreto. Un valore
continuo manda a vuoto quel meccanismo: quando una lettura torna, il
valore si è già mosso, quindi l'uguaglianza su un valore campionato non
è una conferma -- è una corsa che il protocollo perderebbe a sessanta
fotogrammi al secondo. Il contratto:

<!-- u 717a747f285a | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
1. Se la superficie emette un proprio evento di assestamento --
   `moveend`, `seeked`, `ratechange` -- il plugin DEVE dichiararlo
   (`emitter-listen`, 15.4) e QUELL'evento è la conferma. È la forma
   preferita, perché la superficie stessa dice quando ha smesso di
   muoversi.
2. Se non ne emette nessuno, il verbo del plugin NON DEVE risolversi su
   un test di uguaglianza. Si risolve quando il suo backend ha
   osservato il valore richiesto entro una TOLLERANZA che il plugin
   possiede e dichiara nella propria documentazione -- un salto si
   conferma entro un fotogramma, non al microsecondo. La tolleranza
   appartiene al plugin, mai al runtime: il runtime non può sapere che
   cosa significhi «abbastanza vicino» su una superficie di cui non sa
   nulla.
3. Un agente NON DEVE leggere due volte uno stato continuo e dedurre un
   effetto dalla differenza. Potrebbe averlo mosso qualcos'altro:
   l'utente, un'animazione, l'orologio del media.

<!-- u 3317dea36491 | 98 15.12.3 Map canvases | heading -->
#### 15.12.3 Canvas di mappa

<!-- u f38573b32e79 | 98 15.12.3 Map canvases | prose -->
Una mappa reale è MISTA, e il limite pubblicato sul canvas si legge come
se non lo fosse. I controlli -- i pulsanti di zoom, il selettore di
livelli, la casella di ricerca -- sono DOM ordinario e sono coperti
dalle sezioni 1-14. Le tessere sono sempre immagini. I marcatori sono
DOM in Leaflet e pixel in Mapbox GL o deck.gl. Quindi «una mappa è
canvas, dunque è esclusa» è falso in entrambe le direzioni, e un
adottante di Leaflet che ha letto il limite e ne ha concluso che la sua
mappa era coperta per intero aveva anch'egli la risposta sbagliata.

<!-- u 7aefc4f180fe | 98 15.12.3 Map canvases | prose -->
La porta: i controlli dal DOM, tutto il resto da questo contratto. La
vista si imposta con un verbo i cui `params` dichiarano gradi e un
livello di zoom (15.11), si rilegge attraverso un percorso di stato, e
si conferma con il `moveend` proprio della libreria (15.12.2 regola 1).
I pixel non vengono mai letti, e un marcatore disegnato dentro un
canvas è raggiungibile solo se la libreria può nominarlo nella propria
API -- che è una dichiarazione che spetta al plugin, non una promessa
che questo protocollo faccia per lui.

<!-- u 251be4a9c6e3 | 98 15.12.3 Map canvases | prose -->
Plugin di riferimento e ricevuta: `demos/v26-leaflet-plugin/` contro
Leaflet 1.9.4, guidato da `scripts/run-demo-v26-leaflet-plugin.mjs` --
una libreria che questo progetto non controlla e non può aggiustare se
il contratto non le va bene.

<!-- u 40540a64315a | 99 15.12.4 Media players | heading -->
#### 15.12.4 Lettori multimediali

<!-- u f717ea5d46ff | 99 15.12.4 Media players | prose -->
Ciò che è azionabile in un lettore è metà pulsanti e metà un ISTANTE. I
pulsanti sono DOM quando il lettore disegna i propri; l'istante è
15.12.2. Due casi, e la linea fra loro non è dove un adottante se la
aspetta:

<!-- u 170d72d15e50 | 99 15.12.4 Media players | prose -->
- **Un lettore raggiungibile via script** -- Video.js, Plyr, l'API
  iframe di YouTube, o un elemento `<video>` / `<audio>` nudo -- entra
  da questo contratto. Un elemento multimediale È un'API:
  `currentTime`, `playbackRate` e `textTracks` sono programmabili,
  quindi anche un lettore i cui CONTROLLI appartengono al browser è
  guidabile attraverso il suo elemento.
- **La barra di controlli propria del browser** -- ciò che disegna
  `<video controls>` -- è fuori portata, per la stessa ragione di una
  radice d'ombra chiusa: la disegna lo user agent, non il documento.
  Non espone alcun nodo, non può portare un attributo, e NAC3 non legge
  i pixel. Un agente che chiede il pulsante di pausa della barra nativa
  non lo ottiene. Ottiene `media.pause` sull'elemento, che è lo stesso
  effetto attraverso una porta che esiste.

<!-- u 7116480ea294 | 99 15.12.4 Media players | prose -->
I verbi dichiarano le proprie unità: un salto prende secondi, una
velocità prende un moltiplicatore, una traccia di sottotitoli prende
un'etichetta di lingua BCP 47. La conferma usa gli eventi propri
dell'elemento -- `seeked`, `ratechange`, `cuechange` -- secondo 15.12.2
regola 1; un lettore che non ne emette nessuno ricade nella regola 2.

<!-- u 2965b9078c8a | 99 15.12.4 Media players | prose -->
Plugin di riferimento e ricevuta: `demos/v27-media-player/`, guidato da
`scripts/run-demo-v27-media-player.mjs`.

<!-- u 34d6c2201305 | 100 15.12.5 Embedded PDF | heading -->
#### 15.12.5 PDF incorporato

<!-- u e5a271c2c169 | 100 15.12.5 Embedded PDF | prose -->
L'unica superficie della tabella la cui risposta onesta dipende dal
VISORE e non dal protocollo, quindi riceve entrambe le metà della
risposta invece di un verdetto.

<!-- u 245dd2830a58 | 100 15.12.5 Embedded PDF | prose -->
- **Il visore interno del browser** -- quello che si ottiene con un
  `<embed>` nudo, o con un `<iframe>` puntato a un `.pdf` -- è FUORI
  PORTATA. È una superficie interna dello user agent: nessun nodo,
  nessun attributo, niente che un documento possa marcare, e leggerla
  significherebbe leggere pixel. Un agente che chiede la «pagina 7» di
  quel visore riceve un rifiuto, non un'ipotesi.
- **Un visore basato sul DOM** -- pdf.js e i suoi parenti -- entra da
  questo contratto. La pagina è un argomento con un'unità (`page`), non
  un nome, secondo 15.12.2; il livello di testo è DOM vero; i campi di
  un AcroForm vivono nel documento e non nella pagina, quindi sono
  raggiungibili solo attraverso l'API del visore e il plugin li
  dichiara uno per uno oppure non li dichiara.

<!-- u 442b8bbef951 | 100 15.12.5 Embedded PDF | prose -->
Nessuna delle due metà promette OCR, inferenza di impaginazione o
lettura di pixel. Un PDF che è la scansione di un foglio non porta
testo da raggiungere, e nessuna porta di questo protocollo cambia
questo.

<!-- u c74611798cf7 | 101 15.12.6 XR and 3D scenes | heading -->
#### 15.12.6 Scene XR e 3D

<!-- u f088bbd44442 | 101 15.12.6 XR and 3D scenes | prose -->
Fuori portata, con il proprio nome, e NON come caso particolare del
canvas -- la ragione è diversa e un adottante merita quella vera. Una
scena WebXR è disegnata attraverso WebGL, quindi il limite del canvas
finisce per contenerla, ma non sono i pixel a renderla irraggiungibile:

<!-- u c83f58d03992 | 101 15.12.6 XR and 3D scenes | prose -->
1. L'unità indirizzabile è un'entità con una posa e un orientamento in
   tre dimensioni, occlusa da altre entità. Un nome non la localizza, e
   15.12.2 dichiara che questo protocollo non indirizza uno spazio
   continuo.
2. Non c'è alcun clic. La selezione è sguardo, presa o controller, e ha
   una durata.
3. La scena viene disegnata a 72 o 90 fotogrammi al secondo senza un
   evento discreto che dica che un'azione è avvenuta, quindi il
   rilevamento d'effetto della sezione 18 non ha niente a cui
   ancorarsi.

<!-- u 85ed56cedc5a | 101 15.12.6 XR and 3D scenes | prose -->
Non c'è nemmeno uno standard a forma di DOM verso cui instradare:
Three.js, Babylon, A-Frame e Unity WebGL espongono ciascuno un albero
di scena diverso, e nessuno di essi è il documento.

<!-- u e908f4c118df | 101 15.12.6 XR and 3D scenes | prose -->
Se un adottante porta un caso reale, la porta sarebbe questo contratto
contro l'albero di scena di un motore -- A-Frame, le cui entità sono
elementi, è il bersaglio realistico -- e quella è una decisione futura,
non una promessa fatta qui. Spendere il budget del protocollo sulla
superficie più rara prima che sulla più comune (15.12.1) sarebbe
l'ordine sbagliato.

<!-- u 7e4772ec0fe0 | 102 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 Interfacce di sola voce, senza alcun documento

<!-- u 046b8111eb32 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Un'interfaccia di sola voce non ha nulla da marcare: un IVR web, un
assistente incorporato in un dispositivo, un interprete vocale senza
nessuna pagina aperta. Fino alla 2.7 questo protocollo si parlava CON la
voce sopra un documento -- la voce era il canale di ingresso e la pagina
restava la superficie.

<!-- u eac9131cfcfc | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Era l'unica riga che la tabella 15.12 non è riuscita a riempire quando è
uscita, e non perché l'instradamento fosse difficile. Chiede se un
MANIFESTO da solo basti per operare un'applicazione, e le due risposte
possibili sono due definizioni di NAC3 che non possono essere vere
insieme: uno strato di markup per documenti, oppure un contratto sulle
capacità la cui incarnazione più comune è un documento. La decisione del
proprietario D-26 (2026-11-25) ha scelto la seconda e ha chiesto che
entrambe le porte fossero costruite.

<!-- u 73024f87fc27 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Quindi questa superficie entra da due porte insieme, cosa che nessun'altra
riga della tabella fa:

<!-- u 20bb2b419dae | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **Il lato applicazione** entra da questo contratto di estensione, nel
  **profilo senza schermo** della sezione 19. Il manifesto è la
  superficie; ogni binding la raggiunge senza documento; e la
  provenienza che prima svaniva dove nessun documento esisteva ora
  viaggia su un canale che non è il DOM.
- **Il lato agente** entra dall'**intermediario** della sezione 11.1.
  L'istantanea delle capacità è il manifesto e non una pagina, e il
  dispacciatore chiama `call` dove una pagina avrebbe chiamato
  `click`.

<!-- u 342643dd45a4 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Ciò che questo NON porta dentro è il parlato. Un riconoscitore e un
sintetizzatore stanno fuori da questa specifica (sezione 11) e lì
restano: un protocollo che promettesse di trascrivere starebbe
promettendo qualcosa che non implementa, e la 15.12 esiste per fermare
esattamente questo.

<!-- u 30aae91278ec | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Plugin di riferimento e ricevuta: `demos/v27-headless-voice/`, guidato
da `scripts/run-demo-v27-headless-voice.mjs` -- senza browser, senza
rete e senza microfono, perché l'assenza di schermo è la superficie
sotto prova.

<!-- u 9e6b621e842e | 103 15.12.8 Drawing and scene canvases (v2.11) | heading -->
#### 15.12.8 Canvas di disegno e di scena (v2.11)
<!-- u fff34013ca67 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
La superficie che dà il nome a questa sezione, e la riga che questa
tabella non ha avuto fino alla v2.11. Un editor di documenti, uno
strumento di design, una lavagna, una tavola di diagrammi, un grafico
dipinto in un `<canvas>`: l'ospite è un nodo, il suo interno è un
grafo di scena, e niente di quell'interno sta nel documento. La
decisione del proprietario D-38 (2026-11-29) la manda per questo
contratto.
<!-- u 0524f4bbea80 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
È stata l'ultima riga per una ragione che vale la pena scrivere,
perché non è quella che sembra. **L'instradamento non è mai stato il
difficile.** Un editor ha una API, `sdk-call` la raggiunge, e dalla
v2.6 `registerApiHandle` raggiunge un oggetto di API che non atterra
mai su `window` --- che è la forma di un editor in React. Quello che
mancava era l'**enumerazione**. `narrate`, `tree`, `context` e
`snapshot` risolvono interrogando il documento (sezioni 16 e 17),
quindi una lavagna con cinquecento oggetti risponde con niente, e un
agente che può chiamare verbi su oggetti che non può elencare sta
operando alla cieca. La 15.12.1 ha risolto il caso vicino dichiarando
un percorso di stato per chiave di riga --- cosa che funziona per
diecimila righe note in anticipo, e non sopravvive a una superficie
dove ogni tratto crea un oggetto che il manifesto non ha mai nominato.
<!-- u 3e7af17d72d6 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Quindi la porta è questo contratto più una convenzione: **l'indice
dell'interno.**
<!-- u 8e892c82e36e | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**1. All'interno si arriva per un percorso di stato.** Un'estensione
la cui superficie ha un interno dichiara `objects.index`, che risponde
con una voce per ogni oggetto che l'applicazione considera
indirizzabile. Un manifesto che marca un contenitore come `canvas`
(sezione 1) e non dichiara nessun indice ha dichiarato una superficie
che nessuno può enumerare; è questa la condizione che questa
sottosezione esiste per eliminare.
<!-- u c232402c86a9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**2. Cosa porta una voce.** `id`, `name` e `class` sono
OBBLIGATORI. `label` e una geometria DOVREBBERO esserci quando
l'applicazione le ha: una `box` nel sistema di coordinate PROPRIO
dell'applicazione, la cui unità è dichiarata nel manifesto secondo
15.11 --- unità di scena per un disegno, unità di canvas per una
figura ---, più qualunque proprietà che l'applicazione consideri parte
dell'oggetto. Una voce PUÒ portare `in_viewport` (vedi la regola 5) e
PUÒ nominare relazioni fra oggetti, come una freccia nomina i suoi due
estremi.
<!-- u 7dcfd659e5e9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**3. L'identità viene dai DATI, mai dallo schermo.** Questa è la
regola 1 di 15.12.1 applicata a un oggetto che non ha mai avuto un
nodo, ed è la regola che regge tutta la convenzione: un nome che
significa "la terza forma da sinistra" non è indirizzabile, perché la
quarta diventa la terza appena qualcosa si muove. L'applicazione PUÒ
ricostruire un oggetto --- un'etichetta che non ci sta più viene
rimpaginata, e l'identificatore proprio della libreria cambia --- e il
NOME che un agente tiene in mano DEVE sopravvivere a questo.
Un'estensione che non può offrire un nome stabile lo dice nel suo
hint invece di offrirne uno che scivola in silenzio.
<!-- u 3be607d2331d | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**4. Le coordinate viaggiano come argomenti, mai come nomi**
(15.12.2). Un verbo prende `x` e `y` in unità dichiarate; niente viene
indirizzato da dove si trova.
<!-- u 3d996774dd97 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**5. I due rifiuti.** Un oggetto che l'indice non porta è
`plugin.object_not_found`. Un oggetto che È nell'indice ed è fuori da
quello che l'utente può vedere --- scorso via, superato dallo zoom, su
un livello nascosto o in una serie nascosta --- è
`plugin.object_offscreen`. Sono risposte diverse per la stessa ragione
per cui 15.12.1 separa una riga che non esiste da una riga che non è
dipinta: una significa fermati, l'altra significa portala in vista e
riprova, e un agente che non le distingue farà quella sbagliata.
<!-- u 902213e69c32 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**6. Il raster resta fuori, dichiarato.** Nessun primitivo legge la
mappa di bit, nessun verbo punta per coordinata di pixel, niente qui
fa OCR su quello che è stato dipinto. È questa la linea fra questo
protocollo e un agente che lavora da schermate, e un limite scritto è
un pregio di un protocollo la cui intera affermazione è che non fa
danno in silenzio. Un'applicazione il cui interno esiste SOLO come
pixel --- un'immagine raster, una pagina scansionata, un fotogramma
video --- non ha indice da dichiarare e non entra da questa porta.
<!-- u a49fd849550f | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**7. Quello che questa porta NON dà.** `narrate`, `tree`, `context` e
`snapshot` restano ciechi all'interno: risolvono contro il documento,
l'interno non ha nodi, e comunque richiedono un documento (sezione
19.3). Un agente enumera un canvas leggendo `objects.index`. Questo è
dichiarato invece che corretto di proposito: insegnare a tre funzioni
pubblicate a rispondere per gli interni di un'estensione cambierebbe
il comportamento di chiamate che oggi restituiscono un vuoto noto, e
la promessa 3 della sezione 12 vale più della comodità.
<!-- u f32add3398d1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**8. Non aggiunge nessun primitivo, nessun backend e nessun campo di
manifesto.** Ogni pezzo qui sopra è una convenzione su quello che da
15.2 a 15.9 è già definito; un manifesto scritto contro la v2.6
continua a funzionare senza toccarlo. Questo conta oltre l'ordine: la
15.4 dichiara che aggiungere un backend alza la versione del
meccanismo, e niente di tutto questo lo fa.
<!-- u a1c401319e19 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**I nomi di verbo che un'estensione DOVREBBE usare**, perché due
canvas scritti da due squadre appaiano uguali a un agente:
`object.create`, `object.connect`, `object.move`, `object.resize`,
`object.style`, `object.label`, `object.select`, `object.delete`,
`scene.clear`, `view.fit`, `view.scroll_to`. Una superficie che legge
soltanto dichiara solo l'indice e i verbi che ha davvero; dichiarare
un verbo che non è implementato è il danno silenzioso, non ometterne
uno.
<!-- u 47276f86f4b1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Estensioni di riferimento e ricevute, entrambe contro librerie che
questo progetto non controlla:
<!-- u e501c20de79b | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
- `demos/v29-excalidraw-canvas/`, guidata da
  `scripts/run-demo-v29-excalidraw-canvas.mjs` --- una vera lavagna
  Excalidraw: l'agente disegna un diagramma di dodici oggetti, lo
  enumera, e cambia colore, dimensione, posizione, etichetta e
  selezione degli oggetti che ha disegnato. Verificato a ogni
  esecuzione: mentre dodici oggetti sono sulla lavagna, l'editor
  contribuisce zero nodi indirizzabili al DOM e `NAC.tree()` non ne
  trova nessuno.
- `demos/v29-chartjs-canvas/`, guidata da
  `scripts/run-demo-v29-chartjs-canvas.mjs` --- una vera figura
  Chart.js: un elemento `<canvas>` nel documento, tre serie e quindici
  punti nell'indice, ognuno con il numero che il grafico ha dipinto.
  Le sue classi sono i ruoli che la sezione 1 dichiara già per gli
  stessi concetti, `chart-series` e `chart-point`.
<!-- u f92a4c02f492 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | heading -->
## 16. Navigazione ad albero (v2.5 -- PUBBLICATA in 2.5.0-alpha.5 / RFC V25-02)

<!-- u 7a50acadcc20 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
Primitive di navigazione gerarchica dei comandi, per i percorsi di
assistenza e gli esecutori vocali che hanno bisogno di descrivere cosa
possono fare a partire dal fuoco corrente.

<!-- u 726350183f41 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Superficie dell'API:**

<!-- u c57b2345c081 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Risale da `document.activeElement` attraverso gli elementi antenati
  che portano `data-nac-id`, fermandosi alla radice del plugin.
  Restituisce un percorso vuoto se niente ha il fuoco dentro il
  plugin. Il `label` di ogni passo viene da `narrate` (sezione 17).

<!-- u 9345bb2ecfe1 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Enumera i figli indirizzabili IMMEDIATI di `rootId` (oppure della
  radice del plugin, se omesso). "Immediato" vuol dire che non c'è
  nessun altro elemento con `data-nac-id` fra il punto di partenza e
  il figlio. Per ogni voce:
  - `label` risolto tramite `narrate`
  - `opens` rispecchia l'attributo `data-nac-opens` quando è presente
  - `leaf` vale `true` quando `data-nac-leaf` è presente

<!-- u b19ace6221f6 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Attributi per chi scrive:**

<!-- u 8c4475faabe9 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `data-nac-opens="<target-nac-id>"`: dichiara che questo nodo apre /
  scende verso l'elemento identificato dall'id di destinazione.
  Permette agli agenti di seguire la catena di navigazione senza
  indovinare nomi.
- `data-nac-leaf`: marcatore terminale esplicito; gli agenti a valle
  sanno che non è possibile scendere ulteriormente.

<!-- u 6a2e330ae9a8 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Errori:** `tree` restituisce `[]` per un rootId sconosciuto (vuoto
silenzioso, non un errore). `context` restituisce sempre
`{ breadcrumb: [] }` per i plugin sconosciuti.

<!-- u 7a9670811789 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 17. Etichette di assistenza (v2.5 -- PUBBLICATE in 2.5.0-alpha.5 / RFC V25-03)

<!-- u e6e2f1eecf4e | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Risoluzione canonica delle etichette leggibili da una persona. Un'unica
funzione per gli screen reader, la sintesi vocale, i percorsi vocali, i
registri di audit, le superfici di assistenza mobili.

<!-- u 2ee6d3c1ba46 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  Restituisce `null` se il plugin o il nac_id non si trovano.
  Altrimenti l'etichetta che segue questo ordine di priorità stretto:

<!-- u d1332c239eaf | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  1. **`aria-label`** -- prima l'accessibilità; rispettato a meno che
     non sia soltanto spazi.
  2. **il testo visibile** -- il `textContent` dell'elemento, esclusi
     tutti i sottoalberi annidati con `data-nac-id` (quelli hanno la
     propria risoluzione di narrate; vengono esclusi perché l'uscita
     parlata resti delimitata).
  3. **`data-nac-label`** -- sovrascrittura esplicita di chi scrive;
     utile quando il testo visibile contiene glifi di icone o chiavi
     di i18n.
  4. **il `nac_id` come ultima risorsa** -- il caso peggiore; segnala
     che "non è stata scritta nessuna etichetta".

<!-- u ca12e3704975 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  I valori che sono soltanto spazi, a qualsiasi livello, scendono al
  livello successivo.

<!-- u 05527df57e48 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Validazione:** `validate_global()` può emettere avvisi nel gruppo
`plugin_instance_violations` per i nac_id di forma ordinale (`btn-1`,
`btn-2`, ...) a cui manca una qualsiasi delle etichette dei livelli
superiori.

<!-- u 8352032c85cd | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 18. Rilevamento dell'effetto (v2.5 -- PUBBLICATO in 2.5.0-alpha.5 / RFC V25-04)

<!-- u 229a636ff25c | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Chiude il buco del "danno silenzioso": un agente conferma l'EFFETTO di
un'azione, non soltanto che il comando è stato emesso. Le due primitive
si compongono con `NAC.read()`, quindi funziona qualsiasi backend di
V25-01 (postmessage, sdk-call, dom-mirror, ...).

<!-- u fbede61e05ec | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Interroga `NAC.read(plugin, statePath)` periodicamente finché il
  comparatore non restituisce un valore vero oppure finché non scade
  il termine. Si risolve con il valore risolto; rifiuta con
  `NacError('timeout', ...)` alla scadenza.

<!-- u 2f8b051e6a19 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  I fallimenti di lettura durante l'interrogazione vengono ritentati
  fino alla scadenza (trattati come "non ancora osservabile", non come
  un errore duro).

<!-- u 31222acebd2a | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Opzioni:
  - `timeout_ms` (`5000` per impostazione predefinita)
  - `poll_ms` (`100` per impostazione predefinita)
  - `comparator` (`(cur, want) => cur === want` per impostazione
    predefinita) Riceve `(current, expected)` e restituisce un
    booleano.

<!-- u bfe42d1abbb0 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Legge lo stato, attende `actionFn()`, rilegge lo stato. Restituisce
  entrambi gli scatti e un booleano `changed` calcolato con un
  confronto JSON-stringify (quindi anche `undefined` contro un valore
  viene segnalato come cambiato). I fallimenti di lettura si riducono a
  `undefined`.

<!-- u 261f5079717f | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Note di composizione:** `diff` cattura soltanto lo scatto di INIZIO e
quello di FINE; NON osserva gli stati intermedi dentro l'azione. Usa
`expect` se quello che ti interessa è "lo stato passa per un certo
valore preciso a un certo punto".

<!-- u 88a0b938d8fe | 107 19. Headless profile -- the manifest as the surface (v | heading -->
## 19. Profilo senza schermo -- il manifesto come superficie (v2.7)

<!-- u 928d9c18c8e6 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
Le sezioni da 1 a 14 indirizzano nodi. La sezione 15 indirizza una
superficie che un nodo non può raggiungere. Nessuna delle due dice cosa
accade quando non c'è ALCUN documento, e la 15.12.7 manda quel caso
qui.

<!-- u b153ee5f21b3 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
Questa sezione non aggiunge alcun primitivo e alcun backend. Quello che
dice è che il contratto di estensione È GIÀ un'interfaccia di capacità:
un plugin i cui binding raggiungono tutti la loro superficie senza
documento è operabile senza documento, e `plugins()` +
`describePlugin()` sono la superficie di risoluzione, perché leggono il
manifesto e mai la pagina. Quello che mancava non era l'instradamento.
Era la dichiarazione, i rifiuti, e una cosa che davvero non c'era: un
canale di provenienza che non sia il DOM.

<!-- u fbfc9a592553 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
**Cosa decide questo sul protocollo**, perché le due affermazioni non
possono essere vere insieme: NAC3 è un contratto sulle CAPACITÀ. Il
documento è la sua incarnazione più comune, quella che scrivono tutte le
sezioni precedenti alla 15, e quella a cui un adottante dovrebbe
continuare a rivolgersi quando una pagina esiste -- ma non è la
definizione. Un nome si risolve contro quello che il contratto dice: un
nodo, dove c'è un documento; un percorso dichiarato di verbo, stato o
evento, dove non c'è.

<!-- u a674c817692d | 108 19.1 The profile is declared, and the predicate is mec | heading -->
### 19.1 Il profilo si dichiara, e il predicato è meccanico

<!-- u 469670229052 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Un manifesto entra nel profilo dichiarandolo:

<!-- u b882bf1557cc | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Dei nove backend di 15.4, tre raggiungono la loro superficie senza
documento e sei no. Questa è una proprietà di ciò che ognuno fa, non una
politica:

<!-- u ec9fd021b8d2 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
| Backend | Nel profilo? | Perché |
|---|---|---|
| `sdk-call` | sì | percorre un percorso con punti su un handle di API registrato, o sull'oggetto globale |
| `emitter-listen` | sì | si iscrive all'emittente propria della libreria |
| `synthetic-poll` | eredita | rilegge i percorsi di stato che osserva; senza DOM esattamente quando lo sono tutti |
| `postmessage` | no | posta al `contentWindow` di un iframe che un selettore CSS ha trovato |
| `postmessage-listen` | no | filtra `window.message` per quello stesso iframe |
| `script-bridge` | no | posta al `contentWindow` di un iframe che un selettore CSS ha trovato |
| `dom-mirror` | no | legge un elemento del DOM che un selettore CSS ha trovato |
| `same-origin-window` | no | legge dentro il `contentWindow` di un iframe |
| `synthetic-mutation` | no | osserva le mutazioni del DOM con un `MutationObserver` |

<!-- u 5b35c540a85e | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Le regole:

<!-- u 8a1e772fc399 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
1. **Il profilo non viene mai dedotto.** `headless` assente significa
   fuori, cioè ogni manifesto scritto prima della 2.7. Dichiarato, DEVE
   essere un booleano: la stringa `"true"` è un errore di battitura che
   lascerebbe il plugin in silenzio fuori dal profilo in cui voleva
   entrare, quindi viene rifiutata e non convertita.
2. **Un manifesto dichiarato viene VERIFICATO al momento della
   registrazione.** `registerPlugin` DEVE rifiutare con `invalid`
   quando un binding ha bisogno di un documento, nominando quelli che
   offendono -- il runtime di riferimento restituisce anche la lista
   intera su `err.dom_required`. L'adottante lo scopre al banco, non su
   un dispositivo senza schermo.
3. **Una catena di stato viene verificata INTERA, non al suo primo
   anello.** Una catena il cui ripiego è un `dom-mirror` funziona in un
   browser e si degrada a nulla senza uno. Fuori dal profilo quella è
   una catena di ripiego legittima (15.6); dentro, è un errore di
   dichiarazione.
4. **`synthetic-poll` eredita la domanda** da ogni percorso di stato
   che osserva, e un percorso osservato che il manifesto non dichiara
   viene rifiutato di per sé: un sondaggio su uno stato non dichiarato
   si risolve e poi non scatta mai, che è la forma di guasto che la 15.4
   già rifiuta.
5. **`profile(slug)` risponde per QUALSIASI plugin registrato**,
   dichiarato o no, e separa le due domande: `declared_headless` è
   quello che il manifesto ha affermato; `headless` è quello che i suoi
   binding misurano. Divergono quando un manifesto funzionerebbe senza
   pagina e non lo ha mai detto, che è una cosa utile da scoprire per un
   agente.
6. **Il descrittore lo porta.** `plugins()` e `describePlugin()`
   espongono `headless`, così un agente che ha scoperto un plugin non
   ha bisogno di una seconda chiamata per sapere se gli serve una
   pagina.

<!-- u ec19aff6b030 | 109 19.2 Resolution without a document | heading -->
### 19.2 Risoluzione senza documento

<!-- u daaf45759601 | 109 19.2 Resolution without a document | prose -->
Lo spazio di identificatori di questo profilo sono i percorsi propri del
manifesto -- verbi, stato, eventi. Non ci sono attributi `data-nac-*`,
perché non c'è dove metterli.

<!-- u e6e17a367429 | 109 19.2 Resolution without a document | prose -->
Un agente, allora, risolve in tre passi, e tutti e tre esistevano già:
`plugins()` per scoprire, `describePlugin(slug)` per leggere la forma
(le etichette, i suggerimenti, i parametri e le unità di 15.11 sono ciò
che la rende dicibile), `call` / `read` / `subscribe` per agire. Non
c'è istantanea di `describe()`, perché non c'è nulla da fotografare: il
manifesto È l'istantanea, e a differenza di una pagina non cambia
mentre l'agente la legge.

<!-- u 9933f1bcf7dd | 110 19.3 The DOM primitives fail closed | heading -->
### 19.3 I primitivi del DOM rifiutano in chiuso

<!-- u 825fa3a1083b | 110 19.3 The DOM primitives fail closed | prose -->
Senza documento, i primitivi delle sezioni da 1 a 14 DEVONO rifiutare
con `no_document` -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global` e qualunque altro che risolva un
nome interrogando il documento. Il rifiuto nomina la porta che invece
esiste (`call` / `read` / `subscribe`).

<!-- u 2634f287a6b2 | 110 19.3 The DOM primitives fail closed | prose -->
Due note, perché il comportamento precedente era peggio che inutile:

<!-- u e3670f12b4f6 | 110 19.3 The DOM primitives fail closed | prose -->
- Fino alla 2.6 quei primitivi lanciavano un
  `ReferenceError: document is not defined` crudo, dalla riga che per
  caso toccava il documento per prima. Quello non è un codice su cui un
  chiamante possa ramificare, e si legge come un difetto del runtime
  anziché come un rifiuto.
- `validate_global()` restituiva `{ok: true}` per un albero che non
  esiste. Un verde falso è peggio di un crollo: un passo di compilazione
  poteva riferire una pagina conforme dove non c'era nessuna pagina.

<!-- u 76d8e7cf4ac9 | 110 19.3 The DOM primitives fail closed | prose -->
Quello che questo NON cambia: importare il runtime dove nessun documento
esiste -- Node, un worker, una compilazione SSR -- resta supportato e
resta silenzioso, come dalla 2.2.1. Solo CHIAMARE un primitivo del DOM
rifiuta, e rifiuta per nome.

<!-- u 5b328b845ae6 | 111 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 Conferma e provenienza senza eventi del DOM

<!-- u 0d0942ab779e | 111 19.4 Confirmation and provenance without DOM events | prose -->
La famiglia `nac:plugin:*` di 15.7 viene dispacciata su `document`.
Senza documento, tutte le release fino alla 2.6 la perdevano: il
dispaccio stava dentro un `try/catch`, la chiamata riferiva successo, e
da nessuna parte si diceva che una riga era stata buttata. Un'azione non
verificabile è il danno silenzioso che la sezione 7 esiste per
eliminare, e il runtime lo stava commettendo.

<!-- u 236c2060ddfe | 111 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` installa un canale che non è il DOM.** Il
  ricevitore riceve `{type, detail}` con gli STESSI nomi di tipo e le
  STESSE forme di dettaglio della famiglia del DOM: cambia il canale,
  non il contratto. È ADDITIVO -- dove un documento esiste gli eventi
  continuano ad arrivargli, quindi installare un ricevitore per
  raccogliere un registro di audit non toglie nulla a nessun
  consumatore esistente.
- **Un ricevitore NON DEVE lanciare.** L'effetto è già avvenuto quando
  la riga viene emessa, quindi un runtime NON DEVE disfarlo e NON DEVE
  riprovare. Quello che deve al chiamante è il conteggio: una riga persa
  per un ricevitore che lancia viene riferita in
  `provenanceStatus().sink_errors`.
- **Dentro il profilo, senza canale non c'è chiamata.** Quando un plugin
  dichiara `headless: true` e non ci sono né documento né ricevitore,
  `call` / `read` / `subscribe` DEVONO rifiutare con
  `provenance_unobservable` PRIMA di dispacciare. Il rifiuto nomina
  `setEventSink` come la via d'uscita.
- **Fuori dal profilo, la perdita viene CONTATA.** Un manifesto che non
  ha mai dichiarato il profilo conserva esattamente il comportamento
  della 2.6 -- la chiamata passa e la riga viene buttata -- ma la
  perdita cade in `provenanceStatus().dropped`. Contare è il pavimento;
  rifiutare trasformerebbe un aggiornamento in un cambiamento che rompe
  per ogni adottante che oggi esegue il runtime dal lato server.
- **La conferma dell'effetto è di nuovo la regola di 15.12.2.**
  L'effetto di un'azione si conferma con l'evento proprio della
  superficie, via `emitter-listen`, o leggendo stato dichiarato con
  `expect` / `diff` (sezione 18). Mai con un evento del DOM: non ce
  n'è nessuno.

<!-- u 8183dcfa95b6 | 112 19.5 What the profile does not promise | heading -->
### 19.5 Cosa non promette il profilo

<!-- u f07821c994ac | 112 19.5 What the profile does not promise | prose -->
- **Niente parlato.** Il riconoscimento e la sintesi stanno fuori da
  questa specifica (sezione 11) e questo profilo non li porta dentro.
- **Niente trasporto.** Un plugin senza schermo non è automaticamente
  remoto. Come l'agente e l'applicazione si raggiungono -- nello stesso
  processo, su un socket, attraverso una coda -- è dell'adottante,
  esattamente come era per una pagina.
- **Non è un sistema di permessi**, per la stessa ragione per cui non lo
  è il profilo del DOM: un verbo dichiarato è un segnale a livello di
  intenzione e il server continua ad autorizzare ogni chiamata.
- **Non dice che un'applicazione vocale DEBBA essere senza schermo.**
  Una pagina che esiste ed è marcata è il caso comune e il più
  economico. Questo profilo è per il caso in cui non c'è nessuna
  pagina.

<!-- u 270cdfa98570 | 112 19.5 What the profile does not promise | prose -->
Plugin di riferimento e ricevuta: `demos/v27-headless-voice/`, guidato
da `scripts/run-demo-v27-headless-voice.mjs`. Prenota un appuntamento
da un capo all'altro in un processo senza `document` e senza `window`,
caricando il runtime dall'ingresso pubblicato del pacchetto; la ricevuta
di una corsa senza schermo è una trascrizione e una traccia di audit,
non uno screenshot.

<!-- u c48006682db5 | 112 19.5 What the profile does not promise | prose -->
*Questo documento è la specifica canonica di NAC3 v2.5. Le sezioni
0-14 sono invariate rispetto alla v2.4 stabile. Le sezioni 15-18 sono
pubblicate nella v2.5; la sezione 19, nella v2.7. Le modifiche a questo file costituiscono
cambiamenti della specifica e richiedono un RFC; vedi
`CONTRIBUTING.md`.*
