<!-- nac3-translation-store
locale: de
source: SPEC.md
source_version: 2.11.2
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 NAC3 -- Native Agent Contract | heading -->
# NAC3 -- Native Agent Contract

<!-- u 407f10063f17 | 1 NAC3 -- Native Agent Contract | prose -->
**Version:** 2.11.2 (stabil -- die v2.5-Oberfläche, die Plugin-Erweiterungshaken der v2.6 (Entdeckung, Selbstbeschreibung, emitter-listen), die Authentizitätsoberfläche der v2.7 (HMAC-geprüfte Manifeste, Herkunft der Zustellung, der sondierende Validator, die Oberflächentüren von 15.12, das Profil ohne Bildschirm), das Vokabular der v2.8 (45 Oberflächenrollen, 7 deklarierte Aliasse, die vollständige Ereignistabelle von 6.4 und `register_role`), das Dokumentvokabular der v2.9 und die Blätter der v2.10: die acht Rollen, die eine Familie vervollständigen, die dieses Dokument bereits deklariert hatte, dazu `declare_completion_event` -- die Tür, durch die ein Host sagen kann, welches Ereignis eine kanonische Rolle bestätigt, für die das Protokoll keines deklariert, und die Tür der v2.11 für das Innere der Zeichenfläche: die Zeile der Zeichenfläche in 15.12 mit dem Verzeichnis des Inneren aus 15.12.8, und das Raster als ausserhalb des Umfangs erklärt)
**Status:** Stabile Version. Das npm-Dist-Tag `latest` zeigt hierher; Abschnitt 9.1 sagt, was das garantiert und was eine Vorabversion nicht garantiert. Dieses Dokument deklariert seine Version an genau einer Stelle, der Zeile oben. Die veröffentlichten RFCs und ihre Belege aus Schicht 2 + Schicht 3 sind in `README.md` und `runtime/CHANGELOG.md` aufgeführt.
**Lizenz:** Apache-2.0
**Herausgeber:** Yujin (yujin.app)
<!-- u 0b1780790faf | 2 0. Purpose | heading -->
## 0. Zweck

<!-- u 582895d698d2 | 2 0. Purpose | prose -->
NAC3 ist ein Vertrag zwischen Web-Oberflächen und den Agenten, die sie
steuern. Zu den Agenten gehören Sprachausführer, LLM-Vermittler,
RPA-Bots, Barrierefreiheitswerkzeuge und End-to-End-Testausführer. Der
Vertrag legt fest:

<!-- u 7c6c7f420b83 | 2 0. Purpose | prose -->
1. **Wie Elemente benannt werden** -- damit ein Agent "klicke auf den
   Speichern-Knopf" sagen und das auf einen einzigen DOM-Knoten
   auflösen kann.
2. **Wie Verben angewandt werden** -- damit ein Agent `NAC.click(id)`,
   `NAC.fill(id, value)`, `NAC.tab(plugin, key)` usw. aufrufen kann,
   ohne Klebecode pro Anwendung.
3. **Wie der Abschluss signalisiert wird** -- damit ein Agent weiß,
   wann ein Schritt fertig ist, mit einer deterministischen
   Ereignisfamilie pro Rolle.
4. **Wie die Herkunft erhalten bleibt** -- damit ein nachgelagertes
   System einen echten Benutzerklick von einem synthetisierten
   unterscheiden kann.

<!-- u 878edf1e669e | 2 0. Purpose | prose -->
NAC3 legt eine dünne Schicht über das Framework, mit dem du schon
rendert. Es ersetzt weder ARIA noch React, Vue oder dein Design-System.

<!-- u c5107b92723f | 3 1. Roles | heading -->
## 1. Rollen

<!-- u 1c95af0b21ce | 3 1. Roles | prose -->
Jedes für einen Agenten relevante DOM-Element trägt `data-nac-role`.

<!-- u bee50613ffdc | 4 1.1 Core roles | heading -->
### 1.1 Kernrollen

<!-- u 345f9daa4832 | 4 1.1 Core roles | prose -->
Die Rollen unten sind das Vokabular, das das Protokoll seit v1.0
deklariert, plus die Ergänzungen, die jede Zeile vermerkt:

<!-- u dfae9890f1ae | 4 1.1 Core roles | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `plugin` | Ein in sich geschlossenes Oberflächenmodul (eine Seite, ein Panel, eine Sammlung von Widgets). | `<article data-nac-plugin="invoice">` |
| `section` | Ein Orientierungspunkt innerhalb eines Plugins (Kopf, Körper, Fuß, Seitenleiste). | `<section data-nac-role="section">` |
| `region` | Ein benennbarer Bereich innerhalb eines Abschnitts (eine Kartengruppe, eine Ergebnisliste). | `<div data-nac-role="region">` |
| `action` | Ein klickbares Widget, das ein Verb auslöst (Knopf, Link als Knopf). | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | Eine Eingabe, die der Benutzer tippt oder umschaltet (Text, Zahl, Kontrollkästchen, Radio, Datum, Datei). | `<input data-nac-role="field">` |
| `option` | Eine auswählbare Option innerhalb eines Feldes (Kind einer Combobox / eines Select / einer Radiogruppe). | `<li data-nac-role="option">` |
| `tab` | Ein umschaltbarer Panel-Wähler. **Pflicht, wenn `data-nac-id` auf `^tab\.` passt** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | Eine Stufe des Brotkrümelpfads. | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | Ein Auf-/Zuklapp-Steuerelement. | `<button data-nac-role="accordion-toggle">` |
| `step` | Eine Schrittanzeige eines Assistenten. | `<li data-nac-role="step">` |
| `pagination-item` | Ein Seitensprung-Steuerelement in einer blätterbaren Liste. | `<button data-nac-role="pagination-item">` |
| `confirm-button` | Ein Bestätigen/Abbrechen-Knopf in einem Bestätigungsdialog. | `<button data-nac-role="confirm-button">` |
| `sort-control` | Eine Spaltenkopfzeile, die sortiert. | `<th data-nac-role="sort-control">` |
| `filter-control` | Ein Auslöser für einen Spaltenfilter. | `<button data-nac-role="filter-control">` |
| `data-table` | Der Host einer Datentabelle (seit 2.1). | `<table data-nac-role="data-table">` |
| `navigation` | Ein Navigationsbereich als Orientierungspunkt. **Kein Tab.** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | Der Modaldialog einer Bestätigungsanfrage. | `<div data-nac-role="confirm-dialog">` |
| `draggable` | Ein Element, das der Benutzer aufnehmen und verschieben kann (seit 1.6.2). | `<li data-nac-role="draggable">` |
| `drop-target` | Ein Ort, an dem ein `draggable` abgelegt werden kann (seit 1.6.2). | `<ul data-nac-role="drop-target">` |
| `button` | **Geduldet, nicht empfohlen.** Ein Altknopf, der nur klickbar sein muss, ohne Aktionsvertrag. Das Runtime behandelt ihn wie `action`. Bevorzuge `action` mit einem ausdrücklichen `data-nac-action`. | `<button data-nac-role="button">` |

<!-- u 988c0b6a685f | 5 1.2 Surface roles (v2.8) | heading -->
### 1.2 Oberflächenrollen (v2.8)

<!-- u a4388c047bf2 | 5 1.2 Surface roles (v2.8) | prose -->
Die zwanzig Rollen oben sind das Vokabular, das das Protokoll bis
v2.7 deklarierte. Es ist nicht das Vokabular, das das Protokoll
*benutzte*: gemessen an diesem Baum am 2026-11-25, **waren 67
verschiedene Rollen im Einsatz und 52 davon waren nirgends
deklariert** -- nicht in dieser Tabelle, nicht in der Menge der dem
Runtime bekannten Rollen, nicht in der Karte der
Abschlussereignisse eines Klicks. Das Runtime gab bereits 121
verschiedene `nac:*`-Ereignisse aus, von denen dieses Dokument 16
benannte.

<!-- u 231048d67d49 | 5 1.2 Surface roles (v2.8) | prose -->
Diese Lücke war nicht kosmetisch. `NAC.click()` wählt das Ereignis,
auf das es wartet, anhand der Rolle des Elements, und eine Rolle, die
es nicht kennt, fällt auf die `action`-Familie zurück -- also wartete
ein Klick auf ein Widget, das mit `nac:map:marker_selected` antwortet,
fünf Sekunden auf `nac:action:succeeded`, lief in die Zeitüberschreitung
und meldete, *das Widget* habe nicht bestätigt. Das Protokoll
beschuldigte die Seite, ein Wort nicht zu sprechen, das das Protokoll
nicht hatte.

<!-- u 26e025b5fa1f | 5 1.2 Surface roles (v2.8) | prose -->
Die Rollen unten schließen diese Lücke. Sie sind **additiv**: nichts
in der Tabelle oben hat seine Bedeutung geändert, und Versprechen 3
von Abschnitt 12 (die Menge der kanonischen Rollen schrumpft nie) gilt
weiter. Abschnitt 1.5 deklariert die sieben überlieferten
Schreibweisen, die dieser Baum angesammelt hatte, jede der kanonischen
Rolle zugeordnet, die sie bedeutet, sodass kein Markup, das
funktionierte, aufhört zu funktionieren.

<!-- u d049c22c52e4 | 5 1.2 Surface roles (v2.8) | prose -->
**Karten.** Das Innere einer Karte wird gezeichnet, nicht markiert.
Der Host adressiert, was ihm gehört; die Pixel bleiben außer Reichweite
(Abschnitt 15.12).

<!-- u 6c194b68656f | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `map` | Das Sichtfeld einer Karte. Ihr eigener Zustand (Zentrum, Zoom) ist lesbar; ihr Inneres wird über die Elemente unten erreicht, nie über Koordinaten in einer id. | `<div data-nac-role="map">` |
| `map-layer` | Eine Ebene einer Karte, die ein- und ausgeschaltet werden kann. | `<li data-nac-role="map-layer">` |
| `map-marker` | Ein Punkt von Interesse auf einer Karte. | `<button data-nac-role="map-marker">` |

<!-- u 9ceb27eaf8a3 | 5 1.2 Surface roles (v2.8) | prose -->
**Diagramme.** Die einzige Familie, in der ein Agent *lesen* muss,
nicht drücken. `chart-series` ist der bedienbare Teil; `chart-point`
trägt den Datenpunkt und ist nur lesbar.

<!-- u bc59f3226da8 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `chart` | Der Host eines Diagramms. | `<figure data-nac-role="chart">` |
| `chart-series` | Eine Serie eines Diagramms. Klickbar: eine Serie ein- und auszuschalten ist die Operation, die ein Diagramm anbietet. | `<li data-nac-role="chart-series">` |
| `chart-point` | Ein Datenpunkt einer Serie. Nur lesbar: er ist adressierbar, damit ein Agent einen Wert lesen kann, den er sonst aus den Pixeln ableiten müsste. | `<circle data-nac-role="chart-point">` |

<!-- u 8f10ca044288 | 5 1.2 Surface roles (v2.8) | prose -->
**Kalender.**

<!-- u 1420c3628355 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `calendar` | Der Host eines Kalenders. Trägt seinen eigenen Ansichtszustand (Monat / Woche / Tag), der sich ändert, ohne dass ein Element bedient wird. | `<div data-nac-role="calendar">` |
| `calendar-event` | Ein Eintrag eines Kalenders. | `<li data-nac-role="calendar-event">` |

<!-- u 548c83ffab37 | 5 1.2 Surface roles (v2.8) | prose -->
**Baum.**

<!-- u 58a05037409e | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `tree` | Der Host eines Baums. | `<ul data-nac-role="tree">` |
| `tree-node` | Ein Knoten eines Baums. Sein Aufklappzustand ist `data-nac-state`, keine eigene Rolle. | `<li data-nac-role="tree-node">` |
| `tree-children` | Der Container, der die Kinder eines `tree-node` trägt. Er existiert als Rolle, weil ein zugeklappter Teilbaum im DOM vorhanden und nicht bedienbar ist, und genau diese Unterscheidung muss ein Agent treffen können. | `<ul data-nac-role="tree-children">` |

<!-- u a486631e029d | 5 1.2 Surface roles (v2.8) | prose -->
**Timeline.** Eine Timeline ist meist paginiert, und deshalb sind ihre
Ladeereignisse normativ (Abschnitt 6.4): ein Agent, der
`nac:timeline:loaded_more` nicht hören kann, meldet die erste Seite,
als wäre sie der gesamte Datensatz.

<!-- u 4933f83f5171 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `timeline` | Ein chronologischer Verlauf. | `<ol data-nac-role="timeline">` |
| `timeline-item` | Ein Eintrag einer Timeline. | `<li data-nac-role="timeline-item">` |

<!-- u b8b82138205f | 5 1.2 Surface roles (v2.8) | prose -->
**Carousel.** Die einzige Familie, in der das Protokoll über Zeit
sprechen muss: ein Carousel mit Autoplay ändert sich, ohne dass es
jemand anfasst, also kann das, was ein Agent gerade gelesen hat,
aufhören wahr zu sein. Abschnitt 6.4 hält `nac:carousel:advanced` (das
Verb hat sich erfüllt) getrennt von `nac:carousel:slide_changed` (der
Zustand hat sich bewegt, möglicherweise von selbst).

<!-- u 44c1490066a6 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `carousel` | Ein Folien-Container, der von selbst weiterschalten KANN. | `<div data-nac-role="carousel">` |
| `carousel-slide` | Eine Folie eines Carousel. | `<li data-nac-role="carousel-slide">` |

<!-- u 9edfa8bfe4be | 5 1.2 Surface roles (v2.8) | prose -->
**Live Regions.** Was der Agent nicht verlangt hat und wovon er
trotzdem erfahren muss. Diese bilden eins zu eins auf ARIA ab, und das
ist Absicht: `docs/ACCESSIBILITY.md` behauptet, dass das, was eine
Oberfläche für einen Agenten navigierbar macht, sie für einen
Screenreader navigierbar macht, und hier hört das auf, ein Satz zu
sein.

<!-- u a0ea3fbd52d5 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `status` | Eine kurze Aussage über den aktuellen Zustand, an derselben Stelle ersetzt (ARIA `role="status"`, polite). | `<span data-nac-role="status">` |
| `log` | Ein nur wachsendes Protokoll, in dem neue Einträge am Ende ankommen (ARIA `role="log"`). | `<div data-nac-role="log">` |
| `toast` | Eine flüchtige Benachrichtigung, die von selbst verschwindet. Ein Klick darauf verwirft sie. | `<div data-nac-role="toast">` |
| `toast-region` | Der Container, an den ein `toast` angehängt wird. Dasselbe Element/Container-Paar wie `data-table` und `row`. | `<div data-nac-role="toast-region">` |
| `banner` | Eine Benachrichtigung, die bleibt, bis sie verworfen wird. | `<div data-nac-role="banner">` |
| `feedback` | Das Ergebnis einer Operation, an das Steuerelement geklebt, das es erzeugt hat: ein Zustand, eine Meldung und ein optionaler Fehler. Enger als `status`, und `NAC.read_feedback()` liest es, weshalb es eine eigene Rolle ist. | `<span data-nac-role="feedback">` |

<!-- u 54e246da42a7 | 5 1.2 Surface roles (v2.8) | prose -->
**Überlagerungen.** Eine Überlagerung schafft das einzige Problem,
das ein Agent nicht allein umgehen kann: was dahinter war, ist
weiterhin im DOM und nicht mehr bedienbar. Ein überlagernder Host
SOLLTE `undrivable_until` (Abschnitt 19.1) an den Einträgen
deklarieren, die er verdeckt, damit eine Verweigerung das Tor benennt,
statt ein verstecktes Element zu melden.

<!-- u 9314531be574 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `modal` | Eine Überlagerung, die die ganze Fläche dahinter verdeckt. `confirm-dialog` ist der Spezialfall eines Modals, das eine Bestätigung verlangt; `modal` ist der allgemeine Fall. | `<div data-nac-role="modal">` |
| `drawer` | Eine an einer Kante verankerte Überlagerung. Die einzige Rolle mit einem eigenen Zwischenzustand (`peek`: teilweise offen, und was in diesem Zustand bedienbar ist, deklariert der Host). | `<aside data-nac-role="drawer">` |
| `bottom-sheet` | Eine an der Unterkante verankerte Überlagerung. | `<div data-nac-role="bottom-sheet">` |

<!-- u 9c18297a2133 | 5 1.2 Surface roles (v2.8) | prose -->
**Steuerelemente, deren Wert nicht ihr Text ist.** Ein Combobox zeigt
„Argentinien" und sendet `AR`; ein Slider zeigt eine Position und
sendet eine Zahl. Diese deklarieren, dass das Feld auflösbare Optionen
oder einen Zahlenbereich hat, und genau das sagt einem Agenten, über
`NAC.options()` / `NAC.set_options_resolver()` (Abschnitt 5.1.3) zu
gehen, statt zu tippen, was er sieht.

<!-- u e72cee8c354b | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `combobox` | Ein Feld, dessen sichtbarer Text nicht sein Wert ist. | `<input data-nac-role="combobox">` |
| `listbox` | Eine Liste von Optionen, deren Auswahl der Wert ist. Ihre Kinder sind `option`. | `<ul data-nac-role="listbox">` |
| `slider` | Ein Steuerelement für einen kontinuierlichen Wert. | `<input type="range" data-nac-role="slider">` |
| `richtext` | Ein Rich-Text-Editor. Seine Operationen (Format, Link, Erwähnung) sind keine Wertänderungen und haben eigene Ereignisse. | `<div data-nac-role="richtext">` |

<!-- u 453155eab296 | 5 1.2 Surface roles (v2.8) | prose -->
**Tabs, Schritte und Akkordeons: die Container, die dem Protokoll
fehlten.** Jede dieser drei Familien deklarierte ihr *Steuerelement*
und nicht ihren *Inhalt*, also konnte ein Agent einen Tab aktivieren
und hatte keine Möglichkeit, das Erschienene zu benennen.

<!-- u 397c19426e94 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `tablist` | Der Container der `tab`-Steuerelemente (ARIA `role="tablist"`). | `<div data-nac-role="tablist">` |
| `tabpanel` | Der Inhalt, den ein `tab` zeigt (ARIA `role="tabpanel"`). | `<section data-nac-role="tabpanel">` |
| `stepper` | Der Container der `step`-Anzeigen. | `<ol data-nac-role="stepper">` |
| `accordion-section` | Der Inhalt, den ein `accordion-toggle` zeigt. | `<section data-nac-role="accordion-section">` |

<!-- u c31c92728c79 | 5 1.2 Surface roles (v2.8) | prose -->
**Navigations-Container.** Gemessen, nicht angenommen: in diesem Baum
sitzt `breadcrumb` auf einem `<nav>` und `pagination-control` auf dem
Container des Seitenblätterers, also war keines von beiden eine
rivalisierende Schreibweise von `breadcrumb-item` /
`pagination-item`. Es waren die Container, und die Container waren
nie deklariert worden.

<!-- u f1121cb255a1 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `breadcrumb` | Der Container der `breadcrumb-item`-Sprünge. | `<nav data-nac-role="breadcrumb">` |
| `pagination-control` | Der Container der `pagination-item`-Steuerelemente. | `<div data-nac-role="pagination-control">` |

<!-- u 359def68c468 | 5 1.2 Surface roles (v2.8) | prose -->
**Identität und der Zustand der Oberfläche selbst.** Die letzten zwei
sind die, die einem Agenten am meisten bedeuten und am schwersten zu
sagen waren: der Unterschied zwischen „noch nicht geladen", „hier ist
nichts, und das ist kein Fehler" und „es ist fehlgeschlagen" ist der
Unterschied zwischen warten, weitermachen und ein Problem melden.
Keine der vier ist klickbar, und keine steht in der Karte der
Abschlussereignisse -- sie dort hineinzusetzen würde `click()` einen
Abschluss versprechen lassen, den niemand ausgibt.

<!-- u ad24c5e4a1f0 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `avatar` | Die visuelle Identität einer Person oder eines Kontos. Nur lesbar. | `<span data-nac-role="avatar">` |
| `presence-indicator` | Die Verfügbarkeit einer Person oder eines Kontos. Ändert sich, ohne bedient zu werden; ihr Wert steht in `data-nac-state`. | `<span data-nac-role="presence-indicator">` |
| `skeleton` | Ein Platzhalter, der dort steht, wo der echte Inhalt sein wird. Bedeutet **noch nicht geladen**, nie „leer". | `<div data-nac-role="skeleton">` |
| `empty-state` | Das Element, das anstelle des Inhalts gezeigt wird, wenn es keinen gibt. Bedeutet **es gibt nichts zu zeigen, und das ist kein Fehler**. | `<div data-nac-role="empty-state">` |

<!-- u bb800d052357 | 5 1.2 Surface roles (v2.8) | prose -->
**Struktur.** Die letzte Gruppe ist die, in der die Arbeit vor allem
darin lag, was NICHT zu deklarieren ist (die Verwerfungen stehen in
Abschnitt 1.5). Diese sieben blieben, weil jede von etwas konsumiert
wird: drei werden vom Referenz-Runtime selbst abgefragt, eine ist der
Host eines dokumentierten Verbs, und eine ist die Tür, die Abschnitt
15.12 entschied.

<!-- u b7d8debe6b8a | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `list` | Eine geordnete Sammlung. Der Host von `NAC.reorder()`, dessen Abschlussereignis `nac:list:reordered` ist. | `<ul data-nac-role="list">` |
| `row` | Eine Zeile einer `data-table`. Wird vom Referenz-Runtime gelesen, um die ids der Zellen zu platzieren. | `<tr data-nac-role="row">` |
| `menu` | Ein Aufklappmenü. **Kein `navigation`-Landmark**: ein Menü ist flüchtig und verdeckt, ein Landmark ist dauerhaft. | `<div data-nac-role="menu">` |
| `label` | Der menschliche Name eines Steuerelements. Wird vom Referenz-Runtime gelesen, wenn es eine Beschriftung für ein Element ableitet, das keine hat. | `<span data-nac-role="label">` |
| `value` | Der gerenderte Wert eines Datenpunkts. Nur lesbar, und der Grund, warum es existiert: ein bildschirmloser Agent (Abschnitt 19) hat keinen anderen Weg, eine Zahl zu adressieren, die nur auf dem Bildschirm steht. | `<strong data-nac-role="value">` |
| `paragraph` | Ein zum Lesen adressierbarer Prosablock. Aus demselben Grund deklariert wie `value`: unter Abschnitt 19 ist Lesen eine Fähigkeit, keine Nebenwirkung davon, einen Bildschirm zu haben. | `<p data-nac-role="paragraph">` |
| `canvas` | Ein Host, dessen Inneres **nicht im DOM ist**. Eine Rolle genügt nicht, um es zu bedienen: sein Inneres wird über den Plugin-Erweiterungsvertrag von Abschnitt 15 erreicht, und das ist die Tür, die Abschnitt 15.12 dieser Oberfläche zugewiesen hat. `canvas` ohne diesen Vertrag zu deklarieren hieße zu versprechen, was nicht geliefert werden kann. | `<div data-nac-role="canvas">` |

<!-- u d84bd2aa5c48 | 5 1.2 Surface roles (v2.8) | prose -->
**Dokument (v2.9).** Die Gruppe, die das Messen der eigenen Website
dieses Projekts in die Tabelle gebracht hat. Der Generator, der diese
Spezifikation als NAC3-Seite rendert, malt diese fünf auf jede Seite,
die er ausgibt -- 45 677 Elemente auf 526 Seiten, gemessen am
2026-11-27 mit dem veröffentlichten Validator -- und bis v2.9 hatte
das Vokabular sie nicht, sodass das Dokument, das das Vokabular
deklariert, mit Wörtern ausgeliefert wurde, die es selbst nicht
deklarierte. Sie sind **additiv** und nur lesbar: Versprechen 3 aus
Abschnitt 12 hält, und keine von ihnen hat ein Abschlussereignis
(Abschnitt 6.4).

<!-- u fed2b3d641e3 | 5 1.2 Surface roles (v2.8) | prose -->
Sie werden deklariert, statt sie nicht mehr zu malen, weil die
Struktur eines Dokuments eine Fähigkeit ist und keine Dekoration.
Unter Abschnitt 19 ist Lesen kein Nebeneffekt davon, einen Bildschirm
zu haben: ein Agent ohne Bildschirm navigiert Prosa über
Überschriften, und `code` ist der Unterschied zwischen einem Text,
den man zusammenfassen darf, und einem, den man wiedergeben muss.
`list` und `paragraph` waren schon deklariert, also waren fehlende
`list-item` und `heading` eine halbe Familie -- weshalb die Messung in
Zehntausenden zurückkam und nicht in Dutzenden.

<!-- u 6f49b176dcd8 | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `heading` | Ein Abschnittstitel. Seine Tiefe reist in `data-nac-level`, sodass die Überschriften eines Dokuments eine Gliederung sind, die ein Agent durchlaufen kann, ohne Prosa zu parsen. | `<h2 data-nac-role="heading" data-nac-level="2">` |
| `list-item` | Ein Eintrag einer `list`. Deklariert, weil der Wirt schon deklariert war und seine Einträge das sind, was ein Agent adressiert. | `<li data-nac-role="list-item">` |
| `code` | Ein Block aus Code oder aus jedem Text, der **wörtlich** gelesen werden muss. Nur lesbar. Die Unterscheidung von `paragraph` ist für einen Leser normativ: eine Paraphrase eines Codeblocks ist falsch. | `<pre data-nac-role="code">` |
| `code-inline` | Dasselbe Versprechen innerhalb einer Zeile Prosa. Getrennt von `code` deklariert, weil das Zusammenfassen von Leerraum für das eine richtig und für das andere falsch ist. | `<code data-nac-role="code-inline">` |
| `note` | Ein Einschub: eine Bemerkung, die zur Seite gehört, aber nicht zu ihrem Hauptfluss. Nur lesbar. | `<blockquote data-nac-role="note">` |

<!-- u 0648b16c1b16 | 5 1.2 Surface roles (v2.8) | prose -->
**Die Blätter eines deklarierten Hosts (v2.10).** Acht Wörter, und
jedes davon ist das fehlende Mitglied einer Familie, die dieses
Dokument bereits deklariert hatte. Jede Zeile trägt die Messung, wie
ihr Begriff HEUTE in diesem Baum geschrieben wird, aufgenommen am
2026-11-28 über die 307 verfolgten Seiten außerhalb von `docs/`.

<!-- u 361eab6b31c0 | 5 1.2 Surface roles (v2.8) | prose -->
`data-table` und `row` waren deklariert, `cell` und `column-header`
nicht -- während `NAC.dt_set_cell()` und `nac:dt:cell_edited` seit
v2.1 existieren, sodass die Implementierung einen Begriff las, den das
Vokabular nicht benennen konnte. `menu` war deklariert und `menu-item`
nicht, und der Baum hatte 113 Einträge angesammelt, die als `option`
geschrieben waren, deren eigene Definition in 1.1 *innerhalb eines
Feldes* sagt. `avatar` ist ein spezialisiertes Bild, und der
allgemeine Fall hatte keinen Namen -- dieselbe Halbe-Familie-Gestalt,
die `list-item` und `heading` in v2.9 notwendig machte. Und die drei
Anmerkungen, die ein Agent liest, *bevor* er ein Steuerelement
bedient -- was ein Abzeichen zählt, was ein Tooltip erklärt, wie weit
eine Fortschrittsanzeige gekommen ist -- hatten überhaupt kein Wort.

<!-- u ea1f45456019 | 5 1.2 Surface roles (v2.8) | prose -->
Alle acht sind **additiv** (Versprechen 3 von Abschnitt 12). Sieben
sind schreibgeschützt und haben kein Abschlussereignis, stehen also in
der Liste von 6.4; `menu-item` ist die, die bedient wird, und sie
antwortet mit dem `action`-Vertrag aus demselben Grund wie `button`.
**Nichts wird abgekündigt:** eine Seite, die `option` für ihre
Menüeinträge schreibt, funktioniert genau wie vorher weiter.

<!-- u 1fd6e3fa2be2 | 5 1.2 Surface roles (v2.8) | prose -->
Ein Kandidat wurde erwogen und **nicht** deklariert, und das steht hier
festgehalten, damit die Frage nicht als Versäumnis wieder aufgemacht
wird: `validation-message`. Das Wort dafür ist `feedback`, das
`NAC.read_feedback()` bereits verbraucht und das v2.8 absichtlich als
eigene Rolle behalten hat. Zwei Wörter für einen Begriff sind genau die
Abweichung, zu deren Schließung die sieben Schreibweisen von 1.5
existieren.

<!-- u f3b7cedec29f | 5 1.2 Surface roles (v2.8) | prose -->
| Rolle | Bedeutung | Beispiel |
|------|---------|---------|
| `cell` | Ein Wert einer `row` innerhalb einer `data-table`. Als Rolle schreibgeschützt: eine bearbeitbare Zelle wird über `NAC.edit_field()` oder über die Datentabellen-Verben bedient, die diesen Begriff seit v2.1 benennen. Gemessen: 8263 `<td>` in diesem Baum, nicht eines davon adressierbar. | `<td data-nac-role="cell">` |
| `column-header` | Der Name einer Spalte. Verschieden von `sort-control`, das ein Kopf ist, der *sortiert*: ein Agent braucht den Namen einer Spalte, um eine Zelle zu finden, ob dieser Kopf bedienbar ist oder nicht. Gemessen: 1429 `<th>`, von denen genau einer eine Rolle trug. | `<th data-nac-role="column-header">` |
| `form` | Die Einheit, auf die eine Folge von Ausfüllen und Absenden zielt. `region` ist ein benennbarer Bereich und sagt nichts über das Absenden; das absendende Steuerelement bleibt ein `action`. Gemessen: 11 `<form>`, eines davon adressierbar. | `<form data-nac-role="form">` |
| `menu-item` | Ein Eintrag eines `menu`. **Bedient:** antwortet mit `nac:action:succeeded` / `nac:action:failed`. Verwende `option`, wenn der Eintrag ein *Wert* eines Feldes ist (1.1), und `menu-item`, wenn er etwas auslöst. Gemessen: 113 Einträge, die heute als `option` geschrieben sind und weiter funktionieren. | `<li data-nac-role="menu-item">` |
| `badge` | Eine Zahl oder ein kurzer Status, der an ein anderes Element angehängt ist -- die drei Ungelesenen, die zwei Fehler. Schreibgeschützt und verschieden von `status`, das eine lebende Region ist, in die die Seite Sätze schreibt. Gemessen: 256 Vorkommen einer Badge-CSS-Klasse gegenüber fünf deklarierten `status`. | `<span data-nac-role="badge">` |
| `tooltip` | Vorübergehende Hilfe an einem Steuerelement: was ein Agent liest, bevor er etwas bedient, das er nicht erkennt. Verschieden von `label` (dem Namen des Steuerelements) und von `note` (einer Randbemerkung in einem Dokument). Gemessen: 12 `title=`-Attribute und keine andere Schreibweise, also ist es für die Anwendungen deklariert, die eines haben. | `<div data-nac-role="tooltip">` |
| `progress` | Wie weit eine Operation gekommen ist, so wie die Seite es angibt: ein Prozentsatz, eine Zahl oder eine Phase. Schreibgeschützt, und das, was ein Agent liest, der auf eine lange Operation wartet, statt blind zu pollen. Gemessen: der Begriff existiert in diesem Baum nicht -- null `<progress>`, null `role="progressbar"`. | `<div data-nac-role="progress">` |
| `image` | Ein Bild, das Bedeutung trägt, mit seiner Beschreibung in `alt` oder `aria-label`. Der allgemeine Fall von `avatar`, das in v2.8 deklariert wurde. Unter Abschnitt 19 ist eine Beschreibung Inhalt, keine Dekoration. Gemessen: null `<img>` in diesem Baum, weshalb der allgemeine Fall übersehen wurde. | `<img data-nac-role="image" alt="...">` |

<!-- u 86ae7c840023 | 6 1.3 Unknown roles | heading -->
### 1.3 Unbekannte Rollen

<!-- u b08cd46560d8 | 6 1.3 Unknown roles | prose -->
Rollen außerhalb dieser Liste sind für die Zukunft reserviert. Ein
NAC-strict-Runtime SOLLTE unbekannte Rollen zum Zeitpunkt der
Registrierung ablehnen (v2.2). Ein NAC-permissive-Runtime DARF
unbekannte Rollen aus Rückwärtskompatibilität wie `action` behandeln
(das Standardverhalten in v1.9 und v2.0).

<!-- u 4252e24a246a | 6 1.3 Unknown roles | prose -->
Diese Tabelle ist die normative Liste, und sie wird als Daten
veröffentlicht: der maschinenlesbare Katalog unter
`api/latest/contract.json` führt jede Rolle, die das
Referenz-Runtime annimmt, jede mit `declared_in_spec_table` markiert,
damit sich die beiden Listen ohne das Lesen von Prosa vergleichen
lassen. Sie stimmen zum Stand v2.5 überein. Jede künftige Abweichung
ist in dieser Markierung sichtbar, statt in einer
Meinungsverschiedenheit zwischen einem Dokument und einer
Implementierung versteckt zu sein.

<!-- u 1f17ca5ff263 | 7 1.4 Registering a role (v2.8) | heading -->
### 1.4 Eine Rolle registrieren (v2.8)

