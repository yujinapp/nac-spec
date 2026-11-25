<!-- nac3-translation-store
locale: hi
source: SPEC.md
source_version: 2.7.0
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 1 NAC3 -- Native Agent Contract | heading | heading -->
# NAC3 -- Native Agent Contract

<!-- u 68cad27de882 | 1 1 NAC3 -- Native Agent Contract | prose | prose -->
**संस्करण:** 2.7.0 (स्थिर -- v2.5 की पूरी सतह, v2.6 के प्लगइन विस्तार हुक (खोज, आत्म-विवरण, emitter-listen), और v2.7 की प्रामाणिकता सतह: HMAC से सत्यापित मैनिफ़ेस्ट, डिस्पैच की उत्पत्ति, जाँच-पड़ताल करने वाला वैलिडेटर, और 15.12 के सतह-दरवाज़े)
**स्थिति:** स्थिर रिलीज़। npm का dist-tag `latest` यहीं इशारा करता है; खंड 9.1 बताता है कि यह क्या गारंटी देता है और एक प्री-रिलीज़ क्या गारंटी नहीं देती। यह दस्तावेज़ अपना संस्करण ठीक एक ही जगह लिखता है, ऊपर की पंक्ति में। प्रकाशित RFC और उनके परत 2 + परत 3 के साक्ष्य `README.md` और `runtime/CHANGELOG.md` में सूचीबद्ध हैं।
**लाइसेंस:** Apache-2.0
**संपादक:** Yujin (yujin.app)

<!-- u 0b1780790faf | 2 2 0. Purpose | heading | heading -->
## 0. उद्देश्य

<!-- u 582895d698d2 | 2 2 0. Purpose | prose | prose -->
NAC3 वेब इंटरफ़ेस और उन्हें चलाने वाले एजेंटों के बीच का अनुबंध है।
एजेंटों में आवाज़ चलाने वाले, LLM मध्यस्थ, RPA बॉट, सुगम्यता के उपकरण
और एंड-टू-एंड परीक्षण चलाने वाले शामिल हैं। यह अनुबंध तय करता है:

<!-- u 7c6c7f420b83 | 2 2 0. Purpose | prose | prose -->
1. **तत्वों के नाम कैसे रखे जाते हैं** -- ताकि एजेंट कह सके "सेव बटन
   दबाओ" और उसे DOM के एक ही नोड पर हल कर सके।
2. **क्रियाएँ कैसे लागू होती हैं** -- ताकि एजेंट हर ऐप के लिए अलग जोड़
   लिखे बिना `NAC.click(id)`, `NAC.fill(id, value)`,
   `NAC.tab(plugin, key)` आदि बुला सके।
3. **पूरा होने का संकेत कैसे मिलता है** -- ताकि एजेंट जान सके कि एक चरण
   कब खत्म हुआ, हर भूमिका के लिए एक निश्चित घटना-परिवार के साथ।
4. **उद्गम कैसे सुरक्षित रहता है** -- ताकि आगे की कोई प्रणाली उपयोगकर्ता
   के असली क्लिक को गढ़े गए क्लिक से अलग पहचान सके।

<!-- u 878edf1e669e | 2 2 0. Purpose | prose | prose -->
NAC3 उस ढाँचे के ऊपर एक पतली परत जोड़ता है जिससे आप पहले से रेंडर कर
रहे हैं। यह ARIA, React, Vue या आपके डिज़ाइन सिस्टम की जगह नहीं लेता।

<!-- u c5107b92723f | 3 3 1. Roles | heading | heading -->
## 1. भूमिकाएँ

<!-- u b4f9560e4b2f | 3 3 1. Roles | prose | prose -->
एजेंट से जुड़ा हर DOM तत्व `data-nac-role` रखता है। मानक भूमिकाएँ ये
हैं:

<!-- u dfae9890f1ae | 3 3 1. Roles | prose | prose -->
| भूमिका | अर्थ | उदाहरण |
|------|---------|---------|
| `plugin` | अपने आप में पूरा एक इंटरफ़ेस मॉड्यूल (एक पृष्ठ, एक पैनल, विजेट का एक समूह)। | `<article data-nac-plugin="invoice">` |
| `section` | प्लगिन के भीतर एक पहचान-बिंदु (शीर्ष, मुख्य भाग, तल, किनारे की पट्टी)। | `<section data-nac-role="section">` |
| `region` | एक खंड के भीतर नाम दिया जा सकने वाला क्षेत्र (कार्डों का समूह, परिणामों की सूची)। | `<div data-nac-role="region">` |
| `action` | एक क्रिया चलाने वाला दबाने योग्य विजेट (बटन, बटन की तरह इस्तेमाल हुई कड़ी)। | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | वह इनपुट जिसे उपयोगकर्ता लिखता या बदलता है (पाठ, संख्या, चेकबॉक्स, रेडियो, तारीख, फ़ाइल)। | `<input data-nac-role="field">` |
| `option` | किसी फ़ील्ड के भीतर चुना जा सकने वाला विकल्प (कॉम्बोबॉक्स / select / रेडियो समूह का बच्चा)। | `<li data-nac-role="option">` |
| `tab` | बदला जा सकने वाला पैनल चयनकर्ता। **जब `data-nac-id` `^tab\.` से मेल खाए तो आवश्यक है** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | रास्ते की एक कड़ी। | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | खोलने / समेटने का नियंत्रण। | `<button data-nac-role="accordion-toggle">` |
| `step` | सहायक प्रक्रिया के चरण का सूचक। | `<li data-nac-role="step">` |
| `pagination-item` | पृष्ठों में बँटी सूची में पृष्ठ बदलने का नियंत्रण। | `<button data-nac-role="pagination-item">` |
| `confirm-button` | पुष्टि के संवाद में पुष्टि / रद्द करने का बटन। | `<button data-nac-role="confirm-button">` |
| `sort-control` | क्रम लगाने वाला स्तंभ-शीर्ष। | `<th data-nac-role="sort-control">` |
| `filter-control` | स्तंभ छानने का प्रवर्तक। | `<button data-nac-role="filter-control">` |
| `data-table` | किसी डेटा तालिका का मेज़बान (2.1 से)। | `<table data-nac-role="data-table">` |
| `navigation` | पहचान-बिंदु के रूप में नेविगेशन क्षेत्र। **यह टैब नहीं है।** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | पुष्टि के अनुरोध का मोडल। | `<div data-nac-role="confirm-dialog">` |
| `draggable` | वह तत्व जिसे उपयोगकर्ता उठाकर हिला सकता है (1.6.2 से)। | `<li data-nac-role="draggable">` |
| `drop-target` | वह जगह जहाँ `draggable` छोड़ा जा सकता है (1.6.2 से)। | `<ul data-nac-role="drop-target">` |
| `button` | **सहा जाता है, सुझाया नहीं जाता।** एक पुराना बटन जिसे सिर्फ़ दबाने योग्य होना है, जिसका कोई क्रिया-अनुबंध नहीं। रनटाइम उसे `action` की तरह बरतता है। स्पष्ट `data-nac-action` के साथ `action` को वरीयता दें। | `<button data-nac-role="button">` |

<!-- u b08cd46560d8 | 3 3 1. Roles | prose | prose -->
इस सूची से बाहर की भूमिकाएँ भविष्य के लिए आरक्षित हैं। NAC-strict
रनटाइम को पंजीकरण के समय अनजानी भूमिकाओं को ठुकरा देना चाहिए (v2.2)।
NAC-permissive रनटाइम पुराने के साथ निभाने के लिए अनजानी भूमिकाओं को
`action` की तरह बरत सकता है (v1.9 और v2.0 का तयशुदा व्यवहार)।

<!-- u 4252e24a246a | 3 3 1. Roles | prose | prose -->
यही तालिका मानक सूची है, और इसे डेटा के रूप में भी प्रकाशित किया जाता
है: `api/latest/contract.json` पर रखी मशीन-पठनीय सूची में हर वह भूमिका
है जिसे संदर्भ रनटाइम स्वीकार करता है, और हर एक पर
`declared_in_spec_table` का निशान है, ताकि दोनों सूचियों की तुलना गद्य
पढ़े बिना हो सके। v2.5 तक वे मेल खाती हैं। आगे कोई भी फ़र्क़ उसी निशान
में दिखेगा, किसी दस्तावेज़ और किसी कार्यान्वयन के मतभेद में छिपा नहीं
रहेगा।

<!-- u ae2acf06f5be | 4 4 2. Names | heading | heading -->
## 2. नाम

<!-- u d732bc7953d1 | 4 4 2. Names | prose | prose -->
एजेंट द्वारा हल किया जा सकने वाला हर तत्व `data-nac-id` रखता है। यह id:

<!-- u 4984c2cad541 | 4 4 2. Names | prose | prose -->
- **बिंदुओं वाला एक रास्ता है** (उदाहरण के लिए
  `deals.list.row.42.actions.delete`)। बिंदु अर्थ के स्तर अलग करते हैं;
  रनटाइम उनका मतलब नहीं निकालता, पर इंसान और LLM निकालते हैं।
- **किसी एक `data-nac-plugin` के दायरे में विश्व भर में अनन्य है।** दो
  अलग प्लगिन एक ही id साझा कर सकते हैं; रनटाइम `(plugin, id)` की जोड़ी
  से हल करता है।
- **दोबारा रेंडर होने पर भी स्थिर है।** वे ढाँचे जो हर रेंडर पर नया id
  बनाते हैं (बेतरतीब हैश, इंस्टैंस के गिनतीकार) इस अनुबंध को तोड़ देते
  हैं।
- **इंटरफ़ेस के नए सिरे से डिज़ाइन होने पर भी स्थिर है।** एक बटन
  टूलबार से किसी ड्रॉपडाउन में चला जाता है; उसका id वही रहना आवश्यक
  है।

<!-- u 889014ee5ece | 4 4 2. Names | prose | prose -->
आरक्षित id उपसर्ग (2.1 से):

<!-- u 1c4cc568753b | 4 4 2. Names | prose | prose -->
| उपसर्ग | किसके लिए आरक्षित |
|--------|--------------|
| `tab.` | टैब के बटन। भूमिका `tab` होनी आवश्यक है। |
| `modal.` | मोडल के दायरे के तत्व। भूमिका अंतिम विजेट की भूमिका होती है। |
| `field.` | फ़ॉर्म फ़ील्ड का संक्षिप्त रूप। भूमिका `field` या `option` होनी आवश्यक है। |
| `confirm.` | पुष्टि के संवाद। |

<!-- u 2a54888e0697 | 5 5 3. Verbs | heading | heading -->
## 3. क्रियाएँ

<!-- u d70d8aad531c | 5 5 3. Verbs | prose | prose -->
`data-nac-role="action"` वाला तत्व `data-nac-action="<verb>"` रख सकता
है, जो बताता है कि वह क्या करता है। क्रिया एक खुला snake-case पहचानक है
जिस पर मेज़बान और एजेंट के बीच सहमति होती है। आम क्रियाएँ:

<!-- u 746c48370f66 | 5 5 3. Verbs | prose | prose -->
`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`।

<!-- u 956edf53a876 | 5 5 3. Verbs | prose | prose -->
`NAC.click_by_verb(plugin, verb)` किसी क्रिया को उस प्लगिन के नीचे की
अनन्य action पर हल करता है और उसे दबाता है। एक ही प्लगिन के नीचे कई
action का एक ही क्रिया साझा करना मैनिफ़ेस्ट की ग़लती है (lint:
`duplicate_verb`)।

<!-- u 28e680935920 | 6 6 4. Manifest | heading | heading -->
## 4. मैनिफ़ेस्ट

<!-- u 6b623deee5e0 | 6 6 4. Manifest | prose | prose -->
हर प्लगिन इस तरह एक मैनिफ़ेस्ट पंजीकृत कर सकता है:

<!-- u d0d1394734ea | 6 6 4. Manifest | prose | prose -->
मैनिफ़ेस्ट एजेंट की ओर देखने वाला सत्य का स्रोत है। एक LLM मध्यस्थ जो
तय करता है कि "उपयोगकर्ता ने 'guardar' कहा", प्लगिन का मैनिफ़ेस्ट
देखता है, क्रिया `save` पाता है, और
`NAC.click_by_verb('invoice', 'save')` भेजता है।

<!-- u a6be4d566708 | 7 7 4.1 Required fields | heading | heading -->
### 4.1 आवश्यक खाने

<!-- u d190057894b0 | 7 7 4.1 Required fields | prose | prose -->
- `plugin_slug` -- मेज़बान तत्व के `data-nac-plugin` से मेल खाता है।
- `nac_version` -- NAC3 का वह संस्करण जिसके अनुरूप होने का दावा यह
  मैनिफ़ेस्ट करता है। रनटाइम उन मैनिफ़ेस्टों को ठुकरा देता है जो अपने से
  ऊँचे संस्करण का दावा करते हैं।

<!-- u 58cac67a09e6 | 8 8 4.2 Optional fields | heading | heading -->
### 4.2 वैकल्पिक खाने

<!-- u 87ea0145c2ce | 8 8 4.2 Optional fields | prose | prose -->
- `elements[]` -- नाम दिए गए विजेटों की सूची। हर प्रविष्टि में `id` और
  `role` होना आवश्यक है।
- `tabs[]` -- टैबों के लिए अलग, सबसे ऊपर का एक सरणी। यह `role:'tab'`
  वाली `elements[]` की प्रविष्टियों के बराबर है। दोनों रूप मान्य हैं।
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` -- प्रकार के
  हिसाब से उप-संग्रह; भूमिका से छाने गए `elements[]` जैसा ही अर्थ।
  नमूने वह रूप चुनते हैं जो इंसान के लिए सबसे साफ़ पढ़ा जाए।

<!-- u 861bb13de4fc | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | heading | heading -->
#### `undrivable_until` -- घोषित, द्वार-बद्ध सतह (2.7.0)

<!-- u 028323761f17 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
`elements[]` की एक प्रविष्टि `undrivable_until: '<nac_id>'` ले सकती
है: उस तत्व का id जिसे इस तत्व से पहले चलाना ज़रूरी है। जो सतह बनी हुई
और घोषित है, मगर किसी बंद पैनल, मुड़े हुए दराज़ या अभी न पहुँचे हुए चरण
के पीछे रहती है, उसके लिए यही ईमानदार घोषणा है।

<!-- u 3b4fa5a36825 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
इससे तीन बातें निकलती हैं, और इनमें से कोई भी किसी नियम को ढीला नहीं करती:

<!-- u f19302d0ce42 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
- जब तक तत्व छिपा हुआ है, `NAC.click()` उसे **ठुकराता ही रहता है**।
  वह सचमुच अगम्य है, और उलटा दिखावा करना वही चुपचाप होने वाला नुक़सान
  है जिसे मिटाने के लिए यह प्रोटोकॉल बना है। जो बदलता है वह है
  इनकार: `NacError('hidden')` अब `.gate` साथ लाता है और वह संदेश भी
  जो पहले चलाने वाले id का नाम लेता है, और
  `nac:command:rejected` वही चीज़ `detail.gate` में लाता है।
- `NAC.validate_global({probe: true})` उसे
  `nac_id_declared_not_reachable` बताना बंद कर देता है और `gated`
  टोकरी में `nac_id_undrivable_until_gate` (गंभीरता `info`) के रूप
  में बताता है, जो कोई निष्कर्ष नहीं है (खंड 10.1)।
- घोषणा की **जाँच होती है**। अगर `undrivable_until` किसी ऐसे id का
  नाम लेता है जो काम का रास्ता ही नहीं है -- उसे कोई मैनिफ़ेस्ट घोषित
  नहीं करता, वह लगा हुआ नहीं है, वह दो नोड पर है और इसलिए `find()`
  दस्तावेज़ के क्रम से चुनता है, या वह खुद ही अगम्य है -- तो वैलिडेटर
  `nac_id_undrivable_gate_unusable` को गंभीरता **error** के साथ
  बताता है, और `gate_problem` कहता है कि चारों में से कौन-सा मामला
  है। यह उस चेतावनी से कड़ा निष्कर्ष है जिसकी वह जगह लेता है। जो वादा
  किया गया रास्ता खुलता ही नहीं, वह कोई वादा न करने से बुरा है,
  क्योंकि एजेंट उसका इंतज़ार करता रह जाएगा।

<!-- u 0256a2626323 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
यह फ़ील्ड न हो तो कुछ नहीं बदलता, इसलिए 2.7.0 से पहले प्रकाशित हर
मैनिफ़ेस्ट अपना पुराना व्यवहार बनाए रखता है। फ़ील्ड इसलिए जोड़ा गया कि
इस परियोजना के अपने मुखपृष्ठ के पास इसे कहने का कोई तरीका नहीं था:
जाँच-पड़ताल ने जान-बूझकर बंद रखे गए एक चैट पैनल के बारे में सात सही और
बेकार निष्कर्ष बताए, और बाकी रास्ते सिर्फ़ दो थे -- सतह की घोषणा करना
बंद कर देना, जो एजेंट के लिए और बुरा है, या खुलने तक उसे बनाना ही बंद
कर देना, जो एक प्रकाशित विजेट को फिर से लिखना है (ऑडिट N-39)।

<!-- u 3a8b6f4f8129 | 10 10 4.3 i18n | heading | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 10 10 4.3 i18n | prose | prose -->
हर `label_i18n` में NAC3 की सभी 10 लोकेल आना आवश्यक है:

<!-- u fa9df7559758 | 10 10 4.3 i18n | prose | prose -->
`NAC.autoRegister.watch()` पर `i18n_strict: 'permissive'` ब्राउनफ़ील्ड
प्रवास के दौरान अधूरी कवरेज की छूट देता है; उत्पादन के मैनिफ़ेस्टों को
सभी 10 लोकेल देनी चाहिए।

<!-- u 8e091f9449e8 | 10 10 4.3 i18n | prose | prose -->
**जब कवरेज आंशिक हो, तब फ़ॉलबैक शृंखला (2.7.0 से मानक)।** जो मैनिफ़ेस्ट
10 locale कवर करता है वह इस नियम तक कभी नहीं पहुँचता; जो नहीं करता, वह
पहुँचता है। जब किसी ऐसे locale में लेबल माँगा जाए जो नक़्शे में नहीं है,
रनटाइम इस क्रम में उत्तर देता है: **माँगा गया locale, फिर `es`, फिर
`en`, फिर नक़्शे का पहला locale**, और तभी अंत में कुंजी स्वयं। यह क्रम
वर्णानुक्रम नहीं है और अंग्रेज़ी को पहले नहीं रखता: यही वह क्रम है जिसे
संदर्भ रनटाइम 2.0 से हल करता आया है, और इसे यहाँ लिखा गया है क्योंकि दो
साल तक यह केवल कोड में था, और बिना दस्तावेज़ वाला समाधान-क्रम एक सिक्का
उछालना है जिसे अपनाने वाला उत्पादन में खोजता है (निर्णय D-14)। यह खंड
4.3.2 का खंडन नहीं करता: वह खंड «इस दस्तावेज़» की भाषा की बात करता है,
यह नहीं कि होस्ट का अपना कैटलॉग कौन-सी स्ट्रिंग देता है।

<!-- u 672b32007192 | 11 11 4.3.1 What the ten locales are a requirement ON | heading | heading -->
#### 4.3.1 दस लोकेल की शर्त किस पर लागू होती है

<!-- u e01d2e357587 | 11 11 4.3.1 What the ten locales are a requirement ON | prose | prose -->
ऊपर की शर्त **अपनाने वाले के मैनिफ़ेस्ट** पर लागू होती है -- वह
`label_i18n` तालिका जिसे एजेंट पढ़कर किसी तत्व को उपयोगकर्ता की भाषा में
नाम देता है। यह इस दस्तावेज़ की भाषा पर लागू **नहीं** होती, और NAC3 में
कुछ भी किसी कार्यान्वयन को अपने दस्तावेज़ दस भाषाओं में छापने के लिए
बाध्य नहीं करता।

<!-- u 6345c3141c02 | 12 12 4.3.2 Normative language of this specification | heading | heading -->
#### 4.3.2 इस विशिष्टि की मानक भाषा

<!-- u 0496b01c0221 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
NAC3 का मानक पाठ **अंग्रेज़ी** वाला है: विशिष्टि के भंडार की जड़ में रखी
`SPEC.md`, जो `https://yujin.app/nac-spec/SPEC.html` पर रेंडर होती है।

<!-- u 5ac523ec3a00 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
यह विशिष्टि `i18n/<locale>/SPEC.md` के नीचे मशीनी अनुवादों के रूप में भी
छापी जाती है। वे अनुवाद **मानक नहीं** हैं। हर एक, पाठक को दिखने वाले
सूचना-पट्ट में और मशीन के पढ़ने लायक़ शीर्ष-खंड में, यह घोषित करता है कि
वह अंग्रेज़ी के किस संशोधन का अनुवाद है और उसका कितना हिस्सा ढकता है;
सूचना-पट्ट अनिवार्य है, और बिना पट्ट छपा अनुवाद प्रकाशन की ख़ामी है,
अनुवाद की नहीं। जहाँ अनुवाद और अंग्रेज़ी पाठ में फ़र्क़ हो, वहाँ
अंग्रेज़ी पाठ चलता है, और अनुरूपता का दावा अंग्रेज़ी पाठ के विरुद्ध दावा
है।

<!-- u 22e3daff7a29 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
अंग्रेज़ी से पीछे चल रहा अनुवाद **अंग्रेज़ी के प्रकाशन को कभी नहीं
रोकता**। मानक पाठ तैयार होने पर निकल जाता है; पुराने अनुवाद की इकाई-दर-
इकाई ख़बर दी जाती है, और रिलीज़ चली जाती है। नौ मशीनी उत्पादों के पास उस
दस्तावेज़ पर कोई वीटो नहीं जिसका वे अनुवाद हैं। 2.5.1 तक वे नौ 83 में
से 34 खंड ढकते थे और यह कोई नहीं कहता था; अब वे हर भाषा के अपने भंडार से
बनते हैं, और तरीक़ा `docs/TRANSLATION_PASS.md` में है।

<!-- u a168e1e445ba | 13 13 5. Public API | heading | heading -->
## 5. सार्वजनिक API

<!-- u e99a6820076b | 14 14 5.1 Imperative | heading | heading -->
### 5.1 आज्ञार्थक

<!-- u 935555476ddb | 15 15 5.1.1 Conformance helper (v2.2) | heading | heading -->
### 5.1.1 अनुरूपता का सहायक (v2.2)

<!-- u 61773eab5781 | 15 15 5.1.1 Conformance helper (v2.2) | prose | prose -->
`NAC.bindAction(el, handler, ctx)` क्लिक के हैंडलर को जोड़ने का
विशिष्टि-अनुरूप तरीका है। हैंडलर चलने के बाद (समकालिक, अपवाद के साथ या
Promise) यह `nac:action:succeeded` (या `:failed`) अपने आप भेजता है। यह
जोड़ हटाने वाला एक फलन लौटाता है। जहाँ भी मेज़बान इसका साथ दे, नंगे
`addEventListener('click', ...)` की जगह इसी का उपयोग करें; ब्राउनफ़ील्ड
कोड पहले की तरह घटना हाथ से भेजता रह सकता है।

<!-- u f3cb221e90bf | 16 16 5.1.3 Field editor (v2.3) | heading | heading -->
### 5.1.3 फ़ील्ड संपादक (v2.3)

<!-- u d53a2b25eb60 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
`NAC.edit_field(nac_id)` एक मोडल खोलता है जिससे कोई व्यक्ति (या उसकी
ओर से कोई एजेंट) किसी भी पाठ फ़ील्ड को शब्द-संसाधक जैसे उपकरणों से
संपादित कर सकता है:

<!-- u 7bdd9e99f71e | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
यह मोडल `plugin_slug='nac_editor'` के नीचे, NAC3 से बुलाई जा सकने वाली
इन क्रियाओं के साथ पंजीकृत होता है:

<!-- u 223097f9e322 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
| क्रिया | असर |
|------|--------|
| `select_word` | कर्सर वाले शब्द को चुनना |
| `select_sentence` | कर्सर वाले वाक्य को चुनना |
| `select_all` | संपादक के भीतर ctrl-A |
| `replace` | चुने हुए हिस्से को दिए गए पाठ से बदलना |
| `delete_selection` | अभी चुने हुए हिस्से को हटाना |
| `ai_correct_syntax` | अभी का मान सिस्टम प्रॉम्प्ट "fix grammar + spelling, return only fixed text" के साथ LLM मध्यस्थ को POST करना; मान को उत्तर से बदल देना |
| `save` | स्रोत फ़ील्ड में वापस लिखना, input और change घटनाएँ भेजना, बंद करना |
| `cancel` | छोड़ देना, बंद करना |

<!-- u 9b5784a95c17 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
Esc बंद करता है (रद्द)। Ctrl/Cmd+Enter सहेजता है। ओवरले की पृष्ठभूमि पर
क्लिक रद्द कर देता है।

