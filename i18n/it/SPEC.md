---
translation_source_hash: 9e2bd6a5a81f6997bf58b862c0c91e8c3bd5dac376238fac33979ee4e649b085
translation_quality: machine_v1
translation_date: 2026-10-27
translation_engine: anthropic/claude-opus-5 (Yujin Forge)
translation_normative: false
translation_status: complete
translation_lang: it
translation_source: SPEC.md
translation_source_version: 2.11.2
translation_source_date: 2026-10-27
translation_sections: 112
translation_sections_canonical: 112
translation_units: 549
translation_units_canonical: 549
translation_canonical_url: /nac-spec/SPEC.html
---

<!-- translation-banner: produced by scripts/build-translation-banners.mjs -->

> **Traduzione automatica, non normativa.** Traduce la versione inglese come era il 2026-10-27 (NAC3 v2.11.2) e copre 112 delle 112 sezioni dell'originale di oggi. Il testo normativo è l'inglese: in caso di divergenza tra questa traduzione e l'inglese, prevale l'inglese.
>
> *Non-normative machine translation. The normative text of NAC3 is the English one.*
>
> [Leggere il testo normativo in inglese](/nac-spec/SPEC.html)

<!-- /translation-banner -->

# NAC3 -- Native Agent Contract

**Versione:** 2.11.2 (stabile -- la superficie v2.5, i ganci di estensione di plugin della v2.6 (scoperta, autodescrizione, emitter-listen), la superficie di autenticità della v2.7 (manifest verificati con HMAC, provenienza dello smistamento, il validatore che sonda, le porte di superficie di 15.12, il profilo senza schermo), il vocabolario della v2.8 (45 ruoli di superficie, 7 alias dichiarati, la tabella completa degli eventi di 6.4, e `register_role`), il vocabolario di documento della v2.9 e le foglie della v2.10: gli otto ruoli che completano una famiglia che questo documento aveva già dichiarato, più `declare_completion_event` -- la porta che permette a un host di dire quale evento conferma un ruolo canonico che il protocollo dichiara senza nessuno, e la porta della v2.11 per l'interno del canvas: la riga del canvas di disegno in 15.12 con l'indice dell'interno di 15.12.8, e il raster dichiarato fuori ambito)
**Stato:** Versione stabile. L'etichetta di distribuzione `latest` di npm punta qui; la sezione 9.1 dice cosa garantisce e cosa non garantisce una preversione. Questo documento dichiara la sua versione in esattamente un posto, la riga sopra. Gli RFC pubblicati e la loro evidenza di Livello 2 + Livello 3 sono elencati in `README.md` e `runtime/CHANGELOG.md`.
**Licenza:** Apache-2.0
**Editore:** Yujin (yujin.app)

---

## 0. Scopo

NAC3 è un contratto fra le interfacce web e gli agenti che le
guidano. Fra gli agenti ci sono gli esecutori vocali, gli intermediari
LLM, i bot RPA, gli strumenti di accessibilità e gli esecutori di test
end-to-end. Il contratto specifica:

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

NAC3 aggiunge uno strato sottile sopra il framework con cui già
renderizzi. Non sostituisce ARIA, React, Vue né il tuo design system.

---

## 1. Ruoli

Ogni elemento del DOM rilevante per un agente porta `data-nac-role`.

### 1.1 Ruoli del nucleo

I ruoli qui sotto sono il vocabolario che il protocollo dichiara dalla
v1.0, più le aggiunte che ogni riga annota:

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

### 1.2 Ruoli di superficie (v2.8)

I venti ruoli qui sopra sono il vocabolario che il protocollo
dichiarava fino alla v2.7. Non sono il vocabolario che il protocollo
*usava*: misurato su questo albero il 2026-11-25, **c'erano 67 ruoli
distinti in uso e 52 di essi non erano dichiarati in nessun posto** --
né in questa tabella, né nell'insieme dei ruoli noti al runtime, né
nella mappa degli eventi di completamento di un clic. Il runtime
emetteva già 121 eventi `nac:*` distinti, dei quali questo documento
ne nominava 16.

Quel buco non era cosmetico. `NAC.click()` scegle l'evento che
aspetta a partire dal ruolo dell'elemento, e un ruolo che non conosce
ricade sulla famiglia `action` -- quindi un clic su un widget che
risponde con `nac:map:marker_selected` aspettava cinque secondi
`nac:action:succeeded`, scadeva, e segnalava che *il widget* non aveva
confermato. Il protocollo incolpava la pagina per non parlare una
parola che il protocollo non aveva.

I ruoli qui sotto chiudono quel buco. Sono **additivi**: niente della
tabella sopra ha cambiato significato, e la promessa 3 della sezione
12 (l'insieme dei ruoli canonici non si restringe mai) resta valida.
La sezione 1.5 dichiara le sette ortografie ereditate che questo
albero aveva fatto crescere, ognuna mappata al ruolo canonico che
significa, così che nessun markup che funzionava smetta di
funzionare.

**Mappe.** L'interno di una mappa è disegnato, non marcato. L'host
indirizza ciò che gli appartiene; i pixel restano fuori portata
(sezione 15.12).

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `map` | La vista di una mappa. Il suo stato proprio (centro, zoom) è leggibile; il suo interno si raggiunge con gli elementi qui sotto, mai con coordinate dentro un id. | `<div data-nac-role="map">` |
| `map-layer` | Un livello di una mappa che si può accendere e spegnere. | `<li data-nac-role="map-layer">` |
| `map-marker` | Un punto di interesse su una mappa. | `<button data-nac-role="map-marker">` |

**Grafici.** L'unica famiglia in cui ciò che un agente ha bisogno è
*leggere*, non premere. `chart-series` è la parte operabile;
`chart-point` porta il dato ed è di sola lettura.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `chart` | L'host di un grafico. | `<figure data-nac-role="chart">` |
| `chart-series` | Una serie di un grafico. Cliccabile: accendere e spegnere una serie è l'operazione che un grafico offre. | `<li data-nac-role="chart-series">` |
| `chart-point` | Un dato di una serie. Sola lettura: è indirizzabile perché un agente possa leggere un valore che altrimenti dovrebbe dedurre dai pixel. | `<circle data-nac-role="chart-point">` |

**Calendario.**

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `calendar` | L'host di un calendario. Porta il suo stato di vista (mese / settimana / giorno), che cambia senza che nessun elemento venga operato. | `<div data-nac-role="calendar">` |
| `calendar-event` | Una voce di un calendario. | `<li data-nac-role="calendar-event">` |

**Albero.**

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `tree` | L'host di un albero. | `<ul data-nac-role="tree">` |
| `tree-node` | Un nodo di un albero. Il suo stato di espansione è `data-nac-state`, non un ruolo a parte. | `<li data-nac-role="tree-node">` |
| `tree-children` | Il contenitore che porta i figli di un `tree-node`. Esiste come ruolo perché un sottoalbero chiuso è presente nel DOM e non è operabile, che è esattamente la distinzione che un agente deve poter fare. | `<ul data-nac-role="tree-children">` |

**Timeline.** Una timeline è di solito paginata, ed è per questo che i
suoi eventi di caricamento sono normativi (sezione 6.4): un agente che
non può sentire `nac:timeline:loaded_more` segnala la prima pagina
come se fosse tutto il registro.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `timeline` | Un flusso cronologico. | `<ol data-nac-role="timeline">` |
| `timeline-item` | Una voce di una timeline. | `<li data-nac-role="timeline-item">` |

**Carousel.** L'unica famiglia in cui il protocollo deve parlare del
tempo: un carousel con autoplay cambia senza che nessuno lo tocchi,
quindi ciò che un agente ha letto un istante prima può smettere di
essere vero. La sezione 6.4 tiene `nac:carousel:advanced` (il verbo si
è compiuto) distinto da `nac:carousel:slide_changed` (lo stato si è
spostato, e può essersi spostato da solo).

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `carousel` | Un contenitore di diapositive che PUÒ avanzare da solo. | `<div data-nac-role="carousel">` |
| `carousel-slide` | Una diapositiva di un carousel. | `<li data-nac-role="carousel-slide">` |

**Live regions.** Ciò che l'agente non ha chiesto e di cui deve
accorgersi comunque. Queste mappano uno a uno su ARIA, ed è
deliberato: `docs/ACCESSIBILITY.md` afferma che ciò che rende
un'interfaccia navigabile da un agente la rende navigabile da uno
screen reader, e qui questo smette di essere una frase.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `status` | Una dichiarazione breve dello stato attuale, sostituita sul posto (ARIA `role="status"`, polite). | `<span data-nac-role="status">` |
| `log` | Un registro che solo cresce, dove le voci nuove arrivano alla fine (ARIA `role="log"`). | `<div data-nac-role="log">` |
| `toast` | Una notifica transitoria che scompare da sola. Cliccarla la scarta. | `<div data-nac-role="toast">` |
| `toast-region` | Il contenitore a cui viene aggiunto un `toast`. La stessa coppia elemento/contenitore di `data-table` e `row`. | `<div data-nac-role="toast-region">` |
| `banner` | Una notifica che persiste finché non viene scartata. | `<div data-nac-role="banner">` |
| `feedback` | L'esito di una operazione, attaccato al controllo che l'ha prodotto: uno stato, un messaggio e un errore opzionale. Più stretto di `status`, e lo legge `NAC.read_feedback()`, che è il motivo per cui è un ruolo a sé. | `<span data-nac-role="feedback">` |

**Sovrapposizioni.** Una sovrapposizione crea l'unico problema che un
agente non può aggirare da solo: ciò che stava dietro è ancora nel DOM
e non è più operabile. Un host che sovrappone DOVREBBE dichiarare
`undrivable_until` (sezione 19.1) sulle voci che copre, perché un
rifiuto nomini il cancello invece di segnalare un elemento nascosto.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `modal` | Una sovrapposizione che copre tutta la superficie che ha dietro. `confirm-dialog` è il caso particolare di un modal che chiede una conferma; `modal` è quello generale. | `<div data-nac-role="modal">` |
| `drawer` | Una sovrapposizione ancorata a un bordo. L'unico ruolo con uno stato intermedio proprio (`peek`: parzialmente aperto, e cosa sia operabile in quello stato lo dichiara l'host). | `<aside data-nac-role="drawer">` |
| `bottom-sheet` | Una sovrapposizione ancorata al bordo inferiore. | `<div data-nac-role="bottom-sheet">` |

**Controlli il cui valore non è il loro testo.** Un combobox mostra
"Argentina" e manda `AR`; uno slider mostra una posizione e manda un
numero. Questi dichiarano che il campo ha opzioni risolvibili o un
intervallo numerico, che è ciò che dice a un agente di passare per
`NAC.options()` / `NAC.set_options_resolver()` (sezione 5.1.3) invece
di digitare ciò che vede.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `combobox` | Un campo il cui testo visibile non è il suo valore. | `<input data-nac-role="combobox">` |
| `listbox` | Una lista di opzioni la cui selezione è il valore. I suoi figli sono `option`. | `<ul data-nac-role="listbox">` |
| `slider` | Un controllo di valore continuo. | `<input type="range" data-nac-role="slider">` |
| `richtext` | Un editor di testo ricco. Le sue operazioni (formato, link, menzione) non sono modifiche di valore e hanno eventi propri. | `<div data-nac-role="richtext">` |

**Schede, passi e fisarmoniche: i contenitori che mancavano al
protocollo.** Ognuna di queste tre famiglie dichiarava il suo
*controllo* e non il suo *contenuto*, quindi un agente poteva attivare
una scheda e non aveva modo di nominare ciò che era apparso.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `tablist` | Il contenitore dei controlli `tab` (ARIA `role="tablist"`). | `<div data-nac-role="tablist">` |
| `tabpanel` | Il contenuto che un `tab` rivela (ARIA `role="tabpanel"`). | `<section data-nac-role="tabpanel">` |
| `stepper` | Il contenitore degli indicatori `step`. | `<ol data-nac-role="stepper">` |
| `accordion-section` | Il contenuto che un `accordion-toggle` rivela. | `<section data-nac-role="accordion-section">` |

**Contenitori di navigazione.** Misurato, non supposto: in questo
albero `breadcrumb` sta su un `<nav>` e `pagination-control` sul
contenitore del paginatore, quindi nessuno dei due era un'ortografia
rivale di `breadcrumb-item` / `pagination-item`. Erano i contenitori,
e i contenitori non erano mai stati dichiarati.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `breadcrumb` | Il contenitore dei salti `breadcrumb-item`. | `<nav data-nac-role="breadcrumb">` |
| `pagination-control` | Il contenitore dei controlli `pagination-item`. | `<div data-nac-role="pagination-control">` |

**Identità, e lo stato dell'interfaccia stessa.** Gli ultimi due sono
quelli che contano più per un agente e quelli che è costato più dire:
la differenza fra "non ha ancora caricato", "qui non c'è niente, e
questo non è un errore" e "è fallito" è la differenza fra aspettare,
andare avanti, e segnalare un problema. Nessuno dei quattro è
cliccabile, e nessuno è nella mappa degli eventi di completamento --
metterli lì farebbe promettere a `click()` un completamento che
nessuno emette.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `avatar` | L'identità visiva di una persona o di un account. Sola lettura. | `<span data-nac-role="avatar">` |
| `presence-indicator` | La disponibilità di una persona o di un account. Cambia senza essere operata; il suo valore è in `data-nac-state`. | `<span data-nac-role="presence-indicator">` |
| `skeleton` | Un riempimento che sta dove sarà il contenuto reale. Significa **non ha ancora caricato**, mai "vuoto". | `<div data-nac-role="skeleton">` |
| `empty-state` | L'elemento mostrato al posto del contenuto quando non ce n'è. Significa **non c'è niente da mostrare, e questo non è un errore**. | `<div data-nac-role="empty-state">` |

**Struttura.** L'ultimo gruppo è quello in cui il lavoro è stato
soprattutto su ciò che NON si dichiara (gli scarti stanno nella
sezione 1.5). Questi sette sono rimasti perché ognuno è consumato da
qualcosa: tre vengono interrogati dal runtime di riferimento stesso,
uno è l'host di un verbo documentato, e uno è la porta che la sezione
15.12 ha deciso.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `list` | Una collezione ordinata. L'host di `NAC.reorder()`, il cui evento di completamento è `nac:list:reordered`. | `<ul data-nac-role="list">` |
| `row` | Una riga di una `data-table`. La legge il runtime di riferimento per collocare gli id delle celle. | `<tr data-nac-role="row">` |
| `menu` | Un menu a comparsa. **Non è un landmark `navigation`**: un menu è transitorio e copre, un landmark è permanente. | `<div data-nac-role="menu">` |
| `label` | Il nome umano di un controllo. Lo legge il runtime di riferimento quando deriva un'etichetta per un elemento che non ce l'ha. | `<span data-nac-role="label">` |
| `value` | Il valore reso di un dato. Sola lettura, e la ragione per cui esiste: un agente senza schermo (sezione 19) non ha altro modo di indirizzare un numero che sta solo sullo schermo. | `<strong data-nac-role="value">` |
| `paragraph` | Un blocco di prosa indirizzabile per la lettura. Dichiarato per la stessa ragione di `value`: sotto la sezione 19 leggere è una capacità, non un effetto collaterale dell'avere uno schermo. | `<p data-nac-role="paragraph">` |
| `canvas` | Un host il cui interno **non è nel DOM**. Un ruolo non basta per operarlo: il suo interno si raggiunge con il contratto di estensione di plugin della sezione 15, che è la porta che la sezione 15.12 ha assegnato a questa superficie. Dichiarare `canvas` senza quel contratto sarebbe promettere ciò che non si può consegnare. | `<div data-nac-role="canvas">` |

**Documento (v2.9).** Il gruppo che misurare il sito stesso di questo
progetto ha messo nella tabella. Il generatore che rende questa
specifica come pagina NAC3 dipinge questi cinque su ogni pagina che
emette -- 45 677 elementi su 526 pagine, misurato il 2026-11-27 con il
validatore pubblicato -- e fino alla v2.9 il vocabolario non li aveva,
cosi il documento che dichiara il vocabolario veniva servito marcato
con parole che esso stesso non dichiarava. Sono **additivi** e di sola
lettura: la promessa 3 della sezione 12 regge, e nessuno di essi ha un
evento di completamento (sezione 6.4).

Sono dichiarati invece di essere s-dipinti perche la struttura di un
documento e una capacita, non un ornamento. Sotto la sezione 19
leggere non e un effetto collaterale dell'avere uno schermo: un agente
senza schermo naviga la prosa per titoli, e `code` e la differenza tra
un testo che si puo riassumere e uno che va riprodotto. `list` e
`paragraph` erano gia dichiarati, quindi `list-item` e `heading`
assenti erano mezza famiglia -- ed e per questo che la misura e
tornata in decine di migliaia e non in dozzine.

| Ruolo | Significato | Esempio |
|------|---------|---------|
| `heading` | Un titolo di sezione. La sua profondita viaggia in `data-nac-level`, cosi i titoli di un documento sono un indice che un agente puo percorrere senza interpretare la prosa. | `<h2 data-nac-role="heading" data-nac-level="2">` |
| `list-item` | Una voce di una `list`. Dichiarato perche l'ospite era gia dichiarato e le sue voci sono cio che un agente indirizza. | `<li data-nac-role="list-item">` |
| `code` | Un blocco di codice, o di qualunque testo che va letto **alla lettera**. Sola lettura. La distinzione da `paragraph` e normativa per chi legge: una parafrasi di un blocco di codice e sbagliata. | `<pre data-nac-role="code">` |
| `code-inline` | La stessa promessa dentro una riga di prosa. Dichiarato separatamente da `code` perche comprimere gli spazi e corretto per uno e sbagliato per l'altro. | `<code data-nac-role="code-inline">` |
| `note` | Un inciso: un'osservazione che appartiene alla pagina ma non al suo flusso principale. Sola lettura. | `<blockquote data-nac-role="note">` |

**Le foglie di un host dichiarato (v2.10).** Otto parole, e ognuna di
esse è il membro che mancava a una famiglia che questo documento aveva
già dichiarato. Ogni riga porta la misura di come il suo concetto è
scritto OGGI in questo albero, presa il 2026-11-28 sulle 307 pagine
tracciate fuori da `docs/`.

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

Tutti e otto sono **additivi** (promessa 3 della sezione 12). Sette
sono di sola lettura e non hanno evento di completamento, perciò sono
nell'elenco di 6.4; `menu-item` è quello che viene operato, e risponde
con il contratto `action` per la stessa ragione di `button`. **Nulla
viene deprecato:** una pagina che scrive `option` per le voci del suo
menu continua a funzionare esattamente come prima.

Un candidato è stato considerato e **non** dichiarato, e resta
registrato qui perché la domanda non venga riaperta come se fosse una
dimenticanza: `validation-message`. La parola per questo è `feedback`,
che `NAC.read_feedback()` consuma già e che la v2.8 ha mantenuto di
proposito come ruolo a sé. Due parole per un concetto è la deriva che
le sette grafie di 1.5 esistono per chiudere.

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

### 1.3 Ruoli sconosciuti

I ruoli fuori da questo elenco sono riservati per usi futuri. Un
runtime NAC-strict DOVREBBE rifiutare i ruoli sconosciuti al momento
della registrazione (v2.2). Un runtime NAC-permissive PUÒ trattare i
ruoli sconosciuti come `action` per compatibilità con il passato (il
comportamento predefinito in v1.9 e v2.0).

Questa tabella è l'elenco normativo, ed è pubblicata come dato: il
catalogo leggibile da una macchina in `api/latest/contract.json` porta
tutti i ruoli che il runtime di riferimento accetta, ciascuno marcato
con `declared_in_spec_table` perché i due elenchi si possano
confrontare senza leggere prosa. Coincidono alla v2.5. Ogni divergenza
futura è visibile in quel marcatore, invece di restare nascosta in una
differenza di opinione fra un documento e un'implementazione.

### 1.4 Registrare un ruolo (v2.8)

Le sezioni 1.1 e 1.2 sono un vocabolario **chiuso**, e la sezione 1.3
dice cosa fa un runtime con una parola che non ne fa parte. Quella
chiusura è ciò che rende un ruolo degno di essere letto: un agente che
incontra `data-nac-role="action"` sa cosa significa senza chiederlo
alla pagina.

Significava anche che estendere il vocabolario richiedeva di
modificare questo documento, il runtime di riferimento, il validatore
statico e nove traduzioni -- quindi nessuno fuori da questo
repository poteva farlo. Non è un limite teorico. È la causa misurata
dei cinquantadue ruoli non dichiarati che questa versione ha
assorbito: a qualcuno serviva una parola, l'unica porta aperta era
scriverla nell'HTML, e nessuna regola confrontava il markup con il
vocabolario, quindi ha funzionato per quattro anni.

Dalla v2.8 c'è una porta:

```js
NAC.register_role('gantt-bar', {
  events:    ['nac:gantt:bar_moved'],  // its completion event
  describes: 'one bar of a Gantt chart',
  plugin:    'scheduling'
});
```

Da quella chiamata in avanti, dentro quella pagina: il validatore di
manifesti accetta il ruolo invece di segnalare
`manifest_role_unknown`, `NAC.click()` aspetta `nac:gantt:bar_moved`
invece di ricadere sulla famiglia `action` e scadere, e `NAC.roles()`
segnala il ruolo con `source: "registered"`, così che un consumatore
possa sempre dire da quale metà del contratto viene una parola.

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

**La metà statica, e perché non è opzionale.** Un ruolo registrato
esiste solo mentre la pagina è caricata, e `npx nac3 lint` gira senza
pagina: legge file. Un ruolo dichiarato in JavaScript gli è
invisibile, quindi il lint segnalerebbe una pagina come sbagliata per
aver usato un ruolo che quella pagina stessa dichiara. Far eseguire al
lint la pagina che valida non è un'opzione -- un validatore che esegue
il suo soggetto ha smesso di essere un validatore. Quindi una pagina
che registra ruoli li dichiara una seconda volta, in un
`nac3.roles.json` che il lint può leggere:

```json
{
  "roles": [
    { "role": "gantt-bar",
      "events": ["nac:gantt:bar_moved"],
      "describes": "one bar of a Gantt chart" }
  ]
}
```

Due dichiarazioni dello stesso fatto è esattamente l'asimmetria
produttore/consumatore che il resto di questa versione si è dedicato a
togliere, quindi non è lasciata alla buona volontà: il lint segnala
`role_registration_undeclared` quando una pagina chiama
`register_role` per un ruolo che il suo `nac3.roles.json` non porta, e
`role_registration_orphan` nella direzione opposta. Un ruolo
registrato è **dell'ambito della pagina**: non è una proposta di
aggiungere una parola a questo documento, e non porta nessuna delle
garanzie di stabilità della sezione 12.

### 1.4.1 Dichiarare un evento di completamento (v2.10)

La sezione 6.4 nomina i ruoli canonici che **non hanno un evento di
completamento proprio**, e dice che l'assenza fa parte del contratto e
non è una dimenticanza. Lo è -- e aveva un costo che nessuno aveva
misurato fino al 2026-11-28: dei settanta ruoli della v2.9,
ventiquattro avevano un evento di completamento e quarantasei no, e
cinque di quei quarantasei sono cliccabili in qualunque applicazione
reale -- `row`, `list-item`, `menu`, `chart-point`, `timeline-item`.
Un agente che cliccava uno di essi aspettava `default_timeout_ms`
intero, cinque secondi, e poi riceveva un rifiuto.

Il rifiuto era **corretto**. Questo protocollo non ha un evento per la
selezione di una riga, e dichiararne uno qui sarebbe stato il difetto
peggiore: un evento che questo documento nomina e che il runtime non
emette è esattamente ciò che una corsa di conformità deve rifiutare
(sezione 10), e in questo repository lo rifiuta un lucchetto.

L'host è quello che sa quale evento innesca il suo widget. Così il
contratto di completamento riceve lo stesso tipo di porta che il
vocabolario dei ruoli ha ricevuto in 1.4:

```js
NAC.declare_completion_event('row', ['nac:dt:selection_changed']);
// from here on, NAC.click() on a row resolves on that event
// instead of waiting for one nobody sends.
```

Si conservano al massimo due eventi, successo e poi fallimento, che è
la forma di ogni riga di 6.4. La dichiarazione è dell'**ambito della
pagina**, come un ruolo registrato: non è una proposta di spostare una
parola in questo documento, e non porta nessuna delle garanzie di
stabilità della sezione 12. `NAC.roles()` la riporta sotto
`host_click_events`, separata da `click_events` perché un consumatore
non debba mai indovinare da quale metà del contratto è venuta una
risposta.

**Che cosa rifiuta, e perché ogni rifiuto non è negoziabile:**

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

Ridichiarare lo stesso ruolo con gli stessi eventi è idempotente --
una pagina che dichiara a ogni render non deve fallire alla seconda.
Ridichiararlo con eventi **diversi** solleva: due risposte a *che cosa
conferma questo ruolo* in una pagina è la deriva che questa porta
esiste per evitare.

Questo verbo non tocca nessun elemento, perciò funziona sotto il
profilo senza schermo della sezione 19. Emette
`nac:completion_event_declared` (6.4), per la stessa ragione per cui
1.4 emette `nac:role_registered`: una dichiarazione che non lascia
traccia è invisibile a un audit (sezione 7).

**Che cosa non è cambiato.** Un host che non dichiara nulla ottiene
esattamente il comportamento della v2.9: `click()` continua a
cliccare, continua ad ascoltare la famiglia `action`, e continua a
dire nel suo scadere quale delle due cose è successa. Questa versione
aggiunge una porta; non sposta un comportamento predefinito.


---

## 1.5 Alias dichiarati

Sette ortografie erano in uso in questo albero per ruoli che avevano
già un nome, o per concetti che non sono ruoli. Si dichiarano qui
invece di cancellarle, per la ragione che dà la sezione 12: un'ortografia
che una volta ha funzionato continua a funzionare. Il runtime risolve
un alias al suo ruolo canonico prima che qualunque altra cosa lo
guardi; il lint statico segnala `dom_role_legacy_spelling` (severità
`warn`) perché un albero possa essere migrato di proposito invece che
tutto in una volta.

| Ortografia in uso | Ruolo canonico | Perché non è un ruolo a sé |
|-----------------|----------------|----------------------------|
| `treenode` | `tree-node` | Ogni ruolo canonico di più di una parola della sezione 1 porta il trattino (`breadcrumb-item`, `accordion-toggle`, `sort-control`, `data-table`, `drop-target`). L'ortografia senza trattino era l'eccezione, non un concetto diverso. |
| `timeline-entry` | `timeline-item` | Il suffisso `-item` è già canonico due volte (`breadcrumb-item`, `pagination-item`). Un suffisso per "uno di questi", non due. |
| `input` | `field` | `field` è il ruolo canonico per qualunque cosa l'utente digiti o commuti, e lo è dalla v1.0. |
| `textbox` | `field` | Lo stesso. Il nome del ruolo in ARIA è `textbox`; il nome del ruolo in NAC3 è `field`, e la sezione 1 è l'autorità sui nomi di ruolo di NAC3. |
| `panel` | `region` | Un'area nominabile dentro una sezione è una `region`. `panel` ne era una seconda parola. |
| `fab` | `action` | Un pulsante di azione flottante è un pulsante. Dove flotta è presentazione; il contratto è `action`. |
| `dropzone` | `drop-target` | `drop-target` è canonico dalla 1.6.2 ed è quello che `NAC.drag_drop()` risolve. |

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

Quattro concetti sono stati scartati di netto invece di diventare
alias, perché niente nell'albero li usava e inventargli un ruolo
sarebbe stato il contrario di questo lavoro: un pixel, una coordinata,
uno scostamento di vista e un fotogramma sono **argomenti**, non nomi.
La sezione 15.12 lo ha già deciso: un istante, una coordinata o
un'area viaggiano come argomento di un verbo e mai come parte di un
id.

---

## 2. Nomi

Ogni elemento risolvibile da un agente porta `data-nac-id`. L'id è:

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

Prefissi di id riservati (dalla 2.1):

| Prefisso | Riservato per |
|--------|--------------|
| `tab.` | Pulsanti di scheda. Il ruolo DEVE essere `tab`. |
| `modal.` | Elementi con ambito modale. Il ruolo è quello del widget foglia. |
| `field.` | Forma abbreviata di un campo di modulo. Il ruolo DEVE essere `field` oppure `option`. |
| `confirm.` | Finestre di conferma. |

---

## 2.5 Il vocabolario di attributi (v2.10)

`data-nac-*` è riservato a questo protocollo. Le due tabelle qui sotto
dichiarano ogni attributo che il runtime di riferimento legge da un
documento o scrive su un documento, e insieme sono il vocabolario di
attributi completo di questa versione -- nello stesso senso in cui la
sezione 1 è il vocabolario di ruoli completo.

Un attributo che non sia in queste tabelle non fa parte del contratto:
il runtime non lo legge, e una versione successiva PUÒ prendere il
nome.

Solo `data-nac-id` (sezione 2) e `data-nac-role` (sezione 1) sono
obbligatori su un elemento risolvibile da un agente. Tutti gli altri
attributi sono opzionali e li legge la singola primitiva che ne ha
bisogno, nominata nella sua riga.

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

### 2.5.1 Attributi che il runtime legge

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

### 2.5.2 Attributi che il runtime scrive

Riservati. Il runtime li registra sul documento; un autore NON DEVE
scriverli, e nessuna primitiva li rilegge.

| Attributo | Cosa ci registra il runtime |
|---|---|
| `data-nac-date` | La data che rappresenta una cella di calendario. |
| `data-nac-irreversible` | Posto dalla derivazione brownfield su un'azione che ha giudicato irreversibile. |
| `data-nac-parent` | La catena di antenati che la derivazione brownfield ha registrato per un elemento. |
| `data-nac-peek-pct` | L'altezza a cui è stato aperto un cassetto che sbircia. |
| `data-nac-section-visited` | Posto per 1500 ms dopo `go_to_section()` perché il CSS dell'ospite possa evidenziare una sezione anche quando lo scorrimento non fa nulla. |
| `data-nac-view` | La vista che sta mostrando un calendario. |
| `data-nac-zoom` | Lo zoom a cui è stato collocato un segnaposto di mappa. |

---

## 3. Verbi

Un elemento con `data-nac-role="action"` PUÒ portare
`data-nac-action="<verb>"` che nomina ciò che fa. Il verbo è un
identificatore libero in snake-case concordato fra host e agente. Verbi
comuni:

`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

`NAC.click_by_verb(plugin, verb)` risolve un verbo all'unica azione
sotto quel plugin e ci fa clic. Che più azioni condividano lo stesso
verbo sotto un unico plugin è un errore di manifesto (lint:
`duplicate_verb`).

---

## 4. Manifesto

Ogni plugin PUÒ registrare un manifesto tramite:

```js
NAC.register({
  plugin_slug: 'invoice',
  version:     '1.0.0',
  nac_version: '2.1',
  elements: [
    { id: 'invoice.save', role: 'action',
      actions: [{ verb: 'save', label_i18n: { es: 'Guardar', en: 'Save', ... } }],
      label_i18n: { es: 'Guardar factura', en: 'Save invoice', ... } },
    ...
  ],
  tabs: [
    { nac_id: 'tab.lines', label_i18n: { es: 'Lineas', en: 'Lines' } },
    ...
  ],
  fields: [
    { id: 'field.client_name', type: 'text', required: true,
      label_i18n: { es: 'Cliente', en: 'Customer' } },
    ...
  ],
  data_tables: [...]
});
```

Il manifesto è la fonte di verità rivolta all'agente. Un intermediario
LLM che decide che "l'utente ha detto 'guardar'" consulta il manifesto
del plugin, trova il verbo `save` ed emette
`NAC.click_by_verb('invoice', 'save')`.

### 4.1 Campi obbligatori

- `plugin_slug` -- corrisponde al `data-nac-plugin` dell'elemento host.
- `nac_version` -- la versione di NAC3 con cui questo manifesto
  dichiara di essere conforme. Il runtime rifiuta i manifesti che
  dichiarano una versione più alta della propria.

### 4.2 Campi facoltativi

- `elements[]` -- il catalogo dei widget con nome. Ogni voce DEVE avere
  `id` e `role`.
- `tabs[]` -- un array di primo livello separato, per le schede.
  Equivale a voci di `elements[]` con `role:'tab'`. Entrambe le forme
  sono valide.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` --
  sottocollezioni tipizzate; stessa semantica di `elements[]` filtrato
  per ruolo. Le demo scelgono la forma che si legge meglio per una
  persona.

#### `undrivable_until` -- una superficie con cancello, dichiarata (2.7.0)

Una voce di `elements[]` PUÒ portare `undrivable_until: '<nac_id>'`:
l'id dell'elemento che va azionato prima di questo. È la dichiarazione
onesta di una superficie dipinta e dichiarata che però vive dietro un
pannello chiuso, un cassetto richiuso o un passo non ancora raggiunto.

```js
elements: [
  { id: 'chat.toggle', role: 'action', actions: [{ verb: 'open' }] },
  { id: 'chat.send',   role: 'action', actions: [{ verb: 'send' }],
    undrivable_until: 'chat.toggle' }
]
```

Da questo seguono tre cose, e nessuna allenta niente:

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

Senza il campo niente cambia, quindi ogni manifest pubblicato prima
della 2.7.0 conserva il comportamento che aveva. Il campo è stato
aggiunto perché la pagina di presentazione di questo progetto non
aveva modo di esprimerlo: il sondaggio ha segnalato sette
segnalazioni corrette e inutili per un pannello di chat che è chiuso
di proposito, e le sole alternative erano smettere di dichiarare la
superficie -- peggio per l'agente -- o smettere di dipingerla fino
all'apertura, che vuol dire riscrivere un widget pubblicato (audit
N-39).