<!-- u b78da57c7ca2 | 7 1.4 Registering a role (v2.8) | prose -->
Die Abschnitte 1.1 und 1.2 sind ein **geschlossenes** Vokabular, und
Abschnitt 1.3 sagt, was ein Runtime mit einem Wort macht, das nicht
darin steht. Diese Geschlossenheit ist es, die eine Rolle lesenswert
macht: ein Agent, der `data-nac-role="action"` trifft, weiß, was es
bedeutet, ohne die Seite zu fragen.

<!-- u 7f336908fc0b | 7 1.4 Registering a role (v2.8) | prose -->
Es bedeutete auch, dass das Erweitern des Vokabulars das Bearbeiten
dieses Dokuments, des Referenz-Runtimes, des statischen Validators und
neun Übersetzungen erforderte -- also konnte niemand außerhalb dieses
Repositoriums es tun. Das ist keine theoretische Grenze. Es ist die
gemessene Ursache der zweiundfünfzig nicht deklarierten Rollen, die
diese Version aufgenommen hat: jemand brauchte ein Wort, die einzige
offene Tür war, es ins HTML zu schreiben, und keine Regel verglich das
Markup mit dem Vokabular, also funktionierte es vier Jahre lang.

<!-- u a047a5f0a81e | 7 1.4 Registering a role (v2.8) | prose -->
Ab v2.8 gibt es eine Tür:

<!-- u 0871780942cd | 7 1.4 Registering a role (v2.8) | prose -->
Von diesem Aufruf an, innerhalb dieser Seite: der Manifest-Validator
akzeptiert die Rolle, statt `manifest_role_unknown` zu melden,
`NAC.click()` wartet auf `nac:gantt:bar_moved`, statt auf die
`action`-Familie zurückzufallen und in die Zeitüberschreitung zu
laufen, und `NAC.roles()` meldet die Rolle mit
`source: "registered"`, sodass ein Konsument immer sagen kann, aus
welcher Hälfte des Vertrags ein Wort kam.

<!-- u e022136a3b62 | 7 1.4 Registering a role (v2.8) | prose -->
Eine Registrierung wird abgelehnt, durch Werfen, wenn der Name eine
kanonische Rolle ist (eine Seite darf `action` nicht neu definieren:
ein Agent, der der Bedeutung des Protokolls vertraut hat, würde auf
jeder Seite einen anderen Vertrag lesen), wenn es ein deklarierter
Alias aus Abschnitt 1.5 ist, wenn der Name nicht
`^[a-z][a-z0-9-]*$` erfüllt, oder wenn ein Abschlussereignis kein
`nac:`-Name ist. Dieselbe Rolle zweimal mit derselben Definition zu
registrieren ist idempotent -- eine Seite, die bei jedem Render
registriert, darf beim zweiten nicht scheitern. Sie mit einer
*anderen* Definition zu registrieren wirft, denn zwei Definitionen
eines Wortes sind genau die Drift, die dieses Register verhindern
soll.

<!-- u d1e85319019d | 7 1.4 Registering a role (v2.8) | prose -->
**Die statische Hälfte, und warum sie nicht optional ist.** Eine
registrierte Rolle existiert nur, solange die Seite geladen ist, und
`npx nac3 lint` läuft ohne Seite: es liest Dateien. Eine in
JavaScript deklarierte Rolle ist für es unsichtbar, also würde der
Lint eine Seite als falsch melden, weil sie eine Rolle verwendet, die
diese Seite selbst deklariert. Den Lint die Seite ausführen zu lassen,
die er validiert, ist keine Option -- ein Validator, der sein Subjekt
ausführt, hat aufgehört, einer zu sein. Also deklariert eine Seite,
die Rollen registriert, sie ein zweites Mal, in einer
`nac3.roles.json`, die der Lint lesen kann:

<!-- u aab466dca5b7 | 7 1.4 Registering a role (v2.8) | prose -->
Zwei Deklarationen derselben Tatsache sind genau die
Produzent/Konsument-Asymmetrie, die der Rest dieser Version
beseitigt hat, also wird sie nicht dem guten Willen überlassen: der
Lint meldet `role_registration_undeclared`, wenn eine Seite
`register_role` für eine Rolle aufruft, die ihre `nac3.roles.json`
nicht trägt, und `role_registration_orphan` in der anderen Richtung.
Eine registrierte Rolle ist **seitenbezogen**: sie ist kein Vorschlag,
dem Dokument ein Wort hinzuzufügen, und sie trägt keine der
Stabilitätsgarantien von Abschnitt 12.

<!-- u 734e152fd57e | 8 1.4.1 Declaring a completion event (v2.10) | heading -->
### 1.4.1 Ein Abschlussereignis deklarieren (v2.10)

<!-- u 41c687857bd6 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Abschnitt 6.4 benennt die kanonischen Rollen, die **kein eigenes
Abschlussereignis** haben, und sagt, dass die Abwesenheit Teil des
Vertrags ist und kein Versäumnis. Das ist sie -- und sie hatte einen
Preis, den bis zum 2026-11-28 niemand gemessen hatte: von den siebzig
Rollen der v2.9 hatten vierundzwanzig ein Abschlussereignis und
sechsundvierzig nicht, und fünf dieser sechsundvierzig sind in jeder
realen Anwendung klickbar -- `row`, `list-item`, `menu`,
`chart-point`, `timeline-item`. Ein Agent, der eine davon klickte,
wartete `default_timeout_ms` vollständig ab, fünf Sekunden, und bekam
danach eine Absage.

<!-- u f4e4d363aed8 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Die Absage war **richtig**. Dieses Protokoll hat kein Ereignis für die
Auswahl einer Zeile, und eines hier zu deklarieren wäre der schlimmere
Defekt gewesen: ein Ereignis, das dieses Dokument benennt und die
Laufzeit nicht aussendet, ist genau das, was ein Konformitätslauf
ablehnen muss (Abschnitt 10), und in diesem Repository lehnt es ein
Schloss ab.

<!-- u a86df460786c | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Der Host ist derjenige, der weiß, welches Ereignis sein Widget
auslöst. Also bekommt der Abschlussvertrag dieselbe Art von Tür, die
das Rollenvokabular in 1.4 bekommen hat:

<!-- u 9c2c6c686448 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Es werden höchstens zwei Ereignisse behalten, Erfolg und dann
Fehlschlag, was die Gestalt jeder Zeile von 6.4 ist. Die Deklaration
gilt im **Umfang der Seite**, wie eine registrierte Rolle: sie ist kein
Vorschlag, ein Wort in dieses Dokument zu übernehmen, und sie trägt
keine der Stabilitätsgarantien von Abschnitt 12. `NAC.roles()` meldet
sie unter `host_click_events`, getrennt von `click_events`, damit ein
Verbraucher niemals raten muss, aus welcher Hälfte des Vertrags eine
Antwort kam.

<!-- u a8c336f77769 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**Was sie ablehnt, und warum keine dieser Absagen verhandelbar ist:**

<!-- u f6ed924eb9b3 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
* eine Rolle, die **bereits** ein kanonisches Abschlussereignis hat.
  Eine Seite, die neu festlegen könnte, was `click()` für `tab`
  bedeutet, würde unter demselben Namen ein anderes Protokoll
  veröffentlichen -- dasselbe, was 1.4 eine Ebene höher ablehnt.
* eine Rolle, die überhaupt **nicht kanonisch** ist. Das ist die Tür
  von 1.4, die auch den Namen der Rolle, ihre Beschreibung und die
  `nac3.roles.json` trägt, die der statische Validator lesen kann;
  stattdessen hier anzukommen würde alle drei überspringen.
* ein **Ereignisname, der nicht `nac:*`** ist. Ein Abschlussereignis,
  das nicht zu diesem Protokoll gehört, kann von nichts erwartet
  werden, das dieses Protokoll spricht.
* eine **leere Liste**. Nichts zu deklarieren ist keine Deklaration,
  und sie stillschweigend anzunehmen würde den Aufrufer glauben
  lassen, das Fünf-Sekunden-Warten sei behoben.

<!-- u 12ff9a8e9700 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Dieselbe Rolle mit denselben Ereignissen erneut zu deklarieren ist
idempotent -- eine Seite, die bei jedem Rendern deklariert, darf beim
zweiten Mal nicht scheitern. Sie mit **anderen** Ereignissen erneut zu
deklarieren wirft: zwei Antworten darauf, *was diese Rolle bestätigt*,
auf einer Seite sind genau die Abweichung, zu deren Vermeidung diese
Tür existiert.

<!-- u d4a731fb1b76 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Dieses Verb berührt kein Element, also funktioniert es unter dem Profil
ohne Bildschirm von Abschnitt 19. Es sendet
`nac:completion_event_declared` aus (6.4), aus demselben Grund, aus
dem 1.4 `nac:role_registered` aussendet: eine Deklaration, die keine
Spur hinterlässt, ist für eine Prüfung unsichtbar (Abschnitt 7).

<!-- u d7c8eb6de300 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**Was sich nicht geändert hat.** Ein Host, der nichts deklariert,
bekommt genau das Verhalten der v2.9: `click()` klickt weiter, hört
weiter auf die `action`-Familie und sagt in seiner Zeitüberschreitung
weiter, welche der beiden Dinge passiert ist. Diese Ausgabe fügt eine
Tür hinzu; sie verschiebt kein Standardverhalten.

<!-- u d767e35941ab | 9 1.5 Declared aliases | heading -->
## 1.5 Deklarierte Aliase

<!-- u d8e590d1e1c4 | 9 1.5 Declared aliases | prose -->
Sieben Schreibweisen waren in diesem Baum für Rollen im Einsatz, die
schon einen Namen hatten, oder für Konzepte, die keine Rollen sind.
Sie werden hier deklariert statt gelöscht, aus dem Grund, den
Abschnitt 12 nennt: eine Schreibweise, die einmal funktionierte,
funktioniert weiter. Das Runtime löst einen Alias auf seine kanonische
Rolle auf, bevor irgendetwas anderes ihn anschaut; der statische Lint
meldet `dom_role_legacy_spelling` (Schweregrad `warn`), damit ein Baum
absichtlich migriert werden kann statt alles auf einmal.

<!-- u edefdbe27ed3 | 9 1.5 Declared aliases | prose -->
| Schreibweise im Einsatz | Kanonische Rolle | Warum sie keine eigene Rolle ist |
|-----------------|----------------|----------------------------|
| `treenode` | `tree-node` | Jede kanonische Rolle aus mehr als einem Wort in Abschnitt 1 trägt einen Bindestrich (`breadcrumb-item`, `accordion-toggle`, `sort-control`, `data-table`, `drop-target`). Die Schreibweise ohne Bindestrich war die Ausnahme, kein anderes Konzept. |
| `timeline-entry` | `timeline-item` | Das Suffix `-item` ist schon zweimal kanonisch (`breadcrumb-item`, `pagination-item`). Ein Suffix für „eines davon", nicht zwei. |
| `input` | `field` | `field` ist die kanonische Rolle für alles, was der Nutzer tippt oder umschaltet, und ist es seit v1.0. |
| `textbox` | `field` | Dasselbe. Der Rollenname in ARIA ist `textbox`; der Rollenname in NAC3 ist `field`, und Abschnitt 1 ist die Autorität über die NAC3-Rollennamen. |
| `panel` | `region` | Ein benennbarer Bereich innerhalb eines Abschnitts ist eine `region`. `panel` war ein zweites Wort dafür. |
| `fab` | `action` | Ein schwebender Aktionsknopf ist ein Knopf. Wo er schwebt, ist Darstellung; der Vertrag ist `action`. |
| `dropzone` | `drop-target` | `drop-target` ist seit 1.6.2 kanonisch und ist, was `NAC.drag_drop()` auflöst. |

<!-- u 1e41a0c18441 | 9 1.5 Declared aliases | prose -->
Zwei Kandidaten wurden **als Aliase abgelehnt und als Rollen
behalten**. `label` sah nach Darstellung aus, und dann zeigte die
Messung, dass das Referenz-Runtime `[data-nac-role="label"]` abfragt,
um einen Namen für ein Element abzuleiten, das keinen hat. Eine Rolle,
die die Implementierung liest, ist Teil des Vertrags, ob das Dokument
es sagt oder nicht, und das ist Regel 10 von
`docs/WORKING_AGREEMENT.md`, angewandt auf eine Rolle statt auf einen
Satz. Und `feedback`, das nach einem zweiten Wort für `status` aussah,
bis dieselbe Messung `NAC.read_feedback()` fand ---ein
veröffentlichtes Verb, seit v1.3--- das darauf filtert. Dieselbe
Messung behielt `row`, `toast`, `toast-region` und `banner`.

<!-- u 8dacbd939348 | 9 1.5 Declared aliases | prose -->
Vier Konzepte wurden von vornherein verworfen statt zu Aliasen
gemacht, weil nichts im Baum sie benutzte und ihnen eine Rolle zu
erfinden das Gegenteil dieser Arbeit gewesen wäre: ein Pixel, eine
Koordinate, ein Sichtfeld-Versatz und ein Einzelbild sind
**Argumente**, keine Namen. Abschnitt 15.12 hat das schon
entschieden: ein Zeitpunkt, eine Koordinate oder eine Fläche reisen
als Argument eines Verbs und nie als Teil einer id.

<!-- u ae2acf06f5be | 10 2. Names | heading -->
## 2. Namen

<!-- u d732bc7953d1 | 10 2. Names | prose -->
Jedes von einem Agenten auflösbare Element trägt `data-nac-id`. Die id
ist:

<!-- u 4984c2cad541 | 10 2. Names | prose -->
- **Ein gepunkteter Pfad** (zum Beispiel
  `deals.list.row.42.actions.delete`). Die Punkte trennen semantische
  Ebenen; das Runtime deutet sie nicht, Menschen und LLMs aber schon.
- **Global eindeutig innerhalb des Geltungsbereichs eines
  `data-nac-plugin`.** Zwei verschiedene Plugins DÜRFEN eine id teilen;
  das Runtime löst über das Paar `(plugin, id)` auf.
- **Stabil über Neu-Renderings hinweg.** Frameworks, die bei jedem
  Rendering eine neue id erzeugen (Zufalls-Hashes, Instanzzähler),
  brechen den Vertrag.
- **Stabil über Neugestaltungen der Oberfläche hinweg.** Ein Knopf
  wandert von der Werkzeugleiste in ein Aufklappmenü; seine id MUSS
  dieselbe bleiben.

<!-- u 889014ee5ece | 10 2. Names | prose -->
Reservierte id-Präfixe (seit 2.1):

<!-- u 1c4cc568753b | 10 2. Names | prose -->
| Präfix | Reserviert für |
|--------|--------------|
| `tab.` | Tab-Knöpfe. Die Rolle MUSS `tab` sein. |
| `modal.` | Elemente im Geltungsbereich eines Modaldialogs. Die Rolle ist die des Blatt-Widgets. |
| `field.` | Kurzform für ein Formularfeld. Die Rolle MUSS `field` oder `option` sein. |
| `confirm.` | Bestätigungsdialoge. |

<!-- u 3a3ce6b9816d | 11 2.5 The attribute vocabulary (v2.10) | heading -->
## 2.5 Das Attributvokabular (v2.10)

<!-- u 904c0d8ca09a | 11 2.5 The attribute vocabulary (v2.10) | prose -->
`data-nac-*` ist für dieses Protokoll reserviert. Die beiden Tabellen
unten deklarieren jedes Attribut, das die Referenzlaufzeit aus einem
Dokument liest oder auf ein Dokument schreibt, und zusammen sind sie
das vollständige Attributvokabular dieser Version -- in demselben
Sinn, in dem Abschnitt 1 das vollständige Rollenvokabular ist.

<!-- u a9bd535d3def | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Ein Attribut, das nicht in diesen Tabellen steht, ist nicht Teil des
Vertrags: die Laufzeit liest es nicht, und eine spätere Version DARF
den Namen belegen.

<!-- u a818a8bc19fe | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Nur `data-nac-id` (Abschnitt 2) und `data-nac-role` (Abschnitt 1) sind
auf einem von einem Agenten auflösbaren Element erforderlich. Alle
übrigen Attribute sind optional und werden von genau der Primitive
gelesen, die sie braucht und die in ihrer Zeile genannt ist.

<!-- u 3d5da5dc2b7f | 11 2.5 The attribute vocabulary (v2.10) | prose -->
**Warum dieser Abschnitt existiert, und was er nicht ändert.** Bis zur
2.10 nannte dieses Dokument elf `data-nac-*`-Attribute in beiläufiger
Prosa, während die Laufzeit vierundvierzig las. Ein Adoptierender, der
`data-nac-value` schrieb -- das `click()` liest, um zu entscheiden, ob
das folgende `nac:field:changed` zu dem geklickten Element gehört --
verließ sich damit auf etwas, das der Vertrag nie versprochen hatte.
Zu deklarieren, was die Laufzeit schon las, ändert kein Verhalten: ein
gegen 2.9 geschriebenes Dokument verhält sich identisch.
`scripts/check-attribute-registries.mjs` stellt diese Tabellen dem
Laufzeitquelltext und dem `attributes`-Array der veröffentlichten
Vertrags-API gegenüber, in beiden Richtungen.

<!-- u 25ff6d91687d | 12 2.5.1 Attributes the runtime reads | heading -->
### 2.5.1 Attribute, die die Laufzeit liest

<!-- u b123aa59d069 | 12 2.5.1 Attributes the runtime reads | prose -->
| Attribut | Was es trägt |
|---|---|
| `data-nac-a11y-hint` | Durch Striche getrennte Hinweismarken, die die ARIA-Brücke in eine Live-Region lokalisiert. Diese Tabelle deklariert das Attribut; das Markenvokabular und seine Prioritätsordnung gibt es nur in der Laufzeit. |
| `data-nac-a11y-hint-span-id` | Die id des Live-Region-Spans, der den Hinweis dieses Elements trägt. Von der Laufzeit gepflegt: sie erzeugt ihn, wenn er fehlt. |
| `data-nac-action` | Das Verb, das ein `action`-Element anwendet (Abschnitt 3). |
| `data-nac-braille-label` | Eine eigene Braille-Beschriftung. `describe()` meldet sie als `braille_label`. |
| `data-nac-cell` | Auf einer Zelle einer `data-table` die id der Spalte, zu der sie gehört. `dt_set_cell()` löst darüber auf. |
| `data-nac-default-hidden` | Vorhanden auf einem Element, das eine Schnappschuss-Wiederherstellung wieder verbergen MUSS. |
| `data-nac-default-state` | Der `data-nac-state`-Wert, auf den eine Schnappschuss-Wiederherstellung das Element zurücksetzt. |
| `data-nac-default-value` | Der Feldwert, auf den eine Schnappschuss-Wiederherstellung das Element zurücksetzt. |
| `data-nac-drag-accept` | Die Zieh-Typen, die ein Ablageziel annimmt: `*`, oder eine durch Kommas getrennte Liste. |
| `data-nac-drag-type` | Der Zieh-Typ, den ein `draggable`-Element trägt. |
| `data-nac-drop-placeholder` | Ein Selektor für den Platzhalter, den ein Ablageziel zeigt, während ein Ziehen darüber liegt. |
| `data-nac-end` | Der Endzeitpunkt eines `timeline-item`. |
| `data-nac-error` | Der Fehler, den ein Element derzeit meldet. `describe()` gibt ihn zurück. |
| `data-nac-field-type` | Die Eingabeart eines `field` (`text`, `tag-input`, ...). `fill()` und der Validator lesen beide sie. |
| `data-nac-focus-pulse` | Vorhanden, während die Laufzeit den Fokus auf einem Element pulsieren lässt; ihr eigenes Stylesheet selektiert es. Von der Laufzeit gepflegt. |
| `data-nac-id` | Der von einem Agenten auflösbare Name (Abschnitt 2). ERFORDERLICH. |
| `data-nac-label` | Die ausdrückliche Beschriftung des Autors (Abschnitte 2 und 17). |
| `data-nac-lat` | Der Breitengrad einer Kartenmarkierung. |
| `data-nac-leaf` | Vorhanden, wenn ein Baumknoten keine Kinder hat (Abschnitt 16). |
| `data-nac-level` | Die Tiefe eines Baum- oder Akkordeonknotens. |
| `data-nac-lng` | Der Längengrad einer Kartenmarkierung. |
| `data-nac-opens` | Der Kind-Slug, den ein Baumknoten öffnet (Abschnitt 16). |
| `data-nac-ordering` | Die Sortierung eines Feeds. Fehlt sie, gilt `newest_first`. |
| `data-nac-plugin` | Der Plugin-Bereich, zu dem ein Element gehört (Abschnitte 1 und 2). |
| `data-nac-plugin-bus` | `enabled`, wenn die Plugin-Instanz über den Bus gelieferte Ereignisse annimmt. |
| `data-nac-plugin-id` | Die Instanz-id, die zwei Einbindungen eines Plugins unterscheidbar hält. Ein Slug auf mehr als einer Wurzel ohne sie erhebt `duplicate_plugin_no_instance_id`, siehe Abschnitt "Runtime: `NAC.validate_global()`" (10.1). |
| `data-nac-plugin-state` | Die Bereitschaft einer Plugin-Wurzel: `idle` oder `ready`. |
| `data-nac-position` | Die Kante, von der eine Schublade aufgeht. Fehlt sie, gilt `right`. |
| `data-nac-role` | Die Rolle (Abschnitt 1). ERFORDERLICH. |
| `data-nac-scope` | Der Auflösungsbereich, den ein Vorfahre für die Brownfield-Ableitung deklariert. |
| `data-nac-severity` | Die Schwere eines Toasts oder eines Feedback-Elements. Fehlt sie, gilt `info`. |
| `data-nac-shadow` | `closed`, wenn die Shadow-Wurzel des Elements geschlossen ist (Abschnitt 5). |
| `data-nac-skip-reason` | ERFORDERLICH neben `data-nac-validate="skip"`: warum die Validierung übersprungen wird. |
| `data-nac-soft` | `true` auf einem Modal, das die Fläche darunter nicht sperrt. |
| `data-nac-start` | Der Startzeitpunkt eines `timeline-item`. |
| `data-nac-state` | Der aktuelle Zustand des Elements (Abschnitte 1 und 6). Vom Autor mit dem Anfangswert geschrieben, danach von der Laufzeit gepflegt. |
| `data-nac-tab` | Der Tab-Slug, zu dem ein Panel gehört. |
| `data-nac-ts` | Der Zeitstempel eines Feed-Eintrags. |
| `data-nac-validate` | `skip` nimmt ein Element aus der Validierung, und dann ist `data-nac-skip-reason` erforderlich. |
| `data-nac-value` | Der Wert, den ein Element trägt. `click()` legt ihn im Cache ab, damit das folgende `nac:field:changed` dem geklickten Element zugeordnet werden kann, selbst wenn sich das Element vorher löst. |
| `data-nac-verb` | Im Attributfilter des Plugin-MutationObservers genannt: eine Änderung daran lässt die Plugin-Wurzel neu lesen. |
| `data-nac-was-expanded` | Vorhanden auf einem Akkordeonknoten, der auf `expanded` zurückgeht, nachdem ein exklusives Öffnen die anderen geschlossen hat. |
| `data-nac-x` | Die x-Koordinate eines `chart-point`. |
| `data-nac-y` | Die y-Koordinate eines `chart-point`. |

<!-- u 3a526cc98331 | 13 2.5.2 Attributes the runtime writes | heading -->
### 2.5.2 Attribute, die die Laufzeit schreibt

<!-- u cedc1e1884c1 | 13 2.5.2 Attributes the runtime writes | prose -->
Reserviert. Die Laufzeit vermerkt sie auf dem Dokument; ein Autor DARF
sie NICHT schreiben, und keine Primitive liest sie zurück.

<!-- u 0d96eb56513a | 13 2.5.2 Attributes the runtime writes | prose -->
| Attribut | Was die Laufzeit damit vermerkt |
|---|---|
| `data-nac-date` | Das Datum, für das eine Kalenderzelle steht. |
| `data-nac-irreversible` | Von der Brownfield-Ableitung auf eine Aktion gesetzt, die sie als unumkehrbar beurteilt hat. |
| `data-nac-parent` | Die Vorfahrenkette, die die Brownfield-Ableitung für ein Element vermerkt hat. |
| `data-nac-peek-pct` | Die Höhe, auf die eine hervorschauende Schublade geöffnet wurde. |
| `data-nac-section-visited` | Für 1500 ms nach `go_to_section()` gesetzt, damit das CSS des Hosts einen Abschnitt auch dann hervorheben kann, wenn das Scrollen nichts tut. |
| `data-nac-view` | Die Ansicht, die ein Kalender zeigt. |
| `data-nac-zoom` | Der Zoom, mit dem eine Kartenmarkierung gesetzt wurde. |

<!-- u 2a54888e0697 | 14 3. Verbs | heading -->
## 3. Verben

<!-- u d70d8aad531c | 14 3. Verbs | prose -->
Ein Element mit `data-nac-role="action"` DARF
`data-nac-action="<verb>"` tragen und damit benennen, was es tut. Das
Verb ist ein freier Bezeichner in snake-case, der zwischen Host und
Agent abgesprochen wird. Gängige Verben:

<!-- u 746c48370f66 | 14 3. Verbs | prose -->
`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

<!-- u 956edf53a876 | 14 3. Verbs | prose -->
`NAC.click_by_verb(plugin, verb)` löst ein Verb auf die eindeutige
Aktion unter diesem Plugin auf und klickt sie. Dass mehrere Aktionen
unter einem Plugin dasselbe Verb teilen, ist ein Manifestfehler (Lint:
`duplicate_verb`).

<!-- u 28e680935920 | 15 4. Manifest | heading -->
## 4. Manifest

<!-- u 6b623deee5e0 | 15 4. Manifest | prose -->
Jedes Plugin DARF ein Manifest registrieren über:

<!-- u d0d1394734ea | 15 4. Manifest | prose -->
Das Manifest ist die Quelle der Wahrheit, die dem Agenten zugewandt
ist. Ein LLM-Vermittler, der entscheidet "der Benutzer hat 'guardar'
gesagt", sieht im Plugin-Manifest nach, findet das Verb `save` und gibt
`NAC.click_by_verb('invoice', 'save')` aus.

<!-- u a6be4d566708 | 16 4.1 Required fields | heading -->
### 4.1 Pflichtfelder

<!-- u d190057894b0 | 16 4.1 Required fields | prose -->
- `plugin_slug` -- entspricht dem `data-nac-plugin` des Host-Elements.
- `nac_version` -- die NAC3-Version, mit der dieses Manifest
  übereinzustimmen behauptet. Das Runtime lehnt Manifeste ab, die eine
  höhere Version als die eigene angeben.

<!-- u 58cac67a09e6 | 17 4.2 Optional fields | heading -->
### 4.2 Optionale Felder

<!-- u 87ea0145c2ce | 17 4.2 Optional fields | prose -->
- `elements[]` -- der Katalog der benannten Widgets. Jeder Eintrag MUSS
  `id` und `role` haben.
- `tabs[]` -- ein eigenes Array auf oberster Ebene, für Tabs.
  Gleichwertig mit Einträgen in `elements[]` mit `role:'tab'`. Beide
  Formen sind gültig.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` -- typisierte
  Untersammlungen; dieselbe Semantik wie `elements[]` nach Rolle
  gefiltert. Die Demos wählen die Form, die sich für Menschen am besten
  liest.

<!-- u 861bb13de4fc | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | heading -->
#### `undrivable_until` -- eine verschlossene Oberfläche, deklariert (2.7.0)

<!-- u 028323761f17 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Ein Eintrag in `elements[]` KANN `undrivable_until: '<nac_id>'`
tragen: die id des Elements, das vor diesem bedient werden muss. Das
ist die ehrliche Deklaration einer Oberfläche, die gezeichnet und
deklariert ist, aber hinter einem geschlossenen Panel, einer
eingeklappten Schublade oder einem noch nicht erreichten Schritt
liegt.

<!-- u 3b4fa5a36825 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Daraus folgen drei Dinge, und keines davon lockert etwas:

<!-- u f19302d0ce42 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
- `NAC.click()` **verweigert** das Element weiterhin, solange es
  verborgen ist. Es ist wirklich unerreichbar, und das Gegenteil zu
  behaupten ist genau der stille Schaden, den dieses Protokoll
  beseitigen soll. Was sich ändert, ist die Ablehnung:
  `NacError('hidden')` trägt jetzt `.gate` und eine Meldung, die die
  id nennt, die zuerst zu bedienen ist, und `nac:command:rejected`
  trägt dasselbe in `detail.gate`.
- `NAC.validate_global({probe: true})` meldet es nicht mehr als
  `nac_id_declared_not_reachable`, sondern im Eimer `gated` als
  `nac_id_undrivable_until_gate` (Schwere `info`), was kein Befund ist
  (Abschnitt 10.1).
- die Deklaration wird **geprüft**. Nennt `undrivable_until` eine id,
  die kein brauchbarer Zugang ist -- kein Manifest deklariert sie, sie
  ist nicht eingehängt, sie liegt auf zwei Knoten und `find()` wählt
  dann nach Dokumentreihenfolge, oder sie ist selbst unerreichbar --,
  meldet der Validator `nac_id_undrivable_gate_unusable` mit der
  Schwere **error**, und `gate_problem` sagt, welcher der vier Fälle
  es ist. Das ist ein härterer Befund als die Warnung, die er
  ersetzt. Ein versprochener Zugang, der nicht aufgeht, ist schlimmer
  als kein Versprechen, denn ein Agent wartet darauf.

<!-- u 0256a2626323 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Ohne das Feld ändert sich nichts, jedes vor 2.7.0 veröffentlichte
Manifest behält also sein Verhalten. Das Feld kam dazu, weil die
eigene Startseite dieses Projekts keine Möglichkeit hatte, es
auszudrücken: die Sondierung meldete sieben korrekte und nutzlose
Befunde für ein Chat-Panel, das absichtlich geschlossen ist, und die
einzigen Alternativen waren, die Oberfläche nicht mehr zu deklarieren
-- schlechter für den Agenten -- oder sie erst beim Öffnen zu
zeichnen, was das Neuschreiben eines veröffentlichten Widgets wäre
(Audit N-39).

<!-- u 3a8b6f4f8129 | 19 4.3 i18n | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 19 4.3 i18n | prose -->
Jedes `label_i18n` MUSS alle 10 NAC3-Locales abdecken:

<!-- u fa9df7559758 | 19 4.3 i18n | prose -->
`i18n_strict: 'permissive'` bei `NAC.autoRegister.watch()` erlaubt
während einer Brownfield-Migration eine teilweise Abdeckung;
Produktionsmanifeste sollten alle 10 Locales ausliefern.

<!-- u 8e091f9449e8 | 19 4.3 i18n | prose -->
**Die Rückfallkette, wenn die Abdeckung unvollständig ist (normativ
seit 2.7.0).** Ein Manifest, das die 10 Locales abdeckt, erreicht
diese Regel nie; eines, das sie nicht abdeckt, schon. Wird eine
Bezeichnung in einer Locale verlangt, die die Karte nicht führt,
antwortet die runtime in dieser Reihenfolge: **die verlangte Locale,
dann `es`, dann `en`, dann die erste Locale, die die Karte führt** --
und erst dann der Schlüssel selbst. Die Reihenfolge ist nicht
alphabetisch und stellt das Englische nicht voran: es ist die
Reihenfolge, die die Referenz-runtime seit 2.0 auflöst, hier
niedergeschrieben, weil sie zwei Jahre lang nur im Code stand, und
eine undokumentierte Auflösungsreihenfolge ist ein Münzwurf, den ein
Adopter in der Produktion entdeckt (Entscheidung D-14). Das
widerspricht Abschnitt 4.3.2 nicht: jener Abschnitt handelt von der
Sprache DIESES DOKUMENTS, nicht davon, welche Zeichenkette der eigene
Katalog eines Hosts liefert.

<!-- u 672b32007192 | 20 4.3.1 What the ten locales are a requirement ON | heading -->
#### 4.3.1 Worauf sich die Anforderung der zehn Locales bezieht

<!-- u e01d2e357587 | 20 4.3.1 What the ten locales are a requirement ON | prose -->
Die Anforderung oben bezieht sich auf das **Manifest des Anwenders** --
die `label_i18n`-Tabelle, die ein Agent liest, um ein Element in der
Sprache des Benutzers zu benennen. Sie bezieht sich NICHT auf die
Sprache dieses Dokuments, und nichts in NAC3 verpflichtet eine
Implementierung, ihre eigene Dokumentation in zehn Sprachen zu
veröffentlichen.

<!-- u 6345c3141c02 | 21 4.3.2 Normative language of this specification | heading -->
#### 4.3.2 Normative Sprache dieser Spezifikation

<!-- u 0496b01c0221 | 21 4.3.2 Normative language of this specification | prose -->
Der normative Text von NAC3 ist der **englische**: die `SPEC.md` im
Wurzelverzeichnis des Spezifikations-Repositoriums, gerendert unter
`https://yujin.app/nac-spec/SPEC.html`.