<!-- u 4a9ebc2b57dd | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
विशिष्टि का खंड 13 इस अनुबंध को v2.3 में औपचारिक रूप देगा; v2.2 का
रनटाइम एक चलता-फिरता संदर्भ कार्यान्वयन देता है ताकि अपनाने वाले इसे आज
ही जोड़ सकें। किसी भी फ़ील्ड पर इस तरह उपलब्ध:

<!-- u 8aff4d81ab57 | 17 17 5.1.4 Action payload + invoke (v2.3) | heading | heading -->
### 5.1.4 क्रिया का पेलोड + invoke (v2.3)

<!-- u 8dbd703fb6af | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
NAC v2.2 की क्रियाएँ दबाओ-और-चलो वाली हैं: एजेंट `NAC.click(id)` या
`NAC.click_by_verb(plugin, verb)` चलाता है और मेज़बान जो करता है वह
करता है। यह क्रिया-और-स्थिति वाली क्रियाओं (`save`, `cancel`,
`submit`, `delete`) के लिए चलता है, पर तब ढह जाता है जब किसी क्रिया को
एजेंट से **डेटा** चाहिए -- `utter(text)`, `search(query)`,
`send_message(body)`, `upload(file)`, `schedule(date)`,
`translate(text, target_lang)`। मेज़बान के पास गढ़े गए क्लिक के रास्ते
एजेंट का पेलोड पाने का कोई तरीका नहीं है।

<!-- u 121175aff245 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
v2.3 इस खाई को भर देता है। अनुबंध जोड़ने वाला है: क्लिक शैली की
क्रियाएँ बिना बदलाव चलती रहती हैं।

<!-- u 1e70a9ba51ec | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.invoke` मेज़बान तत्व पर `nac:action:requested` नाम का एक
`CustomEvent` भेजता है (जो document तक उठता है), इन बातों के साथ:

<!-- u af505024f97e | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
मेज़बान `nac:action:requested` सुनता है, पेलोड पर काम करता है, और
detail में वही `request_id` डालकर `nac:action:succeeded` (या
`nac:action:failed`) भेजता है। रनटाइम `request_id` से जोड़ी बनाता है और
एजेंट के Promise को हल करता है।

<!-- u abc54909999b | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
तयशुदा प्रतीक्षा **30 सेकंड** है (क्लिक के लिए 5 s)। इसे
`opts.timeout` से बदला जा सकता है। समय बीतने पर Promise
`NacError('timeout', ...)` के साथ ठुकरा दिया जाता है। क्लिक की ही तरह,
समय बीतना असली विफलता का अर्थ रखता है: जब तक बुलाने वाले के पास किसी और
रास्ते से असर का सबूत न हो, उसे इसे विफलता ही मानना आवश्यक है।

<!-- u f20ea060f5a1 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.utter(id, opts)` पेलोड ढोने वाली सबसे आम क्रिया के लिए सुविधाजनक
छोटा रास्ता है। यह इसके बराबर है:

<!-- u 494cdb0b8183 | 18 18 Manifest declaration | heading | heading -->
#### मैनिफ़ेस्ट में घोषणा

<!-- u 237fe9674ed4 | 18 18 Manifest declaration | prose | prose -->
पेलोड ढोने वाली क्रिया अपने मैनिफ़ेस्ट की प्रविष्टि में उस पेलोड का
ढाँचा घोषित करती है, पीछा करने और औज़ारों के लिए:

<!-- u 6332c86c203d | 18 18 Manifest declaration | prose | prose -->
`payload_schema` **v2.5 तक सिर्फ़ सूचना भर है**, और संदर्भ रनटाइम उसे
पढ़ता ही नहीं: यह खाना मैनिफ़ेस्ट में स्वीकार होता है,
`NAC.manifest()` में साथ चलता है, और कभी किसी चीज़ के विरुद्ध जाँचा नहीं
जाता। `NAC.STRICT_VALIDATION` -- जिसका तयशुदा मान सचमुच 2.3.0 में
`true` हो गया -- सिर्फ़ मैनिफ़ेस्ट और DOM की भूमिका के निष्कर्ष ढकता
है; पेलोड उसने कभी नहीं ढके। इसलिए एजेंट को यह नहीं मान लेना चाहिए कि
ढाँचा घोषित था तो पेलोड जाँचा गया होगा: आज एकमात्र जाँच वही है जो एजेंट
भेजने से पहले ख़ुद करता है।

<!-- u 5f7dd2251b4c | 18 18 Manifest declaration | prose | prose -->
ढाँचे जान-बूझकर सरल हैं (JSON-Schema जैसी शक्ल का एक उपसमुच्चय), ताकि
रनटाइम पूरा JSON-Schema जाँचक साथ लाए बिना जाँच सके, और लागू करने के दिन
के लिए डिज़ाइन का इरादा वही बना हुआ है।

<!-- u ae2f311ea77f | 18 18 Manifest declaration | prose | prose -->
इस खंड के एक पुराने संशोधन ने 2.4 रिलीज़ के लिए वादा किया था कि स्कीमा
का व्याकरण औपचारिक किया जाएगा और प्रवर्तन डिफ़ॉल्ट बनेगा। **ऐसा 2.4 में
नहीं हुआ और 2.5 तक नहीं हुआ।** वह वाक्य नई तारीख़ देने के बजाय हटाया जा
रहा है: संस्करण संख्या से जुड़ा वादा, उस संस्करण के बीत जाने पर भी खड़ा
रहे, तो एजेंट उसे ऐसी क्षमता की तरह पढ़ता है जिस पर वह भरोसा कर सकता है।
**2.7.0 से यह प्रश्न बंद है, खुला नहीं**: `payload_schema` सूचनात्मक ही
रहता है, उसका प्रवर्तन प्रोटोकॉल का हिस्सा नहीं है, और खंड 13 की पंक्ति
निर्णय और उसके कारण दर्ज करती है। एजेंट इस फ़ील्ड को इस «दस्तावेज़» की
तरह पढ़ता है कि होस्ट क्या अपेक्षा करता है, कभी इस गारंटी की तरह नहीं कि
किसी ने उसे जाँचा है।

<!-- u a8a904fe4f7c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading | heading -->
#### निष्क्रिय स्थिति का अर्थ (alpha.2 से आया v2.3 का तुरंत सुधार)

<!-- u 1c4abe1b856c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
जब लक्ष्य तत्व पर `disabled` या `aria-disabled='true'` लगा हो, तब
`NAC.invoke` इनकार **नहीं** करता। HTML का `disabled` गुण इंटरफ़ेस की
क्लिक-रोक है; `invoke` पेलोड ढोने वाला तार्किक अनुरोध है, गढ़ा हुआ
क्लिक नहीं। जिन मेज़बानों को इंटरफ़ेस की स्थिति देखकर किसी invoke से
मना करना है, उन्हें यह अपने `nac:action:requested` के श्रोता में करना
आवश्यक है, और अर्थपूर्ण त्रुटि कोड के साथ `nac:action:failed` भेजना
आवश्यक है।

<!-- u 6840d6a4d6c1 | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
इसके उलट, `NAC.click` निष्क्रिय तत्वों पर अब भी इनकार करता है (क्लिक का
अर्थ बचा हुआ है)। परीक्षण की कवरेज:
`runtime/test/v23-invoke.mjs` T7/T8/T9।

<!-- u 81d52460e217 | 20 20 Conformance: hosts that support invoke MUST | heading | heading -->
#### अनुरूपता: invoke का साथ देने वाले मेज़बानों के लिए आवश्यक है

<!-- u 55f1c3270fad | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
1. मैनिफ़ेस्ट की प्रविष्टि में `actions[].payload_schema` घोषित करना।
2. `nac:action:requested` सुनना (या एक सामान्य श्रोता रखना जो
   `detail.action_id` + `detail.verb` से छाने)।
3. काम पूरा होने पर `nac:action:succeeded` भेजना -- जिसमें
   `detail.request_id` वैसा ही लौटाया जाए -- या विफलता पर
   `nac:action:failed` (कोड `detail.error` में)।
4. ऐसा `:succeeded` कभी न भेजना जिसका `request_id` उन्हें मिला ही न हो
   (इससे साथ-साथ चल रहे बुलावों के बीच की गड़बड़ रुकती है)।

<!-- u baa88e13de62 | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
जो मेज़बान invoke का साथ **नहीं** देते, वे `NAC.click()` और
`NAC.click_by_verb()` के नीचे सामान्य रूप से चलते रहते हैं। जो एजेंट
`actions[].payload_schema` प्रविष्टि के बिना किसी मेज़बान पर
`NAC.invoke()` बुलाते हैं, उन्हें `request_id` तो मिलेगा, पर रनटाइम
पहुँचने की गारंटी नहीं दे सकता; प्रतीक्षा 30 s पर टूट जाती है।

<!-- u eeaad94068b6 | 21 21 Why this matters | heading | heading -->
#### यह क्यों मायने रखता है

<!-- u 282e3ea6a073 | 21 21 Why this matters | prose | prose -->
एजेंट की तरफ़ की पूरी सतह "बटनों की सूची" नहीं रहती, "बटनों की सूची +
ढाँचेदार इनपुट" बन जाती है। आवाज़ का एक विज्ञापन NAC.invoke से बुलाया
जा सकने लगता है। एक खोज-पट्टी NAC.invoke से बुलाई जा सकने लगती है। एक
फ़ाइल चढ़ाना NAC.invoke से बुलाया जा सकने लगता है। वही प्रोटोकॉल, वही
उद्गम, पहुँच की वही समझ।

<!-- u 828f3eb13a49 | 21 21 Why this matters | prose | prose -->
पहला संदर्भ अपनाने वाला **Atlas Pro** है: उसका तत्व
`atlas_pro_ad.mic` दोनों क्रियाएँ घोषित करता है -- `listen` (सिर्फ़
क्लिक, पहले से मौजूद) और `utter` (पेलोड वाली)। दोनों हालतों में वही
`/parse` + `/tts` वाला संवाद का चक्र चलाता है; जिन एजेंटों के पास
वाणी-पहचान है वे `listen` बुलाते हैं, जिनके पास अपना भाषा-मॉडल है वे
`utter` बुलाते हैं।

<!-- u 3e2476dc9b6d | 22 22 Forward modalities (anticipated, no spec change required) | heading | heading -->
#### आगे आने वाली विधाएँ (पहले से सोची हुई, विशिष्टि बदलने की ज़रूरत नहीं)

<!-- u 96e747f48094 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
`invoke` जान-बूझकर विधा से बेपरवाह है, ताकि आगे आने वाले इनपुट के कुल
अनुबंध तोड़े बिना जुड़ सकें:

<!-- u 7b40b2227261 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
| विधा | क्रिया (खाका)         | पेलोड (खाका)                                     |
|----------|-----------------------|--------------------------------------------------|
| पाठ      | `utter`               | `{text, lang?}`                                  |
| खोज      | `search`              | `{query, scope?, limit?}`                        |
| फ़ाइल    | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| छवि      | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| वीडियो   | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| समय      | `schedule`            | `{datetime, duration_min, attendees?}`           |
| कोड      | `apply_diff`          | `{file_path, unified_diff}`                      |
| आवाज़    | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
हर विधा उसी `nac:action:requested` -> `nac:action:succeeded` /
`:failed` घटना-प्रोटोकॉल का पालन करती है, उसी `request_id` से जोड़ी
बनाती है, प्रतीक्षा का वही अर्थ रखती है। रनटाइम छोटा बना रहता है;
क्रियाओं की शब्दावली मेज़बानों और एजेंटों के बीच की परंपरा से बढ़ती है।
सुविधाजनक छोटे रास्ते (`NAC.utter`, `NAC.search`, `NAC.watch` आदि) बाद
में बिना कुछ दोबारा तय किए जोड़े जा सकते हैं, क्योंकि हर एक `invoke`
के ऊपर की पतली परत भर है।

<!-- u 0b074c9e1737 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading | heading -->
### 5.1.5 shadow DOM में हल करना -- खुली जड़ें (v2.3)

<!-- u 1636464273f9 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose | prose -->
रनटाइम `data-nac-id` के संदर्भों को खुली shadow जड़ों के आर-पार,
पुनरावर्ती ढंग से हल करता है। कोई पृष्ठ
`attachShadow({mode:'open'})` से Web Components लगा सकता है, shadow
पेड़ के भीतर के तत्वों पर `data-nac-*` गुण रख सकता है, और NAC3 का कोई
भी बुलाने वाला (`NAC.click`, `NAC.fill`, `NAC.invoke` आदि) लक्ष्य को
पारदर्शी ढंग से हल कर लेता है।

<!-- u b3a1385f2a5d | 24 24 Resolution algorithm | heading | heading -->
#### हल करने की विधि

<!-- u 9b00de664df3 | 24 24 Resolution algorithm | prose | prose -->
किसी चयनक `S` (आम तौर पर `[data-nac-id="..."]`) को किसी जड़ `R` (आम तौर
पर `document`) के विरुद्ध हल करने के लिए:

<!-- u 5f20e7f1e3d3 | 24 24 Resolution algorithm | prose | prose -->
1. `R.querySelector(S)` -> null न हो तो तुरंत लौटा दें।
2. `R` के हर वंशज `el` के लिए:
   - `el.shadowRoot` null न हो (अर्थात खुली shadow जड़) तो
     `R := el.shadowRoot` के साथ गहराई +1 पर पुनरावर्तन करें।
   - वरना, `el.nac3` ऐसा वस्तु हो जो `query` विधि देता है, तो सौंप दें
     (खंड 5.1.6 देखें)।
3. पुनरावर्तन **10 स्तर की गहराई पर रुक जाता है**। 10 से गहरे लक्ष्य
   अपहुँच हैं; बुलाने वाले को `code='not_found'` मिलता है। यह सीमा
   रोगी किस्म की खोज रोकने के लिए है; व्यवहार में उत्पादन का कोई कोड
   shadow को 3-4 स्तर से ज़्यादा नहीं घोंसलाता।
4. खोज DOM के क्रम में चौड़ाई से चलती है: घोंसले के shadow से पहले भाई।
   पहला मेल जीतता है।

<!-- u bde7cd44c2f1 | 25 25 Event propagation | heading | heading -->
#### घटनाओं का फैलाव

<!-- u 872114c02287 | 25 25 Event propagation | prose | prose -->
shadow जड़ के भीतर के मेज़बानों से भेजी गई घटनाओं में
`composed: true` रखना आवश्यक है, तभी document के स्तर के श्रोता उन्हें
पाएँगे। NAC3 का रनटाइम अपनी सारी घटनाएँ पहले से `composed:true` के साथ
भेजता है; हाथ से `nac:*` घटनाएँ भेजने वाले मेज़बान कोड की भी वही
ज़िम्मेदारी है। `composed:true` के बिना घटना shadow की सीमा पर रुक
जाती है और रनटाइम की जोड़ी बनाने वाली मशीनरी उसे कभी नहीं देखती।

<!-- u 4fd85059ee08 | 26 26 Author responsibility | heading | heading -->
#### पुर्ज़ा लिखने वाले की ज़िम्मेदारी

<!-- u fa8b14bc2a42 | 26 26 Author responsibility | prose | prose -->
पुर्ज़ा लिखने वाले को यह करना होता है:

<!-- u 29626dc95548 | 26 26 Author responsibility | prose | prose -->
1. shadow जड़ के भीतर चलाए जा सकने वाले तत्वों पर `data-nac-id`,
   `data-nac-role`, `data-nac-action` रखना।
2. मेज़बान जो भी अपनी घटना NAC3 के अनुबंध का संकेत देने के लिए भेजे,
   उसमें `composed:true` रखना (`nac:action:succeeded`,
   `nac:field:changed` आदि)।
3. जिन तत्वों को shadow में अलग-थलग रहना है उनके लिए `<slot>` से बचना --
   slot में रखे नोड light DOM में रहते हैं और वहीं हल होते हैं।

<!-- u 818fc31bb7f1 | 26 26 Author responsibility | prose | prose -->
खुली shadow जड़ों के लिए मैनिफ़ेस्ट में किसी इशारे या रनटाइम में किसी
स्वीकृति की ज़रूरत नहीं; हल करना अपने आप होता है।

<!-- u 465f7ae635af | 27 27 Reference implementation | heading | heading -->
#### संदर्भ कार्यान्वयन

<!-- u 2a8c8ecad562 | 27 27 Reference implementation | prose | prose -->
संदर्भ रनटाइम दो भीतरी सहायक देता है,
`_deepQuery(selector, root)` और `_deepQueryAll(selector, root)`, जो यह
खोज करते हैं। सार्वजनिक सहायक `NAC.click`, `NAC.fill`, `NAC.invoke`,
`NAC.describe` आदि सब गहरे रूपों से ही गुज़रते हैं।

<!-- u cce9bcee3ad4 | 28 28 Demos and tests | heading | heading -->
#### नमूने और परीक्षण

<!-- u 3d3ef999b0ae | 28 28 Demos and tests | prose | prose -->
- `example-v23-shadow-open.php` -- 1, 2 और 3 स्तर घोंसले वाले खुले
  shadow के नमूने।
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- गहराई की सीमा समेत
  इकाई-कवरेज।

<!-- u 27cadaa47199 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | heading | heading -->
### 5.1.6 shadow DOM में हल करना -- बंद जड़ें, स्वैच्छिक उद्घाटन (v2.3)

<!-- u e1bdc1f1cb70 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | prose | prose -->
बंद shadow जड़ें (`attachShadow({mode:'closed'})`) पुर्ज़ा लिखने वाले के
कोड के बाहर से अपारदर्शी होती हैं -- यह ब्राउज़र की सुरक्षा सीमा है,
NAC3 का फ़ैसला नहीं। जब तक पुर्ज़ा लिखने वाला नीचे दिए अनुबंध से अपनी
मर्ज़ी से एक पूछे जा सकने वाली सतह न खोले, NAC3 भीतर नहीं पहुँच सकता।

<!-- u cc5e4a5b830e | 30 30 The `el.nac3` interface contract | heading | heading -->
#### `el.nac3` का अंतरफलक अनुबंध

<!-- u 76ac0cb03f1e | 30 30 The `el.nac3` interface contract | prose | prose -->
कोई कस्टम तत्व `nac3` नाम के एक getter के ज़रिये अपने मेज़बान पर एक
अंतरफलक वस्तु खोल सकता है:

<!-- u 9d8b08a63d0f | 30 30 The `el.nac3` interface contract | prose | prose -->
पुर्ज़े उस getter को लागू करके शामिल होते हैं। जो पुर्ज़े शामिल
**नहीं** होते वे NAC3 के बुलाने वालों के लिए अपहुँच बने रहते हैं (उनके
भीतरी हिस्से निजी रहते हैं, जैसा ब्राउज़र चाहता है)।

<!-- u d267ac2618bd | 31 31 Resolution semantics | heading | heading -->
#### हल करने का अर्थ

<!-- u d5f238d3820d | 31 31 Resolution semantics | prose | prose -->
`_deepQuery(selector)` के दौरान, हर उस देखे गए तत्व `el` के लिए जिसमें
`el.shadowRoot === null` हो:

<!-- u 3955816b33aa | 31 31 Resolution semantics | prose | prose -->
1. अगर `typeof el.nac3 === 'object'` है और `el.nac3.query` एक फलन है,
   तो रनटाइम `el.nac3.query(selector)` बुलाता है:
   - लौटा मान एक Element हो -> हल हो गया।
   - लौटा मान `null` हो -> इस shadow में कोई मेल नहीं।
   - लौटा मान कुछ और हो -> `nac:shadow_protocol_violation` भेजें
     (प्रति मेज़बान एक बार) और छोड़ आगे बढ़ें।
   - अपवाद फेंके -> `nac:shadow_blocked` भेजें (कारण
     `'exposure_threw'`, प्रति मेज़बान एक बार) और छोड़ आगे बढ़ें।
2. वरना, अगर `el.hasAttribute('data-nac-shadow') === true` है और गुण का
   मान `'closed'` है और कोई `nac3` अंतरफलक मौजूद नहीं है, तो रनटाइम
   `nac:shadow_blocked` भेजता है (कारण `'not_exposed'`, प्रति मेज़बान एक
   बार)। यह "मैं जान-बूझकर बंद पुर्ज़ा हूँ" वाले छानबीन के संकेत में
   लिखने वाले का शामिल होना है।
3. वरना: उस तत्व को बिना shadow जड़ वाले सामान्य light DOM तत्व की तरह
   बरता जाता है।

<!-- u 75f86a587f3d | 32 32 Error event detail shapes | heading | heading -->
#### त्रुटि घटनाओं के detail की शक्ल

<!-- u d89cbc6658d3 | 32 32 Error event detail shapes | prose | prose -->
`nac:shadow_blocked` का detail:

<!-- u c01abbbc2bac | 32 32 Error event detail shapes | prose | prose -->
`nac:shadow_protocol_violation` का detail:

<!-- u cdc7ee5d5dc1 | 32 32 Error event detail shapes | prose | prose -->
दोनों घटनाएँ ऊपर उठती हैं (`bubbles: true`) और shadow की सीमाएँ पार
करती हैं (`composed: true`)। दोहराव हटाना प्रति मेज़बान होता है, रनटाइम
के रखे एक WeakSet के ज़रिये; एक ही मेज़बान हर घटना **प्रति पृष्ठ-लोड
ज़्यादा से ज़्यादा एक बार** भेजता है।

<!-- u 5fd63d2eb19d | 33 33 Why voluntary | heading | heading -->
#### यह स्वैच्छिक क्यों है

<!-- u 64413da3b9b6 | 33 33 Why voluntary | prose | prose -->
बंद shadow की अपारदर्शिता ब्राउज़र लागू करता है। NAC3 कोई अनिवार्य
तरीका तय भी कर दे, तो ब्राउज़र उसे रोक देगा। स्वैच्छिक उद्घाटन यह पूरा
नियंत्रण पुर्ज़ा लिखने वाले के हाथ में रखता है कि एजेंटों के लिए उसकी
सार्वजनिक सतह कैसी दिखे।

<!-- u 374ef204681b | 33 33 Why voluntary | prose | prose -->
क़ीमत है हर पुर्ज़े का अलग से शामिल होना; फ़ायदा है कि NAC3 के अनुरूप
एजेंट उन डिज़ाइन सिस्टमों के साथ काम करते हैं जिनमें बंद shadow के
पुर्ज़े हैं (Salesforce Lightning, GitHub Primer के कुछ पुर्ज़े,
सुरक्षा के लिहाज़ से नाज़ुक विजेट), और हर पुर्ज़े के लिए अलग अनुकूलक
कोड नहीं लिखना पड़ता।

<!-- u 08aa8d40de06 | 34 34 Demos and tests | prose | prose -->
- `example-v23-shadow-closed.php` -- सकारात्मक हालत
  (`<todo-card-closed-exposed>`) और नकारात्मक हालत
  (`<todo-card-closed-blind>`) साथ-साथ, फ़ैसले के पटल + जीवित घटना-लॉग
  के साथ।
- `runtime/test/v23-shadow.mjs` T4-T9 -- त्रुटि घटनाओं के हर परिवार और
  दोहराव हटाने के अर्थ की इकाई-कवरेज।
- `guides/SHADOW_DOM_CLOSED.md` -- लिखने वालों के लिए मार्गदर्शिका।

<!-- u 230b5b4555fa | 35 35 5.1.7 Auth-aware capabilities (v2.3) | heading | heading -->
### 5.1.7 अनुमति को समझने वाली क्षमताएँ (v2.3)

<!-- u eb36568e63b4 | 35 35 5.1.7 Auth-aware capabilities (v2.3) | prose | prose -->
NAC3 v2.3 मैनिफ़ेस्ट को यह घोषित करने देता है कि हर क्रिया के लिए कौन-सी
क्षमताएँ चाहिए, और इसी से `NAC.click` और `NAC.invoke` को भेजने से पहले
रोक देता है। एजेंट को सर्वर पर विफल होने वाली आवाजाही के बजाय तुरंत
इनकार मिलता है (`code='capability_required'`)।

<!-- u 3394e13a69f2 | 36 36 Manifest declaration | prose | prose -->
क्षमता की शर्त तत्व के स्तर पर या क्रिया के स्तर पर लगती है। दोनों हों
तो क्रिया के स्तर की जीतती है।

<!-- u ed181c92022d | 36 36 Manifest declaration | prose | prose -->
"और" वाले अर्थ के लिए ("उपयोगकर्ता को ये सारी क्षमताएँ चाहिए"), हर एक
को अलग-अलग रुकी हुई क्रियाओं से घोषित करें, या मेज़बान की तरफ़
`nac:action:requested` के श्रोता में जोड़कर बनाएँ।

<!-- u 41895cfbb955 | 37 37 Public API | heading | heading -->
#### सार्वजनिक API

<!-- u 5c22e765201e | 37 37 Public API | prose | prose -->
`setCapabilities` पूरे समुच्चय की जगह ले लेता है (लॉगिन या सत्र के
नवीनीकरण पर इसी का उपयोग करें)। `grantCapability` /
`revokeCapability` थोड़ा-थोड़ा बदलते हैं। `userCapabilities` उस समय की
एक झलक का सरणी लौटाता है। `setCapabilities(null)` समुच्चय खाली कर देता
है।