### 4.3 i18n

Ogni `label_i18n` DEVE coprire tutte le 10 locale di NAC3:

```
es, en, pt, fr, ja, zh, hi, ar, de, it
```

`i18n_strict: 'permissive'` su `NAC.autoRegister.watch()` ammette una
copertura parziale durante una migrazione brownfield; i manifesti di
produzione dovrebbero pubblicare tutte le 10 locale.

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

#### 4.3.1 Su che cosa ricade il requisito delle dieci locale

Il requisito qui sopra ricade sul **manifesto di chi adotta**: la mappa
`label_i18n` che un agente legge per nominare un elemento nella lingua
dell'utente. NON ricade sulla lingua di questo documento, e niente in
NAC3 obbliga un'implementazione a pubblicare la propria documentazione
in dieci lingue.

#### 4.3.2 Lingua normativa di questa specifica

Il testo normativo di NAC3 è quello **inglese**: il `SPEC.md` nella
radice del repository della specifica, reso in
`https://yujin.app/nac-spec/SPEC.html`.

La specifica è pubblicata anche come traduzioni automatiche sotto
`i18n/<locale>/SPEC.md`. Quelle traduzioni sono **non normative**. Ognuna
dichiara, in un cartello che il lettore vede e in un frontmatter
leggibile da una macchina, quale revisione inglese traduce e quanta ne
copre; il cartello è obbligatorio, e una traduzione pubblicata senza
cartello è un difetto della pubblicazione, non della traduzione. Quando
una traduzione e il testo inglese non concordano, vale il testo inglese,
e una dichiarazione di conformità è una dichiarazione rispetto al testo
inglese.

Una traduzione in ritardo rispetto all'inglese **non blocca mai la
pubblicazione dell'inglese**. Il testo normativo esce quando è pronto;
una traduzione vecchia viene segnalata, unità per unità, e la versione
parte. Nove artefatti automatici non hanno potere di veto sul documento
che traducono. Fino alla 2.5.1 le nove coprivano 34 delle 83 sezioni e
niente lo diceva; ora vengono prodotte da un archivio per lingua, e la
procedura è `docs/TRANSLATION_PASS.md`.