<!-- u 5ac523ec3a00 | 21 4.3.2 Normative language of this specification | prose -->
Die Spezifikation wird außerdem als maschinelle Übersetzung unter
`i18n/<locale>/SPEC.md` veröffentlicht. Diese Übersetzungen sind
**nicht normativ**. Jede gibt in einem Banner, das ein Leser sieht, und
in maschinenlesbarem Frontmatter an, welche englische Fassung sie
übersetzt und wie viel davon sie abdeckt; der Banner ist Pflicht, und
eine veröffentlichte Übersetzung ohne Banner ist ein Mangel der
Veröffentlichung, nicht der Übersetzung. Wo eine Übersetzung und der
englische Text voneinander abweichen, gilt der englische Text, und eine
Konformitätsaussage ist eine Aussage gegenüber dem englischen Text.

<!-- u 22e3daff7a29 | 21 4.3.2 Normative language of this specification | prose -->
Eine Übersetzung, die hinter dem Englischen liegt, **blockiert niemals
die Veröffentlichung des Englischen**. Der normative Text erscheint,
wenn er fertig ist; eine veraltete Übersetzung wird je Einheit gemeldet,
und die Veröffentlichung geht hinaus. Neun maschinelle Artefakte haben
kein Vetorecht über das Dokument, das sie übersetzen. Bis einschließlich 2.5.1 deckten
die neun 34 von 83 Abschnitten ab, und nichts sagte das; sie werden
jetzt aus einem Speicher pro Locale erzeugt, und das Verfahren steht in
`docs/TRANSLATION_PASS.md`.

<!-- u a168e1e445ba | 22 5. Public API | heading -->
## 5. Öffentliche API

<!-- u e99a6820076b | 23 5.1 Imperative | heading -->
### 5.1 Imperativ

<!-- u 935555476ddb | 24 5.1.1 Conformance helper (v2.2) | heading -->
### 5.1.1 Konformitätshelfer (v2.2)

<!-- u 61773eab5781 | 24 5.1.1 Conformance helper (v2.2) | prose -->
`NAC.bindAction(el, handler, ctx)` ist der
spezifikationskonforme Weg, einen Klick-Handler anzubinden. Er gibt
`nac:action:succeeded` (oder `:failed`) automatisch aus, nachdem der
Handler gelaufen ist (synchron, mit Ausnahme oder als Promise). Er gibt
eine Funktion zum Abmelden zurück. Benutze ihn statt eines nackten
`addEventListener('click', ...)`, wann immer der Host es erlaubt;
Brownfield-Code kann das Ereignis weiterhin wie bisher von Hand
ausgeben.

<!-- u f3cb221e90bf | 25 5.1.3 Field editor (v2.3) | heading -->
### 5.1.3 Feld-Editor (v2.3)

<!-- u d53a2b25eb60 | 25 5.1.3 Field editor (v2.3) | prose -->
`NAC.edit_field(nac_id)` öffnet einen Modaldialog, mit dem eine Person
(oder ein Agent in ihrem Namen) jedes Textfeld mit Werkzeugen im Stil
einer Textverarbeitung bearbeiten kann:

<!-- u 7bdd9e99f71e | 25 5.1.3 Field editor (v2.3) | prose -->
Der Dialog registriert sich unter `plugin_slug='nac_editor'` mit diesen
aus NAC3 aufrufbaren Verben:

<!-- u 223097f9e322 | 25 5.1.3 Field editor (v2.3) | prose -->
| Verb | Wirkung |
|------|--------|
| `select_word` | das Wort an der Einfügemarke auswählen |
| `select_sentence` | den Satz an der Einfügemarke auswählen |
| `select_all` | Strg-A innerhalb des Editors |
| `replace` | die Auswahl durch den angegebenen Text ersetzen |
| `delete_selection` | die aktuelle Auswahl entfernen |
| `ai_correct_syntax` | den aktuellen Wert per POST an den LLM-Vermittler schicken, mit dem System-Prompt "fix grammar + spelling, return only fixed text"; den Wert durch die Antwort ersetzen |
| `save` | in das Quellfeld zurückschreiben, die Ereignisse input und change auslösen, schließen |
| `cancel` | verwerfen, schließen |

<!-- u 9b5784a95c17 | 25 5.1.3 Field editor (v2.3) | prose -->
Esc schließt (bricht ab). Strg/Cmd+Enter speichert. Ein Klick auf den
Hintergrund der Überlagerung bricht ab.

<!-- u 4a9ebc2b57dd | 25 5.1.3 Field editor (v2.3) | prose -->
Abschnitt 13 der Spezifikation wird den Vertrag in v2.3 formalisieren;
das v2.2-Runtime liefert eine funktionierende Referenzimplementierung,
damit Anwender sie schon heute anbinden können. Auf jedem Feld
verfügbar über:

<!-- u 8aff4d81ab57 | 26 5.1.4 Action payload + invoke (v2.3) | heading -->
### 5.1.4 Aktions-Nutzlast + invoke (v2.3)

<!-- u 8dbd703fb6af | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
Aktionen in NAC v2.2 sind vom Typ Klick-und-fertig: ein Agent löst
`NAC.click(id)` oder `NAC.click_by_verb(plugin, verb)` aus, und der
Host tut, was er tut. Das funktioniert für Verb-und-Zustand-Aktionen
(`save`, `cancel`, `submit`, `delete`), bricht aber zusammen, wenn eine
Aktion **Daten** vom Agenten braucht -- `utter(text)`,
`search(query)`, `send_message(body)`, `upload(file)`,
`schedule(date)`, `translate(text, target_lang)`. Der Host hat keine
Möglichkeit, die Nutzlast des Agenten über einen synthetischen Klick zu
empfangen.

<!-- u 121175aff245 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
v2.3 schließt diese Lücke. Der Vertrag ist additiv: Verben im
Klick-Stil funktionieren unverändert weiter.

<!-- u 1e70a9ba51ec | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.invoke` schickt ein `CustomEvent` `nac:action:requested` an das
Host-Element (es steigt bis zum document auf) mit:

<!-- u af505024f97e | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
Der Host hört auf `nac:action:requested`, verarbeitet die Nutzlast und
gibt `nac:action:succeeded` (oder `nac:action:failed`) mit derselben
`request_id` im Detail aus. Das Runtime ordnet über die `request_id` zu
und löst das Promise des Agenten auf.

<!-- u abc54909999b | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
Die Standard-Zeitgrenze liegt bei **30 Sekunden** (gegenüber 5 s beim
Klick). Mit `opts.timeout` lässt sie sich ändern. Bei Ablauf wird das
Promise mit `NacError('timeout', ...)` abgelehnt. Wie beim Klick
bedeutet ein Ablauf ein echtes Scheitern: der Aufrufer MUSS ihn so
behandeln, es sei denn, er hat über einen anderen Kanal den Nachweis
der Wirkung.

<!-- u f20ea060f5a1 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.utter(id, opts)` ist die ergonomische Kurzform für das häufigste
Verb mit Nutzlast. Es ist gleichwertig mit:

<!-- u 494cdb0b8183 | 27 Manifest declaration | heading -->
#### Angabe im Manifest

<!-- u 237fe9674ed4 | 27 Manifest declaration | prose -->
Eine Aktion, die eine Nutzlast trägt, gibt das Schema dieser Nutzlast
in ihrem Manifesteintrag an, zur Nachvollziehbarkeit und für die
Werkzeuge:

<!-- u 6332c86c203d | 27 Manifest declaration | prose -->
`payload_schema` ist **zum Stand v2.5 nur informativ**, und das
Referenz-Runtime liest es überhaupt nicht: das Feld wird in einem
Manifest angenommen, in `NAC.manifest()` mitgeführt und niemals gegen
irgendetwas geprüft. `NAC.STRICT_VALIDATION` -- dessen Standardwert in
2.3.0 tatsächlich auf `true` umgestellt wurde -- deckt nur die Befunde
zu Manifest- und DOM-Rollen ab; Nutzlasten hat es nie abgedeckt. Ein
Agent DARF also NICHT annehmen, dass eine Nutzlast geprüft wurde, weil
ein Schema angegeben war: heute ist die einzige Prüfung, die
stattfindet, die, die der Agent vor dem Senden selbst vornimmt.

<!-- u 5f7dd2251b4c | 27 Manifest declaration | prose -->
Die Schemata sind absichtlich einfach (eine Teilmenge in der Form von
JSON-Schema), damit ein Runtime prüfen kann, ohne einen vollständigen
JSON-Schema-Prüfer mitzuliefern, und das bleibt die Entwurfsabsicht für
den Tag, an dem die Prüfung erzwungen wird.

<!-- u ae2f311ea77f | 27 Manifest declaration | prose -->
Eine frühere Revision dieses Abschnitts versprach für die Version
2.4, die Grammatik des Schemas zu formalisieren und die Erzwingung
zum Standard zu machen. **Das geschah nicht in 2.4 und ist bis 2.5
nicht geschehen.** Der Satz wird entfernt statt neu datiert: ein
Versprechen mit einer Versionsnummer daran, über diese Version hinaus
stehen gelassen, liest ein Agent als eine Fähigkeit, auf die er sich
verlassen kann. **Seit 2.7.0 ist die Frage geschlossen, nicht
offen**: `payload_schema` bleibt informativ, seine Erzwingung ist
nicht Teil des Protokolls, und die Zeile in Abschnitt 13 hält die
Entscheidung und ihre Gründe fest. Ein Agent liest das Feld als
DOKUMENTATION dessen, was ein Host erwartet, niemals als Garantie,
dass es jemand geprüft hat.

<!-- u a8a904fe4f7c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading -->
#### Semantik des deaktivierten Zustands (v2.3-Korrektur aus alpha.2)

<!-- u 1c4abe1b856c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.invoke` lehnt NICHT ab, wenn das Zielelement `disabled` oder
`aria-disabled='true'` gesetzt hat. Das HTML-Attribut `disabled` ist
eine Klick-Sperre der Oberfläche; `invoke` ist eine logische Anfrage
mit Nutzlast, kein synthetischer Klick. Hosts, die ein invoke
aufgrund des Oberflächenzustands abweisen müssen, MÜSSEN das in ihrem
Zuhörer für `nac:action:requested` tun und `nac:action:failed` mit
einem Fehlercode ausgeben, der etwas bedeutet.

<!-- u 6840d6a4d6c1 | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.click` lehnt dagegen WEITERHIN bei deaktivierten Elementen ab (die
Klick-Semantik bleibt erhalten). Testabdeckung:
`runtime/test/v23-invoke.mjs` T7/T8/T9.

<!-- u 81d52460e217 | 29 Conformance: hosts that support invoke MUST | heading -->
#### Konformität: Hosts, die invoke unterstützen, MÜSSEN

<!-- u 55f1c3270fad | 29 Conformance: hosts that support invoke MUST | prose -->
1. `actions[].payload_schema` im Manifesteintrag angeben.
2. Auf `nac:action:requested` hören (oder einen allgemeinen Zuhörer
   verwenden, der nach `detail.action_id` + `detail.verb` filtert).
3. Nach der Verarbeitung `nac:action:succeeded` ausgeben -- mit
   unverändert zurückgegebener `detail.request_id` -- oder im
   Fehlerfall `nac:action:failed` (mit dem Code in `detail.error`).
4. NIEMALS ein `:succeeded`-Ereignis mit einer `request_id` ausgeben,
   die sie nicht empfangen haben (das verhindert Übersprechen zwischen
   gleichzeitigen Aufrufen).

<!-- u baa88e13de62 | 29 Conformance: hosts that support invoke MUST | prose -->
Hosts, die invoke NICHT unterstützen, arbeiten unter `NAC.click()` und
`NAC.click_by_verb()` normal weiter. Agenten, die `NAC.invoke()` gegen
einen Host ohne `actions[].payload_schema`-Eintrag aufrufen, erhalten
trotzdem eine `request_id`, aber das Runtime kann die Zustellung nicht
garantieren; die Zeitgrenze greift nach 30 s.

<!-- u eeaad94068b6 | 30 Why this matters | heading -->
#### Warum das wichtig ist

<!-- u 282e3ea6a073 | 30 Why this matters | prose -->
Die gesamte agentische Oberfläche ist nicht mehr "eine Liste von
Knöpfen", sondern "eine Liste von Knöpfen + strukturierte Eingaben".
Eine Sprachanzeige wird über NAC.invoke aufrufbar. Eine Suchleiste wird
über NAC.invoke aufrufbar. Ein Datei-Upload wird über NAC.invoke
aufrufbar. Dasselbe Protokoll, dieselbe Herkunft, dieselbe
Bestätigungssemantik.

<!-- u 828f3eb13a49 | 30 Why this matters | prose -->
Der erste Referenzanwender ist **Atlas Pro**: sein Element
`atlas_pro_ad.mic` gibt sowohl das Verb `listen` (nur Klick, schon
vorhanden) als auch `utter` (mit Nutzlast) an. Dieselbe
Gesprächsschleife aus `/parse` + `/tts` steuert in beiden Fällen;
Agenten mit Spracherkennung rufen `listen`, Agenten mit eigenem
Sprachmodell rufen `utter`.