<!-- u 519e43ca0c04 | 37 37 Public API | prose | prose -->
जब भी उपयोगकर्ता की भूमिका बदले, मेज़बान इन्हें बुलाते हैं। समुच्चय
रनटाइम में ही रहता है; किसी मैनिफ़ेस्ट को दोबारा लादने की ज़रूरत नहीं।

<!-- u 4147b564fd7d | 38 38 Gate semantics | heading | heading -->
#### रोक का अर्थ

<!-- u b7a3a617e58d | 38 38 Gate semantics | prose | prose -->
भेजने से पहले, `NAC.click(id)` और `NAC.invoke(id, payload)` मेल खाती
मैनिफ़ेस्ट प्रविष्टि (तत्व + क्रिया) देखते हैं,
`requires_capability` पढ़ते हैं, और `_hasCapability` बुलाते हैं:

<!-- u 55539817baee | 38 38 Gate semantics | prose | prose -->
- कोई शर्त घोषित नहीं -> जाने दें।
- शर्त घोषित है और अभी का समुच्चय उसे पूरा करता है -> जाने दें।
- शर्त घोषित है और अभी का समुच्चय उसे पूरा **नहीं** करता ->
  `NacError('capability_required', ...)` से इनकार करें और
  `detail.reason='capability_required'` के साथ
  `nac:command:rejected` भेजें।

<!-- u 61bc21f3c289 | 38 38 Gate semantics | prose | prose -->
`click` पर यह रोक `not_found` / `disabled` / `hidden` की जाँचों के
**बाद** चलती है, ताकि सबसे ख़ास विफलता ऊपर आए। `invoke` पर रोक अनुरोध की
घटना निकलने से पहले चलती है (मेज़बान अनधिकृत कोशिश कभी नहीं देखता)।

<!-- u 03badbc3eb0d | 39 39 Why this matters | prose | prose -->
रोक न हो, तो `NAC.click('finance.delete')` बुलाने वाला एजेंट या तो सफल
हो जाता है (अनुमति की कोई रोक ही नहीं -> सुरक्षा में छेद) या कई सेकंड
बाद सर्वर की तरफ़ 403 के साथ विफल होता है। रोक के साथ, एजेंट को
समकालिक रूप से पता चल जाता है कि उसके पास वह क्षमता नहीं है, और वह ठीक
से प्रतिक्रिया कर सकता है (कोई दूसरा रास्ता माँगे, अधिकार बढ़ाने को कहे,
बंधन उपयोगकर्ता को दिखाए)।

<!-- u e2ef7786fa19 | 39 39 Why this matters | prose | prose -->
यह सर्वर की तरफ़ की अनुमति-जाँच का पूरक है -- उसकी जगह नहीं लेता।
मेज़बानों के लिए अनुमतियाँ सर्वर पर लागू करते रहना आवश्यक है। क्लाइंट
की रोक अनुभव का सुधार और मंशा के स्तर का संकेत है, सुरक्षा की सीमा
नहीं।

<!-- u cda6b9e803c0 | 40 40 Demos and tests | prose | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 कथन, जो समुच्चय को रखना और
  पढ़ना, देना और छीनना, क्लिक की रोक, invoke की रोक, क्रिया के स्तर और
  तत्व के स्तर के बीच का हल, "या" वाला अर्थ, null से खाली करना, अवैध
  इनपुट का इनकार, और बिना रोक वाली क्रियाओं की वापसी-जाँच ढकते हैं।

<!-- u 79530c72b823 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | heading | heading -->
### 5.1.2 कड़ी जाँच का झंडा (v2.2; तयशुदा मान v2.3 में पलटा)

<!-- u 7206e583b3eb | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
`NAC.STRICT_VALIDATION` (बूलियन)। जब यह `true` हो, तो इनमें से किसी भी
हालत में `NAC.register()` एक `Error` फेंकता है जिसमें
`code='strict_validation'` और `findings` का सरणी होता है:

<!-- u 1f68e4a109ee | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `manifest_role_unknown` -- प्रविष्टि की भूमिका मानक समुच्चय से बाहर
  है।
- `tab_id_manifest_role_drift` -- id `^tab\.` से मेल खाता है पर भूमिका
  `'tab'` नहीं है।
- `manifest_dom_role_mismatch` -- DOM में लगे तत्व का `data-nac-role`
  मैनिफ़ेस्ट प्रविष्टि की भूमिका से अलग है।

<!-- u c981b4852469 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
**तयशुदा मान:**

<!-- u 1aa996774f91 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- **v2.2.x:** `false` (सिर्फ़ चेतावनी)। अपनाने वालों को प्रवास की
  मोहलत चाहिए थी।
- **v2.3.x:** **`true`** (फेंकता है)। प्रवास की मोहलत v2.2 की कड़ी के
  साथ बंद हो गई। जिनके मैनिफ़ेस्ट भटकावों से भरे हैं, वे किसी भी
  `register()` से **पहले** `NAC.STRICT_VALIDATION = false` रखकर बाहर
  हो सकते हैं।
- **v3.0:** यह झंडा हटा दिया जाता है (कड़ा ही एकमात्र ढंग है)।

<!-- u cf1e1b799422 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
भटकाव के निष्कर्ष साफ़ करने का तरीक़ा
`guides/MIGRATION_v2.2_to_v2.3.md` में देखें।

<!-- u cdd2e2a2034f | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
सारी असमकालिक विधियाँ एक `NacError` से इनकार करती हैं जिसका `code`
इनमें से एक होता है:

<!-- u 7cdfcbe3b161 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `not_found` -- नाम लिया गया तत्व, भूमिका या क्रिया DOM में नहीं है।
- `invalid` -- तर्क की शक्ल ग़लत है।
- `disabled` -- तत्व पर `disabled` या `aria-disabled='true'` है
  (सिर्फ़ `NAC.click`; v2.3 के तुरंत सुधार के बाद से `NAC.invoke` जाँचता
  नहीं, खंड 5.1.4 देखें)।
- `hidden` -- तत्व परदे से बाहर है, या उस पर `aria-hidden='true'` है,
  या उसका नाप शून्य है।
- `capability_required` -- मैनिफ़ेस्ट ने `requires_capability` घोषित
  किया और `NAC.userCapabilities()` का अभी का समुच्चय उसे पूरा नहीं
  करता (v2.3, खंड 5.1.7 देखें)।
- `timeout` -- असर भेज दिया गया पर अनुरूपता की पहुँच-घटना 5 सेकंड में
  नहीं आई (`invoke` के लिए 30 सेकंड)। **समय बीतना असली विफलता का अर्थ
  रखता है**: हैंडलर अटक गया हो सकता है, पहुँच कभी जोड़ी ही न गई हो, या
  नेटवर्क की दौड़ हो गई हो। जब तक बुलाने वाले के पास किसी और रास्ते से
  असर का सबूत न हो, उसे समय बीतने को विफलता मानना आवश्यक है।

<!-- u d50c9290e353 | 42 42 5.2 Introspection | heading | heading -->
### 5.2 आत्म-निरीक्षण

<!-- u 68e75bf70e68 | 43 43 5.3 Data tables (since 2.1) | heading | heading -->
### 5.3 डेटा तालिकाएँ (2.1 से)

<!-- u e835e9440f25 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
डेटा तालिका की बुनियादी इकाइयाँ मुख्य रनटाइम (`js/nac.js` /
`@nac3/runtime` का `nac.mjs`) का हिस्सा **नहीं** हैं। वे ब्राउनफ़ील्ड
विस्तार मॉड्यूल `js/nac-v2-extensions.js` में आती हैं
(`@nac3/runtime/extensions` के रूप में छपा), जो लद जाने के बाद उन्हें
उसी `window.NAC` वस्तु पर जोड़ देता है। `dt_*` सतह पाने के लिए विस्तार
मॉड्यूल को मुख्य रनटाइम के बाद लादें:

<!-- u 1702f2abb7ea | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
नीचे की विधियाँ सिर्फ़ तब मौजूद होती हैं जब विस्तार मॉड्यूल लदा हो;
सिर्फ़ मुख्य भाग वाले रनटाइम पर उन्हें बुलाने से कुछ नहीं होता /
`undefined` मिलता है।

<!-- u ebe9fa027ecd | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
हर डेटा तालिका का एक `subkind` होता है:

<!-- u 731086aa49b1 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
- `collection` -- क्रम वाली पंक्तियाँ, वैकल्पिक लेन-देनी पक्की करने के
  साथ। बीजक की पंक्तियों, टोकरी की चीज़ों, लॉग की प्रविष्टियों के लिए।
- `matrix` -- पंक्ति x स्तंभ की जाली जिसमें हर ख़ाना एक मान रखता है।
  अनुमति की सारणियों, समय-सारणियों के लिए।
- `matrix-singletree` -- वह सारणी जिसमें हर पंक्ति एक पेड़ में सिमट
  जाती है (कम मिलती है)।

<!-- u bf57d7617b5a | 44 44 5.4 Strict resolution + disambiguation (v2.4) | heading | heading -->
### 5.4 कड़ा हल + अस्पष्टता मिटाना (v2.4)

<!-- u 5ce8d66447ea | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
NAC3 v2.4 id, क्रिया, विशेषक और लेबल के हल को **कड़ा** बना देता है। वे
क्रियाएँ जो किसी अनुरोध को DOM के एक ही तत्व पर हल करती हैं --
`click_by_verb`, `tab` (एक तर्क वाला रूप) और `tab_by_label` -- अब
अंदाज़ा नहीं लगातीं। जब कोई अनुरोध शून्य उम्मीदवारों पर या एक से ज़्यादा
पर हल होता है, तो रनटाइम उम्मीदवारों की सूची लिए हुए एक `NacError`
फेंकता है और `nac:disambiguation_requested` घटना भी भेजता है, पहले
मिलते-जुलते पर चुपचाप भेजने के बजाय।

<!-- u 1360c72f2adf | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
यही **शून्य चुप नुक़सान** वाला अचर है। यह सहायक सॉफ़्टवेयर और एजेंट
बुलाने वालों के लिए है, जहाँ बिना उबरने के रास्ते ग़लत तत्व पर चुपचाप
भेज देना सुरक्षा की दीवार बन जाता है। 2.4 से पहले का ढीला व्यवहार --
उपपाठ पर `indexOf` का सहारा, जो पहले मिलते-जुलते पर हल कर देता था --
हटा दिया गया है।

<!-- u 61c212ab5c75 | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
> पुराने के साथ निभाव: v2.4 *अनुबंध के व्यवहार* का बदलाव है। जो कोड के
> रास्ते पहले से बिना अस्पष्टता तर्क देते थे, वे वैसे ही चलते रहते हैं।
> जो रास्ते पहले मिलते-जुलते पर हल करने के लिए ढीले `indexOf` के सहारे
> पर टिके थे, वे अब अपवाद फेंकेंगे -- यह जान-बूझकर है।

<!-- u 9ded25436c09 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | heading | heading -->
#### 5.4.1 विशेषक का कड़ा मेल (`click_by_verb`)

<!-- u 03e301b58109 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`click_by_verb(plugin, verb, opts?)` उन DOM नोडों में से चुनता है जो
`data-nac-action="<verb>"` साझा करते हैं। जब `opts.qualifier` (एक
स्ट्रिंग) दिया जाए, तो कोई तत्व **सिर्फ़ तब** मेल खाता है जब उसका
`data-nac-id` यह पूरा करे:

<!-- u 3c202d4daa0e | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
अर्थात: id पूरी तरह बराबर हो, या विभाजक `__` के बाद लंगर डाला हुआ
प्रत्यय हो। **उपपाठ का कोई सहारा नहीं है।** जो विशेषक किसी id का बस एक
उपपाठ है (बराबर नहीं, लंगर डाला `__suffix` भी नहीं) वह मेल **नहीं**
खाता।

<!-- u a814e14491fc | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
- 0 मेल -> `NacError('no_matching_instance', ...)` फेंकता है।
- ठीक 1 मेल -> हल करता है और दबाता है।
- 1 से ज़्यादा मेल -> `NacError('ambiguous_qualifier', ...)` फेंकता है।

<!-- u 4218e75d95da | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`opts.qualifier_ordinal` (एक संख्या) विशेषक के मेल को छोड़कर, उस क्रिया
को साझा करने वाले सारे DOM तत्वों में से जगह के हिसाब से चुनता है।

<!-- u d62dc6b56ca3 | 46 46 5.4.2 Strict id resolution (`tab`) | heading | heading -->
#### 5.4.2 id का कड़ा हल (`tab`)

<!-- u 1a464a4756f3 | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
`tab(plugin, id)` का एक तर्क वाला रूप: DOM में `data-nac-id` का पूरा
मेल जीतता है। वरना रनटाइम उन इंस्टैंसों को खोजता है जिनका id
`id + "__"` से शुरू होता है:

<!-- u 2cae0a8b088f | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
- 0 विशेषित इंस्टैंस और कोई पूरा मेल खाता id भी नहीं ->
  `no_matching_instance`।
- ठीक 1 -> हल हो जाता है।
- 1 से ज़्यादा -> `ambiguous_tab` (पूरा विशेषित id दें)।

<!-- u 9dd62e535c05 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | heading | heading -->
#### 5.4.3 लेबल का कड़ा हल (`tab_by_label`)

<!-- u 6bd19a3dd928 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | prose | prose -->
`tab_by_label(plugin, label)` इंसान के पढ़ने लायक़ लेबल को किसी टैब पर
हल करता है, और इस क्रम में कोशिश करता है: मैनिफ़ेस्ट के लेबल से पूरा
मेल, मैनिफ़ेस्ट में धुँधला / उपपाठ मेल, DOM के पाठ से पूरा मेल, DOM के
पाठ से धुँधला मेल। किसी भी सतह पर एक से ज़्यादा मेल मिले तो यह
`NacError('ambiguous_label', ...)` फेंकता है; कोई सतह मेल न खाए तो
`NacError('not_found', ...)` फेंकता है। भेजी गई घटना का `reason` खाना
दर्ज करता है कि कौन-सी सतह अस्पष्ट थी (`ambiguous_label_exact`,
`ambiguous_label_fuzzy`, `ambiguous_label_exact_dom`,
`ambiguous_label_fuzzy_dom`, या `no_matching_label`)।

<!-- u 4da1ef43f342 | 48 48 5.4.4 Error codes | heading | heading -->
#### 5.4.4 त्रुटि के कोड

<!-- u b30b09fb4fb9 | 48 48 5.4.4 Error codes | prose | prose -->
| `err.code` | कौन फेंकता है | अर्थ |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (विशेषक), `tab` | कोई तत्व उस विशेषक / id से मेल नहीं खाता |
| `ambiguous_qualifier`  | `click_by_verb` | 1 से ज़्यादा तत्व उस विशेषक से मेल खाते हैं |
| `ambiguous_tab`        | `tab`           | 1 से ज़्यादा विशेषित `id__` इंस्टैंस मेल खाते हैं |
| `ambiguous_label`      | `tab_by_label`  | 1 से ज़्यादा टैब उस लेबल से मेल खाते हैं (किसी भी सतह पर) |
| `not_found`            | `tab_by_label`  | कोई भी टैब उस लेबल से मेल नहीं खाता |

<!-- u 2eacef367ba7 | 49 49 5.4.5 The `err.candidates` shape | heading | heading -->
#### 5.4.5 `err.candidates` की शक्ल

<!-- u d9e50d2513fb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
अस्पष्टता की हर त्रुटि अपने साथ `candidates` का सरणी लाती है। हर
उम्मीदवार ठीक यह होता है:

<!-- u bc9f0faf0ccb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
`nac_id` उस तत्व का `data-nac-id` है। `label` इस तरह हल होता है: पहले
`aria-label`, फिर कटा-छँटा `textContent` (120 अक्षरों पर काटा हुआ), और
आख़िर में `data-nac-id` पर उतर जाना। यह सूची DOM के विरुद्ध जाँची हुई
है -- यह उन असली तत्वों के नाम देती है जिनमें से बुलाने वाला चुन सकता
है। `NacError` `candidates` को फेंके गए `Error` में मिला देता है, इसलिए
`err.code`, `err.message` और `err.candidates` तीनों भरे होते हैं।

<!-- u 652f14fc6baa | 50 50 5.4.6 The `nac:disambiguation_requested` event | heading | heading -->
#### 5.4.6 `nac:disambiguation_requested` घटना

<!-- u 595fd49c77a0 | 50 50 5.4.6 The `nac:disambiguation_requested` event | prose | prose -->
जब भी कड़े हल वाला कोई बुलावा विफल होता है (कोई मेल नहीं, या बहुत
ज़्यादा मेल), रनटाइम अपवाद फेंकने के *अलावा* `document` पर एक
`nac:disambiguation_requested` नाम का `CustomEvent` भी भेजता है। यह
भेजना यथासंभव है: भेजना विफल हो जाए तो भी रनटाइम फेंकता ही है।

<!-- u e258631d1e18 | 51 51 5.4.7 How a caller disambiguates | heading | heading -->
#### 5.4.7 बुलाने वाला अस्पष्टता कैसे मिटाता है

<!-- u 4277d2b1e5ff | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
उम्मीदवारों की सूची हाथ में आने पर (`err.candidates` से या
`event.detail.candidates` से), बुलाने वाला एक चुनता है और इनमें से किसी
भी तरीक़े से दोबारा भेजता है:

<!-- u 874e8bd6dc4a | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
1. **पूरा `nac_id`** -- `NAC.click(candidate.nac_id)`। यही उबरने का
   मानक रास्ता है: उम्मीदवार पहले से ही सही id लिए हुए है।
2. **लंगर डाला `__suffix`** -- उस इंस्टैंस का सही प्रत्यय विशेषक के
   रूप में `click_by_verb` को दें।
3. **`opts.qualifier_ordinal`** -- उस क्रिया को साझा करने वाले तत्वों
   में से जगह के हिसाब से चुनाव (DOM के क्रम में)।

<!-- u 830efd33c855 | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
पूरा चलाया हुआ संदर्भ `example-v24-disambiguation.php` है; अनुबंध को
`runtime/test/stage2-disambiguation.mjs` और
`runtime/test/stage7-strict-resolution.mjs` ढकते हैं।

<!-- u 9a85added5a4 | 52 52 6. Events | heading | heading -->
## 6. घटनाएँ

<!-- u 3a66eff18a73 | 52 52 6. Events | prose | prose -->
हर क्रिया पूरा होने की एक निश्चित घटना भेजती है। रनटाइम का
`NAC.click()` उस घटना की राह देखता है और जब वह निकलती है तब हल हो जाता
है।

<!-- u 97fd131e3759 | 52 52 6. Events | prose | prose -->
| भूमिका | सफलता की घटना | विफलता की घटना |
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

<!-- u d6c1e7b3214b | 53 53 6.1 Event detail shape | heading | heading -->
### 6.1 घटना के detail की शक्ल

<!-- u 963657156129 | 53 53 6.1 Event detail shape | prose | prose -->
हर घटना का detail मानक id खाने के साथ-साथ `plugin` भी लाता है:

<!-- u 1c1a163a8447 | 54 54 6.2 Emitting from a host handler | heading | heading -->
### 6.2 मेज़बान के हैंडलर से भेजना

<!-- u e16fdbe62bd6 | 54 54 6.2 Emitting from a host handler | prose | prose -->
क्लिक के हैंडलर के लिए अपने समकालिक असर के बाद उससे मेल खाती सफलता की
घटना भेजना आवश्यक है:

<!-- u 495a09517d94 | 54 54 6.2 Emitting from a host handler | prose | prose -->
काम असमकालिक हो तो हल होने के बाद भेजें। काम विफल हो तो
`nac:action:failed` भेजें, `{detail: {plugin, action_id,
error: <message>}}` के साथ।

<!-- u 6edbabccfab8 | 54 54 6.2 Emitting from a host handler | prose | prose -->
v2.2 का रनटाइम `NAC.bindAction(el, handler, ctx)` देगा, जो
`addEventListener` को लपेटकर अपने आप भेजेगा।

<!-- u 7160fc51611b | 55 55 6.3 Why not use the click event itself? | heading | heading -->
### 6.3 ख़ुद क्लिक की घटना क्यों न लें?

<!-- u 1baa670f9949 | 55 55 6.3 Why not use the click event itself? | prose | prose -->
DOM की `click` घटना हैंडलर चलने से पहले निकल जाती है। NAC3 के अनुबंध को
यह जानना होता है कि **असर कब पूरा हुआ**, न कि क्लिक कब शुरू हुआ। इसी
वजह से घटनाओं का अलग परिवार है।

<!-- u 8c146906a8b5 | 56 56 7. Provenance | heading | heading -->
## 7. उद्गम

<!-- u cda1f0fe1033 | 57 57 7.1 isTrusted | heading | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 57 57 7.1 isTrusted | prose | prose -->
`event.isTrusted` उन क्लिकों पर `true` होता है जो किसी व्यक्ति ने शुरू
किए (असली माउस, असली कुंजी, स्क्रीन रीडर से चालू करना), और गढ़े गए
क्लिकों पर `false` (`element.click()`, हाथ से बनाए MouseEvent का
dispatchEvent, स्वचालन)।

<!-- u a62b76a788d4 | 57 57 7.1 isTrusted | prose | prose -->
NAC3 के लिए इसे सफलता की घटना में `event.detail.is_trusted` से बाहर
दिखाना आवश्यक है। सुरक्षा के लिहाज़ से नाज़ुक काम (भुगतान, मिटाना) करने
वाले मेज़बान `is_trusted === true` माँग सकते हैं और गढ़े गए क्लिकों से
मना कर सकते हैं। संदर्भ नमूना `example-v20-full.php` में बटनों की एक
जोड़ी है (`v20_panel.istrusted_real` और `v20_panel.istrusted_fake`) जो
यह फ़र्क़ दिखाती है।

<!-- u 99edfdf1816d | 58 58 7.2 HMAC-signed manifests | heading | heading -->
### 7.2 HMAC से हस्ताक्षरित मैनिफ़ेस्ट

<!-- u eaddcc19c68b | 58 58 7.2 HMAC-signed manifests | prose | prose -->
कोई मैनिफ़ेस्ट `provenance` का खंड रख सकता है:

<!-- u a1e273bf09d9 | 58 58 7.2 HMAC-signed manifests | prose | prose -->
रनटाइम मैनिफ़ेस्ट के एक स्थिर क्रमांकन पर (हस्ताक्षर को छोड़कर) अपेक्षित
HMAC गिनता है और उन मैनिफ़ेस्टों को ठुकरा देता है जिनका हस्ताक्षर मेल
नहीं खाता। बहु-किरायेदार तैनातियाँ इसका उपयोग यह रोकने के लिए करती हैं
कि एक किरायेदार दूसरे का मैनिफ़ेस्ट न बना ले।

<!-- u 42eadfcaf1d4 | 59 59 7.3 Threat model | heading | heading -->
### 7.3 ख़तरे का ख़ाका

<!-- u e7fda825444a | 59 59 7.3 Threat model | prose | prose -->
पूरा ख़तरे का ख़ाका `SECURITY.md` में देखें। छोटा रूप:

<!-- u e1934c89ce6b | 59 59 7.3 Threat model | prose | prose -->
- NAC3 **उपयोगकर्ता** को प्रमाणित नहीं करता। वह आपकी प्रमाणन परत का
  काम है।
- NAC3 **मैनिफ़ेस्ट** को प्रमाणित करता है (HMAC)।
- NAC3 असली क्लिकों को गढ़े गए क्लिकों से अलग पहचानता है (isTrusted),
  ताकि मेज़बान नाज़ुक क्रियाओं पर दूसरों से मना कर सके।
- NAC3 उस दुर्भावी एजेंट से नहीं बचाता जो उपयोगकर्ता की ही पहुँच से चल
  रहा हो। ऐसा एजेंट वह सब कर सकता है जो उपयोगकर्ता कर सकता है।

<!-- u 4f92477e8bbc | 60 60 8. Conformance levels | heading | heading -->
## 8. अनुरूपता की सतहें

<!-- u f5b96249fe7b | 60 60 8. Conformance levels | prose | prose -->
सतह इस तरह लिखी जाती है: **NAC3 Conformance Level 1**, **2** या
**3**। सतह का नाम प्रोटोकॉल का नाम नहीं है: किसी जाँचक, किसी रिपोर्ट या
किसी अनुरूपता-दावे के लिए सतह का हवाला उस पहचानक से देना आवश्यक है जो
`api/latest/levels.json` में छपा है, यानी
`nac3-conformance-level-<1|2|3>`, कभी किसी दिखाए जाने वाले नाम से नहीं।
खंड 8.1 उन नामों को दर्ज करता है जो ये सतहें 2.5.0 से पहले रखती थीं।

<!-- u d73a01bfbec7 | 60 60 8. Conformance levels | prose | prose -->
कोई पृष्ठ **NAC3 Conformance Level 1** पर है, अगर:

<!-- u c1930925a457 | 60 60 8. Conformance levels | prose | prose -->
- हर वह दबाने योग्य विजेट जिसे एजेंट चला पाना चाहिए, `data-nac-id` और
  `data-nac-role` रखता है।
- `data-nac-role="action"` वाला हर तत्व अपने प्रभाव के **बाद**
  `nac:action:succeeded` दागता है -- **सिवाय जब वह प्रभाव ऐसी नेविगेशन हो
  जो दस्तावेज़ को उतार देती है**, जहाँ «बाद» ही नहीं होता: न कोई घटना दागने
  को बचता है और न कोई उसे सुनने को। ऐसा तत्व नेविगेट करने से **पहले** दाग
  सकता है (MAY) -- और यही एजेंट को पुष्टि की प्रतीक्षा करने देता है -- और
  वैलिडेटर को (MUST) उन्हें विफल नहीं, बल्कि «नेविगेट करने वाले» के रूप में
  बताना चाहिए। (2.6 तक इस बिंदु में यह अपवाद नहीं था, इसलिए जिस पृष्ठ की
  क्रियाएँ सादे `<a href>` लिंक हैं वह स्तर 1 तक पहुँच ही नहीं सकता था --
  इस परियोजना के अपने मुखपृष्ठ की 39 क्रियाओं में से 31 ऐसे ही लिंक हैं।
  संदर्भ वैलिडेटर उन्हें पहले से अलग करता था और `unverified` कहता था; जो
  नहीं था वह यह वाक्य था। ऑडिट N-38, 2.7.0 में बंद।)
- पृष्ठ `NAC.register()` से कम से कम एक प्लगिन मैनिफ़ेस्ट पंजीकृत करता
  है।
- हर घोषित id के लिए `NAC.click(id)` काम करता है।

<!-- u 8fea90259550 | 60 60 8. Conformance levels | prose | prose -->
कोई पृष्ठ **NAC3 Conformance Level 2** पर है, अगर वह इसके अलावा:

<!-- u 5e795ab46846 | 60 60 8. Conformance levels | prose | prose -->
- अपनी सतह को मैनिफ़ेस्ट में **स्पष्ट रूप से** घोषित करता है, इसके बजाय
  कि उसे DOM से अनुमानित होने दिया जाए -- दोनों प्रकाशित रूपों में से किसी
  में भी: हर प्रविष्टि पर `role` के साथ `elements[]`, जो खंड 4 का विहित रूप
  है, या विरासती `tabs[]` / `fields[]` / `actions[]` सरणियाँ। (2.6 तक यह
  बिंदु केवल उन तीन विरासती सरणियों का नाम लेता था, इसलिए जैसा खंड 4 बताता
  है वैसा लिखा पृष्ठ अपने ही शब्दों के अनुसार स्तर 2 में विफल होता था --
  इसमें इस परियोजना का अपना मुखपृष्ठ भी शामिल है, जिसके दोनों मैनिफ़ेस्ट
  `elements[]` इस्तेमाल करते हैं। ऑडिट N-37, 2.7.0 में बंद।)
- उपयोगकर्ता को दिखने वाले हर लेबल के लिए NAC3 की सभी 10 लोकेल ढकने
  वाला `label_i18n` दे।
- v2.0 की ब्राउनफ़ील्ड इकाइयाँ लागू करे: दायरे का पेड़, क्षणिक पकड़,
  autoRegister.watch।
- `NAC.validate_global({probe: false})` को `error` गंभीरता के शून्य
  निष्कर्षों के साथ पास करे।

<!-- u f9a2abaf6fbe | 60 60 8. Conformance levels | prose | prose -->
कोई पृष्ठ **NAC3 Conformance Level 3** पर है, अगर वह इसके अलावा:

<!-- u 31ae71ba8c81 | 60 60 8. Conformance levels | prose | prose -->
- HMAC से हस्ताक्षरित मैनिफ़ेस्ट रखे।
- सुरक्षा के लिहाज़ से नाज़ुक क्रियाओं पर `isTrusted` का फ़र्क़ करे।
- `NAC.validate_global({probe: true})` को शून्य निष्कर्षों के साथ पास
  करे।

<!-- u c76a5cbd0d90 | 60 60 8. Conformance levels | prose | prose -->
NPM पैकेज की कमांड लाइन (`npx nac3 validate <url>`) बताती है कि पृष्ठ
सबसे ऊँची कौन-सी सतह तक पहुँचता है। (पैकेज `nac3` और `nac` दोनों
निष्पादनीय नाम देता है; दोनों उसी कमांड लाइन पर जाते हैं।)

<!-- u 45c18bc89776 | 61 61 8.1 Historical level names (v2.5) | heading | heading -->
### 8.1 सतहों के ऐतिहासिक नाम (v2.5)

<!-- u e497f12e1675 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
2.5.0 से पहले तीनों सतहें `NAC-1`, `NAC-2` और `NAC-3` लिखी जाती थीं। वे
नाम प्रोटोकॉल के नाम `NAC3` से बस एक डैश की दूरी पर हैं, इसलिए "यह
पृष्ठ NAC-3 के अनुरूप है" और "यह पृष्ठ NAC3 लागू करता है" में फ़र्क़
नहीं किया जा सकता था, और जिस एजेंट से सतह बताने को कहा जाता, उसके पास
बताने के लिए कोई बे-अस्पष्ट स्ट्रिंग ही नहीं थी।

<!-- u 4da6a2838062 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
पुराने नाम ऐतिहासिक उपनामों के रूप में पढ़े जा सकते रहते हैं:
`api/latest/levels.json` हर एक को उस सतह के बगल में
`legacy_display_name` के रूप में छापता है जिसकी वह थी, ताकि 2.5.0 से
पहले लिखा दस्तावेज़ भी किसी सतह से जोड़ा जा सके। वे मानक **नहीं** हैं।
नया पाठ, जाँचकों का उत्पादन और अनुरूपता के दावे सतह की संख्या या छपा
पहचानक ही इस्तेमाल करते हैं।

<!-- u 25cf5f341851 | 62 62 9. Versioning | heading | heading -->
## 9. संस्करण-क्रम

<!-- u f434370102cd | 62 62 9. Versioning | prose | prose -->
NAC3 semver का पालन करता है:

<!-- u 21961e924493 | 62 62 9. Versioning | prose | prose -->
- **बड़ी** छलाँग: सार्वजनिक API या तार के स्वरूपों में तोड़ने वाला
  बदलाव। अपनाने वालों को कोड बदलना पड़ता है।
- **छोटी** छलाँग: नई सुविधाएँ, पुराने के साथ निभाव। पुराना कोड चलता
  रहता है।
- **पैच** छलाँग: ख़ामियों का सुधार, सिर्फ़ दस्तावेज़ के बदलाव।

<!-- u 354961fe88c7 | 62 62 9. Versioning | prose | prose -->
त्याग की नीति: जिस सुविधा को संस्करण `X.Y.0` में `@deprecated` लिखा गया
हो, उसे `(X+1).0.0` से पहले नहीं हटाया जाता। रिलीज़ के नोट हर हटाने को
साफ़-साफ़ दर्ज करते हैं।

<!-- u 6040a078d2c9 | 62 62 9. Versioning | prose | prose -->
NPM पैकेज का संस्करण विशिष्टि के संस्करण का आईना है:
`@nac3/runtime@X.Y.Z` NAC3 vX.Y लागू करता है, उसके ऊपर Z पैच संशोधनों
के साथ। यह उदाहरण जान-बूझकर प्लेसहोल्डरों से लिखा गया है -- इस वाक्य
में कोई ठोस संस्करण अगली रिलीज़ में पुराना पड़ जाता है, और यह दस्तावेज़
सचमुच `2.1.3` को पैकेज के आगे बढ़ जाने के बाद भी बहुत समय तक ढोता रहा।

<!-- u db4793e191d0 | 63 63 9.1 Prereleases and dist-tags | heading | heading -->
### 9.1 प्री-रिलीज़ और dist-tag

<!-- u c525c183f446 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
प्री-रिलीज़ की पूँछ वाला संस्करण (`-alpha.N`, `-beta.N`, `-rc.N`) इस
विशिष्टि की रिलीज़ **नहीं** है। वह इसलिए होता है कि किसी बदलाव को वादा
बनने से पहले आज़माया जा सके।

<!-- u 06f01c7dd1c2 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
- **`latest` कभी भी किसी स्थिर संस्करण की ही ओर इशारा करता है।** बिना
  टैग वाला `npm install @nac3/runtime` ऐसे संस्करण पर हल होना आवश्यक
  है जिसमें प्री-रिलीज़ की पूँछ न हो। जो अपनाने वाला तयशुदा चीज़ लगाता
  है, उसे ग़लती से कभी प्री-रिलीज़ नहीं मिलती।
- **प्री-रिलीज़ अपने ही dist-tag के नीचे छपती हैं** (`alpha`, `beta`,
  `rc`)। उसमें शामिल होना स्पष्ट है: `npm install
  @nac3/runtime@alpha`।
- **प्री-रिलीज़ में कुछ भी वादा नहीं है।** उसमें आई कोई भी सतह उस स्थिर
  संस्करण से पहले बदल या मिट सकती है जो उसे लाएगा। खंड 10 की स्थिरता की
  गारंटियाँ और खंड 12 की निष्कर्ष-कोड की गारंटियाँ स्थिर संस्करण से
  शुरू होती हैं।
- **प्री-रिलीज़ कभी वापस नहीं ली जातीं** और पिछली तारीख़ से `latest` पर
  फिर से नहीं लगाई जातीं। क्या छपा था, उसका ब्यौरा पढ़ा जा सकने योग्य
  बना रहता है।

<!-- u 5ff3ab15b820 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
संदर्भ रनटाइम का अधिकृत संस्करण `js/nac.js` में रखा स्थिरांक
`NAC.version` है, और उसे डेटा के रूप में भी छापा जाता है:
`api/latest.json` में `stable` और `prerelease` के अलग-अलग इशारे होते
हैं (दोनों में से कोई भी `null` हो सकता है), और हर छपा उत्पाद अपना
`channel` खाना रखता है। जिस उपभोक्ता को स्थिर अनुबंध चाहिए वह एक खाना
पढ़कर मना कर सकता है -- न कोई संस्करण-स्ट्रिंग चीरनी पड़ती है, न किसी
टैग पर भरोसा करना पड़ता है।

<!-- u 5f55983494b3 | 64 64 10. Validators | heading | heading -->
## 10. जाँचक

<!-- u 2f3408ca1b03 | 65 65 10.1 Runtime: `NAC.validate_global()` | heading | heading -->
### 10.1 रनटाइम: `NAC.validate_global()`

<!-- u ace4de89e478 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
यह जीवित DOM और पंजीकृत मैनिफ़ेस्टों पर चलता है और **नाम दिए गए
समूहों की एक वस्तु** लौटाता है -- हर शर्त के लिए एक समूह, और हर समूह
निष्कर्षों का सरणी। 2.5.0 से हर समूह का हर निष्कर्ष `code` और
`severity` रखता है, इसलिए CI का जोड़ कोई संदेश चीरने के बजाय किसी कोड
पर रोक लगा सकता है:

<!-- u b70bb1413747 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
ये कोड, उनकी गंभीरता और हर एक के बारे में क्या करना है, यह सब
`api/latest/findings.json` में `global_buckets` के नीचे डेटा के रूप में
प्रकाशित है। निष्कर्ष कोड पैच रिलीज़ों के बीच स्थिर रहते हैं; नए कोड
केवल माइनर छलाँगों में आते हैं, और कोई कोड किसी दूसरी स्थिति के लिए
दोबारा कभी इस्तेमाल नहीं होता (खंड 12, वादा 4)। अंतिम चार 2.7.0 में आए
और केवल तब रिपोर्ट होते हैं जब वैलिडेटर से जाँच-पड़ताल करने को कहा जाए।

<!-- u 192d0942f2ba | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`gated` निष्कर्षों की टोकरी नहीं है।** जो तत्व यह घोषित करता है कि
उसे क्या खोलता है, वह अनुबंध निभा रहा है, तोड़ नहीं रहा; इसलिए `gated`
`ok` से, `has_errors` से और अनुरूपता स्तर 3 की "शून्य निष्कर्ष" वाली
सीमा (खंड 8) से बाहर रहता है। फिर भी इसकी रिपोर्ट होती है, क्योंकि
वैलिडेशन रिपोर्ट पढ़ने वाला एजेंट ही वह है जिसे यह जानना है कि जो id
उसे दिख रहा है, उसके लिए पहले एक पैनल खोलना पड़ेगा।

<!-- u ffa48b4fd1d1 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`probe` विकल्प (2.7.0)।** `probe: false` डिफ़ॉल्ट है और 2.5 जो करती
थी वह पूरा यही था: पंजीकृत मैनिफ़ेस्टों की तुलना DOM में मौजूद ids से
करना, जो दो सूचियों की तुलना है। `probe: true` यह भी पूछता है कि घोषित
हर तत्व «संचालित» हो सकता है या नहीं, और इसी प्रश्न का उत्तर दो नए समूह
देते हैं: `ambiguous` -- वही id एक से अधिक नोड पर, जिससे `find()` उसे
दस्तावेज़-क्रम से हल करता है और मार्कअप का क्रम बदलने से एजेंट का
व्यवहार बदल जाता है -- और `unreachable` -- लगा हुआ, पर
`aria-hidden="true"` के पीछे, `inert` के पीछे, या प्रदर्शित नहीं, यानी
ठीक वही जिसे `NAC.click()` `NacError('hidden')` के साथ ठुकरा देता है।
जाँच-पड़ताल DOM और संगणित शैली पढ़ती है; वह कुछ भी क्लिक नहीं करती और
कुछ भी बदलती नहीं। 2.6 तक संदर्भ रनटाइम इस फ़ंक्शन को «बिना पैरामीटर»
घोषित करता था और `probe` को पूरी तरह नज़रअंदाज़ करता था, इसलिए खंड 8 की
स्तर 3 की जाँच वही स्तर 2 की जाँच थी, बस कड़ी देहली के साथ -- वह गहरी
पड़ताल नहीं जो वाक्य सुझाता है (ऑडिट N-35, 2.7.0 में बंद)।

<!-- u ab93934bfc7f | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**2.5.0 से पहले के संस्करण इन समूहों पर कोई कोड नहीं लगाते थे**, और यह
खंड निष्कर्षों के एक सपाट सरणी का वर्णन करता था जो संदर्भ रनटाइम ने
कभी लौटाया ही नहीं (ऑडिट N-14, N-34)।

<!-- u 656369a32729 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**2.5.0 में व्यवहार का बदलाव (ऑडिट N-33)।** 2.5.0 से पहले इस जाँचक के
पीछे का संग्राहक मैनिफ़ेस्ट के सिर्फ़ पुराने समूह पढ़ता था (`actions`,
`fields`, `tabs`, `kpis`, `charts`, कुंजी `nac_id` के साथ) और खंड 4 की
मानक शक्ल `elements: [{ id }]` कभी नहीं। इसलिए जैसा दस्तावेज़ कहता है,
उस तरह लिखे मैनिफ़ेस्ट के सामने वह `total_ids: 0` बताता था, हर घोषित
तत्व को अनाथ गिनाता था, किसी दोहराव, बिन-लगे id या रिवाज़ के उल्लंघन की
ख़बर ही नहीं दे पाता था, और फिर भी `ok: true` कहता था। 2.5.0 से दोनों
शक्लें पढ़ी जाती हैं। जिस मेज़बान ने अपनी CI को `has_errors` पर रोका
हुआ था, उसे उन्नयन के बाद पहली विफलता दिख सकती है: वह एक सच्चा
निष्कर्ष है जो हमेशा वहीं था, कोई नया नियम नहीं।

<!-- u 8cb460800177 | 66 66 10.2 CLI: `npx nac3 validate <target>` | heading | heading -->
### 10.2 कमांड लाइन: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
यह `validate_global` को लपेटता है और उसके ऊपर HTML तथा मैनिफ़ेस्ट के
मेल की एक स्थिर जाँच जोड़ता है। बाहर निकलने के कोड:

<!-- u 54affecdb5b9 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
- `0` -- तय की गई सीमा से ऊपर की गंभीरता का कोई निष्कर्ष नहीं।
- `1` -- निष्कर्ष हैं।
- `2` -- लक्ष्य ख़ुद लद नहीं पाया।

<!-- u 62c5dfe68407 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
CI में काम का: `npx nac3 validate ./dist/index.html --severity=error`।
पैकेज इस कमांड लाइन को दो निष्पादनीय नामों से देता है, `nac3` और `nac`;
जो आपके PATH में किसी और औज़ार से न टकराए, वही इस्तेमाल करें।

<!-- u 01fa36c8d26c | 67 67 11. The system around NAC3 | heading | heading -->
## 11. NAC3 के इर्द-गिर्द की प्रणाली

<!-- u 7ad464281bfd | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 एक अनुबंध की परत है। NAC3 के अनुरूप किसी पृष्ठ को आवाज़ से चलने
वाला ऐप बनाने के लिए आपको यह भी चाहिए:

<!-- u 10116f319016 | 67 67 11. The system around NAC3 | prose | prose -->
1. **आवाज़ से पाठ बनाने का स्रोत** (ब्राउज़र का SpeechRecognition,
   Whisper का API आदि)।
2. **एक LLM मध्यस्थ** जो उपयोगकर्ता का पाठ + पृष्ठ की
   `NAC.describe()` झलक + i18n का इशारा लेकर ढाँचेदार क्रियाएँ भेजे:
   `[{kind: 'click', nac_id: 'X'}, {kind: 'fill', nac_id: 'Y',
   value: 'Z'}]`। `guides/LLM_WIRING.md` देखें।
3. **एक चैट क्लाइंट** जो बातचीत सँभाले और क्रियाएँ भेजे। संदर्भ
   `js/nac-chat-client.js` है।
4. **पाठ से आवाज़ बनाने का ठिकाना** बोले गए जवाबों के लिए (ब्राउज़र का
   SpeechSynthesis, ElevenLabs आदि)।

<!-- u 400f6554acb4 | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 सिर्फ़ चरण 2 के आने-जाने की शक्ल को मानक बनाता है
(`NAC.describe()` की झलक + क्रियाओं की शक्ल)। चरण 1, 3 और 4 विशिष्टि
से बाहर हैं; आप जो चाहें जोड़ें।

<!-- u 8fdddb8efd47 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | heading -->
### 11.1 बिना स्क्रीन वाला सहायक मध्यस्थ के रास्ते जाता है (v2.7)

<!-- u a1d3dbe29a30 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
बिना स्क्रीन वाला पुकारने वाला -- एक वेब IVR, किसी उपकरण में जड़ा हुआ
सहायक, कोई पन्ना खोले बिना चलने वाला आवाज़-धावक -- वही चार पुरज़े
इस्तेमाल करता है। ठीक दो चीज़ें बदलती हैं, और उनमें से कोई भी नया
मूलतत्व नहीं है:

<!-- u 53c30ad543d7 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
1. **चरण 2 का इनपुट मैनिफ़ेस्ट है।** तस्वीर लेने को कोई पन्ना नहीं है,
   इसलिए क्षमताओं का स्नैपशॉट `NAC.describePlugin(slug)` और `NAC.read`
   से पढ़ी गई घोषित अवस्था है -- `NAC.describe()` नहीं। 15.11 के लेबल,
   संकेत, प्राचल और इकाइयाँ ही उस स्नैपशॉट को बोलने योग्य बनाते हैं, और
   वे इसी के लिए हैं।
2. **प्रेषक `NAC.call` / `read` / `subscribe` का उपयोग करता है**, जहाँ
   कोई पन्ना `click` / `fill` / `tab` का करता। क्रिया बदलती है;
   अनुबंध नहीं।

<!-- u 039f62950e37 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
चरण 2 का आउटपुट नहीं बदलता: वही संरचित मंशा का रूप। चरण 1 और 4 --
पहचानने वाला और संश्लेषक -- इस विशिष्टि के बाहर ही रहते हैं, और यह खंड
उन्हें अंदर नहीं लाता।

<!-- u 2c54f0c053b4 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
दूसरी तरफ़ की ऐप्लिकेशन को बिना स्क्रीन के प्रोफ़ाइल (खंड 19) में होना
चाहिए, तभी कॉल की जाँच हो सकती है: न दस्तावेज़ हो और न घटनाओं का पात्र,
तो उद्गम की पंक्ति लेने वाला कोई नहीं होता, और 19.4 बिना गवाह काम करने
के बजाय मना कर देता है।

<!-- u 6e0906f8770c | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
संदर्भ: `demos/v27-headless-voice/voice-broker.mjs`, जिसके शीर्ष में
लिखा है कि कोई असली तैनाती चार पुरज़ों में से किसे बदलती है और किसे
रखती है। मालिक का निर्णय D-26 (2026-11-25) ने इस दरवाज़े को लिखा; दरवाज़ा
पहले से था, बस दर्ज नहीं था।

<!-- u 9bd0d10006ac | 69 69 12. Stability guarantees | heading | heading -->
## 12. स्थिरता की गारंटियाँ

<!-- u d448e3d3251d | 69 69 12. Stability guarantees | prose | prose -->
यह विशिष्टि जिसका वादा करती है:

<!-- u 299877632664 | 69 69 12. Stability guarantees | prose | prose -->
1. खंड 1 की मानक भूमिकाओं का समुच्चय सिकुड़ेगा नहीं। छोटे संस्करणों में
   नई भूमिकाएँ जोड़ी जा सकती हैं।
2. खंड 6 का घटना-परिवार नाम नहीं बदलेगा। छोटे संस्करणों में नई घटनाएँ
   जोड़ी जा सकती हैं।
3. `NAC.click`, `NAC.fill` आदि की क्रियाएँ छोटे संस्करणों में शक्ल
   नहीं बदलेंगी। `opts` में नए वैकल्पिक खाने आ सकते हैं।
4. `validate_global` के निष्कर्ष-कोड छोटे संस्करणों के बीच किसी और शर्त
   के लिए दोबारा इस्तेमाल नहीं होंगे। 2.5.0 से उस जाँचक का हर समूह एक
   कोड रखता है, और सब अपनी गंभीरता के साथ
   `api/latest/findings.json` पर छपते हैं: दो छपे संस्करणों की तुलना
   करें और दोबारा इस्तेमाल हुआ कोई कोड किसी स्रोत को पढ़े बिना दिख
   जाएगा।

<!-- u 7401ca7e951e | 69 69 12. Stability guarantees | prose | prose -->
यह विशिष्टि जिसका वादा **नहीं** करती:

<!-- u 0f44826d96f1 | 69 69 12. Stability guarantees | prose | prose -->
1. त्रुटि संदेशों के ठीक शब्द (वे i18n सूची की स्ट्रिंग हैं; स्थानीय
   रूप खिसक सकते हैं)।
2. तत्व खोजने की DOM रणनीति (आज `querySelector`; आगे किसी तेज़ सूची पर
   जा सकती है)।
3. मैनिफ़ेस्ट के भीतरी संचय की बनावट। मैनिफ़ेस्ट को मेज़बान की तरफ़ से
   सिर्फ़ लिखने योग्य और एजेंट की तरफ़ से सिर्फ़ पढ़ने योग्य मानें।

<!-- u a6934dd2b815 | 70 70 13. Open questions | heading | heading -->
## 13. खुले प्रश्न

<!-- u f9ce60b69c5c | 70 70 13. Open questions | prose | prose -->
ये **यहीं**, इसी खंड में दर्ज होते हैं। एक पुराने संशोधन ने इसका
शीर्षक "खुले प्रश्न (अलग से दर्ज)" रखा था और कभी नहीं बताया कि वह "अलग
से" कहाँ है; कोई और बही ही नहीं थी। जो प्रश्न किसी फ़ैसले तक पहुँच जाता
है, वह नीचे की सारणी छोड़कर उस खंड में चला जाता है जिस पर उसका असर है।
जो प्रश्न ठोस प्रस्ताव बन जाता है उसे एक RFC मिलता है, और वे
[`rfcs/README.md`](rfcs/README.md) में सूचीबद्ध हैं, और प्रक्रिया
[`CONTRIBUTING.md`](CONTRIBUTING.md) में है।

<!-- u dcb4765e57ff | 70 70 13. Open questions | prose | prose -->
हर पंक्ति वह संस्करण लिए हुए है जिसमें उसे आख़िरी बार आँका गया, ताकि
पढ़ने वाला जीवित प्रश्न को छोड़ दिए गए प्रश्न से अलग पहचान सके। **कोई
पंक्ति कोई लक्ष्य संस्करण नहीं लिए हुए है**: तारीख़ वाला वादा जो अपनी
तारीख़ पार कर जाए, बिना तारीख़ वाले वादे से बुरा होता है -- और यही ग़लती
खंड 5 `payload_schema` के बारे में करता था।