---

## 5. API pubblica

### 5.1 Imperativa

```ts
NAC.click(nac_id: string, opts?: ClickOpts): Promise<{ok: true}>
NAC.click_by_verb(plugin: string|null, verb: string, opts?): Promise<...>
NAC.fill(nac_id: string, value: string|number|boolean): Promise<...>
NAC.select(nac_id: string, value: string): Promise<...>
NAC.tab(plugin: string, tab_key: string): Promise<...>
NAC.tab_by_label(plugin: string|null, label: string): Promise<...>
NAC.go_to_section(nac_id: string): Promise<...>
NAC.drag_drop(source_id, target_id, opts?: {to_index?: number}): Promise<...>
NAC.set_mode(mode: 'modal'|'maximized'|'new_tab'|'new_window'): void
NAC.screenshot(): Promise<string>  // data URL
NAC.bindAction(el, handler, {plugin, action_id}): () => void  // v2.2
```

### 5.1.1 Aiuto alla conformità (v2.2)

`NAC.bindAction(el, handler, ctx)` è il modo conforme alla specifica di
collegare un gestore di clic. Emette `nac:action:succeeded` (oppure
`:failed`) automaticamente dopo l'esecuzione del gestore (sincrono, con
eccezione o Promise). Restituisce una funzione per scollegarlo. Usalo
invece di un `addEventListener('click', ...)` nudo ogni volta che
l'host lo permette; il codice brownfield può continuare a emettere
l'evento a mano come prima.

### 5.1.3 Editor di campo (v2.3)

`NAC.edit_field(nac_id)` apre una finestra modale che permette a una
persona (o a un agente a suo nome) di modificare qualsiasi campo di
testo con strumenti in stile elaboratore di testi:

```ts
NAC.edit_field(nac_id: string): Promise<{ok:true}>
```

La finestra si registra sotto `plugin_slug='nac_editor'` con questi
verbi invocabili da NAC3:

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

Esc chiude (annulla). Ctrl/Cmd+Invio salva. Un clic sullo sfondo
dell'overlay annulla.

La sezione 13 della specifica formalizzerà il contratto nella v2.3; il
runtime v2.2 pubblica un'implementazione di riferimento funzionante
perché chi adotta possa collegarla già oggi. Disponibile su qualsiasi
campo tramite:

```js
NAC.edit_field('invoice.client_name');
// or by intermediary:
NAC.click_by_verb('myplugin', 'edit_field', { nac_id: 'invoice.client_name' });
```

### 5.1.4 Payload dell'azione + invoke (v2.3)

Le azioni di NAC v2.2 sono del tipo clic-e-via: un agente innesca
`NAC.click(id)` oppure `NAC.click_by_verb(plugin, verb)` e l'host fa
quello che fa. Funziona per le azioni di verbo e stato (`save`,
`cancel`, `submit`, `delete`) ma crolla quando un'azione ha bisogno di
**dati** dall'agente -- `utter(text)`, `search(query)`,
`send_message(body)`, `upload(file)`, `schedule(date)`,
`translate(text, target_lang)`. L'host non ha modo di ricevere il
payload dell'agente tramite un clic sintetico.

La v2.3 chiude quel buco. Il contratto è additivo: i verbi in stile
clic continuano a funzionare senza cambiamenti.

```ts
NAC.invoke(action_id: string, payload: object, opts?: { timeout?: number })
  : Promise<{ok: true, request_id: string, ack: object|null}>

NAC.utter(action_id: string,
          opts: { text: string, lang?: string, voice?: string, metadata?: object })
  : Promise<{ok: true, request_id: string, ack: object|null}>
```

`NAC.invoke` invia un `CustomEvent` `nac:action:requested`
sull'elemento host (risale fino a document) con:

```ts
detail: {
  action_id:  string,    // canonical nac_id of the host element
  verb:       string,    // payload.verb || el's data-nac-action
  payload:    object,    // arbitrary, action-specific
  plugin:     string|null,
  request_id: string,    // correlation token assigned by the runtime
  ts:         number,    // Date.now()
}
```

L'host ascolta `nac:action:requested`, elabora il payload ed emette
`nac:action:succeeded` (oppure `nac:action:failed`) con lo stesso
`request_id` nel dettaglio. Il runtime correla per `request_id` e
risolve la Promise dell'agente.

Il timeout predefinito è di **30 secondi** (contro 5 s per il clic). Si
cambia con `opts.timeout`. Alla scadenza la Promise viene rifiutata con
`NacError('timeout', ...)`. Come per il clic, una scadenza significa un
fallimento reale: chi chiama DEVE trattarla come tale, a meno che non
abbia la prova dell'effetto per un altro canale.

`NAC.utter(id, opts)` è la scorciatoia ergonomica per il verbo con
payload più comune. Equivale a:

```js
NAC.invoke(id, { verb: 'utter', text: opts.text, lang: opts.lang });
```

#### Dichiarazione nel manifesto

Un'azione che porta un payload dichiara lo schema di quel payload nella
sua voce di manifesto, per tracciabilità e per gli strumenti:

```js
NAC.register({
  plugin_slug: 'atlas_pro_ad',
  version:     '2.1.0',
  nac_version: '2.3',
  elements: [
    { id: 'atlas_pro_ad.mic', role: 'action',
      actions: [
        { verb: 'listen' },
        { verb: 'utter',
          payload_schema: {
            text: { type: 'string', required: true, max: 4000 },
            lang: { type: 'string',
                    enum: ['en','es','pt','fr','it','de','ja','zh','hi','ar'] }
          },
          label_i18n: { es:'Decir', en:'Utter', /* ... 10 locales */ } }
      ],
      label_i18n: { /* ... */ } }
  ]
});
```

`payload_schema` è **informativo alla v2.5**, e il runtime di
riferimento non lo legge affatto: il campo viene accettato in un
manifesto, viaggia in `NAC.manifest()` e non viene mai validato contro
nulla. `NAC.STRICT_VALIDATION` -- il cui valore predefinito è
effettivamente passato a `true` nella 2.3.0 -- copre soltanto i
riscontri di ruolo del manifesto e del DOM; non ha mai coperto i
payload. Quindi un agente NON DEVE supporre che un payload sia stato
verificato perché è stato dichiarato uno schema: oggi l'unica
validazione che avviene è quella che fa l'agente prima di inviare.

Gli schemi sono volutamente semplici (un sottoinsieme con la forma di
JSON-Schema) perché un runtime possa validare senza imbarcare un
validatore JSON-Schema completo, e quella resta l'intenzione di
progetto per quando il requisito verrà applicato.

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

#### Semantica dello stato disabilitato (correzione v2.3 arrivata da alpha.2)

`NAC.invoke` NON rifiuta quando l'elemento di destinazione ha impostato
`disabled` oppure `aria-disabled='true'`. L'attributo HTML `disabled` è
una protezione del clic a livello di interfaccia; `invoke` è una
richiesta logica che porta un payload, non un clic sintetico. Gli host
che hanno bisogno di rifiutare un invoke in base allo stato
dell'interfaccia DEVONO farlo nel loro ascoltatore di
`nac:action:requested` ed emettere `nac:action:failed` con un codice di
errore che significhi qualcosa.

`NAC.click`, al contrario, rifiuta ANCORA sugli elementi disabilitati
(la semantica del clic è preservata). Copertura di test:
`runtime/test/v23-invoke.mjs` T7/T8/T9.

#### Conformità: gli host che supportano invoke DEVONO

1. Dichiarare `actions[].payload_schema` nella voce del manifesto.
2. Ascoltare `nac:action:requested` (oppure usare un ascoltatore
   generico che filtri per `detail.action_id` + `detail.verb`).
3. Emettere `nac:action:succeeded` -- con `detail.request_id`
   restituito uguale -- dopo l'elaborazione, oppure
   `nac:action:failed` (con il codice in `detail.error`) in caso di
   fallimento.