<!-- u 3e2476dc9b6d | 31 Forward modalities (anticipated, no spec change require | heading -->
#### Künftige Modalitäten (vorgesehen, ohne Spezifikationsänderung)

<!-- u 96e747f48094 | 31 Forward modalities (anticipated, no spec change require | prose -->
`invoke` ist absichtlich modalitätsagnostisch, damit künftige
Eingabefamilien sich anschließen lassen, ohne den Vertrag zu brechen:

<!-- u 7b40b2227261 | 31 Forward modalities (anticipated, no spec change require | prose -->
| Modalität | Verb (Skizze)         | Nutzlast (Skizze)                                |
|----------|-----------------------|--------------------------------------------------|
| Text     | `utter`               | `{text, lang?}`                                  |
| Suche    | `search`              | `{query, scope?, limit?}`                        |
| Datei    | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| Bild     | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| Video    | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| Termin   | `schedule`            | `{datetime, duration_min, attendees?}`           |
| Code     | `apply_diff`          | `{file_path, unified_diff}`                      |
| Stimme   | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 31 Forward modalities (anticipated, no spec change require | prose -->
Jede Modalität folgt demselben Ereignisprotokoll
`nac:action:requested` -> `nac:action:succeeded` / `:failed`,
derselben Zuordnung über `request_id`, derselben Semantik der
Zeitgrenze. Das Runtime bleibt klein; der Wortschatz der Verben wächst
per Konvention zwischen Hosts und Agenten. Ergonomische Kurzformen
(`NAC.utter`, `NAC.search`, `NAC.watch` usw.) lassen sich später
hinzufügen, ohne etwas neu zu spezifizieren, weil jede eine dünne Hülle
über `invoke` ist.

<!-- u 0b074c9e1737 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading -->
### 5.1.5 Auflösung im Shadow DOM -- offene Wurzeln (v2.3)

<!-- u 1636464273f9 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose -->
Das Runtime löst `data-nac-id`-Verweise rekursiv durch offene
Shadow-Wurzeln hindurch auf. Eine Seite kann Web Components mit
`attachShadow({mode:'open'})` einhängen, `data-nac-*`-Attribute auf
Elemente innerhalb des Shadow-Baums setzen, und jeder NAC3-Aufrufer
(`NAC.click`, `NAC.fill`, `NAC.invoke` usw.) löst das Ziel
durchsichtig auf.

<!-- u b3a1385f2a5d | 33 Resolution algorithm | heading -->
#### Auflösungsalgorithmus

<!-- u 9b00de664df3 | 33 Resolution algorithm | prose -->
Für einen Selektor `S` (typischerweise `[data-nac-id="..."]`) gegen
eine Wurzel `R` (typischerweise `document`):

<!-- u 5f20e7f1e3d3 | 33 Resolution algorithm | prose -->
1. `R.querySelector(S)` -> wenn nicht null, sofort zurückgeben.
2. Für jeden Nachkommen `el` von `R`:
   - Wenn `el.shadowRoot` nicht null ist (also eine offene
     Shadow-Wurzel): Rekursion mit `R := el.shadowRoot`, Tiefe +1.
   - Sonst, wenn `el.nac3` ein Objekt ist, das eine Methode `query`
     anbietet, delegieren (siehe Abschnitt 5.1.6).
3. Die Rekursion ist **auf 10 Ebenen Tiefe begrenzt**. Ziele tiefer
   als 10 sind unerreichbar; der Aufrufer erhält
   `code='not_found'`. Die Grenze gibt es, um krankhafte Durchläufe zu
   verhindern; in der Praxis verschachtelt keine Produktions-Codebasis
   mehr als 3-4 Shadow-Ebenen.
4. Der Durchlauf folgt der DOM-Reihenfolge in die Breite:
   Geschwister vor verschachtelten Shadows. Der erste Treffer gewinnt.

<!-- u bde7cd44c2f1 | 34 Event propagation | heading -->
#### Ereignisweitergabe

<!-- u 872114c02287 | 34 Event propagation | prose -->
Ereignisse, die Hosts innerhalb von Shadow-Wurzeln ausgeben, MÜSSEN
`composed: true` setzen, damit Zuhörer auf Dokumentebene sie
empfangen. Das NAC3-Runtime gibt alle eigenen Ereignisse schon mit
`composed:true` aus; Host-Code, der `nac:*`-Ereignisse von Hand
ausgibt, ist für dasselbe verantwortlich. Ohne `composed:true` bleibt
das Ereignis an der Shadow-Grenze stehen, und die Zuordnungsmechanik
des Runtime sieht es nie.

<!-- u 4fd85059ee08 | 35 Author responsibility | heading -->
#### Verantwortung der Komponentenautorin

<!-- u fa8b14bc2a42 | 35 Author responsibility | prose -->
Wer die Komponente schreibt, muss:

<!-- u 29626dc95548 | 35 Author responsibility | prose -->
1. `data-nac-id`, `data-nac-role`, `data-nac-action` auf die
   bedienbaren Elemente innerhalb der Shadow-Wurzel setzen.
2. `composed:true` auf jedem eigenen Ereignis setzen, das der Host
   ausgibt, um einen NAC3-Vertrag zu signalisieren
   (`nac:action:succeeded`, `nac:field:changed` usw.).
3. `<slot>` für Elemente vermeiden, die im Shadow abgeschottet bleiben
   müssen -- in einen Slot gestellte Knoten leben im Light DOM und
   werden dort aufgelöst.

<!-- u 818fc31bb7f1 | 35 Author responsibility | prose -->
Für offene Shadow-Wurzeln braucht es keinen Hinweis im Manifest und
keine Freischaltung im Runtime; die Auflösung passiert automatisch.

<!-- u 465f7ae635af | 36 Reference implementation | heading -->
#### Referenzimplementierung

<!-- u 2a8c8ecad562 | 36 Reference implementation | prose -->
Das Referenz-Runtime bietet zwei interne Helfer,
`_deepQuery(selector, root)` und `_deepQueryAll(selector, root)`, die
den Durchlauf erledigen. Die öffentlichen Helfer `NAC.click`,
`NAC.fill`, `NAC.invoke`, `NAC.describe` usw. gehen alle über die
tiefen Varianten.

<!-- u cce9bcee3ad4 | 37 Demos and tests | heading -->
#### Demos und Tests

<!-- u 3d3ef999b0ae | 37 Demos and tests | prose -->
- `example-v23-shadow-open.php` -- Demos für offenes Shadow,
  verschachtelt auf 1, 2 und 3 Ebenen.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- Unit-Abdeckung,
  einschließlich der Tiefengrenze.

<!-- u 27cadaa47199 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | heading -->
### 5.1.6 Auflösung im Shadow DOM -- geschlossene Wurzeln, freiwillige Offenlegung (v2.3)

<!-- u e1bdc1f1cb70 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | prose -->
Geschlossene Shadow-Wurzeln (`attachShadow({mode:'closed'})`) sind von
außerhalb des Codes der Komponentenautorin undurchsichtig: das ist eine
Sicherheitsgrenze des Browsers, keine Entscheidung von NAC3. NAC3 kommt
nicht hinein, solange die Komponentenautorin nicht freiwillig über den
Vertrag unten eine abfragbare Oberfläche offenlegt.

<!-- u cc5e4a5b830e | 39 The `el.nac3` interface contract | heading -->
#### Der Schnittstellenvertrag `el.nac3`

<!-- u 76ac0cb03f1e | 39 The `el.nac3` interface contract | prose -->
Ein eigenes Element DARF über einen Getter namens `nac3` ein
Schnittstellenobjekt an seinem Host anbieten:

<!-- u 9d8b08a63d0f | 39 The `el.nac3` interface contract | prose -->
Komponenten machen mit, indem sie den Getter umsetzen. Komponenten, die
NICHT mitmachen, bleiben für NAC3-Aufrufer unerreichbar (ihre
Innereien bleiben privat, wie der Browser es vorsieht).

<!-- u d267ac2618bd | 40 Resolution semantics | heading -->
#### Semantik der Auflösung

<!-- u d5f238d3820d | 40 Resolution semantics | prose -->
Während `_deepQuery(selector)`, für jedes besuchte Element `el` mit
`el.shadowRoot === null`:

<!-- u 3955816b33aa | 40 Resolution semantics | prose -->
1. Wenn `typeof el.nac3 === 'object'` ist und `el.nac3.query` eine
   Funktion ist, ruft das Runtime `el.nac3.query(selector)` auf:
   - Der Rückgabewert ist ein Element -> aufgelöst.
   - Der Rückgabewert ist `null` -> kein Treffer in diesem Shadow.
   - Der Rückgabewert ist irgendetwas anderes ->
     `nac:shadow_protocol_violation` ausgeben (einmal pro Host) und
     überspringen.
   - Es wird eine Ausnahme geworfen -> `nac:shadow_blocked` ausgeben
     (Grund `'exposure_threw'`, einmal pro Host) und überspringen.
2. Sonst, wenn `el.hasAttribute('data-nac-shadow') === true` ist und
   der Attributwert `'closed'` lautet UND keine `nac3`-Schnittstelle
   vorhanden ist, gibt das Runtime `nac:shadow_blocked` aus (Grund
   `'not_exposed'`, einmal pro Host). Das ist das Mitmachen der
   Autorin beim Debug-Signal "ich bin eine absichtlich geschlossene
   Komponente".
3. Sonst: das Element wird als normales Light-DOM-Element ohne
   Shadow-Wurzel behandelt.

<!-- u 75f86a587f3d | 41 Error event detail shapes | heading -->
#### Form des Details der Fehlerereignisse

<!-- u d89cbc6658d3 | 41 Error event detail shapes | prose -->
Detail von `nac:shadow_blocked`:

<!-- u c01abbbc2bac | 41 Error event detail shapes | prose -->
Detail von `nac:shadow_protocol_violation`:

<!-- u cdc7ee5d5dc1 | 41 Error event detail shapes | prose -->
Beide Ereignisse steigen auf (`bubbles: true`) und überschreiten
Shadow-Grenzen (`composed: true`). Die Entdopplung erfolgt pro Host
über ein WeakSet, das das Runtime führt; derselbe Host gibt jedes
Ereignis **höchstens einmal pro Seitenaufruf** aus.

<!-- u 5fd63d2eb19d | 42 Why voluntary | heading -->
#### Warum freiwillig

<!-- u 64413da3b9b6 | 42 Why voluntary | prose -->
Die Undurchsichtigkeit geschlossener Shadows erzwingt der Browser.
Selbst wenn NAC3 einen unfreiwilligen Mechanismus festlegen würde,
würde der Browser ihn verhindern. Die freiwillige Offenlegung lässt der
Komponentenautorin die vollständige Kontrolle darüber, wie ihre
öffentliche Oberfläche für Agenten aussieht.

<!-- u 374ef204681b | 42 Why voluntary | prose -->
Der Preis ist das Mitmachen pro Komponente; der Nutzen ist, dass
NAC3-konforme Agenten gegen Design-Systeme mit geschlossenen
Shadow-Komponenten funktionieren (Salesforce Lightning, einige
Komponenten von GitHub Primer, sicherheitskritische Widgets), ohne
Adaptercode pro Komponente.

<!-- u 08aa8d40de06 | 43 Demos and tests | prose -->
- `example-v23-shadow-closed.php` -- der positive Fall
  (`<todo-card-closed-exposed>`) und der negative
  (`<todo-card-closed-blind>`) nebeneinander, mit Urteilsfeldern +
  laufendem Ereignisprotokoll.
- `runtime/test/v23-shadow.mjs` T4-T9 -- Unit-Abdeckung für jede
  Familie von Fehlerereignissen, dazu die Semantik der Entdopplung.
- `guides/SHADOW_DOM_CLOSED.md` -- Leitfaden für Komponentenautoren.

<!-- u 230b5b4555fa | 44 5.1.7 Auth-aware capabilities (v2.3) | heading -->
### 5.1.7 Berechtigungsbewusste Fähigkeiten (v2.3)

<!-- u eb36568e63b4 | 44 5.1.7 Auth-aware capabilities (v2.3) | prose -->
NAC3 v2.3 erlaubt dem Manifest, je Aktion die verlangten Fähigkeiten
anzugeben, und sperrt damit `NAC.click` und `NAC.invoke` schon vor dem
Versand. Der Agent erhält eine schnelle Ablehnung
(`code='capability_required'`) statt eines Hin und Her, das
serverseitig scheitert.

<!-- u 3394e13a69f2 | 45 Manifest declaration | prose -->
Eine Fähigkeitsanforderung hängt sich auf Elementebene oder auf
Verbebene an. Sind beide vorhanden, gewinnt die auf Verbebene.

<!-- u ed181c92022d | 45 Manifest declaration | prose -->
Für eine UND-Semantik ("der Benutzer braucht ALLE diese Fähigkeiten")
gib jede über getrennte gesperrte Aktionen an, oder setze es auf der
Host-Seite im Zuhörer für `nac:action:requested` zusammen.

<!-- u 41895cfbb955 | 46 Public API | heading -->
#### Öffentliche API

<!-- u 5c22e765201e | 46 Public API | prose -->
`setCapabilities` ersetzt die ganze Menge (für Anmeldung oder
Sitzungserneuerung). `grantCapability` / `revokeCapability` arbeiten
schrittweise. `userCapabilities` gibt ein Array als Momentaufnahme
zurück. `setCapabilities(null)` leert die Menge.

<!-- u 519e43ca0c04 | 46 Public API | prose -->
Hosts rufen das auf, wann immer sich die Rolle des Benutzers ändert.
Die Menge lebt im Runtime; kein Neuladen eines Manifests ist nötig.

<!-- u 4147b564fd7d | 47 Gate semantics | heading -->
#### Semantik der Sperre

<!-- u b7a3a617e58d | 47 Gate semantics | prose -->
Vor dem Versand suchen `NAC.click(id)` und `NAC.invoke(id, payload)`
den passenden Manifesteintrag (Element + Verb), lesen
`requires_capability` und rufen `_hasCapability` auf:

<!-- u 55539817baee | 47 Gate semantics | prose -->
- Keine Anforderung angegeben -> erlaubt.
- Anforderung angegeben und die aktuelle Menge erfüllt sie ->
  erlaubt.
- Anforderung angegeben und die aktuelle Menge erfüllt sie NICHT ->
  Ablehnung mit `NacError('capability_required', ...)` UND Ausgabe von
  `nac:command:rejected` mit
  `detail.reason='capability_required'`.

<!-- u 61bc21f3c289 | 47 Gate semantics | prose -->
Die Sperre läuft bei `click` NACH den Prüfungen auf `not_found` /
`disabled` / `hidden`, damit das genaueste Scheitern nach oben kommt.
Bei `invoke` läuft die Sperre, bevor das Anfrageereignis losgeht (der
Host sieht nie einen unberechtigten Versuch).

<!-- u 03badbc3eb0d | 48 Why this matters | prose -->
Ohne die Sperre hat ein Agent, der `NAC.click('finance.delete')`
aufruft, entweder Erfolg (gar keine Berechtigungssperre ->
Sicherheitsloch) oder er scheitert serverseitig mit einem 403, mehrere
Sekunden später. Mit der Sperre erfährt der Agent synchron, dass ihm
die Fähigkeit fehlt, und kann angemessen reagieren (einen anderen
Ablauf anfragen, eine Rechteerhöhung erbitten, die Einschränkung dem
Benutzer zeigen).

<!-- u e2ef7786fa19 | 48 Why this matters | prose -->
Das ergänzt die serverseitige Berechtigungsprüfung -- es ersetzt sie
nicht. Hosts MÜSSEN die Rechte weiterhin auf dem Server durchsetzen.
Die Sperre auf dem Client ist eine Verbesserung der Bedienung und ein
Signal auf Absichtsebene, keine Sicherheitsgrenze.

<!-- u cda6b9e803c0 | 49 Demos and tests | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 Zusicherungen, die das
  Setzen und Lesen der Menge, das Erteilen und Entziehen, die
  Klick-Sperre, die invoke-Sperre, die Auflösung zwischen Verbebene und
  Elementebene, die ODER-Semantik, das Leeren mit null, die Ablehnung
  ungültiger Eingaben und die Regression der ungesperrten Aktionen
  abdecken.

<!-- u 79530c72b823 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | heading -->
### 5.1.2 Schalter für strenge Prüfung (v2.2; Standardwert in v2.3 umgestellt)

<!-- u 7206e583b3eb | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
`NAC.STRICT_VALIDATION` (boolesch). Wenn er `true` ist, wirft
`NAC.register()` einen `Error` mit `code='strict_validation'` und
einem Array `findings` in jedem dieser Fälle:

<!-- u 1f68e4a109ee | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `manifest_role_unknown` -- die Rolle des Eintrags liegt außerhalb der
  kanonischen Menge.
- `tab_id_manifest_role_drift` -- die id passt auf `^tab\.`, aber die
  Rolle ist nicht `'tab'`.
- `manifest_dom_role_mismatch` -- das `data-nac-role` des im DOM
  eingehängten Elements unterscheidet sich von der Rolle des
  Manifesteintrags.

<!-- u c981b4852469 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
**Standardwert:**

<!-- u 1aa996774f91 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- **v2.2.x:** `false` (nur Warnung). Anwender brauchten ein
  Migrationsfenster.
- **v2.3.x:** **`true`** (wirft). Das Migrationsfenster schloss mit der
  v2.2-Linie. Anwender mit abweichungsbeladenen Manifesten steigen aus,
  indem sie `NAC.STRICT_VALIDATION = false` setzen, BEVOR irgendein
  `register()` aufgerufen wird.
- **v3.0:** der Schalter verschwindet (streng ist der einzige Modus).

<!-- u cf1e1b799422 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Siehe `guides/MIGRATION_v2.2_to_v2.3.md` für das Drehbuch zum
Aufräumen der Abweichungsbefunde.

<!-- u cdd2e2a2034f | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Alle asynchronen Methoden lehnen mit einem `NacError` ab, dessen `code`
einer der folgenden ist:

<!-- u 7cdfcbe3b161 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `not_found` -- das genannte Element, die genannte Rolle oder das
  genannte Verb ist nicht im DOM.
- `invalid` -- die Form des Arguments ist falsch.
- `disabled` -- das Element hat `disabled` oder
  `aria-disabled='true'` (nur `NAC.click`; `NAC.invoke` prüft seit der
  v2.3-Korrektur nicht mehr, siehe Abschnitt 5.1.4).
- `hidden` -- das Element ist außerhalb des Bildschirms, hat
  `aria-hidden='true'` oder die Größe null.
- `capability_required` -- das Manifest hat `requires_capability`
  angegeben, und die aktuelle Menge von `NAC.userCapabilities()`
  erfüllt es nicht (v2.3, siehe Abschnitt 5.1.7).
- `timeout` -- die Wirkung wurde losgeschickt, aber das
  Konformitäts-Bestätigungsereignis kam nicht innerhalb von 5 Sekunden
  an (30 Sekunden bei `invoke`). **Ein Ablauf bedeutet ein echtes
  Scheitern**: der Handler kann hängen geblieben sein, die Bestätigung
  kann nie angeschlossen worden sein, es kann ein Netzwerkwettlauf
  gewesen sein. Aufrufer MÜSSEN den Ablauf als Scheitern behandeln, es
  sei denn, sie haben über einen anderen Kanal den Nachweis der
  Wirkung.

<!-- u d50c9290e353 | 51 5.2 Introspection | heading -->
### 5.2 Introspektion

<!-- u d5cd48dfcb8d | 51 5.2 Introspection | prose -->
Alles, was ein Agent FRAGEN kann, ohne etwas zu ändern. All das ist
synchron: es liest das Dokument und die Registrierung und erreicht
keine Oberfläche.

<!-- u 02ab2f4c8184 | 51 5.2 Introspection | prose -->
`find` ist das, worauf es sich zu zeigen lohnt, denn es ist der
Auflöser, auf dem jedes andere Verb aufbaut, und es war sieben
Nebenversionen lang veröffentlicht, ohne dass dieses Dokument es
benannte. `find(id)` antwortet *was ist diese id, und ist sie da* ---
ohne sie zu klicken, ohne ihr den Fokus zu geben, ohne die Seite zu
berühren. Ein Agent, der eine Vorbedingung prüfen will, bevor er
handelt, hat genau das von Anfang an gebraucht; bis v2.8 musste er
`js/nac.js` lesen, um zu erfahren, dass das Verb existiert. Audit
PND-129.

<!-- u 4e55faa95ce9 | 51 5.2 Introspection | prose -->
`list(role)` ist dessen Plural: jedes Element, das die Seite mit dieser
Rolle deklariert, oder jedes deklarierte Element, wenn das Argument
fehlt. Beide geben dieselbe Elementform zurück, die die Körbe von 10.1
verwenden.

<!-- u 68e75bf70e68 | 52 5.3 Data tables (since 2.1) | heading -->
### 5.3 Datentabellen (seit 2.1)

<!-- u e835e9440f25 | 52 5.3 Data tables (since 2.1) | prose -->
Die Primitive für Datentabellen sind NICHT Teil des Kern-Runtime
(`js/nac.js` / das `nac.mjs` von `@nac3/runtime`). Sie kommen im
Brownfield-Erweiterungsmodul `js/nac-v2-extensions.js` (veröffentlicht
als `@nac3/runtime/extensions`), das sie nach dem Laden an dasselbe
`window.NAC`-Objekt anhängt. Lade das Erweiterungsmodul nach dem
Kern-Runtime, um die `dt_*`-Oberfläche zu bekommen:

<!-- u 1702f2abb7ea | 52 5.3 Data tables (since 2.1) | prose -->
Die Methoden unten gibt es nur, wenn das Erweiterungsmodul geladen ist;
sie auf einem Runtime mit nur dem Kern aufzurufen tut nichts / gibt
`undefined` zurück.

<!-- u ebe9fa027ecd | 52 5.3 Data tables (since 2.1) | prose -->
Eine Datentabelle hat eine `subkind`:

<!-- u 731086aa49b1 | 52 5.3 Data tables (since 2.1) | prose -->
- `collection` -- geordnete Zeilen, mit optionaler transaktionaler
  Übernahme. Für Rechnungszeilen, Warenkorbposten, Protokolleinträge.
- `matrix` -- ein Gitter aus Zeile x Spalte, in dem jede Zelle einen
  Wert trägt. Für Berechtigungsmatrizen, Stundenpläne.
- `matrix-singletree` -- eine Matrix, in der jede Zeile zu einem Baum
  zusammenklappt (selten).

<!-- u bf57d7617b5a | 53 5.4 Strict resolution + disambiguation (v2.4) | heading -->
### 5.4 Strenge Auflösung + Vereindeutigung (v2.4)

<!-- u 5ce8d66447ea | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
NAC3 v2.4 macht die Auflösung von id, Verb, Qualifizierer und Label
**streng**. Die Verben, die eine Anfrage auf ein einziges DOM-Element
auflösen -- `click_by_verb`, `tab` (die Form mit einem Argument) und
`tab_by_label` -- raten nicht mehr. Wenn eine Anfrage auf null
Kandidaten oder auf mehr als einen auflöst, wirft das Runtime einen
`NacError`, der die Kandidatenliste mitführt, UND gibt ein Ereignis
`nac:disambiguation_requested` aus, statt still an den ersten
Beinahe-Treffer zu schicken.

<!-- u 1360c72f2adf | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
Das ist die Invariante **null stiller Schaden**. Sie existiert für
Hilfssoftware und für Agenten, wo ein stiller Versand an das falsche
Element ohne Weg zurück ein Sicherheitshindernis ist. Das
nachgiebige Verhalten vor 2.4 -- ein Rückfall über `indexOf` auf
Teilstrings, der auf den ersten Beinahe-Treffer auflöste -- ist
entfernt.

<!-- u 61c212ab5c75 | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
> Rückwärtskompatibilität: v2.4 ist eine Änderung des
> *Vertragsverhaltens*. Codewege, die schon eindeutige Argumente
> übergaben, arbeiten unverändert weiter. Codewege, die sich auf den
> nachgiebigen `indexOf`-Rückfall verließen, um auf den ersten
> Beinahe-Treffer aufzulösen, werfen jetzt -- so gewollt.

<!-- u 9ded25436c09 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | heading -->
#### 5.4.1 Strenger Abgleich des Qualifizierers (`click_by_verb`)

<!-- u 03e301b58109 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`click_by_verb(plugin, verb, opts?)` wählt unter den DOM-Knoten, die
`data-nac-action="<verb>"` teilen. Wenn `opts.qualifier` (eine
Zeichenkette) übergeben wird, passt ein Element **nur**, wenn sein
`data-nac-id` Folgendes erfüllt:

<!-- u 3c202d4daa0e | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
Das heißt: genaue Gleichheit der id, oder ein verankertes Suffix nach
einem Trenner `__`. **Es gibt keinen Rückfall auf Teilstrings.** Ein
Qualifizierer, der bloß ein Teilstring einer id ist (nicht gleich, kein
verankertes `__suffix`), passt NICHT.

<!-- u a814e14491fc | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
- 0 Treffer -> wirft `NacError('no_matching_instance', ...)`.
- genau 1 Treffer -> löst auf und klickt.
- >1 Treffer -> wirft `NacError('ambiguous_qualifier', ...)`.

<!-- u 4218e75d95da | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`opts.qualifier_ordinal` (eine Zahl) wählt nach Position unter allen
DOM-Elementen, die das Verb teilen, und umgeht den Abgleich des
Qualifizierers.

<!-- u d62dc6b56ca3 | 55 5.4.2 Strict id resolution (`tab`) | heading -->
#### 5.4.2 Strenge Auflösung der id (`tab`)

<!-- u 1a464a4756f3 | 55 5.4.2 Strict id resolution (`tab`) | prose -->
Form mit einem Argument von `tab(plugin, id)`: ein genauer Treffer auf
`data-nac-id` im DOM gewinnt. Sonst sucht das Runtime Instanzen, deren
id mit `id + "__"` beginnt:

<!-- u 2cae0a8b088f | 55 5.4.2 Strict id resolution (`tab`) | prose -->
- 0 qualifizierte Instanzen und keine genaue id ->
  `no_matching_instance`.
- genau 1 -> löst auf.
- >1 -> `ambiguous_tab` (übergib die vollständige qualifizierte id).

<!-- u 9dd62e535c05 | 56 5.4.3 Strict label resolution (`tab_by_label`) | heading -->
#### 5.4.3 Strenge Auflösung über das Label (`tab_by_label`)

<!-- u 6bd19a3dd928 | 56 5.4.3 Strict label resolution (`tab_by_label`) | prose -->
`tab_by_label(plugin, label)` löst ein für Menschen lesbares Label auf
einen Tab auf und versucht dabei, in dieser Reihenfolge: genauer
Treffer auf das Label im Manifest, unscharfer oder Teilstring-Treffer
im Manifest, genauer Treffer auf den DOM-Text, unscharfer Treffer auf
den DOM-Text. Liefert irgendeine dieser Stufen mehr als einen Treffer,
wirft sie `NacError('ambiguous_label', ...)`; passt keine Stufe, wirft
sie `NacError('not_found', ...)`. Das Feld `reason` des ausgegebenen
Ereignisses hält fest, welche Stufe mehrdeutig war
(`ambiguous_label_exact`, `ambiguous_label_fuzzy`,
`ambiguous_label_exact_dom`, `ambiguous_label_fuzzy_dom` oder
`no_matching_label`).

<!-- u 4da1ef43f342 | 57 5.4.4 Error codes | heading -->
#### 5.4.4 Fehlercodes

<!-- u b30b09fb4fb9 | 57 5.4.4 Error codes | prose -->
| `err.code` | Geworfen von | Bedeutung |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (Qualifizierer), `tab` | kein Element passt auf den Qualifizierer / die id |
| `ambiguous_qualifier`  | `click_by_verb` | mehr als 1 Element passt auf den Qualifizierer |
| `ambiguous_tab`        | `tab`           | mehr als 1 qualifizierte `id__`-Instanz passt |
| `ambiguous_label`      | `tab_by_label`  | mehr als 1 Tab passt auf das Label (auf irgendeiner Stufe) |
| `not_found`            | `tab_by_label`  | kein Tab passt auf das Label |

<!-- u 2eacef367ba7 | 58 5.4.5 The `err.candidates` shape | heading -->
#### 5.4.5 Die Form von `err.candidates`

<!-- u d9e50d2513fb | 58 5.4.5 The `err.candidates` shape | prose -->
Jeder Vereindeutigungsfehler führt ein Array `candidates` mit. Jeder
Kandidat ist genau:

<!-- u bc9f0faf0ccb | 58 5.4.5 The `err.candidates` shape | prose -->
`nac_id` ist das `data-nac-id` des Elements. `label` wird aufgelöst,
indem `aria-label` bevorzugt wird, dann der beschnittene `textContent`
(auf 120 Zeichen gekürzt), und zuletzt auf das `data-nac-id`
zurückgefallen wird. Die Liste ist gegen das DOM geprüft: sie nennt die
echten Elemente, aus denen der Aufrufer wählen kann. `NacError` führt
`candidates` in den geworfenen `Error` zusammen, sodass `err.code`,
`err.message` und `err.candidates` alle drei gefüllt sind.

<!-- u 652f14fc6baa | 59 5.4.6 The `nac:disambiguation_requested` event | heading -->
#### 5.4.6 Das Ereignis `nac:disambiguation_requested`

<!-- u 595fd49c77a0 | 59 5.4.6 The `nac:disambiguation_requested` event | prose -->
Immer wenn ein Aufruf der strengen Auflösung scheitert (kein Treffer
ODER zu viele Treffer), schickt das Runtime ein `CustomEvent`
`nac:disambiguation_requested` an `document`, *zusätzlich* zum Werfen
der Ausnahme. Die Ausgabe erfolgt nach bestem Bemühen: scheitert der
Versand, wirft das Runtime trotzdem.

<!-- u e258631d1e18 | 60 5.4.7 How a caller disambiguates | heading -->
#### 5.4.7 Wie ein Aufrufer vereindeutigt

<!-- u 4277d2b1e5ff | 60 5.4.7 How a caller disambiguates | prose -->
Mit der Kandidatenliste in der Hand (aus `err.candidates` oder
`event.detail.candidates`) wählt der Aufrufer einen aus und schickt
erneut, auf einem dieser Wege:

<!-- u 874e8bd6dc4a | 60 5.4.7 How a caller disambiguates | prose -->
1. **Die vollständige `nac_id`** -- `NAC.click(candidate.nac_id)`. Das
   ist der kanonische Weg zurück: der Kandidat trägt die genaue id
   schon mit sich.
2. **Das verankerte `__suffix`** -- übergib `click_by_verb` das genaue
   Suffix der Instanz als Qualifizierer.
3. **`opts.qualifier_ordinal`** -- Auswahl nach Position unter den
   Elementen, die das Verb teilen (in DOM-Reihenfolge).

<!-- u 830efd33c855 | 60 5.4.7 How a caller disambiguates | prose -->
Das ausgearbeitete Beispiel ist `example-v24-disambiguation.php`; der
Vertrag ist durch `runtime/test/stage2-disambiguation.mjs` und
`runtime/test/stage7-strict-resolution.mjs` abgedeckt.

<!-- u 9a85added5a4 | 61 6. Events | heading -->
## 6. Ereignisse

<!-- u 3a66eff18a73 | 61 6. Events | prose -->
Jede Aktion gibt ein deterministisches Abschlussereignis aus. Das
`NAC.click()` des Runtime wartet auf dieses Ereignis und löst auf, wenn
es losgeht.

<!-- u 97fd131e3759 | 61 6. Events | prose -->
| Rolle | Erfolgsereignis | Fehlerereignis |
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
Die Zeile `menu-item` ist v2.10 und antwortet mit dem
`action`-Vertrag aus demselben Grund wie `button`: ein Menüeintrag
ist ein Aktionsauslöser, also sind die Ereignisse, mit denen er
bestätigt, diejenigen, die es bereits gab und die bereits ausgesendet
wurden.

<!-- u 4687546eac51 | 61 6. Events | prose -->
Die `tab`-Zeile oben hat ihr Fehlerereignis in v2.8 bekommen:
`nac:tab:activation_failed` existierte im Runtime seit v2.2 und stand
nicht in dieser Tabelle, also erschöpfte `NAC.click()` auf einem Tab,
dessen Aktivierung verweigert wurde, seine ganze Wartezeit, statt
sofort abzulehnen.

<!-- u 5b70f1f9dbaf | 61 6. Events | prose -->
**Die dreiundfünfzig Rollen ohne eigenes Abschlussereignis.** Sie sind
aufgeführt, weil das Fehlen Teil des Vertrags ist, kein Versehen:
`plugin`, `section`, `region`, `navigation`, `data-table`,
`confirm-dialog`, `draggable`, `drop-target`, `map`, `chart`,
`chart-point`, `calendar`, `tree`, `tree-children`, `timeline`,
`timeline-item`, `carousel`, `status`, `log`, `toast-region`,
`feedback`, `modal`, `drawer`, `bottom-sheet`, `tablist`, `tabpanel`,
`stepper`, `accordion-section`, `breadcrumb`, `pagination-control`,
`avatar`, `presence-indicator`, `skeleton`, `empty-state`, `list`,
`row`, `menu`, `label`, `value`, `paragraph`, `canvas`,
`heading`, `list-item`, `code`, `code-inline`, `note`,
`cell`, `column-header`, `form`, `badge`, `tooltip`, `progress` und
`image`.

<!-- u 8f6ab6813084 | 61 6. Events | prose -->
Vier davon sind strukturelle Hosts, zwei werden von
`NAC.drag_drop()` und nicht von einem Klick gesteuert, und der Rest
ist nur lesbar oder sind Container, deren Steuerelement das Ereignis
trägt. Was `NAC.click()` mit ihnen macht, hat sich nicht geändert: es
klickt, und es hört weiter auf die `action`-Familie, denn ein Host
darf eine Region klickbar machen und `nac:action:succeeded` ausgeben.
Was sich in v2.7 geändert hat, ist, dass die Zeitüberschreitung sagt,
welches von beiden passiert ist, statt das Widget zu beschuldigen, und
was sich in v2.8 geändert hat, ist, dass die Liste oben vollständig
ist -- vor ihr fiel ein Klick auf irgendeine der dreiunddreißig
Rollen, die v2.8 ihr hinzugefügt hat, auf die `action`-Familie zurück,
ununterscheidbar von einer Rolle, an die niemand gedacht hatte.

<!-- u 9ad754878dd9 | 61 6. Events | prose -->
Was sich in **v2.10** geändert hat, ist, dass die Abwesenheit keine
Sackgasse mehr ist. Fünf der Rollen oben sind in jeder realen
Anwendung klickbar -- `row`, `list-item`, `menu`, `chart-point`,
`timeline-item` -- und bis v2.9 bezahlte ein Agent, der eine davon
klickte, die vollständige Zeitüberschreitung, bevor ihm zu Recht
gesagt wurde, dass dieses Protokoll dafür kein Ereignis hat. Der Host
weiß, welches Ereignis sein Widget auslöst, also kann er es jetzt
sagen: `NAC.declare_completion_event(role, events)`, Abschnitt 1.4.1.
Ein Ereignis stattdessen **hier** zu deklarieren wäre schlimmer
gewesen -- ein Ereignis, das dieses Dokument benennt und keine Laufzeit
aussendet, ist das, was ein Konformitätslauf ablehnen muss. Sieben der
Rollen in der Liste sind neu in v2.10 und schreibgeschützt (`cell`,
`column-header`, `form`, `badge`, `tooltip`, `progress`, `image`);
die achte Rolle dieser Ausgabe, `menu-item`, steht in der
Familientabelle oben, weil sie bedient wird.

<!-- u d6c1e7b3214b | 62 6.1 Event detail shape | heading -->
### 6.1 Form des Ereignisdetails

<!-- u 963657156129 | 62 6.1 Event detail shape | prose -->
Das Detail jedes Ereignisses trägt das kanonische id-Feld, dazu
`plugin`:

<!-- u 1c1a163a8447 | 63 6.2 Emitting from a host handler | heading -->
### 6.2 Ausgeben aus einem Host-Handler

<!-- u e16fdbe62bd6 | 63 6.2 Emitting from a host handler | prose -->
Ein Klick-Handler MUSS nach seiner synchronen Wirkung das passende
Erfolgsereignis ausgeben:

<!-- u 495a09517d94 | 63 6.2 Emitting from a host handler | prose -->
Ist die Arbeit asynchron, gib nach dem Auflösen aus. Scheitert die
Arbeit, gib `nac:action:failed` mit `{detail: {plugin, action_id,
error: <message>}}` aus.

<!-- u 6edbabccfab8 | 63 6.2 Emitting from a host handler | prose -->
Das v2.2-Runtime wird `NAC.bindAction(el, handler, ctx)`
bereitstellen, das `addEventListener` umhüllt und automatisch ausgibt.

<!-- u 7160fc51611b | 64 6.3 Why not use the click event itself? | heading -->
### 6.3 Warum nicht das Klick-Ereignis selbst nehmen?

<!-- u 1baa670f9949 | 64 6.3 Why not use the click event itself? | prose -->
Ein DOM-`click`-Ereignis geht los, bevor der Handler läuft. Der Vertrag
von NAC3 muss wissen, wann **die Wirkung abgeschlossen ist**, nicht
wann der Klick begann. Daher die getrennte Ereignisfamilie.

<!-- u 28fa675f88b7 | 65 6.4 The complete event vocabulary (v2.8) | heading -->
### 6.4 Das vollständige Ereignisvokabular (v2.8)

<!-- u ec9318016d0c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Bis v2.7 benannte dieses Dokument **16** Ereignisse und das
Referenz-Runtime gab **121** aus. Die anderen 105 waren Signale, die
das System erzeugte und die kein Konsument durch Lesen der
Spezifikation erfahren konnte -- nur durch Lesen der Implementierung,
und das ist das Einzige, was ein Protokoll überflüssig machen soll.

<!-- u 8dd88b44663e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Die Tabellen unten sind das ganze Vokabular. Sie sind normativ im
gleichen Sinne wie Abschnitt 1: ein Ereignis, das das Referenz-Runtime
ausgibt und dieser Abschnitt nicht benennt, ist ein Defekt, und
`scripts/check-event-vocabulary.mjs` verweigert den Build, wenn das
passiert -- in beiden Richtungen, sodass ein aus dem Code
zurückgezogener Name auch nicht hier deklariert bleiben kann.

<!-- u 9540dcd16d67 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Drei Konventionen, einmal gesagt, weil sie wiederkehren:

<!-- u a0c17a3b6c6a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
- **Ein Abschluss ist kein Zustand.** `nac:carousel:advanced` sagt,
  dass ein Verb fertig ist; `nac:carousel:slide_changed` sagt, dass
  die Ansicht sich bewegt hat, und es feuert von selbst, wenn Autoplay
  läuft. Nur das erste ist etwas, worauf ein Agent warten kann.
- **Vier Paare sind Doppel, absichtlich behalten.** Jedes Paar unten
  markiert eine Schreibweise als **kanonisch** und lässt die andere
  weiter ausgeben, denn beide wurden veröffentlicht und ein Listener
  kann an jede von beiden gebunden sein. Versprechen 2 von Abschnitt
  12 ist der Grund, warum sie nicht gelöscht werden.
- **Ein Name mit zwei Segmenten gehört keiner Familie.** Er spricht
  vom Runtime oder von der Seite und nicht von einem Element, also hat
  er keine Familie, zu der er gehören könnte.

<!-- u 98043a420ee9 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`action` -- der Standardvertrag**

<!-- u f5d9948c5ce3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Die Familie, mit der jedes `action` und jedes `button` antwortet. `requested` und `dispatching` sind die zwei Hälften des abgehenden Aufrufs; `succeeded` und `failed` sind die landende Wirkung. Ein Host, der `nac:action:confirmed` ausgibt, hat ein Bestätigungstor aufgelöst (Abschnitt 5.1.4).

<!-- u a643539c348d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:action:requested` | Ein Verb wurde verlangt. Ausgegeben vor jeder Wirkung; hier validiert ein Host eine Nutzlast. |
| `nac:action:dispatching` | Die Anfrage hat die Validierung passiert und ist auf dem Weg zum Handler des Hosts. |
| `nac:action:succeeded` | Die Wirkung ist eingetreten. Das Abschlussereignis von `action` und `button`. |
| `nac:action:failed` | Die Wirkung ist nicht eingetreten. Trägt den Grund. |
| `nac:action:confirmed` | Ein Bestätigungstor vor einer Aktion wurde bejahend aufgelöst. |

<!-- u eec05ae7e5b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`command` -- was das Runtime selbst verweigert hat**

<!-- u b09d48d83b89 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Diese kommen nicht von einem Widget: das Runtime gibt sie über seine eigenen Verben aus, damit ein stiller Fehlschlag gehört werden kann, statt nur geworfen zu werden (v1.8).

<!-- u c9343a846923 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:command_pending` | Ein Verb wurde angenommen und hat noch nicht aufgelöst. |
| `nac:command_done` | Ein Verb hat aufgelöst. |
| `nac:command_failed` | Ein Verb hat abgelehnt, nachdem es sein Ziel erreicht hatte. |
| `nac:command_rejected` | Ein Verb wurde abgewiesen, bevor es ein Ziel erreichte (nicht gefunden, versteckt, deaktiviert, mit Tor). |
| `nac:command:failed` | Die Schreibweise mit drei Segmenten von `nac:command_failed`, seit v1.8 zusammen mit ihr ausgegeben, für Listener, die nach Familie filtern. |
| `nac:command:rejected` | Die Schreibweise mit drei Segmenten von `nac:command_rejected`. |

<!-- u 2bd4ba2b70c3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`field` und die Wert-Steuerelemente**

<!-- u 55bb0f4b3111 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Ein einziges Ereignis für eine Wertänderung, welches Steuerelement auch immer. Ein `slider` hat sein eigenes, weil der Wert kontinuierlich ist und der Host sie zusammenfassen darf.

<!-- u 6e72b83701cd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:field:changed` | Der Wert eines `field`, eines `option`, eines `combobox` oder eines `listbox` hat sich geändert. |
| `nac:slider:value_changed` | Der Wert eines `slider` hat sich geändert. |
| `nac:tags:added` | Eine Marke wurde einem Mehrwertfeld hinzugefügt. |
| `nac:tags:removed` | Eine Marke wurde aus einem Mehrwertfeld entfernt. |

<!-- u fed6f3bf105a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`richtext` -- bearbeiten, ohne einen Wert zu ändern**

<!-- u 789a25253586 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Formatieren ist nicht Tippen: das Dokument hat seine Form geändert, nicht seinen Inhalt. `format_applied` ist der kanonische Abschluss eines Klicks auf ein `richtext`; `formatted` bleibt, weil es zuerst veröffentlicht wurde und ein Listener daran gebunden sein kann.

<!-- u fe4d3ced6936 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:richtext:format_applied` | Eine Formatoperation ist abgeschlossen. **Kanonisch.** |
| `nac:richtext:formatted` | Veraltete Schreibweise von `format_applied`, wird weiter ausgegeben. |
| `nac:richtext:link_inserted` | Ein Link wurde eingefügt. |
| `nac:richtext:mention_picked` | Eine Erwähnung wurde aus dem Auswahlfeld des Editors gewählt. Das ist eine Optionsauflösung während des Tippens (Abschnitt 5.1.3). |

<!-- u c934896bcd72 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tab`, `step`, `accordion` und `section` -- fortschreitende Offenlegung**

<!-- u 16eb7ed9b1fd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Die drei Familien, deren Steuerelement deklariert war und deren Inhalt es bis v2.8 nicht war. `section:reached` ist das einzige, das feuert, ohne dass jemand etwas bedient: es bedeutet, dass ein Scrollen ein Landmark in die Ansicht gebracht hat.

<!-- u 6a39462f52af | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:tab:activated` | Ein Tab wurde aktiviert. Das Abschlussereignis von `tab`. |
| `nac:tab:changed` | Der aktive Tab einer `tablist` hat sich geändert, auch wenn der Host ihn von selbst geändert hat. |
| `nac:tab:activation_failed` | Ein Tab hat die Aktivierung verweigert. Das Fehlerereignis von `tab`. |
| `nac:step:advanced` | Ein Assistent ist vorwärts gegangen. |
| `nac:step:back` | Ein Assistent ist zurückgegangen. |
| `nac:step:completed` | Der letzte Schritt eines `stepper` wurde abgeschlossen. |
| `nac:accordion:expanded` | Eine `accordion-section` hat sich geöffnet. |
| `nac:accordion:collapsed` | Eine `accordion-section` hat sich geschlossen. |
| `nac:section:expanded` | Eine einklappbare `section` hat sich geöffnet. |
| `nac:section:collapsed` | Eine einklappbare `section` hat sich geschlossen. |
| `nac:section:reached` | Eine `section` ist in die Ansicht gekommen. Zustand, kein Abschluss: niemand hat es verlangt. |

<!-- u 2f670fecb192 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`table` und `dt` -- die Datentabellen-Oberfläche**

<!-- u 7a75131a81c0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:table:*` sind die drei Abschlüsse, die ein Spaltenkopf oder ein Seitenblätterer erzeugt. Die elf `nac:dt:*` sind die bearbeitbare Tabellenoberfläche der 2.1 und sprechen vom *Modell*, nicht von einem Klick: ein Agent, der eine Zelle bearbeitet, muss eine validierte von einer festgeschriebenen Bearbeitung unterscheiden können.

<!-- u ea215cc6f03d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:table:sort_changed` | Die Sortierung einer Spalte hat sich geändert. Das Abschlussereignis von `sort-control`. |
| `nac:table:filter_changed` | Der Filter einer Spalte hat sich geändert. Das Abschlussereignis von `filter-control`. |
| `nac:table:page_changed` | Die Seite einer paginierten Tabelle hat sich geändert. Das Abschlussereignis von `pagination-item`. |
| `nac:dt:registered` | Eine Datentabelle wurde beim Runtime registriert. |
| `nac:dt:unregistered` | Eine Datentabelle wurde entfernt. |
| `nac:dt:cell_edited` | Eine Zelle hat im Bearbeitungspuffer einen neuen Wert bekommen. Noch nicht festgeschrieben. |
| `nac:dt:validation_failed` | Der Validator der Tabelle hat eine Bearbeitung abgewiesen; der Puffer hält weiter den alten Wert. |
| `nac:dt:committed` | Der Bearbeitungspuffer wurde durchgeschrieben. |
| `nac:dt:discarded` | Der Bearbeitungspuffer wurde ohne Schreiben verworfen. |
| `nac:dt:row_added` | Eine Zeile wurde hinzugefügt. |
| `nac:dt:row_removed` | Eine Zeile wurde entfernt. |
| `nac:dt:selection_changed` | Die ausgewählten Zeilen haben sich geändert. |
| `nac:dt:aggregate_changed` | Ein Fußaggregat wurde neu berechnet. |
| `nac:dt:matrix_cell_set` | Eine Zelle einer matrixförmigen Tabelle hat einen Wert bekommen. |

<!-- u 62142f707d31 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`map` -- sechs Ereignisse für eine Oberfläche ohne DOM im Inneren**

<!-- u 2d51fc9db1a2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`marker_selected` ist der kanonische Abschluss eines Klicks auf einen `map-marker`; `marker_clicked` bleibt, weil es zuerst veröffentlicht wurde. `moved` und `zoom_changed` sind Zustand und kommen, ohne dass jemand ein Element bedient, und deshalb darf ein Agent zwei Lesungen einer Karte nicht als vergleichbar behandeln (Abschnitt 15.12).

<!-- u 2a427fbf119e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:map:marker_selected` | Ein Marker ist zur Auswahl geworden. **Kanonischer** Abschluss von `map-marker`. |
| `nac:map:marker_clicked` | Veraltete Schreibweise von `marker_selected`, wird weiter ausgegeben. |
| `nac:map:layer_toggled` | Eine `map-layer` wurde ein- oder ausgeschaltet. Abschluss von `map-layer`. |
| `nac:map:focused` | Die Karte hat sich auf etwas zentriert, worauf sie gerichtet werden sollte. |
| `nac:map:moved` | Das Sichtfeld hat sich bewegt. Zustand. |
| `nac:map:zoom_changed` | Die Zoomstufe hat sich geändert. Zustand. |

<!-- u a6765a36ee18 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`chart` -- lesen, nicht drücken**

<!-- u 25c64e6fac8d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:chart:series_toggled` | Eine `chart-series` wurde gezeigt oder versteckt. Abschluss von `chart-series`. |
| `nac:chart:filtered` | Die Daten des Diagramms wurden gefiltert. |
| `nac:chart:data_loaded` | Neue Daten sind angekommen. Jeder `chart-point`, der vor diesem Ereignis gelesen wurde, ist veraltet. |

<!-- u 4212df6c4f1e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`calendar`**

<!-- u af0036f71488 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Dieselbe Form wie die Karte: ein Doppelpaar, und ein Ereignis, das von der ganzen Ansicht spricht und nicht von einem Element.

<!-- u d88d48792350 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:calendar:event_selected` | Ein `calendar-event` ist zur Auswahl geworden. **Kanonischer** Abschluss von `calendar-event`. |
| `nac:calendar:event_clicked` | Veraltete Schreibweise von `event_selected`, wird weiter ausgegeben. |
| `nac:calendar:date_selected` | Ein Datum wurde ausgewählt. |
| `nac:calendar:view_changed` | Der Kalender hat die Ansicht gewechselt (Monat / Woche / Tag). Zustand des `calendar`, nicht eines Elements. |

<!-- u 914354a6f318 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tree`**

<!-- u f8ef65687534 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`invalidated` ist das, das leicht missverstanden wird: es ist eine Cache-Invalidierung, kein Erfolg. Ein Agent, der es als Abschluss liest, glaubt, etwas sei fertig geworden, das nie angefangen hat.

<!-- u f29618dadfae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:tree:selected` | Ein `tree-node` ist zur Auswahl geworden. Abschluss von `tree-node`. |
| `nac:tree:expanded` | Ein Knoten hat sich geöffnet; sein `tree-children` ist nun bedienbar. |
| `nac:tree:collapsed` | Ein Knoten hat sich geschlossen; sein `tree-children` ist im DOM und nicht bedienbar. |
| `nac:tree:invalidated` | Die zwischengespeicherte Form des Baums ist nicht mehr gültig. **Kein Abschluss.** |

<!-- u 96ab1c312c1f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`timeline` -- die zwei Ereignisse, die einen Agenten davon abhalten, eine Seite als den ganzen Datensatz zu melden**

<!-- u 727524d38e96 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:timeline:loaded` | Die erste Seite einer Timeline ist angekommen. |
| `nac:timeline:loaded_more` | Eine weitere Seite ist angekommen. Solange dieses Ereignis noch feuern kann, ist der Datensatz unvollständig. |

<!-- u 18e088ed7410 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`carousel` -- die einzige Familie, in der das Protokoll über Zeit spricht**

<!-- u 870038005009 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`advanced` und `slide_changed` sind nicht dasselbe Ereignis mit zwei Namen, und das ist die Unterscheidung, die das Paar wert macht, behalten zu werden: eines ist *das erfüllte Verb*, das andere ist *der bewegte Zustand*, und der Zustand bewegt sich von selbst, wenn Autoplay läuft.

<!-- u 90c52ab3592c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:carousel:advanced` | Ein Carousel ist weitergeschaltet, weil man es verlangt hat. Das erfüllte Verb. |
| `nac:carousel:slide_changed` | Die sichtbare Folie hat sich geändert, auch wenn sie sich von selbst geändert hat. Abschluss von `carousel-slide`. |
| `nac:carousel:autoplay_paused` | Das Autoplay hat gestoppt. Von hier an bleibt eine Lesung des Carousel wahr. |
| `nac:carousel:autoplay_resumed` | Das Autoplay läuft wieder. Von hier an bleibt sie es nicht. |

<!-- u b6f044c715f2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`toast`, `banner` -- was der Agent nicht verlangt hat**

<!-- u 95ad2eeff9b8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`shown` ist das kanonische Erscheinen; `fired` bleibt, weil es zuerst veröffentlicht wurde und zum Zeitpunkt des Aufrufs ausgegeben wird, nicht zum Zeitpunkt des Zeichnens.

<!-- u c388c1490f9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:toast:shown` | Ein `toast` ist erschienen. **Kanonisch.** |
| `nac:toast:fired` | Ein Toast wurde verlangt. Veraltet als Erscheinungssignal, wird weiter ausgegeben. |
| `nac:toast:dismissed` | Ein Toast ist weggegangen, durch Klick oder Zeitablauf. Abschluss von `toast`. |
| `nac:banner:dismissed` | Ein `banner` wurde verworfen. Abschluss von `banner`. |

<!-- u f505a4f04265 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drawer`, `editor`, `plugin` -- Container, die sich öffnen und schließen**

<!-- u da58ee8846a6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:drawer:peek` ist der einzige Zwischenzustand eines Containers, den das Protokoll hat: weder offen noch geschlossen. Was in diesem Zustand bedienbar ist, deklariert der Host, mit `undrivable_until` (Abschnitt 19.1).

<!-- u 7de51fb7e1d6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:drawer:opened` | Ein `drawer` hat sich geöffnet. |
| `nac:drawer:closed` | Ein `drawer` hat sich geschlossen. |
| `nac:drawer:peek` | Ein Drawer ist teilweise offen. |
| `nac:editor:opened` | Der Feldeditor aus Abschnitt 5.1.3 hat sich geöffnet. |
| `nac:editor:closed` | Der Feldeditor hat sich geschlossen. |
| `nac:plugin:opened` | Eine Plugin-Oberfläche hat sich geöffnet. |
| `nac:plugin:closed` | Eine Plugin-Oberfläche hat sich geschlossen. |
| `nac:plugin:minimized` | Eine Plugin-Oberfläche wurde minimiert. |
| `nac:plugin:maximized` | Eine Plugin-Oberfläche wurde maximiert. |
| `nac:plugin:restored` | Eine Plugin-Oberfläche ist zu ihrer vorherigen Größe zurückgekehrt. |
| `nac:plugin:reset` | Eine Plugin-Oberfläche wurde auf ihren Ausgangszustand zurückgesetzt. |
| `nac:plugin:invalidated` | Eine Plugin-Oberfläche hat ihre zwischengespeicherte Beschreibung für veraltet erklärt. |
| `nac:plugin:invoked` | Ein Primitiv aus Abschnitt 15 wurde auf einem registrierten Plugin aufgerufen. |
| `nac:plugin:read` | Ein `read` aus Abschnitt 15 hat aufgelöst. |
| `nac:plugin:event` | Ein `subscribe` aus Abschnitt 15 hat ein Ereignis geliefert. |

<!-- u a554b22888ee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Die letzten drei werden im Moment des Ausgebens zusammengesetzt
(`'nac:plugin:' + kind`) und nicht als Literale geschrieben, also kann
ein Durchlauf über die Textkonstanten des Runtimes sie nicht sehen.
Neun Namen in diesem Abschnitt sind so -- diese drei plus die
`nac:authority:*`-Familie und `nac:action:confirmed`.
`scripts/check-event-vocabulary.mjs` trägt keine Liste davon: es liest
die Varianten an den Stellen, an denen die drei zusammensetzenden
Emitter aufgerufen werden, sodass ein neuer einem mechanischen
Schloss nicht dadurch entgehen kann, dass er dynamisch ist.

<!-- u a08c1b7a1c38 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`confirm` -- das Tor vor einer zerstörenden Aktion**

<!-- u 5b4d3bb9006b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:confirm:requested` | Eine Bestätigung wurde verlangt; ein `confirm-dialog` ist jetzt die Oberfläche. |
| `nac:confirm:confirmed` | Der bejahende Zweig wurde genommen. |
| `nac:confirm:cancelled` | Der ablehnende Zweig wurde genommen. Fehlerereignis von `confirm-button`. |
| `nac:confirm:resolved` | Das Tor hat sich geschlossen, über einen der beiden Zweige. Abschluss von `confirm-button`. |
| `nac:action:confirm:requested` | Ein Bestätigungstor hat sich vor einer benannten Aktion geöffnet (Familie der v1.9, vier Segmente). |
| `nac:action:confirm:granted` | Das Tor wurde gewährt. |
| `nac:action:confirm:denied` | Das Tor wurde verweigert. |

<!-- u 660f08bf48ae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drag` -- die vier Ereignisse von `NAC.drag_drop()`**

<!-- u 18fad47cf9bc | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Das Verb ist seit 1.6.2 dokumentiert und seine Ereignisse waren es nicht. Alle vier sprechen von derselben Gebärde und nur die letzten zwei sind endgültig.

<!-- u d2fac91e34be | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:drag:started` | Ein `draggable` wurde aufgehoben. |
| `nac:drag:over` | Der Zeiger ist über einem `drop-target`, das das Ablegen annehmen würde. |
| `nac:drag:dropped` | Das Ablegen ist erfolgt. Endgültig. |
| `nac:drag:cancelled` | Die Gebärde endete ohne Ablegen. Endgültig. |

<!-- u bd99c941e354 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`list` -- das Ereignis von `NAC.reorder()`**

<!-- u dd7a141639d1 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:list:reordered` | Eine `list` hat eine neue Ordnung bekommen. Trägt den Index, der wirklich angewandt wurde, und das ist nicht notwendig der verlangte (Abschnitt 5.1). |

<!-- u 71c592c19a9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Navigation und Fokus**

<!-- u a145550e3a3f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:breadcrumb:navigated` | Einem `breadcrumb-item` wurde gefolgt. Abschluss von `breadcrumb-item`. |
| `nac:focus:moved` | Das Runtime hat den Fokus verschoben (Abschnitt 17). |
| `nac:state:changed` | Ein `data-nac-state`-Wert hat sich an einem adressierbaren Element geändert. |
| `nac:mode:requested` | Ein vom Host definierter Moduswechsel wurde verlangt. |
| `nac:authority:requested` | Ein Schritt mit erhöhter Autorität wurde verlangt (Abschnitt 5.1.7). |
| `nac:authority:granted` | Der Geltungsbereich wurde gewährt. Ein gewährtes `high` erfüllt `medium` und `low`; ein gewährtes `low` erfüllt keinen der beiden höheren. |
| `nac:authority:denied` | Der Geltungsbereich wurde verweigert. |
| `nac:authority:revoked` | Ein früher gewährter Geltungsbereich wurde zurückgezogen. Idempotent: zu widerrufen, was nie gewährt wurde, gibt nichts aus. |
| `nac:authority:expired` | Ein gewährter Geltungsbereich hat seine Zeitgrenze erreicht. Dieses kommt, ohne dass jemand etwas tut, also muss ein Agent, der eine Fähigkeit zwischengespeichert hat, darauf hören. |

<!-- u 695a818312d8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Lebenszyklus des Runtimes selbst**

<!-- u f1475a0bf694 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Namen mit zwei Segmenten, und das ist Absicht: sie sprechen von keinem Element, also gibt es keine Familie, in die sie gehören.

<!-- u 4160e0283fee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:installed` | Das Runtime hat sich auf der Seite installiert. |
| `nac:v2_installed` | Das v2-Erweiterungsmodul hat sich installiert. |
| `nac:registered` | Ein Manifest wurde registriert. |
| `nac:locale_changed` | Die aktive Sprache hat sich geändert (Abschnitt 4.3). |
| `nac:role_registered` | Ein Host hat mit `NAC.register_role()` eine seitenbezogene Rolle deklariert (Abschnitt 1.4). Von diesem Ereignis an löst diese Rolle auf. |
| `nac:completion_event_declared` | Ein Host hat mit `NAC.declare_completion_event()` deklariert, welches Ereignis eine kanonische Rolle bestätigt, die keines hat (Abschnitt 1.4.1). Ab diesem Ereignis wartet `click()` auf dieser Rolle auf das deklarierte. |
| `nac:source_changed` | Die Herkunftsquelle für synthetische Aktionen hat sich geändert (Abschnitt 15.7). |
| `nac:fatal` | Das Runtime hat einen Zustand erreicht, von dem aus es nicht weitermacht. |

<!-- u db0f499ca481 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Auflösungswarnungen -- das Protokoll verrät die Seite**

<!-- u 7b7e083164f8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Diese sind die, die neben einem Konformitätslauf gelesen werden sollten: jede ist das Runtime, das sagt, es habe antworten können, und dass die Antwort auf etwas beruhte, das die Seite korrigieren sollte.

<!-- u 5522a8d4e140 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:duplicate_warn` | Zwei Elemente trugen dieselbe `data-nac-id`; das erste in Dokumentreihenfolge wurde verwendet. |
| `nac:depth_warn` | Die Auflösung hat mehr Verschachtelungsebenen durchquert, als das Protokoll erwartet. |
| `nac:disambiguation_requested` | Ein Name passte auf mehr als ein Element und das Runtime hat sich geweigert zu wählen (Abschnitt 5.4). |
| `nac:autoregister_orphan_warn` | Ein Element hat sich selbst registriert, weil kein Manifest es beansprucht hat. |
| `nac:adopt_failed` | Ein Element konnte nicht in ein Manifest aufgenommen werden. |
| `nac:autoregister_role_underivable` | Für ein Element konnte keine deklarierte Rolle abgeleitet werden, daher wurde keine geschrieben (Abschnitt 1). |
| `nac:i18n_skipped` | Eine Beschriftung wurde nicht übersetzt, weil ihr Katalogeintrag fehlte (Abschnitt 4.3). |
| `nac:virtual_resolver_slow` | Ein Auflöser für eine virtualisierte Oberfläche hat länger gebraucht als sein Budget (Abschnitt 15.12). |

<!-- u 5ae7feeef364 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Shadow DOM**

<!-- u eb81b979b6b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:shadow_blocked` | Die Auflösung hielt an einer geschlossenen Shadow-Wurzel an, die keine Offenlegung angeboten hatte (Abschnitt 5.1.6). |
| `nac:shadow_depth_exceeded` | Die Shadow-Verschachtelung hat die konfigurierte Grenze überschritten. |
| `nac:shadow_protocol_violation` | Eine Shadow-Wurzel hat etwas offengelegt, was das Protokoll nicht erlaubt. |

<!-- u c2c2294dccbe | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Zwischen Rahmen**

<!-- u c7872622fbe0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Sieben Ereignisse für eine einzige Frage: spricht das Dokument in jenem Rahmen dieses Protokoll, und kann man seinen Behauptungen vertrauen (Abschnitt 7).

<!-- u 1c49b1833dc8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Ereignis | Was es bedeutet |
|-------|---------------|
| `nac:iframe_describe_received` | Ein gerahmtes Dokument hat auf eine Beschreibungsanfrage geantwortet. |
| `nac:iframe_handshake_timeout` | Ein gerahmtes Dokument hat nicht rechtzeitig geantwortet. |
| `nac:iframe_version_mismatch` | Ein gerahmtes Dokument führt eine andere Protokollversion aus. |
| `nac:iframe_untrusted` | Eine Nachricht kam von einer Herkunft, die nicht auf der Vertrauensliste steht. |
| `nac:iframe_signature_missing` | Eine gerahmte Behauptung kam ohne Signatur an, wo eine verlangt ist. |
| `nac:iframe_signature_invalid` | Eine gerahmte Behauptung kam mit einer Signatur an, die nicht verifizierte. |
| `nac:iframe_no_secret_at_nac3` | Eine Signatur konnte nicht geprüft werden, weil kein Geheimnis registriert war. |

<!-- u 8c146906a8b5 | 66 7. Provenance | heading -->
## 7. Herkunft

<!-- u cda1f0fe1033 | 67 7.1 isTrusted | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 67 7.1 isTrusted | prose -->
`event.isTrusted` ist `true` bei Klicks, die eine Person ausgelöst hat
(echte Maus, echter Tastendruck, Auslösen durch einen Screenreader),
und `false` bei synthetisierten Klicks (`element.click()`, das
dispatchEvent eines selbst gebauten MouseEvent, Automatisierung).

<!-- u a62b76a788d4 | 67 7.1 isTrusted | prose -->
NAC3 MUSS das über `event.detail.is_trusted` im Erfolgsereignis
sichtbar machen. Hosts, die sicherheitskritische Aktionen ausführen
(Bezahlung, Löschung), DÜRFEN `is_trusted === true` verlangen und
synthetische Klicks abweisen. Die Referenzdemo
`example-v20-full.php` enthält ein Knopfpaar
(`v20_panel.istrusted_real` und `v20_panel.istrusted_fake`), das den
Unterschied zeigt.

<!-- u 99edfdf1816d | 68 7.2 HMAC-signed manifests | heading -->
### 7.2 Mit HMAC unterzeichnete Manifeste

<!-- u eaddcc19c68b | 68 7.2 HMAC-signed manifests | prose -->
Ein Manifest DARF einen `provenance`-Block tragen:

<!-- u a1e273bf09d9 | 68 7.2 HMAC-signed manifests | prose -->
Das Runtime berechnet den erwarteten HMAC über eine stabile
Serialisierung des Manifests (ohne die Unterschrift selbst) und lehnt
Manifeste ab, deren Unterschrift nicht passt. Wird von
mehrmandantenfähigen Installationen genutzt, um zu verhindern, dass ein
Mandant das Manifest eines anderen fälscht.

<!-- u 42eadfcaf1d4 | 69 7.3 Threat model | heading -->
### 7.3 Bedrohungsmodell

<!-- u e7fda825444a | 69 7.3 Threat model | prose -->
Siehe `SECURITY.md` für das vollständige Bedrohungsmodell. Die kurze
Fassung:

<!-- u e1934c89ce6b | 69 7.3 Threat model | prose -->
- NAC3 authentisiert nicht den **Benutzer**. Das ist die Aufgabe
  deiner Authentisierungsschicht.
- NAC3 authentisiert das **Manifest** (HMAC).
- NAC3 unterscheidet echte Klicks von synthetisierten (isTrusted),
  damit ein Host die zweiten bei sensiblen Verben abweisen kann.
- NAC3 schützt nicht vor einem bösartigen Agenten, der mit dem Zugriff
  des Benutzers läuft. So ein Agent kann alles, was der Benutzer kann.

<!-- u 4f92477e8bbc | 70 8. Conformance levels | heading -->
## 8. Konformitätsstufen

<!-- u f5b96249fe7b | 70 8. Conformance levels | prose -->
Eine Stufe schreibt sich **NAC3 Conformance Level 1**, **2** oder
**3**. Der Name einer Stufe ist nicht der Name des Protokolls: ein
Prüfer, ein Bericht oder eine Konformitätsaussage MUSS eine Stufe über
den Bezeichner `nac3-conformance-level-<1|2|3>` nennen, der in
`api/latest/levels.json` veröffentlicht ist, niemals über einen
Anzeigenamen. Abschnitt 8.1 hält die Namen fest, die diese Stufen vor
2.5.0 trugen.

<!-- u d73a01bfbec7 | 70 8. Conformance levels | prose -->
Eine Seite ist auf **NAC3 Conformance Level 1**, wenn:

<!-- u c1930925a457 | 70 8. Conformance levels | prose -->
- Jedes klickbare Widget, das ein Agent bedienen können sollte,
  `data-nac-id` und `data-nac-role` trägt.
- Jedes Element mit `data-nac-role="action"` feuert
  `nac:action:succeeded` nach seiner Wirkung -- **außer wenn diese
  Wirkung eine Navigation ist, die das Dokument entlädt**, wo es kein
  „danach“ gibt: es bleibt niemand, der das Ereignis feuert, und
  niemand, der es hört. Ein solches Element DARF VOR dem Navigieren
  feuern, und genau das erlaubt einem Agenten, auf eine Bestätigung zu
  warten; ein Validator MUSS die, die es nicht tun, als navigierend
  melden und nicht als fehlgeschlagen. (Bis 2.6 trug dieser Punkt keine
  Ausnahme, sodass eine Seite, deren Aktionen einfache `<a href>`-Links
  sind, Stufe 1 überhaupt nicht erreichen konnte -- 31 der 39 Aktionen
  der Startseite dieses Projekts selbst sind solche Links. Der
  Referenz-Validator trennte sie bereits ab und antwortete
  `unverified`; was fehlte, war der Satz. Audit N-38, in 2.7.0
  geschlossen.)
- Die Seite mindestens ein Plugin-Manifest über `NAC.register()`
  registriert.
- `NAC.click(id)` für jede angekündigte id funktioniert.

<!-- u 8fea90259550 | 70 8. Conformance levels | prose -->
Eine Seite ist auf **NAC3 Conformance Level 2**, wenn sie außerdem:

<!-- u 5e795ab46846 | 70 8. Conformance levels | prose -->
- Deklariert ihre Oberfläche EXPLIZIT im Manifest, statt sie aus dem
  DOM ableiten zu lassen, in einer der beiden veröffentlichten Formen:
  `elements[]` mit einem `role` je Eintrag, der kanonischen Form aus
  Abschnitt 4, oder den altgedienten Arrays `tabs[]` / `fields[]` /
  `actions[]`. (Bis 2.6 nannte dieser Punkt nur die drei alten Arrays,
  sodass eine Seite, die so geschrieben ist, wie Abschnitt 4 es
  dokumentiert, Stufe 2 nach ihrem eigenen Wortlaut verfehlte -- auch
  die Startseite dieses Projekts selbst, deren zwei Manifeste
  `elements[]` verwenden. Audit N-37, in 2.7.0 geschlossen.)
- `label_i18n` für jedes dem Benutzer sichtbare Label mit allen 10
  NAC3-Locales bereitstellt.
- Die Brownfield-Primitive von v2.0 umsetzt: Geltungsbereichsbaum,
  flüchtige Erfassung, autoRegister.watch.
- `NAC.validate_global({probe: false})` mit null Befunden der Schwere
  `error` besteht.

<!-- u f9a2abaf6fbe | 70 8. Conformance levels | prose -->
Eine Seite ist auf **NAC3 Conformance Level 3**, wenn sie außerdem:

<!-- u 31ae71ba8c81 | 70 8. Conformance levels | prose -->
- Mit HMAC unterzeichnete Manifeste trägt.
- `isTrusted` bei sicherheitskritischen Verben unterscheidet.
- `NAC.validate_global({probe: true})` mit null Befunden besteht.

<!-- u c76a5cbd0d90 | 70 8. Conformance levels | prose -->
Die Kommandozeile des NPM-Pakets (`npx nac3 validate <url>`) nennt die
höchste Stufe, die eine Seite erreicht. (Das Paket liefert die Binaries
`nac3` und `nac`; beide führen zur gleichen Kommandozeile.)

<!-- u 45c18bc89776 | 71 8.1 Historical level names (v2.5) | heading -->
### 8.1 Historische Namen der Stufen (v2.5)

<!-- u e497f12e1675 | 71 8.1 Historical level names (v2.5) | prose -->
Vor 2.5.0 schrieben sich die drei Stufen `NAC-1`, `NAC-2` und `NAC-3`.
Diese Namen sind einen Bindestrich vom Protokollnamen `NAC3` entfernt,
sodass sich "diese Seite ist NAC-3-konform" nicht von "diese Seite
setzt NAC3 um" unterscheiden ließ, und ein Agent, der eine Stufe nennen
sollte, hatte keine eindeutige Zeichenkette zum Nennen.

<!-- u 4da6a2838062 | 71 8.1 Historical level names (v2.5) | prose -->
Die alten Namen bleiben als historische Aliasse lesbar:
`api/latest/levels.json` veröffentlicht jeden als
`legacy_display_name` neben der Stufe, zu der er gehörte, damit ein
vor 2.5.0 geschriebenes Dokument noch einer Stufe zugeordnet werden
kann. Sie sind NICHT normativ. Neuer Text, Prüferausgaben und
Konformitätsaussagen verwenden die Stufennummer oder den
veröffentlichten Bezeichner.

<!-- u 25cf5f341851 | 72 9. Versioning | heading -->
## 9. Versionierung

<!-- u f434370102cd | 72 9. Versioning | prose -->
NAC3 folgt semver:

<!-- u 21961e924493 | 72 9. Versioning | prose -->
- **Major**-Sprung: brechende Änderung der öffentlichen API oder der
  Übertragungsformate. Anwender müssen Code ändern.
- **Minor**-Sprung: neue Funktionen, rückwärtskompatibel. Alter Code
  arbeitet weiter.
- **Patch**-Sprung: Fehlerkorrekturen, Änderungen nur an der
  Dokumentation.

<!-- u 354961fe88c7 | 72 9. Versioning | prose -->
Abkündigungsregel: eine in Version `X.Y.0` als `@deprecated` markierte
Funktion wird nicht vor `(X+1).0.0` entfernt. Die
Veröffentlichungshinweise dokumentieren jede Entfernung ausdrücklich.

<!-- u 6040a078d2c9 | 72 9. Versioning | prose -->
Die Version des NPM-Pakets spiegelt die Version der Spezifikation:
`@nac3/runtime@X.Y.Z` setzt NAC3 vX.Y um, mit Z Patch-Revisionen
darüber. Das Beispiel ist absichtlich mit Platzhaltern geschrieben:
eine konkrete Version in diesem Satz veraltet mit der nächsten
Veröffentlichung, und dieses Dokument trug `2.1.3` noch lange, nachdem
das Paket weitergezogen war.

<!-- u db4793e191d0 | 73 9.1 Prereleases and dist-tags | heading -->
### 9.1 Vorabversionen und dist-tags

<!-- u c525c183f446 | 73 9.1 Prereleases and dist-tags | prose -->
Eine Version mit einem Vorabanhang (`-alpha.N`, `-beta.N`, `-rc.N`)
ist **keine** veröffentlichte Fassung dieser Spezifikation. Sie
existiert, damit eine Änderung geübt werden kann, bevor sie versprochen
wird.

<!-- u 06f01c7dd1c2 | 73 9.1 Prereleases and dist-tags | prose -->
- **`latest` zeigt immer nur auf eine stabile Version.** Ein
  `npm install @nac3/runtime` ohne Tag MUSS auf eine Version ohne
  Vorabanhang auflösen. Wer anwendet und die Vorgabe installiert,
  bekommt nie versehentlich eine Vorabversion.
- **Vorabversionen werden unter ihrem eigenen dist-tag
  veröffentlicht** (`alpha`, `beta`, `rc`). Das Mitmachen ist
  ausdrücklich: `npm install @nac3/runtime@alpha`.
- **Nichts in einer Vorabversion ist ein Versprechen.** Jede
  Oberfläche, die in einer eingeführt wird, kann sich ändern oder
  verschwinden, bevor die stabile Version kommt, die sie trägt. Die
  Stabilitätsgarantien von Abschnitt 10 und die Garantien zu
  Befundcodes von Abschnitt 12 beginnen bei der stabilen Version.
- **Vorabversionen werden nie zurückgezogen** und nie rückwirkend auf
  `latest` umetikettiert. Die Aufzeichnung dessen, was veröffentlicht
  wurde, bleibt lesbar.

<!-- u 5ff3ab15b820 | 73 9.1 Prereleases and dist-tags | prose -->
Die maßgebliche Version des Referenz-Runtime ist die Konstante
`NAC.version` in `js/nac.js`, und sie wird als Daten veröffentlicht:
`api/latest.json` führt einen getrennten Zeiger `stable` und
`prerelease` (jeder von beiden darf `null` sein), und jedes
veröffentlichte Artefakt trägt sein eigenes Feld `channel`. Ein
Verbraucher, der einen stabilen Vertrag braucht, liest ein Feld und
lehnt ab -- ohne eine Versionszeichenkette zu zerlegen und ohne einem
Tag zu glauben.

<!-- u 5f55983494b3 | 74 10. Validators | heading -->
## 10. Prüfer

<!-- u 2f3408ca1b03 | 75 10.1 Runtime: `NAC.validate_global()` | heading -->
### 10.1 Runtime: `NAC.validate_global()`

<!-- u ace4de89e478 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
Durchläuft das lebende DOM + die registrierten Manifeste und gibt ein
**Objekt aus benannten Gruppen** zurück: eine Gruppe pro Bedingung,
jede ein Array von Befunden. Seit 2.5.0 trägt jeder Befund jeder Gruppe
`code` und `severity`, sodass eine CI-Einbindung auf einen Code sperren
kann, ohne eine Meldung zu zerlegen:

<!-- u b70bb1413747 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
Die Codes, ihre Schwere und was bei jedem zu tun ist, werden
als Daten unter `api/latest/findings.json` im Abschnitt
`global_buckets` veröffentlicht. Befundcodes sind über
Patch-Releases hinweg stabil; neue Codes nur in Minor-Sprüngen, und
ein Code wird nie für eine andere Bedingung wiederverwendet
(Abschnitt 12, Zusage 4). Die letzten vier kamen in 2.7.0 und werden
nur gemeldet, wenn der Validator zum Sondieren aufgefordert wird.

<!-- u 192d0942f2ba | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**`gated` ist kein Befund-Eimer.** Ein Element, das deklariert, was
es öffnet, hält den Vertrag ein und bricht ihn nicht; `gated` bleibt
daher aus `ok`, aus `has_errors` und aus der Schwelle "null Befunde"
der Konformitätsstufe 3 heraus (Abschnitt 8). Gemeldet wird es, weil
ein Agent, der einen Validierungsbericht liest, genau derjenige ist,
der wissen muss, dass eine sichtbare id erst das Öffnen eines Panels
braucht.

<!-- u ffa48b4fd1d1 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Die Option `probe` (2.7.0).** `probe: false` ist der Standard und
ist alles, was 2.5 tat: die registrierten Manifeste mit den im DOM
vorhandenen Ids vergleichen, was ein Vergleich zweier Listen ist.
`probe: true` fragt zusätzlich, ob jedes deklarierte Element BEDIENT
werden kann, und genau diese Frage beantworten die zwei neuen
Gruppen: `ambiguous` -- dieselbe Id an mehr als einem Knoten, sodass
`find()` sie nach Dokumentreihenfolge auflöst und ein Umsortieren des
Markups ändert, was ein Agent tut -- und `unreachable` -- montiert,
aber hinter `aria-hidden="true"`, hinter `inert` oder nicht
dargestellt, also genau das, was `NAC.click()` mit
`NacError('hidden')` abweist. Sondieren liest das DOM und den
berechneten Stil; es klickt nichts an und verändert nichts. Bis 2.6
deklarierte die Referenz-runtime diese Funktion OHNE PARAMETER und
ignorierte `probe` vollständig, sodass die Prüfung für Stufe 3 aus
Abschnitt 8 die Prüfung für Stufe 2 mit strengerer Schwelle war statt
der tieferen Untersuchung, die der Satz nahelegt (Audit N-35, in
2.7.0 geschlossen).

<!-- u ab93934bfc7f | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Versionen vor 2.5.0 hefteten diesen Gruppen keinen Code an**, und
dieser Abschnitt beschrieb ein flaches Array von Befunden, das das
Referenz-Runtime nie zurückgab (Audit N-14, N-34).

<!-- u 656369a32729 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Verhaltensänderung in 2.5.0 (Audit N-33).** Vor 2.5.0 las der
Sammler hinter diesem Prüfer nur die alten Manifestgruppen (`actions`,
`fields`, `tabs`, `kpis`, `charts`, nach `nac_id` geschlüsselt) und
niemals die kanonische Form `elements: [{ id }]` aus Abschnitt 4. Gegen
ein wie dokumentiert geschriebenes Manifest meldete er daher
`total_ids: 0`, führte jedes angegebene Element als Waise, konnte weder
eine Dopplung noch eine nicht eingehängte id noch einen
Konventionsbruch überhaupt melden, und antwortete dennoch `ok: true`.
Ab 2.5.0 werden beide Formen gelesen. Ein Host, der seine CI auf
`has_errors` sperrte, sieht nach dem Aktualisieren vielleicht sein
erstes Scheitern: das ist ein echter Treffer, der immer schon da war,
keine neue Regel.

<!-- u 8cb460800177 | 76 10.2 CLI: `npx nac3 validate <target>` | heading -->
### 10.2 CLI: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Umhüllt `validate_global` plus eine statische Prüfung der
Übereinstimmung von HTML und Manifest. Rückgabewerte:

<!-- u 54affecdb5b9 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
- `0` -- keine Befunde mit Schwere >= der eingestellten Schwelle.
- `1` -- es gibt Befunde.
- `2` -- das Ziel selbst ließ sich nicht laden.

<!-- u 62c5dfe68407 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Nützlich in der CI: `npx nac3 validate ./dist/index.html
--severity=error`. Das Paket stellt die CLI unter zwei Binary-Namen
bereit, `nac3` und `nac`; nimm den, der nicht mit einem anderen
Werkzeug in deinem PATH zusammenstößt.

<!-- u 01fa36c8d26c | 77 11. The system around NAC3 | heading -->
## 11. Das System um NAC3 herum

<!-- u 7ad464281bfd | 77 11. The system around NAC3 | prose -->
NAC3 ist eine Vertragsschicht. Um eine NAC3-konforme Seite in eine
sprachgesteuerte Anwendung zu verwandeln, braucht es außerdem:

<!-- u 10116f319016 | 77 11. The system around NAC3 | prose -->
1. **Eine Quelle für Spracherkennung** (das SpeechRecognition des
   Browsers, die Whisper-API usw).
2. **Einen LLM-Vermittler**, der den Text des Benutzers + die
   Momentaufnahme, die `NAC.describe()` von der Seite liefert, + einen
   i18n-Hinweis nimmt und strukturierte Aktionen ausgibt:
   `[{kind: 'click', nac_id: 'X'}, {kind: 'fill', nac_id: 'Y',
   value: 'Z'}]`. Siehe `guides/LLM_WIRING.md`.
3. **Einen Chat-Client**, der das Gespräch hält und die Aktionen
   verschickt. Die Referenz ist `js/nac-chat-client.js`.
4. **Ein Ziel für Sprachausgabe** für gesprochene Antworten (das
   SpeechSynthesis des Browsers, ElevenLabs usw).

<!-- u 400f6554acb4 | 77 11. The system around NAC3 | prose -->
NAC3 normt nur die Ein- und Ausgabeform von Schritt 2 (die
Momentaufnahme aus `NAC.describe()` + die Form der Aktionen). Die
Schritte 1, 3 und 4 liegen außerhalb der Spezifikation; du setzt
zusammen, was du magst.

<!-- u 8fdddb8efd47 | 78 11.1 A screenless assistant routes through the intermed | heading -->
### 11.1 Ein Assistent ohne Bildschirm geht über den Vermittler (v2.7)

<!-- u a1d3dbe29a30 | 78 11.1 A screenless assistant routes through the intermed | prose -->
Wer ohne Bildschirm anruft -- ein Web-IVR, ein in ein Gerät
eingebauter Assistent, ein Sprachläufer ohne jede geöffnete Seite --
benutzt die gleichen vier Teile. Genau zwei Dinge ändern sich, und
keines davon ist ein neues Primitiv:

<!-- u 53c30ad543d7 | 78 11.1 A screenless assistant routes through the intermed | prose -->
1. **Die Eingabe von Schritt 2 ist das MANIFEST.** Es gibt keine Seite
   zu fotografieren, also ist die Momentaufnahme der Fähigkeiten
   `NAC.describePlugin(slug)` plus der deklarierte Zustand, gelesen mit
   `NAC.read` -- nicht `NAC.describe()`. Die Beschriftungen, die
   Hinweise, die Parameter und die Einheiten von 15.11 sind das, was
   diese Momentaufnahme sprechbar macht, und genau dafür existieren
   sie.
2. **Der Verteiler benutzt `NAC.call` / `read` / `subscribe`**, wo
   eine Seite `click` / `fill` / `tab` benutzt hätte. Das Verb
   ändert sich; der Vertrag nicht.

<!-- u 039f62950e37 | 78 11.1 A screenless assistant routes through the intermed | prose -->
Die AUSGABE von Schritt 2 ändert sich nicht: dieselbe Form einer
strukturierten Absicht. Die Schritte 1 und 4 -- der Erkenner und der
Synthesizer -- bleiben außerhalb dieser Spezifikation, und dieser
Abschnitt holt sie nicht hinein.

<!-- u 2c54f0c053b4 | 78 11.1 A screenless assistant routes through the intermed | prose -->
Die Anwendung auf der anderen Seite muss im bildschirmlosen Profil
(Abschnitt 19) sein, damit der Aufruf überhaupt prüfbar ist: ohne
Dokument und ohne Ereigniskanal gibt es niemanden, der die
Herkunftszeile empfängt, und 19.4 verweigert, statt unbeobachtet zu
handeln.

<!-- u 6e0906f8770c | 78 11.1 A screenless assistant routes through the intermed | prose -->
Referenz: `demos/v27-headless-voice/voice-broker.mjs`, dessen Kopf
sagt, welches der vier Teile eine Installation ersetzt und welches sie
behält. Die Eigentümerentscheidung D-26 (2026-11-25) hat diese Tür
aufgeschrieben; sie existierte vorher, undokumentiert.

<!-- u 9bd0d10006ac | 79 12. Stability guarantees | heading -->
## 12. Stabilitätsgarantien

<!-- u d448e3d3251d | 79 12. Stability guarantees | prose -->
Was diese Spezifikation verspricht:

<!-- u 299877632664 | 79 12. Stability guarantees | prose -->
1. Die Menge der kanonischen Rollen aus Abschnitt 1 wird nicht
   schrumpfen. In Minor-Versionen DÜRFEN neue Rollen hinzukommen.
2. Die Ereignisfamilie aus Abschnitt 6 wird nicht umbenannt. In
   Minor-Versionen DÜRFEN neue Ereignisse hinzukommen.
3. Die Verben von `NAC.click`, `NAC.fill` usw. werden in
   Minor-Versionen ihre Form nicht ändern. Neue optionale Felder in
   `opts` DÜRFEN auftauchen.
4. Die Befundcodes von `validate_global` werden über Minor-Versionen
   hinweg nicht für andere Bedingungen wiederverwendet. Seit 2.5.0
   trägt jede Gruppe dieses Prüfers einen Code, und alle werden mit
   ihrer Schwere unter `api/latest/findings.json` veröffentlicht:
   vergleiche zwei veröffentlichte Versionen, und ein
   wiederverwendeter Code ist sichtbar, ohne eine einzige Quelle zu
   lesen.

<!-- u 7401ca7e951e | 79 12. Stability guarantees | prose -->
Was diese Spezifikation NICHT verspricht:

<!-- u 0f44826d96f1 | 79 12. Stability guarantees | prose -->
1. Den genauen Wortlaut der Fehlermeldungen (das sind Zeichenketten aus
   dem i18n-Katalog; Übersetzungen können sich verschieben).
2. Die DOM-Strategie zum Finden der Elemente (`querySelector` heute;
   später vielleicht ein schnellerer Index).
3. Den inneren Aufbau des Manifest-Zwischenspeichers. Behandle
   Manifeste host-seitig als nur schreibbar und agentenseitig als nur
   lesbar.

<!-- u a6934dd2b815 | 80 13. Open questions | heading -->
## 13. Offene Fragen

<!-- u f9ce60b69c5c | 80 13. Open questions | prose -->
Sie werden **hier** geführt, in diesem Abschnitt. Eine frühere Fassung
nannte dies "Offene Fragen (getrennt geführt)" und sagte nie, wo dieses
"getrennt" lag; es gab kein anderes Verzeichnis. Eine Frage, die zu
einer Entscheidung kommt, verlässt die Tabelle unten und zieht in den
Abschnitt, den sie betrifft. Eine Frage, die zu einem konkreten
Vorschlag wird, bekommt einen RFC, und die sind in
[`rfcs/README.md`](rfcs/README.md) verzeichnet, mit dem Verfahren in
[`CONTRIBUTING.md`](CONTRIBUTING.md).

<!-- u dcb4765e57ff | 80 13. Open questions | prose -->
Jede Zeile trägt die Version, in der sie zuletzt bewertet wurde, damit
Lesende eine lebende Frage von einer aufgegebenen unterscheiden können.
**Keine Zeile trägt eine Zielversion**: ein datiertes Versprechen, das
sein Datum überschreitet, ist schlimmer als ein undatiertes -- das ist
der Fehler, den Abschnitt 5 bei `payload_schema` machte.

<!-- u 7ba7f85b6358 | 80 13. Open questions | prose -->
| Frage | Stand | Letzte Bewertung | Wie es steht |
|----------|-------|---------------|-----------------|
| Sollte `data-nac-role="navigation"` jemals auf einen Tab auflösen? | **ENTSCHIEDEN: nein** | v2.5 | In 2.2.0 entschieden und seither durchgesetzt: eine id mit Präfix `tab.` und der Rolle `navigation` löst `tab_id_manifest_role_drift` aus, und mit `STRICT_VALIDATION` (Vorgabe `true` seit 2.3.0) wirft `NAC.register`. `tab_by_label` löst Tabs nur aus `m.tabs[]` und `elements[role=='tab']` auf. `navigation` ist ein Orientierungsbereich, niemals ein umschaltbares Panel. Siehe die Abschnitte 1 und 10. |
| Sollte `NAC.click()` relative ids annehmen (zum Beispiel `'./save'`)? | **OFFEN, nicht umgesetzt** | v2.5 | Der Auflöser passt `data-nac-id` genau ab und grenzt nach Plugin ein: dem aktiven, oder dem aus `opts.plugin`. Diese Eingrenzung deckt den Fall, nach dem die Frage fragte, schon ab (`NAC.click('save', {plugin:'invoice'})`), also ist der Druck für eine relative Schreibweise gering, und es läuft nichts. Sie zu entscheiden hieße, Abschnitt 2 eine Pfadgrammatik hinzuzufügen -- dort, wo ids für das Runtime ausdrücklich undurchsichtig sind. |
| Sollten Manifeste Vererbung / Erweiterung über Plugins hinweg unterstützen (ein Basismanifest, das ein Mandant erweitert)? | **OFFEN, Kandidat für die nächste Major** | v2.5 | Nicht umgesetzt. **Nicht mit Abschnitt 15 zu verwechseln**, dem "Vertrag zur Plugin-Erweiterung": der ist in v2.5 erschienen und ist ein Mechanismus zum Weiterleiten an ein Backend (`registerPlugin` / `call` / `read` / `subscribe`), keine Manifestvererbung. Die Frage hier geht darum, dass ein Manifest von einem anderen abgeleitet wird, was die Eindeutigkeitsregeln für ids aus Abschnitt 2 berührt -- und deshalb für eine Major zurückgehalten wird. |
| Sollte die Erzwingung von `payload_schema` formalisiert und eingeschaltet werden? | **ENTSCHIEDEN: nein -- sie bleibt informativ** | v2.7.0 | Entschieden in 2.7.0 (D-15), nach drei Releases als offen und ohne Datum. Drei Gründe, nach Gewicht. (1) Ein Agent kann einen Host, der validiert, nicht von einem unterscheiden, der es nicht tut; ein Schema, das MANCHE runtimes erzwingen, ist deshalb schlechter als eines, das keine erzwingt: der Agent muss in beiden Fällen vor dem Senden validieren, was Abschnitt 5 ihm bereits sagt. (2) Die Erzwingung einzuschalten würde jedes Manifest im Feld beim Update zu einem Ablehnungskandidaten machen: das Feld wurde seit 2.3 angenommen und nie geprüft, also musste niemandes Schema jemals richtig sein. (3) Die Grammatik ist gerade deshalb eine Teilmenge in JSON-Schema-Form, damit eine runtime keinen Validator mitbringen muss; sie zu formalisieren macht das zunichte. Ein Host, der die Nutzlast validieren will, tut es in seinem Listener für `nac:action:requested`, wo er zusätzlich den Anwendungskontext hat, den das Schema nicht hat. |
| Sollten die Befunde von `validate_global()` einen Code aus dem veröffentlichten Katalog tragen? | **ENTSCHIEDEN: ja, in 2.5.0 erschienen** | v2.5 | Jeder Posten jeder Gruppe trägt `code` + `severity`, sodass Versprechen 4 aus Abschnitt 12 jetzt eine echte Menge abdeckt statt einer leeren. Die fünf Codes sind unter `global_buckets` in `api/latest/findings.json` veröffentlicht, und der Generator LIEST sie aus einem Prüffall, der jede Gruppe provoziert, statt sie von Hand zu schreiben: die vorige Fassung schrieb `code: null` für eine Gruppe, die seit 2.5.0 einen Code trug, und veröffentlichte beide Behauptungen in derselben Datei. Diesen Prüffall zu bauen ist auch das, was Audit N-33 gefunden hat: der Prüfer konnte ein in der kanonischen Form geschriebenes Manifest nicht sehen. Siehe 10.1. |

<!-- u 1ba12333695c | 81 13.5 Governance | heading -->
## 13.5 Steuerung

<!-- u 091136995f4a | 81 13.5 Governance | prose -->
NAC3 wird derzeit von Yujin betreut. Die Spezifikation, die
Dokumentation und das Referenz-Runtime werden alle unter Apache-2.0
veröffentlicht. (Das Runtime war in der Zeit der zwei Repositorien vor
2.5 als MIT ausgewiesen; es wurde bei der Zusammenlegung am 2026-05-23
über alle NAC3-Artefakte hinweg auf Apache-2.0 vereinheitlicht. Siehe
`LICENSE` und `runtime/LICENSE`.) Yujin verpflichtet sich, NAC3 an eine
neutrale Stiftung zu übergeben (eine W3C Community Group, die Linux
Foundation oder ein gleichwertiges Branchengremium), sobald die
Verbreitung eine neutrale Steuerung rechtfertigt. Bis dahin folgen
Änderungen der Spezifikation dem RFC-Verfahren, das in
`CONTRIBUTING.md` dokumentiert ist, mit einer öffentlichen
Kommentarfrist von mindestens 14 Tagen für jede Änderung, welche die
öffentliche API oder die Übertragungsformate betrifft.

<!-- u fd9fc738b52c | 81 13.5 Governance | prose -->
Für Anwender: die einheitliche Lizenzierung unter Apache-2.0
garantiert, dass Spezifikation und Runtime jede Änderung der
Gesellschaftsform von Yujin überdauern. Du kannst beides forken,
beides betreiben und beides ausliefern, heute und nachdem wir nicht
mehr da sind. Dieses Dokument hält die Verpflichtung fest, damit der
Weg zu diesem Überdauern ausdrücklich ist und nicht bloß
unterstellt.

<!-- u 4d62e1227df1 | 82 14. Reference implementation | heading -->
## 14. Referenzimplementierung

<!-- u 52d4fad55b7e | 82 14. Reference implementation | prose -->
Die kanonische Implementierung ist das Referenz-Runtime, das als
NPM-Paket `@nac3/runtime` verteilt wird. Die normative Quelle der
Version ist die eigene Konstante `NAC.version` des Runtime,
veröffentlicht als Daten unter `api/latest.json` (siehe Abschnitt
9.1). Dieser Abschnitt nennt absichtlich keine Versionsnummer erneut:
er trug `2.5.0-alpha.5`, als das Paket schon weitergezogen war, und das
ist dieselbe Art von Mangel wie die veralteten Beispiele, die aus den
Abschnitten 5 und 9 entfernt wurden. Er liefert:

<!-- u 65f8174ff33b | 82 14. Reference implementation | prose -->
- `js/nac.js` -- das Kern-Runtime: die öffentliche imperative +
  Introspektions-API aus Abschnitt 5 (click/fill/select/tab,
  click_by_verb/tab_by_label, invoke/utter, edit_field,
  setCapabilities, syncPlugin, request_authority/confirm_action,
  registerPlugin/call/read/subscribe, narrate/context/tree,
  expect/diff, describe, validate_global, ...). Veröffentlicht als
  Einstieg `main`/`module`/`browser` des Pakets (`dist/nac.mjs`).
- `js/nac-v2-extensions.js` -- die Brownfield- +
  Datentabellen-Primitive, die sich nach dem Laden des Kerns an
  dasselbe `window.NAC` hängen: Geltungsbereichsbaum, autoRegister,
  flüchtige Erfassung, HMAC, isTrusted-Bezeugung, i18n-Katalog
  (`t`/`locale`) und die ganze Familie `registerDataTable` / `dt_*`
  der Datentabellen (Abschnitt 5.3). Veröffentlicht als
  `@nac3/runtime/extensions` (`dist/nac-v2-extensions.mjs`). Das
  Kern-Runtime trägt die `dt_*`-Oberfläche NICHT; lade dieses Modul,
  um sie zu bekommen.
- `js/nac-chat-client.js` -- ein Referenz-Chat-Client, der Sprache +
  LLM + Verteiler verbindet. Veröffentlicht als
  `@nac3/runtime/chat-client`.

<!-- u 3267a25cd9bb | 82 14. Reference implementation | prose -->
Das Paket stellt außerdem eine CLI unter den Binary-Namen `nac3` und
`nac` bereit (`dist/cli.js`, Abschnitt 10.2).

<!-- u ada8333c036b | 82 14. Reference implementation | prose -->
Andere Implementierungen sind willkommen (Python für native
Automatisierungsausführer, Rust für eingebettete Agenten usw). Die
Autorität ist die Spezifikation, nicht der JS-Code.

<!-- u 7f5696ea67d1 | 83 15. Plugin extension contract -- canvas + API surfaces  | heading -->
## 15. Plugin-Erweiterungsvertrag -- Canvas- und API-Oberflächen (v2.5, erweitert in v2.6 und v2.7)

<!-- u 7d116da9b14a | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Die Abschnitte 1-14 setzen voraus, dass die für den Agenten relevante
Oberfläche das **DOM** ist. Jedes adressierbare Element hat ein
Attribut `data-nac-id`, jedes Verb löst über `el.click()` aus, jedes
Lesen von Zustand kommt aus `el.getAttribute(...)`. Das funktioniert
für Anwendungen, deren Rahmen UND Inhalt in DOM-Knoten leben.

<!-- u 0551bce3d392 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Es funktioniert nicht für Anwendungen, bei denen ein Teil der
Oberfläche ein **Canvas** ist (LibreOffice / Collabora Online, Figma,
Excalidraw, Miro, jeder selbstgebaute WebGL-Editor). Der Rahmen kann
DOM bleiben (Werkzeugleisten, Dialoge), aber die Befehle müssen oft
über die eigene öffentliche API der Anwendung laufen (postMessage,
Plugin-SDK, Skriptbrücke), und der Zustand ist aus dem DOM
möglicherweise überhaupt nicht lesbar.

<!-- u 72264fb0f469 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
v2.5 fügt einen kleinen Satz Primitive hinzu, mit denen ein
NAC3-Plugin seinen eigenen Weiterleitungsvertrag zu solchen Oberflächen
angeben kann. Das Runtime bleibt gegenüber jeder bestimmten Anwendung
agnostisch -- es lernt nur dadurch, mit einer zu sprechen, dass es das
Manifest des Plugins liest.

<!-- u a0c38306ba57 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Die v2.6 fügt keinen neuen Weg hinzu, eine Anwendung zu ERREICHEN: die
Backends aus 15.4 decken die vorhandenen bereits ab. Was sie hinzufügt,
ist die Hälfte, die fehlte, damit ein Plugin in einem eigenen Repository
leben kann -- wie ein Agent ein Plugin FINDET, das er nicht registriert
hat (15.10), und VERSTEHT, was dessen Verben entgegennehmen (15.11),
eine echte Ereignisquelle, die nicht postMessage ist
(`emitter-listen`, 15.4), die zwei Reichweiten, die `sdk-call` fehlten
(ein API-Objekt außerhalb von `window` und positionsgebundene
Argumente), eine Regel des geschlossenen Scheiterns für einen
Beobachter, der nichts zu beobachten hat, und ein deklarierter
Code-Raum für die eigenen Fehler eines Plugins (15.9). Ein Manifest, das
gegen die v2.5 geschrieben wurde, braucht keine Änderungen.

<!-- u eb9b5da3f8a1 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Auch die v2.7 fügt kein Primitiv und kein Manifestfeld hinzu. Was sie
hinzufügt, ist 15.12: WELCHE Oberfläche durch welche der drei Türen
kommt, und warum -- damit ein Anwender, der mit einer virtualisierten
Tabelle, einer Karte, einem Player, einem eingebetteten PDF oder einer
3D-Szene ankommt, seinen eigenen Fall benannt findet, statt ihn aus dem
Schweigen zu erschließen. Nichts von dem, was ein v2.5- oder
v2.6-Manifest tut, ändert sich.

<!-- u 6d9a90384f28 | 84 15.1 Why a new primitive set | heading -->
### 15.1 Warum ein neuer Satz Primitive

<!-- u a7e9cf90c978 | 84 15.1 Why a new primitive set | prose -->
Das `NAC.click(id)`, das nur das DOM kennt, kann nicht:

<!-- u 38b34f7795c3 | 84 15.1 Why a new primitive set | prose -->
- Ein postMessage `Send_UNO_Command` an ein abgeschottetes
  Collabora-iframe senden.
- `figma.currentPage.selection = [...]` innerhalb der Plugin-Sandbox
  von Figma aufrufen.
- `excalidrawAPI.setElements(...)` auf einer React-ref aufrufen.
- Lesen, ob Fett auf der aktuellen Auswahl in Collabora aktiv ist (die
  Werkzeugleiste spiegelt es; das Canvas verbirgt es).

<!-- u 7495e48dfe8c | 84 15.1 Why a new primitive set | prose -->
Die Lösung ist **nicht**, `NAC.click` um Heuristiken zur Erkennung des
Backends zu erweitern. Die Lösung ist, ein ausdrückliches, agnostisches
Verb hinzuzufügen, das einen Plugin-Slug und einen Verbpfad nimmt und
das Manifest des Plugins angeben lässt, wie dieses Verb weitergeleitet
wird.

<!-- u d450f22a1934 | 85 15.2 The primitives | heading -->
### 15.2 Die Primitiven

<!-- u 2eeaa810cab5 | 85 15.2 The primitives | prose -->
- `registerPlugin(slug, manifest)` registriert ein v2.5-Plugin. Ein
  bestimmter `slug` DARF sowohl im DOM-Manifestverzeichnis (Abschnitt
  5) als auch im v2.5-Erweiterungsverzeichnis auftauchen; die beiden
  bestehen nebeneinander. v2.5-Aufrufe lösen nur über das
  v2.5-Verzeichnis auf.
- `call` ruft ein angegebenes Verb auf. Die Weiterleitung wählt das
  Manifest, nicht der Agent. Es löst mit dem auf, was das Backend
  zurückgegeben hat (oft `undefined` / `{ok: true}`); es lehnt mit
  `NacError` ab, wenn das Verb unbekannt ist, das Backend scheitert
  oder die Form der Antwort ungültig ist.
- `read` gibt einen angegebenen Zustandswert zurück. Das Runtime
  durchläuft die Rückfallkette des Zustands in der angegebenen
  Reihenfolge und gibt die erste Quelle zurück, die auflöst; es lehnt
  nur ab, wenn jede Quelle der Kette gescheitert ist.
- `subscribe` hängt einen Zuhörer an ein angegebenes Ereignis. Es gibt
  eine Kennung zurück, die der Aufrufer zum Aufräumen an
  `unsubscribe` übergibt. Ereignisse DÜRFEN von einer echten
  vorgelagerten Ereignisquelle gestützt oder über Abfrage /
  MutationObserver synthetisiert sein -- das Manifest gibt an, welches
  von beiden.

<!-- u 7772ddc10dc0 | 85 15.2 The primitives | prose -->
- `plugins()` liefert einen Deskriptor für jedes registrierte
  v2.5-Plugin, nach Slug sortiert; `describePlugin(slug)` liefert
  einen. Beide sind nur lesend: der Deskriptor ist eine KOPIE, sodass
  ein Aufrufer über ihn nicht an die lebende Registry herankommt
  (Abschn. 15.10).
- `registerApiHandle(name, obj)` veröffentlicht ein API-Objekt unter
  einem Namen, auf den ein Manifest mit `handle` verweisen kann. Das
  Objekt selbst gelangt nie in das Manifest -- Manifeste bleiben reines
  JSON.

<!-- u 067147ad40b2 | 85 15.2 The primitives | prose -->
- `profile(slug)` beantwortet, ob ein registriertes Plugin überhaupt
  ein Dokument braucht, GEMESSEN an seinen Bindungen und nicht an dem,
  was es behauptet hat (Abschn. 19.1). `setEventSink(fn)` installiert
  den einen Kanal, der nicht das DOM ist, sodass die Familie
  `nac:plugin:*` dort überlebt, wo kein Dokument existiert;
  `provenanceStatus()` berichtet, welche Kanäle leben, und zählt jede
  Zeile, die bei keinem angekommen ist (Abschn. 19.4). Alle vier sind
  SYNCHRON: sie lesen oder schreiben lokalen Zustand und erreichen
  keine Oberfläche.

<!-- u 044a0193b3ae | 85 15.2 The primitives | prose -->
`call` und `read` erreichen eine Oberfläche und sind daher asynchron
(sie geben eine Promise zurück). `subscribe` ist **synchron**: es prüft
das Plugin, den Ereignispfad und das Backend, hängt den Listener ein
und gibt den Handle zurück, alles vor der Rückkehr -- es signalisiert
das Scheitern also durch WERFEN eines `NacError`, nicht durch
Ablehnen. `unsubscribe`, `plugins`, `describePlugin` und die
Handle-Registrierung berühren nur lokalen Zustand und sind ebenfalls
synchron; `unsubscribe` ist zudem idempotent.

<!-- u 252dad493731 | 85 15.2 The primitives | prose -->
Dass `subscribe` synchron ist, lohnt es offen zu sagen, denn dieses
Dokument sagte bis v2.7 das Gegenteil, während die Signatur drei
Absätze darüber die Wahrheit erklärte. Ein Konsument, der der Prosa
glaubte, würde `await NAC.subscribe(...)` schreiben ---was
funktioniert, denn auf etwas zu warten, das keine Promise ist, ist
kostenlos--- und es dann mit `.catch()` absichern, was nicht
funktioniert: die Ausnahme entkommt unabgefangen und die Seite verliert
genau den Fehler, den dieses Protokoll ihr zu benennen die Mühe
gemacht hat.

<!-- u 3a61a03890f1 | 86 15.3 Plugin manifest shape | heading -->
### 15.3 Form des Plugin-Manifests

<!-- u 5420f520d0d4 | 86 15.3 Plugin manifest shape | prose -->
Manifeste sind reines JSON (keine JS-Callbacks). Forge, Sumi und jedes
künftige Werkzeug erzeugen sie als Daten; das Runtime deutet die
Backend-Namen aus einem festen Wortschatz.

<!-- u c81d6471a0ab | 86 15.3 Plugin manifest shape | prose -->
Verben und Ereignisse haben **genau eine** Bindung. Zustand hat ein
**geordnetes Array** von Bindungen: das Runtime durchläuft die Kette in
der Reihenfolge und gibt die erste Quelle zurück, die erfolgreich
aufgelöst hat.

<!-- u 1d9c40764bd2 | 86 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) ist ebenfalls optional, und es zu deklarieren ist
der EINZIGE Weg in das Profil von Abschnitt 19 -- es wird niemals
erschlossen. Wenn es deklariert ist, wird jede Bindung zum
Registrierungszeitpunkt gegen das Profil geprüft (19.1); wenn es fehlt,
verhält sich das Manifest genau wie in 2.5 und 2.6.

<!-- u 7144328b4a20 | 86 15.3 Plugin manifest shape | prose -->
Jedes mit `v2.6` markierte Feld ist OPTIONAL: ein gegen die v2.5
geschriebenes Manifest bleibt ohne Änderungen gültig. Nicht optional
ist, wohlgeformt zu sein, WENN es deklariert wird -- ein `label`, das
keine Zeichenkette ist, oder ein `params`-Eintrag eines Typs außerhalb
des obigen Vokabulars wird zur Registrierungszeit mit `invalid`
zurückgewiesen (Abschn. 15.11).

<!-- u 673180462720 | 87 15.4 Backend vocabulary | heading -->
### 15.4 Backend-Wortschatz

<!-- u 0adb57d301bd | 87 15.4 Backend vocabulary | prose -->
| Art | Verwendet für | Pflichtfelder |
|------|----------|-----------------|
| `postmessage` | Verb: eine Nachricht per `postMessage` an ein iframe schicken. | `target` (CSS-Selektor des iframe, an das geschickt wird), `message` (die MessageId-Zeichenkette), `values` (Objektliteral, mit den Argumenten gefüllt), `values_from_args` (optionales Array von Argumentschlüsseln, die unverändert weitergegeben werden) |
| `postmessage-listen` | Ereignis: auf eine bestimmte eingehende `MessageId` an `window.message` hören. | `source` (CSS-Selektor des iframe, nach dem der Ursprung gefiltert wird; fehlt er, wird jeder Ursprung angenommen), `message` (die abzugleichende MessageId), `extract` (die Auslese-DSL auf den Nachrichtendaten) |
| `sdk-call` | Verb oder Zustand: eine auf `window` oder auf einem registrierten API-Handle bereitgestellte JS-Funktion / -Eigenschaft aufrufen oder lesen (ein Figma-Plugin, die Excalidraw-API, eine Karteninstanz). | `path` (gepunkteter Pfad, z. B. `figma.currentPage.selection`), `mode` (`assign`, um den Pfad auf den Wert der Argumente zu setzen, `invoke`, um ihn als Funktion aufzurufen, `read`, um den Wert am Pfad zurückzugeben) und ab v2.6: `handle` (optional -- der Name eines mit `NAC.registerApiHandle` registrierten Objekts; der `path` wird gegen JENES Objekt statt gegen das globale abgelaufen, und so wird eine API erreicht, die nie auf `window` landet), `args_order` (optional -- ein Array von Argumentnamen, das die POSITIONSGEBUNDENE Argumentliste ausbuchstabiert, sodass eine Signatur wie `map.setView(center, zoom)` ausdrückbar wird; ohne es reist das Argumentobjekt als ein einziges Argument, was jedes Manifest der v2.5 tut) |
| `script-bridge` | Verb oder Zustand: die Skriptbrücke einer Anwendung aufrufen (das `CallPythonScript` von Collabora, die UNO-Brücke von LibreOffice, Google Apps Script). | `bridge` (eine backend-eigene Kennung wie `collabora.python`), `script` (Kennung des Skripts), `function` (Name der auszuführenden Funktion), `args` (Objektliteral, mit den Aufrufargumenten gefüllt), `response_match` (bei Zustand: die MessageId der Antwort, auf die gewartet wird), `timeout_ms` (optional, Vorgabe 5000) |
| `dom-mirror` | Zustand: aus einem DOM-Element lesen, dessen Attribut / Klasse / Text einen canvas-internen Zustand spiegelt (zum Beispiel ein Werkzeugleistenknopf, der hervorgehoben ist, wenn seine Formatierung auf der aktuellen Auswahl aktiv ist). | `selector` (abzufragender CSS-Selektor), `extract` (die Auslese-DSL, siehe 15.5) |
| `same-origin-window` | Zustand: aus `iframe.contentWindow.<path>` lesen, wenn das iframe gleichen Ursprungs ist. Das Runtime erkennt fremden Ursprung und fällt weiter. | `target` (CSS-Selektor des iframe), `path` (gepunkteter Pfad in `contentWindow`) |
| `synthetic-mutation` | Ereignis: ein Ereignis synthetisieren, indem DOM-Mutationen an einer oder mehreren Zustandsquellen beobachtet werden und neu ausgesendet wird, wenn sich der beobachtete Wert ändert. | `observe` (Array von Zustandspfaden, die zu überwachen sind; das Runtime ruft `read` auf jedem auf und vergleicht sie über Mutationen hinweg), `throttle_ms` (optional, Vorgabe 100), `root` (optional, v2.6 -- ein CSS-Selektor für einen Container, der statt der Spiegelknoten selbst beobachtet wird; siehe die Regel des geschlossenen Scheiterns weiter unten) |
| `synthetic-poll` | Ereignis: ein Ereignis synthetisieren, indem Zustandsquellen abgefragt werden. | `observe` (Array von Zustandspfaden), `interval_ms` (Vorgabe 250) |
| `emitter-listen` | Ereignis (v2.6): auf eine ECHTE Ereignisquelle hören, die nicht postMessage ist -- einen von einer Bibliothek bereitgestellten JS-Ereignisemitter (`map.on('moveend')`, `video.addEventListener('timeupdate')`, das `pagechanging` von pdf.js, das `onresult` einer Spracherkennung). | `event` (erforderlich -- der Ereignisname der Bibliothek), `handle` (optional -- ein registriertes API-Handle, auf dem gehört wird), `path` (optional -- gepunkteter Pfad zum Emitter; gegen das Handle aufgelöst, wenn eines deklariert ist, sonst gegen das globale Objekt; weggelassen bedeutet, dass das Handle selbst der Emitter ist), `method` / `off_method` (optional -- die Namen der An- und Abmeldemethoden; werden sie weggelassen, erkennt das Runtime `on`/`off`, `addEventListener`/`removeEventListener` oder `addListener`/`removeListener`, in dieser Reihenfolge), `extract` (optionale Extraktor-DSL über die Nutzlast, die die Bibliothek dem Zuhörer übergibt), `observe` (optionales Array von Zustandspfaden: statt der rohen Nutzlast liest das Runtime jene Zustände zum Ereigniszeitpunkt neu und der Callback erhält diese Momentaufnahme -- die nützliche Form für eine kontinuierliche Oberfläche, bei der das Ereignis sagt "es hat sich bewegt" und der Zustand sagt, wohin) |

<!-- u c1e508051c97 | 87 15.4 Backend vocabulary | prose -->
Jedes Backend MUSS vom Runtime als eigenständiger Verteiler umgesetzt
werden (`dispatch(binding, args, context) -> Promise<value>`). Eine
neue Backend-Art in die Spezifikation aufzunehmen erfordert einen
Sprung der Spezifikationsversion; Runtimes, die unbekannte Backends
übergehen, MÜSSEN Manifeste ablehnen, die sie angeben (kein stilles
Überspringen).
`emitter-listen` ist der Grund, warum dieses Dokument 2.6 ist und nicht
2.5.3.

<!-- u 0c57ed7d9d5d | 87 15.4 Backend vocabulary | prose -->
**Fail-closed-Regel für einen Beobachter, der nichts zu beobachten
hat (v2.6).** `synthetic-mutation` löst jeden beobachteten
Zustandspfad auf das DOM-Element auf, das seine primäre
`dom-mirror`-Bindung auswählt. Wenn ein Selektor auf kein Element
passt, MUSS `subscribe` mit `backend_target_missing` verweigern
---durch Werfen, denn es ist synchron (15.2)--- und dabei die
Zustandspfade und Selektoren nennen, die nicht aufgelöst haben. Es
DARF KEINEN Handle zurückgeben: eine Subskription, die nichts
beobachtet, löst erfolgreich auf und feuert dann nie, und das ist genau
der stille Schaden, den dieses Protokoll beseitigen soll ---und bis
2.5.2 war es das, was das Referenz-Runtime tat.

<!-- u dd34fa1bbdf2 | 87 15.4 Backend vocabulary | prose -->
Ein Manifest, dessen beobachteter Knoten legitim kommt und geht -- die
Zeile eines virtualisierten Rasters, die nur existiert, solange sie in
den sichtbaren Bereich gescrollt ist -- deklariert `root`: einen
Container, der den Knoten ÜBERLEBT. Das Runtime beobachtet dann diesen
Container mit `subtree: true` und löst die Selektoren bei jeder
Mutation neu auf, sodass ein Abonnement, das aufgenommen wurde, während
der Knoten fehlte, feuert, wenn der Knoten eingehängt wird. `root`
selbst muss auflösen, aus demselben Grund. Wenn ein Abonnement ohne
etwas Lesbares beginnt und der beobachtete Zustand später lesbar wird,
ist dieser Übergang selbst eine Aussendung: der Weg von unbekannt zu
bekannt ist die Änderung, auf die der Aufrufer wartet. Solange ein
beobachteter Zustand unlesbar ist, wird kein Ereignis ausgesendet; ein
Manifest, für das die ABWESENHEIT bedeutsam ist, deklariert sie daher
als Daten -- einen `present`-Extraktor oder eine Ersatzbindung in der
Kette.

<!-- u 269f89fd3507 | 88 15.5 Extractor mini-DSL | heading -->
### 15.5 Mini-DSL zum Auslesen

<!-- u d4919abaffe4 | 88 15.5 Extractor mini-DSL | prose -->
Die Zustands-Backends und das Ereignis-Backend `postmessage-listen`
müssen oft ein Feld aus einem größeren Objekt herausgreifen. Das
Runtime bringt eine winzige deklarative DSL mit, damit Manifeste
reines JSON bleiben:

<!-- u edfb3ecdcba7 | 88 15.5 Extractor mini-DSL | prose -->
| Schreibweise | Bedeutung | Beispiel Eingabe -> Ausgabe |
|--------|---------|-------------------------|
| `field.path.to.value` | Durchlauf eines gepunkteten Pfads. | `{a:{b:1}}` mit `a.b` -> `1` |
| `attribute:NAME` | Nur DOM: `el.getAttribute(NAME)` lesen. | `<i data-x="hi">` mit `attribute:data-x` -> `'hi'` |
| `text` | Nur DOM: `el.textContent` lesen. | `<span>hi</span>` mit `text` -> `'hi'` |
| `classList.contains:CLASS` | Nur DOM: `el.classList.contains(CLASS)` -> boolesch. | `<button class="active">` mit `classList.contains:active` -> `true` |
| `value` | Nur DOM: `el.value` lesen. | `<input value="x">` mit `value` -> `'x'` |
| `present` | Nur DOM: gibt `true` zurück, wenn der Selektor ein Element aufgelöst hat, sonst `false`. | Selektor hat gepasst -> `true` |

<!-- u c21d2cceb93f | 88 15.5 Extractor mini-DSL | prose -->
In v2.5 wird Verkettung nicht unterstützt; ein Ausleser ist genau eine
der Zeilen oben. Ein Manifest, das eine komplexe Umformung braucht,
gibt stattdessen ein `script-bridge` an.

<!-- u 8eaa22faba63 | 89 15.6 Fallback chain semantics for `state` | heading -->
### 15.6 Semantik der Rückfallkette für `state`

<!-- u c1e30df97123 | 89 15.6 Fallback chain semantics for `state` | prose -->
`state[path]` ist ein Array von Bindungen. `NAC.read(plugin, path)`
durchläuft das Array in der Reihenfolge. Für jede Bindung:

<!-- u 9b9d10966d70 | 89 15.6 Fallback chain semantics for `state` | prose -->
1. Das Runtime ruft den Verteiler des Backends auf.
2. Löst der Verteiler mit einem Wert auf (einschließlich `false`, `0`
   und der leeren Zeichenkette, aber NICHT `undefined`), gibt `read`
   diesen Wert zurück.
3. Lehnt der Verteiler ab oder löst er mit `undefined` auf, geht das
   Runtime zur nächsten Bindung im Array weiter.
4. Hat keine Bindung einen Wert erzeugt, lehnt `read` mit
   `NacError('state_unreadable', ...)` ab, dessen
   `err.attempts: [...]` einen Eintrag pro versuchtem Backend trägt,
   mit `{backend, reason}`.

<!-- u 68f0476ca245 | 89 15.6 Fallback chain semantics for `state` | prose -->
Begründung: die Kette verschlüsselt die Vorzugsreihenfolge derjenigen,
die das Manifest geschrieben hat. Die schnellste, günstigste und
frischeste Quelle steht zuerst; die Rückfälle werden mit Anstand
schlechter. Das Runtime wählt niemals still zuerst eine schlechtere
Quelle.

<!-- u ffedb5b06a01 | 90 15.7 Provenance for synthetic actions | heading -->
### 15.7 Herkunft synthetischer Aktionen

<!-- u bc6190f2e478 | 90 15.7 Provenance for synthetic actions | prose -->
Jeder Versand von `NAC.call` gibt nach der Rückkehr des Backends ein
Ereignis `nac:plugin:invoked` an `document` aus. Die Nutzlast des
Details:

<!-- u b527bd4cadd8 | 90 15.7 Provenance for synthetic actions | prose -->
Dieselbe Form gilt für `nac:plugin:read` (nach einem `read`) und
`nac:plugin:event` (die erneute Ausgabe eines synthetisierten
Ereignisses). `source` ist standardmäßig `'agent'`; Hosts, die das
Runtime in eine Benutzeroberfläche einhüllen, DÜRFEN es über den schon
vorhandenen Mechanismus `NAC.set_source(...)` überschreiben
(Abschnitt 7).

<!-- u 07f550e23dcf | 91 15.8 Worked example -- Collabora Writer | heading -->
### 15.8 Durchgerechnetes Beispiel -- Collabora Writer

<!-- u cae1093b9441 | 91 15.8 Worked example -- Collabora Writer | prose -->
Der Agent ruft `NAC.call('collabora.writer', 'uno.Bold')` auf; das
Runtime leitet über das Backend `postmessage` weiter und schickt
`Send_UNO_Command` an das iframe. Um zu bestätigen, dass die Wirkung
eingetreten ist (siehe Abschnitt 17), ruft der Agent
`await NAC.read('collabora.writer', 'selection.isBold')` auf; das
Runtime versucht zuerst den Spiegel der Werkzeugleiste (schnell,
kostenlos) und fällt auf die Python-Skriptbrücke zurück, wenn der
Spiegel nicht verfügbar ist. Der Agent weiß nie und interessiert sich
nie dafür, welche Quelle geantwortet hat.

<!-- u 35fc88c5f8c4 | 92 15.9 Errors | heading -->
### 15.9 Fehler

<!-- u 850b72f10944 | 92 15.9 Errors | prose -->
`NAC.call` und `NAC.read` lehnen ab, und `subscribe` wirft (15.2), mit
einem `NacError`, dessen `code` einer von diesen ist:

<!-- u 4e985b2669c3 | 92 15.9 Errors | prose -->
- `plugin_not_registered` -- der Slug hat kein v2.5-Manifest.
- `verb_not_declared` -- der Verbpfad steht nicht im Manifest.
- `state_not_declared` -- der Zustandspfad steht nicht im Manifest.
- `event_not_declared` -- der Ereignispfad steht nicht im Manifest.
- `backend_unknown` -- das Manifest gibt ein Backend an, das das
  Runtime nicht umsetzt. Das Manifest MUSS bei der Registrierung
  abgelehnt werden; dieser Fehler tritt nur auf, wenn ein Runtime ein
  künftiges Manifestformat annimmt, das es dann nicht verteilen kann.
- `backend_target_missing` -- das Ziel des Backends (iframe, JS-Pfad,
  DOM-Selektor) ist nicht zu finden.
- `cross_origin_blocked` -- ein `same-origin-window` wurde gegen ein
  iframe fremden Ursprungs versucht.
- `state_unreadable` -- jede Bindung einer Zustandskette ist
  gescheitert; siehe 15.6.
- `timeout` -- ein Backend hat nicht innerhalb des von ihm
  deklarierten `timeout_ms` geantwortet. Der Standard ist **5000 für
  Verben und 5000 für Zustandslesungen**, und eine Bindung setzt
  ihren eigenen mit `timeout_ms`. Bis 2.6 veröffentlichte diese Zeile
  „1000 für Zustandslesungen“, was kein Release je umgesetzt hat:
  das einzige Backend, das in den Timeout laufen kann
  (`script-bridge`), liest `binding.timeout_ms || 5000` und schaut nie,
  wer es aufgerufen hat. Korrigiert wird der
  Text und nicht der Code (D-16): den Standard einer Lesung auf 1000
  zu kürzen würde ein Backend, das in 1.4 s antwortet, beim Update in
  den Timeout laufen lassen, ohne dass sich im Code des Adopters
  etwas ändert -- und eine Lesung, die langsamer fehlschlägt als
  angekündigt, kostet Latenz, wo die andere Richtung Korrektheit
  kostet.
- `invalid` -- die Form des Arguments ist falsch (ungültiger Slug,
  fehlerhaftes Manifest bei der Registrierung usw).
- `no_document` (v2.7) -- ein Backend, das seine Oberfläche DURCH das
  Dokument erreicht, wurde dort verteilt, wo es kein Dokument gibt:
  keine Seite, kein iframe, kein Selektor zum Auflösen. Erhoben von den
  sechs Backends aus 15.4, die das DOM brauchen, und -- außerhalb
  dieses Vertrags -- von den DOM-Primitiven der Abschnitte 1 bis 14, die
  bis 2.6 einen nackten `ReferenceError` durchließen. Siehe 19.3.
- `provenance_unobservable` (v2.7) -- ein Plugin, das
  `headless: true` deklariert, wurde dort erreicht, wo seine Zeile
  `nac:plugin:*` nirgends ankommen kann: es gibt weder ein Dokument
  NOCH einen Ereignisempfänger. Verweigert VOR der Wirkung, denn eine
  Handlung, die niemand prüfen kann, ist der stille Schaden, den dieses
  Protokoll beseitigen soll. Siehe 19.4.

<!-- u 70f6361618ed | 92 15.9 Errors | prose -->
**Der Plugin-Code-Raum (v2.6).** Die zwölf Codes oben sind das gesamte
Vokabular des Vertrags, und sie handeln bewusst vom ROUTING: sie sagen,
dass das Protokoll nicht hingelangt ist, nie, warum die Anwendung nein
gesagt hat. Ein Plugin, das einen eigenen Code braucht --
`row_not_materialized` als etwas, das von "diese Zeile existiert nicht"
unterscheidbar ist, ein gesperrtes Dokument, ein Export, der noch
gerendert wird -- erhebt ihn unter dem reservierten Präfix `plugin.`:

<!-- u e55e6c0fb293 | 92 15.9 Errors | prose -->
`NAC.call` und `NAC.subscribe` geben einen solchen Code wortwörtlich
auf `err.code` weiter. Ein Code, der WEDER einer der zwölf ist NOCH
unter dem Präfix `plugin.` steht, wird als `invalid` zurückgewiesen,
wobei die zurückgewiesene Zeichenkette auf `err.offending_code`
erhalten bleibt: ein nicht deklarierter Code, der trotzdem gereist ist,
ist genau die Art, wie ein Vokabular aufhört, ein Vokabular zu sein.
Das Präfix ist reserviert -- die Vertragscodes werden es nie
nehmen, sodass ein Plugin-Code nie mit einem künftigen kollidieren
kann.

<!-- u 15fbbc821ab2 | 93 15.10 Discovery of the registry (v2.6) | heading -->
### 15.10 Entdeckung der Registry (v2.6)

<!-- u a097aa2c62cf | 93 15.10 Discovery of the registry (v2.6) | prose -->
Die Abschnitte 15.2 bis 15.9 verlangen alle, dass der Aufrufer den Slug
und den Pfad bereits kennt. Bis 2.5.2 war das der EINZIGE Zugang: die
Registry war von genau drei Funktionen lesbar (`call`, `read`,
`subscribe`), sodass ein Agent, der das Plugin nicht selbst registriert
hatte, nicht erfahren konnte, dass es existiert. Er las das
DOM-Manifest (Abschnitt 5), fand das Chrome, und die Canvas-Oberfläche
war unsichtbar. Für eine Oberfläche, die überhaupt kein DOM deklariert
-- ein reines Sprach-Plugin -- gab es schlichtweg nichts zu finden.

<!-- u 09e09762d2d1 | 93 15.10 Discovery of the registry (v2.6) | prose -->
Regeln:

<!-- u 63aa5ffa5e9c | 93 15.10 Discovery of the registry (v2.6) | prose -->
1. Beide sind SYNCHRON. Sie lesen ein lokales Objekt; nichts wird an
   eine Oberfläche abgesetzt, es gibt also keinen Grund, warum ein
   Agent auf einen Hin- und Rückweg warten sollte, um zu erfahren, was
   da ist.
2. Der Deskriptor ist eine **Kopie**. Ein Aufrufer DARF über ihn NICHT
   an die lebende Registry herankommen und das Routing eines anderen
   Plugins umschreiben.
3. Verben, Zustandspfade und Ereignisse kommen nach Pfad sortiert
   zurück, sodass zwei Lesungen derselben Registry byteweise
   vergleichbar sind.
4. Ein nicht deklariertes `label` / `hint` / `params` liest sich als
   `null`, nie als fehlender Schlüssel: ein Leser muss "abwesend"
   nicht von "nicht deklariert" unterscheiden.
5. `describePlugin` auf einem nicht registrierten Slug weist mit
   `plugin_not_registered` zurück (Abschn. 15.9).

<!-- u b5e736795954 | 93 15.10 Discovery of the registry (v2.6) | prose -->
Entdeckung ist bewusst ein Lesen dessen, was das Manifest DEKLARIERT,
und keine Sondierung der Oberfläche. Sie sagt einem Agenten, was
existiert und wie es zu benennen ist; ob die Oberfläche heute antwortet,
dafür sind `call` und `read` da.

<!-- u b84b352e07b2 | 94 15.11 Self-description (v2.6) | heading -->
### 15.11 Selbstbeschreibung (v2.6)

<!-- u 6dc4462ec38a | 94 15.11 Self-description (v2.6) | prose -->
Die DOM-Hälfte dieses Protokolls trägt seit der v1 einen menschlichen
Namen und eine typisierte Feldliste (`data-nac-label`,
`data-nac-a11y-hint`, `fields[]` mit einem Typ, Abschnitt 6). Die
Plugin-Hälfte trug keines von beidem: ein Manifest deklarierte, WOHIN
ein Verb geroutet wird, und nichts darüber, wie es heißt oder was es
entgegennimmt. Auf einer kontinuierlichen Oberfläche IST das
Handelbare das Argument -- eine Koordinate und ein Zoom, ein Zeitpunkt
auf einer Zeitleiste, eine Seite und ein Formularfeld, eine Pose in
drei Dimensionen -- und nichts deklarierte seine Form, seine Einheit
oder seinen Bereich. Ein Sprachausführer konnte das Verb nicht einmal
laut benennen.

<!-- u 522e41246c77 | 94 15.11 Self-description (v2.6) | prose -->
`label`, `hint`, `params` (Verben), `label` / `hint` / `unit` (Zustand
und Ereignisse) schließen das. Alle optional; alle über 15.10 wieder
lesbar.

<!-- u 2f2e60b59631 | 94 15.11 Self-description (v2.6) | prose -->
1. Ein deklariertes `label`, `hint` oder `unit` MUSS eine nicht leere
   Zeichenkette sein; andernfalls wird das Manifest zur
   Registrierungszeit mit `invalid` zurückgewiesen.
2. `params` MUSS ein Array sein. Jeder Eintrag MUSS einen `name`
   tragen (eindeutig innerhalb des Verbs) und einen `type` aus
   `string | number | boolean | object | array`. `required`, `unit`,
   `min`, `max`, `enum`, `label` und `hint` sind optional und werden
   auf ihren Typ geprüft, wenn sie vorhanden sind. Alles andere ist
   `invalid`.
3. Die Bezeichnung eines Zustands-PFADES ist die erste, die seine
   Kette deklariert. Ein Zustandspfad ist ein Wert mit einer
   geordneten Liste von Quellen (Abschn. 15.6), er wird also genau
   einmal benannt, von derjenigen Quelle, die ihn benennt.
4. `params` deklariert die Form des `args`-Objekts, das `NAC.call`
   erhält. Das Runtime validiert die Argumente NICHT dagegen: die
   Deklaration existiert, damit ein Agent einen Aufruf zusammensetzen
   und ein Sprachausführer ihn aussprechen kann; eine Oberfläche, die
   ihre Argumente erzwungen braucht, erzwingt sie dort, wo sie landen.
5. Nichts davon wird vom Runtime übersetzt. Eine Bezeichnung wird in
   der Sprache der Anwendung verfasst; ein Host, der eine andere
   spricht, lokalisiert auf seiner eigenen Ebene (Abschnitt 4.3).

<!-- u a52fa1c39c18 | 95 15.12 Which surface enters by which door (v2.7) | heading -->
### 15.12 Welche Oberfläche durch welche Tür kommt (v2.7)

<!-- u 58d2df275836 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Die Abschnitte 15.1 bis 15.11 sagen, WIE ein Plugin eine Oberfläche
erreicht. Sie haben nie gesagt, WELCHE Oberflächen ein Anwender
mitbringen wird, und so fand ein Prüfer, der mit einer virtualisierten
Tabelle, einer Karte, einem Videoplayer, einem eingebetteten PDF oder
einer WebXR-Szene ankam, seinen Fall in keiner der beiden Listen -- weder
in dem, was das Protokoll abdeckt, noch in dem, was es als außerhalb
erklärt -- und musste raten. Zugunsten des Protokolls zu raten ist die
teure Richtung: es zeigt sich nach der Migration, nicht davor.

<!-- u 89fb80dcb7f5 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Dieser Abschnitt ist die Antwort, Oberfläche für Oberfläche. Er fügt
kein Primitiv, kein Backend und kein Manifestfeld hinzu: ein gegen v2.5
oder v2.6 geschriebenes Manifest braucht keine Änderung. Was er
hinzufügt, ist eine Tür für jede Oberfläche, und den Grund dafür.

<!-- u bc236975a142 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Es gibt drei Türen und nur drei:

<!-- u aa7f88b00c42 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
- **DOM** (Abschnitte 1-14). Das Handlungsfähige ist ein Knoten; der
  Name wird durch eine Abfrage des Dokuments aufgelöst.
- **Dieser Erweiterungsvertrag** (Abschnitt 15). Das Handlungsfähige
  ist kein Knoten, oder die Aktion ist kein Klick. Ein Plugin erklärt
  das Routing, und das Runtime bleibt gegenüber der Anwendung
  agnostisch.
- **Außerhalb des Geltungsbereichs**, erklärt. Die Oberfläche wird als
  veröffentlichte Grenze benannt, und das Protokoll verweigert, statt
  sich zu verschlechtern. Eine erklärte Grenze ist eine Stärke eines
  Protokolls, dessen ganze Behauptung lautet, dass es nicht still
  Schaden anrichtet.

<!-- u 52a69f10082e | 95 15.12 Which surface enters by which door (v2.7) | prose -->
| Oberfläche | Tür | Wo |
|---|---|---|
| Virtualisierte Sammlungen (react-window, TanStack Virtual, ag-grid) | Erweiterungsvertrag | 15.12.1 |
| Karten-Canvas (Leaflet, Mapbox GL, Google Maps) | Erweiterungsvertrag | 15.12.3 |
| Per Skript erreichbare Player (Video.js, Plyr, die YouTube-iframe-API, ein nacktes `<video>` oder `<audio>`) | Erweiterungsvertrag | 15.12.4 |
| Die eigene Steuerleiste des Browsers | außerhalb | 15.12.4 |
| Eingebettetes PDF in einem DOM-basierten Viewer (pdf.js und Verwandte) | Erweiterungsvertrag | 15.12.5 |
| Eingebettetes PDF im eingebauten Viewer des Browsers | außerhalb | 15.12.5 |
| XR- und 3D-Szenen (WebXR, Three.js, Babylon, Unity WebGL) | außerhalb | 15.12.6 |
| Nur-Sprache-Oberflächen ohne Dokument (ein Web-IVR, ein Assistent ohne Bildschirm, ein Sprachgerät) | Erweiterungsvertrag, im bildschirmlosen Profil von Abschnitt 19 -- und der Vermittler aus 11.1 | 15.12.7 |
| Zeichen- und Szenenflächen (Excalidraw, Figma, Miro, Collabora, ein in ein `<canvas>` gemaltes Schaubild) | Erweiterungsvertrag | 15.12.8 |
| Das Raster einer Zeichenfläche (die Rasterdaten lesen, OCR darüber, auf einen Bildpunkt zeigen) | ausserhalb des Umfangs | 15.12.8 |
<!-- u f311d8b01d82 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Die Zeile für reine Stimme ist die, die diese Tabelle bei ihrer
Veröffentlichung nicht füllen konnte, und warum sie eine eigene
Entscheidung bekam, steht in 15.12.7: es war nie eine Frage des
Routings. Die letzten beiden Zeilen kamen mit der v2.11 und sind eine
Oberfläche von ihren zwei Seiten gesehen --- die Objekte einer
Zeichenfläche treten ein, die Bildpunkte einer Zeichenfläche nicht
(15.12.8).
<!-- u 1b08735f2960 | 96 15.12.1 Virtualised collections | heading -->
#### 15.12.1 Virtualisierte Sammlungen

<!-- u 89a7be5cbf1b | 96 15.12.1 Virtualised collections | prose -->
Die häufigste Oberfläche in Geschäftssoftware, und die, in der dieses
Protokoll seinem eigenen Feind am meisten gleicht: die ersten zwanzig
Zeilen antworten, Zeile 4000 nicht, weil der Virtualisierer sie nie
eingehängt hat. Ein Name, der funktioniert, bis der Benutzer scrollt,
ist genau der stille Schaden, den NAC3 beseitigen soll.

<!-- u 381211d999de | 96 15.12.1 Virtualised collections | prose -->
Das Routing ist nicht der schwere Teil -- ein Virtualisierer hat eine
API, und `sdk-call` erreicht sie. Der schwere Teil ist, dass in einer
virtualisierten Sammlung DIE IDENTITÄT DEN KNOTEN ÜBERLEBT, während
Abschnitt 7 Namen durch eine Abfrage des Dokuments auflöst. Die Regeln:

<!-- u a108628cc0c1 | 96 15.12.1 Virtualised collections | prose -->
1. Der Name einer Zeile leitet sich aus ihrem Schlüssel in den DATEN ab
   -- einem Primärschlüssel, einer stabilen Ordnungszahl -- und niemals
   aus ihrer Position auf dem Bildschirm. Ein Name, der „die dritte
   sichtbare Zeile“ bedeutet, ist nicht adressierbar: nach einem Scroll
   zeigt er auf eine andere Zeile.
2. Die DOM-Primitive (Abschnitt 5) behalten ihre Bedeutung genau. Mit
   ausgehängter Zeile löst `NAC.find` nichts auf, und `NAC.click`
   scheitert geschlossen. Das ist richtig, und ein Runtime DARF das
   NICHT umgehen, indem es selbst scrollt: das Fenster des Benutzers zu
   verschieben, um eine Suche zu befriedigen, ist eine Nebenwirkung, um
   die niemand gebeten hat.
3. Eine Zeile zu erreichen, die die DATEN haben und das DOM nicht, ist
   ein Plugin-Aufruf, und das Plugin MUSS die beiden Fehler mit zwei
   eigenen Codes unterscheiden (15.9):
   - `plugin.row_not_materialized` -- die Zeile existiert in der
     Sammlung und ist nicht eingehängt. Nach der Materialisierung
     wiederholbar.
   - `plugin.row_not_found` -- es gibt keine solche Zeile. Ein weiterer
     Versuch wird nie funktionieren.
   Ein Code für beides ist der Defekt, den diese Regel verbietet: mit
   einem einzigen Code kann ein Agent „scrolle und versuche es erneut“
   nicht von „hör auf“ unterscheiden.
4. Die Materialisierung ist ein ERKLÄRTES VERB des Plugins, und der
   Anwender besitzt es, weil nur der Anwender weiß, welcher Container
   scrollt und welche API eine Zeile hereinholt. Das Verb MUSS
   idempotent sein: eine Zeile zu verlangen, die schon auf dem
   Bildschirm ist, gelingt, ohne etwas zu verschieben.
5. Ein Abonnement auf eine Zeile, die nicht eingehängt ist, ist eine
   erklärte Wahl und niemals ein Versehen. OHNE `root` erklärt, MUSS es
   mit `backend_target_missing` abgelehnt werden (15.4): ein Handle,
   das nie auslöst, ist ein stiller Fehlschlag in der Gestalt eines
   Erfolgs. MIT `root` erklärt -- einem Container, der die Zeile
   überlebt -- wird es angenommen und löst aus, wenn die Zeile
   einhängt, und das ist die Form, die eine virtualisierte Sammlung
   veröffentlichen sollte.
6. Ein Name, der genommen wurde, während die Zeile auf dem Bildschirm
   war, und nach dem Aushängen benutzt wird, verhält sich wie (2) und
   (3) es sagen: der Name bleibt gültig, der Knoten nicht, und die
   Antwort sagt, welches von beiden geschehen ist.

<!-- u 0126582ef59c | 96 15.12.1 Virtualised collections | prose -->
**`declareVirtual` ist der Weg, der vor dieser Tur bestand, und er
funktioniert weiter.** `NAC.declareVirtual(spec)` liegt seit 2.0 im
Erweiterungsmodul -- ein Slug-Muster mit `{i}`, eine Anzahl und ein Resolver
-- und beantwortet dieselbe Oberflache durch die DOM-Tur. Es lost eine Zeile
in einem einzigen Aufruf auf und gibt `null` fur BEIDE Fehler zuruck: das
Muster, das nichts getroffen hat, und den Index ausserhalb der Sammlung. Das
ist ein Code fur zwei Antworten, und genau das verbietet Regel 3. Der
Eigentumer hat DIESE Tur gesegnet (D-30, 2026-11-27): eine virtualisierte
Sammlung tritt uber den Erweiterungsvertrag von Abschnitt 15 ein, und das
schreibt ein neuer Anwender. `declareVirtual` wird weder entfernt noch zu
einer Warnung abgekundigt -- Versprechen 7 in Abschnitt 12 bedeutet, dass
Code, der in 2.0 dagegen geschrieben wurde, unverandert weiterlauft -- aber
es erfullt Regel 3 nicht, also kann ein Agent, der eine Sammlung daruber
steuert, nur blind erneut versuchen. Die beiden sind nicht gleichwertig, und
welchen ein Baum verwendet, ist keine Geschmacksfrage.

<!-- u e76018f0da87 | 96 15.12.1 Virtualised collections | prose -->
Referenz-Plugin und Beleg: `demos/v27-virtual-grid/`, 10,000 Zeilen über
einem handgeschriebenen Virtualisierer, angetrieben von
`scripts/run-demo-v27-virtual-grid.mjs`.

<!-- u df82cffa9cd1 | 97 15.12.2 Positions, instants and areas are arguments, no | heading -->
#### 15.12.2 Positionen, Zeitpunkte und Flächen sind Argumente, keine Namen

<!-- u e7815238fc61 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
Drei Oberflächen der Tabelle -- Karten, Zeitleisten von Playern und
3D-Szenen -- teilen ein Problem, das nichts damit zu tun hat, wie man
sie erreicht: das, worauf der Benutzer einwirken will, ist EIN PUNKT IN
EINEM KONTINUIERLICHEN RAUM. „Zentriere auf Berlin.“ „Gehe zu Minute
vier.“ „Wähle alles innerhalb dieses Radius.“ Ein Name kann das nicht
sagen, und solcher Punkte gibt es unendlich viele, also kann kein
Namensregister sie aufzählen.

<!-- u 5d0b538d5da4 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
NAC3 fügt KEIN kontinuierliches Adressierungsschema hinzu. Das ist eine
Entscheidung und kein Versäumnis. Das Vokabular ist das, was 15.11
schon veröffentlicht:

<!-- u 6728245d35db | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
- Das ELEMENT wird benannt: die Karte, der Player, die Szene. Eine id.
- Die POSITION ist ein ARGUMENT eines erklärten Verbs -- typisiert, mit
  ihrer Einheit und ihrem Bereich in `params` (15.11). `view.set` nimmt
  Grad; `media.seek` nimmt Sekunden; ein Radius nimmt Meter.
- Ein Agent setzt den Aufruf aus dieser Erklärung zusammen und muss die
  Einheit niemals erraten, was der ganze Grund für `unit` ist.

<!-- u e5aba4edecf5 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
**Eine Wirkung auf einem Wert bestätigen, der sich bewegt.** Die
Abschnitte 6 und 18 bestätigen eine Aktion, indem sie eine diskrete
Änderung beobachten. Ein kontinuierlicher Wert vereitelt das: bis eine
Lesung zurückkommt, hat sich der Wert bewegt, also ist Gleichheit auf
einem abgetasteten Wert keine Bestätigung -- es ist ein Wettlauf, den
das Protokoll bei sechzig Bildern pro Sekunde verlieren würde. Der
Vertrag:

<!-- u 717a747f285a | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
1. Wenn die Oberfläche ihr eigenes Ruhe-Ereignis aussendet --
   `moveend`, `seeked`, `ratechange` -- MUSS das Plugin es erklären
   (`emitter-listen`, 15.4), und DIESES Ereignis ist die Bestätigung.
   Das ist die bevorzugte Form, weil die Oberfläche selbst sagt, wann
   sie sich nicht mehr bewegt.
2. Sendet sie keines aus, DARF das Verb des Plugins sich NICHT über
   einen Gleichheitstest auflösen. Es löst sich auf, sobald sein
   Backend den verlangten Wert innerhalb einer TOLERANZ beobachtet hat,
   die das Plugin besitzt und in seiner eigenen Dokumentation erklärt
   -- ein Sprung wird innerhalb eines Bildes bestätigt, nicht auf die
   Mikrosekunde. Die Toleranz gehört dem Plugin, niemals dem Runtime:
   das Runtime kann nicht wissen, was „nahe genug“ auf einer Oberfläche
   bedeutet, über die es nichts weiß.
3. Ein Agent DARF einen kontinuierlichen Zustand NICHT zweimal lesen
   und aus der Differenz eine Wirkung erschließen. Etwas anderes kann
   ihn bewegt haben: der Benutzer, eine Animation, die Medienuhr.

<!-- u 3317dea36491 | 98 15.12.3 Map canvases | heading -->
#### 15.12.3 Karten-Canvas

<!-- u f38573b32e79 | 98 15.12.3 Map canvases | prose -->
Eine echte Karte ist GEMISCHT, und die veröffentlichte Canvas-Grenze
liest sich, als wäre sie es nicht. Die Bedienelemente -- die
Zoom-Schaltflächen, der Ebenenwähler, das Suchfeld -- sind gewöhnliches
DOM und von den Abschnitten 1-14 abgedeckt. Die Kacheln sind immer
Bilder. Die Marker sind DOM in Leaflet und Pixel in Mapbox GL oder
deck.gl. „Eine Karte ist Canvas, also ist sie ausgeschlossen“ ist also
in beide Richtungen falsch, und ein Leaflet-Anwender, der die Grenze
gelesen und daraus geschlossen hat, seine Karte sei vollständig
abgedeckt, hatte ebenfalls die falsche Antwort.

<!-- u 7aefc4f180fe | 98 15.12.3 Map canvases | prose -->
Die Tür: die Bedienelemente über DOM, alles andere über diesen Vertrag.
Die Ansicht wird mit einem Verb gesetzt, dessen `params` Grad und eine
Zoomstufe erklären (15.11), über einen Zustandspfad zurückgelesen und
mit dem eigenen `moveend` der Bibliothek bestätigt (15.12.2 Regel 1).
Pixel werden nie gelesen, und ein in ein Canvas gemalter Marker ist nur
erreichbar, wenn die Bibliothek ihn in ihrer eigenen API benennen kann
-- was eine Erklärung ist, die dem Plugin zusteht, und kein
Versprechen, das dieses Protokoll für es abgibt.

<!-- u 251be4a9c6e3 | 98 15.12.3 Map canvases | prose -->
Referenz-Plugin und Beleg: `demos/v26-leaflet-plugin/` gegen Leaflet
1.9.4, angetrieben von `scripts/run-demo-v26-leaflet-plugin.mjs` --
eine Bibliothek, die dieses Projekt nicht kontrolliert und nicht
anpassen kann, wenn der Vertrag nicht passt.

<!-- u 40540a64315a | 99 15.12.4 Media players | heading -->
#### 15.12.4 Medienplayer

<!-- u f717ea5d46ff | 99 15.12.4 Media players | prose -->
Was in einem Player handlungsfähig ist, ist zur Hälfte Schaltflächen
und zur Hälfte ein ZEITPUNKT. Die Schaltflächen sind DOM, wenn der
Player seine eigenen zeichnet; der Zeitpunkt ist 15.12.2. Zwei Fälle,
und die Linie zwischen ihnen liegt nicht da, wo ein Anwender sie
erwartet:

<!-- u 170d72d15e50 | 99 15.12.4 Media players | prose -->
- **Ein per Skript erreichbarer Player** -- Video.js, Plyr, die
  YouTube-iframe-API oder ein nacktes `<video>`- / `<audio>`-Element --
  kommt über diesen Vertrag herein. Ein Medienelement IST eine API:
  `currentTime`, `playbackRate` und `textTracks` sind skriptfähig, also
  ist selbst ein Player, dessen BEDIENELEMENTE dem Browser gehören,
  über sein Element steuerbar.
- **Die eigene Steuerleiste des Browsers** -- was `<video controls>`
  zeichnet -- liegt außerhalb, aus demselben Grund wie eine
  geschlossene Shadow Root: sie wird vom User Agent gezeichnet, nicht
  vom Dokument. Sie stellt keinen Knoten bereit, sie kann kein Attribut
  tragen, und NAC3 liest keine Pixel. Ein Agent, der die
  Pause-Schaltfläche der nativen Leiste verlangt, bekommt sie nicht. Er
  bekommt `media.pause` auf dem Element, was dieselbe Wirkung durch
  eine Tür ist, die existiert.

<!-- u 7116480ea294 | 99 15.12.4 Media players | prose -->
Verben erklären ihre Einheiten: ein Sprung nimmt Sekunden, eine
Geschwindigkeit nimmt einen Multiplikator, eine Untertitelspur nimmt
ein BCP-47-Sprachkennzeichen. Die Bestätigung nutzt die eigenen
Ereignisse des Elements -- `seeked`, `ratechange`, `cuechange` -- nach
15.12.2 Regel 1; ein Player, der keines aussendet, fällt unter Regel 2.

<!-- u 2965b9078c8a | 99 15.12.4 Media players | prose -->
Referenz-Plugin und Beleg: `demos/v27-media-player/`, angetrieben von
`scripts/run-demo-v27-media-player.mjs`.

<!-- u 34d6c2201305 | 100 15.12.5 Embedded PDF | heading -->
#### 15.12.5 Eingebettetes PDF

<!-- u e5a271c2c169 | 100 15.12.5 Embedded PDF | prose -->
Die einzige Oberfläche der Tabelle, deren ehrliche Antwort vom VIEWER
und nicht vom Protokoll abhängt, daher bekommt sie beide Hälften der
Antwort statt eines Urteils.

<!-- u 245dd2830a58 | 100 15.12.5 Embedded PDF | prose -->
- **Der eingebaute Viewer des Browsers** -- was ein nacktes `<embed>`
  oder ein auf eine `.pdf` gerichtetes `<iframe>` ergibt -- liegt
  AUSSERHALB. Er ist eine interne Oberfläche des User Agents: keine
  Knoten, keine Attribute, nichts, was ein Dokument markieren könnte,
  und ihn zu lesen würde bedeuten, Pixel zu lesen. Ein Agent, der
  „Seite 7“ dieses Viewers verlangt, bekommt eine Absage und keine
  Vermutung.
- **Ein DOM-basierter Viewer** -- pdf.js und seine Verwandten -- kommt
  über diesen Vertrag herein. Die Seite ist ein Argument mit einer
  Einheit (`page`) und kein Name, nach 15.12.2; die Textebene ist
  echtes DOM; die Felder eines AcroForm leben im Dokument und nicht in
  der Seite, also sind sie nur über die API des Viewers erreichbar, und
  das Plugin erklärt sie einzeln oder überhaupt nicht.

<!-- u 442b8bbef951 | 100 15.12.5 Embedded PDF | prose -->
Keine der beiden Hälften verspricht OCR, Layout-Erschließung oder
Pixel-Lesen. Ein PDF, das der Scan eines Blattes ist, trägt keinen
Text, den man erreichen könnte, und keine Tür dieses Protokolls ändert
das.

<!-- u c74611798cf7 | 101 15.12.6 XR and 3D scenes | heading -->
#### 15.12.6 XR- und 3D-Szenen

<!-- u f088bbd44442 | 101 15.12.6 XR and 3D scenes | prose -->
Außerhalb des Geltungsbereichs, unter eigenem Namen, und NICHT als
Sonderfall des Canvas -- der Grund ist ein anderer, und ein Anwender
verdient den echten. Eine WebXR-Szene wird über WebGL gezeichnet, also
enthält die Canvas-Grenze sie zufällig, aber es sind nicht die Pixel,
die sie unerreichbar machen:

<!-- u c83f58d03992 | 101 15.12.6 XR and 3D scenes | prose -->
1. Die adressierbare Einheit ist eine Entität mit einer Pose und einer
   Orientierung im dreidimensionalen Raum, von anderen Entitäten
   verdeckt. Ein Name lokalisiert sie nicht, und 15.12.2 erklärt, dass
   dieses Protokoll keinen kontinuierlichen Raum adressiert.
2. Es gibt keinen Klick. Ausgewählt wird mit Blick, Griff oder
   Controller, und das hat eine Dauer.
3. Die Szene wird mit 72 oder 90 Bildern pro Sekunde gezeichnet, ohne
   ein diskretes Ereignis, das sagt, dass eine Aktion stattgefunden
   hat, also hat die Wirkungserkennung von Abschnitt 18 nichts, woran
   sie sich verankern könnte.

<!-- u 85ed56cedc5a | 101 15.12.6 XR and 3D scenes | prose -->
Es gibt auch keinen DOM-förmigen Standard, auf den geroutet werden
könnte: Three.js, Babylon, A-Frame und Unity WebGL stellen jeweils
einen anderen Szenenbaum bereit, und keiner von ihnen ist das Dokument.

<!-- u e908f4c118df | 101 15.12.6 XR and 3D scenes | prose -->
Bringt ein Anwender einen echten Fall, wäre die Tür dieser Vertrag
gegen den Szenenbaum einer Engine -- A-Frame, dessen Entitäten Elemente
sind, ist das realistische Ziel -- und das ist eine künftige
Entscheidung, kein hier gegebenes Versprechen. Das Budget des
Protokolls für die seltenste Oberfläche auszugeben, bevor die häufigste
(15.12.1) versorgt ist, wäre die falsche Reihenfolge.

<!-- u 7e4772ec0fe0 | 102 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 Nur-Sprache-Oberflächen, ohne jedes Dokument

<!-- u 046b8111eb32 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Eine Oberfläche, die nur Sprache ist, hat nichts zu markieren: ein
Web-IVR, ein in ein Gerät eingebauter Assistent, ein Sprachläufer ohne
jede geöffnete Seite. Bis 2.7 wurde dieses Protokoll MIT der Stimme
über einem Dokument gesprochen -- die Stimme war der Eingabekanal und
die Seite blieb die Oberfläche.

<!-- u eac9131cfcfc | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Dies war die einzige Zeile, die die Tabelle 15.12 beim Erscheinen nicht
füllen konnte, und nicht, weil das Routing schwer gewesen wäre. Sie
fragt, ob ein MANIFEST allein genügt, um eine Anwendung zu bedienen,
und die beiden möglichen Antworten sind zwei Definitionen von NAC3, die
nicht gleichzeitig wahr sein können: eine Markup-Schicht für Dokumente,
oder ein Vertrag über Fähigkeiten, dessen häufigste Inkarnation ein
Dokument ist. Die Eigentümerentscheidung D-26 (2026-11-25) hat die
zweite gewählt und verlangt, dass beide Türen gebaut werden.

<!-- u 73024f87fc27 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Diese Oberfläche kommt also durch zwei Türen gleichzeitig herein, was
keine andere Zeile der Tabelle tut:

<!-- u 20bb2b419dae | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **Die Anwendungsseite** kommt durch diesen Erweiterungsvertrag
  herein, im **bildschirmlosen Profil** von Abschnitt 19. Das Manifest
  ist die Oberfläche; jede Bindung erreicht sie ohne Dokument; und die
  Herkunft, die dort verschwand, wo kein Dokument existierte, fährt
  jetzt auf einem Kanal, der nicht das DOM ist.
- **Die Agentenseite** kommt durch den **Vermittler** von Abschnitt
  11.1 herein. Die Momentaufnahme der Fähigkeiten ist das Manifest und
  nicht eine Seite, und der Verteiler ruft `call`, wo eine Seite
  `click` gerufen hätte.

<!-- u 342643dd45a4 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Was das NICHT hereinholt, ist die Sprache selbst. Ein Erkenner und ein
Synthesizer sind außerhalb dieser Spezifikation (Abschnitt 11) und
bleiben dort: ein Protokoll, das zu transkribieren verspräche, würde
etwas versprechen, das es nicht implementiert, und 15.12 existiert, um
genau das zu verhindern.

<!-- u 30aae91278ec | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Referenz-Plugin und Beleg: `demos/v27-headless-voice/`, gesteuert von
`scripts/run-demo-v27-headless-voice.mjs` -- ohne Browser, ohne Netz
und ohne Mikrofon, weil die Abwesenheit eines Bildschirms die geprüfte
Oberfläche ist.

<!-- u 9e6b621e842e | 103 15.12.8 Drawing and scene canvases (v2.11) | heading -->
#### 15.12.8 Zeichen- und Szenenflächen (v2.11)
<!-- u fff34013ca67 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Die Oberfläche, die diesem Abschnitt den Namen gibt, und die Zeile,
die diese Tabelle bis zur v2.11 nicht hatte. Ein Dokumenteneditor, ein
Entwurfswerkzeug, ein Whiteboard, eine Diagrammtafel, ein in ein
`<canvas>` gemaltes Schaubild: der Wirt ist ein Knoten, sein Inneres
ist ein Szenengraph, und nichts von diesem Inneren steht im Dokument.
Die Entscheidung des Eigentümers D-38 (2026-11-29) schickt sie durch
diesen Vertrag.
<!-- u 0524f4bbea80 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Sie war die letzte Zeile aus einem Grund, der aufgeschrieben gehört,
denn es ist nicht der Grund, nach dem es aussieht. **Das Routing war
nie das Schwere.** Ein Editor hat eine Schnittstelle, `sdk-call`
erreicht sie, und seit der v2.6 erreicht `registerApiHandle` ein
API-Objekt, das nie auf `window` landet --- genau die Form, die ein
React-Editor hat. Was fehlte, war die **Aufzählung**. `narrate`,
`tree`, `context` und `snapshot` lösen über Abfragen am Dokument auf
(Abschnitte 16 und 17), also antwortet eine Tafel mit fünfhundert
Objekten mit nichts, und ein Agent, der Verben auf Objekten aufrufen
kann, die er nicht auflisten kann, arbeitet blind. 15.12.1 löste den
Nachbarfall, indem sie je Zeilenschlüssel einen Zustandspfad
deklarierte --- was für zehntausend im Voraus bekannte Zeilen
funktioniert und eine Oberfläche nicht überlebt, auf der jeder Strich
ein Objekt erzeugt, das das Manifest nie genannt hat.
<!-- u 3e7af17d72d6 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Die Tür ist also dieser Vertrag plus eine Konvention: **das
Verzeichnis des Inneren.**
<!-- u 8e892c82e36e | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**1. Das Innere wird über einen Zustandspfad erreicht.** Ein
Zusatzmodul, dessen Oberfläche ein Inneres hat, deklariert
`objects.index`, das je Objekt, das die Anwendung für adressierbar
hält, einen Eintrag liefert. Ein Manifest, das einen Container als
`canvas` markiert (Abschnitt 1) und kein Verzeichnis deklariert, hat
eine Oberfläche deklariert, die niemand aufzählen kann; das ist der
Zustand, den dieser Unterabschnitt beseitigen soll.
<!-- u c232402c86a9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**2. Was ein Eintrag trägt.** `id`, `name` und `class` sind
ERFORDERLICH. `label` und eine Geometrie SOLLTEN da sein, wenn die
Anwendung sie hat: eine `box` im EIGENEN Koordinatensystem der
Anwendung, deren Einheit nach 15.11 im Manifest deklariert wird ---
Szeneneinheiten für eine Zeichnung, Zeichenflächeneinheiten für ein
Schaubild ---, dazu jede Eigenschaft, die die Anwendung als Teil des
Objekts behandelt. Ein Eintrag KANN `in_viewport` tragen (siehe Regel
5) und KANN Beziehungen zwischen Objekten benennen, so wie ein Pfeil
seine zwei Enden benennt.
<!-- u 7dcfd659e5e9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**3. Die Identität kommt aus den DATEN, nie vom Bildschirm.** Das ist
Regel 1 aus 15.12.1, angewandt auf ein Objekt, das nie einen Knoten
hatte, und sie trägt die ganze Konvention: ein Name, der "die dritte
Form von links" bedeutet, ist nicht adressierbar, denn die vierte Form
wird zur dritten, sobald sich etwas bewegt. Die Anwendung DARF ein
Objekt neu aufbauen --- eine Beschriftung, die nicht mehr passt, wird
neu gesetzt, und der eigene Bezeichner der Bibliothek ändert sich ---
und der NAME, den ein Agent hält, MUSS das überleben. Ein Zusatzmodul,
das keinen stabilen Namen anbieten kann, sagt das in seinem hint,
statt einen anzubieten, der still verrutscht.
<!-- u 3be607d2331d | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**4. Koordinaten reisen als Argumente, nie als Namen** (15.12.2). Ein
Verb nimmt `x` und `y` in deklarierten Einheiten; nichts wird darüber
adressiert, wo es gerade liegt.
<!-- u 3d996774dd97 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**5. Die zwei Absagen.** Ein Objekt, das das Verzeichnis nicht trägt,
ist `plugin.object_not_found`. Ein Objekt, das IM Verzeichnis steht
und ausserhalb dessen liegt, was der Nutzer sehen kann ---
weggescrollt, weggezoomt, auf einer verborgenen Ebene oder in einer
verborgenen Reihe ---, ist `plugin.object_offscreen`. Es sind
verschiedene Antworten, aus demselben Grund, aus dem 15.12.1 eine
Zeile, die es nicht gibt, von einer Zeile trennt, die nicht gezeichnet
ist: eine heisst anhalten, die andere heisst in den Blick holen und
erneut versuchen, und ein Agent, der sie nicht unterscheiden kann,
wird das Falsche tun.
<!-- u 902213e69c32 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**6. Das Raster bleibt draussen, erklärt.** Kein Primitiv liest die
Rasterdaten, kein Verb zeigt auf eine Bildpunktkoordinate, nichts hier
macht OCR über das Gemalte. Das ist die Linie zwischen diesem
Protokoll und einem Agenten, der von Bildschirmfotos arbeitet, und
eine aufgeschriebene Grenze ist eine Eigenschaft eines Protokolls,
dessen ganzer Anspruch ist, nicht still zu beschädigen. Eine
Anwendung, deren Inneres NUR als Bildpunkte existiert --- ein
Rasterbild, eine gescannte Seite, ein Videobild --- hat kein
Verzeichnis zu deklarieren und tritt nicht durch diese Tür ein.
<!-- u a49fd849550f | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**7. Was diese Tür NICHT gibt.** `narrate`, `tree`, `context` und
`snapshot` bleiben blind für das Innere: sie lösen gegen das Dokument
auf, das Innere hat keine Knoten, und sie verlangen ohnehin ein
Dokument (Abschnitt 19.3). Ein Agent zählt eine Zeichenfläche auf,
indem er `objects.index` liest. Das wird absichtlich erklärt statt
behoben: drei veröffentlichten Funktionen beizubringen, für das Innere
eines Zusatzmoduls zu antworten, würde das Verhalten von Aufrufen
ändern, die heute ein bekanntes Nichts zurückgeben, und Versprechen 3
aus Abschnitt 12 ist mehr wert als die Bequemlichkeit.
<!-- u f32add3398d1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**8. Es fügt kein Primitiv, kein Backend und kein Manifestfeld
hinzu.** Jedes Stück oben ist eine Konvention über dem, was 15.2 bis
15.9 bereits festlegen; ein gegen die v2.6 geschriebenes Manifest
funktioniert unverändert weiter. Das zählt über Ordentlichkeit hinaus:
15.4 erklärt, dass ein neues Backend die Version des Mechanismus
anhebt, und nichts hiervon tut das.
<!-- u a1c401319e19 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**Die Verbnamen, die ein Zusatzmodul verwenden SOLLTE**, damit zwei
von zwei Teams geschriebene Zeichenflächen für einen Agenten gleich
aussehen: `object.create`, `object.connect`, `object.move`,
`object.resize`, `object.style`, `object.label`, `object.select`,
`object.delete`, `scene.clear`, `view.fit`, `view.scroll_to`. Eine
Oberfläche, die nur liest, deklariert nur das Verzeichnis und die
Verben, die sie wirklich hat; ein Verb zu deklarieren, das nicht
umgesetzt ist, ist der stille Schaden, nicht eines wegzulassen.
<!-- u 47276f86f4b1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Referenz-Zusatzmodule und Belege, beide gegen Bibliotheken, die dieses
Projekt nicht kontrolliert:
<!-- u e501c20de79b | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
- `demos/v29-excalidraw-canvas/`, gefahren von
  `scripts/run-demo-v29-excalidraw-canvas.mjs` --- eine echte
  Excalidraw-Tafel: der Agent zeichnet ein Diagramm aus zwölf
  Objekten, zählt es auf und ändert Farbe, Grösse, Position,
  Beschriftung und Auswahl der Objekte, die er gezeichnet hat. Bei
  jedem Lauf geprüft: während zwölf Objekte auf der Tafel liegen,
  steuert der Editor null adressierbare Knoten zum DOM bei und
  `NAC.tree()` findet keines davon.
- `demos/v29-chartjs-canvas/`, gefahren von
  `scripts/run-demo-v29-chartjs-canvas.mjs` --- ein echtes
  Chart.js-Schaubild: ein `<canvas>`-Element im Dokument, drei Reihen
  und fünfzehn Punkte im Verzeichnis, jeder mit der Zahl, die das
  Schaubild gemalt hat. Seine Klassen sind die Rollen, die Abschnitt 1
  für dieselben Begriffe bereits erklärt, `chart-series` und
  `chart-point`.
<!-- u f92a4c02f492 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | heading -->
## 16. Baumnavigation (v2.5 -- ERSCHIENEN in 2.5.0-alpha.5 / RFC V25-02)

<!-- u 7a50acadcc20 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
Primitive zur hierarchischen Navigation der Befehle, für
Hilfsabläufe und Sprachausführer, die beschreiben müssen, was sie vom
aktuellen Fokus aus tun können.

<!-- u 726350183f41 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**API-Oberfläche:**

<!-- u c57b2345c081 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Steigt von `document.activeElement` über die Vorfahrenelemente auf,
  die `data-nac-id` tragen, und hält an der Wurzel des Plugins. Gibt
  einen leeren Pfad zurück, wenn innerhalb des Plugins nichts den Fokus
  hat. Das `label` jeder Stufe kommt von `narrate` (Abschnitt 17).

<!-- u 9345bb2ecfe1 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Zählt die UNMITTELBAREN adressierbaren Kinder von `rootId` auf (oder
  der Plugin-Wurzel, wenn es fehlt). "Unmittelbar" heißt, dass kein
  weiteres Element mit `data-nac-id` zwischen dem Ausgangspunkt und dem
  Kind liegt. Für jeden Eintrag:
  - `label` über `narrate` aufgelöst
  - `opens` spiegelt das Attribut `data-nac-opens`, wenn es vorhanden
    ist
  - `leaf` ist `true`, wenn `data-nac-leaf` vorhanden ist

<!-- u b19ace6221f6 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Attribute für Autoren:**

<!-- u 8c4475faabe9 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `data-nac-opens="<target-nac-id>"`: gibt an, dass dieser Knoten zu
  dem Element öffnet / hinabführt, das die Ziel-id bezeichnet. Damit
  können Agenten der Navigationskette folgen, ohne Namen zu erraten.
- `data-nac-leaf`: ausdrückliche Endmarkierung; nachgelagerte Agenten
  wissen, dass kein weiteres Hinabgehen möglich ist.

<!-- u 6a2e330ae9a8 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Fehler:** `tree` gibt für eine unbekannte rootId `[]` zurück (still
leer, kein Fehler). `context` gibt für unbekannte Plugins immer
`{ breadcrumb: [] }` zurück.

<!-- u 7a9670811789 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 17. Hilfs-Labels (v2.5 -- ERSCHIENEN in 2.5.0-alpha.5 / RFC V25-03)

<!-- u e6e2f1eecf4e | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Kanonische Auflösung von für Menschen lesbaren Labels. Eine Funktion
für Screenreader, Sprachausgabe, Sprachabläufe, Prüfprotokolle und
mobile Hilfsoberflächen.

<!-- u 2ee6d3c1ba46 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  Gibt `null` zurück, wenn das Plugin oder die nac_id nicht gefunden
  werden. Sonst das Label nach dieser strengen Vorrangfolge:

<!-- u d1332c239eaf | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  1. **`aria-label`** -- Barrierefreiheit zuerst; wird beachtet, außer
     es besteht nur aus Leerzeichen.
  2. **der sichtbare Text** -- der `textContent` des Elements, ohne
     eingebettete Unterbäume mit `data-nac-id` (die haben ihre eigene
     narrate-Auflösung; sie werden ausgeschlossen, damit die
     gesprochene Ausgabe eingegrenzt bleibt).
  3. **`data-nac-label`** -- ausdrückliche Übersteuerung durch die
     Autorin; nützlich, wenn der sichtbare Text Symbolzeichen oder
     i18n-Schlüssel enthält.
  4. **die `nac_id` als letzter Ausweg** -- der schlechteste Fall; er
     zeigt an, dass "kein Label geschrieben wurde".

<!-- u ca12e3704975 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Werte, die auf irgendeiner Stufe nur aus Leerzeichen bestehen, fallen
  auf die nächste Stufe.

<!-- u 05527df57e48 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Prüfung:** `validate_global()` darf in der Gruppe
`plugin_instance_violations` Warnungen für nac_ids in Ordnungsform
(`btn-1`, `btn-2`, ...) ausgeben, denen irgendeines der Labels der
höheren Stufen fehlt.

<!-- u 8352032c85cd | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 18. Wirkungserkennung (v2.5 -- ERSCHIENEN in 2.5.0-alpha.5 / RFC V25-04)

<!-- u 229a636ff25c | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Schließt die Lücke des "stillen Schadens": ein Agent bestätigt die
WIRKUNG einer Aktion, nicht bloß, dass der Befehl ausgegeben wurde.
Beide Primitive setzen auf `NAC.read()` auf, also funktioniert jedes
Backend aus V25-01 (postmessage, sdk-call, dom-mirror, ...).

<!-- u fbede61e05ec | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Fragt `NAC.read(plugin, statePath)` wiederholt ab, bis der
  Vergleicher etwas Wahres zurückgibt oder die Frist abläuft. Löst mit
  dem aufgelösten Wert auf; lehnt bei Ablauf mit
  `NacError('timeout', ...)` ab.

<!-- u 2f8b051e6a19 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Lesefehler während der Abfrage werden bis zur Frist erneut versucht
  (als "noch nicht beobachtbar" behandelt, nicht als harter Fehler).

<!-- u 31222acebd2a | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Optionen:
  - `timeout_ms` (Vorgabe `5000`)
  - `poll_ms` (Vorgabe `100`)
  - `comparator` (Vorgabe `(cur, want) => cur === want`)
    Bekommt `(current, expected)` und gibt einen booleschen Wert
    zurück.

<!-- u bfe42d1abbb0 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Liest den Zustand, wartet auf `actionFn()`, liest den Zustand
  erneut. Gibt beide Momentaufnahmen zurück und einen booleschen Wert
  `changed`, der über einen JSON-stringify-Vergleich berechnet wird (so
  wird auch `undefined` gegenüber einem Wert als geändert gemeldet).
  Lesefehler fallen auf `undefined` zusammen.

<!-- u 261f5079717f | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Hinweise zum Zusammensetzen:** `diff` erfasst nur die Momentaufnahme
am ANFANG und am ENDE; es beobachtet die Zwischenzustände innerhalb der
Aktion NICHT. Nimm `expect`, wenn dir wichtig ist, dass "der Zustand
irgendwann einen bestimmten Wert durchläuft".

<!-- u 88a0b938d8fe | 107 19. Headless profile -- the manifest as the surface (v | heading -->
## 19. Bildschirmloses Profil -- das Manifest als Oberfläche (v2.7)

<!-- u 928d9c18c8e6 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
Die Abschnitte 1 bis 14 adressieren Knoten. Abschnitt 15 adressiert
eine Oberfläche, die ein Knoten nicht erreichen kann. Keiner von beiden
sagt, was passiert, wenn es ÜBERHAUPT kein Dokument gibt, und 15.12.7
schickt diesen Fall hierher.

<!-- u b153ee5f21b3 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
Dieser Abschnitt fügt kein Primitiv und kein Backend hinzu. Was er sagt,
ist: der Erweiterungsvertrag IST SCHON eine Fähigkeitsschnittstelle --
ein Plugin, dessen Bindungen alle ihre Oberfläche ohne Dokument
erreichen, ist ohne Dokument bedienbar, und `plugins()` +
`describePlugin()` sind die Auflösungsoberfläche, weil sie das Manifest
lesen und niemals die Seite. Was fehlte, war nicht das Routing. Es
waren die Deklaration, die Verweigerungen und eine Sache, die wirklich
fehlte: ein Herkunftskanal, der nicht das DOM ist.

<!-- u fbfc9a592553 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
**Was das über das Protokoll entscheidet**, weil die beiden Aussagen
nicht gleichzeitig wahr sein können: NAC3 ist ein Vertrag über
FÄHIGKEITEN. Das Dokument ist seine häufigste Inkarnation, die, für die
alle Abschnitte vor der 15 geschrieben sind, und die, zu der ein
Anwender weiterhin greifen sollte, wenn eine Seite existiert -- aber es
ist nicht die Definition. Ein Name löst sich gegen das auf, was der
Vertrag sagt: einen Knoten, wo es ein Dokument gibt; einen deklarierten
Verb-, Zustands- oder Ereignispfad, wo es keines gibt.

<!-- u a674c817692d | 108 19.1 The profile is declared, and the predicate is mec | heading -->
### 19.1 Das Profil wird deklariert, und das Prädikat ist mechanisch

<!-- u 469670229052 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Ein Manifest tritt in das Profil ein, indem es es deklariert:

<!-- u b882bf1557cc | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Von den neun Backends in 15.4 erreichen drei ihre Oberfläche ohne
Dokument und sechs nicht. Das ist eine Eigenschaft dessen, was jedes
tut, keine Richtlinie:

<!-- u ec9fd021b8d2 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
| Backend | Im Profil? | Warum |
|---|---|---|
| `sdk-call` | ja | geht einen Punktpfad auf einem registrierten API-Handle oder auf dem globalen Objekt |
| `emitter-listen` | ja | abonniert den eigenen Emitter der Bibliothek |
| `synthetic-poll` | erbt | liest die beobachteten Zustandspfade neu; DOM-frei genau dann, wenn alle es sind |
| `postmessage` | nein | postet an das `contentWindow` eines iframes, das ein CSS-Selektor gefunden hat |
| `postmessage-listen` | nein | filtert `window.message` nach demselben iframe |
| `script-bridge` | nein | postet an das `contentWindow` eines iframes, das ein CSS-Selektor gefunden hat |
| `dom-mirror` | nein | liest ein DOM-Element, das ein CSS-Selektor gefunden hat |
| `same-origin-window` | nein | liest in das `contentWindow` eines iframes |
| `synthetic-mutation` | nein | beobachtet DOM-Mutationen mit einem `MutationObserver` |

<!-- u 5b35c540a85e | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Die Regeln:

<!-- u 8a1e772fc399 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
1. **Das Profil wird niemals erschlossen.** Fehlendes `headless`
   bedeutet außerhalb, und das ist jedes Manifest, das vor 2.7
   geschrieben wurde. Deklariert MUSS es ein Boolean sein: die
   Zeichenkette `"true"` ist ein Tippfehler, der das Plugin stumm
   außerhalb des Profils ließe, in das es wollte, also wird sie
   zurückgewiesen und nicht umgewandelt.
2. **Ein deklariertes Manifest wird zum Registrierungszeitpunkt
   GEPRÜFT.** `registerPlugin` MUSS mit `invalid` zurückweisen, wenn
   irgendeine Bindung ein Dokument braucht, und die schuldigen
   benennen -- die Referenzlaufzeit gibt die ganze Liste außerdem auf
   `err.dom_required` zurück. Der Anwender erfährt es auf der
   Werkbank, nicht auf einem Gerät ohne Bildschirm.
3. **Eine Zustandskette wird GANZ geprüft, nicht an ihrem ersten
   Glied.** Eine Kette, deren Rückfall ein `dom-mirror` ist,
   funktioniert in einem Browser und degradiert ohne einen zu nichts.
   Außerhalb des Profils ist das eine legitime Rückfallkette (15.6);
   darin ist es ein Deklarationsfehler.
4. **`synthetic-poll` erbt die Frage** von jedem Zustandspfad, den es
   beobachtet, und ein beobachteter Pfad, den das Manifest nicht
   deklariert, wird für sich zurückgewiesen: ein Polling über einen
   nicht deklarierten Zustand löst auf und feuert dann nie, was die
   Fehlergestalt ist, die 15.4 schon zurückweist.
5. **`profile(slug)` antwortet für JEDES registrierte Plugin**,
   deklariert oder nicht, und trennt die zwei Fragen:
   `declared_headless` ist, was das Manifest behauptet hat;
   `headless` ist, was seine Bindungen messen. Sie gehen auseinander,
   wenn ein Manifest ohne Seite funktionieren würde und es nie gesagt
   hat -- etwas, das ein Agent sinnvoll entdecken kann.
6. **Der Deskriptor trägt es.** `plugins()` und `describePlugin()`
   legen `headless` offen, sodass ein Agent, der ein Plugin entdeckt
   hat, keinen zweiten Aufruf braucht, um zu erfahren, ob es eine Seite
   benötigt.

<!-- u ec19aff6b030 | 109 19.2 Resolution without a document | heading -->
### 19.2 Auflösung ohne Dokument

<!-- u daaf45759601 | 109 19.2 Resolution without a document | prose -->
Der Namensraum dieses Profils sind die eigenen Pfade des Manifests --
Verben, Zustand, Ereignisse. Es gibt keine `data-nac-*`-Attribute, weil
es nichts gibt, worauf man sie setzen könnte.

<!-- u e6e17a367429 | 109 19.2 Resolution without a document | prose -->
Ein Agent löst daher in drei Schritten auf, und alle drei existierten
schon: `plugins()` zum Entdecken, `describePlugin(slug)` zum Lesen der
Gestalt (die Beschriftungen, Hinweise, Parameter und Einheiten von
15.11 sind das, was sie sprechbar macht), `call` / `read` /
`subscribe` zum Handeln. Es gibt keine `describe()`-Momentaufnahme,
weil es nichts zu fotografieren gibt: das Manifest IST die
Momentaufnahme, und anders als eine Seite ändert es sich nicht,
während der Agent es liest.

<!-- u 9933f1bcf7dd | 110 19.3 The DOM primitives fail closed | heading -->
### 19.3 Die DOM-Primitive verweigern geschlossen

<!-- u 825fa3a1083b | 110 19.3 The DOM primitives fail closed | prose -->
Ohne Dokument MÜSSEN die Primitive der Abschnitte 1 bis 14 mit
`no_document` verweigern -- `find`, `click`, `fill`, `describe`,
`narrate`, `tree`, `context`, `validate_global` und alles andere, das
einen Namen durch Abfragen des Dokuments auflöst. Die Verweigerung
benennt die Tür, die es gibt (`call` / `read` / `subscribe`).

<!-- u 2634f287a6b2 | 110 19.3 The DOM primitives fail closed | prose -->
Zwei Anmerkungen, weil das vorherige Verhalten schlimmer als nutzlos
war:

<!-- u e3670f12b4f6 | 110 19.3 The DOM primitives fail closed | prose -->
- Bis 2.6 warfen diese Primitive einen nackten
  `ReferenceError: document is not defined`, aus derjenigen Zeile, die
  das Dokument zufällig als erste berührte. Das ist kein Code, auf den
  ein Aufrufer verzweigen kann, und es liest sich wie ein Fehler der
  Laufzeit statt wie eine Verweigerung.
- `validate_global()` gab `{ok: true}` für einen Baum zurück, der
  nicht existiert. Ein falsches Grün ist schlimmer als ein Absturz: ein
  Bauschritt konnte eine konforme Seite melden, wo es keine Seite gab.

<!-- u 76d8e7cf4ac9 | 110 19.3 The DOM primitives fail closed | prose -->
Was das NICHT ändert: die Laufzeit dort zu importieren, wo kein
Dokument existiert -- Node, ein Worker, ein SSR-Build -- bleibt
unterstützt und bleibt stumm, so wie seit 2.2.1. Nur das AUFRUFEN eines
DOM-Primitivs verweigert, und es verweigert mit Namen.

<!-- u 5b328b845ae6 | 111 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 Bestätigung und Herkunft ohne DOM-Ereignisse

<!-- u 0d0942ab779e | 111 19.4 Confirmation and provenance without DOM events | prose -->
Die Familie `nac:plugin:*` aus 15.7 wird auf `document` verteilt. Ohne
Dokument verloren sie alle Releases bis 2.6: die Verteilung lag in einem
`try/catch`, der Aufruf meldete Erfolg, und nirgends stand, dass eine
Zeile weggeworfen worden war. Eine nicht prüfbare Handlung ist der
stille Schaden, den Abschnitt 7 beseitigen soll -- und die Laufzeit
beging ihn.

<!-- u 236c2060ddfe | 111 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` installiert einen Kanal, der nicht das DOM
  ist.** Der Empfänger bekommt `{type, detail}` mit den GLEICHEN
  Typnamen und den GLEICHEN Detailgestalten wie die DOM-Familie: der
  Kanal ändert sich, der Vertrag nicht. Es ist ADDITIV -- wo ein
  Dokument existiert, erreichen die Ereignisse es weiterhin, also nimmt
  das Installieren eines Empfängers zum Sammeln eines Prüfprotokolls
  keinem bestehenden Verbraucher etwas weg.
- **Ein Empfänger DARF NICHT werfen.** Die Wirkung ist schon
  eingetreten, wenn die Zeile ausgegeben wird, also DARF eine Laufzeit
  sie NICHT zurücknehmen und NICHT erneut versuchen. Was sie dem
  Aufrufer schuldet, ist die Zählung: eine Zeile, die an einen
  werfenden Empfänger verloren geht, wird in
  `provenanceStatus().sink_errors` gemeldet.
- **Im Profil gilt: kein Kanal, kein Aufruf.** Wenn ein Plugin
  `headless: true` deklariert und es weder ein Dokument noch einen
  Empfänger gibt, MÜSSEN `call` / `read` / `subscribe` mit
  `provenance_unobservable` verweigern, BEVOR verteilt wird. Die
  Verweigerung benennt `setEventSink` als den Ausweg.
- **Außerhalb des Profils wird der Verlust GEZÄHLT.** Ein Manifest, das
  das Profil nie deklariert hat, behält genau das Verhalten von 2.6 --
  der Aufruf geht durch und die Zeile wird weggeworfen -- aber der
  Verlust landet in `provenanceStatus().dropped`. Zählen ist der
  Boden; verweigern würde ein Update für jeden Anwender, der die
  Laufzeit heute serverseitig ausführt, zu einem brechenden Wechsel
  machen.
- **Die Bestätigung der Wirkung ist wieder die Regel von 15.12.2.** Die
  Wirkung einer Handlung wird mit dem eigenen Ereignis der Oberfläche
  bestätigt, über `emitter-listen`, oder durch Lesen deklarierten
  Zustands mit `expect` / `diff` (Abschnitt 18). Niemals mit einem
  DOM-Ereignis: es gibt keines.

<!-- u 8183dcfa95b6 | 112 19.5 What the profile does not promise | heading -->
### 19.5 Was das Profil nicht verspricht

<!-- u f07821c994ac | 112 19.5 What the profile does not promise | prose -->
- **Keine Sprache.** Erkennung und Synthese liegen außerhalb dieser
  Spezifikation (Abschnitt 11), und dieses Profil holt sie nicht
  hinein.
- **Kein Transport.** Ein bildschirmloses Plugin ist nicht automatisch
  entfernt. Wie Agent und Anwendung einander erreichen -- im selben
  Prozess, über einen Socket, durch eine Warteschlange -- gehört dem
  Anwender, genau wie bei einer Seite.
- **Es ist kein Berechtigungssystem**, aus demselben Grund, aus dem das
  DOM-Profil keines ist: ein deklariertes Verb ist ein Signal auf
  Absichtsebene, und der Server autorisiert weiterhin jeden Aufruf.
- **Es sagt nicht, dass eine Sprachanwendung bildschirmlos sein
  SOLLTE.** Eine Seite, die existiert und markiert ist, ist der
  häufige Fall und der günstigere. Dieses Profil ist für den Fall, dass
  es überhaupt keine Seite gibt.

<!-- u 270cdfa98570 | 112 19.5 What the profile does not promise | prose -->
Referenz-Plugin und Beleg: `demos/v27-headless-voice/`, gesteuert von
`scripts/run-demo-v27-headless-voice.mjs`. Es bucht einen Termin von
Anfang bis Ende in einem Prozess ohne `document` und ohne `window` und
lädt die Laufzeit aus dem veröffentlichten Paketeingang; der Beleg eines
bildschirmlosen Laufs ist eine Niederschrift und eine Prüfspur, kein
Bildschirmfoto.

<!-- u c48006682db5 | 112 19.5 What the profile does not promise | prose -->
*Dieses Dokument ist die kanonische Spezifikation von NAC3 v2.5. Die
Abschnitte 0-14 sind gegenüber v2.4 stabil unverändert. Die Abschnitte
15-18 erscheinen in v2.5; Abschnitt 19 in v2.7. Änderungen an dieser Datei sind Änderungen
der Spezifikation und erfordern einen RFC; siehe `CONTRIBUTING.md`.*