<!-- u 7ba7f85b6358 | 70 70 13. Open questions | prose | prose -->
| प्रश्न | स्थिति | आख़िरी आँकलन | अभी कहाँ खड़ा है |
|----------|-------|---------------|-----------------|
| क्या `data-nac-role="navigation"` को कभी किसी टैब पर हल होना चाहिए? | **फ़ैसला: नहीं** | v2.5 | 2.2.0 में तय हुआ और तब से लागू है: `tab.` उपसर्ग वाला id जिसकी भूमिका `navigation` हो, `tab_id_manifest_role_drift` उठाता है, और `STRICT_VALIDATION` (2.3.0 से तयशुदा `true`) के साथ `NAC.register` फेंकता है। `tab_by_label` टैब सिर्फ़ `m.tabs[]` और `elements[role=='tab']` से हल करता है। `navigation` पहचान-बिंदु का क्षेत्र है, बदला जा सकने वाला पैनल कभी नहीं। खंड 1 और 10 देखें। |
| क्या `NAC.click()` को सापेक्ष id स्वीकार करने चाहिए (उदाहरण के लिए `'./save'`)? | **खुला, लागू नहीं** | v2.5 | हल करने वाला `data-nac-id` का पूरा मेल देखता है और प्लगिन से दायरा बाँधता है -- चालू प्लगिन, या `opts.plugin` वाला। वह बाँधना उस हालत को पहले से ढक लेता है जिसके लिए यह प्रश्न पूछा गया था (`NAC.click('save', {plugin:'invoice'})`), इसलिए सापेक्ष लिखावट का दबाव कम है और कुछ चल भी नहीं रहा। इसे तय करने का मतलब होगा खंड 2 में रास्तों का व्याकरण जोड़ना -- उसी खंड में जहाँ id को रनटाइम के लिए अपारदर्शी घोषित किया गया है। |
| क्या मैनिफ़ेस्टों को प्लगिनों के आर-पार विरासत / विस्तार का साथ देना चाहिए (एक आधार मैनिफ़ेस्ट जिसे कोई किरायेदार बढ़ाए)? | **खुला, अगली बड़ी छलाँग का उम्मीदवार** | v2.5 | लागू नहीं। **खंड 15 से न उलझाएँ**: वह "प्लगिन विस्तार का अनुबंध" v2.5 में आ गया और वह backend तक रास्ता दिखाने की व्यवस्था है (`registerPlugin` / `call` / `read` / `subscribe`), मैनिफ़ेस्ट की विरासत नहीं। यहाँ का प्रश्न यह है कि एक मैनिफ़ेस्ट दूसरे से निकले, जो खंड 2 के id की अनन्यता के नियमों को छूता है, और इसी वजह से यह बड़ी छलाँग तक रोका गया है। |
| क्या `payload_schema` का प्रवर्तन औपचारिक कर चालू किया जाना चाहिए? | **निर्णय: नहीं -- यह सूचनात्मक ही रहता है** | v2.7.0 | 2.7.0 में तय हुआ (D-15), तीन रिलीज़ खुला और बिना तारीख़ रहने के बाद। वज़न के क्रम में तीन कारण। (1) एजेंट यह नहीं बता सकता कि कौन-सा होस्ट जाँचता है और कौन-सा नहीं, इसलिए जिस स्कीमा को «कुछ» रनटाइम प्रवर्तित करते हैं वह उस स्कीमा से बुरा है जिसे कोई प्रवर्तित नहीं करता: दोनों हालात में एजेंट को भेजने से पहले स्वयं जाँचना ही है, और खंड 5 उसे यही पहले से कहता है। (2) प्रवर्तन चालू करने से मैदान में मौजूद हर मैनिफ़ेस्ट अपग्रेड पर अस्वीकृति का उम्मीदवार बन जाएगा: यह फ़ील्ड 2.3 से स्वीकार होता रहा और कभी जाँचा नहीं गया, इसलिए किसी का स्कीमा कभी सही होना ज़रूरी नहीं था। (3) व्याकरण JSON-Schema के आकार का उपसमुच्चय है ठीक इसलिए कि रनटाइम को वैलिडेटर साथ न ले जाना पड़े; उसे औपचारिक करना यही बात पलट देता है। जो होस्ट पेलोड जाँचना चाहता है वह अपने `nac:action:requested` श्रोता में करता है, जहाँ उसके पास वह ऐप्लिकेशन-संदर्भ भी है जो स्कीमा के पास नहीं है। |
| क्या `validate_global()` के निष्कर्षों को छपी सूची का कोड लिए होना चाहिए? | **फ़ैसला: हाँ, 2.5.0 में आया** | v2.5 | हर समूह की हर चीज़ `code` + `severity` लिए हुए है, इसलिए खंड 12 का वादा 4 अब ख़ाली समुच्चय के बजाय एक असली समुच्चय ढकता है। वे पाँच कोड `api/latest/findings.json` में `global_buckets` के नीचे छपे हैं, और जनक उन्हें हाथ से लिखने के बजाय एक ऐसे परीक्षण-नमूने से **पढ़ता** है जो हर समूह को उठाता है: पिछला संस्करण एक ऐसे समूह के लिए `code: null` लिखता था जो 2.5.0 से कोड रखता था, और दोनों दावे उसी फ़ाइल में छापता था। वह नमूना बनाना ही वह काम भी है जिसने ऑडिट N-33 पकड़ा: जाँचक मानक शक्ल में लिखे मैनिफ़ेस्ट को देख ही नहीं पाता था। 10.1 देखें। |

<!-- u 1ba12333695c | 71 71 13.5 Governance | heading | heading -->
## 13.5 संचालन

<!-- u 091136995f4a | 71 71 13.5 Governance | prose | prose -->
अभी NAC3 की देखरेख Yujin करता है। विशिष्टि, दस्तावेज़ और संदर्भ रनटाइम
सब Apache-2.0 के नीचे छपते हैं। (2.5 से पहले, दो भंडारों के ज़माने में,
रनटाइम पर MIT लिखा था; 2026-05-23 के समेकन में उसे NAC3 के सारे
उत्पादों पर Apache-2.0 के साथ एक कर दिया गया। `LICENSE` और
`runtime/LICENSE` देखें।) Yujin वादा करता है कि जब अपनाव इतना हो जाए कि
तटस्थ संचालन का औचित्य बने, तब NAC3 को किसी तटस्थ संस्था (W3C का
समुदाय समूह, Linux Foundation, या उसके बराबर कोई उद्योग-निकाय) को सौंप
देगा। तब तक विशिष्टि के बदलाव `CONTRIBUTING.md` में दर्ज RFC प्रक्रिया
का पालन करते हैं, और सार्वजनिक API या तार के स्वरूपों पर असर डालने वाले
किसी भी बदलाव के लिए कम से कम 14 दिन की सार्वजनिक टिप्पणी की अवधि होती
है।

<!-- u fd9fc738b52c | 71 71 13.5 Governance | prose | prose -->
अपनाने वालों के लिए: Apache-2.0 के नीचे एक जैसा लाइसेंस यह गारंटी देता
है कि Yujin की कंपनी की हालत कैसे भी बदले, विशिष्टि और रनटाइम बचे
रहेंगे। आप दोनों में से किसी को भी शाखा में ले सकते हैं, चला सकते हैं और
छाप सकते हैं -- आज भी, और हमारे न रहने के बाद भी। यह दस्तावेज़ उस वादे
को दर्ज करता है, ताकि उस बचे रहने तक का रास्ता कहा हुआ हो, मान लिया हुआ
नहीं।

<!-- u 4d62e1227df1 | 72 72 14. Reference implementation | heading | heading -->
## 14. संदर्भ कार्यान्वयन

<!-- u 52d4fad55b7e | 72 72 14. Reference implementation | prose | prose -->
मानक कार्यान्वयन वही संदर्भ रनटाइम है जो NPM पैकेज `@nac3/runtime` के
रूप में बाँटा जाता है। संस्करण का मानक स्रोत रनटाइम का अपना स्थिरांक
`NAC.version` है, जो `api/latest.json` पर डेटा के रूप में छपा है (खंड
9.1 देखें)। यह खंड जान-बूझकर कोई संस्करण संख्या दोबारा नहीं लिखता: यह
`2.5.0-alpha.5` तब भी लिए हुए था जब पैकेज आगे बढ़ चुका था, और यह उसी
क़िस्म की ख़ामी है जैसी वे पुराने उदाहरण थे जो खंड 5 और 9 से हटाए गए।
इसमें आता है:

<!-- u 65f8174ff33b | 72 72 14. Reference implementation | prose | prose -->
- `js/nac.js` -- मुख्य रनटाइम: खंड 5 की सार्वजनिक आज्ञार्थक +
  आत्म-निरीक्षण API (click/fill/select/tab,
  click_by_verb/tab_by_label, invoke/utter, edit_field,
  setCapabilities, syncPlugin, request_authority/confirm_action,
  registerPlugin/call/read/subscribe, narrate/context/tree,
  expect/diff, describe, validate_global, ...)। पैकेज के
  `main`/`module`/`browser` द्वार के रूप में छपा (`dist/nac.mjs`)।
- `js/nac-v2-extensions.js` -- ब्राउनफ़ील्ड + डेटा तालिका की इकाइयाँ, जो
  मुख्य भाग लद जाने के बाद उसी `window.NAC` पर जुड़ जाती हैं: दायरे का
  पेड़, autoRegister, क्षणिक पकड़, HMAC, isTrusted का प्रमाण, i18n की
  सूची (`t`/`locale`), और `registerDataTable` / `dt_*` वाला डेटा
  तालिका का पूरा कुटुंब (खंड 5.3)। `@nac3/runtime/extensions` के रूप
  में छपा (`dist/nac-v2-extensions.mjs`)। मुख्य रनटाइम `dt_*` सतह
  **नहीं** रखता; उसे पाने के लिए यह मॉड्यूल लादें।
- `js/nac-chat-client.js` -- एक संदर्भ चैट क्लाइंट जो आवाज़ + LLM +
  भेजने वाले को जोड़ता है। `@nac3/runtime/chat-client` के रूप में छपा।

<!-- u 3267a25cd9bb | 72 72 14. Reference implementation | prose | prose -->
पैकेज `nac3` और `nac` निष्पादनीय नामों से एक कमांड लाइन भी देता है
(`dist/cli.js`, खंड 10.2)।

<!-- u ada8333c036b | 72 72 14. Reference implementation | prose | prose -->
और कार्यान्वयन का स्वागत है (मूल स्वचालन चलाने वालों के लिए Python,
अंतःस्थापित एजेंटों के लिए Rust आदि)। अधिकार विशिष्टि का है, JS कोड का
नहीं।

<!-- u 7f5696ea67d1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | heading | heading -->
## 15. प्लगइन विस्तार अनुबंध -- canvas और API सतहें (v2.5, v2.6 और v2.7 में विस्तारित)

<!-- u 7d116da9b14a | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
खंड 1-14 यह मानकर चलते हैं कि एजेंट से जुड़ी सतह **DOM** है। हर पता
रखने वाले तत्व पर `data-nac-id` गुण होता है, हर क्रिया `el.click()` से
चलती है, स्थिति का हर पठन `el.getAttribute(...)` से आता है। यह उन ऐपों
के लिए चलता है जिनका ढाँचा **और** सामग्री दोनों DOM के नोडों में रहते
हैं।

<!-- u 0551bce3d392 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
यह उन ऐपों के लिए नहीं चलता जिनकी सतह का हिस्सा **canvas** है
(LibreOffice / Collabora Online, Figma, Excalidraw, Miro, कोई भी अपना
बनाया WebGL संपादक)। ढाँचा DOM ही रह सकता है (टूलबार, संवाद), पर आदेशों
को अक्सर ऐप के अपने सार्वजनिक API से गुज़रना पड़ता है (postMessage,
प्लगिन का SDK, स्क्रिप्ट का पुल), और स्थिति DOM से पढ़ी ही न जा सकती
हो, यह भी हो सकता है।

<!-- u 72264fb0f469 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.5 इकाइयों का एक छोटा समूह जोड़ता है जिससे कोई NAC3 प्लगिन ऐसी सतहों
तक अपना रास्ता दिखाने का अनुबंध ख़ुद घोषित कर सके। रनटाइम किसी भी ख़ास
ऐप से बेख़बर बना रहता है -- वह किसी ऐप से बात करना सिर्फ़ उस प्लगिन का
मैनिफ़ेस्ट पढ़कर सीखता है।

<!-- u a0c38306ba57 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.6 किसी एप्लिकेशन तक पहुँचने का कोई नया रास्ता नहीं जोड़ता: 15.4 के
बैकएंड पहले से ही मौजूद रास्तों को ढँक लेते हैं। यह जो जोड़ता है वह वह
आधा हिस्सा है जो एक प्लगइन को अपनी ही रिपॉज़िटरी में जीने के लिए चाहिए
था -- एक एजेंट उस प्लगइन को कैसे खोजे जिसे उसने खुद दर्ज नहीं किया
(15.10) और उसके क्रियापद क्या लेते हैं यह कैसे समझे (15.11), एक असली
घटना-स्रोत जो postMessage नहीं है (`emitter-listen`, 15.4), वे दो पहुँच
जो `sdk-call` में नहीं थीं (`window` के बाहर का एक API ऑब्जेक्ट, और
स्थानगत तर्क), एक ऐसे प्रेक्षक के लिए बंद-होकर-विफल होने का नियम जिसके
पास देखने को कुछ नहीं है, और प्लगइन की अपनी त्रुटियों के लिए घोषित एक
कोड-स्थान (15.9)। v2.5 के लिए लिखे गए किसी भी घोषणापत्र में कोई बदलाव
ज़रूरी नहीं है।

<!-- u eb9b5da3f8a1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.7 भी कोई प्रिमिटिव नहीं जोड़ती, और कोई मैनिफ़ेस्ट फ़ील्ड भी नहीं। वह जो
जोड़ती है वह 15.12 है: कौन-सी सतह तीन दरवाज़ों में से किस दरवाज़े से आती है,
और क्यों -- ताकि वर्चुअलाइज़्ड ग्रिड, नक़्शा, प्लेयर, एम्बेडेड PDF या 3D
दृश्य लेकर आने वाला अपनाने वाला अपना मामला चुप्पी से अनुमान लगाने के बजाय
नाम से पाए। v2.5 या v2.6 का मैनिफ़ेस्ट जो करता है, उसमें कुछ नहीं बदलता।

<!-- u 6d9a90384f28 | 74 74 15.1 Why a new primitive set | heading | heading -->
### 15.1 नई इकाइयों का समूह क्यों

<!-- u a7e9cf90c978 | 74 74 15.1 Why a new primitive set | prose | prose -->
सिर्फ़ DOM जानने वाला `NAC.click(id)` ये नहीं कर सकता:

<!-- u 38b34f7795c3 | 74 74 15.1 Why a new primitive set | prose | prose -->
- रेत-बक्से में बंद Collabora के iframe को `Send_UNO_Command` का
  postMessage भेजना।
- Figma के प्लगिन के रेत-बक्से के भीतर
  `figma.currentPage.selection = [...]` बुलाना।
- React की किसी ref पर `excalidrawAPI.setElements(...)` चलाना।
- यह पढ़ना कि Collabora के अभी के चयन पर मोटा अक्षर चालू है या नहीं
  (टूलबार उसे दिखाता है; canvas उसे छिपा लेता है)।

<!-- u 7495e48dfe8c | 74 74 15.1 Why a new primitive set | prose | prose -->
हल यह **नहीं** है कि `NAC.click` में backend ताड़ने के तुक्के जोड़ दिए
जाएँ। हल यह है कि एक स्पष्ट, निरपेक्ष क्रिया जोड़ी जाए जो प्लगिन का slug
और क्रिया का रास्ता लेती है, और प्लगिन के मैनिफ़ेस्ट को यह घोषित करने
दे कि उस क्रिया का रास्ता कैसे तय होता है।

<!-- u d450f22a1934 | 75 75 15.2 The primitives | heading | heading -->
### 15.2 आद्य क्रियाएँ

<!-- u 2eeaa810cab5 | 75 75 15.2 The primitives | prose | prose -->
- `registerPlugin(slug, manifest)` एक v2.5 प्लगिन पंजीकृत करता है। कोई
  एक `slug` DOM के मैनिफ़ेस्ट बही (खंड 5) और v2.5 के विस्तार बही, दोनों
  में आ सकता है; दोनों साथ रहते हैं। v2.5 के बुलावे सिर्फ़ v2.5 की बही
  से हल होते हैं।
- `call` किसी घोषित क्रिया को बुलाता है। रास्ता मैनिफ़ेस्ट चुनता है,
  एजेंट नहीं। backend ने जो लौटाया उसी से हल होता है (अक्सर
  `undefined` / `{ok: true}`); क्रिया अनजानी हो, backend विफल हो, या
  उत्तर की शक्ल अवैध हो, तो `NacError` से इनकार करता है।
- `read` किसी घोषित स्थिति का मान लौटाता है। रनटाइम उस स्थिति के
  सहारों की कड़ी को घोषित क्रम में चलता है और पहला हल होने वाला स्रोत
  लौटाता है; इनकार सिर्फ़ तब करता है जब कड़ी का हर स्रोत विफल हो जाए।
- `subscribe` किसी घोषित घटना पर एक श्रोता जोड़ता है। यह एक मूठ लौटाता
  है जिसे बुलाने वाला सफ़ाई के लिए `unsubscribe` को देता है। घटनाएँ ऊपर
  की किसी असली घटना-स्रोत पर टिकी हो सकती हैं, या बार-बार पूछकर /
  MutationObserver से गढ़ी जा सकती हैं -- कौन-सी, यह मैनिफ़ेस्ट घोषित
  करता है।

<!-- u 7772ddc10dc0 | 75 75 15.2 The primitives | prose | prose -->
- `plugins()` हर दर्ज किए गए v2.5 प्लगइन के लिए एक विवरणक लौटाता है, जो
  slug के क्रम में होते हैं; `describePlugin(slug)` उनमें से एक लौटाता
  है। दोनों केवल पढ़ने के लिए हैं: विवरणक एक प्रतिलिपि है, इसलिए बुलाने
  वाला उसके ज़रिए जीवित रजिस्ट्री तक नहीं पहुँच सकता (खंड 15.10)।
- `registerApiHandle(name, obj)` एक API ऑब्जेक्ट को एक नाम के नीचे
  प्रकाशित करता है जिसे कोई घोषणापत्र `handle` से संदर्भित कर सकता है।
  ऑब्जेक्ट स्वयं कभी घोषणापत्र में नहीं जाता -- घोषणापत्र शुद्ध JSON ही
  रहते हैं।

<!-- u 067147ad40b2 | 75 75 15.2 The primitives | prose -->
- `profile(slug)` बताता है कि कोई पंजीकृत प्लगइन दस्तावेज़ चाहता है या
  नहीं, और यह उसके बंधनों से नापा जाता है, उसकी घोषणा से नहीं
  (खंड 19.1)। `setEventSink(fn)` वह एक रास्ता बिठाता है जो DOM नहीं है,
  जिससे `nac:plugin:*` कुल वहाँ भी जीवित रहता है जहाँ कोई दस्तावेज़ नहीं
  है; `provenanceStatus()` बताता है कौन-कौन से रास्ते जीवित हैं और हर
  उस पंक्ति को गिनता है जो किसी तक नहीं पहुँची (खंड 19.4)। चारों
  समकालिक हैं: वे स्थानीय अवस्था पढ़ते-लिखते हैं और किसी सतह तक नहीं
  पहुँचते।

<!-- u 17248fa09724 | 75 75 15.2 The primitives | prose | prose -->
`call`, `read` और `subscribe` किसी सतह तक पहुँचते हैं और इसीलिए
अतुल्यकालिक हैं (वे एक Promise लौटाते हैं)। `unsubscribe`, `plugins`,
`describePlugin` और हैंडल की रजिस्ट्री केवल स्थानीय स्थिति को छूती हैं
और इसलिए तुल्यकालिक हैं; `unsubscribe` इसके अलावा वर्गसम भी है।

<!-- u 3a61a03890f1 | 76 76 15.3 Plugin manifest shape | heading | heading -->
### 15.3 प्लगिन मैनिफ़ेस्ट की शक्ल

<!-- u 5420f520d0d4 | 76 76 15.3 Plugin manifest shape | prose | prose -->
मैनिफ़ेस्ट शुद्ध JSON होते हैं (कोई JS कॉलबैक नहीं)। Forge, Sumi और आगे
का कोई भी औज़ार उन्हें डेटा के रूप में बनाता है; रनटाइम backend के नाम
एक तय शब्दावली से समझता है।

<!-- u c81d6471a0ab | 76 76 15.3 Plugin manifest shape | prose | prose -->
क्रियाओं और घटनाओं के पास **ठीक एक** जोड़ होता है। स्थिति के पास जोड़ों
का एक **क्रम वाला सरणी** होता है: रनटाइम कड़ी को क्रम से चलता है और
पहला सफलता से हल हुआ स्रोत लौटाता है।

<!-- u 1d9c40764bd2 | 76 76 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) भी वैकल्पिक है, और उसे घोषित करना खंड 19 के
प्रोफ़ाइल में घुसने का एकमात्र रास्ता है -- उसका अनुमान कभी नहीं लगाया
जाता। घोषित होने पर, पंजीकरण के समय हर बंधन प्रोफ़ाइल के सामने जाँचा
जाता है (19.1); अनुपस्थित होने पर मैनिफ़ेस्ट ठीक वैसा ही बरतता है जैसा
2.5 और 2.6 में बरतता था।

<!-- u 7144328b4a20 | 76 76 15.3 Plugin manifest shape | prose | prose -->
`v2.6` से चिह्नित हर क्षेत्र वैकल्पिक है: v2.5 के लिए लिखा गया
घोषणापत्र बिना किसी बदलाव के वैध बना रहता है। जो वैकल्पिक नहीं है वह यह
है कि घोषित होने पर वह सही रूप में हो -- एक `label` जो स्ट्रिंग नहीं
है, या `params` की एक ऐसी प्रविष्टि जिसका प्रकार ऊपर की शब्दावली में
नहीं है, दर्ज करते समय `invalid` के साथ अस्वीकार कर दी जाती है (खंड
15.11)।

<!-- u 673180462720 | 77 77 15.4 Backend vocabulary | heading | heading -->
### 15.4 backend की शब्दावली