4. MAI emettere un evento `:succeeded` con un `request_id` che non
   hanno ricevuto (evita l'incrocio fra invocazioni concorrenti).

Gli host che NON supportano invoke continuano a funzionare normalmente
con `NAC.click()` e `NAC.click_by_verb()`. Gli agenti che chiamano
`NAC.invoke()` contro un host senza una voce
`actions[].payload_schema` riceveranno comunque un `request_id`, ma il
runtime non può garantire la consegna; il timeout scatta dopo 30 s.

#### Perché questo conta

L'intera superficie agentica smette di essere "un elenco di pulsanti" e
diventa "un elenco di pulsanti + input strutturati". Un annuncio vocale
diventa invocabile con NAC.invoke. Una barra di ricerca diventa
invocabile con NAC.invoke. Un caricamento di file diventa invocabile con
NAC.invoke. Stesso protocollo, stessa provenienza, stessa semantica di
conferma.

Il primo adottante di riferimento è **Atlas Pro**: il suo elemento
`atlas_pro_ad.mic` dichiara sia il verbo `listen` (solo clic, quello
che già c'era) sia `utter` (con payload). Lo stesso ciclo
conversazionale di `/parse` + `/tts` guida in entrambi i casi; gli
agenti che hanno il riconoscimento vocale chiamano `listen`, quelli che
hanno un proprio modello linguistico chiamano `utter`.

#### Modalità future (previste, senza cambio di specifica)

`invoke` è volutamente agnostico rispetto alla modalità, perché le
famiglie di input che arriveranno si innestino senza rompere il
contratto:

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

Ogni modalità segue lo stesso protocollo di eventi
`nac:action:requested` -> `nac:action:succeeded` / `:failed`, la stessa
correlazione per `request_id`, la stessa semantica di timeout. Il
runtime resta piccolo; il vocabolario dei verbi cresce per convenzione
fra host e agenti. Le scorciatoie ergonomiche (`NAC.utter`,
`NAC.search`, `NAC.watch`, ecc.) si possono aggiungere più tardi senza
rispecificare nulla, perché ognuna è un involucro sottile sopra
`invoke`.

### 5.1.5 Risoluzione nello shadow DOM -- radici aperte (v2.3)

Il runtime risolve i riferimenti `data-nac-id` attraverso le radici
shadow aperte, in modo ricorsivo. Una pagina può montare Web Components
con `attachShadow({mode:'open'})`, mettere attributi `data-nac-*` su
elementi dentro l'albero shadow, e qualsiasi chiamante NAC3
(`NAC.click`, `NAC.fill`, `NAC.invoke`, ecc.) risolve la destinazione
in modo trasparente.

#### Algoritmo di risoluzione

Per un selettore `S` (tipicamente `[data-nac-id="..."]`) contro una
radice `R` (tipicamente `document`):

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

#### Propagazione degli eventi

Gli eventi emessi da host dentro radici shadow DEVONO impostare
`composed: true` perché gli ascoltatori a livello di document li
ricevano. Il runtime di NAC3 emette già tutti i propri eventi con
`composed:true`; il codice dell'host che emette eventi `nac:*` a mano è
responsabile della stessa cosa. Senza `composed:true` l'evento si
ferma al confine dello shadow e il meccanismo di correlazione del
runtime non lo vede mai.

#### Responsabilità di chi scrive il componente

Chi scrive il componente deve:

1. Mettere `data-nac-id`, `data-nac-role`, `data-nac-action` sugli
   elementi operabili dentro la radice shadow.
2. Impostare `composed:true` su qualsiasi evento personalizzato che
   l'host emetta per segnalare un contratto NAC3
   (`nac:action:succeeded`, `nac:field:changed`, ecc.).
3. Evitare `<slot>` per gli elementi che devono restare isolati nello
   shadow -- i nodi messi in uno slot vivono nel light DOM e vengono
   risolti lì.

Per le radici shadow aperte non serve nessun suggerimento nel manifesto
né nessuna attivazione nel runtime; la risoluzione è automatica.

#### Implementazione di riferimento

Il runtime di riferimento espone due aiuti interni,
`_deepQuery(selector, root)` e `_deepQueryAll(selector, root)`, che
fanno il percorso. Gli aiuti pubblici `NAC.click`, `NAC.fill`,
`NAC.invoke`, `NAC.describe`, ecc., passano tutti dalle varianti
profonde.

#### Demo e test

- `example-v23-shadow-open.php` -- demo di shadow aperto annidato a 1,
  2 e 3 livelli.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- copertura unitaria,
  compreso il limite di profondità.

### 5.1.6 Risoluzione nello shadow DOM -- radici chiuse, esposizione volontaria (v2.3)

Le radici shadow chiuse (`attachShadow({mode:'closed'})`) sono opache
da fuori il codice di chi ha scritto il componente: è un confine di
sicurezza del browser, non una decisione di NAC3. NAC3 non può arrivare
dentro se chi ha scritto il componente non espone volontariamente una
superficie interrogabile tramite il contratto qui sotto.

#### Il contratto di interfaccia `el.nac3`

Un elemento personalizzato PUÒ esporre un oggetto di interfaccia sul
proprio host, tramite un getter chiamato `nac3`:

```ts
interface NAC3HostInterface {
  query(selector: string): Element | null;        // MANDATORY
  queryAll(selector: string): Element[];          // RECOMMENDED
  describe?(): Array<{                            // OPTIONAL
    id:    string;
    role:  string;
    action?: string;
    label?: string;
  }>;
}
```

I componenti aderiscono implementando il getter. I componenti che NON
aderiscono restano inaccessibili ai chiamanti NAC3 (le loro parti
interne restano private, come il browser intende).

#### Semantica della risoluzione

Durante `_deepQuery(selector)`, per ogni elemento visitato `el` con
`el.shadowRoot === null`:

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

#### Forma del dettaglio degli eventi di errore

Dettaglio di `nac:shadow_blocked`:

```ts
{
  host:   Element,     // the closed-shadow host
  reason: 'exposure_threw' | 'not_exposed',
  ts:     number       // Date.now()
}
```

Dettaglio di `nac:shadow_protocol_violation`:

```ts
{
  host:           Element,
  message:        string,            // diagnostic message
  value_snapshot: string,            // truncated value preview
  ts:             number
}
```

Entrambi gli eventi risalgono (`bubbles: true`) e attraversano i
confini dello shadow (`composed: true`). La deduplicazione è per host,
tramite un WeakSet tenuto dal runtime; uno stesso host emette ciascun
evento **al massimo una volta per caricamento di pagina**.

#### Perché è volontaria

L'opacità dello shadow chiuso è imposta dal browser. Anche se NAC3
definisse un meccanismo non volontario, il browser lo impedirebbe.
L'esposizione volontaria lascia a chi scrive il componente il controllo
completo di come appare la sua superficie pubblica per gli agenti.

Il costo è l'adesione componente per componente; il beneficio è che gli
agenti conformi a NAC3 funzionano contro design system con componenti a
shadow chiuso (Salesforce Lightning, alcuni componenti di GitHub
Primer, widget sensibili per sicurezza) senza codice adattatore per
componente.

#### Demo e test

- `example-v23-shadow-closed.php` -- il caso positivo
  (`<todo-card-closed-exposed>`) e quello negativo
  (`<todo-card-closed-blind>`) uno accanto all'altro, con pannelli di
  verdetto + registro eventi in tempo reale.
- `runtime/test/v23-shadow.mjs` T4-T9 -- copertura unitaria di ogni
  famiglia di eventi di errore, più la semantica di deduplicazione.
- `guides/SHADOW_DOM_CLOSED.md` -- guida per chi scrive componenti.

### 5.1.7 Capacità consapevoli dell'autorizzazione (v2.3)

NAC3 v2.3 permette al manifesto di dichiarare, azione per azione, quali
capacità sono richieste, e con questo blocca `NAC.click` e `NAC.invoke`
prima dell'invio. L'agente riceve un rifiuto rapido
(`code='capability_required'`) invece di un andata e ritorno che
fallisce sul server.

#### Dichiarazione nel manifesto

Un requisito di capacità si attacca al livello dell'elemento o al
livello del verbo. Se ci sono entrambi, vince quello del verbo.

```js
NAC.register({
  plugin_slug: 'fin',
  version:     '1.0.0',
  nac_version: '2.3',
  elements: [
    // Element-level (covers all verbs on this id).
    { id: 'fin.invoice.delete', role: 'action',
      requires_capability: 'finance.delete_invoice',
      actions: [{ verb: 'delete' }] },

    // Verb-level (more granular).
    { id: 'fin.invoice.edit', role: 'action',
      actions: [
        { verb: 'edit',
          requires_capability: 'finance.edit_invoice' },
        { verb: 'view',
          /* no capability -> always allowed */ }
      ] },

    // Array value: OR semantics.
    // ("at least one of these capabilities matches")
    { id: 'fin.invoice.approve', role: 'action',
      requires_capability: ['finance.approve',
                            'finance.admin'],
      actions: [{ verb: 'approve' }] }
  ]
});
```

Per una semantica di E logico ("all'utente servono TUTTE queste
capacità"), dichiarale una per una tramite azioni bloccate separate,
oppure componi sull'host nell'ascoltatore di `nac:action:requested`.

#### API pubblica

```ts
NAC.setCapabilities(caps: string | string[] | null): void
NAC.grantCapability(cap: string): void
NAC.revokeCapability(cap: string): void
NAC.userCapabilities(): string[]
```

`setCapabilities` sostituisce l'insieme intero (usalo per il login o il
rinnovo della sessione). `grantCapability` / `revokeCapability` sono
incrementali. `userCapabilities` restituisce un array con
un'istantanea. `setCapabilities(null)` svuota l'insieme.

Gli host chiamano questi metodi ogni volta che cambia il ruolo
dell'utente. L'insieme vive nel runtime; non serve ricaricare nessun
manifesto.

#### Semantica del blocco

Prima dell'invio, `NAC.click(id)` e `NAC.invoke(id, payload)` cercano
la voce di manifesto corrispondente (elemento + verbo), leggono
`requires_capability` e chiamano `_hasCapability`:

- Nessun requisito dichiarato -> consentito.
- Requisito dichiarato e l'insieme corrente lo soddisfa -> consentito.
- Requisito dichiarato e l'insieme corrente NON lo soddisfa -> rifiuto
  con `NacError('capability_required', ...)` E emissione di
  `nac:command:rejected` con
  `detail.reason='capability_required'`.

Il blocco scatta DOPO i controlli di `not_found` / `disabled` /
`hidden` su `click`, perché emerga il fallimento più specifico. Su
`invoke`, il blocco scatta prima che parta l'evento di richiesta
(l'host non vede mai un tentativo non autorizzato).

#### Perché questo conta

Senza il blocco, un agente che chiama `NAC.click('finance.delete')` o
riesce (nessun blocco di autorizzazione -> falla di sicurezza) o
fallisce sul server con un 403 diversi secondi dopo. Con il blocco,
l'agente scopre in modo sincrono che gli manca la capacità e può
reagire come si deve (chiedere un altro percorso, chiedere
un'elevazione di permessi, mostrare il vincolo all'utente).

Questo completa -- non sostituisce -- l'autorizzazione sul server. Gli
host DEVONO continuare a far valere i permessi sul server. Il blocco
sul client è un'ottimizzazione dell'esperienza e un segnale a livello di
intenzione, non un confine di sicurezza.

#### Demo e test

- `runtime/test/v23-capabilities.mjs` -- 17 asserzioni che coprono
  lettura e scrittura dell'insieme, concessione e revoca, il blocco del
  clic, il blocco dell'invoke, la risoluzione fra livello di verbo e
  livello di elemento, la semantica di O logico, lo svuotamento con
  null, il rifiuto degli input non validi, e la regressione delle
  azioni senza blocco.

### 5.1.2 Flag di validazione stretta (v2.2; valore predefinito invertito nella v2.3)

`NAC.STRICT_VALIDATION` (booleano). Quando vale `true`,
`NAC.register()` solleva un `Error` con `code='strict_validation'` e un
array `findings` in uno qualsiasi di questi casi:

- `manifest_role_unknown` -- il ruolo della voce è fuori dall'insieme
  canonico.
- `tab_id_manifest_role_drift` -- l'id corrisponde a `^tab\.` ma il
  ruolo non è `'tab'`.
- `manifest_dom_role_mismatch` -- il `data-nac-role` dell'elemento
  montato nel DOM è diverso dal ruolo della voce del manifesto.

**Valore predefinito:**

- **v2.2.x:** `false` (solo avviso). A chi adottava serviva una
  finestra di migrazione.
- **v2.3.x:** **`true`** (solleva). La finestra di migrazione si è
  chiusa con la linea v2.2. Chi adotta con manifesti pieni di
  scostamenti si tira fuori impostando
  `NAC.STRICT_VALIDATION = false` PRIMA di qualsiasi chiamata a
  `register()`.
- **v3.0:** il flag viene rimosso (stretto è l'unica modalità).

Vedi `guides/MIGRATION_v2.2_to_v2.3.md` per il copione di pulizia dei
riscontri di scostamento.

Tutti i metodi asincroni rifiutano con un `NacError` il cui `code` è
uno di questi:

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

### 5.2 Introspezione

Tutto ciò che un agente può CHIEDERE senza cambiare niente. Tutto
questo è sincrono: legge il documento e il registro e non raggiunge
nessuna superficie.

```ts
/* the document, as the protocol sees it */
NAC.describe():    { active: string|null, plugins: PluginSnap[] }
NAC.describe_v2(): { v2_scope_entries: [...], sitemap: ..., data_tables: [...] }
NAC.manifest(plugin_slug: string): Manifest|null

/* resolution: one element, or every element of a role */
NAC.find(nac_id: string, opts?: {plugin?: string}): ElementSnap|null
NAC.list(role?: string): ElementSnap[]

/* state an agent must be able to read rather than infer */
NAC.read_feedback(): Array<{ nac_id, state, message, error }>
NAC.snapshot_state(): { errors: [...], ... }

/* the role vocabulary, with the provenance of every word (v2.8, 1.4) */
NAC.roles(): { spec_version, canonical: string[], aliases: {...},
               registered: [...], click_events: {...},
               host_click_events: {...}, no_click_event: string[] }
NAC.canonical_role(role: string): string

/* the completion contract, for a canonical role that has none (v2.10, 1.4.1) */
NAC.declare_completion_event(role: string, events: string[]):
               { ok: true, role: string, events: string[], already: boolean }

/* conformance */
NAC.validate_global(opts?: {probe?: boolean}): GlobalReport   // named buckets, see 10.1
```

`find` è quello che vale la pena indicare, perché è il risolutore su
cui sono costruiti tutti gli altri verbi ed è stato pubblicato per
sette versioni minori senza che questo documento lo nominasse.
`find(id)` risponde *che cos'è questo id, e c'è* ---senza cliccarlo,
senza dargli il fuoco, senza toccare la pagina. Un agente che vuole
controllare una precondizione prima di agire ha avuto bisogno
esattamente di questo dall'inizio; fino alla v2.8 doveva leggere
`js/nac.js` per sapere che il verbo esisteva. Audit PND-129.

`list(role)` ne è il plurale: tutti gli elementi che la pagina dichiara
con quel ruolo, o tutti gli elementi dichiarati quando l'argomento è
omesso. Entrambe restituiscono la stessa forma di elemento che usano i
cesti di 10.1.

### 5.3 Tabelle di dati (dalla 2.1)

Le primitive di tabella di dati NON fanno parte del runtime centrale
(`js/nac.js` / il `nac.mjs` di `@nac3/runtime`). Arrivano nel modulo di
estensioni per brownfield `js/nac-v2-extensions.js` (pubblicato come
`@nac3/runtime/extensions`), che le attacca allo stesso oggetto
`window.NAC` dopo essersi caricato. Carica il modulo di estensioni dopo
il runtime centrale per avere la superficie `dt_*`:

```html
<script src="https://yujin.app/nac-spec/js/nac.js"></script>
<script src="https://yujin.app/nac-spec/js/nac-v2-extensions.js"></script>
```

```js
// or with the npm package:
import '@nac3/runtime';
import '@nac3/runtime/extensions';
```

I metodi qui sotto esistono solo quando il modulo di estensioni è
caricato; chiamarli su un runtime con il solo nucleo non fa niente /
restituisce `undefined`.

```ts
NAC.registerDataTable(spec: DataTableSpec): string   // returns table_id
NAC.dt_add_row(table_id, values): {ok, row_id}
NAC.dt_remove_row(table_id, row_id): {ok}
NAC.dt_edit_cell(table_id, row_id, column, value): {ok} | {ok:false, error}
NAC.dt_set_cell(table_id, row, col, value): {ok} | {ok:false, error}
NAC.dt_select(table_id, target): {ok}
NAC.dt_commit(table_id): {ok, final_state} | {ok:false, errors:[...]}
NAC.dt_discard(table_id): {ok}
NAC.dt_state(table_id): TableState
NAC.dt_read_aggregate(table_id, agg_key, column): number|null
NAC.registerDataTableComputed(table_id, column, fn): void
```

Una tabella di dati ha un `subkind`:

- `collection` -- righe ordinate, con conferma transazionale
  facoltativa. Usata per le righe di una fattura, gli articoli di un
  carrello, le voci di un registro.
- `matrix` -- una griglia riga x colonna in cui ogni cella porta un
  valore. Usata per le matrici di permessi, le griglie di orari.
- `matrix-singletree` -- una matrice in cui ogni riga si ripiega in un
  albero (raro).

---

### 5.4 Risoluzione stretta + disambiguazione (v2.4)

NAC3 v2.4 rende **stretta** la risoluzione di id, verbo, qualificatore
ed etichetta. I verbi che risolvono una richiesta a un unico elemento
del DOM -- `click_by_verb`, `tab` (nella forma a un argomento) e
`tab_by_label` -- non tirano più a indovinare. Quando una richiesta
risolve a zero candidati o a più di uno, il runtime solleva un
`NacError` che porta l'elenco dei candidati E emette un evento
`nac:disambiguation_requested`, invece di inviare in silenzio al primo
che somiglia.

Questo è l'invariante di **zero danno silenzioso**. Esiste per il
software di assistenza e per gli agenti, dove un invio silenzioso
all'elemento sbagliato senza via di recupero è un bloccante di
sicurezza. Il comportamento indulgente di prima della 2.4 -- un
ripiego con `indexOf` per sottostringa che risolveva al primo che
somigliava -- è stato rimosso.

> Compatibilità con il passato: la v2.4 è un cambiamento del
> *comportamento del contratto*. I percorsi di codice che già
> passavano argomenti senza ambiguità continuano a funzionare
> identici. I percorsi di codice che dipendevano dal ripiego
> indulgente con `indexOf` per risolvere al primo che somigliava ora
> solleveranno un'eccezione -- per scelta.

#### 5.4.1 Corrispondenza stretta del qualificatore (`click_by_verb`)

`click_by_verb(plugin, verb, opts?)` sceglie fra i nodi del DOM che
condividono `data-nac-action="<verb>"`. Quando viene fornito
`opts.qualifier` (una stringa), un elemento corrisponde **solo** se il
suo `data-nac-id` soddisfa:

```js
id === qualifier || id.endsWith('__' + qualifier)
```

Cioè: uguaglianza esatta dell'id, oppure un suffisso ancorato dopo un
separatore `__`. **Non c'è nessun ripiego per sottostringa**. Un
qualificatore che è soltanto una sottostringa di un id (non uguale, non
un `__suffix` ancorato) NON corrisponde.

- 0 corrispondenze -> solleva
  `NacError('no_matching_instance', ...)`.
- esattamente 1 corrispondenza -> risolve e fa clic.
- >1 corrispondenze -> solleva
  `NacError('ambiguous_qualifier', ...)`.

`opts.qualifier_ordinal` (un numero) sceglie per posizione fra tutti
gli elementi del DOM che condividono il verbo, scavalcando la
corrispondenza di qualificatore.

#### 5.4.2 Risoluzione stretta di id (`tab`)

Forma a un argomento di `tab(plugin, id)`: vince una corrispondenza
esatta di `data-nac-id` nel DOM. Altrimenti il runtime cerca le
istanze il cui id comincia con `id + "__"`:

- 0 istanze qualificate e nessun id esatto ->
  `no_matching_instance`.
- esattamente 1 -> risolve.
- >1 -> `ambiguous_tab` (passa l'id qualificato completo).

#### 5.4.3 Risoluzione stretta per etichetta (`tab_by_label`)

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

#### 5.4.4 Codici di errore

| `err.code` | Sollevato da | Significato |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (qualificatore), `tab` | nessun elemento corrisponde al qualificatore / id |
| `ambiguous_qualifier`  | `click_by_verb` | più di 1 elemento corrisponde al qualificatore |
| `ambiguous_tab`        | `tab`           | più di 1 istanza qualificata `id__` corrisponde |
| `ambiguous_label`      | `tab_by_label`  | più di 1 scheda corrisponde all'etichetta (a qualsiasi livello) |
| `not_found`            | `tab_by_label`  | nessuna scheda corrisponde all'etichetta |

#### 5.4.5 La forma di `err.candidates`

Ogni errore di disambiguazione porta un array `candidates`. Ogni
candidato è esattamente:

```ts
{ nac_id: string, label: string }
```

`nac_id` è il `data-nac-id` dell'elemento. `label` si risolve
preferendo `aria-label`, poi il `textContent` ripulito (tagliato a 120
caratteri), e infine ricadendo sul `data-nac-id`. L'elenco è validato
contro il DOM: nomina gli elementi reali fra cui chi chiama può
scegliere. `NacError` fonde `candidates` nell'`Error` sollevato, quindi
`err.code`, `err.message` ed `err.candidates` sono tutti e tre
popolati.

#### 5.4.6 L'evento `nac:disambiguation_requested`

Ogni volta che una chiamata di risoluzione stretta fallisce (nessuna
corrispondenza OPPURE troppe), il runtime invia un `CustomEvent`
`nac:disambiguation_requested` su `document` *oltre a* sollevare
l'eccezione. L'emissione è al meglio possibile: se l'invio fallisce, il
runtime solleva comunque.

```ts
document.addEventListener('nac:disambiguation_requested', (e) => {
  e.detail; /* {
    method:     'click_by_verb' | 'tab' | 'tab_by_label',
    plugin:     string | null,
    query:      { verb?, qualifier?, label?, id? },
    reason:     string,   // finer-grained than err.code (see 5.4.3)
    candidates: Array<{ nac_id: string, label: string }>,
  } */
});
```

#### 5.4.7 Come disambigua chi chiama

Con l'elenco dei candidati in mano (da `err.candidates` oppure da
`event.detail.candidates`), chi chiama ne sceglie uno e rinvia per
una di queste vie:

1. **Il `nac_id` completo** -- `NAC.click(candidate.nac_id)`. È la via
   canonica di recupero: il candidato porta già l'id esatto.
2. **Il `__suffix` ancorato** -- passa a `click_by_verb` il suffisso
   esatto dell'istanza come qualificatore.
3. **`opts.qualifier_ordinal`** -- selezione per posizione fra gli
   elementi che condividono il verbo (nell'ordine del DOM).

Il riferimento lavorato è `example-v24-disambiguation.php`; il
contratto è coperto da `runtime/test/stage2-disambiguation.mjs` e
`runtime/test/stage7-strict-resolution.mjs`.

---

## 6. Eventi

Ogni azione emette un evento di completamento deterministico. Il
`NAC.click()` del runtime sta in ascolto di quell'evento e si risolve
quando parte.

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

La riga `menu-item` è della v2.10, e risponde con il contratto
`action` per la stessa ragione di `button`: una voce di menu è un
innesco di azione, perciò gli eventi con cui conferma sono quelli che
esistevano già ed erano già emessi.

La riga `tab` qui sopra ha guadagnato il suo evento di fallimento
nella v2.8: `nac:tab:activation_failed` esisteva nel runtime dalla
v2.2 e non era in questa tabella, quindi `NAC.click()` su una scheda
la cui attivazione veniva rifiutata esauriva tutto il suo tempo invece
di rifiutare subito.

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


### 6.1 Forma del dettaglio dell'evento

Il dettaglio di ogni evento porta il campo id canonico, più `plugin`:

```js
nac:action:succeeded {
  detail: { plugin: 'invoice', action_id: 'invoice.save', ... }
}
nac:tab:activated {
  detail: { plugin: 'invoice_edit_modal', tab_id: 'tab.lines', ... }
}
nac:field:changed {
  detail: { plugin: 'invoice', field_id: 'field.client_name',
            value: 'Acme Corp', ... }
}
```

### 6.2 Emettere da un gestore dell'host

Un gestore di clic DEVE emettere l'evento di successo corrispondente
dopo il suo effetto sincrono:

```js
button.addEventListener('click', function (ev) {
  // ... do the work ...
  document.dispatchEvent(new CustomEvent('nac:action:succeeded', {
    detail: { plugin: 'invoice', action_id: 'invoice.save' }
  }));
});
```

Se il lavoro è asincrono, emetti dopo la risoluzione. Se il lavoro
fallisce, emetti `nac:action:failed` con `{detail: {plugin, action_id,
error: <message>}}`.

Il runtime v2.2 fornirà `NAC.bindAction(el, handler, ctx)`, che
avvolge `addEventListener` ed emette automaticamente.

### 6.3 Perché non usare l'evento di clic stesso?

Un evento `click` del DOM parte prima che il gestore venga eseguito. Il
contratto di NAC3 ha bisogno di sapere quando **l'effetto è finito**,
non quando è cominciato il clic. Da qui la famiglia di eventi separata.

---

### 6.4 Il vocabolario completo degli eventi (v2.8)

Fino alla v2.7 questo documento nominava **16** eventi e il runtime di
riferimento ne emetteva **121**. Gli altri 105 erano segnali che il
sistema produceva e che nessun consumatore poteva conoscere leggendo
la specifica -- solo leggendo l'implementazione, che è l'unica cosa
che un protocollo esiste per rendere inutile.

Le tabelle qui sotto sono tutto il vocabolario. Sono normative nello
stesso senso della sezione 1: un evento che il runtime di riferimento
emette e che questa sezione non nomina è un difetto, e
`scripts/check-event-vocabulary.mjs` rifiuta la build quando questo
succede -- in entrambe le direzioni, così che un nome ritirato dal
codice non possa nemmeno restare dichiarato qui.

Tre convenzioni, dette una volta perché ritornano:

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

**`action` -- il contratto per impostazione predefinita**

La famiglia con cui risponde ogni `action` e ogni `button`. `requested` e `dispatching` sono le due metà della chiamata che parte; `succeeded` e `failed` sono l'effetto che atterra. Un host che emette `nac:action:confirmed` ha risolto un cancello di conferma (sezione 5.1.4).

| Evento | Cosa significa |
|-------|---------------|
| `nac:action:requested` | È stato chiesto un verbo. Emesso prima di qualunque effetto; qui è dove un host valida un payload. |
| `nac:action:dispatching` | La richiesta ha passato la validazione ed è in viaggio verso l'handler dell'host. |
| `nac:action:succeeded` | L'effetto è avvenuto. L'evento di completamento di `action` e di `button`. |
| `nac:action:failed` | L'effetto non è avvenuto. Porta il motivo. |
| `nac:action:confirmed` | Un cancello di conferma davanti a un'azione è stato risolto in modo affermativo. |

**`command` -- ciò che il runtime stesso ha rifiutato**

Questi non vengono da un widget: il runtime li emette sui propri verbi, perché un fallimento silenzioso possa essere sentito invece che solo lanciato (v1.8).

| Evento | Cosa significa |
|-------|---------------|
| `nac:command_pending` | Un verbo è stato accettato e non ha ancora risolto. |
| `nac:command_done` | Un verbo ha risolto. |
| `nac:command_failed` | Un verbo ha rifiutato dopo aver raggiunto il suo bersaglio. |
| `nac:command_rejected` | Un verbo è stato rifiutato prima di raggiungere un bersaglio (non trovato, nascosto, disabilitato, con cancello). |
| `nac:command:failed` | L'ortografia a tre segmenti di `nac:command_failed`, emessa insieme a essa dalla v1.8 per i listener che filtrano per famiglia. |
| `nac:command:rejected` | L'ortografia a tre segmenti di `nac:command_rejected`. |

**`field` e i controlli di valore**

Un solo evento per un cambio di valore, qualunque sia il controllo. Uno `slider` ha il suo perché il valore è continuo e l'host può raggrupparli.

| Evento | Cosa significa |
|-------|---------------|
| `nac:field:changed` | Il valore di un `field`, di un `option`, di un `combobox` o di un `listbox` è cambiato. |
| `nac:slider:value_changed` | Il valore di uno `slider` è cambiato. |
| `nac:tags:added` | Un'etichetta è stata aggiunta a un campo a più valori. |
| `nac:tags:removed` | Un'etichetta è stata togliuta da un campo a più valori. |

**`richtext` -- modificare senza cambiare un valore**

Formattare non è digitare: il documento ha cambiato forma, non contenuto. `format_applied` è il completamento canonico di un clic su un `richtext`; `formatted` si conserva perché è stato pubblicato prima e un listener può esservi legato.

| Evento | Cosa significa |
|-------|---------------|
| `nac:richtext:format_applied` | Un'operazione di formato si è completata. **Canonico.** |
| `nac:richtext:formatted` | Ortografia obsoleta di `format_applied`, ancora emessa. |
| `nac:richtext:link_inserted` | È stato inserito un link. |
| `nac:richtext:mention_picked` | È stata scelta una menzione dal selettore dell'editor. Questa è una risoluzione di opzioni che avviene mentre si digita (sezione 5.1.3). |

**`tab`, `step`, `accordion` e `section` -- rivelazione progressiva**

Le tre famiglie il cui controllo era dichiarato e il cui contenuto non lo è stato fino alla v2.8. `section:reached` è l'unico che scatta senza che nessuno operi niente: significa che uno scorrimento ha portato un landmark nella vista.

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

**`table` e `dt` -- la superficie di tabella di dati**

`nac:table:*` sono i tre completamenti che produce un'intestazione di colonna o un paginatore. Gli undici `nac:dt:*` sono la superficie di tabella modificabile della 2.1 e parlano del *modello*, non di un clic: un agente che modifica una cella deve poter distinguere una modifica validata da una scritta.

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

**`map` -- sei eventi per una superficie senza DOM dentro**

`marker_selected` è il completamento canonico di un clic su un `map-marker`; `marker_clicked` si conserva perché è stato pubblicato prima. `moved` e `zoom_changed` sono stato e arrivano senza che nessuno operi un elemento, ed è per questo che un agente non deve trattare due letture di una mappa come comparabili (sezione 15.12).

| Evento | Cosa significa |
|-------|---------------|
| `nac:map:marker_selected` | Un marcatore è diventato la selezione. Completamento **canonico** di `map-marker`. |
| `nac:map:marker_clicked` | Ortografia obsoleta di `marker_selected`, ancora emessa. |
| `nac:map:layer_toggled` | Una `map-layer` è stata accesa o spenta. Completamento di `map-layer`. |
| `nac:map:focused` | La mappa si è centrata su qualcosa che le è stato chiesto di inquadrare. |
| `nac:map:moved` | La vista si è spostata. Stato. |
| `nac:map:zoom_changed` | Il livello di zoom è cambiato. Stato. |

**`chart` -- leggere, non premere**

| Evento | Cosa significa |
|-------|---------------|
| `nac:chart:series_toggled` | Una `chart-series` è stata mostrata o nascosta. Completamento di `chart-series`. |
| `nac:chart:filtered` | I dati del grafico sono stati filtrati. |
| `nac:chart:data_loaded` | Sono arrivati dati nuovi. Ogni `chart-point` letto prima di questo evento è vecchio. |

**`calendar`**

La stessa forma della mappa: una coppia doppione, e un evento che parla di tutta la vista e non di un elemento.

| Evento | Cosa significa |
|-------|---------------|
| `nac:calendar:event_selected` | Un `calendar-event` è diventato la selezione. Completamento **canonico** di `calendar-event`. |
| `nac:calendar:event_clicked` | Ortografia obsoleta di `event_selected`, ancora emessa. |
| `nac:calendar:date_selected` | È stata selezionata una data. |
| `nac:calendar:view_changed` | Il calendario ha cambiato vista (mese / settimana / giorno). Stato del `calendar`, non di un elemento. |

**`tree`**

`invalidated` è quello facile da fraintendere: è un'invalidazione di cache, non un successo. Un agente che lo legge come un completamento crede che qualcosa sia finito quando non è mai partito.

| Evento | Cosa significa |
|-------|---------------|
| `nac:tree:selected` | Un `tree-node` è diventato la selezione. Completamento di `tree-node`. |
| `nac:tree:expanded` | Un nodo si è aperto; il suo `tree-children` è ormai operabile. |
| `nac:tree:collapsed` | Un nodo si è chiuso; il suo `tree-children` è nel DOM e non è operabile. |
| `nac:tree:invalidated` | La forma in cache dell'albero non è più valida. **Non è un completamento.** |

**`timeline` -- i due eventi che impediscono a un agente di segnalare una pagina come se fosse tutto il registro**

| Evento | Cosa significa |
|-------|---------------|
| `nac:timeline:loaded` | È arrivata la prima pagina di una timeline. |
| `nac:timeline:loaded_more` | È arrivata un'altra pagina. Finché questo evento può ancora scattare, il registro è incompleto. |

**`carousel` -- l'unica famiglia in cui il protocollo parla del tempo**

`advanced` e `slide_changed` non sono lo stesso evento con due nomi, e questa è la distinzione che rende la coppia degna di essere tenuta: uno è *il verbo compiuto*, l'altro è *lo stato che si è spostato*, e lo stato si sposta da solo quando l'autoplay sta girando.

| Evento | Cosa significa |
|-------|---------------|
| `nac:carousel:advanced` | Un carousel è avanzato perché gliel'hanno chiesto. Il verbo compiuto. |
| `nac:carousel:slide_changed` | La diapositiva visibile è cambiata, anche se è cambiata da sola. Completamento di `carousel-slide`. |
| `nac:carousel:autoplay_paused` | L'autoplay si è fermato. Da qui una lettura del carousel resta vera. |
| `nac:carousel:autoplay_resumed` | L'autoplay è ripartito. Da qui non resta vera. |

**`toast`, `banner` -- ciò che l'agente non ha chiesto**

`shown` è l'apparizione canonica; `fired` si conserva perché è stato pubblicato prima e viene emesso al momento della chiamata e non a quello del disegno.

| Evento | Cosa significa |
|-------|---------------|
| `nac:toast:shown` | Un `toast` è apparso. **Canonico.** |
| `nac:toast:fired` | È stato chiesto un toast. Obsoleto come segnale di apparizione, ancora emesso. |
| `nac:toast:dismissed` | Un toast è andato via, per clic o per tempo. Completamento di `toast`. |
| `nac:banner:dismissed` | Un `banner` è stato scartato. Completamento di `banner`. |

**`drawer`, `editor`, `plugin` -- contenitori che si aprono e si chiudono**

`nac:drawer:peek` è l'unico stato intermedio di contenitore che il protocollo ha: né aperto né chiuso. Cosa sia operabile in quello stato lo dichiara l'host, con `undrivable_until` (sezione 19.1).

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

Gli ultimi tre si compongono al momento di emettere
(`'nac:plugin:' + kind`) e non si scrivono come letterali, quindi una
scansione delle costanti di testo del runtime non riesce a vederli.
Nove nomi di questa sezione sono così -- questi tre più la famiglia
`nac:authority:*` e `nac:action:confirmed`.
`scripts/check-event-vocabulary.mjs` non ne porta una lista: legge le
varianti nei punti in cui vengono chiamati i tre emettitori che li
compongono, così che uno nuovo non possa sfuggire a un lucchetto
meccanico per il fatto di essere dinamico.

**`confirm` -- il cancello davanti a un'azione distruttiva**

| Evento | Cosa significa |
|-------|---------------|
| `nac:confirm:requested` | È stata chiesta una conferma; un `confirm-dialog` è ora la superficie. |
| `nac:confirm:confirmed` | È stato preso il ramo affermativo. |
| `nac:confirm:cancelled` | È stato preso il ramo negativo. Evento di fallimento di `confirm-button`. |
| `nac:confirm:resolved` | Il cancello si è chiuso, per uno dei due rami. Completamento di `confirm-button`. |
| `nac:action:confirm:requested` | Si è aperto un cancello di conferma davanti a un'azione nominata (famiglia della v1.9, quattro segmenti). |
| `nac:action:confirm:granted` | Il cancello è stato concesso. |
| `nac:action:confirm:denied` | Il cancello è stato negato. |

**`drag` -- i quattro eventi di `NAC.drag_drop()`**

Il verbo è documentato dalla 1.6.2 e i suoi eventi non lo erano. I quattro parlano dello stesso gesto e solo gli ultimi due sono terminali.

| Evento | Cosa significa |
|-------|---------------|
| `nac:drag:started` | Un `draggable` è stato sollevato. |
| `nac:drag:over` | Il puntatore è sopra un `drop-target` che accetterebbe il rilascio. |
| `nac:drag:dropped` | Il rilascio è avvenuto. Terminale. |
| `nac:drag:cancelled` | Il gesto è finito senza rilascio. Terminale. |

**`list` -- l'evento di `NAC.reorder()`**

| Evento | Cosa significa |
|-------|---------------|
| `nac:list:reordered` | Una `list` ha preso un ordine nuovo. Porta l'indice che è stato davvero applicato, che non è necessariamente quello chiesto (sezione 5.1). |

**Navigazione e fuoco**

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

**Ciclo di vita del runtime stesso**

Nomi a due segmenti, ed è deliberato: non parlano di nessun elemento, quindi non c'è una famiglia in cui metterli.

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

**Avvisi di risoluzione -- il protocollo che denuncia la pagina**

Questi sono quelli da leggere accanto a una passata di conformità: ognuno è il runtime che dice di aver potuto rispondere, e che la risposta si è appoggiata su qualcosa che la pagina dovrebbe correggere.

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

**Shadow DOM**

| Evento | Cosa significa |
|-------|---------------|
| `nac:shadow_blocked` | La risoluzione si è fermata a una radice shadow chiusa che non aveva offerto esposizione (sezione 5.1.6). |
| `nac:shadow_depth_exceeded` | L'annidamento shadow ha superato il limite configurato. |
| `nac:shadow_protocol_violation` | Una radice shadow ha esposto qualcosa che il protocollo non permette. |

**Tra riquadri**

Sette eventi per una sola domanda: il documento di quel riquadro parla questo protocollo, e si può fidarsi di ciò che afferma (sezione 7).

| Evento | Cosa significa |
|-------|---------------|
| `nac:iframe_describe_received` | Un documento in riquadro ha risposto a una richiesta di descrizione. |
| `nac:iframe_handshake_timeout` | Un documento in riquadro non ha risposto in tempo. |
| `nac:iframe_version_mismatch` | Un documento in riquadro gira una versione diversa del protocollo. |
| `nac:iframe_untrusted` | È arrivato un messaggio da un'origine che non è nella lista di fiducia. |
| `nac:iframe_signature_missing` | È arrivata un'affermazione in riquadro senza firma dove una firma è richiesta. |
| `nac:iframe_signature_invalid` | È arrivata un'affermazione in riquadro con una firma che non ha verificato. |
| `nac:iframe_no_secret_at_nac3` | Una firma non è potuta essere verificata perché non c'era nessun segreto registrato. |

## 7. Provenienza

### 7.1 isTrusted

`event.isTrusted` vale `true` per i clic avviati da una persona (mouse
vero, tasto vero, attivazione da uno screen reader) e `false` per i
clic sintetizzati (`element.click()`, il dispatchEvent di un MouseEvent
costruito a mano, l'automazione).

NAC3 DEVE esporlo tramite `event.detail.is_trusted` dentro l'evento di
successo. Gli host che eseguono azioni sensibili per la sicurezza
(pagamento, cancellazione) POSSONO esigere `is_trusted === true` e
rifiutare i clic sintetici. La demo di riferimento
`example-v20-full.php` include una coppia di pulsanti
(`v20_panel.istrusted_real` e `v20_panel.istrusted_fake`) che dimostra
la distinzione.

### 7.2 Manifesti firmati con HMAC

Un manifesto PUÒ portare un blocco `provenance`:

```js
NAC.set_provenance_secret('your-tenant-secret');
NAC.register({
  plugin_slug: 'invoice',
  ...,
  provenance: {
    signed_at: '2026-05-09T10:00:00Z',
    signed_by: 'tenant-X',
    signature: '<HMAC-SHA256 of manifest body>'
  }
});
```

Il runtime calcola l'HMAC atteso su una serializzazione stabile del
manifesto (esclusa la firma stessa) e rifiuta i manifesti la cui firma
non corrisponde. Usato dai dispiegamenti multi-inquilino per impedire
che un inquilino falsifichi il manifesto di un altro.

### 7.3 Modello di minaccia

Vedi `SECURITY.md` per il modello di minaccia completo. Versione
breve:

- NAC3 non autentica l'**utente**. Quello è il lavoro del tuo livello
  di autenticazione.
- NAC3 autentica il **manifesto** (HMAC).
- NAC3 distingue i clic reali da quelli sintetizzati (isTrusted), così
  un host può rifiutare i secondi per i verbi sensibili.
- NAC3 non protegge da un agente malevolo che gira con l'accesso
  dell'utente. Un agente così può fare tutto quello che può fare
  l'utente.

---

## 8. Livelli di conformità

Un livello si scrive **NAC3 Conformance Level 1**, **2** oppure **3**.
Il nome di un livello non è il nome del protocollo: un validatore, un
rapporto o una dichiarazione di conformità DEVE citare un livello con
l'identificatore `nac3-conformance-level-<1|2|3>` pubblicato in
`api/latest/levels.json`, mai con un nome visualizzato. La sezione 8.1
registra i nomi che questi livelli portavano prima della 2.5.0.

Una pagina è al **NAC3 Conformance Level 1** se:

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

Una pagina è al **NAC3 Conformance Level 2** se inoltre:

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

Una pagina è al **NAC3 Conformance Level 3** se inoltre:

- Porta manifesti firmati con HMAC.
- Distingue `isTrusted` per i verbi sensibili per la sicurezza.
- Passa `NAC.validate_global({probe: true})` con zero riscontri.

La riga di comando del pacchetto NPM (`npx nac3 validate <url>`)
riporta il livello più alto che una pagina raggiunge. (Il pacchetto
pubblica i binari `nac3` e `nac`; entrambi portano alla stessa riga di
comando.)

### 8.1 Nomi storici dei livelli (v2.5)

Prima della 2.5.0 i tre livelli si scrivevano `NAC-1`, `NAC-2` e
`NAC-3`. Quei nomi stanno a un trattino di distanza dal nome del
protocollo, `NAC3`, quindi "questa pagina è conforme a NAC-3" non si
poteva distinguere da "questa pagina implementa NAC3", e un agente a
cui si chiedeva di riportare un livello non aveva nessuna stringa senza
ambiguità da riportare.

I nomi vecchi restano leggibili come alias storici:
`api/latest/levels.json` pubblica ciascuno come
`legacy_display_name` accanto al livello a cui apparteneva, così un
documento scritto prima della 2.5.0 si può ancora ricondurre a un
livello. NON sono normativi. Il testo nuovo, l'output dei validatori e
le dichiarazioni di conformità usano il numero del livello o
l'identificatore pubblicato.

---

## 9. Versionamento

NAC3 segue semver:

- Salto **maggiore**: cambiamento incompatibile dell'API pubblica o dei
  formati di trasporto. Chi adotta modifica il codice.
- Salto **minore**: funzionalità nuove, compatibili con il passato. Il
  codice vecchio continua a funzionare.
- Salto di **patch**: correzioni di difetti, cambiamenti di sola
  documentazione.

Politica di deprecazione: una funzionalità marcata `@deprecated` nella
versione `X.Y.0` non viene rimossa prima di `(X+1).0.0`. Le note di
rilascio documentano esplicitamente ogni rimozione.

La versione del pacchetto NPM rispecchia la versione della specifica:
`@nac3/runtime@X.Y.Z` implementa NAC3 vX.Y, con Z revisioni di patch
sopra. L'esempio è scritto con dei segnaposto di proposito: una
versione concreta in questa frase invecchia alla versione successiva, e
questo documento ha portato `2.1.3` molto dopo che il pacchetto era
andato avanti.

### 9.1 Prerelease e dist-tag

Una versione con una coda di prerelease (`-alpha.N`, `-beta.N`,
`-rc.N`) **non** è una versione pubblicata di questa specifica. Esiste
perché un cambiamento possa essere esercitato prima di essere promesso.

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

La versione autoritativa del runtime di riferimento è la costante
`NAC.version` in `js/nac.js`, e viene pubblicata come dato:
`api/latest.json` porta un puntatore `stable` e uno `prerelease`
separati (uno dei due può valere `null`), e ogni artefatto pubblicato
porta il proprio campo `channel`. Un consumatore che esige un contratto
stabile legge un campo e rifiuta, senza nessuna stringa di versione da
analizzare e nessun tag di cui fidarsi.

---

## 10. Validatori

### 10.1 Runtime: `NAC.validate_global()`

Percorre il DOM vivo + i manifesti registrati e restituisce un
**oggetto di gruppi con nome**: un gruppo per condizione, ciascuno un
array di riscontri. Dalla 2.5.0 ogni riscontro di ogni gruppo porta
`code` e `severity`, così un'integrazione di CI può bloccare su un
codice senza analizzare un messaggio:

```ts
{
  ok:         boolean,       // false when any error-severity finding exists
  has_errors: boolean,
  probed:     boolean,       // the echo of opts.probe (since 2.7.0)
  duplicates: [{ code: 'nac_id_duplicate_across_plugins',
                 severity: 'error', nac_id, plugins: string[] }],
  orphans:    [{ code: 'nac_id_orphan_in_dom',
                 severity: 'warn', nac_id, in_dom, in_manifest,
                 plugin_root }],
  unmounted:  [{ code: 'nac_id_declared_not_mounted',
                 severity: 'warn', nac_id, in_manifest, in_dom,
                 plugin }],
  ambiguous:  [{ code: 'nac_id_ambiguous_in_dom',
                 severity: 'error', nac_id, count, plugin, hint }],
  unreachable:
              [{ code: 'nac_id_declared_not_reachable',
                 severity: 'warn', nac_id, reason, plugin, hint },
               { code: 'nac_id_undrivable_gate_unusable',
                 severity: 'error', nac_id, reason, gate,
                 gate_problem, plugin, hint }],
  gated:      [{ code: 'nac_id_undrivable_until_gate',
                 severity: 'info', nac_id, reason, gate, plugin,
                 hint }],
  convention_violations:
              [{ code: 'nac_id_missing_plugin_prefix',
                 severity: 'warn', nac_id, plugin, hint }],
  plugin_instance_violations:
              [{ code: 'duplicate_plugin_no_instance_id',
                 severity: 'error', slug, instance_count, ... }],
  tolerated:  [{ kind, nac_id, until, original }],
  plugin_count: number,
  total_ids:    number,
  timestamp:    number
}
```

I codici, la loro severità e cosa fare per ciascuno sono
pubblicati come dato in `api/latest/findings.json`, sotto
`global_buckets`. I codici di segnalazione sono stabili tra le
release di patch; codici nuovi solo negli scatti minori, e un codice
non viene mai riusato per un'altra condizione (sezione 12, promessa
4). Gli ultimi quattro sono arrivati nella 2.7.0 e vengono segnalati
solo quando si chiede al validatore di sondare.

**`gated` non è un cesto di segnalazioni.** Un elemento che dichiara
cosa lo apre sta rispettando il contratto, non rompendolo, quindi
`gated` resta fuori da `ok`, da `has_errors` e dalla soglia di "zero
segnalazioni" del livello di conformità 3 (sezione 8). Viene
segnalato perché un agente che legge un rapporto di validazione è
proprio chi ha bisogno di sapere che un id che vede richiede di
aprire prima un pannello.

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

**Le versioni precedenti alla 2.5.0 non attaccavano nessun codice a
questi gruppi**, e questa sezione descriveva un array piatto di
riscontri che il runtime di riferimento non ha mai restituito (audit
N-14, N-34).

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

### 10.2 CLI: `npx nac3 validate <target>`

Avvolge `validate_global` più un lint statico di coerenza fra HTML e
manifesto. Codici di uscita:

- `0` -- nessun riscontro di severità >= alla soglia configurata.
- `1` -- ci sono riscontri.
- `2` -- la destinazione stessa non si è potuta caricare.

Utile in CI: `npx nac3 validate ./dist/index.html --severity=error`. Il
pacchetto espone la CLI sotto due nomi di binario, `nac3` e `nac`; usa
quello che non entra in conflitto con un altro strumento del tuo PATH.

---

## 11. Il sistema intorno a NAC3

NAC3 è uno strato di contratto. Per trasformare una pagina conforme a
NAC3 in un'applicazione guidata dalla voce servono anche:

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

NAC3 standardizza soltanto la forma di ingresso e uscita del passo 2
(lo scatto di `NAC.describe()` + la forma delle azioni). I passi 1, 3 e
4 sono fuori dalla specifica; componi quello che preferisci.

### 11.1 Un assistente senza schermo passa per l'intermediario (v2.7)

Chi chiama senza schermo -- un IVR web, un assistente incorporato in un
dispositivo, un interprete vocale senza nessuna pagina aperta -- usa le
stesse quattro pezze. Cambiano esattamente due cose, e nessuna delle
due è un primitivo nuovo:

1. **L'ingresso del passo 2 è il MANIFESTO.** Non c'è pagina da
   fotografare, quindi l'istantanea delle capacità è
   `NAC.describePlugin(slug)` più lo stato dichiarato letto con
   `NAC.read` -- non `NAC.describe()`. Le etichette, i suggerimenti, i
   parametri e le unità di 15.11 sono ciò che rende dicibile
   quell'istantanea, ed è per questo che esistono.
2. **Il dispacciatore usa `NAC.call` / `read` / `subscribe`** dove una
   pagina avrebbe usato `click` / `fill` / `tab`. Cambia il verbo; il
   contratto no.

L'USCITA del passo 2 non cambia: la stessa forma di intenzione
strutturata. I passi 1 e 4 -- il riconoscitore e il sintetizzatore --
restano fuori da questa specifica, e questa sezione non li porta
dentro.

L'applicazione dall'altra parte deve stare nel profilo senza schermo
(sezione 19) perché la chiamata sia verificabile: senza documento e
senza canale di eventi non c'è nessuno che riceva la riga di
provenienza, e 19.4 rifiuta invece di agire senza testimone.

Riferimento: `demos/v27-headless-voice/voice-broker.mjs`, la cui
intestazione dice quale delle quattro pezze un dispiegamento sostituisce
e quale conserva. La decisione del proprietario D-26 (2026-11-25) ha
scritto questa porta; esisteva prima, senza documentazione.

---

## 12. Garanzie di stabilità

Quello che questa specifica promette:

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

Quello che questa specifica NON promette:

1. La formulazione esatta dei messaggi di errore (sono stringhe del
   catalogo i18n; le localizzazioni possono spostarsi).
2. La strategia DOM per trovare gli elementi (`querySelector` oggi;
   più avanti può diventare un indice più veloce).
3. La disposizione interna della cache dei manifesti. Tratta i
   manifesti come di sola scrittura dal lato host, e di sola lettura
   dal lato agente.

---

## 13. Domande aperte

Vengono tracciate **qui**, in questa sezione. Una revisione precedente
intitolava questo "Domande aperte (tracciate separatamente)" e non
diceva mai dove fosse quel "separatamente"; non c'era nessun altro
registro. Una domanda che arriva a una decisione esce dalla tabella
qui sotto ed entra nella sezione che riguarda. Una domanda che diventa
una proposta concreta riceve un RFC, e quelli sono indicizzati in
[`rfcs/README.md`](rfcs/README.md), con il processo in
[`CONTRIBUTING.md`](CONTRIBUTING.md).

Ogni riga porta la versione in cui è stata valutata l'ultima volta,
così chi legge distingue una domanda viva da una abbandonata.
**Nessuna riga porta una versione obiettivo**: una promessa con una
data che supera la sua data è peggio di una senza data, che è
l'errore che la sezione 5 commetteva su `payload_schema`.

| Domanda | Stato | Ultima valutazione | Come sta |
|----------|-------|---------------|-----------------|
| `data-nac-role="navigation"` dovrebbe mai risolvere a una scheda? | **DECISO: no** | v2.5 | Deciso nella 2.2.0 e imposto da allora: un id con prefisso `tab.` e ruolo `navigation` solleva `tab_id_manifest_role_drift`, e con `STRICT_VALIDATION` (predefinito `true` dalla 2.3.0) `NAC.register` solleva. `tab_by_label` risolve le schede soltanto da `m.tabs[]` ed `elements[role=='tab']`. `navigation` è una regione di riferimento, mai un pannello commutabile. Vedi le sezioni 1 e 10. |
| `NAC.click()` dovrebbe accettare id relativi (per esempio `'./save'`)? | **APERTA, non implementata** | v2.5 | Il risolutore fa corrispondere `data-nac-id` in modo esatto e delimita per plugin: quello attivo, o quello di `opts.plugin`. Quella delimitazione copre già il caso che la domanda chiedeva (`NAC.click('save', {plugin:'invoice'})`), quindi la pressione per una sintassi relativa è bassa e niente è in corso. Deciderla vorrebbe dire aggiungere una grammatica di percorsi alla sezione 2, dove gli id sono dichiarati opachi per il runtime. |
| I manifesti dovrebbero supportare ereditarietà / estensione fra plugin (un manifesto di base esteso da un inquilino)? | **APERTA, candidata per la prossima maggiore** | v2.5 | Non implementata. **Non va confusa con la sezione 15**, il "contratto di estensione di plugin": quello è stato pubblicato nella v2.5 ed è un meccanismo di instradamento verso il backend (`registerPlugin` / `call` / `read` / `subscribe`), non ereditarietà di manifesti. La domanda qui riguarda un manifesto che deriva da un altro, cosa che tocca le regole di unicità degli id della sezione 2 ed è il motivo per cui resta riservata a una maggiore. |
| L'imposizione di `payload_schema` dovrebbe essere formalizzata e attivata? | **DECISO: no -- resta informativo** | v2.7.0 | Deciso nella 2.7.0 (D-15), dopo tre release da aperta e senza data. Tre ragioni, per peso. (1) Un agente non può distinguere un host che valida da uno che non valida, quindi uno schema che ALCUNI runtime impongono è peggio di uno che nessuno impone: l'agente deve validare prima di inviare in entrambi i casi, che è ciò che la sezione 5 gli dice già. (2) Attivare l'imposizione renderebbe candidato al rifiuto, all'aggiornamento, ogni manifest già in campo: il campo è stato accettato e mai verificato dalla 2.3, quindi lo schema di nessuno ha mai dovuto essere giusto. (3) La grammatica è un sottoinsieme con la forma di JSON-Schema proprio perché un runtime non debba portarsi un validatore; formalizzarla disfa questo. Un host che vuole validare il payload lo fa nel suo ascoltatore di `nac:action:requested`, dove ha anche il contesto applicativo che lo schema non ha. |
| I riscontri di `validate_global()` dovrebbero portare un codice dal catalogo pubblicato? | **DECISO: sì, pubblicato nella 2.5.0** | v2.5 | Ogni voce di ogni gruppo porta `code` + `severity`, quindi la promessa 4 della sezione 12 ora copre un insieme reale invece di uno vuoto. I cinque codici sono pubblicati sotto `global_buckets` in `api/latest/findings.json`, e il generatore li LEGGE da un caso di prova che provoca ogni gruppo, invece di scriverli a mano: la versione precedente scriveva `code: null` per un gruppo che portava un codice dalla 2.5.0 e pubblicava entrambe le affermazioni nello stesso file. Costruire quel caso di prova è anche ciò che ha trovato l'audit N-33: il validatore non riusciva a vedere un manifesto scritto nella forma canonica. Vedi 10.1. |

---

## 13.5 Governance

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

Per chi adotta: la licenza uniforme Apache-2.0 garantisce che la
specifica e il runtime sopravvivano a qualsiasi cambiamento nella
situazione societaria di Yujin. Puoi biforcare l'uno o l'altro, far
girare l'uno o l'altro e pubblicare l'uno o l'altro, oggi e dopo che
non ci saremo più. Questo documento registra l'impegno perché la strada
verso quella sopravvivenza sia esplicita, non implicita.

---

## 14. Implementazione di riferimento

L'implementazione canonica è il runtime di riferimento distribuito come
il pacchetto NPM `@nac3/runtime`. La fonte normativa della versione è
la costante `NAC.version` del runtime stesso, pubblicata come dato in
`api/latest.json` (vedi la sezione 9.1). Questa sezione
deliberatamente non ripete un numero di versione: portava
`2.5.0-alpha.5` quando il pacchetto era già andato avanti, che è la
stessa classe di difetto degli esempi vecchi rimossi dalle sezioni
5 e 9. Pubblica:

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

Il pacchetto espone anche una CLI sotto i nomi di binario `nac3` e
`nac` (`dist/cli.js`, sezione 10.2).

Altre implementazioni sono benvenute (Python per esecutori di
automazione nativi, Rust per agenti embedded, ecc). L'autorità è la
specifica, non il codice JS.

---

## 15. Contratto di estensione plugin -- superfici canvas + API (v2.5, esteso nella v2.6 e nella v2.7)

Le sezioni 1-14 presuppongono che la superficie rilevante per l'agente
sia il **DOM**. Ogni elemento indirizzabile ha un attributo
`data-nac-id`, ogni verbo parte attraverso `el.click()`, ogni lettura
di stato viene da `el.getAttribute(...)`. Questo funziona per le
applicazioni la cui cornice E il cui contenuto vivono in nodi del DOM.

Non funziona per le applicazioni in cui parte della superficie è un
**canvas** (LibreOffice / Collabora Online, Figma, Excalidraw, Miro,
qualsiasi editor WebGL fatto in casa). La cornice può restare DOM
(barre degli strumenti, finestre di dialogo), ma i comandi spesso
devono passare per l'API pubblica dell'applicazione stessa
(postMessage, SDK dei plugin, ponte di scripting), e lo stato può non
essere leggibile dal DOM per niente.

La v2.5 aggiunge un piccolo insieme di primitive che permettono a un
plugin NAC3 di dichiarare il proprio contratto di instradamento verso
superfici del genere. Il runtime resta agnostico rispetto a qualsiasi
applicazione specifica: impara a parlare con una soltanto leggendo il
manifesto del plugin.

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

Nemmeno la v2.7 aggiunge una primitiva, né un campo di manifest. Quello
che aggiunge è 15.12: QUALE superficie entra da quale delle tre porte,
e perché -- così che un adottante che arriva con una griglia
virtualizzata, una mappa, un lettore, un PDF incorporato o una scena 3D
trovi il proprio caso nominato invece di dedurlo dal silenzio. Nulla di
ciò che fa un manifest v2.5 o v2.6 cambia.

### 15.1 Perché un nuovo insieme di primitive

Il `NAC.click(id)` che conosce solo il DOM non può:

- Mandare un postMessage `Send_UNO_Command` a un iframe di Collabora
  in sandbox.
- Chiamare `figma.currentPage.selection = [...]` dentro la sandbox dei
  plugin di Figma.
- Invocare `excalidrawAPI.setElements(...)` su una ref di React.
- Leggere se Grassetto è attivo sulla selezione corrente di Collabora
  (la barra degli strumenti lo riflette; il canvas lo nasconde).

La soluzione **non** è estendere `NAC.click` con euristiche di
individuazione del backend. La soluzione è aggiungere un verbo
esplicito e agnostico che prenda uno slug di plugin e un percorso di
verbo, e che lasci al manifesto del plugin dichiarare come quel verbo
viene instradato.

### 15.2 Le primitive

```ts
NAC.registerPlugin(slug: string, manifest: PluginManifest): void
NAC.call(plugin: string, verb_path: string, args?: object): Promise<any>
NAC.read(plugin: string, state_path: string): Promise<any>
NAC.subscribe(plugin: string, event_path: string,
              cb: (data: any) => void): SubscriptionHandle
NAC.unsubscribe(handle: SubscriptionHandle): void

/* v2.6 -- discovery (sec 15.10) */
NAC.plugins(): PluginDescriptor[]
NAC.describePlugin(slug: string): PluginDescriptor

/* v2.6 -- API handles for objects that never land on `window` (15.4) */
NAC.registerApiHandle(name: string, obj: object): void
NAC.unregisterApiHandle(name: string): boolean
NAC.apiHandles(): string[]

/* v2.7 -- the headless profile (sec 19) */
NAC.profile(slug: string): PluginProfile
NAC.setEventSink(fn: ((row: ProvenanceRow) => void) | null): typeof fn
NAC.eventSink(): ((row: ProvenanceRow) => void) | null
NAC.provenanceStatus(): ProvenanceStatus
```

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

- `plugins()` restituisce un descrittore per ogni plugin v2.5
  registrato, ordinati per slug; `describePlugin(slug)` ne restituisce
  uno. Entrambe sono di sola lettura: il descrittore è una COPIA, così
  chi chiama non può raggiungere il registro vivo attraverso di esso
  (sez. 15.10).
- `registerApiHandle(name, obj)` pubblica un oggetto di API sotto un
  nome che un manifesto può referenziare con `handle`. L'oggetto in sé
  non entra mai nel manifesto -- i manifesti restano JSON puro.

- `profile(slug)` risponde se un plugin registrato ha bisogno di un
  documento, MISURATO dai suoi binding e non da ciò che ha dichiarato
  (sez 19.1). `setEventSink(fn)` installa l'unico canale che non è il
  DOM, così la famiglia `nac:plugin:*` sopravvive dove nessun documento
  esiste; `provenanceStatus()` riferisce quali canali sono vivi e conta
  ogni riga che non è arrivata a nessuno (sez 19.4). Tutte e quattro
  sono SINCRONE: leggono o scrivono stato locale e non raggiungono
  nessuna superficie.

`call` e `read` raggiungono una superficie e per questo sono
asincroni (restituiscono una Promise). `subscribe` è **sincrono**:
valida il plugin, il percorso dell'evento e il backend, attacca il
listener e restituisce l'handle, tutto prima di ritornare -- quindi
segnala il fallimento LANCIANDO un `NacError`, non rifiutando.
`unsubscribe`, `plugins`, `describePlugin` e il registro degli handle
toccano solo stato locale e sono sincroni anche loro; `unsubscribe` è
inoltre idempotente.

Che `subscribe` sia sincrono vale la pena dirlo di petto, perché
questo documento diceva il contrario fino alla v2.7 mentre la firma,
tre paragrafi più su, dichiarava la verità. Un consumatore che credesse
alla prosa scriverebbe `await NAC.subscribe(...)` ---che funziona, dato
che attendere qualcosa che non è una Promise è gratis--- e poi lo
proteggerebbe con `.catch()`, che non funziona: l'eccezione sfugge
senza essere catturata e la pagina perde proprio l'errore che questo
protocollo si è preso la briga di nominarle.

### 15.3 Forma del manifesto di plugin

```ts
interface PluginManifest {
  slug: string;
  label?: string;          /* v2.6 -- human name of the surface */
  hint?:  string;          /* v2.6 -- one line on what it is for */
  headless?: boolean;      /* v2.7 -- the profile of sec 19: every
                              binding reaches its surface with no
                              document. Absent means false. */
  verbs:  { [verb_path: string]: VerbBinding };
  state:  { [state_path: string]: StateBinding[] };
  events: { [event_path: string]: EventBinding };
}

interface VerbBinding {
  backend:       BackendKind;
  label?:        string;       /* v2.6 -- see 15.11 */
  hint?:         string;       /* v2.6 */
  params?:       ParamDecl[];  /* v2.6 -- what the verb takes */
  /* backend-specific fields (see 15.4) */
  [k: string]: any;
}

interface StateBinding {
  backend:       BackendKind;
  label?:        string;   /* v2.6 -- names the state PATH (see 15.11) */
  hint?:         string;   /* v2.6 */
  unit?:         string;   /* v2.6 -- 'degrees', 'seconds', 'page' */
  /* backend-specific fields (see 15.4) */
  extract?:      string;   /* extractor DSL string (see 15.5) */
  [k: string]: any;
}

interface EventBinding {
  backend:       BackendKind;
  label?:        string;   /* v2.6 */
  hint?:         string;   /* v2.6 */
  /* backend-specific fields */
  [k: string]: any;
}

interface ParamDecl {             /* v2.6 -- see 15.11 */
  name:      string;
  type:      'string' | 'number' | 'boolean' | 'object' | 'array';
  required?: boolean;
  unit?:     string;
  min?:      number;
  max?:      number;
  enum?:     any[];
  label?:    string;
  hint?:     string;
}

type BackendKind =
  | 'postmessage'
  | 'postmessage-listen'
  | 'sdk-call'
  | 'script-bridge'
  | 'dom-mirror'
  | 'same-origin-window'
  | 'synthetic-mutation'
  | 'synthetic-poll'
  | 'emitter-listen';     /* v2.6 */
```

I manifesti sono JSON puro (nessun callback JS). Forge, Sumi e
qualsiasi strumento futuro li generano come dato; il runtime
interpreta i nomi dei backend a partire da un vocabolario fisso.

I verbi e gli eventi hanno **esattamente un** legame. Lo stato ha un
**array ordinato** di legami: il runtime percorre la catena in ordine e
restituisce la prima fonte che si è risolta con successo.

Anche `headless` (v2.7) è opzionale, e dichiararlo è l'UNICO modo di
entrare nel profilo della sezione 19 -- non viene mai dedotto. Quando è
dichiarato, ogni binding viene verificato contro il profilo al momento
della registrazione (19.1); quando è assente, il manifesto si comporta
esattamente come in 2.5 e 2.6.

Ogni campo marcato `v2.6` è OPZIONALE: un manifesto scritto contro la
v2.5 resta valido senza modifiche. Quello che non è opzionale è essere
ben formato QUANDO è dichiarato -- una `label` che non è una stringa, o
una voce di `params` di un tipo fuori dal vocabolario qui sopra, viene
rifiutata al momento della registrazione con `invalid` (sez. 15.11).

### 15.4 Vocabolario dei backend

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

Ogni backend DEVE essere implementato dal runtime come un dispatcher
autonomo (`dispatch(binding, args, context) -> Promise<value>`).
Aggiungere un tipo di backend nuovo alla specifica richiede di alzare
la versione della specifica; i runtime che ignorano i backend
sconosciuti DEVONO rifiutare i manifesti che li dichiarano (nessun
salto silenzioso).
`emitter-listen` è il motivo per cui questo documento è 2.6 e non
2.5.3.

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

### 15.5 Mini-DSL di estrazione

I backend di stato e il backend di evento `postmessage-listen` hanno
spesso bisogno di estrarre un campo da un oggetto più grande. Il
runtime porta un minuscolo DSL dichiarativo perché i manifesti restino
soltanto JSON:

| Sintassi | Significato | Esempio di ingresso -> uscita |
|--------|---------|-------------------------|
| `field.path.to.value` | Percorso con punti. | `{a:{b:1}}` con `a.b` -> `1` |
| `attribute:NAME` | Solo DOM: leggere `el.getAttribute(NAME)`. | `<i data-x="hi">` con `attribute:data-x` -> `'hi'` |
| `text` | Solo DOM: leggere `el.textContent`. | `<span>hi</span>` con `text` -> `'hi'` |
| `classList.contains:CLASS` | Solo DOM: `el.classList.contains(CLASS)` -> booleano. | `<button class="active">` con `classList.contains:active` -> `true` |
| `value` | Solo DOM: leggere `el.value`. | `<input value="x">` con `value` -> `'x'` |
| `present` | Solo DOM: restituisce `true` se il selettore ha risolto un elemento, `false` altrimenti. | il selettore ha corrisposto -> `true` |

Nella v2.5 la composizione non è supportata; un estrattore è
esattamente una delle righe qui sopra. Un manifesto che ha bisogno di
una trasformazione complessa dichiara invece un `script-bridge`.

### 15.6 Semantica della catena di ripieghi per `state`

`state[path]` è un array di legami. `NAC.read(plugin, path)` percorre
l'array in ordine. Per ogni legame:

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

Motivazione: la catena codifica l'ordine di preferenza di chi ha
scritto il manifesto. La fonte più rapida, più economica e più fresca
viene dichiarata per prima; i ripieghi degradano con eleganza. Il
runtime non sceglie mai in silenzio una fonte peggiore per prima.

### 15.7 Provenienza delle azioni sintetiche

Ogni invio di `NAC.call` emette un evento `nac:plugin:invoked` su
`document` dopo che il backend ha restituito. Il carico del dettaglio:

```js
{
  plugin:    'collabora.writer',
  verb_path: 'uno.Bold',
  backend:   'postmessage',
  request_id: 'pi_<random hex>',
  source:    'agent',     // see sec 7
  trusted:   false,
  duration_ms: 12,
  ok:        true,
  error:     null,
}
```

Stessa forma per `nac:plugin:read` (dopo un `read`) e per
`nac:plugin:event` (la riemissione di un evento sintetizzato). `source`
vale `'agent'` per impostazione predefinita; gli host che avvolgono il
runtime in un'interfaccia utente POSSONO cambiarlo con il meccanismo
che già esiste, `NAC.set_source(...)` (sezione 7).

### 15.8 Esempio svolto -- Collabora Writer

```json
{
  "slug": "collabora.writer",
  "verbs": {
    "uno.Bold": {
      "backend": "postmessage",
      "target":  "iframe[data-collabora-frame]",
      "message": "Send_UNO_Command",
      "values":  { "Command": ".uno:Bold" }
    },
    "doc.save": {
      "backend": "postmessage",
      "target":  "iframe[data-collabora-frame]",
      "message": "Action_Save",
      "values_from_args": ["DontTerminateEdit", "Notify"]
    }
  },
  "state": {
    "selection.isBold": [
      { "backend": "dom-mirror",
        "selector": "[data-nac-id='toolbar.bold']",
        "extract":  "classList.contains:selected" },
      { "backend": "script-bridge",
        "bridge":   "collabora.python",
        "script":   "yujin_state.py",
        "function": "GetSelectionState",
        "response_match": "CallPythonScript-Result",
        "extract":  "Values.is_bold" }
    ],
    "doc.modified": [
      { "backend": "same-origin-window",
        "target":  "iframe[data-collabora-frame]",
        "path":    "app.file.modified" }
    ]
  },
  "events": {
    "doc.modified": {
      "backend": "postmessage-listen",
      "source":  "iframe[data-collabora-frame]",
      "message": "Doc_ModifiedStatus",
      "extract": "Values.Modified"
    },
    "selection.changed": {
      "backend":     "synthetic-mutation",
      "observe":     ["selection.isBold", "selection.isItalic"],
      "throttle_ms": 100
    }
  }
}
```

L'agente chiama `NAC.call('collabora.writer', 'uno.Bold')`; il runtime
instrada attraverso il backend `postmessage` e invia
`Send_UNO_Command` all'iframe. Per confermare che l'effetto è avvenuto
(vedi la sezione 17), l'agente chiama
`await NAC.read('collabora.writer', 'selection.isBold')`; il runtime
prova prima lo specchio della barra degli strumenti (veloce, gratis) e
ripiega sul ponte di script Python se lo specchio non è disponibile.
L'agente non sa mai e non gli interessa mai quale fonte ha risposto.

### 15.9 Errori

`NAC.call` e `NAC.read` rifiutano, e `subscribe` lancia (15.2), con un
`NacError` il cui `code` è uno di:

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

**Lo spazio di codici di plugin (v2.6).** I dodici codici qui sopra sono
tutto il vocabolario del contratto, e riguardano deliberatamente
l'INSTRADAMENTO: dicono che il protocollo non è riuscito ad arrivare,
mai perché l'applicazione ha detto di no. Un plugin che ha bisogno di
un codice proprio -- `row_not_materialized` come qualcosa di
distinguibile da "quella riga non esiste", un documento bloccato,
un'esportazione ancora in rendering -- lo solleva sotto il prefisso
riservato `plugin.`:

```js
const e = new Error('row 42 is not materialised');
e._code = 'plugin.row_not_materialized';
throw e;                       /* inside the backend the manifest routes to */
```

`NAC.call` e `NAC.subscribe` espongono un codice simile tale e quale su
`err.code`. Un codice che NON è nessuno dei dodici NÉ sta sotto il
prefisso `plugin.` viene rifiutato come `invalid`, con la stringa
rifiutata conservata su `err.offending_code`: un codice non dichiarato
che ha viaggiato lo stesso è esattamente il modo in cui un vocabolario
smette di essere un vocabolario. Il prefisso è riservato -- i codici del
contratto non lo prenderanno mai, così un codice di plugin
non può mai entrare in collisione con uno futuro.

### 15.10 Scoperta del registro (v2.6)

Le sezioni da 15.2 a 15.9 richiedono tutte che chi chiama conosca già
lo slug e il percorso. Fino alla 2.5.2 quella era l'UNICA porta: il
registro era leggibile da esattamente tre funzioni (`call`, `read`,
`subscribe`), così un agente che non aveva registrato il plugin lui
stesso non poteva venire a sapere che esiste. Leggeva il manifesto del
DOM (sezione 5), trovava il chrome, e la superficie canvas era
invisibile. Per una superficie che non dichiara DOM del tutto -- un
plugin di sola voce -- non c'era assolutamente niente da trovare.

```ts
NAC.plugins(): PluginDescriptor[]          /* ordered by slug */
NAC.describePlugin(slug: string): PluginDescriptor

interface PluginDescriptor {
  slug:   string;
  label:  string | null;
  hint:   string | null;
  verbs:  { verb_path: string; backend: string | null;
            label: string | null; hint: string | null;
            params: ParamDecl[] | null; handle?: string }[];
  state:  { state_path: string; backends: (string | null)[];
            label: string | null; hint: string | null;
            unit: string | null }[];
  events: { event_path: string; backend: string | null;
            label: string | null; hint: string | null;
            observe: string[] | null; event?: string }[];
}
```

Regole:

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

La scoperta è deliberatamente una lettura di quello che il manifesto
DICHIARA, non un sondaggio della superficie. Dice a un agente che cosa
esiste e come nominarlo; se la superficie risponde oggi è per questo
che ci sono `call` e `read`.

### 15.11 Autodescrizione (v2.6)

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

`label`, `hint`, `params` (verbi), `label` / `hint` / `unit` (stato ed
eventi) colmano questo. Tutti opzionali; tutti riletti attraverso
15.10.

```json
{
  "slug":  "acme.map",
  "label": "Acme map",
  "verbs": {
    "view.set": {
      "backend": "sdk-call",
      "handle":  "acme.map",
      "path":    "setView",
      "mode":    "invoke",
      "args_order": ["center", "zoom"],
      "label":   "Move the map",
      "hint":    "Centres the map on a coordinate at a zoom level",
      "params": [
        { "name": "center", "type": "array",  "required": true,
          "unit": "degrees", "label": "Centre", "hint": "[lat, lng]" },
        { "name": "zoom",   "type": "number", "required": false,
          "unit": "zoom level", "min": 0, "max": 22 }
      ]
    }
  },
  "state": {
    "view.center": [
      { "backend": "sdk-call", "handle": "acme.map", "path": "getCenter",
        "mode": "invoke", "label": "Centre of the view", "unit": "degrees" }
    ]
  },
  "events": {
    "view.moved": {
      "backend": "emitter-listen", "handle": "acme.map",
      "event": "moveend", "observe": ["view.center"],
      "label": "The map stopped moving"
    }
  }
}
```

Regole:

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

---

### 15.12 Quale superficie entra da quale porta (v2.7)

Le sezioni da 15.1 a 15.11 dicono COME un plugin raggiunge una
superficie. Non hanno mai detto QUALI superfici un adottante è atteso
portare, così un valutatore che arrivava con una griglia virtualizzata,
una mappa, un lettore video, un PDF incorporato o una scena WebXR non
trovava il proprio caso in nessuna delle due liste -- né in ciò che il
protocollo copre, né in ciò che dichiara fuori portata -- e doveva
indovinare. Indovinare a favore del protocollo è la direzione costosa:
si scopre dopo la migrazione, non prima.

Questa sezione è la risposta, superficie per superficie. Non aggiunge
alcuna primitiva, alcun backend e alcun campo di manifest: un manifest
scritto contro la v2.5 o la v2.6 non ha bisogno di modifiche. Quello
che aggiunge è una porta per ogni superficie, e la ragione.

Ci sono tre porte e solo tre:

- **DOM** (sezioni 1-14). Ciò che è azionabile è un nodo; il nome si
  risolve interrogando il documento.
- **Questo contratto di estensione** (sezione 15). Ciò che è azionabile
  non è un nodo, oppure l'azione non è un clic. Un plugin dichiara il
  routing e il runtime resta agnostico rispetto all'applicazione.
- **Fuori portata**, dichiarato. La superficie viene nominata come un
  limite pubblicato e il protocollo rifiuta invece di degradare. Un
  limite dichiarato è una virtù di un protocollo la cui intera
  affermazione è che non fa danno in silenzio.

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

La riga della sola voce è quella che questa tabella non riuscì a
riempire quando fu pubblicata, e la ragione per cui si prese una
decisione propria sta in 15.12.7: non è mai stata una questione di
instradamento. Le ultime due righe sono arrivate con la v2.11 e sono
una sola superficie vista dai suoi due lati: gli oggetti di un canvas
entrano, i pixel di un canvas no (15.12.8).

#### 15.12.1 Collezioni virtualizzate

La superficie più comune nel software gestionale, e quella in cui
questo protocollo somiglia di più al proprio nemico: le prime venti
righe rispondono, la riga 4000 no, perché il virtualizzatore non l'ha
mai montata. Un nome che funziona finché l'utente non scorre è
esattamente il danno silenzioso che NAC3 esiste per eliminare.

Il routing non è la parte difficile -- un virtualizzatore ha un'API e
`sdk-call` la raggiunge. La parte difficile è che in una collezione
virtualizzata L'IDENTITÀ SOPRAVVIVE AL NODO, mentre la sezione 7
risolve i nomi interrogando il documento. Le regole:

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

Plugin di riferimento e ricevuta: `demos/v27-virtual-grid/`, 10,000
righe su un virtualizzatore scritto a mano, guidato da
`scripts/run-demo-v27-virtual-grid.mjs`.

#### 15.12.2 Le posizioni, gli istanti e le aree sono argomenti, non nomi

Tre superfici della tabella -- le mappe, le linee del tempo dei lettori
e le scene 3D -- condividono un problema che non ha niente a che fare
con il modo di raggiungerle: ciò su cui l'utente vuole agire è UN PUNTO
IN UNO SPAZIO CONTINUO. «Centra su Berlino.» «Vai al minuto quattro.»
«Seleziona tutto ciò che sta entro questo raggio.» Un nome non può dire
questo, e quei punti sono infiniti, quindi nessun registro di nomi può
enumerarli.

NAC3 NON aggiunge uno schema di indirizzamento continuo. È una
decisione, non una omissione. Il vocabolario è quello che 15.11
pubblica già:

- L'ELEMENTO è nominato: la mappa, il lettore, la scena. Un id.
- La POSIZIONE è un ARGOMENTO di un verbo dichiarato -- tipizzato, con
  la sua unità e il suo intervallo in `params` (15.11). `view.set`
  prende gradi; `media.seek` prende secondi; un raggio prende metri.
- Un agente compone la chiamata a partire da quella dichiarazione e non
  deve mai indovinare l'unità, che è l'intera ragione per cui `unit`
  esiste.

**Confermare un effetto su un valore che si muove.** Le sezioni 6 e 18
confermano un'azione osservando un cambiamento discreto. Un valore
continuo manda a vuoto quel meccanismo: quando una lettura torna, il
valore si è già mosso, quindi l'uguaglianza su un valore campionato non
è una conferma -- è una corsa che il protocollo perderebbe a sessanta
fotogrammi al secondo. Il contratto:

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

#### 15.12.3 Canvas di mappa

Una mappa reale è MISTA, e il limite pubblicato sul canvas si legge come
se non lo fosse. I controlli -- i pulsanti di zoom, il selettore di
livelli, la casella di ricerca -- sono DOM ordinario e sono coperti
dalle sezioni 1-14. Le tessere sono sempre immagini. I marcatori sono
DOM in Leaflet e pixel in Mapbox GL o deck.gl. Quindi «una mappa è
canvas, dunque è esclusa» è falso in entrambe le direzioni, e un
adottante di Leaflet che ha letto il limite e ne ha concluso che la sua
mappa era coperta per intero aveva anch'egli la risposta sbagliata.

La porta: i controlli dal DOM, tutto il resto da questo contratto. La
vista si imposta con un verbo i cui `params` dichiarano gradi e un
livello di zoom (15.11), si rilegge attraverso un percorso di stato, e
si conferma con il `moveend` proprio della libreria (15.12.2 regola 1).
I pixel non vengono mai letti, e un marcatore disegnato dentro un
canvas è raggiungibile solo se la libreria può nominarlo nella propria
API -- che è una dichiarazione che spetta al plugin, non una promessa
che questo protocollo faccia per lui.

Plugin di riferimento e ricevuta: `demos/v26-leaflet-plugin/` contro
Leaflet 1.9.4, guidato da `scripts/run-demo-v26-leaflet-plugin.mjs` --
una libreria che questo progetto non controlla e non può aggiustare se
il contratto non le va bene.

#### 15.12.4 Lettori multimediali

Ciò che è azionabile in un lettore è metà pulsanti e metà un ISTANTE. I
pulsanti sono DOM quando il lettore disegna i propri; l'istante è
15.12.2. Due casi, e la linea fra loro non è dove un adottante se la
aspetta:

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

I verbi dichiarano le proprie unità: un salto prende secondi, una
velocità prende un moltiplicatore, una traccia di sottotitoli prende
un'etichetta di lingua BCP 47. La conferma usa gli eventi propri
dell'elemento -- `seeked`, `ratechange`, `cuechange` -- secondo 15.12.2
regola 1; un lettore che non ne emette nessuno ricade nella regola 2.

Plugin di riferimento e ricevuta: `demos/v27-media-player/`, guidato da
`scripts/run-demo-v27-media-player.mjs`.

#### 15.12.5 PDF incorporato

L'unica superficie della tabella la cui risposta onesta dipende dal
VISORE e non dal protocollo, quindi riceve entrambe le metà della
risposta invece di un verdetto.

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

Nessuna delle due metà promette OCR, inferenza di impaginazione o
lettura di pixel. Un PDF che è la scansione di un foglio non porta
testo da raggiungere, e nessuna porta di questo protocollo cambia
questo.

#### 15.12.6 Scene XR e 3D

Fuori portata, con il proprio nome, e NON come caso particolare del
canvas -- la ragione è diversa e un adottante merita quella vera. Una
scena WebXR è disegnata attraverso WebGL, quindi il limite del canvas
finisce per contenerla, ma non sono i pixel a renderla irraggiungibile:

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

Non c'è nemmeno uno standard a forma di DOM verso cui instradare:
Three.js, Babylon, A-Frame e Unity WebGL espongono ciascuno un albero
di scena diverso, e nessuno di essi è il documento.

Se un adottante porta un caso reale, la porta sarebbe questo contratto
contro l'albero di scena di un motore -- A-Frame, le cui entità sono
elementi, è il bersaglio realistico -- e quella è una decisione futura,
non una promessa fatta qui. Spendere il budget del protocollo sulla
superficie più rara prima che sulla più comune (15.12.1) sarebbe
l'ordine sbagliato.

#### 15.12.7 Interfacce di sola voce, senza alcun documento

Un'interfaccia di sola voce non ha nulla da marcare: un IVR web, un
assistente incorporato in un dispositivo, un interprete vocale senza
nessuna pagina aperta. Fino alla 2.7 questo protocollo si parlava CON la
voce sopra un documento -- la voce era il canale di ingresso e la pagina
restava la superficie.

Era l'unica riga che la tabella 15.12 non è riuscita a riempire quando è
uscita, e non perché l'instradamento fosse difficile. Chiede se un
MANIFESTO da solo basti per operare un'applicazione, e le due risposte
possibili sono due definizioni di NAC3 che non possono essere vere
insieme: uno strato di markup per documenti, oppure un contratto sulle
capacità la cui incarnazione più comune è un documento. La decisione del
proprietario D-26 (2026-11-25) ha scelto la seconda e ha chiesto che
entrambe le porte fossero costruite.

Quindi questa superficie entra da due porte insieme, cosa che nessun'altra
riga della tabella fa:

- **Il lato applicazione** entra da questo contratto di estensione, nel
  **profilo senza schermo** della sezione 19. Il manifesto è la
  superficie; ogni binding la raggiunge senza documento; e la
  provenienza che prima svaniva dove nessun documento esisteva ora
  viaggia su un canale che non è il DOM.
- **Il lato agente** entra dall'**intermediario** della sezione 11.1.
  L'istantanea delle capacità è il manifesto e non una pagina, e il
  dispacciatore chiama `call` dove una pagina avrebbe chiamato
  `click`.

Ciò che questo NON porta dentro è il parlato. Un riconoscitore e un
sintetizzatore stanno fuori da questa specifica (sezione 11) e lì
restano: un protocollo che promettesse di trascrivere starebbe
promettendo qualcosa che non implementa, e la 15.12 esiste per fermare
esattamente questo.

Plugin di riferimento e ricevuta: `demos/v27-headless-voice/`, guidato
da `scripts/run-demo-v27-headless-voice.mjs` -- senza browser, senza
rete e senza microfono, perché l'assenza di schermo è la superficie
sotto prova.

#### 15.12.8 Canvas di disegno e di scena (v2.11)

La superficie che dà il nome a questa sezione, e la riga che questa
tabella non ha avuto fino alla v2.11. Un editor di documenti, uno
strumento di design, una lavagna, una tavola di diagrammi, un grafico
dipinto in un `<canvas>`: l'ospite è un nodo, il suo interno è un
grafo di scena, e niente di quell'interno sta nel documento. La
decisione del proprietario D-38 (2026-11-29) la manda per questo
contratto.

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

Quindi la porta è questo contratto più una convenzione: **l'indice
dell'interno.**

**1. All'interno si arriva per un percorso di stato.** Un'estensione
la cui superficie ha un interno dichiara `objects.index`, che risponde
con una voce per ogni oggetto che l'applicazione considera
indirizzabile. Un manifesto che marca un contenitore come `canvas`
(sezione 1) e non dichiara nessun indice ha dichiarato una superficie
che nessuno può enumerare; è questa la condizione che questa
sottosezione esiste per eliminare.

**2. Cosa porta una voce.** `id`, `name` e `class` sono
OBBLIGATORI. `label` e una geometria DOVREBBERO esserci quando
l'applicazione le ha: una `box` nel sistema di coordinate PROPRIO
dell'applicazione, la cui unità è dichiarata nel manifesto secondo
15.11 --- unità di scena per un disegno, unità di canvas per una
figura ---, più qualunque proprietà che l'applicazione consideri parte
dell'oggetto. Una voce PUÒ portare `in_viewport` (vedi la regola 5) e
PUÒ nominare relazioni fra oggetti, come una freccia nomina i suoi due
estremi.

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

**4. Le coordinate viaggiano come argomenti, mai come nomi**
(15.12.2). Un verbo prende `x` e `y` in unità dichiarate; niente viene
indirizzato da dove si trova.

**5. I due rifiuti.** Un oggetto che l'indice non porta è
`plugin.object_not_found`. Un oggetto che È nell'indice ed è fuori da
quello che l'utente può vedere --- scorso via, superato dallo zoom, su
un livello nascosto o in una serie nascosta --- è
`plugin.object_offscreen`. Sono risposte diverse per la stessa ragione
per cui 15.12.1 separa una riga che non esiste da una riga che non è
dipinta: una significa fermati, l'altra significa portala in vista e
riprova, e un agente che non le distingue farà quella sbagliata.

**6. Il raster resta fuori, dichiarato.** Nessun primitivo legge la
mappa di bit, nessun verbo punta per coordinata di pixel, niente qui
fa OCR su quello che è stato dipinto. È questa la linea fra questo
protocollo e un agente che lavora da schermate, e un limite scritto è
un pregio di un protocollo la cui intera affermazione è che non fa
danno in silenzio. Un'applicazione il cui interno esiste SOLO come
pixel --- un'immagine raster, una pagina scansionata, un fotogramma
video --- non ha indice da dichiarare e non entra da questa porta.

**7. Quello che questa porta NON dà.** `narrate`, `tree`, `context` e
`snapshot` restano ciechi all'interno: risolvono contro il documento,
l'interno non ha nodi, e comunque richiedono un documento (sezione
19.3). Un agente enumera un canvas leggendo `objects.index`. Questo è
dichiarato invece che corretto di proposito: insegnare a tre funzioni
pubblicate a rispondere per gli interni di un'estensione cambierebbe
il comportamento di chiamate che oggi restituiscono un vuoto noto, e
la promessa 3 della sezione 12 vale più della comodità.

**8. Non aggiunge nessun primitivo, nessun backend e nessun campo di
manifesto.** Ogni pezzo qui sopra è una convenzione su quello che da
15.2 a 15.9 è già definito; un manifesto scritto contro la v2.6
continua a funzionare senza toccarlo. Questo conta oltre l'ordine: la
15.4 dichiara che aggiungere un backend alza la versione del
meccanismo, e niente di tutto questo lo fa.

**I nomi di verbo che un'estensione DOVREBBE usare**, perché due
canvas scritti da due squadre appaiano uguali a un agente:
`object.create`, `object.connect`, `object.move`, `object.resize`,
`object.style`, `object.label`, `object.select`, `object.delete`,
`scene.clear`, `view.fit`, `view.scroll_to`. Una superficie che legge
soltanto dichiara solo l'indice e i verbi che ha davvero; dichiarare
un verbo che non è implementato è il danno silenzioso, non ometterne
uno.

Estensioni di riferimento e ricevute, entrambe contro librerie che
questo progetto non controlla:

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

---

## 16. Navigazione ad albero (v2.5 -- PUBBLICATA in 2.5.0-alpha.5 / RFC V25-02)

Primitive di navigazione gerarchica dei comandi, per i percorsi di
assistenza e gli esecutori vocali che hanno bisogno di descrivere cosa
possono fare a partire dal fuoco corrente.

**Superficie dell'API:**

- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Risale da `document.activeElement` attraverso gli elementi antenati
  che portano `data-nac-id`, fermandosi alla radice del plugin.
  Restituisce un percorso vuoto se niente ha il fuoco dentro il
  plugin. Il `label` di ogni passo viene da `narrate` (sezione 17).

- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Enumera i figli indirizzabili IMMEDIATI di `rootId` (oppure della
  radice del plugin, se omesso). "Immediato" vuol dire che non c'è
  nessun altro elemento con `data-nac-id` fra il punto di partenza e
  il figlio. Per ogni voce:
  - `label` risolto tramite `narrate`
  - `opens` rispecchia l'attributo `data-nac-opens` quando è presente
  - `leaf` vale `true` quando `data-nac-leaf` è presente

**Attributi per chi scrive:**

- `data-nac-opens="<target-nac-id>"`: dichiara che questo nodo apre /
  scende verso l'elemento identificato dall'id di destinazione.
  Permette agli agenti di seguire la catena di navigazione senza
  indovinare nomi.
- `data-nac-leaf`: marcatore terminale esplicito; gli agenti a valle
  sanno che non è possibile scendere ulteriormente.

**Errori:** `tree` restituisce `[]` per un rootId sconosciuto (vuoto
silenzioso, non un errore). `context` restituisce sempre
`{ breadcrumb: [] }` per i plugin sconosciuti.

---

## 17. Etichette di assistenza (v2.5 -- PUBBLICATE in 2.5.0-alpha.5 / RFC V25-03)

Risoluzione canonica delle etichette leggibili da una persona. Un'unica
funzione per gli screen reader, la sintesi vocale, i percorsi vocali, i
registri di audit, le superfici di assistenza mobili.

**Superficie dell'API:**

- `NAC.narrate(plugin, nac_id) -> string | null`
  Restituisce `null` se il plugin o il nac_id non si trovano.
  Altrimenti l'etichetta che segue questo ordine di priorità stretto:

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

  I valori che sono soltanto spazi, a qualsiasi livello, scendono al
  livello successivo.

**Validazione:** `validate_global()` può emettere avvisi nel gruppo
`plugin_instance_violations` per i nac_id di forma ordinale (`btn-1`,
`btn-2`, ...) a cui manca una qualsiasi delle etichette dei livelli
superiori.

---

## 18. Rilevamento dell'effetto (v2.5 -- PUBBLICATO in 2.5.0-alpha.5 / RFC V25-04)

Chiude il buco del "danno silenzioso": un agente conferma l'EFFETTO di
un'azione, non soltanto che il comando è stato emesso. Le due primitive
si compongono con `NAC.read()`, quindi funziona qualsiasi backend di
V25-01 (postmessage, sdk-call, dom-mirror, ...).

**Superficie dell'API:**

- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Interroga `NAC.read(plugin, statePath)` periodicamente finché il
  comparatore non restituisce un valore vero oppure finché non scade
  il termine. Si risolve con il valore risolto; rifiuta con
  `NacError('timeout', ...)` alla scadenza.

  I fallimenti di lettura durante l'interrogazione vengono ritentati
  fino alla scadenza (trattati come "non ancora osservabile", non come
  un errore duro).

  Opzioni:
  - `timeout_ms` (`5000` per impostazione predefinita)
  - `poll_ms` (`100` per impostazione predefinita)
  - `comparator` (`(cur, want) => cur === want` per impostazione
    predefinita) Riceve `(current, expected)` e restituisce un
    booleano.

- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Legge lo stato, attende `actionFn()`, rilegge lo stato. Restituisce
  entrambi gli scatti e un booleano `changed` calcolato con un
  confronto JSON-stringify (quindi anche `undefined` contro un valore
  viene segnalato come cambiato). I fallimenti di lettura si riducono a
  `undefined`.

**Note di composizione:** `diff` cattura soltanto lo scatto di INIZIO e
quello di FINE; NON osserva gli stati intermedi dentro l'azione. Usa
`expect` se quello che ti interessa è "lo stato passa per un certo
valore preciso a un certo punto".

---

## 19. Profilo senza schermo -- il manifesto come superficie (v2.7)

Le sezioni da 1 a 14 indirizzano nodi. La sezione 15 indirizza una
superficie che un nodo non può raggiungere. Nessuna delle due dice cosa
accade quando non c'è ALCUN documento, e la 15.12.7 manda quel caso
qui.

Questa sezione non aggiunge alcun primitivo e alcun backend. Quello che
dice è che il contratto di estensione È GIÀ un'interfaccia di capacità:
un plugin i cui binding raggiungono tutti la loro superficie senza
documento è operabile senza documento, e `plugins()` +
`describePlugin()` sono la superficie di risoluzione, perché leggono il
manifesto e mai la pagina. Quello che mancava non era l'instradamento.
Era la dichiarazione, i rifiuti, e una cosa che davvero non c'era: un
canale di provenienza che non sia il DOM.

**Cosa decide questo sul protocollo**, perché le due affermazioni non
possono essere vere insieme: NAC3 è un contratto sulle CAPACITÀ. Il
documento è la sua incarnazione più comune, quella che scrivono tutte le
sezioni precedenti alla 15, e quella a cui un adottante dovrebbe
continuare a rivolgersi quando una pagina esiste -- ma non è la
definizione. Un nome si risolve contro quello che il contratto dice: un
nodo, dove c'è un documento; un percorso dichiarato di verbo, stato o
evento, dove non c'è.

### 19.1 Il profilo si dichiara, e il predicato è meccanico

Un manifesto entra nel profilo dichiarandolo:

```json
{ "slug": "clinic", "headless": true, "verbs": { }, "state": { }, "events": { } }
```

Dei nove backend di 15.4, tre raggiungono la loro superficie senza
documento e sei no. Questa è una proprietà di ciò che ognuno fa, non una
politica:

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

Le regole:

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

### 19.2 Risoluzione senza documento

Lo spazio di identificatori di questo profilo sono i percorsi propri del
manifesto -- verbi, stato, eventi. Non ci sono attributi `data-nac-*`,
perché non c'è dove metterli.

Un agente, allora, risolve in tre passi, e tutti e tre esistevano già:
`plugins()` per scoprire, `describePlugin(slug)` per leggere la forma
(le etichette, i suggerimenti, i parametri e le unità di 15.11 sono ciò
che la rende dicibile), `call` / `read` / `subscribe` per agire. Non
c'è istantanea di `describe()`, perché non c'è nulla da fotografare: il
manifesto È l'istantanea, e a differenza di una pagina non cambia
mentre l'agente la legge.

### 19.3 I primitivi del DOM rifiutano in chiuso

Senza documento, i primitivi delle sezioni da 1 a 14 DEVONO rifiutare
con `no_document` -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global` e qualunque altro che risolva un
nome interrogando il documento. Il rifiuto nomina la porta che invece
esiste (`call` / `read` / `subscribe`).

Due note, perché il comportamento precedente era peggio che inutile:

- Fino alla 2.6 quei primitivi lanciavano un
  `ReferenceError: document is not defined` crudo, dalla riga che per
  caso toccava il documento per prima. Quello non è un codice su cui un
  chiamante possa ramificare, e si legge come un difetto del runtime
  anziché come un rifiuto.
- `validate_global()` restituiva `{ok: true}` per un albero che non
  esiste. Un verde falso è peggio di un crollo: un passo di compilazione
  poteva riferire una pagina conforme dove non c'era nessuna pagina.

Quello che questo NON cambia: importare il runtime dove nessun documento
esiste -- Node, un worker, una compilazione SSR -- resta supportato e
resta silenzioso, come dalla 2.2.1. Solo CHIAMARE un primitivo del DOM
rifiuta, e rifiuta per nome.

### 19.4 Conferma e provenienza senza eventi del DOM

La famiglia `nac:plugin:*` di 15.7 viene dispacciata su `document`.
Senza documento, tutte le release fino alla 2.6 la perdevano: il
dispaccio stava dentro un `try/catch`, la chiamata riferiva successo, e
da nessuna parte si diceva che una riga era stata buttata. Un'azione non
verificabile è il danno silenzioso che la sezione 7 esiste per
eliminare, e il runtime lo stava commettendo.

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

### 19.5 Cosa non promette il profilo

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

Plugin di riferimento e ricevuta: `demos/v27-headless-voice/`, guidato
da `scripts/run-demo-v27-headless-voice.mjs`. Prenota un appuntamento
da un capo all'altro in un processo senza `document` e senza `window`,
caricando il runtime dall'ingresso pubblicato del pacchetto; la ricevuta
di una corsa senza schermo è una trascrizione e una traccia di audit,
non uno screenshot.

---

*Questo documento è la specifica canonica di NAC3 v2.5. Le sezioni
0-14 sono invariate rispetto alla v2.4 stabile. Le sezioni 15-18 sono
pubblicate nella v2.5; la sezione 19, nella v2.7. Le modifiche a questo file costituiscono
cambiamenti della specifica e richiedono un RFC; vedi
`CONTRIBUTING.md`.*
