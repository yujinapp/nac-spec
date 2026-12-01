<!-- nac3-translation-store
locale: fr
source: SPEC.md
source_version: 2.11.2
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 NAC3 -- Native Agent Contract | heading -->
# NAC3 -- Native Agent Contract

<!-- u 407f10063f17 | 1 NAC3 -- Native Agent Contract | prose -->
**Version :** 2.11.2 (stable -- la surface v2.5, les points d'extension de plugin de la v2.6 (découverte, autodescription, emitter-listen), la surface d'authenticité de la v2.7 (manifestes vérifiés par HMAC, provenance de la répartition, le validateur qui sonde, les portes de surface de 15.12, le profil sans écran), le vocabulaire de la v2.8 (45 rôles de surface, 7 alias déclarés, la table complète des événements de 6.4, et `register_role`), le vocabulaire de document de la v2.9 et les feuilles de la v2.10 : les huit rôles qui complètent une famille que ce document avait déjà déclarée, plus `declare_completion_event` -- la porte qui laisse un hôte dire quel événement accuse un rôle canonique que le protocole déclare sans aucun, et la porte de la v2.11 pour l'intérieur du canvas : la ligne du canvas de dessin en 15.12 avec l'index de l'intérieur de 15.12.8, et le raster déclaré hors périmètre)
**État :** Version stable. L'étiquette de distribution `latest` de npm pointe ici ; la section 9.1 dit ce que cela garantit et ce qu'une préversion ne garantit pas. Ce document déclare sa version en exactement un endroit, la ligne ci-dessus. Les RFC publiés et leurs preuves de Couche 2 + Couche 3 sont listés dans `README.md` et `runtime/CHANGELOG.md`.
**Licence :** Apache-2.0
**Éditeur :** Yujin (yujin.app)
<!-- u 0b1780790faf | 2 0. Purpose | heading -->
## 0. Objet

<!-- u 582895d698d2 | 2 0. Purpose | prose -->
NAC3 est un contrat entre les interfaces web et les agents qui les
pilotent. Parmi les agents : les exécuteurs vocaux, les intermédiaires
LLM, les robots RPA, les outils d'accessibilité et les exécuteurs de
tests end-to-end. Le contrat spécifie :

<!-- u 7c6c7f420b83 | 2 0. Purpose | prose -->
1. **Comment les éléments sont nommés** -- pour qu'un agent puisse
   demander « cliquer sur le bouton enregistrer » et résoudre cela
   vers un unique nœud du DOM.
2. **Comment les verbes s'appliquent** -- pour qu'un agent puisse
   appeler `NAC.click(id)`, `NAC.fill(id, value)`,
   `NAC.tab(plugin, key)`, etc., sans colle par application.
3. **Comment l'achèvement est signalé** -- pour qu'un agent sache
   quand une étape s'est terminée, avec une famille d'événements
   déterministe par rôle.
4. **Comment la provenance est préservée** -- pour qu'un système en
   aval puisse distinguer un vrai clic d'utilisateur d'un clic
   synthétisé.

<!-- u 878edf1e669e | 2 0. Purpose | prose -->
NAC3 ajoute une couche mince par-dessus le framework avec lequel vous
rendez déjà. Il ne remplace ni ARIA, ni React, ni Vue, ni votre design
system.

<!-- u c5107b92723f | 3 1. Roles | heading -->
## 1. Rôles

<!-- u 1c95af0b21ce | 3 1. Roles | prose -->
Tout élément du DOM pertinent pour un agent porte `data-nac-role`.

<!-- u bee50613ffdc | 4 1.1 Core roles | heading -->
### 1.1 Rôles du noyau

<!-- u 345f9daa4832 | 4 1.1 Core roles | prose -->
Les rôles ci-dessous sont le vocabulaire que le protocole déclare
depuis la v1.0, plus les ajouts que chaque ligne note :

<!-- u dfae9890f1ae | 4 1.1 Core roles | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `plugin` | Un module d'interface autonome (une page, un panneau, un ensemble de widgets). | `<article data-nac-plugin="invoice">` |
| `section` | Un repère à l'intérieur d'un plugin (en-tête, corps, pied, barre latérale). | `<section data-nac-role="section">` |
| `region` | Une zone nommable à l'intérieur d'une section (un groupe de cartes, une liste de résultats). | `<div data-nac-role="region">` |
| `action` | Un widget cliquable qui déclenche un verbe (bouton, lien-bouton). | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | Une entrée que l'utilisateur saisit ou bascule (texte, nombre, case à cocher, radio, date, fichier). | `<input data-nac-role="field">` |
| `option` | Une option sélectionnable dans un champ (enfant de combobox / select / groupe de radios). | `<li data-nac-role="option">` |
| `tab` | Un sélecteur de panneau commutable. **Obligatoire quand `data-nac-id` correspond à `^tab\.`** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | Un saut du fil d'Ariane. | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | Un contrôle de dépliage/repliage. | `<button data-nac-role="accordion-toggle">` |
| `step` | Un indicateur d'étape d'assistant. | `<li data-nac-role="step">` |
| `pagination-item` | Un contrôle de saut de page dans une liste paginée. | `<button data-nac-role="pagination-item">` |
| `confirm-button` | Un bouton confirmer/annuler dans une boîte de dialogue de confirmation. | `<button data-nac-role="confirm-button">` |
| `sort-control` | Un en-tête de colonne qui trie. | `<th data-nac-role="sort-control">` |
| `filter-control` | Un déclencheur de filtre de colonne. | `<button data-nac-role="filter-control">` |
| `data-table` | L'hôte d'un tableau de données (depuis 2.1). | `<table data-nac-role="data-table">` |
| `navigation` | Une région de navigation servant de repère. **Ce n'est pas un onglet.** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | La modale d'une demande de confirmation. | `<div data-nac-role="confirm-dialog">` |
| `draggable` | Un élément que l'utilisateur peut saisir et déplacer (depuis 1.6.2). | `<li data-nac-role="draggable">` |
| `drop-target` | Un endroit où un `draggable` peut être déposé (depuis 1.6.2). | `<ul data-nac-role="drop-target">` |
| `button` | **Toléré, non recommandé.** Un bouton hérité qui doit seulement être cliquable, sans contrat d'action. Le runtime le traite comme `action`. Préférez `action` avec un `data-nac-action` explicite. | `<button data-nac-role="button">` |

<!-- u 988c0b6a685f | 5 1.2 Surface roles (v2.8) | heading -->
### 1.2 Rôles de surface (v2.8)

<!-- u a4388c047bf2 | 5 1.2 Surface roles (v2.8) | prose -->
Les vingt rôles ci-dessus sont le vocabulaire que le protocole
déclarait jusqu'à la v2.7. Ce n'est pas le vocabulaire que le
protocole *utilisait* : mesuré sur cet arbre le 2026-11-25, **il y
avait 67 rôles distincts en usage et 52 d'entre eux n'étaient déclarés
nulle part** -- ni dans cette table, ni dans l'ensemble des rôles
connus du runtime, ni dans la carte des événements d'achèvement d'un
clic. Le runtime émettait déjà 121 événements `nac:*` distincts, dont
ce document nommait 16.

<!-- u 231048d67d49 | 5 1.2 Surface roles (v2.8) | prose -->
Cet écart n'était pas cosmétique. `NAC.click()` choisit l'événement
qu'il attend d'après le rôle de l'élément, et un rôle qu'il ne connaît
pas retombe sur la famille `action` -- donc un clic sur un widget qui
répond par `nac:map:marker_selected` attendait cinq secondes
`nac:action:succeeded`, dépassait le délai, et signalait que *le
widget* n'avait pas confirmé. Le protocole blâmait la page pour ne pas
parler un mot que le protocole n'avait pas.

<!-- u 26e025b5fa1f | 5 1.2 Surface roles (v2.8) | prose -->
Les rôles ci-dessous ferment cet écart. Ils sont **additifs** : rien
dans la table ci-dessus n'a changé de sens, et la promesse 3 de la
section 12 (l'ensemble des rôles canoniques ne rétrécit jamais) tient
toujours. La section 1.5 déclare les sept orthographes héritées que
cet arbre avait fait pousser, chacune associée au rôle canonique
qu'elle signifie, de sorte qu'aucun balisage qui fonctionnait ne cesse
de fonctionner.

<!-- u d049c22c52e4 | 5 1.2 Surface roles (v2.8) | prose -->
**Cartes.** L'intérieur d'une carte est dessiné, pas balisé. L'hôte
adresse ce qui lui appartient ; les pixels restent hors d'atteinte
(section 15.12).

<!-- u 6c194b68656f | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `map` | La vue d'une carte. Son propre état (centre, zoom) est lisible ; son intérieur s'atteint par les éléments ci-dessous, jamais par des coordonnées dans un id. | `<div data-nac-role="map">` |
| `map-layer` | Une couche d'une carte que l'on peut activer et désactiver. | `<li data-nac-role="map-layer">` |
| `map-marker` | Un point d'intérêt sur une carte. | `<button data-nac-role="map-marker">` |

<!-- u 9ceb27eaf8a3 | 5 1.2 Surface roles (v2.8) | prose -->
**Graphiques.** La seule famille où ce dont un agent a besoin est de
*lire*, pas d'appuyer. `chart-series` est la partie opérable ;
`chart-point` porte la donnée et est en lecture seule.

<!-- u bc59f3226da8 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `chart` | L'hôte d'un graphique. | `<figure data-nac-role="chart">` |
| `chart-series` | Une série d'un graphique. Cliquable : activer et désactiver une série est l'opération qu'un graphique offre. | `<li data-nac-role="chart-series">` |
| `chart-point` | Une donnée d'une série. Lecture seule : elle est adressable pour qu'un agent puisse lire une valeur qu'il devrait sinon déduire des pixels. | `<circle data-nac-role="chart-point">` |

<!-- u 8f10ca044288 | 5 1.2 Surface roles (v2.8) | prose -->
**Calendrier.**

<!-- u 1420c3628355 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `calendar` | L'hôte d'un calendrier. Porte son propre état de vue (mois / semaine / jour), qui change sans qu'aucun élément ne soit opéré. | `<div data-nac-role="calendar">` |
| `calendar-event` | Une entrée d'un calendrier. | `<li data-nac-role="calendar-event">` |

<!-- u 548c83ffab37 | 5 1.2 Surface roles (v2.8) | prose -->
**Arbre.**

<!-- u 58a05037409e | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `tree` | L'hôte d'un arbre. | `<ul data-nac-role="tree">` |
| `tree-node` | Un nœud d'un arbre. Son état de déploiement est `data-nac-state`, pas un rôle à part. | `<li data-nac-role="tree-node">` |
| `tree-children` | Le conteneur qui porte les enfants d'un `tree-node`. Il existe comme rôle parce qu'un sous-arbre replié est présent dans le DOM et n'est pas opérable, ce qui est exactement la distinction qu'un agent doit pouvoir faire. | `<ul data-nac-role="tree-children">` |

<!-- u a486631e029d | 5 1.2 Surface roles (v2.8) | prose -->
**Timeline.** Une timeline est généralement paginée, et c'est pour
cela que ses événements de chargement sont normatifs (section 6.4) :
un agent qui ne peut pas entendre `nac:timeline:loaded_more` signale
la première page comme si c'était tout le registre.

<!-- u 4933f83f5171 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `timeline` | Un fil chronologique. | `<ol data-nac-role="timeline">` |
| `timeline-item` | Une entrée d'une timeline. | `<li data-nac-role="timeline-item">` |

<!-- u b8b82138205f | 5 1.2 Surface roles (v2.8) | prose -->
**Carousel.** La seule famille où le protocole doit parler du temps :
un carousel avec autoplay change sans que personne ne le touche, donc
ce qu'un agent a lu il y a un instant peut cesser d'être vrai. La
section 6.4 maintient `nac:carousel:advanced` (le verbe s'est accompli)
distinct de `nac:carousel:slide_changed` (l'état s'est déplacé, et il a
pu se déplacer seul).

<!-- u 44c1490066a6 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `carousel` | Un conteneur de diapositives qui PEUT avancer tout seul. | `<div data-nac-role="carousel">` |
| `carousel-slide` | Une diapositive d'un carousel. | `<li data-nac-role="carousel-slide">` |

<!-- u 9edfa8bfe4be | 5 1.2 Surface roles (v2.8) | prose -->
**Live regions.** Ce que l'agent n'a pas demandé et dont il doit se
rendre compte quand même. Celles-ci correspondent une à une à ARIA, et
c'est voulu : `docs/ACCESSIBILITY.md` affirme que ce qui rend une
interface navigable par un agent la rend navigable par un lecteur
d'écran, et ici cela cesse d'être une phrase.

<!-- u a0ea3fbd52d5 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `status` | Une déclaration brève de l'état actuel, remplacée sur place (ARIA `role="status"`, polite). | `<span data-nac-role="status">` |
| `log` | Un registre qui ne fait que croître, où les nouvelles entrées arrivent à la fin (ARIA `role="log"`). | `<div data-nac-role="log">` |
| `toast` | Une notification transitoire qui disparaît d'elle-même. La cliquer l'écarte. | `<div data-nac-role="toast">` |
| `toast-region` | Le conteneur auquel un `toast` est ajouté. La même paire élément/conteneur que `data-table` et `row`. | `<div data-nac-role="toast-region">` |
| `banner` | Une notification qui persiste jusqu'à ce qu'on l'écarte. | `<div data-nac-role="banner">` |
| `feedback` | Le résultat d'une opération, attaché au contrôle qui l'a produit : un état, un message et une erreur facultative. Plus étroit que `status`, et lu par `NAC.read_feedback()`, ce qui est pourquoi c'est un rôle à part entière. | `<span data-nac-role="feedback">` |

<!-- u 54e246da42a7 | 5 1.2 Surface roles (v2.8) | prose -->
**Superpositions.** Une superposition crée le seul problème qu'un
agent ne peut pas contourner seul : ce qui était derrière est toujours
dans le DOM et n'est plus opérable. Un hôte qui superpose DEVRAIT
déclarer `undrivable_until` (section 19.1) sur les entrées qu'il
masque, pour qu'un refus nomme la porte au lieu de signaler un élément
caché.

<!-- u 9314531be574 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `modal` | Une superposition qui masque toute la surface derrière elle. `confirm-dialog` est le cas particulier d'un modal qui demande une confirmation ; `modal` est le cas général. | `<div data-nac-role="modal">` |
| `drawer` | Une superposition ancrée à un bord. Le seul rôle avec un état intermédiaire propre (`peek` : partiellement ouvert, et ce qui est opérable dans cet état est déclaré par l'hôte). | `<aside data-nac-role="drawer">` |
| `bottom-sheet` | Une superposition ancrée au bord inférieur. | `<div data-nac-role="bottom-sheet">` |

<!-- u 9c18297a2133 | 5 1.2 Surface roles (v2.8) | prose -->
**Contrôles dont la valeur n'est pas leur texte.** Un combobox
affiche « Argentine » et envoie `AR` ; un slider affiche une position
et envoie un nombre. Ceux-ci déclarent que le champ a des options
résolubles ou une plage numérique, ce qui dit à un agent de passer par
`NAC.options()` / `NAC.set_options_resolver()` (section 5.1.3) au lieu
de taper ce qu'il voit.

<!-- u e72cee8c354b | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `combobox` | Un champ dont le texte visible n'est pas sa valeur. | `<input data-nac-role="combobox">` |
| `listbox` | Une liste d'options dont la sélection est la valeur. Ses enfants sont des `option`. | `<ul data-nac-role="listbox">` |
| `slider` | Un contrôle de valeur continue. | `<input type="range" data-nac-role="slider">` |
| `richtext` | Un éditeur de texte riche. Ses opérations (format, lien, mention) ne sont pas des modifications de valeur et ont leurs propres événements. | `<div data-nac-role="richtext">` |

<!-- u 453155eab296 | 5 1.2 Surface roles (v2.8) | prose -->
**Onglets, étapes et accordéons : les conteneurs qui manquaient au
protocole.** Chacune de ces trois familles déclarait son *contrôle* et
non son *contenu*, donc un agent pouvait activer un onglet et n'avait
aucun moyen de nommer ce qui était apparu.

<!-- u 397c19426e94 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `tablist` | Le conteneur des contrôles `tab` (ARIA `role="tablist"`). | `<div data-nac-role="tablist">` |
| `tabpanel` | Le contenu qu'un `tab` révèle (ARIA `role="tabpanel"`). | `<section data-nac-role="tabpanel">` |
| `stepper` | Le conteneur des indicateurs `step`. | `<ol data-nac-role="stepper">` |
| `accordion-section` | Le contenu qu'un `accordion-toggle` révèle. | `<section data-nac-role="accordion-section">` |

<!-- u c31c92728c79 | 5 1.2 Surface roles (v2.8) | prose -->
**Conteneurs de navigation.** Mesuré, pas supposé : dans cet arbre
`breadcrumb` est sur un `<nav>` et `pagination-control` sur le
conteneur du pagineur, donc aucun des deux n'était une orthographe
rivale de `breadcrumb-item` / `pagination-item`. C'étaient les
conteneurs, et les conteneurs n'avaient jamais été déclarés.

<!-- u f1121cb255a1 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `breadcrumb` | Le conteneur des sauts `breadcrumb-item`. | `<nav data-nac-role="breadcrumb">` |
| `pagination-control` | Le conteneur des contrôles `pagination-item`. | `<div data-nac-role="pagination-control">` |

<!-- u 359def68c468 | 5 1.2 Surface roles (v2.8) | prose -->
**Identité, et l'état de l'interface elle-même.** Les deux derniers
sont ceux qui importent le plus à un agent et ceux qu'il a été le plus
difficile de dire : la différence entre « ce n'est pas encore chargé »,
« il n'y a rien ici, et ce n'est pas une erreur » et « ça a échoué »
est la différence entre attendre, continuer, et signaler un problème.
Aucun des quatre n'est cliquable, et aucun n'est dans la carte des
événements d'achèvement -- les y mettre ferait promettre à `click()`
un achèvement que personne n'émet.

<!-- u ad24c5e4a1f0 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `avatar` | L'identité visuelle d'une personne ou d'un compte. Lecture seule. | `<span data-nac-role="avatar">` |
| `presence-indicator` | La disponibilité d'une personne ou d'un compte. Change sans être opérée ; sa valeur est dans `data-nac-state`. | `<span data-nac-role="presence-indicator">` |
| `skeleton` | Un remplissage qui se tient là où sera le contenu réel. Signifie **pas encore chargé**, jamais « vide ». | `<div data-nac-role="skeleton">` |
| `empty-state` | L'élément montré à la place du contenu quand il n'y en a aucun. Signifie **il n'y a rien à montrer, et ce n'est pas une erreur**. | `<div data-nac-role="empty-state">` |

<!-- u bb800d052357 | 5 1.2 Surface roles (v2.8) | prose -->
**Structure.** Le dernier groupe est celui où le travail a surtout
porté sur ce qu'il NE faut PAS déclarer (les rejets sont en section
1.5). Ces sept-là sont restés parce que chacun est consommé par
quelque chose : trois sont interrogés par le runtime de référence
lui-même, un est l'hôte d'un verbe documenté, et un est la porte que
la section 15.12 a décidée.

<!-- u b7d8debe6b8a | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `list` | Une collection ordonnée. L'hôte de `NAC.reorder()`, dont l'événement d'achèvement est `nac:list:reordered`. | `<ul data-nac-role="list">` |
| `row` | Une ligne d'une `data-table`. Lue par le runtime de référence pour placer les ids des cellules. | `<tr data-nac-role="row">` |
| `menu` | Un menu contextuel. **Ce n'est pas un repère `navigation`** : un menu est transitoire et masque, un repère est permanent. | `<div data-nac-role="menu">` |
| `label` | Le nom humain d'un contrôle. Lu par le runtime de référence lorsqu'il dérive une étiquette pour un élément qui n'en a pas. | `<span data-nac-role="label">` |
| `value` | La valeur rendue d'une donnée. Lecture seule, et la raison de son existence : un agent sans écran (section 19) n'a aucun autre moyen d'adresser un nombre qui n'est qu'à l'écran. | `<strong data-nac-role="value">` |
| `paragraph` | Un bloc de prose adressable pour la lecture. Déclaré pour la même raison que `value` : sous la section 19, lire est une capacité, pas un effet secondaire d'avoir un écran. | `<p data-nac-role="paragraph">` |
| `canvas` | Un hôte dont l'intérieur **n'est pas dans le DOM**. Un rôle ne suffit pas à l'opérer : son intérieur s'atteint par le contrat d'extension de plugin de la section 15, qui est la porte que la section 15.12 a attribuée à cette surface. Déclarer `canvas` sans ce contrat serait promettre ce qui ne peut pas être livré. | `<div data-nac-role="canvas">` |

<!-- u d84bd2aa5c48 | 5 1.2 Surface roles (v2.8) | prose -->
**Document (v2.9).** Le groupe que mesurer le site de ce projet
lui-même a mis dans la table. Le générateur qui rend cette
spécification comme page NAC3 peint ces cinq-là sur chaque page qu'il
émet -- 45 677 éléments sur 526 pages, mesuré le 2026-11-27 avec le
validateur publié -- et jusqu'à la v2.9 le vocabulaire ne les avait
pas, si bien que le document qui déclare le vocabulaire était servi
balisé avec des mots qu'il ne déclarait pas. Ils sont **additifs** et
en lecture seule : la promesse 3 de la section 12 tient, et aucun
d'eux n'a d'événement d'achèvement (section 6.4).

<!-- u fed2b3d641e3 | 5 1.2 Surface roles (v2.8) | prose -->
Ils sont déclarés plutôt que dé-peints parce que la structure d'un
document est une capacité, pas une décoration. Sous la section 19,
lire n'est pas un effet secondaire d'avoir un écran : un agent sans
écran navigue la prose par titres, et `code` est la différence entre
un texte qui peut être résumé et un texte qui doit être reproduit.
`list` et `paragraph` étaient déjà déclarés, donc `list-item` et
`heading` absents, c'était une demi-famille -- et c'est pourquoi la
mesure est revenue en dizaines de milliers et non en douzaines.

<!-- u 6f49b176dcd8 | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `heading` | Un titre de section. Sa profondeur voyage dans `data-nac-level`, de sorte que les titres d'un document forment un plan qu'un agent peut parcourir sans interpréter la prose. | `<h2 data-nac-role="heading" data-nac-level="2">` |
| `list-item` | Une entrée d'une `list`. Déclaré parce que l'hôte l'était déjà et que ses entrées sont ce qu'un agent adresse. | `<li data-nac-role="list-item">` |
| `code` | Un bloc de code, ou de tout texte qui doit être lu **mot pour mot**. Lecture seule. La distinction avec `paragraph` est normative pour un lecteur : une paraphrase d'un bloc de code est fausse. | `<pre data-nac-role="code">` |
| `code-inline` | La même promesse à l'intérieur d'une ligne de prose. Déclaré séparément de `code` parce que réduire les espaces est correct pour l'un et faux pour l'autre. | `<code data-nac-role="code-inline">` |
| `note` | Un aparté : une remarque qui appartient à la page mais pas à son flux principal. Lecture seule. | `<blockquote data-nac-role="note">` |

<!-- u 0648b16c1b16 | 5 1.2 Surface roles (v2.8) | prose -->
**Les feuilles d'un hôte déclaré (v2.10).** Huit mots, et chacun
d'entre eux est le membre qui manquait à une famille que ce document
avait déjà déclarée. Chaque ligne porte la mesure de la façon dont son
concept est écrit AUJOURD'HUI dans cet arbre, prise le 2026-11-28 sur
les 307 pages suivies en dehors de `docs/`.

<!-- u 361eab6b31c0 | 5 1.2 Surface roles (v2.8) | prose -->
`data-table` et `row` étaient déclarés et `cell` et `column-header` ne
l'étaient pas -- alors que `NAC.dt_set_cell()` et `nac:dt:cell_edited`
existent depuis la v2.1, de sorte que l'implémentation lisait un
concept que le vocabulaire ne pouvait pas nommer. `menu` était déclaré
et `menu-item` non, et l'arbre avait accumulé 113 entrées écrites comme
`option`, dont la définition même en 1.1 dit *à l'intérieur d'un
champ*. `avatar` est une image spécialisée et le cas général n'avait
pas de nom, ce qui est la même forme de demi-famille qui a rendu
`list-item` et `heading` nécessaires en v2.9. Et les trois annotations
qu'un agent lit *avant* d'opérer un contrôle -- ce que compte un badge,
ce qu'explique une infobulle, jusqu'où est allé un indicateur de
progression -- n'avaient aucun mot.

<!-- u ea1f45456019 | 5 1.2 Surface roles (v2.8) | prose -->
Les huit sont **additifs** (promesse 3 de la section 12). Sept sont en
lecture seule et n'ont pas d'événement d'achèvement, donc ils figurent
dans la liste de 6.4 ; `menu-item` est celui qui est opéré, et il
répond avec le contrat `action` pour la même raison que `button`.
**Rien n'est déprécié :** une page qui écrit `option` pour les entrées
de son menu continue de fonctionner exactement comme avant.

<!-- u 1fd6e3fa2be2 | 5 1.2 Surface roles (v2.8) | prose -->
Un candidat a été considéré et **non** déclaré, et c'est consigné ici
pour que la question ne soit pas rouverte comme un oubli :
`validation-message`. Le mot pour cela est `feedback`, que
`NAC.read_feedback()` consomme déjà et que la v2.8 a gardé exprès comme
rôle à part entière. Deux mots pour un concept, c'est la dérive que les
sept orthographes de 1.5 existent pour fermer.

<!-- u f3b7cedec29f | 5 1.2 Surface roles (v2.8) | prose -->
| Rôle | Signification | Exemple |
|------|---------|---------|
| `cell` | Une valeur d'une `row`, à l'intérieur d'une `data-table`. En lecture seule en tant que rôle : une cellule modifiable est opérée par `NAC.edit_field()` ou par les verbes de table de données, qui nomment ce concept depuis la v2.1. Mesuré : 8263 `<td>` dans cet arbre, aucun d'entre eux adressable. | `<td data-nac-role="cell">` |
| `column-header` | Le nom d'une colonne. Distinct de `sort-control`, qui est un en-tête qui *trie* : un agent a besoin du nom d'une colonne pour trouver une cellule, que cet en-tête soit opérable ou non. Mesuré : 1429 `<th>`, dont exactement un portait un rôle. | `<th data-nac-role="column-header">` |
| `form` | L'unité que vise une séquence de remplissage puis d'envoi. `region` est une zone nommable et ne dit rien de l'envoi ; le contrôle qui envoie reste un `action`. Mesuré : 11 `<form>`, dont un adressable. | `<form data-nac-role="form">` |
| `menu-item` | Une entrée d'un `menu`. **Opéré :** il répond avec `nac:action:succeeded` / `nac:action:failed`. Utilisez `option` quand l'entrée est une *valeur* d'un champ (1.1) et `menu-item` quand elle déclenche quelque chose. Mesuré : 113 entrées écrites aujourd'hui comme `option`, qui continuent de fonctionner. | `<li data-nac-role="menu-item">` |
| `badge` | Un compte ou un état court attaché à un autre élément -- les trois non lus, les deux erreurs. En lecture seule, et distinct de `status`, qui est une région vivante où la page écrit des phrases. Mesuré : 256 occurrences d'une classe CSS de badge contre cinq `status` déclarés. | `<span data-nac-role="badge">` |
| `tooltip` | Une aide transitoire attachée à un contrôle : ce qu'un agent lit avant d'opérer quelque chose qu'il ne reconnaît pas. Distinct de `label` (le nom du contrôle) et de `note` (un aparté dans un document). Mesuré : 12 attributs `title=` et aucune autre orthographe, donc c'est déclaré pour les applications qui en ont une. | `<div data-nac-role="tooltip">` |
| `progress` | Jusqu'où est allée une opération, telle que la page l'énonce : un pourcentage, un compte ou une phase. En lecture seule, et ce qu'un agent qui attend une opération longue lit au lieu de sonder à l'aveugle. Mesuré : le concept n'existe pas dans cet arbre -- zéro `<progress>`, zéro `role="progressbar"`. | `<div data-nac-role="progress">` |
| `image` | Une image qui porte du sens, avec sa description dans `alt` ou `aria-label`. Le cas général d'`avatar`, qui a été déclaré en v2.8. Sous la section 19 une description est du contenu, pas de la décoration. Mesuré : zéro `<img>` dans cet arbre, et c'est pourquoi le cas général a été manqué. | `<img data-nac-role="image" alt="...">` |

<!-- u 86ae7c840023 | 6 1.3 Unknown roles | heading -->
### 1.3 Rôles inconnus

<!-- u b08cd46560d8 | 6 1.3 Unknown roles | prose -->
Les rôles absents de cette liste sont réservés pour un usage futur. Un
runtime NAC-strict DEVRAIT rejeter les rôles inconnus au moment de
l'enregistrement (v2.2). Un runtime NAC-permissive PEUT traiter les
rôles inconnus comme `action` par compatibilité ascendante (le
comportement par défaut en v1.9 et v2.0).

<!-- u 4252e24a246a | 6 1.3 Unknown roles | prose -->
Ce tableau est la liste normative, et il est publié comme donnée : le
catalogue lisible par machine à `api/latest/contract.json` porte tous
les rôles que le runtime de référence accepte, chacun marqué par
`declared_in_spec_table` pour que les deux listes puissent être
comparées sans lire de prose. Elles concordent à la v2.5. Toute
divergence future est visible dans ce marqueur plutôt que cachée dans
une différence d'opinion entre un document et une implémentation.

<!-- u 1f17ca5ff263 | 7 1.4 Registering a role (v2.8) | heading -->
### 1.4 Enregistrer un rôle (v2.8)

<!-- u b78da57c7ca2 | 7 1.4 Registering a role (v2.8) | prose -->
Les sections 1.1 et 1.2 sont un vocabulaire **fermé**, et la section
1.3 dit ce qu'un runtime fait d'un mot qui n'y figure pas. Cette
fermeture est ce qui rend un rôle digne d'être lu : un agent qui
rencontre `data-nac-role="action"` sait ce que cela signifie sans
demander à la page.

<!-- u 7f336908fc0b | 7 1.4 Registering a role (v2.8) | prose -->
Cela voulait aussi dire qu'étendre le vocabulaire exigeait d'éditer ce
document, le runtime de référence, le validateur statique et neuf
traductions -- donc personne en dehors de ce dépôt ne pouvait le
faire. Ce n'est pas une limite théorique. C'est la cause mesurée des
cinquante-deux rôles non déclarés que cette version a absorbés :
quelqu'un avait besoin d'un mot, la seule porte ouverte était de
l'écrire dans le HTML, et aucune règle ne comparait le balisage au
vocabulaire, donc cela a marché pendant quatre ans.

<!-- u a047a5f0a81e | 7 1.4 Registering a role (v2.8) | prose -->
À partir de la v2.8 il y a une porte :

<!-- u 0871780942cd | 7 1.4 Registering a role (v2.8) | prose -->
À partir de cet appel, au sein de cette page : le validateur de
manifestes accepte le rôle au lieu de signaler
`manifest_role_unknown`, `NAC.click()` attend `nac:gantt:bar_moved` au
lieu de retomber sur la famille `action` et de dépasser le délai, et
`NAC.roles()` signale le rôle avec `source: "registered"`, de sorte
qu'un consommateur peut toujours dire de quelle moitié du contrat
vient un mot.

<!-- u e022136a3b62 | 7 1.4 Registering a role (v2.8) | prose -->
Un enregistrement est refusé, en levant, quand le nom est un rôle
canonique (une page n'a pas le droit de redéfinir `action` : un agent
qui a fait confiance au sens que le protocole lui donne lirait un
contrat différent sur chaque page), quand c'est un alias déclaré de la
section 1.5, quand le nom ne respecte pas `^[a-z][a-z0-9-]*$`, ou
quand un événement d'achèvement n'est pas un nom `nac:`. Enregistrer
le même rôle deux fois avec la même définition est idempotent -- une
page qui enregistre à chaque rendu ne doit pas échouer au second.
L'enregistrer avec une définition *différente* lève, parce que deux
définitions d'un mot est précisément la dérive que ce registre existe
pour empêcher.

<!-- u d1e85319019d | 7 1.4 Registering a role (v2.8) | prose -->
**La moitié statique, et pourquoi elle n'est pas facultative.** Un
rôle enregistré n'existe que tant que la page est chargée, et
`npx nac3 lint` tourne sans page : il lit des fichiers. Un rôle
déclaré en JavaScript lui est invisible, donc le lint signalerait une
page comme fautive pour avoir utilisé un rôle que cette page déclare
elle-même. Faire exécuter par le lint la page qu'il valide n'est pas
une option -- un validateur qui exécute son sujet a cessé d'être un
validateur. Alors une page qui enregistre des rôles les déclare une
seconde fois, dans un `nac3.roles.json` que le lint peut lire :

<!-- u aab466dca5b7 | 7 1.4 Registering a role (v2.8) | prose -->
Deux déclarations d'un même fait, c'est exactement l'asymétrie
producteur/consommateur que le reste de cette version s'est employé à
retirer, donc cela n'est pas laissé à la bonne volonté : le lint
signale `role_registration_undeclared` quand une page appelle
`register_role` pour un rôle que son `nac3.roles.json` ne porte pas,
et `role_registration_orphan` dans l'autre sens. Un rôle enregistré
est **de la portée de la page** : ce n'est pas une proposition
d'ajouter un mot à ce document, et il ne porte aucune des garanties de
stabilité de la section 12.

<!-- u 734e152fd57e | 8 1.4.1 Declaring a completion event (v2.10) | heading -->
### 1.4.1 Déclarer un événement d'achèvement (v2.10)

<!-- u 41c687857bd6 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
La section 6.4 nomme les rôles canoniques qui **n'ont pas d'événement
d'achèvement propre**, et dit que l'absence fait partie du contrat et
n'est pas un oubli. C'est le cas -- et cela avait un coût que personne
n'avait mesuré jusqu'au 2026-11-28 : des soixante-dix rôles de la v2.9,
vingt-quatre avaient un événement d'achèvement et quarante-six non, et
cinq de ces quarante-six sont cliquables dans n'importe quelle
application réelle -- `row`, `list-item`, `menu`, `chart-point`,
`timeline-item`. Un agent qui cliquait sur l'un d'eux attendait
`default_timeout_ms` en entier, cinq secondes, et recevait ensuite un
refus.

<!-- u f4e4d363aed8 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Le refus était **correct**. Ce protocole n'a pas d'événement pour la
sélection d'une ligne, et en déclarer un ici aurait été le défaut le
pire : un événement que ce document nomme et que le runtime n'émet pas
est exactement ce qu'une exécution de conformité doit refuser
(section 10), et dans ce dépôt un verrou le refuse.

<!-- u a86df460786c | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
C'est l'hôte qui sait quel événement son widget déclenche. Le contrat
d'achèvement reçoit donc le même genre de porte que le vocabulaire des
rôles a reçu en 1.4 :

<!-- u 9c2c6c686448 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Au plus deux événements sont gardés, le succès puis l'échec, qui est la
forme de chaque ligne de 6.4. La déclaration est de la **portée de la
page**, comme un rôle enregistré : ce n'est pas une proposition de
déplacer un mot dans ce document, et elle ne porte aucune des garanties
de stabilité de la section 12. `NAC.roles()` la rapporte sous
`host_click_events`, à part de `click_events` pour qu'un consommateur
n'ait jamais à deviner de quelle moitié du contrat vient une réponse.

<!-- u a8c336f77769 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**Ce qu'il refuse, et pourquoi chaque refus n'est pas négociable :**

<!-- u f6ed924eb9b3 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
* un rôle qui **a déjà** un événement d'achèvement canonique. Une page
  qui pourrait redéfinir ce que `click()` signifie pour `tab`
  publierait un autre protocole sous le même nom -- la même chose que
  1.4 refuse un niveau plus haut.
* un rôle qui **n'est pas canonique** du tout. C'est la porte de 1.4,
  qui porte aussi le nom du rôle, sa description et le
  `nac3.roles.json` que le validateur statique peut lire ; arriver ici
  à la place sauterait les trois.
* un **nom d'événement qui n'est pas `nac:*`**. Un événement
  d'achèvement qui n'appartient pas à ce protocole ne peut être attendu
  par rien de ce qui le parle.
* une **liste vide**. Ne rien déclarer n'est pas une déclaration, et
  l'accepter en silence laisserait l'appelant croire que l'attente de
  cinq secondes avait été corrigée.

<!-- u 12ff9a8e9700 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Redéclarer le même rôle avec les mêmes événements est idempotent --
une page qui déclare à chaque rendu ne doit pas échouer au second.
Le redéclarer avec des événements **différents** lève : deux réponses à
*qu'est-ce qui accuse ce rôle* sur une page, c'est la dérive que cette
porte existe pour éviter.

<!-- u d4a731fb1b76 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Ce verbe ne touche aucun élément, donc il fonctionne sous le profil
sans écran de la section 19. Il émet `nac:completion_event_declared`
(6.4), pour la même raison que 1.4 émet `nac:role_registered` : une
déclaration qui ne laisse pas de trace est invisible pour un audit
(section 7).

<!-- u d7c8eb6de300 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**Ce qui n'a pas changé.** Un hôte qui ne déclare rien obtient
exactement le comportement de la v2.9 : `click()` clique toujours,
écoute toujours la famille `action`, et dit toujours dans son délai
dépassé laquelle des deux choses s'est produite. Cette version ajoute
une porte ; elle ne déplace pas un comportement par défaut.

<!-- u d767e35941ab | 9 1.5 Declared aliases | heading -->
## 1.5 Alias déclarés

<!-- u d8e590d1e1c4 | 9 1.5 Declared aliases | prose -->
Sept orthographes étaient en usage dans cet arbre pour des rôles qui
avaient déjà un nom, ou pour des concepts qui ne sont pas des rôles.
Elles sont déclarées ici plutôt que supprimées, pour la raison que
donne la section 12 : une orthographe qui a fonctionné un jour
continue de fonctionner. Le runtime résout un alias vers son rôle
canonique avant que quoi que ce soit d'autre ne le regarde ; le lint
statique signale `dom_role_legacy_spelling` (sévérité `warn`) pour
qu'un arbre puisse être migré exprès plutôt que d'un coup.

<!-- u edefdbe27ed3 | 9 1.5 Declared aliases | prose -->
| Orthographe en usage | Rôle canonique | Pourquoi ce n'est pas un rôle à part entière |
|-----------------|----------------|----------------------------|
| `treenode` | `tree-node` | Tout rôle canonique de plus d'un mot de la section 1 porte un trait d'union (`breadcrumb-item`, `accordion-toggle`, `sort-control`, `data-table`, `drop-target`). L'orthographe sans trait d'union était l'exception, pas un concept différent. |
| `timeline-entry` | `timeline-item` | Le suffixe `-item` est déjà canonique deux fois (`breadcrumb-item`, `pagination-item`). Un suffixe pour « un de ceux-là », pas deux. |
| `input` | `field` | `field` est le rôle canonique pour tout ce que l'utilisateur tape ou bascule, et il l'est depuis la v1.0. |
| `textbox` | `field` | Idem. Le nom du rôle en ARIA est `textbox` ; le nom du rôle en NAC3 est `field`, et la section 1 est l'autorité sur les noms de rôle de NAC3. |
| `panel` | `region` | Une zone nommable à l'intérieur d'une section est une `region`. `panel` en était un second mot. |
| `fab` | `action` | Un bouton d'action flottant est un bouton. Où il flotte est de la présentation ; le contrat est `action`. |
| `dropzone` | `drop-target` | `drop-target` est canonique depuis la 1.6.2 et c'est ce que `NAC.drag_drop()` résout. |

<!-- u 1e41a0c18441 | 9 1.5 Declared aliases | prose -->
Deux candidats ont été **refusés comme alias et conservés comme
rôles**. `label` avait l'air d'être de la présentation, et puis la
mesure a montré que le runtime de référence interroge
`[data-nac-role="label"]` pour dériver un nom pour un élément qui n'en
a pas. Un rôle que l'implémentation lit fait partie du contrat même si
le document ne le dit pas, ce qui est la règle 10 de
`docs/WORKING_AGREEMENT.md` appliquée à un rôle au lieu d'une phrase.
Et `feedback`, qui avait l'air d'un second mot pour `status` jusqu'à
ce que la même mesure trouve `NAC.read_feedback()` ---un verbe publié,
depuis la v1.3--- qui filtre dessus. La même mesure a conservé `row`,
`toast`, `toast-region` et `banner`.

<!-- u 8dacbd939348 | 9 1.5 Declared aliases | prose -->
Quatre concepts ont été écartés d'emblée plutôt que transformés en
alias, parce que rien dans l'arbre ne les utilisait et leur inventer
un rôle aurait été le contraire de ce travail : un pixel, une
coordonnée, un décalage de vue et une image sont des **arguments**,
pas des noms. La section 15.12 l'a déjà décidé : un instant, une
coordonnée ou une aire voyagent comme argument d'un verbe et jamais
comme partie d'un id.

<!-- u ae2acf06f5be | 10 2. Names | heading -->
## 2. Noms

<!-- u d732bc7953d1 | 10 2. Names | prose -->
Tout élément résoluble par un agent porte `data-nac-id`. L'id est :

<!-- u 4984c2cad541 | 10 2. Names | prose -->
- **Un chemin pointé** (par exemple `deals.list.row.42.actions.delete`).
  Les points séparent des niveaux sémantiques ; le runtime ne les
  interprète pas, mais les humains et les LLM si.
- **Unique globalement dans la portée d'un `data-nac-plugin`.** Deux
  plugins différents PEUVENT partager un id ; le runtime résout par le
  couple `(plugin, id)`.
- **Stable entre les rendus successifs.** Les frameworks qui produisent
  un nouvel id à chaque rendu (hachages aléatoires, compteurs
  d'instance) cassent le contrat.
- **Stable entre les refontes de l'interface.** Un bouton passe de la
  barre d'outils à un menu déroulant ; son id DOIT rester le même.

<!-- u 889014ee5ece | 10 2. Names | prose -->
Préfixes d'id réservés (depuis 2.1) :

<!-- u 1c4cc568753b | 10 2. Names | prose -->
| Préfixe | Réservé pour |
|--------|--------------|
| `tab.` | Boutons d'onglet. Le rôle DOIT être `tab`. |
| `modal.` | Éléments de portée modale. Le rôle est celui du widget feuille. |
| `field.` | Forme abrégée d'un champ de formulaire. Le rôle DOIT être `field` ou `option`. |
| `confirm.` | Boîtes de dialogue de confirmation. |

<!-- u 3a3ce6b9816d | 11 2.5 The attribute vocabulary (v2.10) | heading -->
## 2.5 Le vocabulaire d'attributs (v2.10)

<!-- u 904c0d8ca09a | 11 2.5 The attribute vocabulary (v2.10) | prose -->
`data-nac-*` est réservé à ce protocole. Les deux tableaux ci-dessous
déclarent tous les attributs que le runtime de référence lit sur un
document ou écrit sur un document, et ensemble ils constituent le
vocabulaire d'attributs complet de cette version -- au même sens où la
section 1 est le vocabulaire de rôles complet.

<!-- u a9bd535d3def | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Un attribut absent de ces tableaux ne fait pas partie du contrat : le
runtime ne le lit pas, et une version ultérieure PEUT prendre ce nom.

<!-- u a818a8bc19fe | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Seuls `data-nac-id` (section 2) et `data-nac-role` (section 1) sont
obligatoires sur un élément résoluble par un agent. Tous les autres
attributs sont optionnels et lus par la seule primitive qui en a
besoin, nommée dans sa ligne.

<!-- u 3d5da5dc2b7f | 11 2.5 The attribute vocabulary (v2.10) | prose -->
**Pourquoi cette section existe, et ce qu'elle ne change pas.**
Jusqu'à la 2.10 ce document nommait onze attributs `data-nac-*` dans
de la prose au passage alors que le runtime en lisait quarante-quatre,
de sorte qu'un adoptant qui écrivait `data-nac-value` -- que `click()`
lit pour décider si le `nac:field:changed` qui suit appartient à
l'élément cliqué -- dépendait de quelque chose que le contrat n'avait
jamais promis. Déclarer ce que le runtime lisait déjà ne change aucun
comportement : un document écrit contre la 2.9 se comporte à
l'identique. `scripts/check-attribute-registries.mjs` confronte ces
tableaux avec la source du runtime et avec le tableau `attributes` de
l'API de contrat publiée, dans les deux sens.

<!-- u 25ff6d91687d | 12 2.5.1 Attributes the runtime reads | heading -->
### 2.5.1 Attributs que le runtime lit

<!-- u b123aa59d069 | 12 2.5.1 Attributes the runtime reads | prose -->
| Attribut | Ce qu'il porte |
|---|---|
| `data-nac-a11y-hint` | Des étiquettes d'indice séparées par des barres que le pont ARIA localise vers une région vivante. Cette table déclare l'attribut ; le vocabulaire des étiquettes et son ordre de priorité n'existent que dans le runtime. |
| `data-nac-a11y-hint-span-id` | L'id du span de région vivante qui porte l'indice de cet élément. Maintenu par le runtime : il est créé quand il manque. |
| `data-nac-action` | Le verbe qu'applique un élément `action` (section 3). |
| `data-nac-braille-label` | Une étiquette propre au braille. `describe()` la rapporte comme `braille_label`. |
| `data-nac-cell` | Sur une cellule d'une `data-table`, l'id de la colonne à laquelle elle appartient. `dt_set_cell()` résout par lui. |
| `data-nac-default-hidden` | Présent sur un élément que la restauration d'un instantané DOIT masquer à nouveau. |
| `data-nac-default-state` | La valeur de `data-nac-state` à laquelle la restauration d'un instantané ramène l'élément. |
| `data-nac-default-value` | La valeur de champ à laquelle la restauration d'un instantané ramène l'élément. |
| `data-nac-drag-accept` | Les types de glisser qu'une cible de dépôt accepte : `*`, ou une liste séparée par des virgules. |
| `data-nac-drag-type` | Le type de glisser que porte un élément `draggable`. |
| `data-nac-drop-placeholder` | Un sélecteur du marqueur qu'une cible de dépôt affiche pendant qu'un glisser la survole. |
| `data-nac-end` | L'instant de fin d'un `timeline-item`. |
| `data-nac-error` | L'erreur qu'un élément signale actuellement. `describe()` la rapporte. |
| `data-nac-field-type` | Le type de saisie d'un `field` (`text`, `tag-input`, ...). `fill()` et le validateur le lisent tous les deux. |
| `data-nac-focus-pulse` | Présent pendant que le runtime fait pulser le focus sur un élément ; sa propre feuille de style le sélectionne. Maintenu par le runtime. |
| `data-nac-id` | Le nom résoluble par un agent (section 2). OBLIGATOIRE. |
| `data-nac-label` | L'étiquette explicite de l'auteur (sections 2 et 17). |
| `data-nac-lat` | La latitude d'un marqueur de carte. |
| `data-nac-leaf` | Présent quand un noeud d'arbre n'a pas d'enfants (section 16). |
| `data-nac-level` | La profondeur d'un noeud d'arbre ou d'accordéon. |
| `data-nac-lng` | La longitude d'un marqueur de carte. |
| `data-nac-opens` | Le slug enfant qu'ouvre un noeud d'arbre (section 16). |
| `data-nac-ordering` | L'ordre d'un fil. Vaut `newest_first` en son absence. |
| `data-nac-plugin` | La portée de plugin à laquelle un élément appartient (sections 1 et 2). |
| `data-nac-plugin-bus` | `enabled` quand l'instance de plugin accepte les événements livrés par le bus. |
| `data-nac-plugin-id` | L'id d'instance qui garde distinguables deux montages d'un même plugin. Un slug sur plus d'une racine sans lui lève `duplicate_plugin_no_instance_id`, voir la section "Runtime : `NAC.validate_global()`" (10.1). |
| `data-nac-plugin-state` | L'état de préparation d'une racine de plugin : `idle` ou `ready`. |
| `data-nac-position` | Le bord depuis lequel un tiroir s'ouvre. Vaut `right` en son absence. |
| `data-nac-role` | Le rôle (section 1). OBLIGATOIRE. |
| `data-nac-scope` | La portée de résolution qu'un ancêtre déclare pour la dérivation brownfield. |
| `data-nac-severity` | La sévérité d'un toast ou d'un élément de retour. Vaut `info` en son absence. |
| `data-nac-shadow` | `closed` quand la racine shadow de l'élément est fermée (section 5). |
| `data-nac-skip-reason` | OBLIGATOIRE avec `data-nac-validate="skip"` : pourquoi la validation est sautée. |
| `data-nac-soft` | `true` sur une modale qui ne bloque pas la surface en dessous. |
| `data-nac-start` | L'instant de début d'un `timeline-item`. |
| `data-nac-state` | L'état courant de l'élément (sections 1 et 6). Écrit par l'auteur avec sa valeur initiale, puis maintenu par le runtime. |
| `data-nac-tab` | Le slug d'onglet auquel un panneau appartient. |
| `data-nac-ts` | L'horodatage d'un élément de fil. |
| `data-nac-validate` | `skip` sort un élément de la validation, et alors `data-nac-skip-reason` est obligatoire. |
| `data-nac-value` | La valeur que porte un élément. `click()` la met en cache pour que le `nac:field:changed` qui suit puisse être apparié à l'élément cliqué, même si l'élément se détache avant. |
| `data-nac-verb` | Nommé dans le filtre d'attributs du MutationObserver de plugins : un changement le fait relire la racine du plugin. |
| `data-nac-was-expanded` | Présent sur un noeud d'accordéon qui revient à `expanded` après qu'une ouverture exclusive a fermé les autres. |
| `data-nac-x` | La coordonnée x d'un `chart-point`. |
| `data-nac-y` | La coordonnée y d'un `chart-point`. |

<!-- u 3a526cc98331 | 13 2.5.2 Attributes the runtime writes | heading -->
### 2.5.2 Attributs que le runtime écrit

<!-- u cedc1e1884c1 | 13 2.5.2 Attributes the runtime writes | prose -->
Réservés. Le runtime les inscrit sur le document ; un auteur NE DOIT
PAS les écrire, et aucune primitive ne les relit.

<!-- u 0d96eb56513a | 13 2.5.2 Attributes the runtime writes | prose -->
| Attribut | Ce que le runtime y inscrit |
|---|---|
| `data-nac-date` | La date que représente une cellule de calendrier. |
| `data-nac-irreversible` | Posé par la dérivation brownfield sur une action qu'elle a jugée irréversible. |
| `data-nac-parent` | La chaîne d'ancêtres que la dérivation brownfield a enregistrée pour un élément. |
| `data-nac-peek-pct` | La hauteur à laquelle un tiroir entrouvert a été ouvert. |
| `data-nac-section-visited` | Posé pendant 1500 ms après `go_to_section()` pour que le CSS de l'hôte puisse mettre en valeur une section même quand le défilement ne fait rien. |
| `data-nac-view` | La vue qu'affiche un calendrier. |
| `data-nac-zoom` | Le zoom auquel un marqueur de carte a été placé. |

<!-- u 2a54888e0697 | 14 3. Verbs | heading -->
## 3. Verbes

<!-- u d70d8aad531c | 14 3. Verbs | prose -->
Un élément avec `data-nac-role="action"` PEUT porter
`data-nac-action="<verb>"` nommant ce qu'il fait. Le verbe est un
identifiant libre en snake-case convenu entre l'hôte et l'agent.
Verbes courants :

<!-- u 746c48370f66 | 14 3. Verbs | prose -->
`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

<!-- u 956edf53a876 | 14 3. Verbs | prose -->
`NAC.click_by_verb(plugin, verb)` résout un verbe vers l'unique action
sous ce plugin et clique dessus. Plusieurs actions partageant le même
verbe sous un même plugin est une erreur de manifeste (lint :
`duplicate_verb`).

<!-- u 28e680935920 | 15 4. Manifest | heading -->
## 4. Manifeste

<!-- u 6b623deee5e0 | 15 4. Manifest | prose -->
Tout plugin PEUT enregistrer un manifeste via :

<!-- u d0d1394734ea | 15 4. Manifest | prose -->
Le manifeste est la source de vérité côté agent. Un intermédiaire LLM
qui décide que « l'utilisateur a dit "guardar" » consulte le manifeste
du plugin, y trouve le verbe `save` et émet
`NAC.click_by_verb('invoice', 'save')`.

<!-- u a6be4d566708 | 16 4.1 Required fields | heading -->
### 4.1 Champs obligatoires

<!-- u d190057894b0 | 16 4.1 Required fields | prose -->
- `plugin_slug` -- correspond au `data-nac-plugin` de l'élément hôte.
- `nac_version` -- la version de NAC3 avec laquelle ce manifeste
  prétend être conforme. Le runtime rejette les manifestes qui
  revendiquent une version supérieure à la sienne.

<!-- u 58cac67a09e6 | 17 4.2 Optional fields | heading -->
### 4.2 Champs facultatifs

<!-- u 87ea0145c2ce | 17 4.2 Optional fields | prose -->
- `elements[]` -- le catalogue des widgets nommés. Chaque entrée DOIT
  avoir `id` et `role`.
- `tabs[]` -- un tableau de premier niveau distinct, pour les onglets.
  Équivaut à des entrées de `elements[]` avec `role:'tab'`. Les deux
  formes sont valides.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` -- des
  sous-collections typées ; même sémantique que `elements[]` filtré par
  rôle. Les démos choisissent la forme la plus lisible pour un humain.

<!-- u 861bb13de4fc | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | heading -->
#### `undrivable_until` -- une surface sous verrou, déclarée (2.7.0)

<!-- u 028323761f17 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Une entrée de `elements[]` PEUT porter `undrivable_until: '<nac_id>'` :
l'id de l'élément qu'il faut actionner avant celui-ci. C'est la
déclaration honnête d'une surface qui est peinte et déclarée mais qui
vit derrière un panneau fermé, un tiroir replié ou une étape qui n'a
pas encore été atteinte.

<!-- u 3b4fa5a36825 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Trois choses en découlent, et aucune ne relâche quoi que ce soit :

<!-- u f19302d0ce42 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
- `NAC.click()` **refuse** toujours l'élément tant qu'il est caché. Il
  est réellement inatteignable, et prétendre le contraire est le
  dommage silencieux que ce protocole existe pour supprimer. Ce qui
  change, c'est le refus : `NacError('hidden')` porte désormais
  `.gate` et un message nommant l'id à actionner d'abord, et
  `nac:command:rejected` porte la même chose dans `detail.gate`.
- `NAC.validate_global({probe: true})` cesse de le signaler comme
  `nac_id_declared_not_reachable` et le signale dans le seau `gated`
  sous `nac_id_undrivable_until_gate` (sévérité `info`), ce qui n'est
  pas un constat (section 10.1).
- la déclaration est **vérifiée**. Si `undrivable_until` nomme un id
  qui n'est pas une entrée utilisable -- aucun manifeste ne le
  déclare, il n'est pas monté, il est sur deux noeuds et alors
  `find()` choisit selon l'ordre du document, ou il est lui-même
  inatteignable -- le validateur signale
  `nac_id_undrivable_gate_unusable` avec la sévérité **error**, et
  `gate_problem` dit laquelle des quatre. C'est un constat plus dur
  que l'avertissement qu'il remplace. Une entrée promise qui ne
  s'ouvre pas est pire que rien promis du tout, car un agent
  l'attendra.

<!-- u 0256a2626323 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Sans le champ rien ne change, donc chaque manifeste publié avant la
2.7.0 garde le comportement qu'il avait. Le champ a été ajouté parce
que la page d'accueil de ce projet n'avait aucun moyen de l'exprimer :
le sondage a signalé sept constats corrects et inutiles pour un
panneau de chat fermé exprès, et les seules autres options étaient de
cesser de déclarer la surface -- pire pour l'agent -- ou de cesser de
la peindre jusqu'à l'ouverture, ce qui revient à réécrire un widget
publié (audit N-39).

<!-- u 3a8b6f4f8129 | 19 4.3 i18n | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 19 4.3 i18n | prose -->
Tout `label_i18n` DOIT couvrir les 10 locales de NAC3 :

<!-- u fa9df7559758 | 19 4.3 i18n | prose -->
`i18n_strict: 'permissive'` sur `NAC.autoRegister.watch()` autorise une
couverture partielle pendant une migration brownfield ; les manifestes
de production devraient livrer les 10 locales.

<!-- u 8e091f9449e8 | 19 4.3 i18n | prose -->
**La chaîne de repli, lorsque la couverture est partielle (normative
depuis la 2.7.0).** Un manifeste qui couvre les 10 locales n'atteint
jamais cette règle ; un qui ne les couvre pas, si. Lorsqu'on lui
demande un libellé dans une locale que la carte ne porte pas, le
runtime répond dans cet ordre : **la locale demandée, puis `es`, puis
`en`, puis la première locale que la carte porte**, et seulement
ensuite la clé elle-même. L'ordre n'est pas alphabétique et ne met
pas l'anglais en premier : c'est l'ordre que le runtime de référence
résout depuis la 2.0, écrit ici parce que pendant deux ans il n'a
vécu que dans le code, et un ordre de résolution non documenté est un
coup de dés qu'un adoptant découvre en production (décision D-14).
Cela ne contredit pas la section 4.3.2 : cette section traite de la
langue de CE DOCUMENT, non de la chaîne que sert le catalogue propre
d'un hôte.

<!-- u 672b32007192 | 20 4.3.1 What the ten locales are a requirement ON | heading -->
#### 4.3.1 Sur quoi porte l'exigence des dix locales

<!-- u e01d2e357587 | 20 4.3.1 What the ten locales are a requirement ON | prose -->
L'exigence ci-dessus porte sur le **manifeste de l'adoptant** : la
table `label_i18n` qu'un agent lit pour nommer un élément dans la
langue de l'utilisateur. Elle ne porte PAS sur la langue de ce
document, et rien dans NAC3 n'oblige une implémentation à publier sa
propre documentation en dix langues.

<!-- u 6345c3141c02 | 21 4.3.2 Normative language of this specification | heading -->
#### 4.3.2 Langue normative de cette spécification

<!-- u 0496b01c0221 | 21 4.3.2 Normative language of this specification | prose -->
Le texte normatif de NAC3 est l'**anglais** : le `SPEC.md` à la racine
du dépôt de la spécification, rendu à
`https://yujin.app/nac-spec/SPEC.html`.

<!-- u 5ac523ec3a00 | 21 4.3.2 Normative language of this specification | prose -->
La spécification est aussi publiée sous forme de traductions
automatiques dans `i18n/<locale>/SPEC.md`. Ces traductions sont **non
normatives**. Chacune déclare, dans une bannière que le lecteur voit et
dans un frontmatter lisible par machine, quelle révision anglaise elle
traduit et quelle part elle en couvre ; la bannière est obligatoire, et
une traduction publiée sans bannière est un défaut de la publication,
pas de la traduction. Lorsqu'une traduction et le texte anglais
divergent, c'est le texte anglais qui fait foi, et une revendication de
conformité est une revendication face au texte anglais.

<!-- u 22e3daff7a29 | 21 4.3.2 Normative language of this specification | prose -->
Une traduction en retard sur l'anglais **ne bloque jamais la
publication de l'anglais**. Le texte normatif sort quand il est prêt ;
une traduction périmée est signalée, unité par unité, et la version
part. Neuf artefacts automatiques n'ont pas de droit de veto sur le
document qu'ils traduisent. Jusqu'à la 2.5.1 les neuf couvraient 34 des
83 sections et rien ne le disait ; elles sont désormais produites depuis
un magasin par locale, et la procédure est
`docs/TRANSLATION_PASS.md`.

<!-- u a168e1e445ba | 22 5. Public API | heading -->
## 5. API publique

<!-- u e99a6820076b | 23 5.1 Imperative | heading -->
### 5.1 Impérative

<!-- u 935555476ddb | 24 5.1.1 Conformance helper (v2.2) | heading -->
### 5.1.1 Aide à la conformité (v2.2)

<!-- u 61773eab5781 | 24 5.1.1 Conformance helper (v2.2) | prose -->
`NAC.bindAction(el, handler, ctx)` est la façon conforme à la
spécification de brancher un gestionnaire de clic. Il émet
`nac:action:succeeded` (ou `:failed`) automatiquement après l'exécution
du gestionnaire (synchrone, exception ou Promise). Il renvoie une
fonction de détachement. Utilisez-le au lieu d'un
`addEventListener('click', ...)` brut dès que l'hôte le permet ; le code
brownfield peut continuer à émettre l'événement à la main comme avant.

<!-- u f3cb221e90bf | 25 5.1.3 Field editor (v2.3) | heading -->
### 5.1.3 Éditeur de champ (v2.3)

<!-- u d53a2b25eb60 | 25 5.1.3 Field editor (v2.3) | prose -->
`NAC.edit_field(nac_id)` ouvre une modale qui permet à une personne (ou
à un agent en son nom) de modifier n'importe quel champ texte avec des
outils de style traitement de texte :

<!-- u 7bdd9e99f71e | 25 5.1.3 Field editor (v2.3) | prose -->
La modale s'enregistre sous `plugin_slug='nac_editor'` avec ces verbes
appelables depuis NAC3 :

<!-- u 223097f9e322 | 25 5.1.3 Field editor (v2.3) | prose -->
| Verbe | Effet |
|------|--------|
| `select_word` | sélectionner le mot à l'emplacement du curseur |
| `select_sentence` | sélectionner la phrase à l'emplacement du curseur |
| `select_all` | ctrl-A à l'intérieur de l'éditeur |
| `replace` | remplacer la sélection par le texte fourni |
| `delete_selection` | supprimer la sélection courante |
| `ai_correct_syntax` | POSTer la valeur courante vers l'intermédiaire LLM avec l'invite système "fix grammar + spelling, return only fixed text" ; remplacer la valeur par la réponse |
| `save` | réécrire dans le champ source, dispatcher les événements input et change, fermer |
| `cancel` | abandonner, fermer |

<!-- u 9b5784a95c17 | 25 5.1.3 Field editor (v2.3) | prose -->
Échap ferme (annule). Ctrl/Cmd+Entrée enregistre. Un clic sur le fond
de la surcouche annule.

<!-- u 4a9ebc2b57dd | 25 5.1.3 Field editor (v2.3) | prose -->
La section 13 de la spécification formalisera le contrat en v2.3 ; le
runtime v2.2 livre une implémentation de référence fonctionnelle pour
que les adoptants puissent la brancher dès aujourd'hui. Disponible sur
n'importe quel champ via :

<!-- u 8aff4d81ab57 | 26 5.1.4 Action payload + invoke (v2.3) | heading -->
### 5.1.4 Charge utile d'action + invoke (v2.3)

<!-- u 8dbd703fb6af | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
Les actions de NAC v2.2 sont du type clic-et-c'est-parti : un agent
déclenche `NAC.click(id)` ou `NAC.click_by_verb(plugin, verb)` et
l'hôte fait ce qu'il fait. Cela marche pour les actions de verbe et
d'état (`save`, `cancel`, `submit`, `delete`) mais s'effondre quand une
action a besoin de **données** venant de l'agent -- `utter(text)`,
`search(query)`, `send_message(body)`, `upload(file)`,
`schedule(date)`, `translate(text, target_lang)`. L'hôte n'a aucun
moyen de recevoir la charge utile de l'agent via un clic synthétique.

<!-- u 121175aff245 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
La v2.3 comble ce manque. Le contrat est additif : les verbes de type
clic continuent de fonctionner sans changement.

<!-- u 1e70a9ba51ec | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.invoke` dispatche un `CustomEvent` `nac:action:requested` sur
l'élément hôte (il remonte jusqu'à document) avec :

<!-- u af505024f97e | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
L'hôte écoute `nac:action:requested`, traite la charge utile et émet
`nac:action:succeeded` (ou `nac:action:failed`) avec le même
`request_id` dans le détail. Le runtime corrèle par `request_id` et
résout la Promise de l'agent.

<!-- u abc54909999b | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
Le délai par défaut est de **30 secondes** (contre 5 s pour le clic).
On le change avec `opts.timeout`. À l'expiration, la Promise est
rejetée avec `NacError('timeout', ...)`. Comme pour le clic, une
expiration signifie un véritable échec : l'appelant DOIT la traiter
comme tel, sauf s'il a la preuve de l'effet par un autre canal.

<!-- u f20ea060f5a1 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.utter(id, opts)` est le raccourci ergonomique pour le verbe à
charge utile le plus courant. Il équivaut à :

<!-- u 494cdb0b8183 | 27 Manifest declaration | heading -->
#### Déclaration dans le manifeste

<!-- u 237fe9674ed4 | 27 Manifest declaration | prose -->
Une action qui porte une charge utile déclare le schéma de cette charge
dans son entrée de manifeste, pour la traçabilité et pour l'outillage :

<!-- u 6332c86c203d | 27 Manifest declaration | prose -->
`payload_schema` est **informatif en v2.5**, et le runtime de référence
ne le lit pas du tout : le champ est accepté dans un manifeste,
transporté dans `NAC.manifest()`, et jamais validé contre quoi que ce
soit. `NAC.STRICT_VALIDATION` -- dont la valeur par défaut est bien
passée à `true` en 2.3.0 -- ne couvre que les constats de rôle de
manifeste et de DOM ; il n'a jamais couvert les charges utiles. Donc un
agent NE DOIT PAS supposer qu'une charge utile a été vérifiée parce
qu'un schéma a été déclaré : aujourd'hui la seule validation qui a lieu
est celle que l'agent fait avant d'envoyer.

<!-- u 5f7dd2251b4c | 27 Manifest declaration | prose -->
Les schémas sont volontairement simples (un sous-ensemble à la forme de
JSON-Schema) pour qu'un runtime puisse valider sans embarquer un
validateur JSON-Schema complet, et cela reste l'intention de conception
pour le jour où l'exigence sera appliquée.

<!-- u ae2f311ea77f | 27 Manifest declaration | prose -->
Une révision antérieure de cette section promettait, pour la version
2.4, de formaliser la grammaire du schéma et de faire de son
application le comportement par défaut. **Cela n'est pas arrivé en
2.4 et n'est pas arrivé jusqu'à la 2.5.** La phrase est retirée
plutôt que redatée : une promesse portant un numéro de version,
laissée debout au-delà de cette version, un agent la lit comme une
capacité sur laquelle il peut compter. **Depuis la 2.7.0 la question
est close, non ouverte** : `payload_schema` reste informatif, son
application ne fait pas partie du protocole, et la ligne de la
section 13 consigne la décision et ses raisons. Un agent lit le champ
comme la DOCUMENTATION de ce qu'un hôte attend, jamais comme la
garantie que quelqu'un l'a vérifié.

<!-- u a8a904fe4f7c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading -->
#### Sémantique de l'état désactivé (correctif v2.3 issu d'alpha.2)

<!-- u 1c4abe1b856c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.invoke` ne rejette PAS lorsque l'élément cible porte `disabled` ou
`aria-disabled='true'`. L'attribut HTML `disabled` est un garde-fou de
clic côté interface ; `invoke` est une requête logique porteuse de
charge utile, pas un clic synthétique. Les hôtes qui ont besoin de
refuser un invoke selon l'état de l'interface DOIVENT le faire dans
leur écouteur de `nac:action:requested` et émettre
`nac:action:failed` avec un code d'erreur qui veut dire quelque chose.

<!-- u 6840d6a4d6c1 | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.click`, en revanche, rejette TOUJOURS sur les éléments désactivés
(la sémantique du clic est préservée). Couverture de tests :
`runtime/test/v23-invoke.mjs` T7/T8/T9.

<!-- u 81d52460e217 | 29 Conformance: hosts that support invoke MUST | heading -->
#### Conformité : les hôtes qui prennent en charge invoke DOIVENT

<!-- u 55f1c3270fad | 29 Conformance: hosts that support invoke MUST | prose -->
1. Déclarer `actions[].payload_schema` dans l'entrée du manifeste.
2. Écouter `nac:action:requested` (ou utiliser un écouteur générique
   qui filtre par `detail.action_id` + `detail.verb`).
3. Émettre `nac:action:succeeded` -- avec `detail.request_id` renvoyé
   à l'identique -- après traitement, ou `nac:action:failed` (avec le
   code dans `detail.error`) en cas d'échec.
4. NE JAMAIS émettre un événement `:succeeded` avec un `request_id`
   qu'ils n'ont pas reçu (cela évite le croisement entre invocations
   concurrentes).

<!-- u baa88e13de62 | 29 Conformance: hosts that support invoke MUST | prose -->
Les hôtes qui ne prennent PAS en charge invoke continuent de
fonctionner normalement avec `NAC.click()` et `NAC.click_by_verb()`.
Les agents qui appellent `NAC.invoke()` contre un hôte sans entrée
`actions[].payload_schema` recevront quand même un `request_id`, mais
le runtime ne peut pas garantir la livraison ; le délai expire au bout
de 30 s.

<!-- u eeaad94068b6 | 30 Why this matters | heading -->
#### Pourquoi c'est important

<!-- u 282e3ea6a073 | 30 Why this matters | prose -->
La surface agentique complète cesse d'être « une liste de boutons » et
devient « une liste de boutons + des entrées structurées ». Une
annonce vocale devient appelable par NAC.invoke. Une barre de recherche
devient appelable par NAC.invoke. Un envoi de fichier devient appelable
par NAC.invoke. Même protocole, même provenance, même sémantique
d'accusé de réception.

<!-- u 828f3eb13a49 | 30 Why this matters | prose -->
Le premier adoptant de référence est **Atlas Pro** : son élément
`atlas_pro_ad.mic` déclare à la fois le verbe `listen` (clic seul,
existant) et `utter` (porteur de charge utile). La même boucle
conversationnelle `/parse` + `/tts` pilote dans les deux cas ; les
agents qui ont la reconnaissance vocale appellent `listen`, ceux qui
ont leur propre modèle de langue appellent `utter`.

<!-- u 3e2476dc9b6d | 31 Forward modalities (anticipated, no spec change require | heading -->
#### Modalités à venir (anticipées, sans changement de spécification)

<!-- u 96e747f48094 | 31 Forward modalities (anticipated, no spec change require | prose -->
`invoke` est volontairement agnostique de la modalité, pour que de
futures familles d'entrée se branchent sans casser le contrat :

<!-- u 7b40b2227261 | 31 Forward modalities (anticipated, no spec change require | prose -->
| Modalité | Verbe (esquisse)      | Charge utile (esquisse)                          |
|----------|-----------------------|--------------------------------------------------|
| Texte    | `utter`               | `{text, lang?}`                                  |
| Recherche | `search`             | `{query, scope?, limit?}`                        |
| Fichier  | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| Image    | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| Vidéo    | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| Agenda   | `schedule`            | `{datetime, duration_min, attendees?}`           |
| Code     | `apply_diff`          | `{file_path, unified_diff}`                      |
| Voix     | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 31 Forward modalities (anticipated, no spec change require | prose -->
Chaque modalité suit le même protocole d'événements
`nac:action:requested` -> `nac:action:succeeded` / `:failed`, la même
corrélation par `request_id`, la même sémantique de délai. Le runtime
reste petit ; le vocabulaire de verbes grandit par convention entre
hôtes et agents. Des raccourcis ergonomiques (`NAC.utter`,
`NAC.search`, `NAC.watch`, etc.) peuvent être ajoutés plus tard sans
rien respécifier, parce que chacun est une enveloppe mince autour
d'`invoke`.

<!-- u 0b074c9e1737 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading -->
### 5.1.5 Résolution dans le shadow DOM -- racines ouvertes (v2.3)

<!-- u 1636464273f9 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose -->
Le runtime résout les références `data-nac-id` à travers les racines
shadow ouvertes, de façon récursive. Une page peut monter des Web
Components avec `attachShadow({mode:'open'})`, poser des attributs
`data-nac-*` sur des éléments à l'intérieur de l'arbre shadow, et
n'importe quel appelant NAC3 (`NAC.click`, `NAC.fill`, `NAC.invoke`,
etc.) résout la cible de façon transparente.

<!-- u b3a1385f2a5d | 33 Resolution algorithm | heading -->
#### Algorithme de résolution

<!-- u 9b00de664df3 | 33 Resolution algorithm | prose -->
Pour un sélecteur `S` (typiquement `[data-nac-id="..."]`) face à une
racine `R` (typiquement `document`) :

<!-- u 5f20e7f1e3d3 | 33 Resolution algorithm | prose -->
1. `R.querySelector(S)` -> si non nul, renvoyer immédiatement.
2. Pour chaque descendant `el` de `R` :
   - Si `el.shadowRoot` est non nul (c'est-à-dire une racine shadow
     ouverte) : récursion avec `R := el.shadowRoot`, profondeur +1.
   - Sinon, si `el.nac3` est un objet exposant une méthode `query`,
     déléguer (voir la section 5.1.6).
3. La récursion est **plafonnée à 10 niveaux de profondeur**. Les
   cibles plus profondes que 10 sont inatteignables ; l'appelant reçoit
   `code='not_found'`. Le plafond existe pour empêcher les parcours
   pathologiques ; en pratique aucune base de code en production
   n'imbrique plus de 3-4 niveaux de shadow.
4. Le parcours suit l'ordre du DOM en largeur : les frères avant les
   shadows imbriqués. La première correspondance l'emporte.

<!-- u bde7cd44c2f1 | 34 Event propagation | heading -->
#### Propagation des événements

<!-- u 872114c02287 | 34 Event propagation | prose -->
Les événements émis par des hôtes à l'intérieur de racines shadow
DOIVENT positionner `composed: true` pour que les écouteurs au niveau
du document les reçoivent. Le runtime NAC3 émet déjà tous ses propres
événements avec `composed:true` ; le code hôte qui émet des événements
`nac:*` à la main est responsable de la même chose. Sans
`composed:true` l'événement s'arrête à la frontière du shadow et la
machinerie de corrélation du runtime ne le voit jamais.

<!-- u 4fd85059ee08 | 35 Author responsibility | heading -->
#### Responsabilité de l'auteur du composant

<!-- u fa8b14bc2a42 | 35 Author responsibility | prose -->
L'auteur du composant doit :

<!-- u 29626dc95548 | 35 Author responsibility | prose -->
1. Poser `data-nac-id`, `data-nac-role`, `data-nac-action` sur les
   éléments opérables à l'intérieur de la racine shadow.
2. Positionner `composed:true` sur tout événement personnalisé que
   l'hôte émet pour signaler un contrat NAC3
   (`nac:action:succeeded`, `nac:field:changed`, etc.).
3. Éviter `<slot>` pour les éléments qui doivent rester isolés dans le
   shadow -- les nœuds placés dans un slot vivent dans le light DOM et
   y sont résolus.

<!-- u 818fc31bb7f1 | 35 Author responsibility | prose -->
Pour les racines shadow ouvertes, aucune indication dans le manifeste
ni aucune activation du runtime n'est nécessaire ; la résolution est
automatique.

<!-- u 465f7ae635af | 36 Reference implementation | heading -->
#### Implémentation de référence

<!-- u 2a8c8ecad562 | 36 Reference implementation | prose -->
Le runtime de référence expose deux aides internes,
`_deepQuery(selector, root)` et `_deepQueryAll(selector, root)`, qui
effectuent le parcours. Les aides publiques `NAC.click`, `NAC.fill`,
`NAC.invoke`, `NAC.describe`, etc., passent toutes par les variantes
profondes.

<!-- u cce9bcee3ad4 | 37 Demos and tests | heading -->
#### Démos et tests

<!-- u 3d3ef999b0ae | 37 Demos and tests | prose -->
- `example-v23-shadow-open.php` -- démos de shadow ouvert imbriqué sur
  1, 2 et 3 niveaux.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- couverture unitaire, y
  compris le plafond de profondeur.

<!-- u 27cadaa47199 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | heading -->
### 5.1.6 Résolution dans le shadow DOM -- racines fermées, exposition volontaire (v2.3)

<!-- u e1bdc1f1cb70 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | prose -->
Les racines shadow fermées (`attachShadow({mode:'closed'})`) sont
opaques depuis l'extérieur du code de l'auteur du composant : c'est une
frontière de sécurité du navigateur, pas une décision de NAC3. NAC3 ne
peut pas atteindre l'intérieur à moins que l'auteur du composant
n'expose volontairement une surface interrogeable via le contrat
ci-dessous.

<!-- u cc5e4a5b830e | 39 The `el.nac3` interface contract | heading -->
#### Le contrat d'interface `el.nac3`

<!-- u 76ac0cb03f1e | 39 The `el.nac3` interface contract | prose -->
Un élément personnalisé PEUT exposer un objet d'interface sur son hôte,
via un accesseur nommé `nac3` :

<!-- u 9d8b08a63d0f | 39 The `el.nac3` interface contract | prose -->
Les composants adhèrent en implémentant l'accesseur. Les composants qui
n'adhèrent PAS restent inaccessibles aux appelants NAC3 (leurs
internes restent privés, comme le navigateur l'entend).

<!-- u d267ac2618bd | 40 Resolution semantics | heading -->
#### Sémantique de la résolution

<!-- u d5f238d3820d | 40 Resolution semantics | prose -->
Pendant `_deepQuery(selector)`, pour chaque élément visité `el` avec
`el.shadowRoot === null` :

<!-- u 3955816b33aa | 40 Resolution semantics | prose -->
1. Si `typeof el.nac3 === 'object'` et que `el.nac3.query` est une
   fonction, le runtime appelle `el.nac3.query(selector)` :
   - La valeur renvoyée est un Element -> résolu.
   - La valeur renvoyée est `null` -> pas de correspondance dans ce
     shadow.
   - La valeur renvoyée est autre chose -> émettre
     `nac:shadow_protocol_violation` (une fois par hôte) et passer.
   - Elle lève une exception -> émettre `nac:shadow_blocked` (motif
     `'exposure_threw'`, une fois par hôte) et passer.
2. Sinon, si `el.hasAttribute('data-nac-shadow') === true` et que la
   valeur de l'attribut est `'closed'` ET qu'aucune interface `nac3`
   n'est présente, le runtime émet `nac:shadow_blocked` (motif
   `'not_exposed'`, une fois par hôte). C'est l'adhésion de l'auteur au
   signal de débogage « je suis un composant délibérément fermé ».
3. Sinon : l'élément est traité comme un élément normal du light DOM,
   sans racine shadow.

<!-- u 75f86a587f3d | 41 Error event detail shapes | heading -->
#### Forme du détail des événements d'erreur

<!-- u d89cbc6658d3 | 41 Error event detail shapes | prose -->
Détail de `nac:shadow_blocked` :

<!-- u c01abbbc2bac | 41 Error event detail shapes | prose -->
Détail de `nac:shadow_protocol_violation` :

<!-- u cdc7ee5d5dc1 | 41 Error event detail shapes | prose -->
Les deux événements remontent (`bubbles: true`) et traversent les
frontières du shadow (`composed: true`). La déduplication est par hôte,
via un WeakSet tenu par le runtime ; un même hôte émet chaque événement
**au plus une fois par chargement de page**.

<!-- u 5fd63d2eb19d | 42 Why voluntary | heading -->
#### Pourquoi c'est volontaire

<!-- u 64413da3b9b6 | 42 Why voluntary | prose -->
L'opacité du shadow fermé est imposée par le navigateur. Même si NAC3
définissait un mécanisme non volontaire, le navigateur l'empêcherait.
L'exposition volontaire laisse à l'auteur du composant le contrôle
total de l'allure de sa surface publique pour les agents.

<!-- u 374ef204681b | 42 Why voluntary | prose -->
Le coût est une adhésion composant par composant ; le bénéfice est que
les agents conformes à NAC3 fonctionnent face à des design systems
comportant des composants à shadow fermé (Salesforce Lightning,
certains composants de GitHub Primer, widgets sensibles côté sécurité)
sans code d'adaptation par composant.

<!-- u 08aa8d40de06 | 43 Demos and tests | prose -->
- `example-v23-shadow-closed.php` -- le cas positif
  (`<todo-card-closed-exposed>`) et le cas négatif
  (`<todo-card-closed-blind>`) côte à côte, avec panneaux de verdict +
  journal d'événements en direct.
- `runtime/test/v23-shadow.mjs` T4-T9 -- couverture unitaire de chaque
  famille d'événements d'erreur, plus la sémantique de déduplication.
- `guides/SHADOW_DOM_CLOSED.md` -- guide pour l'auteur de composants.

<!-- u 230b5b4555fa | 44 5.1.7 Auth-aware capabilities (v2.3) | heading -->
### 5.1.7 Capacités conscientes de l'autorisation (v2.3)

<!-- u eb36568e63b4 | 44 5.1.7 Auth-aware capabilities (v2.3) | prose -->
NAC3 v2.3 permet au manifeste de déclarer, action par action, les
capacités exigées, et de bloquer ainsi `NAC.click` et `NAC.invoke`
avant le dispatch. L'agent reçoit un refus rapide
(`code='capability_required'`) au lieu d'un aller-retour qui échoue
côté serveur.

<!-- u 3394e13a69f2 | 45 Manifest declaration | prose -->
Une exigence de capacité s'attache au niveau de l'élément ou au niveau
du verbe. Si les deux sont présentes, celle du verbe l'emporte.

<!-- u ed181c92022d | 45 Manifest declaration | prose -->
Pour une sémantique de ET logique (« l'utilisateur a besoin de TOUTES
ces capacités »), déclarez chacune via des actions bloquées séparées,
ou composez côté hôte dans l'écouteur de `nac:action:requested`.

<!-- u 41895cfbb955 | 46 Public API | heading -->
#### API publique

<!-- u 5c22e765201e | 46 Public API | prose -->
`setCapabilities` remplace l'ensemble entier (à utiliser à la connexion
ou au renouvellement de session). `grantCapability` /
`revokeCapability` sont incrémentaux. `userCapabilities` renvoie un
tableau instantané de l'état. `setCapabilities(null)` vide l'ensemble.

<!-- u 519e43ca0c04 | 46 Public API | prose -->
Les hôtes appellent cela chaque fois que le rôle de l'utilisateur
change. L'ensemble vit dans le runtime ; aucun rechargement de
manifeste n'est nécessaire.

<!-- u 4147b564fd7d | 47 Gate semantics | heading -->
#### Sémantique du verrou

<!-- u b7a3a617e58d | 47 Gate semantics | prose -->
Avant le dispatch, `NAC.click(id)` et `NAC.invoke(id, payload)`
cherchent l'entrée de manifeste correspondante (élément + verbe),
lisent `requires_capability` et appellent `_hasCapability` :

<!-- u 55539817baee | 47 Gate semantics | prose -->
- Aucune exigence déclarée -> autorisé.
- Exigence déclarée et l'ensemble courant la satisfait -> autorisé.
- Exigence déclarée et l'ensemble courant ne la satisfait PAS -> rejet
  avec `NacError('capability_required', ...)` ET émission de
  `nac:command:rejected` avec
  `detail.reason='capability_required'`.

<!-- u 61bc21f3c289 | 47 Gate semantics | prose -->
Le verrou s'exécute APRÈS les vérifications `not_found` / `disabled` /
`hidden` sur `click`, pour que l'échec le plus spécifique remonte. Sur
`invoke`, le verrou s'exécute avant que l'événement de requête ne
part (l'hôte ne voit jamais une tentative non autorisée).

<!-- u 03badbc3eb0d | 48 Why this matters | prose -->
Sans le verrou, un agent qui appelle `NAC.click('finance.delete')` ou
bien réussit (aucun verrou d'autorisation -> faille de sécurité) ou
bien échoue côté serveur avec un 403 plusieurs secondes plus tard. Avec
le verrou, l'agent apprend de façon synchrone qu'il lui manque la
capacité et peut réagir comme il faut (demander un autre parcours,
demander une élévation de droits, exposer la contrainte à
l'utilisateur).

<!-- u e2ef7786fa19 | 48 Why this matters | prose -->
Cela complète -- et ne remplace pas -- l'autorisation côté serveur. Les
hôtes DOIVENT continuer d'appliquer les permissions sur le serveur. Le
verrou côté client est une optimisation d'expérience et un signal au
niveau de l'intention, pas une frontière de sécurité.

<!-- u cda6b9e803c0 | 49 Demos and tests | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 assertions couvrant la
  lecture et l'écriture de l'ensemble, l'octroi et la révocation, le
  verrou du clic, le verrou de l'invoke, la résolution entre niveau de
  verbe et niveau d'élément, la sémantique de OU logique, le vidage par
  null, le rejet des entrées invalides, et la régression des actions
  sans verrou.

<!-- u 79530c72b823 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | heading -->
### 5.1.2 Drapeau de validation stricte (v2.2 ; valeur par défaut inversée en v2.3)

<!-- u 7206e583b3eb | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
`NAC.STRICT_VALIDATION` (booléen). Quand il vaut `true`,
`NAC.register()` lève une `Error` avec `code='strict_validation'` et un
tableau `findings` dans l'un de ces cas :

<!-- u 1f68e4a109ee | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `manifest_role_unknown` -- le rôle de l'entrée est hors de
  l'ensemble canonique.
- `tab_id_manifest_role_drift` -- l'id correspond à `^tab\.` mais le
  rôle n'est pas `'tab'`.
- `manifest_dom_role_mismatch` -- le `data-nac-role` de l'élément monté
  dans le DOM diffère du rôle de l'entrée du manifeste.

<!-- u c981b4852469 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
**Valeur par défaut :**

<!-- u 1aa996774f91 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- **v2.2.x :** `false` (avertissement seulement). Les adoptants
  avaient besoin d'une fenêtre de migration.
- **v2.3.x :** **`true`** (lève). La fenêtre de migration s'est fermée
  avec la ligne v2.2. Les adoptants dont les manifestes sont chargés de
  dérives s'en retirent en posant `NAC.STRICT_VALIDATION = false` AVANT
  tout appel à `register()`.
- **v3.0 :** le drapeau est retiré (strict est le seul mode).

<!-- u cf1e1b799422 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Voir `guides/MIGRATION_v2.2_to_v2.3.md` pour le mode opératoire de
nettoyage des constats de dérive.

<!-- u cdd2e2a2034f | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Toutes les méthodes asynchrones rejettent avec un `NacError` dont le
`code` est l'un de ceux-ci :

<!-- u 7cdfcbe3b161 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `not_found` -- l'élément, le rôle ou le verbe nommé n'est pas dans le
  DOM.
- `invalid` -- la forme de l'argument est incorrecte.
- `disabled` -- l'élément porte `disabled` ou `aria-disabled='true'`
  (`NAC.click` seulement ; `NAC.invoke` ne vérifie plus depuis le
  correctif v2.3, voir la section 5.1.4).
- `hidden` -- l'élément est hors écran, ou porte `aria-hidden='true'`,
  ou est de dimension nulle.
- `capability_required` -- le manifeste a déclaré
  `requires_capability` et l'ensemble courant de
  `NAC.userCapabilities()` ne le satisfait pas (v2.3, voir la section
  5.1.7).
- `timeout` -- l'effet a été dispatché mais l'événement d'accusé de
  conformité n'est pas arrivé en 5 secondes (30 secondes pour
  `invoke`). **Une expiration signifie un véritable échec** : le
  gestionnaire a peut-être gelé, l'accusé n'a peut-être jamais été
  branché, il y a peut-être eu une course réseau. Les appelants DOIVENT
  traiter l'expiration comme un échec, sauf s'ils ont la preuve de
  l'effet par un autre canal.

<!-- u d50c9290e353 | 51 5.2 Introspection | heading -->
### 5.2 Introspection

<!-- u d5cd48dfcb8d | 51 5.2 Introspection | prose -->
Tout ce qu'un agent peut DEMANDER sans rien changer. Tout ceci est
synchrone : cela lit le document et le registre et n'atteint aucune
surface.

<!-- u 02ab2f4c8184 | 51 5.2 Introspection | prose -->
`find` est celui qu'il vaut la peine de montrer, parce que c'est le
résolveur sur lequel tous les autres verbes sont construits et qu'il a
été publié pendant sept versions mineures sans que ce document le
nomme. `find(id)` répond *qu'est-ce que cet id, et est-il là* ---sans
le cliquer, sans lui donner le focus, sans toucher la page. Un agent
qui veut vérifier une précondition avant d'agir a eu besoin exactement
de cela depuis le début ; jusqu'à la v2.8 il devait lire `js/nac.js`
pour apprendre que le verbe existait. Audit PND-129.

<!-- u 4e55faa95ce9 | 51 5.2 Introspection | prose -->
`list(role)` en est le pluriel : tous les éléments que la page déclare
avec ce rôle, ou tous les éléments déclarés quand l'argument est omis.
Les deux renvoient la même forme d'élément que celle des paniers de
10.1.

<!-- u 68e75bf70e68 | 52 5.3 Data tables (since 2.1) | heading -->
### 5.3 Tableaux de données (depuis 2.1)

<!-- u e835e9440f25 | 52 5.3 Data tables (since 2.1) | prose -->
Les primitives de tableau de données ne font PAS partie du runtime
central (`js/nac.js` / le `nac.mjs` de `@nac3/runtime`). Elles sont
livrées dans le module d'extensions brownfield
`js/nac-v2-extensions.js` (publié comme `@nac3/runtime/extensions`),
qui les accroche au même objet `window.NAC` après son chargement.
Chargez le module d'extensions après le runtime central pour obtenir la
surface `dt_*` :

<!-- u 1702f2abb7ea | 52 5.3 Data tables (since 2.1) | prose -->
Les méthodes ci-dessous ne sont présentes que lorsque le module
d'extensions est chargé ; les appeler sur un runtime réduit au noyau ne
fait rien / renvoie `undefined`.

<!-- u ebe9fa027ecd | 52 5.3 Data tables (since 2.1) | prose -->
Un tableau de données a un `subkind` :

<!-- u 731086aa49b1 | 52 5.3 Data tables (since 2.1) | prose -->
- `collection` -- des lignes ordonnées, avec validation
  transactionnelle facultative. Utilisé pour les lignes de facture, les
  articles d'un panier, les entrées de journal.
- `matrix` -- une grille ligne x colonne où chaque cellule porte une
  valeur. Utilisé pour les matrices de permissions, les grilles
  d'horaires.
- `matrix-singletree` -- une matrice où chaque ligne se replie en un
  arbre (rare).

<!-- u bf57d7617b5a | 53 5.4 Strict resolution + disambiguation (v2.4) | heading -->
### 5.4 Résolution stricte + désambiguïsation (v2.4)

<!-- u 5ce8d66447ea | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
NAC3 v2.4 rend **stricte** la résolution d'id, de verbe, de
qualificateur et de libellé. Les verbes qui résolvent une requête vers
un unique élément du DOM -- `click_by_verb`, `tab` (forme à un
argument) et `tab_by_label` -- ne devinent plus. Quand une requête
résout vers zéro candidat ou vers plus d'un, le runtime lève un
`NacError` portant la liste des candidats ET émet un événement
`nac:disambiguation_requested`, au lieu de dispatcher en silence vers
le premier à-peu-près.

<!-- u 1360c72f2adf | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
C'est l'invariant de **zéro dommage silencieux**. Il existe pour les
logiciels d'assistance et les agents, où un dispatch silencieux vers le
mauvais élément sans voie de récupération est un bloqueur de sécurité.
L'ancien comportement indulgent d'avant la 2.4 -- un repli par
`indexOf` sur sous-chaîne qui résolvait vers le premier à-peu-près --
est supprimé.

<!-- u 61c212ab5c75 | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
> Compatibilité ascendante : la v2.4 est un changement de
> *comportement du contrat*. Les chemins de code qui fournissaient déjà
> des arguments sans ambiguïté continuent de fonctionner tels quels.
> Les chemins de code qui dépendaient du repli indulgent par `indexOf`
> pour résoudre vers le premier à-peu-près vont désormais lever une
> exception -- c'est voulu.

<!-- u 9ded25436c09 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | heading -->
#### 5.4.1 Correspondance stricte du qualificateur (`click_by_verb`)

<!-- u 03e301b58109 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`click_by_verb(plugin, verb, opts?)` choisit parmi les nœuds du DOM qui
partagent `data-nac-action="<verb>"`. Lorsque `opts.qualifier` (une
chaîne) est fourni, un élément correspond **seulement** si son
`data-nac-id` satisfait :

<!-- u 3c202d4daa0e | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
C'est-à-dire : égalité exacte de l'id, ou un suffixe ancré après un
séparateur `__`. **Il n'y a pas de repli par sous-chaîne**. Un
qualificateur qui n'est qu'une sous-chaîne d'un id (non égal, pas un
`__suffix` ancré) ne correspond PAS.

<!-- u a814e14491fc | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
- 0 correspondance -> lève `NacError('no_matching_instance', ...)`.
- exactement 1 correspondance -> résout et clique.
- >1 correspondances -> lève `NacError('ambiguous_qualifier', ...)`.

<!-- u 4218e75d95da | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`opts.qualifier_ordinal` (un nombre) choisit par position parmi tous
les éléments du DOM qui partagent le verbe, en contournant la
correspondance de qualificateur.

<!-- u d62dc6b56ca3 | 55 5.4.2 Strict id resolution (`tab`) | heading -->
#### 5.4.2 Résolution stricte d'id (`tab`)

<!-- u 1a464a4756f3 | 55 5.4.2 Strict id resolution (`tab`) | prose -->
Forme à un argument de `tab(plugin, id)` : une correspondance exacte de
`data-nac-id` dans le DOM l'emporte. Sinon, le runtime cherche les
instances dont l'id commence par `id + "__"` :

<!-- u 2cae0a8b088f | 55 5.4.2 Strict id resolution (`tab`) | prose -->
- 0 instance qualifiée et aucun id exact -> `no_matching_instance`.
- exactement 1 -> résout.
- >1 -> `ambiguous_tab` (passez l'id qualifié complet).

<!-- u 9dd62e535c05 | 56 5.4.3 Strict label resolution (`tab_by_label`) | heading -->
#### 5.4.3 Résolution stricte par libellé (`tab_by_label`)

<!-- u 6bd19a3dd928 | 56 5.4.3 Strict label resolution (`tab_by_label`) | prose -->
`tab_by_label(plugin, label)` résout un libellé lisible par un humain
vers un onglet, en essayant, dans cet ordre : correspondance exacte
avec le libellé du manifeste, correspondance floue ou par sous-chaîne
dans le manifeste, correspondance exacte avec le texte du DOM,
correspondance floue avec le texte du DOM. Si l'un de ces niveaux donne
plus d'une correspondance, il lève
`NacError('ambiguous_label', ...)` ; si aucun niveau ne correspond, il
lève `NacError('not_found', ...)`. Le champ `reason` de l'événement
émis note quel niveau était ambigu (`ambiguous_label_exact`,
`ambiguous_label_fuzzy`, `ambiguous_label_exact_dom`,
`ambiguous_label_fuzzy_dom` ou `no_matching_label`).

<!-- u 4da1ef43f342 | 57 5.4.4 Error codes | heading -->
#### 5.4.4 Codes d'erreur

<!-- u b30b09fb4fb9 | 57 5.4.4 Error codes | prose -->
| `err.code` | Levé par | Signification |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (qualificateur), `tab` | aucun élément ne correspond au qualificateur / à l'id |
| `ambiguous_qualifier`  | `click_by_verb` | plus de 1 élément correspond au qualificateur |
| `ambiguous_tab`        | `tab`           | plus de 1 instance qualifiée `id__` correspond |
| `ambiguous_label`      | `tab_by_label`  | plus de 1 onglet correspond au libellé (à n'importe quel niveau) |
| `not_found`            | `tab_by_label`  | aucun onglet ne correspond au libellé |

<!-- u 2eacef367ba7 | 58 5.4.5 The `err.candidates` shape | heading -->
#### 5.4.5 La forme de `err.candidates`

<!-- u d9e50d2513fb | 58 5.4.5 The `err.candidates` shape | prose -->
Toute erreur de désambiguïsation porte un tableau `candidates`. Chaque
candidat est exactement :

<!-- u bc9f0faf0ccb | 58 5.4.5 The `err.candidates` shape | prose -->
`nac_id` est le `data-nac-id` de l'élément. `label` est résolu en
préférant `aria-label`, puis le `textContent` nettoyé (tronqué à 120
caractères), puis en se rabattant sur le `data-nac-id`. La liste est
validée contre le DOM : elle nomme les vrais éléments parmi lesquels
l'appelant peut choisir. `NacError` fusionne `candidates` dans l'`Error`
levée, de sorte que `err.code`, `err.message` et `err.candidates` sont
tous renseignés.

<!-- u 652f14fc6baa | 59 5.4.6 The `nac:disambiguation_requested` event | heading -->
#### 5.4.6 L'événement `nac:disambiguation_requested`

<!-- u 595fd49c77a0 | 59 5.4.6 The `nac:disambiguation_requested` event | prose -->
Chaque fois qu'un appel de résolution stricte échoue (aucune
correspondance OU trop de correspondances), le runtime dispatche un
`CustomEvent` `nac:disambiguation_requested` sur `document` *en plus
de* lever l'exception. L'émission est au mieux : si le dispatch échoue,
le runtime lève quand même.

<!-- u e258631d1e18 | 60 5.4.7 How a caller disambiguates | heading -->
#### 5.4.7 Comment un appelant désambiguïse

<!-- u 4277d2b1e5ff | 60 5.4.7 How a caller disambiguates | prose -->
Avec la liste des candidats en main (depuis `err.candidates` ou
`event.detail.candidates`), l'appelant en choisit un et redispatche par
l'une de ces voies :

<!-- u 874e8bd6dc4a | 60 5.4.7 How a caller disambiguates | prose -->
1. **Le `nac_id` complet** -- `NAC.click(candidate.nac_id)`. C'est la
   voie canonique de récupération : le candidat porte déjà l'id exact.
2. **Le `__suffix` ancré** -- passez à `click_by_verb` le suffixe exact
   de l'instance comme qualificateur.
3. **`opts.qualifier_ordinal`** -- sélection par position parmi les
   éléments qui partagent le verbe (dans l'ordre du DOM).

<!-- u 830efd33c855 | 60 5.4.7 How a caller disambiguates | prose -->
La référence travaillée est `example-v24-disambiguation.php` ; le
contrat est couvert par `runtime/test/stage2-disambiguation.mjs` et
`runtime/test/stage7-strict-resolution.mjs`.

<!-- u 9a85added5a4 | 61 6. Events | heading -->
## 6. Événements

<!-- u 3a66eff18a73 | 61 6. Events | prose -->
Toute action émet un événement d'achèvement déterministe. Le
`NAC.click()` du runtime guette cet événement et se résout quand il
part.

<!-- u 97fd131e3759 | 61 6. Events | prose -->
| Rôle | Événement de succès | Événement d'échec |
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
La ligne `menu-item` est de la v2.10, et elle répond avec le contrat
`action` pour la même raison que `button` : une entrée de menu est un
déclencheur d'action, donc les événements avec lesquels elle accuse
sont ceux qui existaient déjà et étaient déjà émis.

<!-- u 4687546eac51 | 61 6. Events | prose -->
La ligne `tab` ci-dessus a gagné son événement d'échec en v2.8 :
`nac:tab:activation_failed` existait dans le runtime depuis la v2.2 et
n'était pas dans cette table, donc `NAC.click()` sur un onglet dont
l'activation était refusée épuisait tout son délai au lieu de refuser
sur-le-champ.

<!-- u 5b70f1f9dbaf | 61 6. Events | prose -->
**Les cinquante-trois rôles sans événement d'achèvement propre.** Ils
sont listés parce que l'absence fait partie du contrat, ce n'est pas
un oubli : `plugin`, `section`, `region`, `navigation`, `data-table`,
`confirm-dialog`, `draggable`, `drop-target`, `map`, `chart`,
`chart-point`, `calendar`, `tree`, `tree-children`, `timeline`,
`timeline-item`, `carousel`, `status`, `log`, `toast-region`,
`feedback`, `modal`, `drawer`, `bottom-sheet`, `tablist`, `tabpanel`,
`stepper`, `accordion-section`, `breadcrumb`, `pagination-control`,
`avatar`, `presence-indicator`, `skeleton`, `empty-state`, `list`,
`row`, `menu`, `label`, `value`, `paragraph`, `canvas`,
`heading`, `list-item`, `code`, `code-inline`, `note`,
`cell`, `column-header`, `form`, `badge`, `tooltip`, `progress` et
`image`.

<!-- u 8f6ab6813084 | 61 6. Events | prose -->
Quatre d'entre eux sont des hôtes structurels, deux sont conduits par
`NAC.drag_drop()` et non par un clic, et le reste est en lecture seule
ou sont des conteneurs dont le contrôle porte l'événement. Ce que
`NAC.click()` en fait n'a pas changé : il clique, et il continue
d'écouter la famille `action`, parce qu'un hôte est libre de rendre une
région cliquable et d'émettre `nac:action:succeeded`. Ce qui a changé
en v2.7, c'est que le dépassement de délai dit laquelle des deux
choses s'est produite au lieu de blâmer le widget, et ce qui a changé
en v2.8, c'est que la liste ci-dessus est complète -- avant elle, un
clic sur n'importe lequel des trente-trois rôles que la v2.8 y a
ajoutés retombait sur la famille `action` de façon indiscernable d'un
rôle à quoi personne n'avait pensé.

<!-- u 9ad754878dd9 | 61 6. Events | prose -->
Ce qui a changé en **v2.10**, c'est que l'absence n'est plus une
impasse. Cinq des rôles ci-dessus sont cliquables dans n'importe quelle
application réelle -- `row`, `list-item`, `menu`, `chart-point`,
`timeline-item` -- et jusqu'à la v2.9 un agent qui cliquait sur l'un
d'eux payait le délai complet avant qu'on lui dise, à juste titre, que
ce protocole n'a pas d'événement pour cela. L'hôte sait quel événement
son widget déclenche, il peut donc maintenant le dire :
`NAC.declare_completion_event(role, events)`, section 1.4.1. Déclarer
un événement **ici** à la place aurait été pire -- un événement que ce
document nomme et qu'aucun runtime n'émet est ce qu'une exécution de
conformité doit refuser. Sept des rôles de la liste sont nouveaux en
v2.10 et en lecture seule (`cell`, `column-header`, `form`, `badge`,
`tooltip`, `progress`, `image`) ; le huitième rôle de cette version,
`menu-item`, est dans la table des familles ci-dessus parce qu'il est
opéré.

<!-- u d6c1e7b3214b | 62 6.1 Event detail shape | heading -->
### 6.1 Forme du détail de l'événement

<!-- u 963657156129 | 62 6.1 Event detail shape | prose -->
Le détail de tout événement porte le champ d'id canonique, plus
`plugin` :

<!-- u 1c1a163a8447 | 63 6.2 Emitting from a host handler | heading -->
### 6.2 Émettre depuis un gestionnaire de l'hôte

<!-- u e16fdbe62bd6 | 63 6.2 Emitting from a host handler | prose -->
Un gestionnaire de clic DOIT émettre l'événement de succès
correspondant après son effet synchrone :

<!-- u 495a09517d94 | 63 6.2 Emitting from a host handler | prose -->
Si le travail est asynchrone, émettez après la résolution. Si le
travail échoue, émettez `nac:action:failed` avec
`{detail: {plugin, action_id, error: <message>}}`.

<!-- u 6edbabccfab8 | 63 6.2 Emitting from a host handler | prose -->
Le runtime v2.2 fournira `NAC.bindAction(el, handler, ctx)`, qui
enveloppe `addEventListener` et émet automatiquement.

<!-- u 7160fc51611b | 64 6.3 Why not use the click event itself? | heading -->
### 6.3 Pourquoi ne pas utiliser l'événement de clic lui-même ?

<!-- u 1baa670f9949 | 64 6.3 Why not use the click event itself? | prose -->
Un événement `click` du DOM part avant l'exécution du gestionnaire. Le
contrat de NAC3 a besoin de savoir quand **l'effet s'est terminé**, pas
quand le clic a commencé. D'où la famille d'événements distincte.

<!-- u 28fa675f88b7 | 65 6.4 The complete event vocabulary (v2.8) | heading -->
### 6.4 Le vocabulaire complet des événements (v2.8)

<!-- u ec9318016d0c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Jusqu'à la v2.7 ce document nommait **16** événements et le runtime de
référence en émettait **121**. Les 105 autres étaient des signaux que
le système produisait et qu'aucun consommateur ne pouvait connaître en
lisant la spécification -- seulement en lisant l'implémentation, qui
est la seule chose qu'un protocole existe pour rendre inutile.

<!-- u 8dd88b44663e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Les tables ci-dessous sont tout le vocabulaire. Elles sont normatives
au même titre que la section 1 : un événement que le runtime de
référence émet et que cette section ne nomme pas est un défaut, et
`scripts/check-event-vocabulary.mjs` refuse la compilation quand cela
arrive -- dans les deux sens, donc un nom retiré du code ne peut pas
non plus rester déclaré ici.

<!-- u 9540dcd16d67 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Trois conventions, dites une fois parce qu'elles reviennent :

<!-- u a0c17a3b6c6a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
- **Un achèvement n'est pas un état.** `nac:carousel:advanced` dit
  qu'un verbe a fini ; `nac:carousel:slide_changed` dit que la vue
  s'est déplacée, et il se déclenche tout seul quand l'autoplay
  tourne. Seul le premier est quelque chose qu'un agent peut attendre.
- **Quatre paires sont des doublons, conservés exprès.** Chaque paire
  ci-dessous marque une orthographe comme **canonique** et garde
  l'autre émise, parce que les deux ont été publiées et qu'un listener
  peut être attaché à l'une ou à l'autre. La promesse 2 de la section
  12 est la raison pour laquelle elles ne sont pas supprimées.
- **Un nom à deux segments n'est pas membre d'une famille.** Il parle
  du runtime ou de la page et non d'un élément, donc il n'a pas de
  famille à laquelle appartenir.

<!-- u 98043a420ee9 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`action` -- le contrat par défaut**

<!-- u f5d9948c5ce3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
La famille par laquelle répond tout `action` et tout `button`. `requested` et `dispatching` sont les deux moitiés de l'appel qui part ; `succeeded` et `failed` sont l'effet qui atterrit. Un hôte qui émet `nac:action:confirmed` a résolu une porte de confirmation (section 5.1.4).

<!-- u a643539c348d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:action:requested` | Un verbe a été demandé. Émis avant tout effet ; c'est ici qu'un hôte valide une charge utile. |
| `nac:action:dispatching` | La demande a passé la validation et est en route vers le handler de l'hôte. |
| `nac:action:succeeded` | L'effet a eu lieu. L'événement d'achèvement d'`action` et de `button`. |
| `nac:action:failed` | L'effet n'a pas eu lieu. Porte le motif. |
| `nac:action:confirmed` | Une porte de confirmation devant une action a été résolue par l'affirmative. |

<!-- u eec05ae7e5b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`command` -- ce que le runtime lui-même a refusé**

<!-- u b09d48d83b89 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Ceux-ci ne viennent pas d'un widget : le runtime les émet à propos de ses propres verbes, pour qu'un échec silencieux puisse être entendu au lieu d'être seulement levé (v1.8).

<!-- u c9343a846923 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:command_pending` | Un verbe a été accepté et n'a pas encore résolu. |
| `nac:command_done` | Un verbe a résolu. |
| `nac:command_failed` | Un verbe a échoué après avoir atteint sa cible. |
| `nac:command_rejected` | Un verbe a été refusé avant d'atteindre une cible (introuvable, caché, désactivé, sous porte). |
| `nac:command:failed` | L'orthographe à trois segments de `nac:command_failed`, émise avec elle depuis la v1.8 pour les listeners qui filtrent par famille. |
| `nac:command:rejected` | L'orthographe à trois segments de `nac:command_rejected`. |

<!-- u 2bd4ba2b70c3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`field` et les contrôles de valeur**

<!-- u 55bb0f4b3111 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Un seul événement pour un changement de valeur, quel que soit le contrôle. Un `slider` a le sien parce que la valeur est continue et que l'hôte peut les regrouper.

<!-- u 6e72b83701cd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:field:changed` | La valeur d'un `field`, d'un `option`, d'un `combobox` ou d'un `listbox` a changé. |
| `nac:slider:value_changed` | La valeur d'un `slider` a changé. |
| `nac:tags:added` | Une étiquette a été ajoutée à un champ à valeurs multiples. |
| `nac:tags:removed` | Une étiquette a été retirée d'un champ à valeurs multiples. |

<!-- u fed6f3bf105a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`richtext` -- éditer sans changer une valeur**

<!-- u 789a25253586 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Formater n'est pas taper : le document a changé de forme, pas de contenu. `format_applied` est l'achèvement canonique d'un clic sur un `richtext` ; `formatted` est conservé parce qu'il a été publié en premier et qu'un listener peut y être attaché.

<!-- u fe4d3ced6936 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:richtext:format_applied` | Une opération de formatage s'est achevée. **Canonique.** |
| `nac:richtext:formatted` | Orthographe obsolète de `format_applied`, toujours émise. |
| `nac:richtext:link_inserted` | Un lien a été inséré. |
| `nac:richtext:mention_picked` | Une mention a été choisie dans le sélecteur de l'éditeur. C'est une résolution d'options qui se produit pendant la frappe (section 5.1.3). |

<!-- u c934896bcd72 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tab`, `step`, `accordion` et `section` -- divulgation progressive**

<!-- u 16eb7ed9b1fd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Les trois familles dont le contrôle était déclaré et dont le contenu ne l'a pas été jusqu'à la v2.8. `section:reached` est le seul qui se déclenche sans que personne n'opère quoi que ce soit : il signifie qu'un défilement a amené un repère dans la vue.

<!-- u 6a39462f52af | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:tab:activated` | Un onglet a été activé. L'événement d'achèvement de `tab`. |
| `nac:tab:changed` | L'onglet actif d'un `tablist` a changé, y compris quand c'est l'hôte qui l'a changé de lui-même. |
| `nac:tab:activation_failed` | Un onglet a refusé l'activation. L'événement d'échec de `tab`. |
| `nac:step:advanced` | Un assistant a avancé. |
| `nac:step:back` | Un assistant a reculé. |
| `nac:step:completed` | La dernière étape d'un `stepper` a été achevée. |
| `nac:accordion:expanded` | Une `accordion-section` s'est ouverte. |
| `nac:accordion:collapsed` | Une `accordion-section` s'est fermée. |
| `nac:section:expanded` | Une `section` repliable s'est ouverte. |
| `nac:section:collapsed` | Une `section` repliable s'est fermée. |
| `nac:section:reached` | Une `section` est entrée dans la vue. État, pas achèvement : personne ne l'a demandé. |

<!-- u 2f670fecb192 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`table` et `dt` -- la surface de table de données**

<!-- u 7a75131a81c0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:table:*` sont les trois achèvements qu'un en-tête de colonne ou un pagineur produit. Les onze `nac:dt:*` sont la surface de table éditable de la 2.1 et parlent du *modèle*, pas d'un clic : un agent qui édite une cellule doit pouvoir distinguer une édition validée d'une édition validée en base.

<!-- u ea215cc6f03d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:table:sort_changed` | Le tri d'une colonne a changé. L'événement d'achèvement de `sort-control`. |
| `nac:table:filter_changed` | Le filtre d'une colonne a changé. L'événement d'achèvement de `filter-control`. |
| `nac:table:page_changed` | La page d'une table paginée a changé. L'événement d'achèvement de `pagination-item`. |
| `nac:dt:registered` | Une table de données a été enregistrée auprès du runtime. |
| `nac:dt:unregistered` | Une table de données a été retirée. |
| `nac:dt:cell_edited` | Une cellule a pris une nouvelle valeur dans le tampon d'édition. Pas encore validée en base. |
| `nac:dt:validation_failed` | Le validateur de la table a refusé une édition ; le tampon garde l'ancienne valeur. |
| `nac:dt:committed` | Le tampon d'édition a été écrit au fond. |
| `nac:dt:discarded` | Le tampon d'édition a été abandonné sans écrire. |
| `nac:dt:row_added` | Une ligne a été ajoutée. |
| `nac:dt:row_removed` | Une ligne a été retirée. |
| `nac:dt:selection_changed` | Les lignes sélectionnées ont changé. |
| `nac:dt:aggregate_changed` | Un agrégat de pied a été recalculé. |
| `nac:dt:matrix_cell_set` | Une cellule d'une table en forme de matrice a pris une valeur. |

<!-- u 62142f707d31 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`map` -- six événements pour une surface sans DOM à l'intérieur**

<!-- u 2d51fc9db1a2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`marker_selected` est l'achèvement canonique d'un clic sur un `map-marker` ; `marker_clicked` est conservé parce qu'il a été publié en premier. `moved` et `zoom_changed` sont de l'état et arrivent sans que personne n'opère un élément, et c'est pourquoi un agent ne doit pas traiter deux lectures d'une carte comme comparables (section 15.12).

<!-- u 2a427fbf119e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:map:marker_selected` | Un marqueur est devenu la sélection. Achèvement **canonique** de `map-marker`. |
| `nac:map:marker_clicked` | Orthographe obsolète de `marker_selected`, toujours émise. |
| `nac:map:layer_toggled` | Une `map-layer` a été activée ou désactivée. Achèvement de `map-layer`. |
| `nac:map:focused` | La carte s'est centrée sur quelque chose qu'on lui a demandé de cadrer. |
| `nac:map:moved` | La vue s'est déplacée. État. |
| `nac:map:zoom_changed` | Le niveau de zoom a changé. État. |

<!-- u a6765a36ee18 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`chart` -- lire, pas appuyer**

<!-- u 25c64e6fac8d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:chart:series_toggled` | Une `chart-series` a été montrée ou cachée. Achèvement de `chart-series`. |
| `nac:chart:filtered` | Les données du graphique ont été filtrées. |
| `nac:chart:data_loaded` | De nouvelles données sont arrivées. Tout `chart-point` lu avant cet événement est périmé. |

<!-- u 4212df6c4f1e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`calendar`**

<!-- u af0036f71488 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
La même forme que la carte : une paire en doublon, et un événement qui parle de toute la vue et non d'un élément.

<!-- u d88d48792350 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:calendar:event_selected` | Un `calendar-event` est devenu la sélection. Achèvement **canonique** de `calendar-event`. |
| `nac:calendar:event_clicked` | Orthographe obsolète d'`event_selected`, toujours émise. |
| `nac:calendar:date_selected` | Une date a été sélectionnée. |
| `nac:calendar:view_changed` | Le calendrier a changé de vue (mois / semaine / jour). État du `calendar`, pas d'un élément. |

<!-- u 914354a6f318 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tree`**

<!-- u f8ef65687534 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`invalidated` est celui qu'il est facile de mal interpréter : c'est une invalidation de cache, pas un succès. Un agent qui le lit comme un achèvement croit que quelque chose a fini alors que cela n'a jamais commencé.

<!-- u f29618dadfae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:tree:selected` | Un `tree-node` est devenu la sélection. Achèvement de `tree-node`. |
| `nac:tree:expanded` | Un nœud s'est ouvert ; son `tree-children` est désormais opérable. |
| `nac:tree:collapsed` | Un nœud s'est fermé ; son `tree-children` est dans le DOM et n'est pas opérable. |
| `nac:tree:invalidated` | La forme en cache de l'arbre n'est plus valide. **Ce n'est pas un achèvement.** |

<!-- u 96ab1c312c1f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`timeline` -- les deux événements qui empêchent un agent de signaler une page comme si c'était tout le registre**

<!-- u 727524d38e96 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:timeline:loaded` | La première page d'une timeline est arrivée. |
| `nac:timeline:loaded_more` | Une page de plus est arrivée. Tant que cet événement peut encore se déclencher, le registre est incomplet. |

<!-- u 18e088ed7410 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`carousel` -- la seule famille où le protocole parle du temps**

<!-- u 870038005009 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`advanced` et `slide_changed` ne sont pas le même événement sous deux noms, et c'est la distinction qui rend la paire digne d'être gardée : l'un est *le verbe accompli*, l'autre est *l'état qui s'est déplacé*, et l'état se déplace tout seul quand l'autoplay tourne.

<!-- u 90c52ab3592c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:carousel:advanced` | Un carousel a avancé parce qu'on le lui a demandé. Le verbe accompli. |
| `nac:carousel:slide_changed` | La diapositive visible a changé, y compris si elle a changé seule. Achèvement de `carousel-slide`. |
| `nac:carousel:autoplay_paused` | L'autoplay s'est arrêté. À partir d'ici une lecture du carousel reste vraie. |
| `nac:carousel:autoplay_resumed` | L'autoplay a repris. À partir d'ici elle ne le reste pas. |

<!-- u b6f044c715f2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`toast`, `banner` -- ce que l'agent n'a pas demandé**

<!-- u 95ad2eeff9b8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`shown` est l'apparition canonique ; `fired` est conservé parce qu'il a été publié en premier et qu'il est émis au moment de l'appel et non à celui du rendu.

<!-- u c388c1490f9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:toast:shown` | Un `toast` est apparu. **Canonique.** |
| `nac:toast:fired` | Un toast a été demandé. Obsolète comme signal d'apparition, toujours émis. |
| `nac:toast:dismissed` | Un toast est parti, par clic ou par délai. Achèvement de `toast`. |
| `nac:banner:dismissed` | Un `banner` a été écarté. Achèvement de `banner`. |

<!-- u f505a4f04265 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drawer`, `editor`, `plugin` -- des conteneurs qui s'ouvrent et se ferment**

<!-- u da58ee8846a6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:drawer:peek` est le seul état intermédiaire de conteneur que le protocole possède : ni ouvert ni fermé. Ce qui est opérable dans cet état est déclaré par l'hôte, avec `undrivable_until` (section 19.1).

<!-- u 7de51fb7e1d6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:drawer:opened` | Un `drawer` s'est ouvert. |
| `nac:drawer:closed` | Un `drawer` s'est fermé. |
| `nac:drawer:peek` | Un drawer est partiellement ouvert. |
| `nac:editor:opened` | L'éditeur de champ de la section 5.1.3 s'est ouvert. |
| `nac:editor:closed` | L'éditeur de champ s'est fermé. |
| `nac:plugin:opened` | Une surface de plugin s'est ouverte. |
| `nac:plugin:closed` | Une surface de plugin s'est fermée. |
| `nac:plugin:minimized` | Une surface de plugin a été minimisée. |
| `nac:plugin:maximized` | Une surface de plugin a été maximisée. |
| `nac:plugin:restored` | Une surface de plugin est revenue à sa taille précédente. |
| `nac:plugin:reset` | Une surface de plugin a été ramenée à son état initial. |
| `nac:plugin:invalidated` | Une surface de plugin a déclaré périmée sa description en cache. |
| `nac:plugin:invoked` | Une primitive de la section 15 a été invoquée sur un plugin enregistré. |
| `nac:plugin:read` | Un `read` de la section 15 a résolu. |
| `nac:plugin:event` | Un `subscribe` de la section 15 a livré un événement. |

<!-- u a554b22888ee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Les trois derniers sont composés au moment de l'émission
(`'nac:plugin:' + kind`) et ne sont pas écrits comme des littéraux,
donc un balayage des constantes de texte du runtime ne peut pas les
voir. Neuf noms de cette section sont ainsi -- ces trois-là plus la
famille `nac:authority:*` et `nac:action:confirmed`.
`scripts/check-event-vocabulary.mjs` n'en porte pas une liste : il lit
les variantes aux endroits où sont appelés les trois émetteurs qui les
composent, de sorte qu'un nouveau ne peut pas échapper à un verrou
mécanique en étant dynamique.

<!-- u a08c1b7a1c38 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`confirm` -- la porte devant une action destructrice**

<!-- u 5b4d3bb9006b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:confirm:requested` | Une confirmation a été demandée ; un `confirm-dialog` est désormais la surface. |
| `nac:confirm:confirmed` | La branche affirmative a été prise. |
| `nac:confirm:cancelled` | La branche négative a été prise. Événement d'échec de `confirm-button`. |
| `nac:confirm:resolved` | La porte s'est fermée, par l'une ou l'autre branche. Achèvement de `confirm-button`. |
| `nac:action:confirm:requested` | Une porte de confirmation s'est ouverte devant une action nommée (famille de la v1.9, quatre segments). |
| `nac:action:confirm:granted` | La porte a été accordée. |
| `nac:action:confirm:denied` | La porte a été refusée. |

<!-- u 660f08bf48ae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drag` -- les quatre événements de `NAC.drag_drop()`**

<!-- u 18fad47cf9bc | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Le verbe est documenté depuis la 1.6.2 et ses événements ne l'étaient pas. Les quatre parlent du même geste et seuls les deux derniers sont terminaux.

<!-- u d2fac91e34be | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:drag:started` | Un `draggable` a été soulevé. |
| `nac:drag:over` | Le pointeur est au-dessus d'un `drop-target` qui accepterait le dépôt. |
| `nac:drag:dropped` | Le dépôt a eu lieu. Terminal. |
| `nac:drag:cancelled` | Le geste s'est terminé sans dépôt. Terminal. |

<!-- u bd99c941e354 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`list` -- l'événement de `NAC.reorder()`**

<!-- u dd7a141639d1 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:list:reordered` | Une `list` a pris un nouvel ordre. Porte l'index réellement appliqué, qui n'est pas forcément celui demandé (section 5.1). |

<!-- u 71c592c19a9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Navigation et focus**

<!-- u a145550e3a3f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:breadcrumb:navigated` | Un `breadcrumb-item` a été suivi. Achèvement de `breadcrumb-item`. |
| `nac:focus:moved` | Le runtime a déplacé le focus (section 17). |
| `nac:state:changed` | Une valeur de `data-nac-state` a changé sur un élément adressable. |
| `nac:mode:requested` | Un changement de mode défini par l'hôte a été demandé. |
| `nac:authority:requested` | Une étape d'autorité élevée a été demandée (section 5.1.7). |
| `nac:authority:granted` | La portée a été accordée. Un `high` accordé satisfait `medium` et `low` ; un `low` accordé ne satisfait aucune des deux plus hautes. |
| `nac:authority:denied` | La portée a été refusée. |
| `nac:authority:revoked` | Une portée accordée auparavant a été retirée. Idempotent : révoquer ce qui n'a jamais été accordé n'émet rien. |
| `nac:authority:expired` | Une portée accordée a atteint sa limite de temps. Celui-ci arrive sans que personne ne fasse rien, donc un agent qui a mis une capacité en cache doit l'écouter. |

<!-- u 695a818312d8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Cycle de vie du runtime lui-même**

<!-- u f1475a0bf694 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Des noms à deux segments, et c'est voulu : ils ne parlent d'aucun élément, donc il n'y a pas de famille où les mettre.

<!-- u 4160e0283fee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:installed` | Le runtime s'est installé sur la page. |
| `nac:v2_installed` | Le module d'extensions v2 s'est installé. |
| `nac:registered` | Un manifeste a été enregistré. |
| `nac:locale_changed` | La langue active a changé (section 4.3). |
| `nac:role_registered` | Un hôte a déclaré un rôle de la portée de la page avec `NAC.register_role()` (section 1.4). À partir de cet événement, ce rôle résout. |
| `nac:completion_event_declared` | Un hôte a déclaré quel événement accuse un rôle canonique qui n'en a aucun, avec `NAC.declare_completion_event()` (section 1.4.1). À partir de cet événement, `click()` sur ce rôle attend celui qui a été déclaré. |
| `nac:source_changed` | La source de provenance pour les actions synthétiques a changé (section 15.7). |
| `nac:fatal` | Le runtime a atteint un état depuis lequel il ne continuera pas. |

<!-- u db0f499ca481 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Avertissements de résolution -- le protocole qui dénonce la page**

<!-- u 7b7e083164f8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Ce sont ceux à lire en regard d'une passe de conformité : chacun est le runtime qui dit qu'il a pu répondre, et que la réponse s'est appuyée sur quelque chose que la page devrait corriger.

<!-- u 5522a8d4e140 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:duplicate_warn` | Deux éléments portaient le même `data-nac-id` ; le premier dans l'ordre du document a été utilisé. |
| `nac:depth_warn` | La résolution a traversé plus de niveaux d'imbrication que le protocole n'en attend. |
| `nac:disambiguation_requested` | Un nom a correspondu à plus d'un élément et le runtime a refusé de choisir (section 5.4). |
| `nac:autoregister_orphan_warn` | Un élément s'est auto-enregistré parce qu'aucun manifeste ne l'a réclamé. |
| `nac:adopt_failed` | Un élément n'a pas pu être adopté dans un manifeste. |
| `nac:autoregister_role_underivable` | Aucun rôle déclaré n'a pu être dérivé pour un élément, donc aucun n'a été écrit (section 1). |
| `nac:i18n_skipped` | Une étiquette n'a pas été traduite parce que son entrée de catalogue manquait (section 4.3). |
| `nac:virtual_resolver_slow` | Un résolveur de surface virtualisée a pris plus de temps que son budget (section 15.12). |

<!-- u 5ae7feeef364 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Shadow DOM**

<!-- u eb81b979b6b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:shadow_blocked` | La résolution s'est arrêtée à une racine shadow fermée qui n'avait pas proposé d'exposition (section 5.1.6). |
| `nac:shadow_depth_exceeded` | L'imbrication shadow a dépassé la limite configurée. |
| `nac:shadow_protocol_violation` | Une racine shadow a exposé quelque chose que le protocole n'autorise pas. |

<!-- u c2c2294dccbe | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Entre cadres**

<!-- u c7872622fbe0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Sept événements pour une seule question : le document de ce cadre parle-t-il ce protocole, et peut-on faire confiance à ce qu'il affirme (section 7).

<!-- u 1c49b1833dc8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Événement | Ce qu'il signifie |
|-------|---------------|
| `nac:iframe_describe_received` | Un document encadré a répondu à une demande de description. |
| `nac:iframe_handshake_timeout` | Un document encadré n'a pas répondu à temps. |
| `nac:iframe_version_mismatch` | Un document encadré fait tourner une version différente du protocole. |
| `nac:iframe_untrusted` | Un message est arrivé d'une origine qui n'est pas sur la liste de confiance. |
| `nac:iframe_signature_missing` | Une affirmation encadrée est arrivée sans signature là où une signature est exigée. |
| `nac:iframe_signature_invalid` | Une affirmation encadrée est arrivée avec une signature qui n'a pas vérifié. |
| `nac:iframe_no_secret_at_nac3` | Une signature n'a pas pu être vérifiée parce qu'aucun secret n'était enregistré. |

<!-- u 8c146906a8b5 | 66 7. Provenance | heading -->
## 7. Provenance

<!-- u cda1f0fe1033 | 67 7.1 isTrusted | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 67 7.1 isTrusted | prose -->
`event.isTrusted` vaut `true` pour les clics initiés par une personne
(vraie souris, vraie touche, activation par un lecteur d'écran) et
`false` pour les clics synthétisés (`element.click()`, le dispatchEvent
d'un MouseEvent construit à la main, l'automatisation).

<!-- u a62b76a788d4 | 67 7.1 isTrusted | prose -->
NAC3 DOIT exposer cela via `event.detail.is_trusted` dans l'événement
de succès. Les hôtes qui exécutent des actions sensibles côté sécurité
(paiement, suppression) PEUVENT exiger `is_trusted === true` et
refuser les clics synthétiques. La démo de référence
`example-v20-full.php` comprend une paire de boutons
(`v20_panel.istrusted_real` et `v20_panel.istrusted_fake`) qui
démontre la distinction.

<!-- u 99edfdf1816d | 68 7.2 HMAC-signed manifests | heading -->
### 7.2 Manifestes signés par HMAC

<!-- u eaddcc19c68b | 68 7.2 HMAC-signed manifests | prose -->
Un manifeste PEUT porter un bloc `provenance` :

<!-- u a1e273bf09d9 | 68 7.2 HMAC-signed manifests | prose -->
Le runtime calcule le HMAC attendu sur une sérialisation stable du
manifeste (signature exclue) et rejette les manifestes dont la
signature ne correspond pas. Utilisé par les déploiements
multi-locataires pour empêcher un locataire d'usurper le manifeste d'un
autre.

<!-- u 42eadfcaf1d4 | 69 7.3 Threat model | heading -->
### 7.3 Modèle de menace

<!-- u e7fda825444a | 69 7.3 Threat model | prose -->
Voir `SECURITY.md` pour le modèle de menace complet. Version courte :

<!-- u e1934c89ce6b | 69 7.3 Threat model | prose -->
- NAC3 n'authentifie pas l'**utilisateur**. C'est le travail de votre
  couche d'authentification.
- NAC3 authentifie le **manifeste** (HMAC).
- NAC3 distingue les vrais clics des clics synthétisés (isTrusted),
  pour qu'un hôte puisse refuser les seconds sur les verbes sensibles.
- NAC3 ne protège pas contre un agent malveillant qui tourne avec
  l'accès de l'utilisateur. Un tel agent peut tout ce que
  l'utilisateur peut.

<!-- u 4f92477e8bbc | 70 8. Conformance levels | heading -->
## 8. Niveaux de conformité

<!-- u f5b96249fe7b | 70 8. Conformance levels | prose -->
Un niveau s'écrit **NAC3 Conformance Level 1**, **2** ou **3**. Le nom
d'un niveau n'est pas le nom du protocole : un validateur, un rapport
ou une revendication de conformité DOIT citer un niveau par
l'identifiant `nac3-conformance-level-<1|2|3>` publié dans
`api/latest/levels.json`, jamais par un nom d'affichage. La section 8.1
consigne les noms que ces niveaux portaient avant la 2.5.0.

<!-- u d73a01bfbec7 | 70 8. Conformance levels | prose -->
Une page est au **NAC3 Conformance Level 1** si :

<!-- u c1930925a457 | 70 8. Conformance levels | prose -->
- Tout widget cliquable qu'un agent devrait pouvoir manœuvrer porte
  `data-nac-id` et `data-nac-role`.
- Tout élément portant `data-nac-role="action"` émet
  `nac:action:succeeded` après son effet -- **sauf lorsque cet effet
  est une navigation qui décharge le document**, où il n'y a pas
  d'« après » : il ne reste personne pour émettre l'événement ni
  personne pour l'entendre. Un tel élément PEUT émettre AVANT de
  naviguer, ce qui permet à un agent d'attendre une confirmation, et un
  validateur DOIT signaler ceux qui ne le font pas comme navigants et
  non comme défaillants. (Jusqu'à la 2.6 ce point ne portait pas
  l'exception, de sorte qu'une page dont les actions sont de simples
  liens `<a href>` ne pouvait pas atteindre le niveau 1 du tout -- 31
  des 39 actions de la page d'accueil de ce projet même sont de tels
  liens. Le validateur de référence les séparait déjà et répondait
  `unverified` ; ce qui manquait, c'était la phrase. Audit N-38, clos
  en 2.7.0.)
- La page enregistre au moins un manifeste de plugin via
  `NAC.register()`.
- `NAC.click(id)` fonctionne pour chaque id annoncé.

<!-- u 8fea90259550 | 70 8. Conformance levels | prose -->
Une page est au **NAC3 Conformance Level 2** si, en plus :

<!-- u 5e795ab46846 | 70 8. Conformance levels | prose -->
- Déclare sa surface EXPLICITEMENT dans le manifeste au lieu de la
  laisser déduire du DOM, dans l'une ou l'autre des deux formes
  publiées : `elements[]` avec un `role` sur chaque entrée, qui est la
  forme canonique de la section 4, ou les tableaux hérités `tabs[]` /
  `fields[]` / `actions[]`. (Jusqu'à la 2.6 ce point ne nommait que les
  trois tableaux hérités, de sorte qu'une page écrite comme la section
  4 la documente échouait au niveau 2 tel qu'il était rédigé -- y
  compris la page d'accueil de ce projet même, dont les deux manifestes
  utilisent `elements[]`. Audit N-37, clos en 2.7.0.)
- Elle fournit `label_i18n` couvrant les 10 locales de NAC3 pour chaque
  libellé visible par l'utilisateur.
- Elle implémente les primitives brownfield de la v2.0 : arbre de
  portée, capture éphémère, autoRegister.watch.
- Elle passe `NAC.validate_global({probe: false})` avec zéro constat de
  sévérité `error`.

<!-- u f9a2abaf6fbe | 70 8. Conformance levels | prose -->
Une page est au **NAC3 Conformance Level 3** si, en plus :

<!-- u 31ae71ba8c81 | 70 8. Conformance levels | prose -->
- Elle porte des manifestes signés par HMAC.
- Elle distingue `isTrusted` pour les verbes sensibles côté sécurité.
- Elle passe `NAC.validate_global({probe: true})` avec zéro constat.

<!-- u c76a5cbd0d90 | 70 8. Conformance levels | prose -->
La ligne de commande du paquet NPM (`npx nac3 validate <url>`) indique
le niveau le plus élevé qu'une page atteint. (Le paquet livre les
binaires `nac3` et `nac` ; les deux mènent à la même ligne de
commande.)

<!-- u 45c18bc89776 | 71 8.1 Historical level names (v2.5) | heading -->
### 8.1 Noms historiques des niveaux (v2.5)

<!-- u e497f12e1675 | 71 8.1 Historical level names (v2.5) | prose -->
Avant la 2.5.0 les trois niveaux s'écrivaient `NAC-1`, `NAC-2` et
`NAC-3`. Ces noms sont à un tiret du nom du protocole, `NAC3`, de sorte
que « cette page est conforme NAC-3 » ne pouvait pas être distingué de
« cette page implémente NAC3 », et un agent à qui l'on demandait de
rapporter un niveau n'avait aucune chaîne sans ambiguïté à rapporter.

<!-- u 4da6a2838062 | 71 8.1 Historical level names (v2.5) | prose -->
Les anciens noms restent lisibles comme alias historiques :
`api/latest/levels.json` publie chacun comme `legacy_display_name` à
côté du niveau auquel il appartenait, pour qu'un document écrit avant
la 2.5.0 puisse encore être rattaché à un niveau. Ils ne sont PAS
normatifs. Le texte nouveau, la sortie des validateurs et les
revendications de conformité utilisent le numéro de niveau ou
l'identifiant publié.

<!-- u 25cf5f341851 | 72 9. Versioning | heading -->
## 9. Versionnement

<!-- u f434370102cd | 72 9. Versioning | prose -->
NAC3 suit le semver :

<!-- u 21961e924493 | 72 9. Versioning | prose -->
- Incrément **majeur** : changement cassant de l'API publique ou des
  formats de transport. Les adoptants modifient du code.
- Incrément **mineur** : nouvelles fonctionnalités, compatibles avec
  l'existant. L'ancien code continue de fonctionner.
- Incrément de **correctif** : corrections de défauts, changements de
  documentation seulement.

<!-- u 354961fe88c7 | 72 9. Versioning | prose -->
Politique d'obsolescence : une fonctionnalité marquée `@deprecated`
dans la version `X.Y.0` n'est pas retirée avant `(X+1).0.0`. Les notes
de version documentent explicitement chaque retrait.

<!-- u 6040a078d2c9 | 72 9. Versioning | prose -->
La version du paquet NPM reflète la version de la spécification :
`@nac3/runtime@X.Y.Z` implémente NAC3 vX.Y, avec Z révisions de
correctif par-dessus. L'exemple est écrit avec des marqueurs à dessein :
une version concrète dans cette phrase devient obsolète à la version
suivante, et ce document portait `2.1.3` longtemps après que le paquet
avait avancé.

<!-- u db4793e191d0 | 73 9.1 Prereleases and dist-tags | heading -->
### 9.1 Préversions et dist-tags

<!-- u c525c183f446 | 73 9.1 Prereleases and dist-tags | prose -->
Une version avec une queue de préversion (`-alpha.N`, `-beta.N`,
`-rc.N`) **n'est pas** une version publiée de cette spécification. Elle
existe pour qu'un changement puisse être exercé avant d'être promis.

<!-- u 06f01c7dd1c2 | 73 9.1 Prereleases and dist-tags | prose -->
- **`latest` ne pointe jamais que vers une version stable.** Un
  `npm install @nac3/runtime` sans tag DOIT résoudre vers une version
  sans queue de préversion. Un adoptant qui installe la valeur par
  défaut ne reçoit jamais une préversion par accident.
- **Les préversions sont publiées sous leur propre dist-tag**
  (`alpha`, `beta`, `rc`). Y adhérer est explicite : `npm install
  @nac3/runtime@alpha`.
- **Rien dans une préversion n'est une promesse.** Toute surface
  introduite dans l'une d'elles peut changer ou disparaître avant la
  version stable qui la porte. Les garanties de stabilité de la section
  10 et les garanties de codes de constat de la section 12 commencent à
  la version stable.
- **Les préversions ne sont jamais dépubliées** et jamais réétiquetées
  en `latest` de façon rétroactive. La trace de ce qui a été publié
  reste lisible.

<!-- u 5ff3ab15b820 | 73 9.1 Prereleases and dist-tags | prose -->
La version autoritative du runtime de référence est la constante
`NAC.version` dans `js/nac.js`, et elle est publiée comme donnée :
`api/latest.json` porte un pointeur `stable` et un pointeur
`prerelease` distincts (l'un ou l'autre peut valoir `null`), et chaque
artefact publié porte son propre champ `channel`. Un consommateur qui
exige un contrat stable lit un champ et refuse, sans aucune chaîne de
version à analyser et sans aucun tag à croire.

<!-- u 5f55983494b3 | 74 10. Validators | heading -->
## 10. Validateurs

<!-- u 2f3408ca1b03 | 75 10.1 Runtime: `NAC.validate_global()` | heading -->
### 10.1 Runtime : `NAC.validate_global()`

<!-- u ace4de89e478 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
Parcourt le DOM vivant + les manifestes enregistrés et renvoie un
**objet de groupes nommés** : un groupe par condition, chacun un
tableau de constats. Depuis la 2.5.0 chaque constat de chaque groupe
porte `code` et `severity`, de sorte qu'une intégration de CI peut
bloquer sur un code sans analyser un message :

<!-- u b70bb1413747 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
Les codes, leur sévérité et ce qu'il faut faire pour chacun sont
publiés comme données dans `api/latest/findings.json`, sous
`global_buckets`. Les codes de constat sont stables entre les
versions correctives ; de nouveaux codes seulement lors des sauts
mineurs, et un code n'est jamais réutilisé pour une autre condition
(section 12, promesse 4). Les quatre derniers sont arrivés en 2.7.0
et ne sont signalés que lorsqu'on demande au validateur de sonder.

<!-- u 192d0942f2ba | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**`gated` n'est pas un seau de constats.** Un élément qui déclare ce
qui l'ouvre respecte le contrat, il ne le rompt pas ; `gated` est
donc exclu de `ok`, de `has_errors` et du seuil de « zéro constat »
du niveau de conformité 3 (section 8). Il est signalé parce qu'un
agent qui lit un rapport de validation est précisément celui qui a
besoin de savoir qu'un id qu'il voit exige d'ouvrir un panneau
d'abord.

<!-- u ffa48b4fd1d1 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**L'option `probe` (2.7.0).** `probe: false` est la valeur par défaut
et c'est tout ce que faisait la 2.5 : comparer les manifestes
enregistrés aux ids présents dans le DOM, ce qui est une comparaison
entre deux listes. `probe: true` demande en plus si chaque élément
déclaré peut être OPÉRÉ, et c'est à cette question que répondent les
deux nouveaux groupes : `ambiguous` -- le même id sur plus d'un nœud,
de sorte que `find()` le résout par l'ordre du document et que
réordonner le balisage change ce que fait un agent -- et
`unreachable` -- monté, mais derrière `aria-hidden="true"`, derrière
`inert`, ou non affiché, ce qui est exactement ce que `NAC.click()`
refuse avec `NacError('hidden')`. Sonder lit le DOM et le style
calculé ; cela ne clique sur rien et ne mute rien. Jusqu'à la 2.6 le
runtime de référence déclarait cette fonction SANS PARAMÈTRE et
ignorait `probe` entièrement, de sorte que le contrôle de niveau 3 de
la section 8 était celui de niveau 2 avec un seuil plus strict plutôt
que l'inspection plus profonde que la phrase suggère (audit N-35,
clos en 2.7.0).

<!-- u ab93934bfc7f | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Les versions antérieures à la 2.5.0 n'attachaient aucun code à ces
groupes**, et cette section décrivait un tableau plat de constats que
le runtime de référence n'a jamais renvoyé (audit N-14, N-34).

<!-- u 656369a32729 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Changement de comportement en 2.5.0 (audit N-33).** Avant la 2.5.0
le collecteur derrière ce validateur ne lisait que les groupes hérités
du manifeste (`actions`, `fields`, `tabs`, `kpis`, `charts`, indexés
par `nac_id`) et jamais la forme canonique `elements: [{ id }]` de la
section 4. Face à un manifeste écrit de la manière documentée, il
rapportait donc `total_ids: 0`, listait chaque élément déclaré comme
orphelin, ne pouvait signaler ni un doublon, ni un id non monté, ni une
violation de convention, et répondait pourtant `ok: true`. Les deux
formes sont lues à partir de la 2.5.0. Un hôte qui bloquait sa CI sur
`has_errors` peut voir son premier échec après la mise à jour : c'est
un vrai positif qui a toujours été là, pas une règle nouvelle.

<!-- u 8cb460800177 | 76 10.2 CLI: `npx nac3 validate <target>` | heading -->
### 10.2 CLI : `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Enveloppe `validate_global` plus un lint statique de cohérence entre
HTML et manifeste. Codes de sortie :

<!-- u 54affecdb5b9 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
- `0` -- aucun constat de sévérité >= au seuil configuré.
- `1` -- il y a des constats.
- `2` -- la cible elle-même n'a pas pu être chargée.

<!-- u 62c5dfe68407 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Utile en CI : `npx nac3 validate ./dist/index.html --severity=error`.
Le paquet expose la CLI sous deux noms de binaire, `nac3` et `nac` ;
utilisez celui qui n'entre pas en collision avec un autre outil de
votre PATH.

<!-- u 01fa36c8d26c | 77 11. The system around NAC3 | heading -->
## 11. Le système autour de NAC3

<!-- u 7ad464281bfd | 77 11. The system around NAC3 | prose -->
NAC3 est une couche de contrat. Pour transformer une page conforme à
NAC3 en application pilotée à la voix, il vous faut aussi :

<!-- u 10116f319016 | 77 11. The system around NAC3 | prose -->
1. **Une source de reconnaissance vocale** (le SpeechRecognition du
   navigateur, l'API Whisper, etc).
2. **Un intermédiaire LLM** qui prend le texte de l'utilisateur +
   l'instantané que `NAC.describe()` donne de la page + une indication
   d'i18n, et émet des actions structurées : `[{kind: 'click',
   nac_id: 'X'}, {kind: 'fill', nac_id: 'Y', value: 'Z'}]`. Voir
   `guides/LLM_WIRING.md`.
3. **Un client de chat** qui tient la conversation et dispatche les
   actions. La référence est `js/nac-chat-client.js`.
4. **Une sortie de synthèse vocale** pour les réponses parlées (le
   SpeechSynthesis du navigateur, ElevenLabs, etc).

<!-- u 400f6554acb4 | 77 11. The system around NAC3 | prose -->
NAC3 ne normalise que la forme d'entrée et de sortie de l'étape 2
(l'instantané de `NAC.describe()` + la forme des actions). Les étapes
1, 3 et 4 sont hors spécification ; vous composez ce que vous voulez.

<!-- u 8fdddb8efd47 | 78 11.1 A screenless assistant routes through the intermed | heading -->
### 11.1 Un assistant sans écran passe par l'intermédiaire (v2.7)

<!-- u a1d3dbe29a30 | 78 11.1 A screenless assistant routes through the intermed | prose -->
Un appelant sans écran -- un IVR web, un assistant embarqué dans un
appareil, un interpréteur vocal sans aucune page ouverte -- utilise les
mêmes quatre pièces. Exactement deux choses changent, et aucune n'est
un primitif nouveau :

<!-- u 53c30ad543d7 | 78 11.1 A screenless assistant routes through the intermed | prose -->
1. **L'entrée de l'étape 2 est le MANIFESTE.** Il n'y a pas de page à
   photographier, donc l'instantané de capacités est
   `NAC.describePlugin(slug)` plus l'état déclaré lu avec `NAC.read` --
   pas `NAC.describe()`. Les étiquettes, les indices, les paramètres et
   les unités de 15.11 sont ce qui rend cet instantané énonçable, et
   c'est pour cela qu'ils existent.
2. **Le répartiteur utilise `NAC.call` / `read` / `subscribe`** là où
   une page aurait utilisé `click` / `fill` / `tab`. Le verbe change ;
   le contrat non.

<!-- u 039f62950e37 | 78 11.1 A screenless assistant routes through the intermed | prose -->
La SORTIE de l'étape 2 ne change pas : la même forme d'intention
structurée. Les étapes 1 et 4 -- le reconnaisseur et le synthétiseur --
restent en dehors de cette spécification, et cette section ne les y
fait pas entrer.

<!-- u 2c54f0c053b4 | 78 11.1 A screenless assistant routes through the intermed | prose -->
L'application de l'autre côté doit être dans le profil sans écran
(section 19) pour que l'appel soit auditable : sans document et sans
canal d'événements il n'y a personne pour recevoir la ligne de
provenance, et 19.4 refuse plutôt que d'agir sans témoin.

<!-- u 6e0906f8770c | 78 11.1 A screenless assistant routes through the intermed | prose -->
Référence : `demos/v27-headless-voice/voice-broker.mjs`, dont l'en-tête
dit laquelle des quatre pièces un déploiement remplace et laquelle il
conserve. La décision du propriétaire D-26 (2026-11-25) a écrit cette
porte ; elle existait avant, sans documentation.

<!-- u 9bd0d10006ac | 79 12. Stability guarantees | heading -->
## 12. Garanties de stabilité

<!-- u d448e3d3251d | 79 12. Stability guarantees | prose -->
Ce que cette spécification promet :

<!-- u 299877632664 | 79 12. Stability guarantees | prose -->
1. L'ensemble des rôles canoniques de la section 1 ne rétrécira pas. De
   nouveaux rôles PEUVENT être ajoutés dans les versions mineures.
2. La famille d'événements de la section 6 ne sera pas renommée. De
   nouveaux événements PEUVENT être ajoutés dans les versions mineures.
3. Les verbes de `NAC.click`, `NAC.fill`, etc., ne changeront pas de
   forme dans les versions mineures. De nouveaux champs facultatifs
   PEUVENT apparaître dans `opts`.
4. Les codes de constat de `validate_global` ne seront pas réutilisés
   pour des conditions différentes d'une version mineure à l'autre.
   Depuis la 2.5.0 chaque groupe de ce validateur porte un code, et
   tous sont publiés avec leur sévérité à
   `api/latest/findings.json` : comparez deux versions publiées et un
   code réutilisé est visible sans lire une seule source.

<!-- u 7401ca7e951e | 79 12. Stability guarantees | prose -->
Ce que cette spécification NE promet PAS :

<!-- u 0f44826d96f1 | 79 12. Stability guarantees | prose -->
1. La formulation exacte des messages d'erreur (ce sont des chaînes du
   catalogue i18n ; les localisations peuvent bouger).
2. La stratégie DOM pour trouver les éléments (`querySelector`
   aujourd'hui ; cela pourra devenir un index plus rapide plus tard).
3. La disposition interne du cache de manifestes. Traitez les
   manifestes comme en écriture seule côté hôte, et en lecture seule
   côté agent.

<!-- u a6934dd2b815 | 80 13. Open questions | heading -->
## 13. Questions ouvertes

<!-- u f9ce60b69c5c | 80 13. Open questions | prose -->
Elles sont suivies **ici**, dans cette section. Une révision antérieure
intitulait ceci « Questions ouvertes (suivies séparément) » et ne
disait jamais où était ce « séparément » ; il n'y avait aucun autre
registre. Une question qui aboutit à une décision quitte le tableau
ci-dessous et entre dans la section qu'elle affecte. Une question qui
devient une proposition concrète reçoit un RFC, et ceux-ci sont indexés
dans [`rfcs/README.md`](rfcs/README.md), le processus étant dans
[`CONTRIBUTING.md`](CONTRIBUTING.md).

<!-- u dcb4765e57ff | 80 13. Open questions | prose -->
Chaque ligne porte la version où elle a été évaluée pour la dernière
fois, pour qu'un lecteur distingue une question vivante d'une question
abandonnée. **Aucune ligne ne porte de version cible** : une promesse
datée qui dépasse sa date est pire qu'une promesse sans date, ce qui est
l'erreur que la section 5 commettait à propos de `payload_schema`.

<!-- u 7ba7f85b6358 | 80 13. Open questions | prose -->
| Question | État | Dernière évaluation | Où cela en est |
|----------|-------|---------------|-----------------|
| `data-nac-role="navigation"` devrait-il jamais résoudre vers un onglet ? | **DÉCIDÉ : non** | v2.5 | Décidé en 2.2.0 et appliqué depuis : un id préfixé `tab.` avec le rôle `navigation` lève `tab_id_manifest_role_drift`, et avec `STRICT_VALIDATION` (par défaut `true` depuis la 2.3.0) `NAC.register` lève. `tab_by_label` ne résout les onglets qu'à partir de `m.tabs[]` et `elements[role=='tab']`. `navigation` est une région repère, jamais un panneau commutable. Voir les sections 1 et 10. |
| `NAC.click()` devrait-il accepter des ids relatifs (par exemple `'./save'`) ? | **OUVERTE, non implémentée** | v2.5 | Le résolveur fait correspondre `data-nac-id` exactement et borne par plugin : l'actif, ou celui de `opts.plugin`. Ce bornage couvre déjà le cas que la question demandait (`NAC.click('save', {plugin:'invoice'})`), donc la pression pour une syntaxe relative est faible et rien n'est en cours. La décider impliquerait d'ajouter une grammaire de chemins à la section 2, où les ids sont déclarés opaques pour le runtime. |
| Les manifestes devraient-ils prendre en charge l'héritage / l'extension entre plugins (un manifeste de base étendu par un locataire) ? | **OUVERTE, candidate pour la prochaine majeure** | v2.5 | Non implémentée. **Ne pas confondre avec la section 15**, le « contrat d'extension de plugin » : celui-ci est livré en v2.5 et c'est un mécanisme de routage vers le backend (`registerPlugin` / `call` / `read` / `subscribe`), pas de l'héritage de manifestes. La question ici porte sur un manifeste qui dérive d'un autre, ce qui touche aux règles d'unicité d'id de la section 2, raison pour laquelle elle est gardée pour une majeure. |
| L'application de `payload_schema` devrait-elle être formalisée et activée ? | **DÉCIDÉ : non -- elle reste informative** | v2.7.0 | Décidé en 2.7.0 (D-15), après trois versions passées ouverte et sans date. Trois raisons, par ordre de poids. (1) Un agent ne peut pas distinguer un hôte qui valide d'un hôte qui ne valide pas, donc un schéma que CERTAINS runtimes appliquent est pire qu'un schéma qu'aucun n'applique : l'agent doit valider avant d'envoyer dans les deux cas, ce que la section 5 lui dit déjà. (2) Activer l'application ferait de chaque manifeste déjà en service un candidat au rejet à la mise à jour : le champ a été accepté et jamais vérifié depuis la 2.3, donc le schéma de personne n'a jamais eu besoin d'être juste. (3) La grammaire est un sous-ensemble de forme JSON-Schema précisément pour qu'un runtime n'ait pas à embarquer un validateur ; la formaliser défait cela. Un hôte qui veut valider la charge le fait dans son écouteur de `nac:action:requested`, où il dispose en plus du contexte applicatif que le schéma n'a pas. |
| Les constats de `validate_global()` devraient-ils porter un code du catalogue publié ? | **DÉCIDÉ : oui, livré en 2.5.0** | v2.5 | Chaque élément de chaque groupe porte `code` + `severity`, de sorte que la promesse 4 de la section 12 couvre désormais un ensemble réel au lieu d'un ensemble vide. Les cinq codes sont publiés sous `global_buckets` dans `api/latest/findings.json`, et le générateur les LIT depuis un cas de test qui provoque chaque groupe, au lieu de les écrire à la main : la version précédente écrivait `code: null` pour un groupe qui portait un code depuis la 2.5.0 et publiait les deux affirmations dans le même fichier. Construire ce cas de test est aussi ce qui a trouvé l'audit N-33 : le validateur ne pouvait pas voir un manifeste écrit sous la forme canonique. Voir 10.1. |

<!-- u 1ba12333695c | 81 13.5 Governance | heading -->
## 13.5 Gouvernance

<!-- u 091136995f4a | 81 13.5 Governance | prose -->
NAC3 est aujourd'hui porté par Yujin. La spécification, la
documentation et le runtime de référence sont tous publiés sous
Apache-2.0. (Le runtime était étiqueté MIT à l'époque des deux dépôts,
avant la 2.5 ; il a été harmonisé en Apache-2.0 sur tous les artefacts
NAC3 lors de la consolidation du 2026-05-23. Voir `LICENSE` et
`runtime/LICENSE`.) Yujin s'engage à transférer NAC3 à une fondation
neutre (un groupe communautaire du W3C, la Linux Foundation, ou un
organisme industriel équivalent) si et quand l'adoption justifiera une
gouvernance neutre. En attendant, les changements de spécification
suivent le processus RFC documenté dans `CONTRIBUTING.md`, avec une
période de commentaire public d'au moins 14 jours pour tout changement
qui touche l'API publique ou les formats de transport.

<!-- u fd9fc738b52c | 81 13.5 Governance | prose -->
Pour les adoptants : la licence uniforme Apache-2.0 garantit que la
spécification et le runtime survivent à tout changement du statut
sociétaire de Yujin. Vous pouvez forker l'un ou l'autre, faire tourner
l'un ou l'autre et livrer l'un ou l'autre, aujourd'hui et après notre
disparition. Ce document consigne l'engagement pour que le chemin vers
cette survie soit explicite, et non implicite.

<!-- u 4d62e1227df1 | 82 14. Reference implementation | heading -->
## 14. Implémentation de référence

<!-- u 52d4fad55b7e | 82 14. Reference implementation | prose -->
L'implémentation canonique est le runtime de référence distribué sous
forme du paquet NPM `@nac3/runtime`. La source normative de la version
est la constante `NAC.version` du runtime lui-même, publiée comme
donnée à `api/latest.json` (voir la section 9.1). Cette section ne
répète volontairement pas un numéro de version : elle portait
`2.5.0-alpha.5` alors que le paquet avait déjà avancé, ce qui est la
même classe de défaut que les exemples périmés retirés des sections 5
et 9. Elle livre :

<!-- u 65f8174ff33b | 82 14. Reference implementation | prose -->
- `js/nac.js` -- le runtime central : l'API publique impérative + d'
  introspection de la section 5 (click/fill/select/tab,
  click_by_verb/tab_by_label, invoke/utter, edit_field,
  setCapabilities, syncPlugin, request_authority/confirm_action,
  registerPlugin/call/read/subscribe, narrate/context/tree,
  expect/diff, describe, validate_global, ...). Publié comme l'entrée
  `main`/`module`/`browser` du paquet (`dist/nac.mjs`).
- `js/nac-v2-extensions.js` -- les primitives brownfield + de tableau
  de données qui s'accrochent au même `window.NAC` après le chargement
  du noyau : arbre de portée, autoRegister, capture éphémère, HMAC,
  attestation d'isTrusted, catalogue i18n (`t`/`locale`), et toute la
  famille `registerDataTable` / `dt_*` des tableaux de données
  (section 5.3). Publié comme `@nac3/runtime/extensions`
  (`dist/nac-v2-extensions.mjs`). Le runtime central NE porte PAS la
  surface `dt_*` ; chargez ce module pour l'obtenir.
- `js/nac-chat-client.js` -- un client de chat de référence qui branche
  la voix + le LLM + le dispatcheur. Publié comme
  `@nac3/runtime/chat-client`.

<!-- u 3267a25cd9bb | 82 14. Reference implementation | prose -->
Le paquet expose aussi une CLI sous les noms de binaire `nac3` et `nac`
(`dist/cli.js`, section 10.2).

<!-- u ada8333c036b | 82 14. Reference implementation | prose -->
D'autres implémentations sont bienvenues (Python pour des exécuteurs
d'automatisation natifs, Rust pour des agents embarqués, etc).
L'autorité, c'est la spécification, pas le code JS.

<!-- u 7f5696ea67d1 | 83 15. Plugin extension contract -- canvas + API surfaces  | heading -->
## 15. Contrat d'extension de plugin -- surfaces canvas + API (v2.5, étendu en v2.6 et en v2.7)

<!-- u 7d116da9b14a | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Les sections 1-14 supposent que la surface pertinente pour l'agent est
le **DOM**. Tout élément adressable a un attribut `data-nac-id`, tout
verbe se déclenche par `el.click()`, toute lecture d'état vient de
`el.getAttribute(...)`. Cela marche pour les applications dont le
châssis ET le contenu vivent dans des nœuds du DOM.

<!-- u 0551bce3d392 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Cela ne marche pas pour les applications dont une partie de la surface
est un **canvas** (LibreOffice / Collabora Online, Figma, Excalidraw,
Miro, tout éditeur WebGL maison). Le châssis peut rester du DOM (barres
d'outils, boîtes de dialogue), mais les commandes doivent souvent
passer par l'API publique de l'application elle-même (postMessage, SDK
de plugins, pont de script), et l'état peut n'être pas lisible du tout
depuis le DOM.

<!-- u 72264fb0f469 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
La v2.5 ajoute un petit ensemble de primitives qui permettent à un
plugin NAC3 de déclarer son propre contrat de routage vers de telles
surfaces. Le runtime reste agnostique de toute application
particulière : il apprend à parler à l'une d'elles uniquement en lisant
le manifeste du plugin.

<!-- u a0c38306ba57 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
La v2.6 n'ajoute aucune nouvelle façon d'ATTEINDRE une application :
les backends de 15.4 couvrent déjà celles qui existent. Ce qu'elle
ajoute, c'est la moitié qui manquait pour qu'un plugin vive dans son
propre dépôt -- comment un agent TROUVE un plugin qu'il n'a pas
enregistré (15.10) et COMPREND ce que ses verbes prennent (15.11), une
source d'événements réelle qui n'est pas postMessage
(`emitter-listen`, 15.4), les deux portées qui manquaient à `sdk-call`
(un objet d'API hors de `window`, et des arguments positionnels), une
règle d'échec fermé pour un observateur qui n'a rien à observer, et un
espace de codes déclaré pour les erreurs propres à un plugin (15.9). Un
manifeste écrit contre la v2.5 n'a besoin d'aucune modification.

<!-- u eb9b5da3f8a1 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
La v2.7 n'ajoute pas non plus de primitive, ni de champ de manifeste.
Ce qu'elle ajoute, c'est 15.12 : QUELLE surface entre par laquelle des
trois portes, et pourquoi -- pour qu'un adoptant qui arrive avec une
grille virtualisée, une carte, un lecteur, un PDF embarqué ou une scène
3D trouve son propre cas nommé au lieu de le déduire du silence. Rien
de ce que fait un manifeste v2.5 ou v2.6 ne change.

<!-- u 6d9a90384f28 | 84 15.1 Why a new primitive set | heading -->
### 15.1 Pourquoi un nouvel ensemble de primitives

<!-- u a7e9cf90c978 | 84 15.1 Why a new primitive set | prose -->
Le `NAC.click(id)` qui ne connaît que le DOM ne peut pas :

<!-- u 38b34f7795c3 | 84 15.1 Why a new primitive set | prose -->
- Envoyer un postMessage `Send_UNO_Command` à une iframe Collabora en
  bac à sable.
- Appeler `figma.currentPage.selection = [...]` dans le bac à sable de
  plugins de Figma.
- Invoquer `excalidrawAPI.setElements(...)` sur une ref React.
- Lire si Gras est actif sur la sélection courante de Collabora (la
  barre d'outils le reflète ; le canvas le cache).

<!-- u 7495e48dfe8c | 84 15.1 Why a new primitive set | prose -->
Le correctif **n'est pas** d'étendre `NAC.click` avec des heuristiques
de détection de backend. Le correctif est d'ajouter un verbe explicite
et agnostique qui prend un slug de plugin et un chemin de verbe, et qui
laisse le manifeste du plugin déclarer comment ce verbe est routé.

<!-- u d450f22a1934 | 85 15.2 The primitives | heading -->
### 15.2 Les primitives

<!-- u 2eeaa810cab5 | 85 15.2 The primitives | prose -->
- `registerPlugin(slug, manifest)` enregistre un plugin v2.5. Un même
  `slug` PEUT apparaître à la fois dans le registre des manifestes du
  DOM (section 5) et dans le registre des extensions v2.5 ; les deux
  coexistent. Les appels v2.5 ne résolvent que par le registre v2.5.
- `call` invoque un verbe déclaré. Le routage est choisi par le
  manifeste, pas par l'agent. Il se résout avec ce que le backend a
  renvoyé (souvent `undefined` / `{ok: true}`) ; il rejette avec
  `NacError` si le verbe est inconnu, si le backend échoue, ou si la
  forme de la réponse est invalide.
- `read` renvoie une valeur d'état déclarée. Le runtime parcourt la
  chaîne de replis de l'état dans l'ordre déclaré et renvoie la
  première source qui se résout ; il ne rejette que lorsque toutes les
  sources de la chaîne ont échoué.
- `subscribe` attache un écouteur à un événement déclaré. Il renvoie un
  identifiant que l'appelant passe à `unsubscribe` pour nettoyer. Les
  événements PEUVENT être adossés à une vraie source d'événements en
  amont ou synthétisés par interrogation périodique /
  MutationObserver -- le manifeste déclare lequel.

<!-- u 7772ddc10dc0 | 85 15.2 The primitives | prose -->
- `plugins()` renvoie un descripteur pour chaque plugin v2.5 enregistré,
  triés par slug ; `describePlugin(slug)` en renvoie un. Les deux sont
  en lecture seule : le descripteur est une COPIE, de sorte qu'un
  appelant ne peut pas atteindre le registre vivant à travers lui
  (sec. 15.10).
- `registerApiHandle(name, obj)` publie un objet d'API sous un nom
  qu'un manifeste peut référencer avec `handle`. L'objet lui-même
  n'entre jamais dans le manifeste -- les manifestes restent du JSON
  pur.

<!-- u 067147ad40b2 | 85 15.2 The primitives | prose -->
- `profile(slug)` répond si un plugin enregistré a besoin d'un
  document, MESURÉ depuis ses liaisons et non depuis ce qu'il a déclaré
  (sec 19.1). `setEventSink(fn)` installe le seul canal qui n'est pas
  le DOM, de sorte que la famille `nac:plugin:*` survit là où aucun
  document n'existe ; `provenanceStatus()` indique quels canaux sont
  vivants et compte chaque ligne qui n'est arrivée à aucun
  (sec 19.4). Les quatre sont SYNCHRONES : elles lisent ou écrivent un
  état local et n'atteignent aucune surface.

<!-- u 044a0193b3ae | 85 15.2 The primitives | prose -->
`call` et `read` atteignent une surface et sont donc asynchrones
(ils renvoient une Promise). `subscribe` est **synchrone** : il valide
le plugin, le chemin d'événement et le backend, attache le listener et
renvoie le handle, tout avant de retourner -- il signale donc l'échec
en LEVANT un `NacError`, pas en rejetant. `unsubscribe`, `plugins`,
`describePlugin` et le registre de handles ne touchent que de l'état
local et sont synchrones eux aussi ; `unsubscribe` est de plus
idempotent.

<!-- u 252dad493731 | 85 15.2 The primitives | prose -->
Que `subscribe` soit synchrone mérite d'être dit franchement, parce
que ce document disait le contraire jusqu'à la v2.7 alors que la
signature, trois paragraphes plus haut, déclarait la vérité. Un
consommateur qui croirait la prose écrirait
`await NAC.subscribe(...)` ---ce qui marche, puisque attendre ce qui
n'est pas une Promise est gratuit--- puis le protégerait avec
`.catch()`, ce qui ne marche pas : l'exception s'échappe sans être
attrapée et la page perd justement l'erreur que ce protocole a pris la
peine de lui nommer.

<!-- u 3a61a03890f1 | 86 15.3 Plugin manifest shape | heading -->
### 15.3 Forme du manifeste de plugin

<!-- u 5420f520d0d4 | 86 15.3 Plugin manifest shape | prose -->
Les manifestes sont du JSON pur (pas de callbacks JS). Forge, Sumi et
tout outillage futur les génèrent comme donnée ; le runtime interprète
les noms de backend à partir d'un vocabulaire fixe.

<!-- u c81d6471a0ab | 86 15.3 Plugin manifest shape | prose -->
Les verbes et les événements ont **exactement une** liaison. L'état a
un **tableau ordonné** de liaisons : le runtime parcourt la chaîne dans
l'ordre et renvoie la première source qui s'est résolue avec succès.

<!-- u 1d9c40764bd2 | 86 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) est également facultatif, et le déclarer est le SEUL
moyen d'entrer dans le profil de la section 19 -- il n'est jamais
inféré. Lorsqu'il est déclaré, chaque liaison est vérifiée contre le
profil au moment de l'enregistrement (19.1) ; lorsqu'il est absent, le
manifeste se comporte exactement comme en 2.5 et 2.6.

<!-- u 7144328b4a20 | 86 15.3 Plugin manifest shape | prose -->
Tout champ marqué `v2.6` est OPTIONNEL : un manifeste écrit contre la
v2.5 reste valide sans modification. Ce qui n'est pas optionnel, c'est
d'être bien formé QUAND il est déclaré -- un `label` qui n'est pas une
chaîne, ou une entrée de `params` d'un type hors du vocabulaire
ci-dessus, est rejeté au moment de l'enregistrement avec `invalid`
(sec. 15.11).

<!-- u 673180462720 | 87 15.4 Backend vocabulary | heading -->
### 15.4 Vocabulaire des backends

<!-- u 0adb57d301bd | 87 15.4 Backend vocabulary | prose -->
| Type | Utilisé pour | Champs obligatoires |
|------|----------|-----------------|
| `postmessage` | Verbe : poster un message vers une iframe via `postMessage`. | `target` (sélecteur CSS de l'iframe destinataire), `message` (la chaîne MessageId), `values` (objet littéral interpolé avec les arguments), `values_from_args` (tableau facultatif de clés d'argument transmises telles quelles) |
| `postmessage-listen` | Événement : écouter un `MessageId` entrant précis sur `window.message`. | `source` (sélecteur CSS de l'iframe servant à filtrer l'origine ; si omis, toute origine est acceptée), `message` (le MessageId à faire correspondre), `extract` (le DSL d'extraction sur les données du message) |
| `sdk-call` | Verbe ou état : appeler ou lire une fonction / propriété JS exposée sur `window` ou sur un handle d'API enregistré (un plugin Figma, l'API d'Excalidraw, une instance de carte). | `path` (chemin pointé, par exemple `figma.currentPage.selection`), `mode` (`assign` pour fixer le chemin à la valeur des arguments, `invoke` pour l'appeler comme fonction, `read` pour renvoyer la valeur qui se trouve au chemin) et, à partir de la v2.6 : `handle` (optionnel -- le nom d'un objet enregistré avec `NAC.registerApiHandle` ; le `path` est parcouru contre CET objet au lieu de l'objet global, c'est ainsi qu'on atteint une API qui n'atterrit jamais sur `window`), `args_order` (optionnel -- un tableau de noms d'arguments qui épelle la liste des arguments POSITIONNELS, de sorte qu'une signature comme `map.setView(center, zoom)` devienne exprimable ; sans lui, l'objet d'arguments voyage comme un argument unique, ce que fait tout manifeste de la v2.5) |
| `script-bridge` | Verbe ou état : invoquer le pont de script d'une application (le `CallPythonScript` de Collabora, le pont UNO de LibreOffice, Google Apps Script). | `bridge` (un identifiant propre au backend, comme `collabora.python`), `script` (identifiant du script), `function` (nom de la fonction à exécuter), `args` (objet littéral interpolé avec les arguments de l'appel), `response_match` (pour un état : le MessageId de réponse à attendre), `timeout_ms` (facultatif, 5000 par défaut) |
| `dom-mirror` | État : lire depuis un élément du DOM dont l'attribut / la classe / le texte reflète un état interne du canvas (par exemple un bouton de barre d'outils mis en évidence quand sa mise en forme est active sur la sélection courante). | `selector` (sélecteur CSS à interroger), `extract` (le DSL d'extraction, voir 15.5) |
| `same-origin-window` | État : lire depuis `iframe.contentWindow.<path>` quand l'iframe est de même origine. Le runtime détecte l'origine croisée et passe au repli suivant. | `target` (sélecteur CSS de l'iframe), `path` (chemin pointé dans `contentWindow`) |
| `synthetic-mutation` | Événement : synthétiser un événement en observant les mutations du DOM sur une ou plusieurs sources d'état et en réémettant quand la valeur observée change. | `observe` (tableau de chemins d'état à surveiller ; le runtime appelle `read` sur chacun et les compare entre les mutations), `throttle_ms` (optionnel, 100 par défaut), `root` (optionnel, v2.6 -- un sélecteur CSS d'un conteneur à observer à la place des nœuds miroirs eux-mêmes ; voir la règle d'échec fermé ci-dessous) |
| `synthetic-poll` | Événement : synthétiser un événement en interrogeant périodiquement les sources d'état. | `observe` (tableau de chemins d'état), `interval_ms` (250 par défaut) |
| `emitter-listen` | Événement (v2.6) : écouter une source d'événements RÉELLE qui n'est pas postMessage -- un émetteur d'événements JS exposé par une bibliothèque (`map.on('moveend')`, `video.addEventListener('timeupdate')`, le `pagechanging` de pdf.js, le `onresult` d'un moteur de reconnaissance). | `event` (obligatoire -- le nom de l'événement de la bibliothèque), `handle` (optionnel -- un handle d'API enregistré sur lequel écouter), `path` (optionnel -- chemin pointé jusqu'à l'émetteur ; résolu contre le handle quand il y en a un de déclaré, contre l'objet global sinon ; l'omettre signifie que le handle lui-même est l'émetteur), `method` / `off_method` (optionnel -- les noms des méthodes d'abonnement / désabonnement ; quand ils sont omis, le runtime détecte `on`/`off`, `addEventListener`/`removeEventListener` ou `addListener`/`removeListener`, dans cet ordre), `extract` (DSL d'extraction optionnel sur la charge que la bibliothèque remet à l'écouteur), `observe` (tableau optionnel de chemins d'état : au lieu de la charge brute, le runtime relit ces états au moment de l'événement et le callback reçoit cet instantané -- la forme utile pour une surface continue, où l'événement dit « ça a bougé » et l'état dit vers où) |

<!-- u c1e508051c97 | 87 15.4 Backend vocabulary | prose -->
Chaque backend DOIT être implémenté par le runtime comme un dispatcheur
autonome (`dispatch(binding, args, context) -> Promise<value>`).
Ajouter un nouveau type de backend à la spécification exige d'incrémenter
la version de la spécification ; les runtimes qui ignorent les backends
inconnus DOIVENT rejeter les manifestes qui les déclarent (pas de saut
silencieux).
`emitter-listen` est la raison pour laquelle ce document est en 2.6 et
non en 2.5.3.

<!-- u 0c57ed7d9d5d | 87 15.4 Backend vocabulary | prose -->
**Règle d'échec fermé pour un observateur qui n'a rien à observer
(v2.6).** `synthetic-mutation` résout chaque chemin d'état observé vers
l'élément du DOM que sélectionne son binding `dom-mirror` primaire.
Quand un sélecteur ne correspond à aucun élément, `subscribe` DOIT
refuser avec `backend_target_missing` ---en levant, puisqu'il est
synchrone (15.2)--- en nommant les chemins d'état et les sélecteurs qui
n'ont pas résolu. Il NE DOIT PAS renvoyer de handle : une souscription
qui n'observe rien se résout avec succès puis ne se déclenche jamais,
ce qui est précisément le dommage silencieux que ce protocole existe
pour supprimer ---et jusqu'à la 2.5.2 c'est ce que faisait le runtime
de référence.

<!-- u dd34fa1bbdf2 | 87 15.4 Backend vocabulary | prose -->
Un manifeste dont le nœud observé apparaît et disparaît légitimement --
la ligne d'une grille virtualisée, qui n'existe que tant qu'elle est
défilée dans la vue -- déclare `root` : un conteneur qui SURVIT au
nœud. Le runtime observe alors ce conteneur avec `subtree: true` et
re-résout les sélecteurs à chaque mutation, de sorte qu'un abonnement
pris pendant que le nœud était absent se déclenche quand le nœud se
monte. `root` lui-même doit résoudre, pour la même raison. Quand un
abonnement démarre sans rien de lisible et que l'état observé devient
lisible par la suite, cette transition est elle-même une émission : le
passage d'inconnu à connu est le changement que l'appelant attend. Tant
qu'un état observé n'est pas lisible, aucun événement n'est émis ; un
manifeste pour lequel l'ABSENCE est significative la déclare donc comme
une donnée -- un extracteur `present`, ou une liaison de repli dans la
chaîne.

<!-- u 269f89fd3507 | 88 15.5 Extractor mini-DSL | heading -->
### 15.5 Mini-DSL d'extraction

<!-- u d4919abaffe4 | 88 15.5 Extractor mini-DSL | prose -->
Les backends d'état et le backend d'événement `postmessage-listen` ont
souvent besoin de prélever un champ dans un objet plus grand. Le
runtime livre un minuscule DSL déclaratif pour que les manifestes
restent du JSON pur :

<!-- u edfb3ecdcba7 | 88 15.5 Extractor mini-DSL | prose -->
| Syntaxe | Signification | Exemple d'entrée -> sortie |
|--------|---------|-------------------------|
| `field.path.to.value` | Parcours d'un chemin pointé. | `{a:{b:1}}` avec `a.b` -> `1` |
| `attribute:NAME` | DOM seulement : lire `el.getAttribute(NAME)`. | `<i data-x="hi">` avec `attribute:data-x` -> `'hi'` |
| `text` | DOM seulement : lire `el.textContent`. | `<span>hi</span>` avec `text` -> `'hi'` |
| `classList.contains:CLASS` | DOM seulement : `el.classList.contains(CLASS)` -> booléen. | `<button class="active">` avec `classList.contains:active` -> `true` |
| `value` | DOM seulement : lire `el.value`. | `<input value="x">` avec `value` -> `'x'` |
| `present` | DOM seulement : renvoie `true` si le sélecteur a résolu un élément, `false` sinon. | le sélecteur a correspondu -> `true` |

<!-- u c21d2cceb93f | 88 15.5 Extractor mini-DSL | prose -->
La composition n'est pas prise en charge en v2.5 ; un extracteur est
exactement l'une des lignes ci-dessus. Un manifeste qui a besoin d'une
transformation complexe déclare plutôt un `script-bridge`.

<!-- u 8eaa22faba63 | 89 15.6 Fallback chain semantics for `state` | heading -->
### 15.6 Sémantique de la chaîne de replis pour `state`

<!-- u c1e30df97123 | 89 15.6 Fallback chain semantics for `state` | prose -->
`state[path]` est un tableau de liaisons. `NAC.read(plugin, path)`
parcourt le tableau dans l'ordre. Pour chaque liaison :

<!-- u 9b9d10966d70 | 89 15.6 Fallback chain semantics for `state` | prose -->
1. Le runtime invoque le dispatcheur du backend.
2. Si le dispatcheur se résout avec une valeur (y compris `false`, `0`
   et la chaîne vide, mais PAS `undefined`), `read` renvoie cette
   valeur.
3. Si le dispatcheur rejette, ou se résout avec `undefined`, le runtime
   passe à la liaison suivante du tableau.
4. Si aucune liaison n'a produit de valeur, `read` rejette avec
   `NacError('state_unreadable', ...)`, dont `err.attempts: [...]`
   porte une entrée par backend tenté, avec `{backend, reason}`.

<!-- u 68f0476ca245 | 89 15.6 Fallback chain semantics for `state` | prose -->
Justification : la chaîne encode l'ordre de préférence de l'auteur du
manifeste. La source la plus rapide, la moins coûteuse et la plus
fraîche est déclarée en premier ; les replis se dégradent avec
élégance. Le runtime ne choisit jamais en silence une source
inférieure en premier.

<!-- u ffedb5b06a01 | 90 15.7 Provenance for synthetic actions | heading -->
### 15.7 Provenance des actions synthétiques

<!-- u bc6190f2e478 | 90 15.7 Provenance for synthetic actions | prose -->
Chaque dispatch de `NAC.call` émet un événement `nac:plugin:invoked`
sur `document` après le retour du backend. La charge du détail :

<!-- u b527bd4cadd8 | 90 15.7 Provenance for synthetic actions | prose -->
Même forme pour `nac:plugin:read` (après un `read`) et
`nac:plugin:event` (la réémission d'un événement synthétisé). `source`
vaut `'agent'` par défaut ; les hôtes qui enveloppent le runtime dans
une interface utilisateur PEUVENT le remplacer via le mécanisme
existant `NAC.set_source(...)` (section 7).

<!-- u 07f550e23dcf | 91 15.8 Worked example -- Collabora Writer | heading -->
### 15.8 Exemple travaillé -- Collabora Writer

<!-- u cae1093b9441 | 91 15.8 Worked example -- Collabora Writer | prose -->
L'agent appelle `NAC.call('collabora.writer', 'uno.Bold')` ; le runtime
route par le backend `postmessage` et poste `Send_UNO_Command` vers
l'iframe. Pour confirmer que l'effet a eu lieu (voir la section 17),
l'agent appelle
`await NAC.read('collabora.writer', 'selection.isBold')` ; le runtime
essaie d'abord le miroir de la barre d'outils (rapide, gratuit) et se
rabat sur le pont de scripts Python si le miroir est indisponible.
L'agent ne sait jamais et ne se soucie jamais de savoir quelle source a
répondu.

<!-- u 35fc88c5f8c4 | 92 15.9 Errors | heading -->
### 15.9 Erreurs

<!-- u 850b72f10944 | 92 15.9 Errors | prose -->
`NAC.call` et `NAC.read` rejettent, et `subscribe` lève (15.2), avec
un `NacError` dont le `code` est l'un de :

<!-- u 4e985b2669c3 | 92 15.9 Errors | prose -->
- `plugin_not_registered` -- le slug n'a pas de manifeste v2.5.
- `verb_not_declared` -- le chemin du verbe n'est pas dans le
  manifeste.
- `state_not_declared` -- le chemin de l'état n'est pas dans le
  manifeste.
- `event_not_declared` -- le chemin de l'événement n'est pas dans le
  manifeste.
- `backend_unknown` -- le manifeste déclare un backend que le runtime
  n'implémente pas. Le manifeste DOIT être rejeté au moment de
  l'enregistrement ; cette erreur n'apparaît que si un runtime accepte
  un format de manifeste futur qu'il ne peut ensuite pas dispatcher.
- `backend_target_missing` -- la cible du backend (iframe, chemin JS,
  sélecteur DOM) est introuvable.
- `cross_origin_blocked` -- un `same-origin-window` a été tenté contre
  une iframe d'origine croisée.
- `state_unreadable` -- toutes les liaisons d'une chaîne d'état ont
  échoué ; voir 15.6.
- `timeout` -- un backend n'a pas répondu dans le `timeout_ms` qu'il
  déclare. La valeur par défaut est **5000 pour les verbes et 5000
  pour les lectures d'état**, et une liaison fixe la sienne avec
  `timeout_ms`. Jusqu'à la 2.6 cette ligne publiait « 1000 pour les
  lectures d'état », ce qu'aucune version n'a jamais implémenté : le
  seul backend qui peut expirer (`script-bridge`) lit
  `binding.timeout_ms || 5000` et ne regarde jamais qui l'a appelé. C'est le texte qui est
  corrigé, pas le code (D-16) : ramener à 1000 la valeur par défaut
  d'une lecture ferait qu'un backend qui répond en 1.4 s se mettrait
  à expirer à la mise à jour, sans que rien ne change dans le code de
  l'adoptant, et une lecture qui échoue plus lentement qu'annoncé
  coûte de la latence là où la direction inverse coûte de la
  correction.
- `invalid` -- la forme de l'argument est incorrecte (slug invalide,
  manifeste malformé au moment de l'enregistrement, etc).
- `no_document` (v2.7) -- un backend qui atteint sa surface À TRAVERS
  le document a été distribué là où il n'y a pas de document : pas de
  page, pas d'iframe, pas de sélecteur à résoudre. Il est levé par les
  six backends de 15.4 qui ont besoin du DOM et -- en dehors de ce
  contrat -- par les primitifs du DOM des sections 1 à 14, qui jusqu'à
  la 2.6 laissaient passer un `ReferenceError` brut. Voir 19.3.
- `provenance_unobservable` (v2.7) -- un plugin qui déclare
  `headless: true` a été atteint là où sa ligne `nac:plugin:*` ne peut
  arriver nulle part : il n'y a ni document NI récepteur d'événements.
  Refusé AVANT l'effet, parce qu'une action que personne ne peut
  auditer est le dommage silencieux que ce protocole existe pour
  supprimer. Voir 19.4.

<!-- u 70f6361618ed | 92 15.9 Errors | prose -->
**L'espace de codes de plugin (v2.6).** Les douze codes ci-dessus sont
tout le vocabulaire du contrat, et ils portent délibérément sur le
ROUTAGE : ils disent que le protocole n'a pas pu arriver, jamais
pourquoi l'application a dit non. Un plugin qui a besoin d'un code à
lui -- `row_not_materialized` comme quelque chose de distinguable de
« cette ligne n'existe pas », un document verrouillé, un export encore
en cours de rendu -- le lève sous le préfixe réservé `plugin.` :

<!-- u e55e6c0fb293 | 92 15.9 Errors | prose -->
`NAC.call` et `NAC.subscribe` exposent un tel code tel quel sur
`err.code`. Un code qui n'est NI l'un des douze NI sous le préfixe
`plugin.` est refusé comme `invalid`, la chaîne refusée étant
conservée sur `err.offending_code` : un code non déclaré qui a voyagé
quand même, c'est exactement ainsi qu'un vocabulaire cesse d'être un
vocabulaire. Le préfixe est réservé -- les codes du contrat ne le
prendront jamais, de sorte qu'un code de plugin ne peut jamais entrer
en collision avec un code futur.

<!-- u 15fbbc821ab2 | 93 15.10 Discovery of the registry (v2.6) | heading -->
### 15.10 Découverte du registre (v2.6)

<!-- u a097aa2c62cf | 93 15.10 Discovery of the registry (v2.6) | prose -->
Les sections 15.2 à 15.9 exigent toutes que l'appelant connaisse déjà
le slug et le chemin. Jusqu'à la 2.5.2 c'était la SEULE porte : le
registre n'était lisible que par exactement trois fonctions (`call`,
`read`, `subscribe`), de sorte qu'un agent qui n'avait pas enregistré
le plugin lui-même ne pouvait pas apprendre qu'il existe. Il lisait le
manifeste du DOM (section 5), trouvait le chrome, et la surface canvas
était invisible. Pour une surface qui ne déclare aucun DOM -- un plugin
uniquement vocal -- il n'y avait absolument rien à trouver.

<!-- u 09e09762d2d1 | 93 15.10 Discovery of the registry (v2.6) | prose -->
Règles :

<!-- u 63aa5ffa5e9c | 93 15.10 Discovery of the registry (v2.6) | prose -->
1. Les deux sont SYNCHRONES. Elles lisent un objet local ; rien n'est
   dépêché vers une surface, il n'y a donc aucune raison pour qu'un
   agent attende un aller-retour pour savoir ce qu'il y a.
2. Le descripteur est une **copie**. Un appelant NE DOIT PAS pouvoir
   atteindre le registre vivant à travers lui et réécrire le routage
   d'un autre plugin.
3. Les verbes, les chemins d'état et les événements reviennent triés
   par chemin, de sorte que deux lectures du même registre sont
   comparables octet par octet.
4. Un `label` / `hint` / `params` non déclaré se lit comme `null`,
   jamais comme une clé manquante : un lecteur n'a pas à distinguer
   « absent » de « non déclaré ».
5. `describePlugin` sur un slug non enregistré rejette avec
   `plugin_not_registered` (sec. 15.9).

<!-- u b5e736795954 | 93 15.10 Discovery of the registry (v2.6) | prose -->
La découverte est délibérément une lecture de ce que le manifeste
DÉCLARE, et non un sondage de la surface. Elle dit à un agent ce qui
existe et comment le nommer ; savoir si la surface répond aujourd'hui,
c'est à cela que servent `call` et `read`.

<!-- u b84b352e07b2 | 94 15.11 Self-description (v2.6) | heading -->
### 15.11 Auto-description (v2.6)

<!-- u 6dc4462ec38a | 94 15.11 Self-description (v2.6) | prose -->
La moitié DOM de ce protocole porte un nom humain et une liste de
champs typée depuis la v1 (`data-nac-label`, `data-nac-a11y-hint`,
`fields[]` avec un type, section 6). La moitié plugin n'en portait
aucun : un manifeste déclarait OÙ un verbe est routé et rien sur
comment il s'appelle ni sur ce qu'il prend. Sur une surface continue,
l'actionnable EST l'argument -- une coordonnée et un zoom, un instant
sur une frise, une page et un champ de formulaire, une pose en trois
dimensions -- et rien ne déclarait sa forme, son unité ni sa plage. Un
exécuteur vocal ne pouvait même pas nommer le verbe à voix haute.

<!-- u 522e41246c77 | 94 15.11 Self-description (v2.6) | prose -->
`label`, `hint`, `params` (verbes), `label` / `hint` / `unit` (état et
événements) comblent cela. Tous optionnels ; tous relus via 15.10.

<!-- u 2f2e60b59631 | 94 15.11 Self-description (v2.6) | prose -->
1. Un `label`, un `hint` ou une `unit` déclaré DOIT être une chaîne non
   vide ; sinon le manifeste est rejeté au moment de l'enregistrement
   avec `invalid`.
2. `params` DOIT être un tableau. Chaque entrée DOIT porter un `name`
   (unique au sein du verbe) et un `type` parmi
   `string | number | boolean | object | array`. `required`, `unit`,
   `min`, `max`, `enum`, `label` et `hint` sont optionnels, et leur
   type est vérifié quand ils sont présents. Tout le reste est
   `invalid`.
3. L'étiquette d'un CHEMIN d'état est la première que sa chaîne
   déclare. Un chemin d'état est une valeur avec une liste ordonnée de
   sources (sec. 15.6), il est donc nommé une seule fois, par celle des
   sources qui le nomme.
4. `params` déclare la forme de l'objet `args` que `NAC.call` reçoit.
   Le runtime ne valide PAS les arguments contre lui : la déclaration
   existe pour qu'un agent puisse composer un appel et qu'un exécuteur
   vocal puisse l'énoncer, et une surface qui a besoin que ses
   arguments soient contraints les contraint là où ils atterrissent.
5. Rien de tout cela n'est traduit par le runtime. Une étiquette est
   écrite dans la langue de l'application ; un hôte qui en parle une
   autre localise à sa propre couche (section 4.3).

<!-- u a52fa1c39c18 | 95 15.12 Which surface enters by which door (v2.7) | heading -->
### 15.12 Quelle surface entre par quelle porte (v2.7)

<!-- u 58d2df275836 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Les sections 15.1 à 15.11 disent COMMENT un plugin atteint une surface.
Elles n'ont jamais dit QUELLES surfaces un adoptant est censé apporter,
si bien qu'un évaluateur arrivant avec une grille virtualisée, une
carte, un lecteur vidéo, un PDF embarqué ou une scène WebXR ne trouvait
son cas dans aucune des deux listes -- ni dans ce que le protocole
couvre, ni dans ce qu'il déclare hors de portée -- et devait deviner.
Deviner en faveur du protocole est la direction coûteuse : cela se
découvre après la migration, pas avant.

<!-- u 89fb80dcb7f5 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Cette section est la réponse, surface par surface. Elle n'ajoute
aucune primitive, aucun backend et aucun champ de manifeste : un
manifeste écrit contre la v2.5 ou la v2.6 n'a besoin d'aucun
changement. Ce qu'elle ajoute, c'est une porte pour chaque surface, et
la raison.

<!-- u bc236975a142 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Il y a trois portes et seulement trois :

<!-- u aa7f88b00c42 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
- **DOM** (sections 1-14). Ce qui est actionnable est un nœud ; le nom
  se résout en interrogeant le document.
- **Ce contrat d'extension** (section 15). Ce qui est actionnable n'est
  pas un nœud, ou l'action n'est pas un clic. Un plugin déclare le
  routage et le runtime reste agnostique de l'application.
- **Hors de portée**, déclaré. La surface est nommée comme une limite
  publiée et le protocole refuse au lieu de se dégrader. Une limite
  déclarée est une qualité d'un protocole dont toute l'affirmation est
  qu'il ne fait pas de dégât en silence.

<!-- u 52a69f10082e | 95 15.12 Which surface enters by which door (v2.7) | prose -->
| Surface | Porte | Où |
|---|---|---|
| Collections virtualisées (react-window, TanStack Virtual, ag-grid) | contrat d'extension | 15.12.1 |
| Canvas de carte (Leaflet, Mapbox GL, Google Maps) | contrat d'extension | 15.12.3 |
| Lecteurs joignables par script (Video.js, Plyr, l'API iframe de YouTube, un `<video>` ou `<audio>` nu) | contrat d'extension | 15.12.4 |
| La barre de contrôles propre du navigateur | hors de portée | 15.12.4 |
| PDF embarqué dans un lecteur fondé sur le DOM (pdf.js et apparentés) | contrat d'extension | 15.12.5 |
| PDF embarqué dans le lecteur intégré du navigateur | hors de portée | 15.12.5 |
| Scènes XR et 3D (WebXR, Three.js, Babylon, Unity WebGL) | hors de portée | 15.12.6 |
| Interfaces uniquement vocales sans document (un IVR web, un assistant sans écran, un appareil vocal) | contrat d'extension, dans le profil sans écran de la section 19 -- et l'intermédiaire de 11.1 | 15.12.7 |
| Canvas de dessin et de scène (Excalidraw, Figma, Miro, Collabora, un graphique peint dans un `<canvas>`) | contrat d'extension | 15.12.8 |
| Le raster d'un canvas (lire la trame, OCR par-dessus, pointer au pixel) | hors périmètre | 15.12.8 |
<!-- u f311d8b01d82 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
La ligne « voix seule » est celle que ce tableau n'a pas pu remplir à
sa publication, et la raison pour laquelle elle a eu sa propre
décision est en 15.12.7 : ce n'a jamais été une question de routage.
Les deux dernières lignes sont arrivées avec la v2.11 et sont une
seule surface vue de ses deux côtés : les objets d'un canvas entrent,
les pixels d'un canvas non (15.12.8).
<!-- u 1b08735f2960 | 96 15.12.1 Virtualised collections | heading -->
#### 15.12.1 Collections virtualisées

<!-- u 89a7be5cbf1b | 96 15.12.1 Virtualised collections | prose -->
La surface la plus courante du logiciel de gestion, et celle où ce
protocole ressemble le plus à son propre ennemi : les vingt premières
lignes répondent, la ligne 4000 non, parce que le virtualiseur ne l'a
jamais montée. Un nom qui fonctionne jusqu'à ce que l'utilisateur fasse
défiler est exactement le dégât silencieux que NAC3 existe pour
supprimer.

<!-- u 381211d999de | 96 15.12.1 Virtualised collections | prose -->
Le routage n'est pas le plus dur -- un virtualiseur a une API et
`sdk-call` l'atteint. Le plus dur, c'est que dans une collection
virtualisée L'IDENTITÉ SURVIT AU NŒUD, alors que la section 7 résout
les noms en interrogeant le document. Les règles :

<!-- u a108628cc0c1 | 96 15.12.1 Virtualised collections | prose -->
1. Le nom d'une ligne dérive de sa clé dans les DONNÉES -- une clé
   primaire, un ordinal stable -- et jamais de sa position à l'écran. Un
   nom qui signifie « la troisième ligne visible » n'est pas
   adressable : après un défilement, il désigne une autre ligne.
2. Les primitives du DOM (section 5) gardent exactement leur sens. La
   ligne démontée, `NAC.find` ne résout rien et `NAC.click` échoue en
   se fermant. C'est correct, et un runtime NE DOIT PAS le contourner
   en faisant défiler de lui-même : déplacer la fenêtre de
   l'utilisateur pour satisfaire une recherche est un effet de bord que
   personne n'a demandé.
3. Atteindre une ligne que les DONNÉES ont et que le DOM n'a pas est un
   appel de plugin, et le plugin DOIT distinguer les deux échecs avec
   deux codes qui lui sont propres (15.9) :
   - `plugin.row_not_materialized` -- la ligne existe dans la
     collection et n'est pas montée. On peut réessayer après l'avoir
     matérialisée.
   - `plugin.row_not_found` -- il n'y a pas de telle ligne. Réessayer
     ne marchera jamais.
   Un seul code pour les deux est le défaut que cette règle interdit :
   avec un code unique, un agent ne peut pas distinguer « fais défiler
   et réessaie » de « arrête-toi ».
4. La matérialisation est un VERBE DÉCLARÉ du plugin et l'adoptant en
   est le propriétaire, parce que seul l'adoptant sait quel conteneur
   défile et quelle API fait venir une ligne. Le verbe DOIT être
   idempotent : demander une ligne déjà à l'écran réussit sans rien
   déplacer.
5. Un abonnement portant sur une ligne qui n'est pas montée est un
   choix déclaré et jamais un accident. Déclaré SANS `root`, il DOIT
   être refusé avec `backend_target_missing` (15.4) : un handle qui ne
   se déclenche jamais est un échec silencieux ayant la forme d'un
   succès. Déclaré AVEC `root` -- un conteneur qui survit à la ligne --
   il est accepté et se déclenche quand la ligne monte, et c'est la
   forme qu'une collection virtualisée devrait publier.
6. Un nom pris pendant que la ligne était à l'écran et utilisé après
   son démontage se comporte comme le disent (2) et (3) : le nom reste
   valide, le nœud non, et la réponse dit laquelle des deux choses est
   arrivée.

<!-- u 0126582ef59c | 96 15.12.1 Virtualised collections | prose -->
**`declareVirtual` est le chemin qui existait avant cette porte, et il
continue de fonctionner.** `NAC.declareVirtual(spec)` est dans le module
d'extensions depuis la 2.0 -- un motif de slug avec `{i}`, un compte et un
resolveur -- et il repond a cette meme surface par la porte du DOM. Il resout
une ligne en un seul appel et renvoie `null` pour LES DEUX echecs : le motif
qui n'a rien trouve, et l'indice hors de la collection. C'est un seul code
pour deux reponses, ce que la regle 3 interdit precisement. Le proprietaire a
beni CETTE porte (D-30, 2026-11-27) : une collection virtualisee entre par le
contrat d'extension de la section 15, et c'est ce qu'ecrit un nouvel
adoptant. `declareVirtual` n'est ni retire ni deprecie en avertissement -- la
promesse 7 de la section 12 signifie que le code ecrit contre lui en 2.0
continue de tourner sans changement -- mais il ne satisfait pas la regle 3,
donc un agent qui conduit une collection a travers lui ne peut que reessayer
a l'aveugle. Les deux ne sont pas equivalents, et lequel un arbre utilise
n'est pas une affaire de gout.

<!-- u e76018f0da87 | 96 15.12.1 Virtualised collections | prose -->
Plugin de référence et reçu : `demos/v27-virtual-grid/`, 10,000 lignes
sur un virtualiseur écrit à la main, piloté par
`scripts/run-demo-v27-virtual-grid.mjs`.

<!-- u df82cffa9cd1 | 97 15.12.2 Positions, instants and areas are arguments, no | heading -->
#### 15.12.2 Les positions, les instants et les aires sont des arguments, pas des noms

<!-- u e7815238fc61 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
Trois surfaces du tableau -- les cartes, les frises temporelles des
lecteurs et les scènes 3D -- partagent un problème qui n'a rien à voir
avec la façon de les atteindre : ce sur quoi l'utilisateur veut agir est
UN POINT DANS UN ESPACE CONTINU. « Centre sur Berlin. » « Va à la
minute quatre. » « Sélectionne tout ce qui est dans ce rayon. » Un nom
ne peut pas dire cela, et ces points sont en nombre infini, donc aucun
registre de noms ne peut les énumérer.

<!-- u 5d0b538d5da4 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
NAC3 N'AJOUTE PAS de schéma d'adressage continu. C'est une décision, et
non un oubli. Le vocabulaire est celui que 15.11 publie déjà :

<!-- u 6728245d35db | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
- L'ÉLÉMENT est nommé : la carte, le lecteur, la scène. Un id.
- La POSITION est un ARGUMENT d'un verbe déclaré -- typé, avec son
  unité et son intervalle dans `params` (15.11). `view.set` prend des
  degrés ; `media.seek` prend des secondes ; un rayon prend des mètres.
- Un agent compose l'appel à partir de cette déclaration et n'a jamais
  à deviner l'unité, ce qui est toute la raison d'être de `unit`.

<!-- u e5aba4edecf5 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
**Confirmer un effet sur une valeur qui bouge.** Les sections 6 et 18
confirment une action en observant un changement discret. Une valeur
continue met cela en échec : le temps qu'une lecture revienne, la
valeur a bougé, donc l'égalité sur une valeur échantillonnée n'est pas
une confirmation -- c'est une course que le protocole perdrait à
soixante images par seconde. Le contrat :

<!-- u 717a747f285a | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
1. Si la surface émet son propre événement de stabilisation --
   `moveend`, `seeked`, `ratechange` -- le plugin DOIT le déclarer
   (`emitter-listen`, 15.4) et CET événement est la confirmation. C'est
   la forme préférée, parce que la surface elle-même dit quand elle a
   cessé de bouger.
2. Si elle n'en émet aucun, le verbe du plugin NE DOIT PAS se résoudre
   sur un test d'égalité. Il se résout une fois que son backend a
   observé la valeur demandée dans une TOLÉRANCE que le plugin possède
   et déclare dans sa propre documentation -- un saut se confirme à une
   image près, pas à la microseconde. La tolérance appartient au
   plugin, jamais au runtime : le runtime ne peut pas savoir ce que
   « assez proche » veut dire sur une surface dont il ne sait rien.
3. Un agent NE DOIT PAS lire deux fois un état continu et déduire un
   effet de la différence. Autre chose a pu le déplacer : l'utilisateur,
   une animation, l'horloge du média.

<!-- u 3317dea36491 | 98 15.12.3 Map canvases | heading -->
#### 15.12.3 Canvas de carte

<!-- u f38573b32e79 | 98 15.12.3 Map canvases | prose -->
Une vraie carte est MIXTE, et la limite publiée sur le canvas se lit
comme si elle ne l'était pas. Les contrôles -- les boutons de zoom, le
sélecteur de couches, la boîte de recherche -- sont du DOM ordinaire et
sont couverts par les sections 1-14. Les tuiles sont toujours des
images. Les marqueurs sont du DOM dans Leaflet et des pixels dans
Mapbox GL ou deck.gl. Donc « une carte, c'est du canvas, donc c'est
exclu » est faux dans les deux sens, et un adoptant de Leaflet qui a lu
la limite et en a conclu que sa carte était entièrement couverte avait
aussi la mauvaise réponse.

<!-- u 7aefc4f180fe | 98 15.12.3 Map canvases | prose -->
La porte : les contrôles par le DOM, tout le reste par ce contrat. La
vue se règle avec un verbe dont les `params` déclarent des degrés et un
niveau de zoom (15.11), se relit par un chemin d'état, et se confirme
avec le `moveend` propre de la bibliothèque (15.12.2 règle 1). Les
pixels ne sont jamais lus, et un marqueur peint dans un canvas n'est
joignable que si la bibliothèque peut le nommer dans sa propre API --
ce qui est une déclaration qui revient au plugin, pas une promesse que
ce protocole fait pour lui.

<!-- u 251be4a9c6e3 | 98 15.12.3 Map canvases | prose -->
Plugin de référence et reçu : `demos/v26-leaflet-plugin/` contre
Leaflet 1.9.4, piloté par `scripts/run-demo-v26-leaflet-plugin.mjs` --
une bibliothèque que ce projet ne contrôle pas et ne peut pas ajuster
si le contrat ne lui convient pas.

<!-- u 40540a64315a | 99 15.12.4 Media players | heading -->
#### 15.12.4 Lecteurs multimédias

<!-- u f717ea5d46ff | 99 15.12.4 Media players | prose -->
Ce qui est actionnable dans un lecteur est moitié des boutons et moitié
un INSTANT. Les boutons sont du DOM quand le lecteur dessine les siens ;
l'instant, c'est 15.12.2. Deux cas, et la frontière entre eux n'est pas
là où un adoptant l'attend :

<!-- u 170d72d15e50 | 99 15.12.4 Media players | prose -->
- **Un lecteur joignable par script** -- Video.js, Plyr, l'API iframe
  de YouTube, ou un élément `<video>` / `<audio>` nu -- entre par ce
  contrat. Un élément média EST une API : `currentTime`,
  `playbackRate` et `textTracks` sont scriptables, de sorte que même un
  lecteur dont les CONTRÔLES appartiennent au navigateur est pilotable
  par son élément.
- **La barre de contrôles propre du navigateur** -- ce que peint
  `<video controls>` -- est hors de portée, pour la même raison qu'une
  racine d'ombre fermée : elle est peinte par l'agent utilisateur, pas
  par le document. Elle n'expose aucun nœud, elle ne peut pas porter
  d'attribut, et NAC3 ne lit pas les pixels. Un agent qui demande le
  bouton pause de la barre native ne l'obtient pas. Il obtient
  `media.pause` sur l'élément, qui est le même effet par une porte qui
  existe.

<!-- u 7116480ea294 | 99 15.12.4 Media players | prose -->
Les verbes déclarent leurs unités : un saut prend des secondes, une
vitesse prend un multiplicateur, une piste de sous-titres prend une
étiquette de langue BCP 47. La confirmation utilise les événements
propres de l'élément -- `seeked`, `ratechange`, `cuechange` -- selon
15.12.2 règle 1 ; un lecteur qui n'en émet aucun tombe sous la règle 2.

<!-- u 2965b9078c8a | 99 15.12.4 Media players | prose -->
Plugin de référence et reçu : `demos/v27-media-player/`, piloté par
`scripts/run-demo-v27-media-player.mjs`.

<!-- u 34d6c2201305 | 100 15.12.5 Embedded PDF | heading -->
#### 15.12.5 PDF embarqué

<!-- u e5a271c2c169 | 100 15.12.5 Embedded PDF | prose -->
La seule surface du tableau dont la réponse honnête dépend du LECTEUR
et non du protocole, aussi reçoit-elle les deux moitiés de la réponse
plutôt qu'un verdict.

<!-- u 245dd2830a58 | 100 15.12.5 Embedded PDF | prose -->
- **Le lecteur intégré du navigateur** -- ce que donne un `<embed>` nu,
  ou un `<iframe>` pointé sur un `.pdf` -- est HORS DE PORTÉE. C'est une
  surface interne de l'agent utilisateur : pas de nœuds, pas
  d'attributs, rien qu'un document puisse marquer, et la lire
  signifierait lire des pixels. Un agent qui demande la « page 7 » de
  ce lecteur reçoit un refus, pas une supposition.
- **Un lecteur fondé sur le DOM** -- pdf.js et ses apparentés -- entre
  par ce contrat. La page est un argument avec une unité (`page`), pas
  un nom, selon 15.12.2 ; la couche de texte est du vrai DOM ; les
  champs d'un AcroForm vivent dans le document et non dans la page,
  donc ils ne sont joignables qu'à travers l'API du lecteur et le
  plugin les déclare un par un ou pas du tout.

<!-- u 442b8bbef951 | 100 15.12.5 Embedded PDF | prose -->
Aucune des deux moitiés ne promet d'OCR, d'inférence de mise en page ni
de lecture de pixels. Un PDF qui est le scan d'une feuille ne porte
aucun texte à atteindre, et aucune porte de ce protocole n'y change
rien.

<!-- u c74611798cf7 | 101 15.12.6 XR and 3D scenes | heading -->
#### 15.12.6 Scènes XR et 3D

<!-- u f088bbd44442 | 101 15.12.6 XR and 3D scenes | prose -->
Hors de portée, sous son propre nom, et NON comme un cas particulier du
canvas -- la raison est différente et un adoptant mérite la vraie. Une
scène WebXR est peinte à travers WebGL, de sorte que la limite du
canvas se trouve la contenir, mais ce ne sont pas les pixels qui la
rendent hors d'atteinte :

<!-- u c83f58d03992 | 101 15.12.6 XR and 3D scenes | prose -->
1. L'unité adressable est une entité avec une pose et une orientation
   en trois dimensions, occultée par d'autres entités. Un nom ne la
   localise pas, et 15.12.2 déclare que ce protocole n'adresse pas un
   espace continu.
2. Il n'y a pas de clic. La sélection se fait par le regard, la saisie
   ou la manette, et elle a une durée.
3. La scène est dessinée à 72 ou 90 images par seconde sans événement
   discret disant qu'une action a eu lieu, de sorte que la détection
   d'effet de la section 18 n'a rien où s'ancrer.

<!-- u 85ed56cedc5a | 101 15.12.6 XR and 3D scenes | prose -->
Il n'y a pas non plus de standard en forme de DOM vers lequel router :
Three.js, Babylon, A-Frame et Unity WebGL exposent chacun un arbre de
scène différent, et aucun d'eux n'est le document.

<!-- u e908f4c118df | 101 15.12.6 XR and 3D scenes | prose -->
Si un adoptant apporte un cas réel, la porte serait ce contrat contre
l'arbre de scène d'un moteur -- A-Frame, dont les entités sont des
éléments, est la cible réaliste -- et c'est une décision future, pas une
promesse faite ici. Dépenser le budget du protocole sur la surface la
plus rare avant la plus courante (15.12.1) serait le mauvais ordre.

<!-- u 7e4772ec0fe0 | 102 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 Interfaces uniquement vocales, sans aucun document

<!-- u 046b8111eb32 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Une interface uniquement vocale n'a rien à baliser : un IVR web, un
assistant embarqué dans un appareil, un interpréteur vocal sans aucune
page ouverte. Jusqu'à la 2.7, ce protocole se parlait PAR la voix
au-dessus d'un document -- la voix était le canal d'entrée et la page
restait la surface.

<!-- u eac9131cfcfc | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
C'était la seule ligne que le tableau 15.12 n'a pas pu remplir à sa
sortie, et non parce que le routage était difficile. Elle demande si un
MANIFESTE à lui seul suffit pour opérer une application, et les deux
réponses possibles sont deux définitions de NAC3 qui ne peuvent pas
être vraies ensemble : une couche de balisage de documents, ou un
contrat sur des capacités dont l'incarnation la plus courante est un
document. La décision du propriétaire D-26 (2026-11-25) a choisi la
seconde et a demandé que les deux portes soient construites.

<!-- u 73024f87fc27 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Cette surface entre donc par deux portes à la fois, ce qu'aucune autre
ligne du tableau ne fait :

<!-- u 20bb2b419dae | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **Le côté application** entre par ce contrat d'extension, dans le
  **profil sans écran** de la section 19. Le manifeste est la surface ;
  chaque liaison l'atteint sans document ; et la provenance qui
  s'évanouissait là où aucun document n'existait voyage maintenant sur
  un canal qui n'est pas le DOM.
- **Le côté agent** entre par l'**intermédiaire** de la section 11.1.
  L'instantané de capacités est le manifeste et non une page, et le
  répartiteur appelle `call` là où une page aurait appelé `click`.

<!-- u 342643dd45a4 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Ce que cela ne fait PAS entrer, c'est la parole. Un reconnaisseur et un
synthétiseur sont en dehors de cette spécification (section 11) et y
restent : un protocole qui promettrait de transcrire promettrait
quelque chose qu'il n'implémente pas, et la 15.12 existe pour empêcher
exactement cela.

<!-- u 30aae91278ec | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Plugin de référence et reçu : `demos/v27-headless-voice/`, piloté par
`scripts/run-demo-v27-headless-voice.mjs` -- sans navigateur, sans
réseau et sans microphone, parce que l'absence d'écran est la surface
mise à l'épreuve.

<!-- u 9e6b621e842e | 103 15.12.8 Drawing and scene canvases (v2.11) | heading -->
#### 15.12.8 Canvas de dessin et de scène (v2.11)
<!-- u fff34013ca67 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
La surface qui donne son nom à cette section, et la ligne que ce
tableau n'a pas eue jusqu'à la v2.11. Un éditeur de documents, un
outil de design, un tableau blanc, un plan de diagrammes, un graphique
peint dans un `<canvas>` : l'hôte est un nœud, son intérieur est un
graphe de scène, et rien de cet intérieur n'est dans le document. La
décision du propriétaire D-38 (2026-11-29) l'envoie par ce contrat.
<!-- u 0524f4bbea80 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Ce fut la dernière ligne pour une raison qui mérite d'être écrite,
parce que ce n'est pas celle qu'on croit. **Le routage n'a jamais été
le difficile.** Un éditeur a une API, `sdk-call` l'atteint, et depuis
la v2.6 `registerApiHandle` atteint un objet d'API qui n'atterrit
jamais sur `window` --- c'est la forme qu'a un éditeur React. Ce qui
manquait, c'était l'**énumération**. `narrate`, `tree`, `context` et
`snapshot` résolvent en interrogeant le document (sections 16 et 17),
donc un tableau de cinq cents objets répond par rien, et un agent qui
peut appeler des verbes sur des objets qu'il ne peut pas lister
travaille à l'aveugle. La 15.12.1 a résolu le cas voisin en déclarant
une route d'état par clé de ligne --- ce qui marche pour dix mille
lignes connues d'avance, et ne survit pas à une surface où chaque
trait crée un objet que le manifeste n'a jamais nommé.
<!-- u 3e7af17d72d6 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
La porte est donc ce contrat plus une convention : **l'index de
l'intérieur.**
<!-- u 8e892c82e36e | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**1. On atteint l'intérieur par une route d'état.** Un greffon dont la
surface a un intérieur déclare `objects.index`, qui répond par une
entrée par objet que l'application considère adressable. Un manifeste
qui marque un conteneur `canvas` (section 1) et ne déclare aucun index
a déclaré une surface que personne ne peut énumérer ; c'est la
condition que cette sous-section existe pour supprimer.
<!-- u c232402c86a9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**2. Ce que porte une entrée.** `id`, `name` et `class` sont
OBLIGATOIRES. `label` et une géométrie DEVRAIENT y être quand
l'application les a : une `box` dans le système de coordonnées PROPRE
à l'application, dont l'unité est déclarée dans le manifeste selon
15.11 --- unités de scène pour un dessin, unités de canvas pour une
figure ---, plus toute propriété que l'application considère comme
faisant partie de l'objet. Une entrée PEUT porter `in_viewport` (voir
la règle 5) et PEUT nommer des relations entre objets, comme une
flèche nomme ses deux extrémités.
<!-- u 7dcfd659e5e9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**3. L'identité vient des DONNÉES, jamais de l'écran.** C'est la règle
1 de 15.12.1 appliquée à un objet qui n'a jamais eu de nœud, et c'est
la règle porteuse de toute la convention : un nom qui veut dire « la
troisième forme en partant de la gauche » n'est pas adressable, parce
que la quatrième devient la troisième dès que quelque chose bouge.
L'application PEUT reconstruire un objet --- une étiquette qui ne tient
plus est remise en page, et l'identifiant propre de la bibliothèque
change --- et le NOM que tient un agent DOIT survivre à cela. Un
greffon qui ne peut pas offrir un nom stable le dit dans son hint
plutôt que d'en offrir un qui dérive en silence.
<!-- u 3be607d2331d | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**4. Les coordonnées voyagent comme arguments, jamais comme noms**
(15.12.2). Un verbe prend `x` et `y` dans des unités déclarées ; rien
n'est adressé par l'endroit où il se trouve.
<!-- u 3d996774dd97 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**5. Les deux refus.** Un objet que l'index ne porte pas est
`plugin.object_not_found`. Un objet qui EST dans l'index et se trouve
hors de ce que l'utilisateur peut voir --- défilé, dépassé par le
zoom, sur un calque masqué ou dans une série masquée --- est
`plugin.object_offscreen`. Ce sont des réponses différentes pour la
même raison qui fait que 15.12.1 sépare une ligne qui n'existe pas
d'une ligne qui n'est pas peinte : l'une veut dire arrête, l'autre
veut dire amène-la dans la vue et réessaie, et un agent incapable de
les distinguer fera la mauvaise.
<!-- u 902213e69c32 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**6. Le raster reste dehors, déclaré.** Aucun primitif ne lit la
trame, aucun verbe ne pointe par coordonnée de pixel, rien ici ne fait
d'OCR sur ce qui a été peint. C'est la ligne entre ce protocole et un
agent qui travaille à partir de captures d'écran, et une limite écrite
est une qualité d'un protocole dont toute la revendication est qu'il
n'abîme pas en silence. Une application dont l'intérieur n'existe QUE
comme pixels --- une image matricielle, une page scannée, une image de
vidéo --- n'a pas d'index à déclarer et n'entre pas par cette porte.
<!-- u a49fd849550f | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**7. Ce que cette porte ne donne PAS.** `narrate`, `tree`, `context`
et `snapshot` restent aveugles à l'intérieur : ils résolvent contre le
document, l'intérieur n'a pas de nœuds, et ils exigent de toute façon
un document (section 19.3). Un agent énumère un canvas en lisant
`objects.index`. C'est déclaré plutôt que corrigé, à dessein :
apprendre à trois fonctions publiées à répondre pour l'intérieur d'un
greffon changerait le comportement d'appels qui renvoient aujourd'hui
un vide connu, et la promesse 3 de la section 12 vaut plus que la
commodité.
<!-- u f32add3398d1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**8. Cela n'ajoute aucun primitif, aucun backend et aucun champ de
manifeste.** Chaque pièce ci-dessus est une convention par-dessus ce
que 15.2 à 15.9 définissent déjà ; un manifeste écrit contre la v2.6
continue de marcher sans y toucher. Cela compte au-delà de la
propreté : la 15.4 déclare qu'ajouter un backend augmente la version
du mécanisme, et rien ici ne le fait.
<!-- u a1c401319e19 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**Les noms de verbes qu'un greffon DEVRAIT utiliser**, pour que deux
canvas écrits par deux équipes se ressemblent aux yeux d'un agent :
`object.create`, `object.connect`, `object.move`, `object.resize`,
`object.style`, `object.label`, `object.select`, `object.delete`,
`scene.clear`, `view.fit`, `view.scroll_to`. Une surface qui ne fait
que lire ne déclare que l'index et les verbes qu'elle a vraiment ;
déclarer un verbe qui n'est pas implémenté est le dommage silencieux,
pas en omettre un.
<!-- u 47276f86f4b1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Greffons de référence et reçus, tous deux contre des bibliothèques que
ce projet ne contrôle pas :
<!-- u e501c20de79b | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
- `demos/v29-excalidraw-canvas/`, piloté par
  `scripts/run-demo-v29-excalidraw-canvas.mjs` --- un vrai tableau
  Excalidraw : l'agent dessine un diagramme de douze objets,
  l'énumère, puis change la couleur, la taille, la position,
  l'étiquette et la sélection des objets qu'il a dessinés. Vérifié à
  chaque exécution : pendant que douze objets sont sur le tableau,
  l'éditeur apporte zéro nœud adressable au DOM et `NAC.tree()` n'en
  trouve aucun.
- `demos/v29-chartjs-canvas/`, piloté par
  `scripts/run-demo-v29-chartjs-canvas.mjs` --- une vraie figure
  Chart.js : un élément `<canvas>` dans le document, trois séries et
  quinze points dans l'index, chacun avec le nombre que le graphique a
  peint. Ses classes sont les rôles que la section 1 déclare déjà pour
  les mêmes concepts, `chart-series` et `chart-point`.
<!-- u f92a4c02f492 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | heading -->
## 16. Navigation en arbre (v2.5 -- LIVRÉ en 2.5.0-alpha.5 / RFC V25-02)

<!-- u 7a50acadcc20 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
Primitives de navigation hiérarchique des commandes, pour les parcours
d'assistance et les exécuteurs vocaux qui ont besoin de décrire ce
qu'ils peuvent faire depuis le focus courant.

<!-- u 726350183f41 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Surface d'API :**

<!-- u c57b2345c081 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Remonte depuis `document.activeElement` à travers les éléments
  ancêtres qui portent `data-nac-id`, en s'arrêtant à la racine du
  plugin. Renvoie un fil d'Ariane vide si rien n'a le focus dans le
  plugin. Le `label` de chaque maillon vient de `narrate` (section 17).

<!-- u 9345bb2ecfe1 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Énumère les enfants adressables IMMÉDIATS de `rootId` (ou de la
  racine du plugin si omis). « Immédiat » signifie qu'aucun autre
  élément portant `data-nac-id` ne se trouve entre le point de départ
  et l'enfant. Pour chaque entrée :
  - `label` résolu via `narrate`
  - `opens` reflète l'attribut `data-nac-opens` quand il est présent
  - `leaf` vaut `true` quand `data-nac-leaf` est présent

<!-- u b19ace6221f6 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Attributs pour l'auteur :**

<!-- u 8c4475faabe9 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `data-nac-opens="<target-nac-id>"` : déclare que ce nœud ouvre /
  descend vers l'élément identifié par l'id cible. Permet aux agents de
  suivre la chaîne de navigation sans deviner de noms.
- `data-nac-leaf` : marqueur terminal explicite ; les agents en aval
  savent qu'aucune descente supplémentaire n'est possible.

<!-- u 6a2e330ae9a8 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Erreurs :** `tree` renvoie `[]` pour un rootId inconnu (vide
silencieux, pas une erreur). `context` renvoie toujours
`{ breadcrumb: [] }` pour les plugins inconnus.

<!-- u 7a9670811789 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 17. Libellés d'assistance (v2.5 -- LIVRÉ en 2.5.0-alpha.5 / RFC V25-03)

<!-- u e6e2f1eecf4e | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Résolution canonique des libellés lisibles par un humain. Une seule
fonction pour les lecteurs d'écran, la synthèse vocale, les parcours
vocaux, les journaux d'audit, les surfaces d'assistance mobiles.

<!-- u 2ee6d3c1ba46 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  Renvoie `null` si le plugin ou le nac_id est introuvable. Sinon, le
  libellé suivant cet ordre de priorité strict :

<!-- u d1332c239eaf | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  1. **`aria-label`** -- l'accessibilité d'abord ; respecté sauf s'il
     n'est que des espaces.
  2. **le texte visible** -- le `textContent` de l'élément, en
     excluant tout sous-arbre imbriqué portant `data-nac-id` (ceux-là
     ont leur propre résolution de narrate ; ils sont exclus pour que
     la sortie parlée reste bornée).
  3. **`data-nac-label`** -- surcharge explicite de l'auteur ; utile
     quand le texte visible contient des glyphes d'icône ou des clés
     d'i18n.
  4. **le `nac_id` en dernier recours** -- le pire cas ; il signale
     « aucun libellé n'a été écrit ».

<!-- u ca12e3704975 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Les valeurs qui ne sont que des espaces, à n'importe quel niveau,
  retombent au niveau suivant.

<!-- u 05527df57e48 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Validation :** `validate_global()` peut émettre des avertissements
dans le groupe `plugin_instance_violations` pour les nac_id de forme
ordinale (`btn-1`, `btn-2`, ...) auxquels manque l'un quelconque des
libellés des niveaux supérieurs.

<!-- u 8352032c85cd | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 18. Détection de l'effet (v2.5 -- LIVRÉ en 2.5.0-alpha.5 / RFC V25-04)

<!-- u 229a636ff25c | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Comble le manque du « dommage silencieux » : un agent confirme l'EFFET
d'une action, pas seulement que la commande a été émise. Les deux
primitives se composent avec `NAC.read()`, donc n'importe quel backend
de V25-01 fonctionne (postmessage, sdk-call, dom-mirror, ...).

<!-- u fbede61e05ec | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Interroge `NAC.read(plugin, statePath)` jusqu'à ce que le
  comparateur renvoie une valeur vraie ou que l'échéance tombe. Se
  résout avec la valeur résolue ; rejette avec
  `NacError('timeout', ...)` à l'échéance.

<!-- u 2f8b051e6a19 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Les échecs de lecture pendant l'interrogation sont réessayés jusqu'à
  l'échéance (traités comme « pas encore observable », pas comme une
  erreur dure).

<!-- u 31222acebd2a | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Options :
  - `timeout_ms` (`5000` par défaut)
  - `poll_ms` (`100` par défaut)
  - `comparator` (`(cur, want) => cur === want` par défaut)
    Reçoit `(current, expected)` et renvoie un booléen.

<!-- u bfe42d1abbb0 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Lit l'état, attend `actionFn()`, relit l'état. Renvoie les deux
  instantanés et un booléen `changed` calculé par comparaison
  JSON-stringify (donc `undefined` face à une valeur est aussi signalé
  comme changé). Les échecs de lecture se replient sur `undefined`.

<!-- u 261f5079717f | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Notes de composition :** `diff` ne capture que l'instantané de DÉBUT
et celui de FIN ; il n'observe PAS les états intermédiaires à
l'intérieur de l'action. Utilisez `expect` si votre souci est « l'état
passe par telle valeur précise à un moment donné ».

<!-- u 88a0b938d8fe | 107 19. Headless profile -- the manifest as the surface (v | heading -->
## 19. Profil sans écran -- le manifeste comme surface (v2.7)

<!-- u 928d9c18c8e6 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
Les sections 1 à 14 adressent des nœuds. La section 15 adresse une
surface qu'un nœud ne peut pas atteindre. Aucune ne dit ce qui se passe
quand il n'y a AUCUN document, et la 15.12.7 envoie ce cas ici.

<!-- u b153ee5f21b3 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
Cette section n'ajoute aucun primitif et aucun backend. Ce qu'elle dit,
c'est que le contrat d'extension EST DÉJÀ une interface de capacités :
un plugin dont toutes les liaisons atteignent leur surface sans
document est opérable sans document, et `plugins()` +
`describePlugin()` sont la surface de résolution, parce qu'elles lisent
le manifeste et jamais la page. Ce qui manquait n'était pas le routage.
C'était la déclaration, les refus, et une chose qui était vraiment
absente : un canal de provenance qui ne soit pas le DOM.

<!-- u fbfc9a592553 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
**Ce que cela décide au sujet du protocole**, parce que les deux
affirmations ne peuvent pas être vraies ensemble : NAC3 est un contrat
sur des CAPACITÉS. Le document est son incarnation la plus courante,
celle que toutes les sections antérieures à la 15 écrivent, et celle
vers laquelle un adoptant devrait toujours se tourner quand une page
existe -- mais ce n'est pas la définition. Un nom se résout contre ce
que le contrat dit : un nœud, là où il y a un document ; une route
déclarée de verbe, d'état ou d'événement, là où il n'y en a pas.

<!-- u a674c817692d | 108 19.1 The profile is declared, and the predicate is mec | heading -->
### 19.1 Le profil est déclaré, et le prédicat est mécanique

<!-- u 469670229052 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Un manifeste entre dans le profil en le déclarant :

<!-- u b882bf1557cc | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Des neuf backends de 15.4, trois atteignent leur surface sans document
et six non. C'est une propriété de ce que chacun fait, pas une
politique :

<!-- u ec9fd021b8d2 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
| Backend | Dans le profil ? | Pourquoi |
|---|---|---|
| `sdk-call` | oui | parcourt une route pointée sur un handle d'API enregistré, ou sur l'objet global |
| `emitter-listen` | oui | s'abonne à l'émetteur propre de la bibliothèque |
| `synthetic-poll` | hérite | relit les routes d'état qu'il observe ; sans DOM exactement quand toutes le sont |
| `postmessage` | non | poste vers le `contentWindow` d'une iframe qu'un sélecteur CSS a trouvée |
| `postmessage-listen` | non | filtre `window.message` par cette même iframe |
| `script-bridge` | non | poste vers le `contentWindow` d'une iframe qu'un sélecteur CSS a trouvée |
| `dom-mirror` | non | lit un élément du DOM qu'un sélecteur CSS a trouvé |
| `same-origin-window` | non | lit dans le `contentWindow` d'une iframe |
| `synthetic-mutation` | non | observe les mutations du DOM avec un `MutationObserver` |

<!-- u 5b35c540a85e | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Les règles :

<!-- u 8a1e772fc399 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
1. **Le profil n'est jamais inféré.** `headless` absent signifie en
   dehors, ce qui est le cas de tout manifeste écrit avant la 2.7.
   Déclaré, il DOIT être un booléen : la chaîne `"true"` est une faute
   de frappe qui laisserait le plugin en silence hors du profil où il
   voulait entrer, elle est donc refusée et non convertie.
2. **Un manifeste déclaré est VÉRIFIÉ au moment de l'enregistrement.**
   `registerPlugin` DOIT refuser avec `invalid` lorsqu'une liaison a
   besoin d'un document, en nommant les fautives -- le runtime de
   référence rend aussi la liste entière sur `err.dom_required`.
   L'adoptant l'apprend sur le banc, pas sur un appareil sans écran.
3. **Une chaîne d'état est vérifiée EN ENTIER, pas à son premier
   maillon.** Une chaîne dont le recours est un `dom-mirror` marche
   dans un navigateur et se dégrade en rien sans lui. Hors du profil
   c'est une chaîne de recours légitime (15.6) ; dedans, c'est une
   erreur de déclaration.
4. **`synthetic-poll` hérite de la question** de chaque route d'état
   qu'il observe, et une route observée que le manifeste ne déclare pas
   est refusée pour elle-même : un sondage sur un état non déclaré se
   résout puis ne se déclenche jamais, ce qui est la forme d'échec que
   la 15.4 refuse déjà.
5. **`profile(slug)` répond pour N'IMPORTE QUEL plugin enregistré**,
   déclaré ou non, et sépare les deux questions : `declared_headless`
   est ce que le manifeste a affirmé ; `headless` est ce que ses
   liaisons mesurent. Ils diffèrent quand un manifeste marcherait sans
   page et ne l'a jamais dit, ce qu'un agent gagne à découvrir.
6. **Le descripteur le porte.** `plugins()` et `describePlugin()`
   exposent `headless`, de sorte qu'un agent qui a découvert un plugin
   n'a pas besoin d'un second appel pour savoir s'il lui faut une page.

<!-- u ec19aff6b030 | 109 19.2 Resolution without a document | heading -->
### 19.2 Résolution sans document

<!-- u daaf45759601 | 109 19.2 Resolution without a document | prose -->
L'espace d'identifiants de ce profil, ce sont les routes propres du
manifeste -- verbes, état, événements. Il n'y a pas d'attributs
`data-nac-*`, parce qu'il n'y a nulle part où les mettre.

<!-- u e6e17a367429 | 109 19.2 Resolution without a document | prose -->
Un agent résout donc en trois étapes, et les trois existaient déjà :
`plugins()` pour découvrir, `describePlugin(slug)` pour lire la forme
(les étiquettes, les indices, les paramètres et les unités de 15.11
sont ce qui la rend énonçable), `call` / `read` / `subscribe` pour
agir. Il n'y a pas d'instantané de `describe()`, parce qu'il n'y a rien
à photographier : le manifeste EST l'instantané, et contrairement à une
page il ne change pas pendant que l'agent le lit.

<!-- u 9933f1bcf7dd | 110 19.3 The DOM primitives fail closed | heading -->
### 19.3 Les primitifs du DOM refusent en fermé

<!-- u 825fa3a1083b | 110 19.3 The DOM primitives fail closed | prose -->
Sans document, les primitifs des sections 1 à 14 DOIVENT refuser avec
`no_document` -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global` et tout autre qui résout un nom
en interrogeant le document. Le refus nomme la porte qui, elle, existe
(`call` / `read` / `subscribe`).

<!-- u 2634f287a6b2 | 110 19.3 The DOM primitives fail closed | prose -->
Deux notes, parce que le comportement précédent était pire
qu'inutile :

<!-- u e3670f12b4f6 | 110 19.3 The DOM primitives fail closed | prose -->
- Jusqu'à la 2.6, ces primitifs lançaient un
  `ReferenceError: document is not defined` brut, depuis la ligne qui
  touchait le document la première. Ce n'est pas un code sur lequel un
  appelant peut brancher, et cela se lit comme un défaut du runtime
  plutôt que comme un refus.
- `validate_global()` renvoyait `{ok: true}` pour un arbre qui
  n'existe pas. Un vert faux est pire qu'un plantage : une étape de
  compilation pouvait rapporter une page conforme là où il n'y avait
  pas de page.

<!-- u 76d8e7cf4ac9 | 110 19.3 The DOM primitives fail closed | prose -->
Ce que cela ne change PAS : importer le runtime là où aucun document
n'existe -- Node, un worker, une compilation SSR -- reste pris en
charge et reste silencieux, comme depuis la 2.2.1. Seul APPELER un
primitif du DOM refuse, et il refuse par son nom.

<!-- u 5b328b845ae6 | 111 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 Confirmation et provenance sans événements du DOM

<!-- u 0d0942ab779e | 111 19.4 Confirmation and provenance without DOM events | prose -->
La famille `nac:plugin:*` de 15.7 est distribuée sur `document`. Sans
document, toutes les versions jusqu'à la 2.6 la perdaient : la
distribution était dans un `try/catch`, l'appel rapportait un succès,
et nulle part il n'était dit qu'une ligne avait été jetée. Une action
non auditable est le dommage silencieux que la section 7 existe pour
supprimer, et le runtime était en train de le commettre.

<!-- u 236c2060ddfe | 111 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` installe un canal qui n'est pas le DOM.** Le
  récepteur reçoit `{type, detail}` avec les MÊMES noms de type et les
  MÊMES formes de détail que la famille du DOM : le canal change, le
  contrat non. C'est ADDITIF -- là où un document existe, les
  événements continuent de l'atteindre, donc installer un récepteur
  pour collecter un journal d'audit ne retire rien à aucun
  consommateur existant.
- **Un récepteur NE DOIT PAS lever.** L'effet a déjà eu lieu quand la
  ligne est émise, donc un runtime NE DOIT PAS le défaire et NE DOIT
  PAS réessayer. Ce qu'il doit à l'appelant, c'est le compte : une
  ligne perdue à cause d'un récepteur qui lève est rapportée dans
  `provenanceStatus().sink_errors`.
- **Dans le profil, pas de canal, pas d'appel.** Quand un plugin
  déclare `headless: true` et qu'il n'y a ni document ni récepteur,
  `call` / `read` / `subscribe` DOIVENT refuser avec
  `provenance_unobservable` AVANT de distribuer. Le refus nomme
  `setEventSink` comme la sortie.
- **Hors du profil, la perte est COMPTÉE.** Un manifeste qui n'a jamais
  déclaré le profil garde exactement le comportement de la 2.6 --
  l'appel passe et la ligne est jetée -- mais la perte tombe dans
  `provenanceStatus().dropped`. Compter est le plancher ; refuser
  transformerait une mise à jour en changement cassant pour tout
  adoptant qui exécute aujourd'hui le runtime côté serveur.
- **La confirmation de l'effet est encore la règle de 15.12.2.**
  L'effet d'une action se confirme par l'événement propre de la
  surface, via `emitter-listen`, ou en lisant un état déclaré avec
  `expect` / `diff` (section 18). Jamais par un événement du DOM : il
  n'y en a aucun.

<!-- u 8183dcfa95b6 | 112 19.5 What the profile does not promise | heading -->
### 19.5 Ce que le profil ne promet pas

<!-- u f07821c994ac | 112 19.5 What the profile does not promise | prose -->
- **Pas de parole.** La reconnaissance et la synthèse sont en dehors de
  cette spécification (section 11) et ce profil ne les y fait pas
  entrer.
- **Pas de transport.** Un plugin sans écran n'est pas automatiquement
  distant. Comment l'agent et l'application s'atteignent -- dans le
  même processus, par un socket, à travers une file -- appartient à
  l'adoptant, exactement comme pour une page.
- **Ce n'est pas un système de permissions**, pour la même raison que
  le profil du DOM n'en est pas un : un verbe déclaré est un signal au
  niveau de l'intention et le serveur autorise toujours chaque appel.
- **Cela ne dit pas qu'une application vocale DOIT être sans écran.**
  Une page qui existe et qui est balisée est le cas courant et le moins
  cher. Ce profil est pour le cas où il n'y a aucune page.

<!-- u 270cdfa98570 | 112 19.5 What the profile does not promise | prose -->
Plugin de référence et reçu : `demos/v27-headless-voice/`, piloté par
`scripts/run-demo-v27-headless-voice.mjs`. Il prend un rendez-vous de
bout en bout dans un processus sans `document` et sans `window`, en
chargeant le runtime depuis l'entrée publiée du paquet ; le reçu d'une
exécution sans écran est une transcription et une piste d'audit, pas
une capture.

<!-- u c48006682db5 | 112 19.5 What the profile does not promise | prose -->
*Ce document est la spécification canonique de NAC3 v2.5. Les sections
0-14 sont inchangées par rapport à la v2.4 stable. Les sections 15-18
sont livrées en v2.5 ; la section 19, en v2.7. Les modifications de ce fichier constituent des
changements de spécification et exigent un RFC ; voir
`CONTRIBUTING.md`.*