<!-- u 0adb57d301bd | 77 77 15.4 Backend vocabulary | prose | prose -->
| क़िस्म | किसके लिए | आवश्यक खाने |
|------|----------|-----------------|
| `postmessage` | क्रिया: `postMessage` से किसी iframe को संदेश भेजना। | `target` (जिस iframe को भेजना है उसका CSS चयनक), `message` (MessageId स्ट्रिंग), `values` (तर्कों से भरा वस्तु-शब्दशः), `values_from_args` (वैकल्पिक, उन तर्क-कुंजियों का सरणी जो जैसी हैं वैसी आगे भेजी जाएँ) |
| `postmessage-listen` | घटना: `window.message` पर किसी ख़ास आने वाले `MessageId` को सुनना। | `source` (उद्गम छानने के लिए iframe का CSS चयनक; न दिया जाए तो कोई भी उद्गम स्वीकार), `message` (जिस MessageId से मेल करना है), `extract` (संदेश के डेटा पर निकालने वाला DSL) |
| `sdk-call` | क्रियापद या स्थिति: `window` पर, या किसी दर्ज किए गए API हैंडल पर उजागर किए गए JS फ़ंक्शन / गुण को बुलाना या पढ़ना (Figma का प्लगइन, Excalidraw का API, एक नक़्शे का उदाहरण)। | `path` (बिंदुओं वाला पथ, जैसे `figma.currentPage.selection`), `mode` (`assign` पथ को तर्कों के मान पर सेट करता है, `invoke` उसे फ़ंक्शन की तरह बुलाता है, `read` उस पथ पर मौजूद मान लौटाता है), और v2.6 से: `handle` (वैकल्पिक -- `NAC.registerApiHandle` से दर्ज किए गए ऑब्जेक्ट का नाम; `path` वैश्विक ऑब्जेक्ट के बजाय उसी ऑब्जेक्ट पर चला जाता है, और इसी तरह वह API पकड़ी जाती है जो कभी `window` पर नहीं उतरती), `args_order` (वैकल्पिक -- तर्कों के नामों की एक सरणी जो स्थानगत तर्कों की सूची को अक्षरशः लिखती है, ताकि `map.setView(center, zoom)` जैसा हस्ताक्षर व्यक्त किया जा सके; इसके बिना तर्कों का ऑब्जेक्ट एक ही तर्क के रूप में जाता है, जो v2.5 का हर घोषणापत्र करता है) |
| `script-bridge` | क्रिया या स्थिति: किसी ऐप का स्क्रिप्ट पुल बुलाना (Collabora का `CallPythonScript`, LibreOffice का UNO पुल, Google Apps Script)। | `bridge` (backend का अपना पहचानक, जैसे `collabora.python`), `script` (स्क्रिप्ट का पहचानक), `function` (चलाने वाले फलन का नाम), `args` (बुलावे के तर्कों से भरा वस्तु-शब्दशः), `response_match` (स्थिति के लिए: जिस उत्तर के MessageId की राह देखनी है), `timeout_ms` (वैकल्पिक, तयशुदा 5000) |
| `dom-mirror` | स्थिति: किसी DOM तत्व से पढ़ना जिसका गुण / वर्ग / पाठ canvas के भीतर की किसी स्थिति का आईना है (उदाहरण के लिए टूलबार का वह बटन जो अभी के चयन पर उसकी सज्जा चालू होने पर उजला पड़ता है)। | `selector` (पूछने वाला CSS चयनक), `extract` (निकालने वाला DSL, 15.5 देखें) |
| `same-origin-window` | स्थिति: iframe एक ही उद्गम का हो तो `iframe.contentWindow.<path>` से पढ़ना। रनटाइम भिन्न उद्गम ताड़ लेता है और अगले सहारे पर उतर जाता है। | `target` (iframe का CSS चयनक), `path` (`contentWindow` के भीतर बिंदुओं वाला रास्ता) |
| `synthetic-mutation` | घटना: एक या अधिक स्थिति-स्रोतों पर DOM के परिवर्तनों को देखकर और देखा गया मान बदलने पर फिर से उत्सर्जित करके एक घटना गढ़ना। | `observe` (देखने के लिए स्थिति-पथों की सरणी; रनटाइम हर एक पर `read` बुलाता है और परिवर्तनों के बीच उनकी तुलना करता है), `throttle_ms` (वैकल्पिक, डिफ़ॉल्ट 100), `root` (वैकल्पिक, v2.6 -- दर्पण नोड्स के बजाय देखे जाने वाले किसी कंटेनर का CSS चयनक; नीचे बंद-होकर-विफल होने का नियम देखें) |
| `synthetic-poll` | घटना: स्थिति-स्रोतों से बार-बार पूछकर एक घटना गढ़ना। | `observe` (स्थिति-रास्तों का सरणी), `interval_ms` (तयशुदा 250) |
| `emitter-listen` | घटना (v2.6): एक असली घटना-स्रोत को सुनना जो postMessage नहीं है -- किसी लाइब्रेरी द्वारा उजागर किया गया JS घटना-उत्सर्जक (`map.on('moveend')`, `video.addEventListener('timeupdate')`, pdf.js का `pagechanging`, किसी वाक्-पहचानकर्ता का `onresult`)। | `event` (आवश्यक -- लाइब्रेरी की अपनी घटना का नाम), `handle` (वैकल्पिक -- जिस पर सुनना है वह दर्ज किया गया API हैंडल), `path` (वैकल्पिक -- उत्सर्जक तक बिंदुओं वाला पथ; हैंडल घोषित हो तो उसके सापेक्ष, अन्यथा वैश्विक ऑब्जेक्ट के सापेक्ष हल किया जाता है; इसे छोड़ने का अर्थ है कि हैंडल स्वयं ही उत्सर्जक है), `method` / `off_method` (वैकल्पिक -- सदस्यता लेने / छोड़ने की विधियों के नाम; छोड़ देने पर रनटाइम `on`/`off`, `addEventListener`/`removeEventListener` या `addListener`/`removeListener` को इसी क्रम में पहचानता है), `extract` (लाइब्रेरी जो भार श्रोता को सौंपती है उस पर वैकल्पिक निष्कर्षण DSL), `observe` (स्थिति-पथों की वैकल्पिक सरणी: कच्चे भार के बजाय रनटाइम घटना के समय उन स्थितियों को फिर से पढ़ता है और कॉलबैक को वही झलक मिलती है -- किसी सतत सतह के लिए यही उपयोगी रूप है, जहाँ घटना कहती है "यह हिला" और स्थिति कहती है किस ओर) |

<!-- u c1e508051c97 | 77 77 15.4 Backend vocabulary | prose | prose -->
हर backend को रनटाइम में एक अपने-आप-में-पूरे भेजने वाले के रूप में लागू
करना आवश्यक है (`dispatch(binding, args, context) -> Promise<value>`)।
विशिष्टि में किसी नई क़िस्म का backend जोड़ने पर विशिष्टि का संस्करण
बढ़ाना पड़ता है; जो रनटाइम अनजाने backend को नज़रअंदाज़ करते हैं, उनके
लिए उन्हें घोषित करने वाले मैनिफ़ेस्टों को ठुकराना आवश्यक है (चुपचाप
छोड़ देना मना है)।
`emitter-listen` ही वह कारण है कि यह दस्तावेज़ 2.6 है, 2.5.3 नहीं।

<!-- u 2e84755a3d23 | 77 77 15.4 Backend vocabulary | prose | prose -->
**ऐसे प्रेक्षक के लिए बंद-होकर-विफल होने का नियम जिसके पास देखने को कुछ नहीं है (v2.6)।**
`synthetic-mutation` हर देखे जाने वाले स्थिति-पथ को उस DOM तत्व तक हल
करता है जिसे उसका प्राथमिक `dom-mirror` बंधन चुनता है। जब कोई चयनक
किसी भी तत्व से मेल नहीं खाता, तब `subscribe` को `backend_target_missing`
के साथ अस्वीकार करना ही होगा, और जो स्थिति-पथ और चयनक हल नहीं हुए उनका
नाम लेना होगा। उसे हैंडल नहीं लौटाना चाहिए: जो सदस्यता कुछ भी नहीं
देखती वह सफलता के साथ हल होती है और फिर कभी नहीं चलती, और यही वह मौन
क्षति है जिसे हटाने के लिए यह प्रोटोकॉल मौजूद है -- और 2.5.2 तक संदर्भ
रनटाइम यही करता था।

<!-- u dd34fa1bbdf2 | 77 77 15.4 Backend vocabulary | prose | prose -->
जिस घोषणापत्र का देखा जाने वाला नोड वाजिब तौर पर आता-जाता है -- किसी
आभासी तालिका की वह पंक्ति, जो केवल तब तक रहती है जब तक वह दृश्य के
भीतर खिसकी हुई हो -- वह `root` घोषित करता है: एक ऐसा कंटेनर जो उस नोड
से ज़्यादा जीता है। तब रनटाइम उस कंटेनर को `subtree: true` के साथ देखता
है और हर परिवर्तन पर चयनकों को फिर से हल करता है, इसलिए जो सदस्यता नोड
की अनुपस्थिति में ली गई थी वह नोड के जुड़ते ही चल पड़ती है। इसी कारण से
`root` स्वयं भी हल होना चाहिए। जब कोई सदस्यता कुछ भी पढ़े जाने योग्य न
होने की स्थिति में शुरू होती है और देखी जाने वाली स्थिति बाद में पढ़ी
जाने योग्य हो जाती है, तो वह संक्रमण स्वयं एक उत्सर्जन है: अज्ञात से
ज्ञात तक की वह चाल ही वह बदलाव है जिसका बुलाने वाला इंतज़ार कर रहा है।
जब तक कोई देखी जाने वाली स्थिति पढ़ी नहीं जा सकती तब तक कोई घटना
उत्सर्जित नहीं होती, इसलिए जिस घोषणापत्र के लिए अनुपस्थिति अर्थपूर्ण है
वह उसे आँकड़े के रूप में घोषित करता है -- एक `present` निष्कर्षक, या
श्रृंखला में एक वैकल्पिक बंधन।

<!-- u 269f89fd3507 | 78 78 15.5 Extractor mini-DSL | heading | heading -->
### 15.5 निकालने वाला छोटा DSL

<!-- u d4919abaffe4 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
स्थिति के backend और `postmessage-listen` वाले घटना-backend को अक्सर
किसी बड़ी वस्तु से एक खाना चुनकर निकालना होता है। रनटाइम एक बहुत छोटा
घोषणात्मक DSL साथ लाता है, ताकि मैनिफ़ेस्ट सिर्फ़ JSON बने रहें:

<!-- u edfb3ecdcba7 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
| लिखावट | अर्थ | इनपुट का उदाहरण -> आउटपुट |
|--------|---------|-------------------------|
| `field.path.to.value` | बिंदुओं वाले रास्ते पर चलना। | `{a:{b:1}}` के साथ `a.b` -> `1` |
| `attribute:NAME` | सिर्फ़ DOM: `el.getAttribute(NAME)` पढ़ना। | `<i data-x="hi">` के साथ `attribute:data-x` -> `'hi'` |
| `text` | सिर्फ़ DOM: `el.textContent` पढ़ना। | `<span>hi</span>` के साथ `text` -> `'hi'` |
| `classList.contains:CLASS` | सिर्फ़ DOM: `el.classList.contains(CLASS)` -> बूलियन। | `<button class="active">` के साथ `classList.contains:active` -> `true` |
| `value` | सिर्फ़ DOM: `el.value` पढ़ना। | `<input value="x">` के साथ `value` -> `'x'` |
| `present` | सिर्फ़ DOM: चयनक ने कोई तत्व हल किया तो `true`, वरना `false` लौटाता है। | चयनक मेल खा गया -> `true` |

<!-- u c21d2cceb93f | 78 78 15.5 Extractor mini-DSL | prose | prose -->
v2.5 में जोड़-तोड़ का साथ नहीं है; निकालने वाला ठीक ऊपर की किसी एक
पंक्ति जैसा ही होता है। जिस मैनिफ़ेस्ट को जटिल बदलाव चाहिए वह उसके बजाय
एक `script-bridge` घोषित करता है।

<!-- u 8eaa22faba63 | 79 79 15.6 Fallback chain semantics for `state` | heading | heading -->
### 15.6 `state` के सहारों की कड़ी का अर्थ

<!-- u c1e30df97123 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
`state[path]` जोड़ों का एक सरणी है। `NAC.read(plugin, path)` उस सरणी को
क्रम से चलता है। हर जोड़ के लिए:

<!-- u 9b9d10966d70 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
1. रनटाइम उस backend के भेजने वाले को बुलाता है।
2. भेजने वाला किसी मान से हल हो (`false`, `0` और ख़ाली स्ट्रिंग भी, पर
   `undefined` **नहीं**), तो `read` वही मान लौटाता है।
3. भेजने वाला इनकार करे, या `undefined` से हल हो, तो रनटाइम सरणी के
   अगले जोड़ पर बढ़ जाता है।
4. किसी भी जोड़ ने मान न दिया, तो `read`
   `NacError('state_unreadable', ...)` से इनकार करता है, जिसका
   `err.attempts: [...]` हर कोशिश किए गए backend के लिए एक प्रविष्टि
   लाता है, `{backend, reason}` के साथ।

<!-- u 68f0476ca245 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
तर्क: यह कड़ी मैनिफ़ेस्ट लिखने वाले की पसंद का क्रम दर्ज करती है। सबसे
तेज़, सबसे सस्ता, सबसे ताज़ा स्रोत पहले घोषित होता है; सहारे शालीनता से
उतरते जाते हैं। रनटाइम कभी चुपचाप किसी घटिया स्रोत को पहले नहीं चुनता।

<!-- u ffedb5b06a01 | 80 80 15.7 Provenance for synthetic actions | heading | heading -->
### 15.7 गढ़ी गई क्रियाओं का उद्गम

<!-- u bc6190f2e478 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
`NAC.call` का हर भेजना, backend के लौटने के बाद `document` पर एक
`nac:plugin:invoked` घटना भेजता है। detail का भार:

<!-- u b527bd4cadd8 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
`nac:plugin:read` (किसी `read` के बाद) और `nac:plugin:event` (गढ़ी गई
घटना का दोबारा भेजना) के लिए वही शक्ल है। `source` तयशुदा रूप से
`'agent'` होता है; जो मेज़बान रनटाइम को उपयोगकर्ता के सामने वाले
इंटरफ़ेस में लपेटते हैं वे उसे पहले से मौजूद
`NAC.set_source(...)` की व्यवस्था से बदल सकते हैं (खंड 7)।

<!-- u 07f550e23dcf | 81 81 15.8 Worked example -- Collabora Writer | heading | heading -->
### 15.8 पूरा चलाया उदाहरण -- Collabora Writer

<!-- u cae1093b9441 | 81 81 15.8 Worked example -- Collabora Writer | prose | prose -->
एजेंट `NAC.call('collabora.writer', 'uno.Bold')` बुलाता है; रनटाइम
`postmessage` backend से रास्ता तय करता है और iframe को
`Send_UNO_Command` भेजता है। असर हुआ या नहीं, यह पक्का करने के लिए
(खंड 17 देखें) एजेंट
`await NAC.read('collabora.writer', 'selection.isBold')` बुलाता है;
रनटाइम पहले टूलबार का आईना आज़माता है (तेज़, मुफ़्त), और आईना न मिले तो
Python के स्क्रिप्ट पुल पर उतर जाता है। एजेंट कभी नहीं जानता और उसे कभी
फ़र्क़ नहीं पड़ता कि जवाब किस स्रोत ने दिया।

<!-- u 35fc88c5f8c4 | 82 82 15.9 Errors | heading | heading -->
### 15.9 त्रुटियाँ

<!-- u 5eda63397d51 | 82 82 15.9 Errors | prose | prose -->
`NAC.call` / `read` / `subscribe` एक `NacError` से इनकार करते हैं
जिसका `code` इनमें से एक होता है:

<!-- u 4e985b2669c3 | 82 82 15.9 Errors | prose -->
- `plugin_not_registered` -- उस slug का कोई v2.5 मैनिफ़ेस्ट नहीं है।
- `verb_not_declared` -- क्रिया का रास्ता मैनिफ़ेस्ट में नहीं है।
- `state_not_declared` -- स्थिति का रास्ता मैनिफ़ेस्ट में नहीं है।
- `event_not_declared` -- घटना का रास्ता मैनिफ़ेस्ट में नहीं है।
- `backend_unknown` -- मैनिफ़ेस्ट ऐसा backend घोषित करता है जिसे
  रनटाइम लागू नहीं करता। मैनिफ़ेस्ट को पंजीकरण के समय ही ठुकराना
  आवश्यक है; यह त्रुटि सिर्फ़ तब सामने आती है जब कोई रनटाइम आगे का कोई
  मैनिफ़ेस्ट स्वरूप स्वीकार कर ले और फिर उसे भेज न पाए।
- `backend_target_missing` -- backend का लक्ष्य (iframe, JS का रास्ता,
  DOM का चयनक) मिल ही नहीं रहा।
- `cross_origin_blocked` -- भिन्न उद्गम वाले iframe पर
  `same-origin-window` की कोशिश की गई।
- `state_unreadable` -- स्थिति की कड़ी का हर जोड़ विफल हो गया; 15.6
  देखें।
- `timeout` -- बैकएंड ने अपने घोषित `timeout_ms` के भीतर उत्तर नहीं
  दिया। डिफ़ॉल्ट **क्रियाओं के लिए 5000 और स्थिति-पठन के लिए 5000** है,
  और कोई बाइंडिंग `timeout_ms` से अपना मान तय करती है। 2.6 तक यह
  पंक्ति «स्थिति-पठन के लिए 1000» प्रकाशित करती थी, जिसे किसी रिलीज़ ने
  कभी लागू नहीं किया: टाइमआउट दे सकने वाला एकमात्र बैकएंड
  (`script-bridge`) `binding.timeout_ms || 5000` पढ़ता है और कभी नहीं
  देखता कि किसने पुकारा। पाठ सुधारा जा रहा
  है, कोड नहीं (D-16): पठन का डिफ़ॉल्ट 1000 कर देने से, 1.4 s में उत्तर
  देने वाला बैकएंड अपग्रेड मात्र से टाइमआउट देने लगेगा, जबकि अपनाने वाले
  के कोड में कुछ नहीं बदला; और घोषित से धीमे विफल होने वाला पठन विलंब
  चुकाता है, जहाँ उलटी दिशा शुद्धता चुकाती है।
- `invalid` -- तर्क की शक्ल ग़लत है (अवैध slug, पंजीकरण के समय बिगड़ी
  शक्ल का मैनिफ़ेस्ट आदि)।
- `no_document` (v2.7) -- जो बैकएंड अपनी सतह तक दस्तावेज़ के रास्ते
  पहुँचता है, उसे वहाँ भेजा गया जहाँ दस्तावेज़ ही नहीं है: न पन्ना, न
  iframe, न सुलझाने को कोई चयनक। इसे 15.4 के वे छह बैकएंड उठाते हैं
  जिन्हें DOM चाहिए, और -- इस अनुबंध के बाहर -- खंड 1 से 14 के DOM
  मूलतत्व भी, जो 2.6 तक एक कच्चा `ReferenceError` निकल जाने देते थे।
  19.3 देखें।
- `provenance_unobservable` (v2.7) -- `headless: true` घोषित करने वाले
  प्लगइन तक वहाँ पहुँचा गया जहाँ उसकी `nac:plugin:*` पंक्ति कहीं नहीं
  पहुँच सकती: न दस्तावेज़ है और न घटनाओं का पात्र। असर से पहले मना किया
  जाता है, क्योंकि जिस काम की जाँच कोई न कर सके वही वह चुपचाप का
  नुक़सान है जिसे हटाने के लिए यह प्रोटोकॉल है। 19.4 देखें।

<!-- u 70f6361618ed | 82 82 15.9 Errors | prose -->
**प्लगइन का कोड-स्थान (v2.6)।** ऊपर के बारह कोड ही अनुबंध की पूरी शब्दावली
हैं, और वे जानबूझकर मार्ग-निर्धारण के बारे में हैं: वे कहते हैं कि
प्रोटोकॉल वहाँ पहुँच नहीं सका, कभी यह नहीं कि एप्लिकेशन ने मना क्यों
किया। जिस प्लगइन को अपना कोड चाहिए -- `row_not_materialized` को "वह
पंक्ति है ही नहीं" से अलग पहचाने जाने योग्य बनाने के लिए, एक बंद किया
गया दस्तावेज़, एक निर्यात जो अब भी बन रहा है -- वह उसे सुरक्षित उपसर्ग
`plugin.` के नीचे उठाता है:

<!-- u e55e6c0fb293 | 82 82 15.9 Errors | prose -->
`NAC.call` और `NAC.subscribe` ऐसे कोड को ज्यों का त्यों `err.code` पर
सामने रखते हैं। जो कोड न तो उन बारह में से है और न ही `plugin.` उपसर्ग के
नीचे है, उसे `invalid` मानकर ठुकरा दिया जाता है, और ठुकराई गई स्ट्रिंग
`err.offending_code` पर सुरक्षित रहती है: बिना घोषणा के भी चल पड़ा कोई
कोड ही वह तरीका है जिससे कोई शब्दावली शब्दावली नहीं रह जाती। उपसर्ग
सुरक्षित है -- अनुबंध के वे कोड उसे कभी नहीं लेंगे, इसलिए किसी
प्लगइन का कोड भविष्य के किसी कोड से कभी नहीं टकरा सकता।

<!-- u 15fbbc821ab2 | 83 83 15.10 Discovery of the registry (v2.6) | heading | heading -->
### 15.10 रजिस्ट्री की खोज (v2.6)

<!-- u a097aa2c62cf | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
खंड 15.2 से 15.9 तक सभी यह माँगते हैं कि बुलाने वाला slug और पथ पहले से
जानता हो। 2.5.2 तक यही एकमात्र दरवाज़ा था: रजिस्ट्री को ठीक तीन फ़ंक्शन
ही पढ़ सकते थे (`call`, `read`, `subscribe`), इसलिए जिस एजेंट ने प्लगइन
खुद दर्ज नहीं किया था उसे यह जानने का कोई रास्ता नहीं था कि वह मौजूद भी
है। वह DOM का घोषणापत्र पढ़ता (खंड 5), खोल ढूँढ़ लेता, और canvas की सतह
अदृश्य रह जाती। जो सतह DOM घोषित ही नहीं करती -- केवल आवाज़ वाला एक
प्लगइन -- उसके लिए तो ढूँढ़ने को कुछ भी नहीं था।

<!-- u 09e09762d2d1 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
नियम:

<!-- u 63aa5ffa5e9c | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
1. दोनों तुल्यकालिक हैं। वे एक स्थानीय ऑब्जेक्ट पढ़ते हैं; किसी सतह पर
   कुछ भी नहीं भेजा जाता, इसलिए यह जानने के लिए कि वहाँ क्या है, किसी
   एजेंट को आने-जाने की प्रतीक्षा करने का कोई कारण नहीं है।
2. विवरणक एक **प्रतिलिपि** है। बुलाने वाला उसके ज़रिए जीवित रजिस्ट्री तक
   पहुँचकर किसी दूसरे प्लगइन का मार्ग-निर्धारण नहीं बदल सकना चाहिए।
3. क्रियापद, स्थिति-पथ और घटनाएँ पथ के क्रम में लौटती हैं, इसलिए एक ही
   रजिस्ट्री के दो पाठ बाइट-दर-बाइट तुलनीय होते हैं।
4. बिना घोषित किया हुआ `label` / `hint` / `params` `null` के रूप में
   पढ़ा जाता है, कभी गायब कुंजी के रूप में नहीं: पढ़ने वाले को
   "अनुपस्थित" और "अघोषित" में फ़र्क़ नहीं करना पड़ता।
5. किसी अदर्ज slug पर `describePlugin` `plugin_not_registered` के साथ
   अस्वीकार करता है (खंड 15.9)।

<!-- u b5e736795954 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
खोज जानबूझकर उसी का पाठ है जो घोषणापत्र घोषित करता है, सतह की टोह नहीं।
वह किसी एजेंट को बताती है कि क्या मौजूद है और उसे कैसे पुकारना है; सतह
आज जवाब देती है या नहीं, इसके लिए `call` और `read` हैं।

<!-- u b84b352e07b2 | 84 84 15.11 Self-description (v2.6) | heading | heading -->
### 15.11 आत्म-विवरण (v2.6)

<!-- u 0a930197c2e8 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
इस प्रोटोकॉल का DOM वाला आधा हिस्सा v1 से ही एक मानवीय नाम और प्रकारों
वाली क्षेत्रों की सूची लिए हुए है (`data-nac-label`, `data-nac-hint`,
प्रकार सहित `fields[]`, खंड 6)। प्लगइन वाले आधे हिस्से के पास इनमें से
कुछ नहीं था: घोषणापत्र यह बताता था कि क्रियापद कहाँ भेजा जाता है, और यह
कुछ नहीं कि उसे कहते क्या हैं या वह लेता क्या है। किसी सतत सतह पर जो
चीज़ चलाई जा सकती है वह तर्क ही है -- एक निर्देशांक और एक आवर्धन, समय
रेखा पर एक क्षण, एक पृष्ठ और एक फ़ॉर्म क्षेत्र, तीन आयामों में एक मुद्रा
-- और कुछ भी उसका रूप, उसकी इकाई या उसका परिसर घोषित नहीं करता था।
आवाज़ चलाने वाला तो उस क्रियापद का नाम भी ऊँची आवाज़ में नहीं ले सकता
था।

<!-- u 522e41246c77 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
`label`, `hint`, `params` (क्रियापद), और `label` / `hint` / `unit`
(स्थिति तथा घटनाएँ) इसे पूरा करते हैं। सब वैकल्पिक; सब 15.10 के ज़रिए
वापस पढ़े जा सकते हैं।

<!-- u 2f2e60b59631 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
1. घोषित किया गया `label`, `hint` या `unit` एक ग़ैर-ख़ाली स्ट्रिंग होना
   ही चाहिए; वरना घोषणापत्र दर्ज करते समय `invalid` के साथ अस्वीकार कर
   दिया जाता है।
2. `params` एक सरणी होनी ही चाहिए। हर प्रविष्टि में एक `name` होना ही
   चाहिए (उस क्रियापद के भीतर अद्वितीय) और
   `string | number | boolean | object | array` में से एक `type`।
   `required`, `unit`, `min`, `max`, `enum`, `label` और `hint`
   वैकल्पिक हैं, और मौजूद होने पर उनके प्रकार की जाँच होती है। इसके
   अलावा कुछ भी `invalid` है।
3. किसी स्थिति-पथ का नाम वही है जो उसकी श्रृंखला सबसे पहले घोषित करती
   है। एक स्थिति-पथ स्रोतों की क्रमित सूची वाला एक ही मान है (खंड
   15.6), इसलिए उसे एक ही बार नाम मिलता है, उसी स्रोत से जो उसे नाम
   देता है।
4. `params` उस `args` ऑब्जेक्ट का रूप घोषित करता है जो `NAC.call` को
   मिलता है। रनटाइम तर्कों की जाँच उसके विरुद्ध नहीं करता: यह घोषणा
   इसलिए है कि एक एजेंट कोई बुलावा जोड़ सके और आवाज़ चलाने वाला उसे बोल
   सके; जिस सतह को अपने तर्कों पर पाबंदी चाहिए वह उन्हें वहीं लागू करती
   है जहाँ वे उतरते हैं।
5. इनमें से कुछ भी रनटाइम अनुवाद नहीं करता। नाम एप्लिकेशन की अपनी भाषा
   में लिखा जाता है; जो मेज़बान दूसरी भाषा बोलता है वह अपनी परत पर
   स्थानीयकरण करता है (खंड 4.3)।

<!-- u a52fa1c39c18 | 85 85 15.12 Which surface enters by which door (v2.7) | heading | heading -->
### 15.12 कौन-सी सतह किस दरवाज़े से आती है (v2.7)

<!-- u 58d2df275836 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
खंड 15.1 से 15.11 बताते हैं कि एक प्लगइन किसी सतह तक "कैसे" पहुँचता है।
उन्होंने यह कभी नहीं बताया कि अपनाने वाला "कौन-सी" सतहें लेकर आएगा, इसलिए
वर्चुअलाइज़्ड ग्रिड, नक़्शा, वीडियो प्लेयर, एम्बेडेड PDF या WebXR दृश्य लेकर
आने वाले मूल्यांकनकर्ता को अपना मामला दोनों सूचियों में से किसी में नहीं
मिलता -- न उसमें जो प्रोटोकॉल ढकता है, न उसमें जो वह दायरे से बाहर घोषित
करता है -- और उसे अनुमान लगाना पड़ता था। प्रोटोकॉल के पक्ष में अनुमान लगाना
महँगी दिशा है: वह प्रवास के बाद पता चलता है, पहले नहीं।

<!-- u 89fb80dcb7f5 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
यह खंड वही उत्तर है, एक-एक सतह के लिए। यह कोई प्रिमिटिव, कोई बैकएंड और कोई
मैनिफ़ेस्ट फ़ील्ड नहीं जोड़ता: v2.5 या v2.6 के विरुद्ध लिखे मैनिफ़ेस्ट को
किसी बदलाव की ज़रूरत नहीं। यह जो जोड़ता है वह हर सतह के लिए एक दरवाज़ा है,
और उसका कारण।

<!-- u bc236975a142 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
दरवाज़े तीन हैं और केवल तीन:

<!-- u aa7f88b00c42 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
- **DOM** (खंड 1-14)। जिस पर कार्य होता है वह एक नोड है; नाम दस्तावेज़ से
  पूछकर हल होता है।
- **यह विस्तार अनुबंध** (खंड 15)। जिस पर कार्य होता है वह नोड नहीं है, या
  क्रिया क्लिक नहीं है। एक प्लगइन रूटिंग घोषित करता है और रनटाइम एप्लिकेशन
  के प्रति निरपेक्ष रहता है।
- **दायरे से बाहर**, घोषित। उस सतह को प्रकाशित सीमा के रूप में नाम दिया जाता
  है और प्रोटोकॉल घटिया ढंग से चलने के बजाय इनकार करता है। एक घोषित सीमा उस
  प्रोटोकॉल का गुण है जिसका पूरा दावा यही है कि वह चुपचाप नुक़सान नहीं
  करता।

<!-- u 9ed5cfbcc3dc | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
| सतह | दरवाज़ा | कहाँ |
|---|---|---|
| वर्चुअलाइज़्ड संग्रह (react-window, TanStack Virtual, ag-grid) | विस्तार अनुबंध | 15.12.1 |
| मैप कैनवास (Leaflet, Mapbox GL, Google Maps) | विस्तार अनुबंध | 15.12.3 |
| स्क्रिप्ट से पहुँचने योग्य प्लेयर (Video.js, Plyr, YouTube का iframe API, नग्न `<video>` या `<audio>`) | विस्तार अनुबंध | 15.12.4 |
| ब्राउज़र की अपनी कंट्रोल बार | दायरे से बाहर | 15.12.4 |
| DOM पर बने व्यूअर में एम्बेडेड PDF (pdf.js और उसके जैसे) | विस्तार अनुबंध | 15.12.5 |
| ब्राउज़र के अंतर्निर्मित व्यूअर में एम्बेडेड PDF | दायरे से बाहर | 15.12.5 |
| XR और 3D दृश्य (WebXR, Three.js, Babylon, Unity WebGL) | दायरे से बाहर | 15.12.6 |
| बिना दस्तावेज़ केवल आवाज़ वाली सतहें (एक वेब IVR, बिना स्क्रीन का एक सहायक, एक आवाज़ उपकरण) | विस्तार अनुबंध, खंड 19 के बिना स्क्रीन के प्रोफ़ाइल में -- और 11.1 का मध्यस्थ | 15.12.7 |

<!-- u 8870dba27490 | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
आख़िरी पंक्ति वही है जिसे यह तालिका छपते समय भर नहीं पाई थी, और उसने
अपना अलग निर्णय क्यों लिया, यह 15.12.7 में लिखा है: वह कभी
मार्ग-निर्धारण का सवाल नहीं था।

<!-- u 1b08735f2960 | 86 86 15.12.1 Virtualised collections | heading | heading -->
#### 15.12.1 वर्चुअलाइज़्ड संग्रह

<!-- u 89a7be5cbf1b | 86 86 15.12.1 Virtualised collections | prose | prose -->
व्यावसायिक सॉफ़्टवेयर में सबसे आम सतह, और वही जगह जहाँ यह प्रोटोकॉल अपने ही
दुश्मन जैसा लगने लगता है: पहली बीस पंक्तियाँ उत्तर देती हैं, 4000वीं नहीं,
क्योंकि वर्चुअलाइज़र ने उसे कभी माउंट ही नहीं किया। ऐसा नाम जो तब तक चलता है
जब तक उपयोगकर्ता स्क्रॉल न करे, ठीक वही चुपचाप होने वाला नुक़सान है जिसे
मिटाने के लिए NAC3 मौजूद है।

<!-- u 381211d999de | 86 86 15.12.1 Virtualised collections | prose | prose -->
कठिन हिस्सा रूटिंग नहीं है -- वर्चुअलाइज़र के पास एक API होता है और
`sdk-call` उस तक पहुँचता है। कठिन हिस्सा यह है कि वर्चुअलाइज़्ड संग्रह में
पहचान नोड से अधिक जीती है, जबकि खंड 7 नाम दस्तावेज़ से पूछकर हल करता है।
नियम:

<!-- u a108628cc0c1 | 86 86 15.12.1 Virtualised collections | prose | prose -->
1. किसी पंक्ति का नाम डेटा में उसकी कुंजी से निकलता है -- एक प्राथमिक कुंजी,
   एक स्थिर क्रमांक -- और स्क्रीन पर उसकी जगह से कभी नहीं। जिस नाम का अर्थ
   "तीसरी दिखती पंक्ति" है वह पता-योग्य नहीं है: स्क्रॉल के बाद वह दूसरी
   पंक्ति की ओर इशारा करता है।
2. DOM के प्रिमिटिव (खंड 5) का अर्थ ठीक वही रहता है। पंक्ति अनमाउंट होने पर
   `NAC.find` कुछ हल नहीं करता और `NAC.click` बंद होकर विफल होता है। यह सही
   है, और कोई रनटाइम खुद स्क्रॉल करके इसे नहीं टालना चाहिए: किसी खोज को पूरा
   करने के लिए उपयोगकर्ता का दृश्य-क्षेत्र हिलाना ऐसा दुष्प्रभाव है जो किसी
   ने नहीं माँगा।
3. जो पंक्ति डेटा में है और DOM में नहीं, उस तक पहुँचना एक प्लगइन कॉल है, और
   प्लगइन को इन दो विफलताओं को अपने दो कोड से अलग करना चाहिए (15.9):
   - `plugin.row_not_materialized` -- पंक्ति संग्रह में मौजूद है और माउंट
     नहीं है। साकार करने के बाद दोबारा कोशिश की जा सकती है।
   - `plugin.row_not_found` -- ऐसी कोई पंक्ति नहीं है। दोबारा कोशिश कभी काम
     नहीं करेगी।
   दोनों के लिए एक ही कोड वही दोष है जिसे यह नियम मना करता है: एक ही कोड से
   एजेंट "स्क्रॉल करो और फिर कोशिश करो" और "रुक जाओ" में फ़र्क़ नहीं कर
   सकता।
4. साकार करना प्लगइन का एक घोषित क्रिया-पद है और उसका मालिक अपनाने वाला है,
   क्योंकि कौन-सा कंटेनर स्क्रॉल होता है और कौन-सा API पंक्ति को भीतर लाता
   है, यह केवल अपनाने वाला जानता है। वह क्रिया-पद वर्गसम होना चाहिए: जो
   पंक्ति पहले से स्क्रीन पर है उसे माँगना सफल होता है और कुछ नहीं हिलाता।
5. जो पंक्ति माउंट नहीं है, उसके दायरे की सदस्यता एक घोषित चुनाव है, कभी
   दुर्घटना नहीं। `root` के बिना घोषित होने पर उसे `backend_target_missing`
   के साथ अस्वीकार करना चाहिए (15.4): जो हैंडल कभी चलता ही नहीं वह सफलता का
   रूप धरे एक चुपचाप विफलता है। `root` के साथ घोषित होने पर -- एक कंटेनर जो
   पंक्ति से अधिक जीता है -- वह स्वीकार होती है और पंक्ति माउंट होने पर चलती
   है, और यही वह रूप है जो एक वर्चुअलाइज़्ड संग्रह को प्रकाशित करना चाहिए।
6. पंक्ति स्क्रीन पर रहते हुए लिया गया नाम, उसके अनमाउंट होने के बाद प्रयोग
   करने पर (2) और (3) के कहे अनुसार व्यवहार करता है: नाम वैध रहता है, नोड
   नहीं, और उत्तर बताता है कि दोनों में से क्या हुआ।

<!-- u e76018f0da87 | 86 86 15.12.1 Virtualised collections | prose | prose -->
संदर्भ प्लगइन और रसीद: `demos/v27-virtual-grid/`, हाथ से लिखे वर्चुअलाइज़र पर
10,000 पंक्तियाँ, जिसे `scripts/run-demo-v27-virtual-grid.mjs` चलाता है।

<!-- u df82cffa9cd1 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | heading | heading -->
#### 15.12.2 स्थान, क्षण और क्षेत्र तर्क हैं, नाम नहीं

<!-- u e7815238fc61 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
तालिका की तीन सतहें -- नक़्शे, प्लेयरों की समय-रेखाएँ और 3D दृश्य -- एक
समस्या साझा करती हैं जिसका उन तक पहुँचने के तरीक़े से कोई लेना-देना नहीं:
उपयोगकर्ता जिस पर कार्य करना चाहता है वह एक सतत स्थान का एक बिंदु है।
"बर्लिन को केंद्र में लाओ।" "चौथे मिनट पर जाओ।" "इस त्रिज्या के भीतर सब कुछ
चुनो।" कोई नाम यह नहीं कह सकता, और ऐसे बिंदु अनंत हैं, इसलिए नामों की कोई भी
पंजी उन्हें गिना नहीं सकती।

<!-- u 5d0b538d5da4 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
NAC3 कोई सतत पता-प्रणाली नहीं जोड़ता। यह एक निर्णय है, चूक नहीं। शब्दावली वही
है जो 15.11 पहले से प्रकाशित करता है:

<!-- u 6728245d35db | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
- नाम तत्व को दिया जाता है: नक़्शा, प्लेयर, दृश्य। एक id।
- स्थान एक घोषित क्रिया-पद का तर्क है -- टाइप के साथ, और उसकी इकाई तथा सीमा
  `params` में (15.11)। `view.set` डिग्री लेता है; `media.seek` सेकंड लेता
  है; त्रिज्या मीटर लेती है।
- एजेंट उस घोषणा से कॉल बनाता है और उसे इकाई का अनुमान कभी नहीं लगाना पड़ता,
  और `unit` के होने का पूरा कारण यही है।

<!-- u e5aba4edecf5 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
**ऐसे मान पर प्रभाव की पुष्टि करना जो हिलता रहता है।** खंड 6 और 18 किसी
क्रिया की पुष्टि एक अलग-थलग परिवर्तन देखकर करते हैं। एक सतत मान उसे हरा देता
है: जब तक एक पठन लौटता है, मान हिल चुका होता है, इसलिए नमूने के मान पर
समानता पुष्टि नहीं है -- वह एक दौड़ है जिसे प्रोटोकॉल प्रति सेकंड साठ
फ़्रेम पर हार जाएगा। अनुबंध:

<!-- u 717a747f285a | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
1. यदि सतह अपनी ठहराव की घटना देती है -- `moveend`, `seeked`, `ratechange`
   -- तो प्लगइन को उसे घोषित करना चाहिए (`emitter-listen`, 15.4) और वही
   घटना पुष्टि है। यही पसंदीदा रूप है, क्योंकि सतह स्वयं बताती है कि वह कब
   हिलना बंद कर चुकी है।
2. यदि वह कोई घटना नहीं देती, तो प्लगइन के क्रिया-पद को समानता की जाँच पर
   हल नहीं होना चाहिए। वह तब हल होता है जब उसका बैकएंड माँगे गए मान को उस
   सहनशीलता के भीतर देख लेता है जो प्लगइन की अपनी है और जिसे वह अपने
   दस्तावेज़ में घोषित करता है -- एक छलाँग एक फ़्रेम के भीतर पुष्ट होती है,
   माइक्रोसेकंड तक नहीं। सहनशीलता प्लगइन की है, रनटाइम की कभी नहीं: रनटाइम
   यह नहीं जान सकता कि जिस सतह के बारे में वह कुछ नहीं जानता, उस पर "काफ़ी
   पास" का अर्थ क्या है।
3. एजेंट को किसी सतत स्थिति को दो बार पढ़कर अंतर से प्रभाव का अनुमान नहीं
   लगाना चाहिए। उसे कोई और चीज़ हिला सकती थी: उपयोगकर्ता, कोई एनिमेशन, या
   मीडिया की घड़ी।

<!-- u 3317dea36491 | 88 88 15.12.3 Map canvases | heading | heading -->
#### 15.12.3 मैप कैनवास

<!-- u f38573b32e79 | 88 88 15.12.3 Map canvases | prose | prose -->
असली नक़्शा मिला-जुला होता है, और कैनवास की प्रकाशित सीमा ऐसी पढ़ी जाती है
जैसे वह न हो। नियंत्रण -- ज़ूम के बटन, लेयर बदलने वाला, खोज का डिब्बा --
सामान्य DOM हैं और खंड 1-14 उन्हें ढकते हैं। टाइलें हमेशा छवियाँ होती हैं।
मार्कर Leaflet में DOM हैं और Mapbox GL या deck.gl में पिक्सेल। इसलिए
"नक़्शा कैनवास है, अतः बाहर है" दोनों दिशाओं में ग़लत है, और Leaflet का वह
अपनाने वाला जिसने सीमा पढ़कर यह निकाला कि उसका नक़्शा पूरी तरह ढका हुआ है,
उसके पास भी ग़लत उत्तर था।

<!-- u 7aefc4f180fe | 88 88 15.12.3 Map canvases | prose | prose -->
दरवाज़ा: नियंत्रण DOM से, बाक़ी सब इस अनुबंध से। दृश्य ऐसे क्रिया-पद से तय
होता है जिसके `params` डिग्री और एक ज़ूम स्तर घोषित करते हैं (15.11), वापस
एक स्थिति-पथ से पढ़ा जाता है, और लाइब्रेरी के अपने `moveend` से पुष्ट होता
है (15.12.2 नियम 1)। पिक्सेल कभी नहीं पढ़े जाते, और कैनवास में बना मार्कर
तभी पहुँच में है जब लाइब्रेरी उसे अपने API में नाम दे सके -- और यह घोषणा
प्लगइन को करनी है, कोई वादा नहीं जो यह प्रोटोकॉल उसके लिए करे।

<!-- u 251be4a9c6e3 | 88 88 15.12.3 Map canvases | prose | prose -->
संदर्भ प्लगइन और रसीद: Leaflet 1.9.4 के विरुद्ध `demos/v26-leaflet-plugin/`,
जिसे `scripts/run-demo-v26-leaflet-plugin.mjs` चलाता है -- एक लाइब्रेरी जिस पर
इस परियोजना का नियंत्रण नहीं है और जिसे अनुबंध न बैठने पर बदला नहीं जा सकता।

<!-- u 40540a64315a | 89 89 15.12.4 Media players | heading | heading -->
#### 15.12.4 मीडिया प्लेयर

<!-- u f717ea5d46ff | 89 89 15.12.4 Media players | prose | prose -->
प्लेयर में जिस पर कार्य होता है वह आधा बटन है और आधा एक क्षण। जब प्लेयर अपने
बटन खुद बनाता है तो वे DOM हैं; क्षण 15.12.2 है। दो मामले हैं, और उनके बीच
की रेखा वहाँ नहीं है जहाँ अपनाने वाला उसकी अपेक्षा करता है:

<!-- u 170d72d15e50 | 89 89 15.12.4 Media players | prose | prose -->
- **स्क्रिप्ट से पहुँचने योग्य प्लेयर** -- Video.js, Plyr, YouTube का
  iframe API, या एक नग्न `<video>` / `<audio>` तत्व -- इस अनुबंध से आता है।
  मीडिया तत्व स्वयं एक API है: `currentTime`, `playbackRate` और
  `textTracks` स्क्रिप्ट से चलाए जा सकते हैं, इसलिए जिस प्लेयर के नियंत्रण
  ब्राउज़र के हैं, वह भी अपने तत्व के ज़रिए चलाया जा सकता है।
- **ब्राउज़र की अपनी कंट्रोल बार** -- जो `<video controls>` बनाता है -- दायरे
  से बाहर है, उसी कारण से जिस कारण एक बंद शैडो रूट बाहर है: उसे उपयोगकर्ता
  एजेंट बनाता है, दस्तावेज़ नहीं। वह कोई नोड नहीं देती, कोई विशेषता नहीं रख
  सकती, और NAC3 पिक्सेल नहीं पढ़ता। जो एजेंट मूल बार का ठहराव बटन माँगता है
  उसे वह नहीं मिलता। उसे तत्व पर `media.pause` मिलता है, जो उसी प्रभाव तक
  पहुँचने का वह रास्ता है जो मौजूद है।

<!-- u 7116480ea294 | 89 89 15.12.4 Media players | prose | prose -->
क्रिया-पद अपनी इकाइयाँ घोषित करते हैं: छलाँग सेकंड लेती है, गति एक गुणक लेती
है, उपशीर्षक की पटरी एक BCP 47 भाषा टैग लेती है। पुष्टि तत्व की अपनी घटनाओं
का उपयोग करती है -- `seeked`, `ratechange`, `cuechange` -- 15.12.2 नियम 1 के
अनुसार; जो प्लेयर कोई घटना नहीं देता वह नियम 2 पर गिरता है।

<!-- u 2965b9078c8a | 89 89 15.12.4 Media players | prose | prose -->
संदर्भ प्लगइन और रसीद: `demos/v27-media-player/`, जिसे
`scripts/run-demo-v27-media-player.mjs` चलाता है।

<!-- u 34d6c2201305 | 90 90 15.12.5 Embedded PDF | heading | heading -->
#### 15.12.5 एम्बेडेड PDF

<!-- u e5a271c2c169 | 90 90 15.12.5 Embedded PDF | prose | prose -->
तालिका की एकमात्र सतह जिसका ईमानदार उत्तर व्यूअर पर निर्भर करता है, प्रोटोकॉल
पर नहीं; इसलिए उसे एक फ़ैसले के बजाय उत्तर के दोनों आधे हिस्से मिलते हैं।

<!-- u 245dd2830a58 | 90 90 15.12.5 Embedded PDF | prose | prose -->
- **ब्राउज़र का अंतर्निर्मित व्यूअर** -- जो एक नग्न `<embed>`, या किसी `.pdf`
  की ओर इशारा करने वाला `<iframe>` देता है -- दायरे से बाहर है। वह उपयोगकर्ता
  एजेंट की भीतरी सतह है: कोई नोड नहीं, कोई विशेषता नहीं, कुछ भी नहीं जिसे
  दस्तावेज़ चिह्नित कर सके, और उसे पढ़ने का अर्थ पिक्सेल पढ़ना होगा। जो एजेंट
  उस व्यूअर का "पृष्ठ 7" माँगता है उसे अनुमान नहीं, इनकार मिलता है।
- **DOM पर बना व्यूअर** -- pdf.js और उसके जैसे -- इस अनुबंध से आता है। 15.12.2
  के अनुसार पृष्ठ एक इकाई (`page`) वाला तर्क है, नाम नहीं; टेक्स्ट परत असली
  DOM है; AcroForm के क्षेत्र दस्तावेज़ में रहते हैं, पृष्ठ में नहीं, इसलिए
  वे केवल व्यूअर के API से पहुँच में हैं और प्लगइन उन्हें एक-एक करके घोषित
  करता है या बिलकुल नहीं करता।

<!-- u 442b8bbef951 | 90 90 15.12.5 Embedded PDF | prose | prose -->
दोनों में से कोई आधा हिस्सा OCR, पृष्ठ-सज्जा का अनुमान या पिक्सेल पढ़ने का
वादा नहीं करता। जो PDF काग़ज़ का स्कैन है उसमें पहुँचने लायक़ कोई पाठ ही नहीं
होता, और इस प्रोटोकॉल का कोई दरवाज़ा इसे नहीं बदलता।

<!-- u c74611798cf7 | 91 91 15.12.6 XR and 3D scenes | heading | heading -->
#### 15.12.6 XR और 3D दृश्य

<!-- u f088bbd44442 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
दायरे से बाहर, अपने ही नाम से, और कैनवास के किसी विशेष मामले के रूप में नहीं
-- कारण अलग है और अपनाने वाला असली कारण जानने का हक़दार है। WebXR का दृश्य
WebGL से बनता है, इसलिए कैनवास की सीमा संयोग से उसे समेट लेती है, पर उसे
अगम्य बनाने वाले पिक्सेल नहीं हैं:

<!-- u c83f58d03992 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
1. पता-योग्य इकाई तीन आयामों में मुद्रा और दिशा रखने वाली एक इकाई है, जिसे
   दूसरी इकाइयाँ ढक लेती हैं। कोई नाम उसे नहीं ढूँढ़ता, और 15.12.2 घोषित करता
   है कि यह प्रोटोकॉल सतत स्थान को पता नहीं देता।
2. क्लिक नहीं होता। चयन दृष्टि, पकड़ या नियंत्रक से होता है, और उसकी अवधि
   होती है।
3. दृश्य प्रति सेकंड 72 से 90 फ़्रेम पर बनता है और कोई अलग-थलग घटना नहीं
   कहती कि कोई क्रिया हुई, इसलिए खंड 18 की प्रभाव-पहचान के पास टिकने की कोई
   जगह नहीं है।

<!-- u 85ed56cedc5a | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
और ऐसा कोई DOM जैसा मानक भी नहीं है जिसकी ओर रूट किया जाए: Three.js,
Babylon, A-Frame और Unity WebGL हर एक अलग दृश्य-वृक्ष देते हैं, और उनमें से
कोई भी दस्तावेज़ नहीं है।

<!-- u e908f4c118df | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
कोई अपनाने वाला असली मामला लाए, तो दरवाज़ा किसी एक इंजन के दृश्य-वृक्ष के
विरुद्ध यही अनुबंध होगा -- A-Frame, जिसकी इकाइयाँ तत्व हैं, वही यथार्थ लक्ष्य
है -- और वह भविष्य का निर्णय है, यहाँ किया गया वादा नहीं। सबसे आम सतह
(15.12.1) से पहले सबसे दुर्लभ सतह पर प्रोटोकॉल का बजट ख़र्च करना ग़लत क्रम
होगा।

<!-- u 7e4772ec0fe0 | 92 92 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 केवल आवाज़ वाली सतहें, जहाँ कोई दस्तावेज़ ही नहीं

<!-- u 046b8111eb32 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
केवल आवाज़ वाली सतह में चिह्नित करने को कुछ नहीं होता: एक वेब IVR, किसी
उपकरण में जड़ा हुआ सहायक, कोई पन्ना खोले बिना चलने वाला आवाज़-धावक। 2.7
तक यह प्रोटोकॉल आवाज़ से बोला जाता था, पर किसी दस्तावेज़ के ऊपर -- आवाज़
प्रवेश का रास्ता थी और सतह तब भी पन्ना ही था।

<!-- u eac9131cfcfc | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
यही वह एक पंक्ति थी जिसे 15.12 की तालिका छपते समय भर नहीं पाई, और इसकी
वजह यह नहीं थी कि मार्ग-निर्धारण कठिन था। वह पूछती है कि अकेला
मैनिफ़ेस्ट किसी ऐप्लिकेशन को चलाने के लिए काफ़ी है या नहीं, और दोनों
संभावित उत्तर NAC3 की दो परिभाषाएँ हैं जो एक साथ सच नहीं हो सकतीं:
दस्तावेज़ों के लिए एक मार्कअप परत, या क्षमताओं पर एक अनुबंध जिसका सबसे
आम अवतार एक दस्तावेज़ है। मालिक के निर्णय D-26 (2026-11-25) ने दूसरी को
चुना और कहा कि दोनों दरवाज़े बनाए जाएँ।

<!-- u 73024f87fc27 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
इसलिए यह सतह एक ही समय दो दरवाज़ों से आती है, जो तालिका की कोई और
पंक्ति नहीं करती:

<!-- u 20bb2b419dae | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **ऐप्लिकेशन की तरफ़** इस विस्तार अनुबंध से आती है, खंड 19 के **बिना
  स्क्रीन के प्रोफ़ाइल** में। मैनिफ़ेस्ट ही सतह है; हर बंधन उस तक बिना
  दस्तावेज़ पहुँचता है; और जो उद्गम पहले वहाँ खो जाता था जहाँ कोई
  दस्तावेज़ नहीं था, वह अब एक ऐसे रास्ते से चलता है जो DOM नहीं है।
- **एजेंट की तरफ़** खंड 11.1 के **मध्यस्थ** से आती है। क्षमताओं का
  स्नैपशॉट पन्ना नहीं बल्कि मैनिफ़ेस्ट होता है, और प्रेषक वहाँ `call`
  पुकारता है जहाँ कोई पन्ना `click` पुकारता।

<!-- u 342643dd45a4 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
यह जो अंदर नहीं लाता, वह है बोली ख़ुद। पहचानने वाला और संश्लेषक इस
विशिष्टि के बाहर हैं (खंड 11) और वहीं रहते हैं: जो प्रोटोकॉल लिप्यंतरण
का वादा करता, वह उसका वादा करता जो वह लागू नहीं करता, और 15.12 ठीक इसी
को रोकने के लिए है।

<!-- u 30aae91278ec | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
संदर्भ प्लगइन और रसीद: `demos/v27-headless-voice/`, जिसे
`scripts/run-demo-v27-headless-voice.mjs` चलाता है -- न ब्राउज़र, न
नेटवर्क, न माइक्रोफ़ोन, क्योंकि स्क्रीन की अनुपस्थिति ही वह सतह है
जिसकी परीक्षा हो रही है।

<!-- u f92a4c02f492 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | heading | heading -->
## 16. पेड़ में चलना (v2.5 -- 2.5.0-alpha.5 में आया / RFC V25-02)

<!-- u 7a50acadcc20 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
उन सहायक प्रवाहों और आवाज़ चलाने वालों के लिए आदेशों में सीढ़ी-दर-सीढ़ी
चलने की इकाइयाँ, जिन्हें बताना होता है कि अभी के ध्यान-बिंदु से वे क्या
कर सकते हैं।

<!-- u 726350183f41 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**API की सतह:**

<!-- u c57b2345c081 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  `document.activeElement` से शुरू होकर, `data-nac-id` रखने वाले पूर्वज
  तत्वों से ऊपर चढ़ता है और प्लगिन की जड़ पर रुक जाता है। प्लगिन के
  भीतर किसी के पास ध्यान न हो तो ख़ाली रास्ता लौटाता है। हर कड़ी का
  `label` `narrate` से आता है (खंड 17)।

<!-- u 9345bb2ecfe1 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  `rootId` (न दिया जाए तो प्लगिन की जड़) के **तुरंत अगले** पता रखने
  वाले बच्चे गिनाता है। "तुरंत अगले" का मतलब है कि शुरू के बिंदु और उस
  बच्चे के बीच `data-nac-id` रखने वाला कोई और तत्व नहीं है। हर
  प्रविष्टि के लिए:
  - `label` `narrate` से हल किया गया
  - `opens` मौजूद होने पर `data-nac-opens` गुण का आईना
  - `leaf` `data-nac-leaf` मौजूद होने पर `true`

<!-- u b19ace6221f6 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**लिखने वालों के लिए गुण:**

<!-- u 8c4475faabe9 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `data-nac-opens="<target-nac-id>"`: घोषित करता है कि यह नोड उस तत्व
  को खोलता / उसमें उतरता है जिसे लक्ष्य id बताता है। इससे एजेंट नाम
  अंदाज़े से लगाए बिना चलने की कड़ी के पीछे जा सकते हैं।
- `data-nac-leaf`: स्पष्ट अंतिम निशान; आगे के एजेंट जान जाते हैं कि अब
  और नीचे उतरना मुमकिन नहीं।

<!-- u 6a2e330ae9a8 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**त्रुटियाँ:** अनजाने rootId पर `tree` `[]` लौटाता है (चुपचाप ख़ाली,
त्रुटि नहीं)। अनजाने प्लगिनों पर `context` हमेशा
`{ breadcrumb: [] }` लौटाता है।

<!-- u 7a9670811789 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | heading | heading -->
## 17. सहायक लेबल (v2.5 -- 2.5.0-alpha.5 में आया / RFC V25-03)

<!-- u e6e2f1eecf4e | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
इंसान के पढ़ने लायक़ लेबलों का मानक हल। एक ही फलन -- स्क्रीन रीडरों,
बोली-संश्लेषण, आवाज़ के प्रवाहों, ऑडिट के लॉगों और मोबाइल की सहायक
सतहों के लिए।

<!-- u 2ee6d3c1ba46 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  प्लगिन या nac_id न मिले तो `null` लौटाता है। वरना इस कड़े प्राथमिकता
  क्रम वाला लेबल:

<!-- u d1332c239eaf | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  1. **`aria-label`** -- सुगम्यता पहले; जब तक वह सिर्फ़ ख़ाली जगह न
     हो, उसे माना जाता है।
  2. **दिखने वाला पाठ** -- उस तत्व का `textContent`, पर `data-nac-id`
     रखने वाले भीतरी उप-पेड़ों को छोड़कर (उनका अपना narrate हल होता है;
     उन्हें इसलिए छोड़ा जाता है कि बोला गया उत्पादन अपने दायरे में रहे)।
  3. **`data-nac-label`** -- लिखने वाले का स्पष्ट अधिलेखन; तब काम का
     जब दिखने वाले पाठ में चिह्नों की आकृतियाँ या i18n की कुंजियाँ हों।
  4. **आख़िरी सहारे के तौर पर `nac_id`** -- सबसे बुरी हालत; यह बताता
     है कि "कोई लेबल लिखा ही नहीं गया"।

<!-- u ca12e3704975 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  किसी भी सतह पर सिर्फ़ ख़ाली जगह वाले मान अगली सतह पर उतर जाते हैं।

<!-- u 05527df57e48 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
**जाँच:** `validate_global()` उन क्रम-जैसी शक्ल वाले nac_id के लिए
(`btn-1`, `btn-2`, ...) जिनमें ऊपर की सतहों का कोई भी लेबल न हो,
`plugin_instance_violations` समूह में चेतावनियाँ दे सकता है।

<!-- u 8352032c85cd | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | heading | heading -->
## 18. असर की पहचान (v2.5 -- 2.5.0-alpha.5 में आया / RFC V25-04)

<!-- u 229a636ff25c | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
यह "चुप नुक़सान" की खाई भरता है: एजेंट किसी क्रिया का असर पक्का करता
है, सिर्फ़ यह नहीं कि आदेश भेजा गया था। दोनों इकाइयाँ `NAC.read()` के
साथ जुड़ती हैं, इसलिए V25-01 का कोई भी backend चलता है (postmessage,
sdk-call, dom-mirror, ...)।

<!-- u fbede61e05ec | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  यह `NAC.read(plugin, statePath)` से बार-बार पूछता रहता है, जब तक
  तुलना करने वाला सही न कहे या मियाद पूरी न हो जाए। हल हुए मान से हल
  होता है; मियाद पर `NacError('timeout', ...)` से इनकार करता है।

<!-- u 2f8b051e6a19 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  पूछते रहने के दौरान पढ़ने की विफलताएँ मियाद तक दोबारा आज़माई जाती हैं
  ("अभी दिखाई नहीं दे रहा" मानकर, कड़ी त्रुटि मानकर नहीं)।

<!-- u 31222acebd2a | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  विकल्प:
  - `timeout_ms` (तयशुदा `5000`)
  - `poll_ms` (तयशुदा `100`)
  - `comparator` (तयशुदा `(cur, want) => cur === want`)
    यह `(current, expected)` लेता है और बूलियन लौटाता है।

<!-- u bfe42d1abbb0 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  यह स्थिति पढ़ता है, `actionFn()` की राह देखता है, फिर स्थिति दोबारा
  पढ़ता है। दोनों झलकें और एक बूलियन `changed` लौटाता है, जो
  JSON-stringify की तुलना से निकाला जाता है (इसलिए `undefined` बनाम
  किसी मान को भी बदला हुआ गिना जाता है)। पढ़ने की विफलताएँ
  `undefined` में सिमट जाती हैं।

<!-- u 261f5079717f | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
**जोड़ने के बारे में टिप्पणी:** `diff` सिर्फ़ शुरू और अंत की झलक पकड़ता
है; क्रिया के भीतर की बीच की स्थितियाँ वह **नहीं** देखता। अगर आपकी
चिंता यह है कि "स्थिति किसी समय किसी ख़ास मान से गुज़रती है", तो
`expect` का उपयोग करें।

<!-- u 88a0b938d8fe | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | heading -->
## 19. बिना स्क्रीन का प्रोफ़ाइल -- मैनिफ़ेस्ट ही सतह (v2.7)

<!-- u 928d9c18c8e6 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
खंड 1 से 14 नोड को पता देते हैं। खंड 15 उस सतह को पता देता है जहाँ कोई
नोड नहीं पहुँच सकता। दोनों में से कोई यह नहीं कहता कि जब दस्तावेज़ ही
बिलकुल न हो तो क्या होता है, और 15.12.7 उस हालत को यहाँ भेजता है।

<!-- u b153ee5f21b3 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
यह खंड न कोई मूलतत्व जोड़ता है न कोई बैकएंड। यह जो कहता है वह यह है कि
विस्तार अनुबंध पहले से ही क्षमताओं का एक इंटरफ़ेस है: वह प्लगइन, जिसके
सारे बंधन बिना दस्तावेज़ अपनी सतह तक पहुँचते हैं, बिना दस्तावेज़ चलाया
जा सकता है, और `plugins()` तथा `describePlugin()` ही समाधान की सतह हैं,
क्योंकि वे मैनिफ़ेस्ट पढ़ते हैं और पन्ना कभी नहीं। जो कमी थी वह
मार्ग-निर्धारण नहीं थी। वह थी घोषणा, इनकार, और एक चीज़ जो सचमुच नहीं थी
-- उद्गम का एक रास्ता जो DOM न हो।

<!-- u fbfc9a592553 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
**यह प्रोटोकॉल के बारे में क्या तय करता है** -- क्योंकि दोनों कथन एक
साथ सच नहीं हो सकते: NAC3 क्षमताओं पर एक अनुबंध है। दस्तावेज़ उसका सबसे
आम अवतार है, वही जिसके लिए 15 से पहले के सारे खंड लिखे गए हैं, और वही
जिसकी तरफ़ कोई अपनाने वाला पन्ना होने पर अब भी जाए -- पर वह परिभाषा
नहीं है। नाम उसी के सामने सुलझता है जो अनुबंध कहता है: जहाँ दस्तावेज़ है
वहाँ एक नोड; जहाँ नहीं है वहाँ क्रिया, अवस्था या घटना का एक घोषित
रास्ता।

<!-- u a674c817692d | 97 97 19.1 The profile is declared, and the predicate is mechanical | heading -->
### 19.1 प्रोफ़ाइल घोषित होता है, और कसौटी यांत्रिक है

<!-- u 469670229052 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
कोई मैनिफ़ेस्ट उसे घोषित करके प्रोफ़ाइल में घुसता है:

<!-- u b882bf1557cc | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
15.4 के नौ बैकएंडों में से तीन बिना दस्तावेज़ अपनी सतह तक पहुँचते हैं
और छह नहीं। यह हर एक के काम का गुण है, कोई नीति नहीं:

<!-- u ec9fd021b8d2 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
| बैकएंड | प्रोफ़ाइल में? | क्यों |
|---|---|---|
| `sdk-call` | हाँ | किसी पंजीकृत API हैंडल पर, या वैश्विक वस्तु पर, बिंदुओं वाला एक रास्ता चलता है |
| `emitter-listen` | हाँ | लाइब्रेरी के अपने उत्सर्जक की सदस्यता लेता है |
| `synthetic-poll` | विरासत में लेता है | जिन अवस्था-रास्तों को देखता है उन्हें फिर पढ़ता है; DOM से मुक्त ठीक तब जब वे सब हों |
| `postmessage` | नहीं | किसी CSS चयनक से मिले iframe के `contentWindow` को संदेश भेजता है |
| `postmessage-listen` | नहीं | उसी iframe के हिसाब से `window.message` छानता है |
| `script-bridge` | नहीं | किसी CSS चयनक से मिले iframe के `contentWindow` को संदेश भेजता है |
| `dom-mirror` | नहीं | किसी CSS चयनक से मिले DOM तत्व को पढ़ता है |
| `same-origin-window` | नहीं | किसी iframe के `contentWindow` के अंदर पढ़ता है |
| `synthetic-mutation` | नहीं | `MutationObserver` से DOM के बदलाव देखता है |

<!-- u 5b35c540a85e | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
नियम:

<!-- u 8a1e772fc399 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
1. **प्रोफ़ाइल का अनुमान कभी नहीं लगाया जाता।** `headless` न हो तो वह
   बाहर है, और 2.7 से पहले लिखा हर मैनिफ़ेस्ट ऐसा ही है। घोषित होने पर
   वह बूलियन होना चाहिए: स्ट्रिंग `"true"` एक टाइपिंग की चूक है जो
   प्लगइन को चुपचाप उस प्रोफ़ाइल के बाहर छोड़ देती जिसमें वह घुसना चाहता
   था, इसलिए उसे ठुकराया जाता है, बदला नहीं जाता।
2. **घोषित मैनिफ़ेस्ट पंजीकरण के समय जाँचा जाता है।** जब किसी बंधन को
   दस्तावेज़ चाहिए, `registerPlugin` को `invalid` के साथ ठुकराना चाहिए,
   और दोषी बंधनों का नाम लेना चाहिए -- संदर्भ रनटाइम पूरी सूची
   `err.dom_required` पर भी लौटाता है। अपनाने वाले को यह बात मेज़ पर पता
   चलती है, बिना स्क्रीन वाले उपकरण पर नहीं।
3. **अवस्था की कड़ी पूरी जाँची जाती है, उसकी पहली कड़ी पर नहीं।** वह
   श्रृंखला जिसका सहारा `dom-mirror` है, ब्राउज़र में चलती है और उसके
   बिना कुछ भी नहीं करती। प्रोफ़ाइल के बाहर वह एक जायज़ सहारा-श्रृंखला
   है (15.6); अंदर, वह घोषणा की ग़लती है।
4. **`synthetic-poll` यह सवाल विरासत में लेता है** उन सब अवस्था-रास्तों
   से जिन्हें वह देखता है, और जिस देखे जाने वाले रास्ते को मैनिफ़ेस्ट
   घोषित नहीं करता वह ख़ुद ठुकराया जाता है: किसी अघोषित अवस्था पर की गई
   गश्त सुलझ जाती है और फिर कभी नहीं चलती, और यही वह विफलता का रूप है
   जिसे 15.4 पहले से ठुकराता है।
5. **`profile(slug)` किसी भी पंजीकृत प्लगइन के लिए उत्तर देता है**,
   घोषित हो या न हो, और दोनों सवालों को अलग करता है:
   `declared_headless` वह है जो मैनिफ़ेस्ट ने दावा किया;
   `headless` वह है जो उसके बंधन नापते हैं। ये तब अलग होते हैं जब कोई
   मैनिफ़ेस्ट बिना पन्ने चलता तो है पर उसने यह कभी कहा नहीं, और यह बात
   किसी एजेंट के लिए जानने लायक है।
6. **वर्णक उसे साथ ले जाता है।** `plugins()` और `describePlugin()`
   `headless` को सामने रखते हैं, इसलिए जिस एजेंट ने प्लगइन खोज लिया है
   उसे यह जानने के लिए दूसरी कॉल नहीं करनी पड़ती कि उसे पन्ना चाहिए या
   नहीं।

<!-- u ec19aff6b030 | 98 98 19.2 Resolution without a document | heading -->
### 19.2 दस्तावेज़ के बिना समाधान

<!-- u daaf45759601 | 98 98 19.2 Resolution without a document | prose -->
इस प्रोफ़ाइल के पहचानकर्ताओं का स्थान मैनिफ़ेस्ट के अपने रास्ते हैं --
क्रियाएँ, अवस्था, घटनाएँ। `data-nac-*` गुण कोई नहीं हैं, क्योंकि उन्हें
रखने की कोई जगह नहीं है।

<!-- u e6e17a367429 | 98 98 19.2 Resolution without a document | prose -->
इसलिए एजेंट तीन चरणों में सुलझाता है, और तीनों पहले से थे: खोजने के लिए
`plugins()`, रूप पढ़ने के लिए `describePlugin(slug)` (15.11 के लेबल,
संकेत, प्राचल और इकाइयाँ ही उसे बोलने योग्य बनाते हैं), और काम करने के
लिए `call` / `read` / `subscribe`। `describe()` का कोई स्नैपशॉट नहीं
है, क्योंकि तस्वीर लेने को कुछ नहीं है: मैनिफ़ेस्ट ही वह स्नैपशॉट है,
और पन्ने के उलट वह एजेंट के पढ़ते समय बदलता नहीं।

<!-- u 9933f1bcf7dd | 99 99 19.3 The DOM primitives fail closed | heading -->
### 19.3 DOM के मूलतत्व बंद तरफ़ गिरते हैं

<!-- u 825fa3a1083b | 99 99 19.3 The DOM primitives fail closed | prose -->
दस्तावेज़ न हो, तो खंड 1 से 14 के मूलतत्वों को `no_document` के साथ
मना करना चाहिए -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global`, और हर वह दूसरा जो दस्तावेज़ से
पूछकर नाम सुलझाता है। यह इनकार उस दरवाज़े का नाम लेता है जो वाक़ई है
(`call` / `read` / `subscribe`)।

<!-- u 2634f287a6b2 | 99 99 19.3 The DOM primitives fail closed | prose -->
दो टिप्पणियाँ, क्योंकि पहले का बरताव बेकार से भी बुरा था:

<!-- u e3670f12b4f6 | 99 99 19.3 The DOM primitives fail closed | prose -->
- 2.6 तक वे मूलतत्व एक कच्चा
  `ReferenceError: document is not defined` फेंकते थे, उसी पंक्ति से
  जिसने संयोग से दस्तावेज़ को पहले छू लिया। वह ऐसा कोड नहीं है जिस पर
  पुकारने वाला शाखा बना सके, और वह इनकार के बजाय रनटाइम की ख़राबी जैसा
  पढ़ा जाता है।
- `validate_global()` उस पेड़ के लिए `{ok: true}` लौटाता था जो मौजूद
  ही नहीं है। झूठा हरा गिरने से बुरा है: कोई संकलन-चरण वहाँ अनुरूप पन्ने
  की सूचना दे सकता था जहाँ पन्ना ही नहीं था।

<!-- u 76d8e7cf4ac9 | 99 99 19.3 The DOM primitives fail closed | prose -->
यह जो नहीं बदलता: जहाँ कोई दस्तावेज़ नहीं है वहाँ रनटाइम आयात करना --
Node, कोई worker, कोई SSR संकलन -- अब भी समर्थित है और अब भी चुप है,
जैसा 2.2.1 से रहा है। मना केवल DOM के किसी मूलतत्व को पुकारने पर होता
है, और वह नाम लेकर मना करता है।

<!-- u 5b328b845ae6 | 100 100 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 DOM की घटनाओं के बिना पुष्टि और उद्गम

<!-- u 0d0942ab779e | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
15.7 का `nac:plugin:*` कुल `document` पर भेजा जाता है। दस्तावेज़ न हो
तो 2.6 तक की हर रिलीज़ उसे खो देती थी: भेजना एक `try/catch` के अंदर था,
कॉल सफलता की सूचना देती थी, और कहीं यह नहीं कहा जाता था कि एक पंक्ति
फेंक दी गई। जिस काम की जाँच न हो सके, वही वह चुपचाप का नुक़सान है जिसे
हटाने के लिए खंड 7 है, और रनटाइम ख़ुद उसे कर रहा था।

<!-- u 236c2060ddfe | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` एक ऐसा रास्ता बिठाता है जो DOM नहीं है।** पात्र
  को `{type, detail}` मिलता है, DOM कुल के वही प्रकार-नाम और वही
  विवरण-रूप के साथ: रास्ता बदलता है, अनुबंध नहीं। यह जोड़ने वाला है --
  जहाँ दस्तावेज़ है वहाँ घटनाएँ उस तक पहुँचती रहती हैं, इसलिए जाँच का
  रिकॉर्ड जमा करने के लिए पात्र बिठाना किसी मौजूदा उपभोक्ता से कुछ नहीं
  छीनता।
- **पात्र को फेंकना नहीं चाहिए।** जब पंक्ति निकलती है तब असर हो चुका
  होता है, इसलिए रनटाइम को उसे पलटना नहीं चाहिए और दोबारा कोशिश भी नहीं
  करनी चाहिए। वह पुकारने वाले का जो देनदार है वह गिनती है: फेंकने वाले
  पात्र के कारण खोई पंक्ति `provenanceStatus().sink_errors` में बताई
  जाती है।
- **प्रोफ़ाइल के अंदर, रास्ता नहीं तो कॉल नहीं।** जब कोई प्लगइन
  `headless: true` घोषित करता है और न दस्तावेज़ है न पात्र, तब
  `call` / `read` / `subscribe` को भेजने से पहले
  `provenance_unobservable` के साथ मना करना चाहिए। वह इनकार निकलने के
  रास्ते के तौर पर `setEventSink` का नाम लेता है।
- **प्रोफ़ाइल के बाहर, नुक़सान गिना जाता है।** जिस मैनिफ़ेस्ट ने
  प्रोफ़ाइल कभी घोषित नहीं किया, वह 2.6 का बरताव ठीक वैसा ही रखता है --
  कॉल गुज़र जाती है और पंक्ति फेंक दी जाती है -- पर वह फेंका जाना
  `provenanceStatus().dropped` में गिरता है। गिनना फ़र्श है; मना करना
  एक अद्यतन को उन सब अपनाने वालों के लिए तोड़ने वाला बदलाव बना देता जो
  आज रनटाइम को सर्वर की तरफ़ चलाते हैं।
- **असर की पुष्टि फिर 15.12.2 का ही नियम है।** किसी काम का असर सतह की
  अपनी घटना से पुष्टि होता है, `emitter-listen` के ज़रिये, या घोषित
  अवस्था को `expect` / `diff` (खंड 18) से पढ़कर। DOM की घटना से कभी
  नहीं: वहाँ कोई नहीं होती।

<!-- u 8183dcfa95b6 | 101 101 19.5 What the profile does not promise | heading -->
### 19.5 प्रोफ़ाइल क्या वादा नहीं करता

<!-- u f07821c994ac | 101 101 19.5 What the profile does not promise | prose -->
- **बोली का कुछ नहीं।** पहचान और संश्लेषण इस विशिष्टि के बाहर हैं
  (खंड 11), और यह प्रोफ़ाइल उन्हें अंदर नहीं लाता।
- **परिवहन का कुछ नहीं।** बिना स्क्रीन का प्लगइन अपने आप दूरस्थ नहीं हो
  जाता। एजेंट और ऐप्लिकेशन एक-दूसरे तक कैसे पहुँचते हैं -- उसी प्रक्रिया
  में, किसी सॉकेट से, किसी क़तार के पार -- यह अपनाने वाले का मामला है,
  ठीक वैसे ही जैसे पन्ने के लिए था।
- **यह अनुमतियों की व्यवस्था नहीं है**, उसी वजह से जिस वजह से DOM का
  प्रोफ़ाइल नहीं है: घोषित क्रिया मंशा के स्तर का संकेत है और सर्वर हर
  कॉल को अब भी अधिकृत करता है।
- **यह नहीं कहता कि आवाज़ की ऐप्लिकेशन को बिना स्क्रीन होना चाहिए।** जो
  पन्ना मौजूद है और चिह्नित है, वही आम हालत है और सस्ती भी। यह प्रोफ़ाइल
  उस हालत के लिए है जहाँ पन्ना ही नहीं है।

<!-- u 270cdfa98570 | 101 101 19.5 What the profile does not promise | prose -->
संदर्भ प्लगइन और रसीद: `demos/v27-headless-voice/`, जिसे
`scripts/run-demo-v27-headless-voice.mjs` चलाता है। वह एक ऐसी
प्रक्रिया में, जिसमें न `document` है न `window`, पैकेज के प्रकाशित
प्रवेश से रनटाइम लादकर, सिरे से सिरे तक एक मुलाक़ात तय करता है; बिना
स्क्रीन की एक दौड़ की रसीद एक लिप्यंतरण और एक जाँच-निशान है, कोई
स्क्रीनशॉट नहीं।

<!-- u c48006682db5 | 101 101 19.5 What the profile does not promise | prose -->
*यह दस्तावेज़ NAC3 v2.5 की मानक विशिष्टि है। खंड 0-14 v2.4 स्थिर से
बदले नहीं हैं। खंड 15-18 v2.5 में आते हैं, और खंड 19 v2.7 में। इस फ़ाइल के संपादन विशिष्टि
के बदलाव माने जाते हैं और उनके लिए RFC आवश्यक है; `CONTRIBUTING.md`
देखें।*
