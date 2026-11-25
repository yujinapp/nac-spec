---
translation_source_hash: 4037faab88b2499d87b46187a3ea298eae464bac828017df440c6df62b784b98
translation_quality: machine_v1
translation_date: 2026-10-27
translation_engine: anthropic/claude-opus-5 (Yujin Forge)
translation_normative: false
translation_status: complete
translation_lang: ar
translation_source: SPEC.md
translation_source_version: 2.7.0
translation_source_date: 2026-10-27
translation_sections: 101
translation_sections_canonical: 101
translation_units: 383
translation_units_canonical: 383
translation_canonical_url: /nac-spec/SPEC.html
---

<!-- translation-banner: produced by scripts/build-translation-banners.mjs -->

> **ترجمة آلية وغير معيارية.** تُترجم النسخة الإنجليزية كما كانت في 2026-10-27 (NAC3 v2.7.0)، وتغطي 101 من 101 قسما في النص الأصلي الحالي. النص المعياري هو الإنجليزي؛ وعند أي اختلاف يُعتمد النص الإنجليزي.
>
> *Non-normative machine translation. The normative text of NAC3 is the English one.*
>
> [اقرأ النص المعياري بالإنجليزية](/nac-spec/SPEC.html)

<!-- /translation-banner -->

# NAC3 -- Native Agent Contract

**الإصدار:** 2.7.0 (مستقر -- سطح v2.5 كاملا، وخطاطيف توسعة الإضافات في v2.6 (الاكتشاف، والوصف الذاتي، و emitter-listen)، وسطح الموثوقية في v2.7: بيانات موثقة بـ HMAC، ومصدر الإرسال، والمدقق الذي يسبر، وأبواب الأسطح في 15.12)
**الحالة:** إصدار مستقر. وسم التوزيع `latest` في npm يشير إلى هنا؛ والقسم 9.1 يبين ما يضمنه ذلك وما لا تضمنه نسخة ما قبل الإصدار. هذا المستند يذكر إصداره في موضع واحد بالضبط، في السطر أعلاه. أما وثائق RFC المنشورة وأدلتها في الطبقة 2 + الطبقة 3 فهي مسرودة في `README.md` و `runtime/CHANGELOG.md`.
**الترخيص:** Apache-2.0
**المحرر:** Yujin (yujin.app)

---

## 0. الغرض

NAC3 عقد بين واجهات الويب والوكلاء الذين يشغلونها. ويشمل الوكلاء منفذي
الصوت، ووسطاء نماذج اللغة، وروبوتات RPA، وأدوات الوصول، ومنفذي
الاختبارات من الطرف إلى الطرف. ويحدد هذا العقد:

1. **كيف تُسمَّى العناصر** -- حتى يستطيع الوكيل أن يقول "انقر زر الحفظ"
   وأن يحل ذلك إلى عقدة واحدة في DOM.
2. **كيف تُطبَّق الأفعال** -- حتى يستطيع الوكيل أن ينادي
   `NAC.click(id)` و `NAC.fill(id, value)` و `NAC.tab(plugin, key)`
   وغيرها، دون كود لاصق لكل تطبيق.
3. **كيف يُشار إلى الإتمام** -- حتى يعرف الوكيل متى انتهت خطوة، بعائلة
   أحداث حتمية لكل دور.
4. **كيف يُحفظ المنشأ** -- حتى يستطيع نظام لاحق أن يميز نقرة مستخدم
   حقيقية من نقرة مصنوعة.

يضيف NAC3 طبقة رقيقة فوق أي إطار عمل تستخدمه أصلا في العرض. وهو لا
يحل مكان ARIA ولا React ولا Vue ولا نظام التصميم الذي تستخدمه.

---

## 1. الأدوار

كل عنصر في DOM يهم الوكيل يحمل `data-nac-role`. والأدوار المعيارية هي:

| الدور | المعنى | مثال |
|------|---------|---------|
| `plugin` | وحدة واجهة مكتفية بذاتها (صفحة أو لوحة أو مجموعة عناصر). | `<article data-nac-plugin="invoice">` |
| `section` | علامة داخل ملحق (رأس، متن، تذييل، شريط جانبي). | `<section data-nac-role="section">` |
| `region` | منطقة قابلة للتسمية داخل قسم (مجموعة بطاقات، قائمة نتائج). | `<div data-nac-role="region">` |
| `action` | عنصر قابل للنقر يطلق فعلا (زر، رابط يعمل كزر). | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | مدخل يكتبه المستخدم أو يبدله (نص، رقم، مربع اختيار، زر اختيار، تاريخ، ملف). | `<input data-nac-role="field">` |
| `option` | خيار قابل للانتقاء داخل حقل (ابن لمربع مركب أو select أو مجموعة أزرار اختيار). | `<li data-nac-role="option">` |
| `tab` | منتقي لوحات قابل للتبديل. **مطلوب عندما يطابق `data-nac-id` النمط `^tab\.`** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | درجة في مسار التنقل. | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | أداة فتح وطي. | `<button data-nac-role="accordion-toggle">` |
| `step` | مؤشر خطوة في معالج. | `<li data-nac-role="step">` |
| `pagination-item` | أداة الانتقال بين الصفحات في قائمة مقسمة. | `<button data-nac-role="pagination-item">` |
| `confirm-button` | زر تأكيد أو إلغاء داخل حوار تأكيد. | `<button data-nac-role="confirm-button">` |
| `sort-control` | رأس عمود يرتب. | `<th data-nac-role="sort-control">` |
| `filter-control` | مطلق تصفية عمود. | `<button data-nac-role="filter-control">` |
| `data-table` | مضيف جدول بيانات (منذ 2.1). | `<table data-nac-role="data-table">` |
| `navigation` | منطقة تنقل تعمل كعلامة. **ليست تبويبا.** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | النافذة الطارئة لطلب تأكيد. | `<div data-nac-role="confirm-dialog">` |
| `draggable` | عنصر يستطيع المستخدم أن يرفعه ويحركه (منذ 1.6.2). | `<li data-nac-role="draggable">` |
| `drop-target` | موضع يمكن إفلات `draggable` فيه (منذ 1.6.2). | `<ul data-nac-role="drop-target">` |
| `button` | **مقبول على مضض، وغير موصى به.** زر قديم يحتاج فقط أن يكون قابلا للنقر، دون عقد فعل. يعامله زمن التشغيل كأنه `action`. والأفضل استخدام `action` مع `data-nac-action` صريح. | `<button data-nac-role="button">` |

الأدوار الخارجة عن هذه القائمة محفوظة لاستخدام مستقبلي. وينبغي لزمن
تشغيل من نوع NAC-strict أن يرفض الأدوار المجهولة عند التسجيل (v2.2).
ويمكن لزمن تشغيل من نوع NAC-permissive أن يعامل الأدوار المجهولة
كأنها `action` حفاظا على التوافق مع الماضي (السلوك الافتراضي في v1.9
و v2.0).

هذا الجدول هو القائمة المعيارية، وهو منشور كبيانات أيضا: الفهرس المقروء
آليا في `api/latest/contract.json` يحمل كل دور يقبله زمن التشغيل
المرجعي، وكل دور موسوم بـ `declared_in_spec_table`، حتى تُقارن
القائمتان دون قراءة نص سردي. وهما متفقتان حتى v2.5. وأي اختلاف لاحق
سيظهر في ذلك الوسم، بدل أن يبقى مخفيا في خلاف رأي بين مستند وتنفيذ.

---

## 2. الأسماء

كل عنصر يستطيع الوكيل حله يحمل `data-nac-id`. وهذا المعرف:

- **مسار بنقاط** (مثلا `deals.list.row.42.actions.delete`). النقاط
  تفصل مستويات المعنى؛ وزمن التشغيل لا يفسرها، لكن البشر ونماذج اللغة
  يفسرونها.
- **فريد عالميا داخل نطاق `data-nac-plugin` واحد.** ويمكن لملحقين
  مختلفين أن يتشاركا المعرف نفسه؛ وزمن التشغيل يحل بالزوج
  `(plugin, id)`.
- **ثابت عبر إعادة العرض.** وأطر العمل التي تولد معرفا جديدا في كل عرض
  (بصمات عشوائية، عدادات نسخ) تكسر هذا العقد.
- **ثابت عبر إعادة تصميم الواجهة.** ينتقل زر من شريط الأدوات إلى قائمة
  منسدلة؛ ويجب أن يبقى معرفه كما هو.

بادئات المعرفات المحفوظة (منذ 2.1):

| البادئة | محفوظة لأجل |
|--------|--------------|
| `tab.` | أزرار التبويب. ويجب أن يكون الدور `tab`. |
| `modal.` | عناصر في نطاق نافذة طارئة. والدور هو دور العنصر الورقي. |
| `field.` | صيغة مختصرة لحقل استمارة. ويجب أن يكون الدور `field` أو `option`. |
| `confirm.` | حوارات التأكيد. |

---

## 3. الأفعال

يمكن للعنصر الذي يحمل `data-nac-role="action"` أن يحمل
`data-nac-action="<verb>"` ليسمي ما يفعله. والفعل معرف حر بصيغة
snake-case يُتفق عليه بين المضيف والوكيل. ومن الأفعال الشائعة:

`save` و `cancel` و `submit` و `delete` و `edit` و `view` و `create`
و `approve` و `reject` و `send` و `download` و `upload` و `refresh`
و `expand` و `collapse` و `open` و `close` و `add_row` و `remove_row`.

تحل `NAC.click_by_verb(plugin, verb)` الفعل إلى العنصر الوحيد من نوع
action تحت ذلك الملحق وتنقره. وأن تتشارك عدة عناصر action الفعل نفسه
تحت ملحق واحد خطأ في البيان (lint: `duplicate_verb`).

---

## 4. البيان

يمكن لكل ملحق أن يسجل بيانا عبر:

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

البيان هو مصدر الحقيقة الموجه إلى الوكيل. فوسيط نماذج لغة يقرر أن
"المستخدم قال 'guardar'" يراجع بيان الملحق، فيجد الفعل `save`، ثم يصدر
`NAC.click_by_verb('invoice', 'save')`.

### 4.1 الحقول المطلوبة

- `plugin_slug` -- يطابق `data-nac-plugin` في العنصر المضيف.
- `nac_version` -- إصدار NAC3 الذي يدعي هذا البيان مطابقته. ويرفض زمن
  التشغيل البيانات التي تدعي إصدارا أعلى من إصداره.

### 4.2 الحقول الاختيارية

- `elements[]` -- فهرس العناصر المسماة. ويجب أن يحمل كل مدخل `id`
  و `role`.
- `tabs[]` -- مصفوفة مستقلة في المستوى الأعلى للتبويبات. وهي مكافئة
  لمداخل `elements[]` التي تحمل `role:'tab'`. والصيغتان صحيحتان.
- `fields[]` و `actions[]` و `kpis[]` و `data_tables[]` -- مجموعات
  فرعية مصنفة بالنوع؛ ولها معنى `elements[]` نفسه بعد التصفية بالدور.
  وتختار العروض التوضيحية الصيغة الأسهل قراءة على البشر.

#### `undrivable_until` -- سطح مُبوَّب، مُعلَن (2.7.0)

يجوز أن يحمل مدخل في `elements[]` الحقل
`undrivable_until: '<nac_id>'`: وهو معرّف العنصر الذي يجب تشغيله قبل
هذا العنصر. هذا هو الإعلان الصادق عن سطح مرسوم ومُعلَن لكنه يقبع خلف
لوحة مغلقة، أو درج مطوي، أو خطوة لم يُبلَغ إليها بعد.

```js
elements: [
  { id: 'chat.toggle', role: 'action', actions: [{ verb: 'open' }] },
  { id: 'chat.send',   role: 'action', actions: [{ verb: 'send' }],
    undrivable_until: 'chat.toggle' }
]
```

يتبع ذلك ثلاثة أمور، ولا واحد منها يُرخي شيئًا:

- يبقى `NAC.click()` **يرفض** العنصر ما دام مخفيًا. فهو حقًا غير
  قابل للوصول، والتظاهر بغير ذلك هو الضرر الصامت الذي وُجد هذا
  البروتوكول لإزالته. الذي يتغيّر هو الرفض نفسه: صار
  `NacError('hidden')` يحمل `.gate` ورسالة تسمّي المعرّف الذي يجب
  تشغيله أولًا، ويحمل `nac:command:rejected` الشيء ذاته في
  `detail.gate`.
- يتوقف `NAC.validate_global({probe: true})` عن الإبلاغ عنه بوصفه
  `nac_id_declared_not_reachable`، ويبلّغ عنه في سلة `gated` باسم
  `nac_id_undrivable_until_gate` (بدرجة `info`)، وهذه ليست ملاحظة
  (القسم 10.1).
- والإعلان نفسه **يُفحَص**. فإن سمّى `undrivable_until` معرّفًا ليس
  مدخلًا صالحًا --- لا يعلنه أي بيان، أو غير مركّب، أو موجود على
  عقدتين فيختار `find()` بترتيب المستند، أو غير قابل للوصول هو نفسه
  --- أبلغ المدقق عن `nac_id_undrivable_gate_unusable` بدرجة
  **error**، وقال `gate_problem` أيُّ الحالات الأربع هي. وهذه ملاحظة
  أقسى من التحذير الذي حلّت مكانه. فطريق دخول موعود لا يُفتح أسوأ من
  ألا تَعِد بشيء، لأن الوكيل سينتظره.

في غياب هذا الحقل لا يتغيّر شيء، فكل بيان منشور قبل 2.7.0 يحتفظ
بسلوكه كما كان. وقد أُضيف الحقل لأن صفحة هذا المشروع نفسها لم تكن
تملك وسيلة للتعبير عنه: أبلغ السَّبر عن سبع ملاحظات صحيحة وغير مفيدة
عن لوحة محادثة مغلقة بقصد، ولم يكن البديل إلا التوقف عن إعلان السطح
-- وهو أسوأ للوكيل -- أو التوقف عن رسمه حتى يُفتح، وهذا إعادة كتابة
لودجة منشورة (تدقيق N-39).

### 4.3 i18n

يجب أن يغطي كل `label_i18n` كل لغات NAC3 العشر، وهي 10 لغات:

```
es, en, pt, fr, ja, zh, hi, ar, de, it
```

القيمة `i18n_strict: 'permissive'` في `NAC.autoRegister.watch()` تسمح
بتغطية جزئية خلال ترحيل نظام قائم؛ أما بيانات الإنتاج فينبغي أن تقدم
اللغات العشر كلها، أي 10 لغات.

**سلسلة الاحتياط عندما تكون التغطية جزئية (معيارية منذ 2.7.0).** البيان
الذي يغطي 10 لغات محلية لا يصل إلى هذه القاعدة أبدًا؛ والذي لا يغطيها
يصل. وعند طلب تسمية بلغة محلية لا يحملها المخطط، يجيب زمن التشغيل بهذا
الترتيب: **اللغة المحلية المطلوبة، ثم `es`، ثم `en`، ثم أول لغة محلية
يحملها المخطط**، وبعد ذلك فقط المفتاح نفسه. الترتيب ليس أبجديًا ولا
يضع الإنجليزية أولًا: إنه الترتيب الذي يحله زمن التشغيل المرجعي منذ
2.0، وهو مكتوب هنا لأنه ظل عامين داخل الكود وحده، وترتيب حل غير
موثَّق هو رمي عملة يكتشفه المتبنّي في الإنتاج (القرار D-14). وهذا لا
يتعارض مع القسم 4.3.2: ذلك القسم يتحدث عن لغة «هذا المستند»، لا عن أي
سلسلة يقدمها فهرس المضيف نفسه.

#### 4.3.1 على من يقع شرط اللغات العشر

الشرط أعلاه يقع على **بيان الجهة المتبنية**، أي على جدول
`label_i18n` الذي يقرأه الوكيل ليسمي عنصرا بلغة المستخدم. وهو **لا**
يقع على لغة هذا المستند، وليس في NAC3 ما يلزم أي تنفيذ بنشر وثائقه
بعشر لغات.

#### 4.3.2 اللغة المعيارية لهذه المواصفة

النص المعياري لـ NAC3 هو النص **الإنجليزي**: ملف `SPEC.md` في جذر
مستودع المواصفة، معروضا في
`https://yujin.app/nac-spec/SPEC.html`.

تُنشر المواصفة كذلك على هيئة ترجمات آلية تحت
`i18n/<locale>/SPEC.md`. وتلك الترجمات **غير معيارية**. وكل واحدة منها
تعلن، في إشعار يراه القارئ وفي ترويسة مقروءة آليا، أي مراجعة إنجليزية
تترجم وأي قدر منها تغطي؛ والإشعار إلزامي، وأي ترجمة منشورة بلا إشعار فهي
عيب في النشر لا في الترجمة. وحيث تختلف الترجمة عن النص الإنجليزي فالنص
الإنجليزي هو الحاكم، وأي دعوى مطابقة هي دعوى في مواجهة النص الإنجليزي.

والترجمة المتأخرة عن الإنجليزية **لا تمنع نشر الإنجليزية أبدا**. فالنص
المعياري يصدر حين يكون جاهزا؛ والترجمة القديمة يُبلغ عنها وحدة وحدة،
ويمضي الإصدار. وتسع مصنوعات آلية لا تملك حق النقض على المستند الذي
تترجمه. وحتى 2.5.1 كانت التسع تغطي 34 من 83 قسما ولم يكن شيء يقول ذلك؛
وهي تُنتج الآن من مخزن لكل لغة، والإجراء في
`docs/TRANSLATION_PASS.md`.

---

## 5. الواجهة البرمجية العامة

### 5.1 الصيغة الآمرة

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

### 5.1.1 معين المطابقة (v2.2)

الدالة `NAC.bindAction(el, handler, ctx)` هي الطريقة المطابقة
للمواصفة لتوصيل معالج نقر. وهي تصدر `nac:action:succeeded` (أو
`:failed`) تلقائيا بعد تنفيذ المعالج (متزامنا أو برمي استثناء أو
بوعد). وتعيد دالة لفك الارتباط. استخدمها بدلا من
`addEventListener('click', ...)` المجرد حيثما يدعم المضيف ذلك؛ وما زال
الكود القائم قادرا على إصدار الحدث يدويا كما كان.

### 5.1.3 محرر الحقول (v2.3)

تفتح `NAC.edit_field(nac_id)` نافذة طارئة تتيح لشخص (أو لوكيل ينوب
عنه) تحرير أي حقل نصي بأدوات على طريقة معالجات النصوص:

```ts
NAC.edit_field(nac_id: string): Promise<{ok:true}>
```

تسجل هذه النافذة نفسها تحت `plugin_slug='nac_editor'` بالأفعال التالية
القابلة للنداء من NAC3:

| الفعل | الأثر |
|------|--------|
| `select_word` | انتقاء الكلمة عند المؤشر |
| `select_sentence` | انتقاء الجملة عند المؤشر |
| `select_all` | ctrl-A داخل المحرر |
| `replace` | إبدال المنتقى بالنص المعطى |
| `delete_selection` | إزالة المنتقى الحالي |
| `ai_correct_syntax` | إرسال القيمة الحالية بطلب POST إلى وسيط نماذج اللغة مع التوجيه النظامي "fix grammar + spelling, return only fixed text"؛ وإبدال القيمة بالجواب |
| `save` | الكتابة رجوعا في الحقل الأصلي، وإرسال حدثي input و change، ثم الإغلاق |
| `cancel` | الإهمال والإغلاق |

مفتاح Esc يغلق (إلغاء). و Ctrl/Cmd+Enter يحفظ. والنقر على خلفية الطبقة
يلغي.

سيضبط القسم 13 من المواصفة هذا العقد رسميا في v2.3؛ وزمن تشغيل v2.2
يقدم تنفيذا مرجعيا عاملا حتى تستطيع الجهات المتبنية توصيله اليوم.
وهو متاح على أي حقل عبر:

```js
NAC.edit_field('invoice.client_name');
// or by intermediary:
NAC.click_by_verb('myplugin', 'edit_field', { nac_id: 'invoice.client_name' });
```

### 5.1.4 حمولة الفعل + invoke (v2.3)

أفعال NAC v2.2 من نوع انقر وانطلق: يطلق الوكيل `NAC.click(id)` أو
`NAC.click_by_verb(plugin, verb)` فيفعل المضيف ما يفعله. وهذا يصلح
لأفعال الفعل والحالة (`save` و `cancel` و `submit` و `delete`) لكنه
ينهار عندما يحتاج الفعل إلى **بيانات** من الوكيل -- `utter(text)`
و `search(query)` و `send_message(body)` و `upload(file)`
و `schedule(date)` و `translate(text, target_lang)`. فليس لدى المضيف
طريقة لاستلام حمولة الوكيل عبر نقرة مصنوعة.

الإصدار v2.3 يسد هذه الثغرة. والعقد تراكمي: أفعال النقر تبقى عاملة كما
هي دون تغيير.

```ts
NAC.invoke(action_id: string, payload: object, opts?: { timeout?: number })
  : Promise<{ok: true, request_id: string, ack: object|null}>

NAC.utter(action_id: string,
          opts: { text: string, lang?: string, voice?: string, metadata?: object })
  : Promise<{ok: true, request_id: string, ack: object|null}>
```

ترسل `NAC.invoke` حدثا من نوع `CustomEvent` باسم
`nac:action:requested` على العنصر المضيف (ويصعد حتى document) يحمل:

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

ينصت المضيف إلى `nac:action:requested`، ويعالج الحمولة، ثم يصدر
`nac:action:succeeded` (أو `nac:action:failed`) مع `request_id` نفسه
في التفصيل. ويربط زمن التشغيل بينهما بـ `request_id` ويحل وعد الوكيل.

المهلة الافتراضية **30 ثانية** (مقابل 5 s للنقر). وتُغير بـ
`opts.timeout`. وعند انتهاء المهلة يُرفض الوعد بـ
`NacError('timeout', ...)`. وكما في النقر، انتهاء المهلة يعني فشلا
حقيقيا: ويجب على المنادي أن يعامله كذلك إلا إذا كان لديه دليل على
الأثر من قناة أخرى.

الدالة `NAC.utter(id, opts)` اختصار مريح لأكثر الأفعال الحاملة للحمولة
شيوعا. وهي تكافئ:

```js
NAC.invoke(id, { verb: 'utter', text: opts.text, lang: opts.lang });
```

#### الإعلان في البيان

الفعل الذي يحمل حمولة يعلن مخطط تلك الحمولة في مدخله في البيان، لأجل
إمكان التتبع ولأجل الأدوات:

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

الحقل `payload_schema` **إعلامي فقط حتى v2.5**، وزمن التشغيل المرجعي
لا يقرأه إطلاقا: فهو مقبول في البيان، ومحمول في `NAC.manifest()`، ولا
يُتحقق منه قط في مقابل أي شيء. والمفتاح `NAC.STRICT_VALIDATION` --
الذي تحولت قيمته الافتراضية فعلا إلى `true` في 2.3.0 -- يغطي نتائج
أدوار البيان و DOM فقط؛ ولم يغط الحمولات أبدا. لذا يجب ألا يفترض
الوكيل أن حمولة قد فُحصت لمجرد أن مخططا أُعلن: فالتحقق الوحيد الذي
يجري اليوم هو ما يفعله الوكيل بنفسه قبل الإرسال.

المخططات بسيطة بقصد (مجموعة فرعية على شكل JSON-Schema) حتى يستطيع زمن
التشغيل التحقق دون أن يحمل معه مدقق JSON-Schema كاملا، وهذا يبقى قصد
التصميم ليوم يُفرض فيه الالتزام.

نسخة سابقة من هذا القسم وعدت، لإصدار 2.4، بإرساء قواعد المخطط رسميًا
وجعل الإلزام هو السلوك الافتراضي. **لم يحدث ذلك في 2.4 ولم يحدث حتى
2.5.** والجملة تُحذف بدل أن يُجدَّد تاريخها: وعد معلق به رقم إصدار، يظل
قائمًا بعد ذلك الإصدار، يقرؤه الوكيل كقدرة يمكنه الاعتماد عليها.
**ومنذ 2.7.0 صار السؤال مغلقًا لا مفتوحًا**: يبقى `payload_schema`
إعلاميًا، وإلزامه ليس جزءًا من البروتوكول، والسطر في القسم 13 يسجل
القرار وأسبابه. يقرأ الوكيل هذا الحقل «توثيقًا» لما يتوقعه المضيف، لا
ضمانًا بأن أحدًا قد تحقق منه.

#### دلالة الحالة المعطلة (إصلاح عاجل في v2.3 جاء من alpha.2)

لا ترفض `NAC.invoke` عندما يكون العنصر الهدف يحمل `disabled` أو
`aria-disabled='true'`. فسمة HTML المسماة `disabled` حاجز نقر على
مستوى الواجهة؛ أما `invoke` فطلب منطقي يحمل حمولة، وليس نقرة مصنوعة.
والمضيفون الذين يحتاجون إلى رفض invoke بناء على حالة الواجهة يجب أن
يفعلوا ذلك في منصتهم على `nac:action:requested`، وأن يصدروا
`nac:action:failed` مع رمز خطأ ذي معنى.

في المقابل، ما زالت `NAC.click` ترفض على العناصر المعطلة (فدلالة النقر
محفوظة). وتغطية الاختبار: `runtime/test/v23-invoke.mjs` T7/T8/T9.

#### المطابقة: على المضيفين الذين يدعمون invoke أن

1. يعلنوا `actions[].payload_schema` في مدخل البيان.
2. ينصتوا إلى `nac:action:requested` (أو يستخدموا منصتا عاما يصفي
   بـ `detail.action_id` + `detail.verb`).
3. يصدروا `nac:action:succeeded` -- مع إرجاع `detail.request_id` كما
   هو -- بعد المعالجة، أو `nac:action:failed` (مع الرمز في
   `detail.error`) عند الفشل.
4. لا يصدروا أبدا حدث `:succeeded` بـ `request_id` لم يستلموه (هذا
   يمنع التشابك بين النداءات المتزامنة).

المضيفون الذين **لا** يدعمون invoke يواصلون العمل بصورة طبيعية تحت
`NAC.click()` و `NAC.click_by_verb()`. والوكلاء الذين ينادون
`NAC.invoke()` على مضيف بلا مدخل `actions[].payload_schema` سيستلمون
`request_id` على أي حال، لكن زمن التشغيل لا يستطيع ضمان التسليم؛
وتنتهي المهلة بعد 30 s.

#### لماذا يهم هذا

يكف سطح الوكالة الكامل عن أن يكون "قائمة أزرار" ويصبح "قائمة أزرار +
مدخلات مبنية". فإعلان صوتي يصبح قابلا للنداء بـ NAC.invoke. وشريط بحث
يصبح قابلا للنداء بـ NAC.invoke. ورفع ملف يصبح قابلا للنداء بـ
NAC.invoke. البروتوكول نفسه، والمنشأ نفسه، ودلالة الإقرار نفسها.

أول جهة مرجعية متبنية هي **Atlas Pro**: فعنصرها `atlas_pro_ad.mic`
يعلن الفعلين كليهما، `listen` (نقر فقط، وهو القائم أصلا) و `utter`
(الحامل للحمولة). وتقود الحالة نفسها حلقة المحادثة
`/parse` + `/tts` في كلتا الحالتين؛ فالوكلاء الذين يملكون تحويل الكلام
إلى نص ينادون `listen`، والذين يملكون نموذج لغة خاصا بهم ينادون
`utter`.

#### أنماط قادمة (متوقعة، ولا تحتاج تغييرا في المواصفة)

الفعل `invoke` محايد تجاه النمط بقصد، حتى تتصل عائلات الإدخال القادمة
دون كسر العقد:

| النمط | الفعل (مسودة)         | الحمولة (مسودة)                                  |
|----------|-----------------------|--------------------------------------------------|
| نص       | `utter`               | `{text, lang?}`                                  |
| بحث      | `search`              | `{query, scope?, limit?}`                        |
| ملف      | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| صورة     | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| فيديو    | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| موعد     | `schedule`            | `{datetime, duration_min, attendees?}`           |
| كود      | `apply_diff`          | `{file_path, unified_diff}`                      |
| صوت      | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

يتبع كل نمط بروتوكول الأحداث نفسه `nac:action:requested` ->
`nac:action:succeeded` / `:failed`، والربط نفسه بـ `request_id`،
ودلالة المهلة نفسها. ويبقى زمن التشغيل صغيرا؛ أما معجم الأفعال فينمو
بالاتفاق بين المضيفين والوكلاء. والاختصارات المريحة (`NAC.utter`
و `NAC.search` و `NAC.watch` وغيرها) يمكن إضافتها لاحقا بلا إعادة ضبط
للمواصفة، لأن كل واحد منها غلاف رقيق فوق `invoke`.

### 5.1.5 الحل في shadow DOM -- الجذور المفتوحة (v2.3)

يحل زمن التشغيل إحالات `data-nac-id` عبر جذور shadow المفتوحة بصورة
متداخلة. وتستطيع الصفحة أن تركب Web Components بـ
`attachShadow({mode:'open'})`، وتضع سمات `data-nac-*` على عناصر داخل
شجرة shadow، فيحل أي منادي من NAC3 (`NAC.click` و `NAC.fill`
و `NAC.invoke` وغيرها) الهدف بشفافية.

#### خوارزمية الحل

لمنتقي `S` (وهو عادة `[data-nac-id="..."]`) في مقابل جذر `R` (وهو
عادة `document`):

1. `R.querySelector(S)` -> إن لم يكن null فأرجعه فورا.
2. لكل سليل `el` من `R`:
   - إن لم يكن `el.shadowRoot` هو null (أي جذر shadow مفتوح): كرر
     العملية بـ `R := el.shadowRoot` وبعمق +1.
   - وإلا، إن كان `el.nac3` كائنا يعرض الطريقة `query`، فوكل الأمر
     إليه (انظر القسم 5.1.6).
3. التكرار **محدود بعشرة مستويات، أي 10 مستويات**. فالأهداف الأعمق من
   10 غير قابلة للوصول؛ ويستلم المنادي `code='not_found'`. وهذا الحد
   موجود لمنع المسارات المرضية؛ وفي الواقع لا تعشش أي قاعدة كود في
   الإنتاج shadow أكثر من 3-4 مستويات.
4. يسير المسح على ترتيب DOM بالعرض: الأشقاء قبل shadow المعششة. وأول
   مطابقة تفوز.

#### انتشار الأحداث

الأحداث التي يصدرها المضيفون داخل جذور shadow يجب أن تضبط
`composed: true` حتى تستلمها المنصتات على مستوى المستند. وزمن تشغيل
NAC3 يصدر أحداثه كلها بـ `composed:true` أصلا؛ وكود المضيف الذي يصدر
أحداث `nac:*` يدويا مسؤول عن الشيء نفسه. فبلا `composed:true` يتوقف
الحدث عند حد shadow، ولا ترى آلية الربط في زمن التشغيل ذلك الحدث
أبدا.

#### مسؤولية كاتب المكون

على كاتب المكون أن:

1. يضع `data-nac-id` و `data-nac-role` و `data-nac-action` على
   العناصر القابلة للتشغيل داخل جذر shadow.
2. يضبط `composed:true` على أي حدث خاص يصدره المضيف للإشارة إلى عقد
   من NAC3 (`nac:action:succeeded` و `nac:field:changed` وغيرها).
3. يتجنب `<slot>` للعناصر التي يلزم أن تبقى معزولة في shadow -- فالعقد
   الموضوعة في slot تعيش في light DOM وتُحل هناك.

جذور shadow المفتوحة لا تحتاج أي تلميح في البيان ولا أي تمكين في زمن
التشغيل؛ فالحل يجري تلقائيا.

#### التنفيذ المرجعي

يعرض زمن التشغيل المرجعي معينين داخليين،
`_deepQuery(selector, root)` و `_deepQueryAll(selector, root)`، وهما
من ينفذ المسح. أما المعينات العامة `NAC.click` و `NAC.fill`
و `NAC.invoke` و `NAC.describe` وغيرها فتمر كلها عبر النسختين
العميقتين.

#### عروض واختبارات

- `example-v23-shadow-open.php` -- عروض shadow مفتوح معشش على 1 و 2
  و 3 مستويات.
- `runtime/test/v23-shadow.mjs` T1-T3 و T10 -- تغطية وحدات تشمل حد
  العمق.

### 5.1.6 الحل في shadow DOM -- الجذور المغلقة والكشف الطوعي (v2.3)

جذور shadow المغلقة (`attachShadow({mode:'closed'})`) معتمة من خارج
كود كاتب المكون -- وهذا حد أمني من المتصفح، لا قرار من NAC3. ولا
يستطيع NAC3 الوصول إلى الداخل إلا إذا كشف كاتب المكون طوعا سطحا قابلا
للاستعلام عبر العقد التالي.

#### عقد الواجهة `el.nac3`

يمكن لعنصر مخصص أن يعرض كائن واجهة على مضيفه عبر جالب اسمه `nac3`:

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

تشارك المكونات بتنفيذ ذلك الجالب. أما المكونات التي **لا** تشارك فتبقى
بعيدة عن متناول منادي NAC3 (فتبقى أحشاؤها خاصة، كما يريد المتصفح).

#### دلالة الحل

خلال `_deepQuery(selector)`، ولكل عنصر مزار `el` يكون فيه
`el.shadowRoot === null`:

1. إن كان `typeof el.nac3 === 'object'` وكان `el.nac3.query` دالة،
   ينادي زمن التشغيل `el.nac3.query(selector)`:
   - القيمة المرجعة عنصر Element -> تم الحل.
   - القيمة المرجعة `null` -> لا مطابقة في هذا shadow.
   - القيمة المرجعة أي شيء آخر -> أصدر
     `nac:shadow_protocol_violation` (مرة واحدة لكل مضيف) وتجاوز.
   - رمي استثناء -> أصدر `nac:shadow_blocked` (السبب
     `'exposure_threw'`، مرة واحدة لكل مضيف) وتجاوز.
2. وإلا، إن كان `el.hasAttribute('data-nac-shadow') === true` وكانت
   قيمة السمة `'closed'` ولم تكن هناك واجهة `nac3`، يصدر زمن التشغيل
   `nac:shadow_blocked` (السبب `'not_exposed'`، مرة واحدة لكل مضيف).
   وهذه مشاركة الكاتب في إشارة التنقيح التي تقول "أنا مكون مغلق بقصد".
3. وإلا: يعامل العنصر كعنصر light DOM عادي بلا جذر shadow.

#### أشكال تفصيل أحداث الخطأ

تفصيل `nac:shadow_blocked`:

```ts
{
  host:   Element,     // the closed-shadow host
  reason: 'exposure_threw' | 'not_exposed',
  ts:     number       // Date.now()
}
```

تفصيل `nac:shadow_protocol_violation`:

```ts
{
  host:           Element,
  message:        string,            // diagnostic message
  value_snapshot: string,            // truncated value preview
  ts:             number
}
```

كلا الحدثين يصعد (`bubbles: true`) ويعبر حدود shadow
(`composed: true`). وإزالة التكرار تجري لكل مضيف على حدة، عبر WeakSet
يحفظه زمن التشغيل؛ فالمضيف الواحد يصدر كل حدث **مرة واحدة على الأكثر
في كل تحميل للصفحة**.

#### لماذا هو طوعي

عتامة shadow المغلق يفرضها المتصفح. ولو عرف NAC3 آلية غير طوعية لمنعها
المتصفح. والكشف الطوعي يترك لكاتب المكون السيطرة الكاملة على شكل سطحه
العام في عين الوكلاء.

الثمن هو مشاركة مكون بمكون؛ والفائدة أن الوكلاء المطابقين لـ NAC3
يعملون مع أنظمة تصميم فيها مكونات shadow مغلقة (Salesforce Lightning،
وبعض مكونات GitHub Primer، وعناصر حساسة أمنيا) دون كود محول لكل مكون.

#### عروض واختبارات

- `example-v23-shadow-closed.php` -- الحالة الموجبة
  (`<todo-card-closed-exposed>`) والحالة السالبة
  (`<todo-card-closed-blind>`) جنبا إلى جنب، مع لوحات حكم + سجل أحداث
  حي.
- `runtime/test/v23-shadow.mjs` T4-T9 -- تغطية وحدات لكل عائلة من
  أحداث الخطأ، مع دلالة إزالة التكرار.
- `guides/SHADOW_DOM_CLOSED.md` -- دليل للكاتب.

### 5.1.7 القدرات الواعية بالتخويل (v2.3)

يتيح NAC3 v2.3 للبيان أن يعلن، لكل فعل، القدرات المطلوبة، ويوقف بذلك
`NAC.click` و `NAC.invoke` قبل الإرسال. فيستلم الوكيل رفضا سريعا
(`code='capability_required'`) بدل رحلة ذهاب وعودة تفشل عند الخادم.

#### الإعلان في البيان

شرط القدرة يتعلق على مستوى العنصر أو على مستوى الفعل. وإن وُجد
المستويان فالغلبة لمستوى الفعل.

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

ولدلالة "و" المنطقية ("يحتاج المستخدم إلى كل هذه القدرات")، أعلن كل
واحدة عبر أفعال موقوفة منفصلة، أو ركب الأمر عند المضيف في المنصت على
`nac:action:requested`.

#### الواجهة البرمجية العامة

```ts
NAC.setCapabilities(caps: string | string[] | null): void
NAC.grantCapability(cap: string): void
NAC.revokeCapability(cap: string): void
NAC.userCapabilities(): string[]
```

الدالة `setCapabilities` تبدل المجموعة كلها (استخدمها عند الدخول أو
تجديد الجلسة). و `grantCapability` / `revokeCapability` تعملان
بالزيادة والنقص. و `userCapabilities` ترجع مصفوفة بلقطة عن الحالة.
و `setCapabilities(null)` تفرغ المجموعة.

ينادي المضيفون هذه الدوال كلما تغير دور المستخدم. والمجموعة تعيش في
زمن التشغيل؛ ولا حاجة إلى إعادة تحميل أي بيان.

#### دلالة البوابة

قبل الإرسال، تبحث `NAC.click(id)` و `NAC.invoke(id, payload)` عن مدخل
البيان المطابق (العنصر + الفعل)، وتقرأ `requires_capability`، وتنادي
`_hasCapability`:

- لا شرط معلن -> اسمح.
- شرط معلن والمجموعة الحالية تحققه -> اسمح.
- شرط معلن والمجموعة الحالية **لا** تحققه -> ارفض بـ
  `NacError('capability_required', ...)` وأصدر
  `nac:command:rejected` مع
  `detail.reason='capability_required'`.

تعمل البوابة في `click` **بعد** فحوص `not_found` / `disabled` /
`hidden`، حتى يظهر أدق فشل على السطح. أما في `invoke` فتعمل البوابة
قبل انطلاق حدث الطلب (فلا يرى المضيف محاولة غير مخولة أبدا).

#### لماذا يهم هذا

بلا البوابة، الوكيل الذي ينادي `NAC.click('finance.delete')` إما ينجح
(ولا بوابة تخويل أصلا -> ثقب أمني) وإما يفشل عند الخادم برمز 403 بعد
عدة ثوان. ومع البوابة يعرف الوكيل تزامنيا أن القدرة ناقصة لديه،
فيستجيب كما يجب (يطلب مسارا آخر، أو يطلب رفع الصلاحية، أو يعرض القيد
على المستخدم).

هذا يكمل التخويل عند الخادم -- ولا يحل مكانه. ويجب على المضيفين أن
يواصلوا فرض الصلاحيات على الخادم. فبوابة العميل تحسين لتجربة الاستخدام
وإشارة على مستوى القصد، وليست حدا أمنيا.

#### عروض واختبارات

- `runtime/test/v23-capabilities.mjs` -- 17 تأكيدا تغطي ضبط المجموعة
  وقراءتها، والمنح والسحب، وبوابة النقر، وبوابة invoke، والحل بين
  مستوى الفعل ومستوى العنصر، ودلالة "أو" المنطقية، والإفراغ بـ null،
  ورفض المدخلات غير الصحيحة، وانحدار الأفعال بلا بوابة.

### 5.1.2 راية التحقق الصارم (v2.2؛ قُلبت قيمتها الافتراضية في v2.3)

المفتاح `NAC.STRICT_VALIDATION` (منطقي). فحين يكون `true` ترمي
`NAC.register()` خطأ `Error` يحمل `code='strict_validation'` ومصفوفة
`findings` في أي من هذه الحالات:

- `manifest_role_unknown` -- دور المدخل خارج المجموعة المعيارية.
- `tab_id_manifest_role_drift` -- المعرف يطابق `^tab\.` لكن الدور ليس
  `'tab'`.
- `manifest_dom_role_mismatch` -- سمة `data-nac-role` للعنصر المركب في
  DOM تختلف عن دور مدخل البيان.

**القيمة الافتراضية:**

- **v2.2.x:** `false` (تحذير فقط). فالجهات المتبنية كانت تحتاج مهلة
  ترحيل.
- **v2.3.x:** **`true`** (ترمي). أُغلقت مهلة الترحيل مع خط v2.2. ومن
  يتبنى ببيانات مثقلة بالانحراف يخرج من ذلك بضبط
  `NAC.STRICT_VALIDATION = false` **قبل** أي نداء لـ `register()`.
- **v3.0:** تُحذف الراية (فالصارم هو النمط الوحيد).

انظر `guides/MIGRATION_v2.2_to_v2.3.md` لطريقة تنظيف نتائج الانحراف.

كل الطرق غير المتزامنة ترفض بـ `NacError` يكون `code` فيه واحدا من
هذه:

- `not_found` -- العنصر أو الدور أو الفعل المسمى ليس في DOM.
- `invalid` -- شكل الوسيط خاطئ.
- `disabled` -- العنصر يحمل `disabled` أو `aria-disabled='true'`
  (في `NAC.click` فقط؛ أما `NAC.invoke` فلم تعد تفحص منذ الإصلاح
  العاجل في v2.3، انظر القسم 5.1.4).
- `hidden` -- العنصر خارج الشاشة، أو يحمل `aria-hidden='true'`، أو
  أبعاده صفرية.
- `capability_required` -- البيان أعلن `requires_capability`
  والمجموعة الحالية من `NAC.userCapabilities()` لا تحققه (v2.3، انظر
  القسم 5.1.7).
- `timeout` -- أُرسل الأثر لكن حدث إقرار المطابقة لم يصل خلال 5 ثوان
  (30 ثانية في `invoke`). **وانتهاء المهلة يعني فشلا حقيقيا**: فقد
  يكون المعالج قد تجمد، وقد لا يكون الإقرار قد وُصل أبدا، وقد يكون
  حدث تسابق في الشبكة. ويجب على المنادي أن يعامل انتهاء المهلة فشلا
  إلا إذا كان لديه دليل على الأثر من قناة أخرى.

### 5.2 الاستبطان

```ts
NAC.describe():    { active: string|null, plugins: PluginSnap[] }
NAC.describe_v2(): { v2_scope_entries: [...], sitemap: ..., data_tables: [...] }
NAC.manifest(plugin_slug: string): Manifest|null
NAC.validate_global(opts?: {probe?: boolean}): GlobalReport   // named buckets, see 10.1
```

### 5.3 جداول البيانات (منذ 2.1)

بدائيات جدول البيانات **ليست** جزءا من زمن التشغيل الأساسي
(`js/nac.js` / ملف `nac.mjs` في `@nac3/runtime`). فهي تأتي في وحدة
الامتدادات الخاصة بالأنظمة القائمة `js/nac-v2-extensions.js` (منشورة
كـ `@nac3/runtime/extensions`)، وهي تعلقها على كائن `window.NAC` نفسه
بعد أن تُحمَّل. فحمّل وحدة الامتدادات بعد زمن التشغيل الأساسي لتحصل على
سطح `dt_*`:

```html
<script src="https://yujin.app/nac-spec/js/nac.js"></script>
<script src="https://yujin.app/nac-spec/js/nac-v2-extensions.js"></script>
```

```js
// or with the npm package:
import '@nac3/runtime';
import '@nac3/runtime/extensions';
```

الطرق أدناه موجودة فقط حين تكون وحدة الامتدادات محمّلة؛ ومناداتها على
زمن تشغيل فيه الأساس وحده لا تفعل شيئا / ترجع `undefined`.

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

لكل جدول بيانات حقل `subkind`:

- `collection` -- صفوف مرتبة، مع تثبيت معاملاتي اختياري. تُستخدم لبنود
  الفاتورة، وعناصر سلة الشراء، ومداخل السجل.
- `matrix` -- شبكة صف x عمود تحمل كل خلية فيها قيمة. تُستخدم لمصفوفات
  الصلاحيات، وجداول المواعيد.
- `matrix-singletree` -- مصفوفة ينطوي فيها كل صف إلى شجرة (وهي نادرة).

---

### 5.4 الحل الصارم + إزالة الالتباس (v2.4)

يجعل NAC3 v2.4 حل المعرف والفعل والمخصص والتسمية **صارما**. فالأفعال
التي تحل طلبا إلى عنصر DOM واحد -- `click_by_verb` و `tab` (الصيغة
بوسيط واحد) و `tab_by_label` -- لم تعد تخمن. فحين يُحل طلب إلى صفر
مرشحين أو إلى أكثر من مرشح واحد، يرمي زمن التشغيل خطأ `NacError`
يحمل قائمة المرشحين ويصدر كذلك حدث
`nac:disambiguation_requested`، بدل الإرسال الصامت إلى أول شبيه.

هذا هو ثابت **صفر ضرر صامت**. وهو موجود من أجل البرمجيات المساعدة
والوكلاء المنادين، حيث يكون الإرسال الصامت إلى العنصر الخاطئ بلا طريق
للتعافي عائقا أمنيا. أما السلوك المتسامح قبل 2.4 -- احتياط بـ
`indexOf` على سلسلة جزئية كان يحل إلى أول شبيه -- فقد أُزيل.

> التوافق مع الماضي: الإصدار v2.4 تغيير في *سلوك العقد*. فمسارات الكود
> التي كانت تمرر وسائط بلا التباس تبقى عاملة كما هي. أما مسارات الكود
> التي اتكلت على احتياط `indexOf` المتسامح للحل إلى أول شبيه فسترمي
> الآن استثناء -- وهذا مقصود.

#### 5.4.1 المطابقة الصارمة للمخصص (`click_by_verb`)

تختار `click_by_verb(plugin, verb, opts?)` من بين عقد DOM التي تتشارك
`data-nac-action="<verb>"`. وحين يُمرر `opts.qualifier` (وهو نص)،
يطابق العنصر **فقط** إذا كان `data-nac-id` فيه يحقق:

```js
id === qualifier || id.endsWith('__' + qualifier)
```

أي: تساوي المعرف تماما، أو لاحقة مرساة بعد الفاصل `__`. **ولا يوجد أي
احتياط بالسلسلة الجزئية.** فالمخصص الذي هو مجرد سلسلة جزئية من معرف
(غير مساو، وليس `__suffix` مرساة) **لا** يطابق.

- 0 مطابقة -> ترمي `NacError('no_matching_instance', ...)`.
- مطابقة واحدة بالضبط، أي 1 -> تحل وتنقر.
- أكثر من 1 -> ترمي `NacError('ambiguous_qualifier', ...)`.

الخيار `opts.qualifier_ordinal` (وهو رقم) يختار بالموضع من بين كل
عناصر DOM التي تتشارك الفعل، متجاوزا مطابقة المخصص.

#### 5.4.2 الحل الصارم للمعرف (`tab`)

صيغة الوسيط الواحد من `tab(plugin, id)`: تفوز المطابقة التامة لـ
`data-nac-id` في DOM. وإلا فإن زمن التشغيل يبحث عن النسخ التي يبدأ
معرفها بـ `id + "__"`:

- 0 نسخة مخصصة ولا معرف مطابق تماما -> `no_matching_instance`.
- واحدة بالضبط، أي 1 -> تُحل.
- أكثر من 1 -> `ambiguous_tab` (مرر المعرف المخصص كاملا).

#### 5.4.3 الحل الصارم بالتسمية (`tab_by_label`)

تحل `tab_by_label(plugin, label)` تسمية يقرؤها البشر إلى تبويب، وتجرب
بهذا الترتيب: مطابقة تامة لتسمية البيان، ثم مطابقة تقريبية أو بسلسلة
جزئية في البيان، ثم مطابقة تامة لنص DOM، ثم مطابقة تقريبية لنص DOM.
وإن أعطت أي طبقة أكثر من مطابقة واحدة رمت
`NacError('ambiguous_label', ...)`؛ وإن لم تطابق أي طبقة رمت
`NacError('not_found', ...)`. ويسجل حقل `reason` في الحدث المُصدر أي
طبقة كانت ملتبسة (`ambiguous_label_exact` أو
`ambiguous_label_fuzzy` أو `ambiguous_label_exact_dom` أو
`ambiguous_label_fuzzy_dom` أو `no_matching_label`).

#### 5.4.4 رموز الأخطاء

| `err.code` | من يرميه | المعنى |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (المخصص) و `tab` | لا عنصر يطابق المخصص / المعرف |
| `ambiguous_qualifier`  | `click_by_verb` | أكثر من 1 عنصر يطابق المخصص |
| `ambiguous_tab`        | `tab`           | أكثر من 1 نسخة مخصصة من `id__` تطابق |
| `ambiguous_label`      | `tab_by_label`  | أكثر من 1 تبويب يطابق التسمية (في أي طبقة) |
| `not_found`            | `tab_by_label`  | لا تبويب يطابق التسمية إطلاقا |

#### 5.4.5 شكل `err.candidates`

كل خطأ التباس يحمل مصفوفة `candidates`. وكل مرشح هو بالضبط:

```ts
{ nac_id: string, label: string }
```

الحقل `nac_id` هو `data-nac-id` للعنصر. أما `label` فيُحل بتفضيل
`aria-label` أولا، ثم `textContent` بعد تشذيبه (مقطوعا عند 120 حرفا)،
ثم بالرجوع إلى `data-nac-id`. والقائمة متحققة في مقابل DOM -- فهي تسمي
العناصر الحقيقية التي يستطيع المنادي أن يختار منها. ويدمج `NacError`
الحقل `candidates` في الخطأ `Error` المرمي، فتكون `err.code`
و `err.message` و `err.candidates` كلها مملوءة.

#### 5.4.6 الحدث `nac:disambiguation_requested`

كلما فشل نداء حل صارم (لا مطابقة أو مطابقات كثيرة)، يرسل زمن التشغيل
حدث `CustomEvent` باسم `nac:disambiguation_requested` على `document`
*بالإضافة إلى* رمي الاستثناء. والإصدار على قدر الوسع: فإن فشل الإرسال
رمى زمن التشغيل على أي حال.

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

#### 5.4.7 كيف يزيل المنادي الالتباس

بعد أن تصير قائمة المرشحين في يده (من `err.candidates` أو من
`event.detail.candidates`)، يختار المنادي واحدا ويعيد الإرسال بأي من
هذه الطرق:

1. **المعرف `nac_id` كاملا** -- `NAC.click(candidate.nac_id)`. وهذا
   طريق التعافي المعياري: فالمرشح يحمل المعرف الدقيق أصلا.
2. **اللاحقة المرساة `__suffix`** -- مرر لاحقة النسخة الدقيقة كمخصص
   إلى `click_by_verb`.
3. **`opts.qualifier_ordinal`** -- اختيار بالموضع من بين العناصر التي
   تتشارك الفعل (بترتيب DOM).

المرجع المشغول بالكامل هو `example-v24-disambiguation.php`؛ ويغطي
العقد كل من `runtime/test/stage2-disambiguation.mjs` و
`runtime/test/stage7-strict-resolution.mjs`.

---

## 6. الأحداث

كل فعل يصدر حدث إتمام حتميا. وتنتظر `NAC.click()` في زمن التشغيل ذلك
الحدث وتُحل عند انطلاقه.

| الدور | حدث النجاح | حدث الفشل |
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

### 6.1 شكل تفصيل الحدث

تفصيل كل حدث يحمل حقل المعرف المعياري، ومعه `plugin`:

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

### 6.2 الإصدار من معالج عند المضيف

يجب على معالج النقر أن يصدر حدث النجاح المقابل بعد أثره المتزامن:

```js
button.addEventListener('click', function (ev) {
  // ... do the work ...
  document.dispatchEvent(new CustomEvent('nac:action:succeeded', {
    detail: { plugin: 'invoice', action_id: 'invoice.save' }
  }));
});
```

وإن كان العمل غير متزامن فأصدره بعد الحل. وإن فشل العمل فأصدر
`nac:action:failed` مع `{detail: {plugin, action_id,
error: <message>}}`.

سيوفر زمن تشغيل v2.2 الدالة `NAC.bindAction(el, handler, ctx)` التي
تغلف `addEventListener` وتصدر تلقائيا.

### 6.3 لم لا نستخدم حدث النقر نفسه؟

حدث `click` في DOM ينطلق قبل أن يعمل المعالج. وعقد NAC3 يحتاج أن يعرف
متى **تم الأثر**، لا متى بدأ النقر. ومن هنا جاءت عائلة الأحداث
المستقلة.

---

## 7. المنشأ

### 7.1 isTrusted

القيمة `event.isTrusted` تكون `true` في النقرات التي يبدؤها شخص (فأرة
حقيقية، ضغطة مفتاح حقيقية، تنشيط من قارئ شاشة)، و `false` في النقرات
المصنوعة (`element.click()`، أو dispatchEvent على MouseEvent مبني
يدويا، أو الأتمتة).

ويجب على NAC3 أن يظهر ذلك عبر `event.detail.is_trusted` في حدث
النجاح. والمضيفون الذين ينفذون أفعالا حساسة أمنيا (الدفع، الحذف) يمكن
أن يشترطوا `is_trusted === true` وأن يرفضوا النقرات المصنوعة. ويضم
العرض المرجعي `example-v20-full.php` زوج أزرار
(`v20_panel.istrusted_real` و `v20_panel.istrusted_fake`) يبين هذا
الفرق.

### 7.2 البيانات الموقعة بـ HMAC

يمكن للبيان أن يحمل كتلة `provenance`:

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

يحسب زمن التشغيل قيمة HMAC المتوقعة على تسلسل ثابت للبيان (مستثنيا
التوقيع نفسه) ويرفض البيانات التي لا يطابق توقيعها. وتستخدمه
النشرات متعددة المستأجرين لمنع مستأجر من تقليد بيان مستأجر آخر.

### 7.3 نموذج التهديد

انظر `SECURITY.md` لنموذج التهديد الكامل. والنسخة القصيرة:

- NAC3 لا يوثق **المستخدم**. فذلك عمل طبقة التوثيق عندك.
- NAC3 يوثق **البيان** (HMAC).
- NAC3 يميز النقرات الحقيقية من المصنوعة (isTrusted)، فيستطيع المضيف
  أن يرفض الثانية في الأفعال الحساسة.
- NAC3 لا يحمي من وكيل خبيث يعمل بصلاحية المستخدم. فمثل هذا الوكيل
  يستطيع كل ما يستطيعه المستخدم.

---

## 8. مستويات المطابقة

يُكتب المستوى هكذا: **NAC3 Conformance Level 1** أو **2** أو **3**.
واسم المستوى ليس اسم البروتوكول: فيجب على أي مدقق أو تقرير أو دعوى
مطابقة أن يذكر المستوى بالمعرف
`nac3-conformance-level-<1|2|3>` المنشور في
`api/latest/levels.json`، ولا يذكره أبدا باسم معروض. ويسجل القسم 8.1
الأسماء التي كانت تحملها هذه المستويات قبل 2.5.0.

تكون الصفحة عند **NAC3 Conformance Level 1** إذا:

- كان كل عنصر قابل للنقر ينبغي للوكيل أن يستطيع تشغيله يحمل
  `data-nac-id` و `data-nac-role`.
- كل عنصر يحمل `data-nac-role="action"` يطلق
  `nac:action:succeeded` **بعد** أثره -- **إلا عندما يكون ذلك الأثر
  انتقالا يفرغ المستند**، فلا يوجد هناك «بعد»: لا يبقى من يطلق الحدث ولا
  من يسمعه. ويجوز لمثل هذا العنصر أن يطلقه **قبل** الانتقال، وهو ما يتيح
  للوكيل انتظار تأكيد، وعلى المدقق أن يبلغ عن الذين لا يفعلون ذلك
  بوصفهم منتقلين لا فاشلين. (وحتى 2.6 لم يكن لهذا البند استثناء، فصفحة
  أفعالها روابط `<a href>` بسيطة لم تكن تستطيع الوصول إلى المستوى 1
  أصلا -- 31 من أصل 39 فعلا في الصفحة الرئيسية لهذا المشروع نفسه هي من
  تلك الروابط. وكان المدقق المرجعي يفصلها أصلا ويجيب `unverified`؛ وما
  كان ناقصا هو الجملة. التدقيق N-38، أُغلق في 2.7.0.)
- سجلت الصفحة بيان ملحق واحدا على الأقل عبر `NAC.register()`.
- عملت `NAC.click(id)` لكل معرف معلن.

وتكون الصفحة عند **NAC3 Conformance Level 2** إذا كانت فوق ذلك:

- تعلن سطحها **صراحة** في البيان بدلا من ترك استنتاجه من DOM، في أي من
  الشكلين المنشورين: `elements[]` مع `role` في كل مدخلة، وهو الشكل
  القياسي للقسم 4، أو المصفوفات الموروثة `tabs[]` / `fields[]` /
  `actions[]`. (وحتى 2.6 كان هذا البند يسمي المصفوفات الموروثة الثلاث
  وحدها، فكانت صفحة مكتوبة كما يوثق القسم 4 تفشل في المستوى 2 بحسب
  نصه هو -- بما في ذلك الصفحة الرئيسية لهذا المشروع نفسه، وبيانَاها
  يستخدمان `elements[]`. التدقيق N-37، أُغلق في 2.7.0.)
- تقدم `label_i18n` يغطي كل لغات NAC3 العشر، أي 10 لغات، لكل تسمية
  يراها المستخدم.
- تنفذ بدائيات v2.0 الخاصة بالأنظمة القائمة: شجرة النطاق، والالتقاط
  العابر، و autoRegister.watch.
- تنجح في `NAC.validate_global({probe: false})` بصفر نتائج من شدة
  `error`.

وتكون الصفحة عند **NAC3 Conformance Level 3** إذا كانت فوق ذلك:

- تحمل بيانات موقعة بـ HMAC.
- تميز `isTrusted` في الأفعال الحساسة أمنيا.
- تنجح في `NAC.validate_global({probe: true})` بصفر نتائج.

وسطر أوامر حزمة NPM (`npx nac3 validate <url>`) يبلغ عن أعلى مستوى
تبلغه الصفحة. (وتقدم الحزمة الملفين التنفيذيين `nac3` و `nac`؛
وكلاهما يصل إلى سطر الأوامر نفسه.)

### 8.1 أسماء المستويات التاريخية (v2.5)

قبل 2.5.0 كانت المستويات الثلاثة تُكتب `NAC-1` و `NAC-2` و `NAC-3`.
وتلك الأسماء تبعد شرطة واحدة عن اسم البروتوكول `NAC3`، فلم يكن يمكن
تمييز "هذه الصفحة مطابقة لـ NAC-3" من "هذه الصفحة تنفذ NAC3"، ولم يكن
عند الوكيل الذي يُطلب منه الإبلاغ عن مستوى أي نص بلا التباس يبلغ به.

وتبقى الأسماء القديمة مقروءة كأسماء بديلة تاريخية: فملف
`api/latest/levels.json` ينشر كل اسم منها كـ `legacy_display_name`
بجانب المستوى الذي كان يخصه، حتى يبقى ممكنا رد مستند كُتب قبل 2.5.0
إلى مستوى. وهي **ليست** معيارية. أما النص الجديد وخرج المدققين ودعاوى
المطابقة فتستخدم رقم المستوى أو المعرف المنشور.

---

## 9. ترقيم الإصدارات

يتبع NAC3 نظام semver:

- رفع **رئيسي**: تغيير كاسر في الواجهة البرمجية العامة أو في صيغ
  النقل. وعلى الجهات المتبنية أن تعدل الكود.
- رفع **ثانوي**: ميزات جديدة متوافقة مع الماضي. والكود القديم يبقى
  عاملا.
- رفع **ترقيعي**: إصلاح عيوب، أو تغييرات في الوثائق فقط.

سياسة الإبطال: الميزة الموسومة `@deprecated` في الإصدار `X.Y.0` لا
تُحذف قبل `(X+1).0.0`. وتوثق ملاحظات الإصدار كل حذف صراحة.

إصدار حزمة NPM يعكس إصدار المواصفة: فـ `@nac3/runtime@X.Y.Z` ينفذ
NAC3 vX.Y، مع Z مراجعة ترقيعية فوقه. وقد كُتب المثال بعناصر نائبة
بقصد -- فإصدار محدد في هذه الجملة يصير قديما مع الإصدار التالي، وقد حمل
هذا المستند فعلا `2.1.3` مدة طويلة بعد أن تقدمت الحزمة.

### 9.1 نسخ ما قبل الإصدار ووسوم التوزيع

الإصدار الذي يحمل ذيل ما قبل الإصدار (`-alpha.N` أو `-beta.N` أو
`-rc.N`) **ليس** إصدارا منشورا من هذه المواصفة. وهو موجود ليتاح تمرين
تغيير قبل أن يُوعد به.

- **الوسم `latest` لا يشير أبدا إلا إلى إصدار مستقر.** فأمر
  `npm install @nac3/runtime` بلا وسم يجب أن يُحل إلى إصدار بلا ذيل
  ما قبل الإصدار. ومن يتبنى ويثبت الافتراضي لا يستلم أبدا نسخة ما قبل
  إصدار بالخطأ.
- **تُنشر نسخ ما قبل الإصدار تحت وسم توزيع خاص بها** (`alpha`
  و `beta` و `rc`). والانضمام إليها صريح: `npm install
  @nac3/runtime@alpha`.
- **لا شيء في نسخة ما قبل الإصدار وعد.** فأي سطح يُقدم فيها قد يتغير
  أو يزول قبل الإصدار المستقر الذي يحمله. وضمانات الاستقرار في القسم
  10 وضمانات رموز النتائج في القسم 12 تبدأ من الإصدار المستقر.
- **لا تُسحب نسخ ما قبل الإصدار من النشر أبدا**، ولا يعاد وسمها
  كـ `latest` بأثر رجعي. فسجل ما نُشر يبقى مقروءا.

الإصدار المعتمد لزمن التشغيل المرجعي هو الثابت `NAC.version` في
`js/nac.js`، وهو منشور كبيانات أيضا: فملف `api/latest.json` يحمل
مؤشرين منفصلين، `stable` و `prerelease` (وأي منهما قد يكون `null`)،
وكل منتج منشور يحمل حقل `channel` الخاص به. فالمستهلك الذي يشترط عقدا
مستقرا يقرأ حقلا واحدا ويرفض، بلا نص إصدار يحلله وبلا وسم يثق به.

---

## 10. المدققون

### 10.1 زمن التشغيل: `NAC.validate_global()`

يمشي على DOM الحي وعلى البيانات المسجلة، ويرجع **كائنا من مجموعات
مسماة** -- مجموعة لكل شرط، وكل مجموعة مصفوفة من النتائج. ومنذ 2.5.0
تحمل كل نتيجة في كل مجموعة `code` و `severity`، فيستطيع تكامل CI أن
يوقف على رمز دون تحليل أي رسالة:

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

الأكواد، ودرجة خطورة كل منها وما يجب فعله تجاهه، منشورة
كبيانات في `api/latest/findings.json` تحت `global_buckets`. أكواد
الملاحظات مستقرة بين إصدارات التصحيح؛ والأكواد الجديدة لا تأتي إلا مع
القفزات الصغرى، ولا يُعاد استخدام كود لحالة أخرى أبدًا (القسم 12،
الوعد 4). وقد وصلت الأربعة الأخيرة في 2.7.0 ولا يُبلَّغ عنها إلا عند
الطلب من المدقق أن يسبر.

**`gated` ليست سلة ملاحظات.** فالعنصر الذي يعلن ما يفتحه ملتزم
بالعقد لا ناقض له، ولذلك تُستثنى `gated` من `ok` ومن `has_errors`
ومن حدّ "صفر ملاحظات" في مستوى المطابقة 3 (القسم 8). وإنما يُبلَّغ
عنها لأن الوكيل الذي يقرأ تقرير التحقق هو بالضبط من يحتاج أن يعرف أن
معرّفًا يراه يستلزم فتح لوحة أولًا.

**الخيار `probe` (2.7.0).** القيمة `probe: false` هي الافتراضية، وهي
كل ما كانت تفعله 2.5: مقارنة البيانات المسجلة بالمعرّفات الموجودة في
DOM، وهي مقارنة بين قائمتين. أما `probe: true` فيسأل أيضًا إن كان كل
عنصر معلن قابلًا «للتشغيل»، وهذا السؤال هو ما تجيب عنه المجموعتان
الجديدتان: `ambiguous` -- المعرّف نفسه على أكثر من عقدة، فيحله
`find()` بترتيب المستند، وإعادة ترتيب الوسم تغيّر ما يفعله الوكيل --
و`unreachable` -- مثبَّت، لكنه خلف `aria-hidden="true"`، أو خلف
`inert`، أو غير معروض، وهو تحديدًا ما يرفضه `NAC.click()` بـ
`NacError('hidden')`. والسبر يقرأ DOM والنمط المحسوب؛ لا ينقر شيئًا
ولا يغيّر شيئًا. وحتى 2.6 كان زمن التشغيل المرجعي يعلن هذه الدالة «بلا
معاملات» ويتجاهل `probe` تمامًا، فكان تحقق المستوى 3 في القسم 8 هو
تحقق المستوى 2 بحد أصرم، لا الفحص الأعمق الذي توحي به الجملة (التدقيق
N-35، أُغلق في 2.7.0).

**الإصدارات قبل 2.5.0 لم تكن تربط أي رمز بهذه المجموعات**، وكان هذا
القسم يصف مصفوفة مسطحة من النتائج لم يرجعها زمن التشغيل المرجعي أبدا
(التدقيق N-14 و N-34).

**تغيير في السلوك في 2.5.0 (التدقيق N-33).** قبل 2.5.0 كان الجامع
الذي يقف خلف هذا المدقق يقرأ مجموعات البيان القديمة وحدها (`actions`
و `fields` و `tabs` و `kpis` و `charts`، مفتاحها `nac_id`) ولا يقرأ
أبدا الشكل المعياري `elements: [{ id }]` من القسم 4. ولذلك كان، أمام
بيان مكتوب على الصورة الموثقة، يبلغ `total_ids: 0`، ويسرد كل عنصر
معلن كيتيم، ولا يستطيع الإبلاغ عن تكرار ولا عن معرف غير مركب ولا عن
خرق لاصطلاح إطلاقا، ومع ذلك يجيب `ok: true`. ومن 2.5.0 فصاعدا يُقرأ
الشكلان. والمضيف الذي كان يوقف CI عنده على `has_errors` قد يرى أول
فشل بعد الترقية: وذاك إيجاب صحيح كان موجودا دائما، لا قاعدة جديدة.

### 10.2 سطر الأوامر: `npx nac3 validate <target>`

يغلف `validate_global` ويضيف إليه تدقيقا ساكنا لتوافق HTML مع البيان.
ورموز الخروج:

- `0` -- لا نتائج بشدة >= الحد المضبوط.
- `1` -- هناك نتائج.
- `2` -- الهدف نفسه فشل في التحميل.

مفيد في CI: `npx nac3 validate ./dist/index.html --severity=error`.
وتعرض الحزمة سطر الأوامر باسمين تنفيذيين، `nac3` و `nac`؛ فاستخدم ما
لا يتعارض مع أداة أخرى في PATH عندك.

---

## 11. النظام حول NAC3

NAC3 طبقة عقد. ولتحويل صفحة مطابقة لـ NAC3 إلى تطبيق يُقاد بالصوت
تحتاج أيضا إلى:

1. **مصدر لتحويل الكلام إلى نص** (أداة SpeechRecognition في المتصفح،
   أو واجهة Whisper، وغيرها).
2. **وسيط نماذج لغة** يأخذ نص المستخدم + لقطة `NAC.describe()` عن
   الصفحة + تلميح i18n، ويصدر أفعالا مبنية:
   `[{kind: 'click', nac_id: 'X'}, {kind: 'fill', nac_id: 'Y',
   value: 'Z'}]`. انظر `guides/LLM_WIRING.md`.
3. **عميل محادثة** يحمل الحوار ويرسل الأفعال. والمرجع هو
   `js/nac-chat-client.js`.
4. **مصرفا لتحويل النص إلى كلام** للأجوبة المنطوقة (أداة
   SpeechSynthesis في المتصفح، أو ElevenLabs، وغيرها).

NAC3 يوحد شكل دخل وخرج الخطوة 2 وحدها (لقطة `NAC.describe()` + شكل
الأفعال). أما الخطوات 1 و 3 و 4 فهي خارج المواصفة؛ وتركبها كما تحب.

### 11.1 المساعد الذي بلا شاشة يمر عبر الوسيط (v2.7)

من يتصل بلا شاشة -- نظام رد صوتي على الوب، مساعد مدمج في جهاز، مشغل
صوتي لا صفحة مفتوحة لديه -- يستخدم القطع الأربع نفسها. يتغير شيئان
بالضبط، وليس أي منهما بنية جديدة:

1. **مدخل الخطوة 2 هو البيان.** لا توجد صفحة لتصويرها، فلقطة القدرات
   هي `NAC.describePlugin(slug)` مع الحالة المعلنة مقروءة بـ
   `NAC.read` -- لا `NAC.describe()`. والعناوين والتلميحات والمعاملات
   والوحدات في 15.11 هي ما يجعل تلك اللقطة قابلة للنطق، ولهذا هي
   موجودة.
2. **الموزع يستخدم `NAC.call` / `read` / `subscribe`** حيث كانت صفحة
   ستستخدم `click` / `fill` / `tab`. يتغير الفعل؛ ولا يتغير العقد.

مخرج الخطوة 2 لا يتغير: الشكل المبني نفسه للنية. والخطوتان 1 و4 --
المميز والمركب الصوتي -- تبقيان خارج هذه المواصفة، وهذا القسم لا
يدخلهما.

التطبيق على الطرف الآخر يجب أن يكون في الملف التعريفي بلا شاشة
(القسم 19) حتى يكون النداء قابلا للتدقيق أصلا: فبلا مستند وبلا مصرف
أحداث لا يوجد من يستقبل سطر المنشأ، و19.4 يرفض بدلا من أن يعمل بلا
شاهد.

المرجع: `demos/v27-headless-voice/voice-broker.mjs`، وترويسته تقول أي
القطع الأربع يستبدلها نشر حقيقي وأيها يبقيها. قرار المالك D-26
(2026-11-25) كتب هذا الباب؛ وقد كان موجودا قبل ذلك، غير موثق.

---

## 12. ضمانات الاستقرار

ما تعد به هذه المواصفة:

1. مجموعة الأدوار المعيارية في القسم 1 لن تصغر. ويمكن إضافة أدوار
   جديدة في الإصدارات الثانوية.
2. عائلة الأحداث في القسم 6 لن يُغير اسمها. ويمكن إضافة أحداث جديدة في
   الإصدارات الثانوية.
3. أفعال `NAC.click` و `NAC.fill` وغيرها لن تغير شكلها في الإصدارات
   الثانوية. ويمكن أن تظهر حقول اختيارية جديدة في `opts`.
4. رموز نتائج `validate_global` لن يُعاد استخدامها لشروط مختلفة عبر
   الإصدارات الثانوية. ومنذ 2.5.0 تحمل كل مجموعة في ذلك المدقق رمزا،
   وكلها منشورة مع شدتها في `api/latest/findings.json`: فقارن إصدارين
   منشورين، ورمز أُعيد استخدامه سيظهر بلا قراءة أي مصدر.

وما **لا** تعد به هذه المواصفة:

1. الصياغة الحرفية لرسائل الخطأ (فهي نصوص من فهرس i18n؛ وقد تتبدل
   ترجماتها).
2. استراتيجية DOM في إيجاد العناصر (`querySelector` اليوم؛ وقد تنتقل
   لاحقا إلى فهرس أسرع).
3. التنظيم الداخلي لمخزن البيانات المؤقت. فعامل البيانات كأنها للكتابة
   فقط من جهة المضيف، وللقراءة فقط من جهة الوكيل.

---

## 13. أسئلة مفتوحة

تُتابع **هنا**، في هذا القسم. وكانت مراجعة سابقة تسمي هذا "أسئلة
مفتوحة (تُتابع على حدة)" ولم تقل قط أين كان ذلك "على حدة"؛ ولم يكن
هناك سجل آخر. والسؤال الذي يصل إلى قرار يخرج من الجدول أدناه ويدخل في
القسم الذي يؤثر فيه. والسؤال الذي يصير مقترحا محددا يحصل على RFC،
وتلك موثقة في [`rfcs/README.md`](rfcs/README.md)، وعمليتها في
[`CONTRIBUTING.md`](CONTRIBUTING.md).

كل سطر يحمل الإصدار الذي قُيم فيه آخر مرة، حتى يميز القارئ سؤالا حيا من
سؤال متروك. **ولا يحمل أي سطر إصدارا مستهدفا**: فالوعد المؤرخ الذي
يتجاوز تاريخه أسوأ من وعد بلا تاريخ، وهذا هو الخطأ الذي كان القسم 5
يرتكبه بشأن `payload_schema`.

| السؤال | الحالة | آخر تقييم | أين يقف الأمر |
|----------|-------|---------------|-----------------|
| هل ينبغي أن يُحل `data-nac-role="navigation"` يوما إلى تبويب؟ | **قرار: لا** | v2.5 | قُرر في 2.2.0 وفُرض منذ ذلك الحين: فالمعرف ببادئة `tab.` مع الدور `navigation` يرفع `tab_id_manifest_role_drift`، ومع `STRICT_VALIDATION` (افتراضيا `true` منذ 2.3.0) ترمي `NAC.register`. و `tab_by_label` لا تحل التبويبات إلا من `m.tabs[]` و `elements[role=='tab']`. والدور `navigation` منطقة علامة، لا لوحة قابلة للتبديل أبدا. انظر القسمين 1 و 10. |
| هل ينبغي أن تقبل `NAC.click()` معرفات نسبية (مثل `'./save'`)؟ | **مفتوح، غير منفذ** | v2.5 | المحلل يطابق `data-nac-id` مطابقة تامة ويحدد النطاق بالملحق: الملحق النشط، أو ما في `opts.plugin`. وذلك التحديد يغطي أصلا الحالة التي كان السؤال يطلبها (`NAC.click('save', {plugin:'invoice'})`)، فالضغط نحو صيغة نسبية ضعيف ولا شيء جار. وحسم هذا يعني إضافة نحو للمسارات إلى القسم 2، وهو القسم الذي تُعلن فيه المعرفات معتمة في نظر زمن التشغيل. |
| هل ينبغي أن تدعم البيانات الوراثة / التوسيع بين الملحقات (بيان أساس يوسعه مستأجر)؟ | **مفتوح، مرشح للرفع الرئيسي القادم** | v2.5 | غير منفذ. **ولا يُخلط بالقسم 15**: فذاك "عقد توسيع الملحق" وقد صدر في v2.5، وهو آلية توجيه إلى backend (`registerPlugin` / `call` / `read` / `subscribe`)، لا وراثة بيانات. والسؤال هنا عن بيان يُشتق من بيان آخر، وهذا يلمس قواعد تفرد المعرفات في القسم 2، ولهذا يبقى محفوظا لرفع رئيسي. |
| هل ينبغي إرساء إلزام `payload_schema` رسميًا وتشغيله؟ | **قرار: لا -- يبقى إعلاميًا** | v2.7.0 | تقرر في 2.7.0 (D-15)، بعد ثلاثة إصدارات مفتوحًا وبلا تاريخ. ثلاثة أسباب مرتبة بالوزن. (1) لا يستطيع الوكيل أن يميز مضيفًا يتحقق من آخر لا يتحقق، فمخطط تُلزِم به «بعض» بيئات التشغيل أسوأ من مخطط لا تُلزم به أي واحدة: على الوكيل أن يتحقق قبل الإرسال في الحالتين، وهو ما يقوله له القسم 5 أصلًا. (2) تشغيل الإلزام يجعل كل بيان قائم في الميدان مرشحًا للرفض عند الترقية: فالحقل كان يُقبل ولا يُتحقق منه منذ 2.3، فلم يكن مخطط أحد مضطرًا أن يكون صحيحًا. (3) القواعد مجموعة فرعية بشكل JSON-Schema تحديدًا كي لا يضطر زمن التشغيل إلى حمل مدقق؛ وإرساؤها رسميًا ينقض ذلك. والمضيف الذي يريد التحقق من الحِمل يفعل ذلك في مستمعه `nac:action:requested`، حيث لديه أيضًا سياق التطبيق الذي لا يملكه المخطط. |
| هل ينبغي أن تحمل نتائج `validate_global()` رمزا من الفهرس المنشور؟ | **قرار: نعم، صدر في 2.5.0** | v2.5 | كل بند في كل مجموعة يحمل `code` + `severity`، فالوعد 4 في القسم 12 يغطي الآن مجموعة حقيقية بدل مجموعة خالية. والرموز الخمسة منشورة تحت `global_buckets` في `api/latest/findings.json`، والمولد **يقرؤها** من حالة اختبار تستفز كل مجموعة، بدل أن يكتبها يدويا: فالنسخة السابقة كانت تكتب `code: null` لمجموعة تحمل رمزا منذ 2.5.0، وتنشر الدعويين في الملف نفسه. وبناء حالة الاختبار تلك هو أيضا ما كشف التدقيق N-33: فالمدقق لم يكن يرى بيانا مكتوبا بالشكل المعياري. انظر 10.1. |

---

## 13.5 الإدارة

يرعى NAC3 حاليا فريق Yujin. والمواصفة والوثائق وزمن التشغيل المرجعي
كلها منشورة تحت Apache-2.0. (وكان زمن التشغيل موسوما بـ MIT في زمن
المستودعين قبل 2.5؛ ثم وُحد على Apache-2.0 في كل منتجات NAC3 عند
الدمج في 2026-05-23. انظر `LICENSE` و `runtime/LICENSE`.) وتتعهد
Yujin بنقل NAC3 إلى مؤسسة محايدة (مجموعة مجتمعية في W3C، أو
Linux Foundation، أو هيئة صناعية مكافئة) متى صار التبني مبررا لإدارة
محايدة. وحتى ذلك الحين تتبع تغييرات المواصفة عملية RFC الموثقة في
`CONTRIBUTING.md`، مع فترة تعليق عام لا تقل عن 14 يوما لأي تغيير يمس
الواجهة البرمجية العامة أو صيغ النقل.

إلى الجهات المتبنية: الترخيص الموحد تحت Apache-2.0 يضمن بقاء المواصفة
وزمن التشغيل بعد أي تغير في وضع Yujin كشركة. فتستطيع أن تفرع أيهما
شئت، وأن تشغل أيهما شئت، وأن تنشر أيهما شئت، اليوم وبعد أن نزول. وهذا
المستند يسجل ذلك التعهد حتى يكون الطريق إلى هذا البقاء صريحا لا ضمنيا.

---

## 14. التنفيذ المرجعي

التنفيذ المعياري هو زمن التشغيل المرجعي الموزع كحزمة NPM باسم
`@nac3/runtime`. والمصدر المعياري للإصدار هو ثابت زمن التشغيل نفسه
`NAC.version`، المنشور كبيانات في `api/latest.json` (انظر القسم
9.1). وهذا القسم لا يعيد ذكر رقم إصدار بقصد: فقد كان يحمل
`2.5.0-alpha.5` بينما كانت الحزمة قد تقدمت أصلا، وهذا من صنف العيب
نفسه الذي أُزيلت بسببه الأمثلة القديمة من القسمين 5 و 9. وهو يقدم:

- `js/nac.js` -- زمن التشغيل الأساسي: الواجهة العامة الآمرة +
  الاستبطانية من القسم 5 (click/fill/select/tab،
  click_by_verb/tab_by_label، invoke/utter، edit_field،
  setCapabilities، syncPlugin، request_authority/confirm_action،
  registerPlugin/call/read/subscribe، narrate/context/tree،
  expect/diff، describe، validate_global، ...). منشور كمدخل
  `main`/`module`/`browser` للحزمة (`dist/nac.mjs`).
- `js/nac-v2-extensions.js` -- بدائيات الأنظمة القائمة + جداول
  البيانات، وهي تتعلق بـ `window.NAC` نفسه بعد تحميل الأساس: شجرة
  النطاق، و autoRegister، والالتقاط العابر، و HMAC، وشهادة
  isTrusted، وفهرس i18n (`t`/`locale`)، وكل عائلة
  `registerDataTable` / `dt_*` لجداول البيانات (القسم 5.3). منشور
  كـ `@nac3/runtime/extensions` (`dist/nac-v2-extensions.mjs`).
  وزمن التشغيل الأساسي **لا** يحمل سطح `dt_*`؛ فحمّل هذه الوحدة
  لتحصل عليه.
- `js/nac-chat-client.js` -- عميل محادثة مرجعي يوصل الصوت + نموذج
  اللغة + المرسل. منشور كـ `@nac3/runtime/chat-client`.

وتعرض الحزمة أيضا سطر أوامر باسمي التنفيذ `nac3` و `nac`
(`dist/cli.js`، القسم 10.2).

والتنفيذات الأخرى مرحب بها (Python لمنفذي الأتمتة الأصليين، و Rust
للوكلاء المدمجين، وغيرها). فالمرجعية للمواصفة، لا لكود JS.

---

## 15. عقد توسعة الإضافات -- أسطح canvas و API (v2.5، موسع في v2.6 و v2.7)

تفترض الأقسام 1-14 أن السطح الذي يهم الوكيل هو **DOM**. فكل عنصر له
عنوان يحمل سمة `data-nac-id`، وكل فعل ينطلق عبر `el.click()`، وكل
قراءة حالة تأتي من `el.getAttribute(...)`. وهذا يصلح للتطبيقات التي
يعيش إطارها **ومحتواها** في عقد DOM.

وهو لا يصلح للتطبيقات التي يكون جزء من سطحها **canvas** (مثل
LibreOffice / Collabora Online، و Figma، و Excalidraw، و Miro، وأي
محرر WebGL مصنوع في البيت). فقد يبقى الإطار من DOM (أشرطة أدوات،
حوارات)، لكن الأوامر كثيرا ما تحتاج أن تمر عبر الواجهة البرمجية
العامة للتطبيق نفسه (postMessage، أو SDK الملحقات، أو جسر السكربتات)،
وقد لا تكون الحالة مقروءة من DOM إطلاقا.

يضيف v2.5 طاقما صغيرا من البدائيات يتيح لملحق NAC3 أن يعلن عقد التوجيه
الخاص به نحو تلك الأسطح. ويبقى زمن التشغيل محايدا تجاه أي تطبيق بعينه
-- فهو لا يتعلم الحديث مع تطبيق إلا بقراءة بيان الملحق.

لا تضيف v2.6 أي طريقة جديدة للوصول إلى تطبيق: فخلفيات 15.4 تغطي
بالفعل ما هو موجود. ما تضيفه هو النصف الذي كان ناقصا كي تعيش إضافة في
مستودع خاص بها -- كيف يجد وكيل إضافة لم يسجلها هو بنفسه (15.10)، وكيف
يفهم ما تأخذه أفعالها (15.11)، ومصدر أحداث حقيقي ليس postMessage
(`emitter-listen`، 15.4)، والمديان اللذان كانا ينقصان `sdk-call` (كائن
واجهة برمجية خارج `window`، ووسائط موضعية)، وقاعدة الفشل المغلق لمراقب
لا شيء لديه ليراقبه، ومساحة رموز معلنة لأخطاء الإضافة نفسها (15.9).
البيان المكتوب على أساس v2.5 لا يحتاج إلى أي تغيير.

و v2.7 لا تضيف بدائية أيضا، ولا حقلا في البيان. ما تضيفه هو 15.12: أي سطح
يدخل من أي باب من الأبواب الثلاثة، ولماذا -- حتى يجد المتبني الذي يأتي بجدول
مُحاكى، أو خريطة، أو مشغّل، أو ملف PDF مضمَّن، أو مشهد ثلاثي الأبعاد، حالته
مسمّاة بدلا من أن يستنتجها من الصمت. ولا يتغير شيء من عمل بيان مكتوب على
v2.5 أو v2.6.

### 15.1 لماذا طاقم بدائيات جديد

الدالة `NAC.click(id)` التي لا تعرف غير DOM لا تستطيع:

- إرسال postMessage باسم `Send_UNO_Command` إلى iframe لـ Collabora
  موضوع في صندوق رمل.
- نداء `figma.currentPage.selection = [...]` داخل صندوق رمل ملحقات
  Figma.
- استدعاء `excalidrawAPI.setElements(...)` على ref في React.
- قراءة ما إذا كان العريض مفعلا على المنتقى الحالي في Collabora (فشريط
  الأدوات يعكسه؛ و canvas يخفيه).

والعلاج **ليس** توسيع `NAC.click` بحدسيات لاكتشاف الـ backend. العلاج
هو إضافة فعل صريح ومحايد يأخذ slug الملحق ومسار الفعل، ويترك لبيان
الملحق أن يعلن كيف يُوجَّه ذلك الفعل.

### 15.2 العمليات الأولية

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

- الدالة `registerPlugin(slug, manifest)` تسجل ملحق v2.5. ويمكن
  لـ `slug` واحد أن يظهر في سجل بيانات DOM (القسم 5) وفي سجل
  امتدادات v2.5 معا؛ فالسجلان يتعايشان. ونداءات v2.5 لا تُحل إلا عبر
  سجل v2.5.
- الدالة `call` تنادي فعلا معلنا. والتوجيه يختاره البيان، لا الوكيل.
  وتُحل بما أرجعه الـ backend (وهو غالبا `undefined` /
  `{ok: true}`)؛ وترفض بـ `NacError` إن كان الفعل مجهولا، أو فشل
  الـ backend، أو كان شكل الجواب غير صحيح.
- الدالة `read` ترجع قيمة حالة معلنة. ويمشي زمن التشغيل على سلسلة
  احتياطات الحالة بالترتيب المعلن ويرجع أول مصدر يُحل؛ ولا يرفض إلا
  حين تفشل كل مصادر السلسلة.
- الدالة `subscribe` تعلق منصتا على حدث معلن. وترجع مقبضا يمرره
  المنادي إلى `unsubscribe` للتنظيف. ويمكن للأحداث أن تستند إلى مصدر
  أحداث حقيقي في الأعلى، أو أن تكون مصنوعة بالاستفتاء الدوري /
  MutationObserver -- والبيان يعلن أيهما.

- `plugins()` تعيد واصفا لكل إضافة v2.5 مسجلة، مرتبة حسب المعرف
  النصي؛ و`describePlugin(slug)` تعيد واحدا. كلتاهما للقراءة فقط:
  الواصف نسخة، فلا يستطيع المستدعي الوصول عبره إلى السجل الحي (القسم
  15.10).
- `registerApiHandle(name, obj)` تنشر كائن واجهة برمجية تحت اسم يستطيع
  البيان أن يشير إليه عبر `handle`. الكائن نفسه لا يدخل البيان أبدا --
  تبقى البيانات JSON خالصا.

- `profile(slug)` يجيب عما إذا كانت إضافة مسجلة تحتاج مستندا أصلا،
  مقيسا من ارتباطاتها لا من دعواها (القسم 19.1). و`setEventSink(fn)`
  ينصب القناة الوحيدة التي ليست DOM، فتبقى عائلة `nac:plugin:*` حية حيث
  لا مستند؛ و`provenanceStatus()` يبلغ أي القنوات حية ويعد كل سطر لم
  يصل إلى أي منها (القسم 19.4). والأربعة متزامنة: تقرأ أو تكتب حالة
  محلية ولا تصل إلى أي سطح.

`call` و`read` و`subscribe` تصل إلى سطح، ولذلك فهي غير متزامنة (تعيد
Promise). أما `unsubscribe` و`plugins` و`describePlugin` وسجل المقابض
فلا تمس إلا حالة محلية، ولذلك فهي متزامنة؛ و`unsubscribe` فوق ذلك
عديمة الأثر عند التكرار.

### 15.3 شكل بيان الملحق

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

البيانات JSON خالص (بلا دوال رد JS). وتولدها Forge و Sumi وأي أداة
قادمة كبيانات؛ وزمن التشغيل يفسر أسماء الـ backend من معجم ثابت.

للأفعال والأحداث **ارتباط واحد بالضبط**. وللحالة **مصفوفة مرتبة** من
الارتباطات: فيمشي زمن التشغيل على السلسلة بالترتيب، ويرجع أول مصدر
نجح في الحل.

و`headless` (v2.7) اختياري كذلك، وإعلانه هو الطريق الوحيد إلى الملف
التعريفي في القسم 19 -- ولا يستنتج أبدا. فإذا أعلن، فحص كل ارتباط عند
التسجيل في مقابل الملف التعريفي (19.1)؛ وإذا غاب، تصرف البيان تماما كما
كان في 2.5 و2.6.

كل حقل موسوم بـ `v2.6` اختياري: البيان المكتوب على أساس v2.5 يبقى
صالحا بلا تغيير. وما ليس اختياريا هو أن يكون سليم البنية حين يعلن --
فـ `label` ليست سلسلة نصية، أو مدخلة `params` من نوع خارج المفردات
أعلاه، ترفض عند التسجيل بـ `invalid` (القسم 15.11).

### 15.4 معجم الـ backend

| النوع | يُستخدم لأجل | الحقول المطلوبة |
|------|----------|-----------------|
| `postmessage` | فعل: إرسال رسالة إلى iframe عبر `postMessage`. | `target` (منتقي CSS لـ iframe المستقبل)، `message` (نص MessageId)، `values` (كائن حرفي يُعبأ بالوسائط)، `values_from_args` (مصفوفة اختيارية بمفاتيح وسائط تُمرر كما هي) |
| `postmessage-listen` | حدث: الإنصات إلى `MessageId` وارد محدد على `window.message`. | `source` (منتقي CSS لـ iframe تُصفى به الأصول؛ وإن أُهمل قُبل أي أصل)، `message` (قيمة MessageId المطلوب مطابقتها)، `extract` (معجم الاستخراج على بيانات الرسالة) |
| `sdk-call` | فعل أو حالة: استدعاء أو قراءة دالة / خاصية JS معروضة على `window` أو على مقبض واجهة برمجية مسجل (إضافة Figma، واجهة Excalidraw، نسخة خريطة). | `path` (مسار منقوط، مثل `figma.currentPage.selection`)، `mode` (`assign` لضبط المسار على قيمة الوسائط، `invoke` لاستدعائه كدالة، `read` لإعادة القيمة الموجودة عند المسار)، ومن v2.6: `handle` (اختياري -- اسم كائن مسجل بـ `NAC.registerApiHandle`؛ يسار على `path` مقابل ذلك الكائن بدل الكائن العام، وهكذا يوصل إلى واجهة برمجية لا تحط أبدا على `window`)، `args_order` (اختياري -- مصفوفة من أسماء الوسائط تتهجى قائمة الوسائط الموضعية، بحيث يصير توقيع مثل `map.setView(center, zoom)` قابلا للتعبير؛ وبدونه يسافر كائن الوسائط كوسيط واحد، وهو ما يفعله كل بيان من v2.5) |
| `script-bridge` | فعل أو حالة: نداء جسر السكربتات في تطبيق (مثل `CallPythonScript` في Collabora، أو جسر UNO في LibreOffice، أو Google Apps Script). | `bridge` (معرف خاص بالـ backend، مثل `collabora.python`)، `script` (معرف السكربت)، `function` (اسم الدالة المطلوب تشغيلها)، `args` (كائن حرفي يُعبأ بوسائط النداء)، `response_match` (للحالة: قيمة MessageId للجواب الذي يُنتظر)، `timeout_ms` (اختياري، افتراضيا 5000) |
| `dom-mirror` | حالة: القراءة من عنصر DOM تعكس سمته / صنفه / نصه حالة داخلية في canvas (مثل زر في شريط الأدوات يُبرز حين يكون تنسيقه مفعلا على المنتقى الحالي). | `selector` (منتقي CSS للاستعلام)، `extract` (معجم الاستخراج، انظر 15.5) |
| `same-origin-window` | حالة: القراءة من `iframe.contentWindow.<path>` حين يكون iframe من الأصل نفسه. ويكتشف زمن التشغيل اختلاف الأصل فينزل إلى الاحتياط التالي. | `target` (منتقي CSS لـ iframe)، `path` (مسار بنقاط داخل `contentWindow`) |
| `synthetic-mutation` | حدث: تركيب حدث بمراقبة تغيرات DOM على مصدر حالة واحد أو أكثر، وإعادة البث حين تتغير القيمة المراقبة. | `observe` (مصفوفة مسارات حالة للمراقبة؛ يستدعي زمن التشغيل `read` على كل منها ويقارنها عبر التغيرات)، `throttle_ms` (اختياري، 100 افتراضيا)، `root` (اختياري، v2.6 -- محدد CSS لحاوية تراقب بدل عقد المرآة نفسها؛ انظر قاعدة الفشل المغلق أدناه) |
| `synthetic-poll` | حدث: صناعة حدث باستفتاء مصادر الحالة دوريا. | `observe` (مصفوفة بمسارات الحالة)، `interval_ms` (افتراضيا 250) |
| `emitter-listen` | حدث (v2.6): الإنصات إلى مصدر أحداث حقيقي ليس postMessage -- باث أحداث JS تعرضه مكتبة (`map.on('moveend')`، `video.addEventListener('timeupdate')`، و`pagechanging` في pdf.js، و`onresult` في مميز الكلام). | `event` (إلزامي -- اسم الحدث في المكتبة)، `handle` (اختياري -- مقبض واجهة برمجية مسجل ينصت عليه)، `path` (اختياري -- مسار منقوط حتى الباث؛ يحل مقابل المقبض إن أعلن واحد، ومقابل الكائن العام إن لم يعلن؛ وحذفه يعني أن المقبض نفسه هو الباث)، `method` / `off_method` (اختياري -- اسما دالتي الاشتراك / إلغاء الاشتراك؛ وعند حذفهما يكتشف زمن التشغيل `on`/`off` أو `addEventListener`/`removeEventListener` أو `addListener`/`removeListener`، بهذا الترتيب)، `extract` (لغة استخلاص اختيارية على الحمولة التي تسلمها المكتبة للمنصت)، `observe` (مصفوفة اختيارية من مسارات الحالة: بدل الحمولة الخام، يعيد زمن التشغيل قراءة تلك الحالات لحظة وقوع الحدث فتصل رد النداء تلك اللقطة -- وهي الصورة المفيدة لسطح متصل، حيث يقول الحدث "لقد تحرك" وتقول الحالة إلى أين) |

يجب أن ينفذ زمن التشغيل كل backend كمرسل مكتف بذاته
(`dispatch(binding, args, context) -> Promise<value>`). وإضافة نوع
backend جديد إلى المواصفة تقتضي رفع إصدار المواصفة؛ وأزمنة التشغيل
التي تتجاهل الـ backend المجهولة يجب أن ترفض البيانات التي تعلنها (لا
تجاوز صامت).
`emitter-listen` هو سبب كون هذه الوثيقة 2.6 لا 2.5.3.

**قاعدة الفشل المغلق لمراقب لا شيء لديه ليراقبه (v2.6).**
تحل `synthetic-mutation` كل مسار حالة مراقب إلى عنصر DOM الذي يختاره
ارتباطها الأساسي `dom-mirror`. وحين لا يطابق محدد أي عنصر، يجب على
`subscribe` أن ترفض بـ `backend_target_missing`، مسمية مسارات الحالة
والمحددات التي لم تحل. ولا يجوز لها أن تعيد مقبضا: فالاشتراك الذي لا
يراقب شيئا يحل بنجاح ثم لا ينطلق أبدا، وهذا بالضبط هو الضرر الصامت
الذي وجد هذا البروتوكول لإزالته -- وحتى 2.5.2 كان هذا ما يفعله زمن
التشغيل المرجعي.

البيان الذي يظهر عقده المراقب ويختفي بوجه مشروع -- صف في شبكة
افتراضية، لا يوجد إلا ما دام مدفوعا داخل المشهد -- يعلن `root`: حاوية
تعمر أطول من العقدة. عندئذ يراقب زمن التشغيل تلك الحاوية بـ
`subtree: true` ويعيد حل المحددات عند كل تغير، فالاشتراك المأخوذ بينما
كانت العقدة غائبة ينطلق حين تركب العقدة. و`root` نفسه يجب أن يحل،
للسبب ذاته. وحين يبدأ اشتراك ولا شيء يقرأ، ثم تصير الحالة المراقبة
قابلة للقراءة، فذلك الانتقال هو في ذاته بث: الخطوة من المجهول إلى
المعلوم هي التغير الذي ينتظره المستدعي. وما دامت حالة مراقبة غير قابلة
للقراءة فلا يبث أي حدث، ولذلك فالبيان الذي يكون الغياب فيه ذا معنى
يعلنه بوصفه بيانات -- مستخلص `present`، أو ارتباط احتياطي في السلسلة.

### 15.5 معجم الاستخراج المصغر

كثيرا ما تحتاج backend الحالة و backend الحدث `postmessage-listen` أن
تنتزع حقلا من كائن أكبر. ويحمل زمن التشغيل معجما تعريفيا صغيرا جدا حتى
تبقى البيانات JSON فقط:

| الصيغة | المعنى | مثال دخل -> خرج |
|--------|---------|-------------------------|
| `field.path.to.value` | المشي على مسار بنقاط. | `{a:{b:1}}` مع `a.b` -> `1` |
| `attribute:NAME` | في DOM فقط: قراءة `el.getAttribute(NAME)`. | `<i data-x="hi">` مع `attribute:data-x` -> `'hi'` |
| `text` | في DOM فقط: قراءة `el.textContent`. | `<span>hi</span>` مع `text` -> `'hi'` |
| `classList.contains:CLASS` | في DOM فقط: `el.classList.contains(CLASS)` -> منطقي. | `<button class="active">` مع `classList.contains:active` -> `true` |
| `value` | في DOM فقط: قراءة `el.value`. | `<input value="x">` مع `value` -> `'x'` |
| `present` | في DOM فقط: ترجع `true` إن حل المنتقي عنصرا، و `false` إن لم يحل. | المنتقي طابق -> `true` |

التركيب غير مدعوم في v2.5؛ فالمستخرج هو بالضبط أحد السطور أعلاه. وأي
بيان يحتاج تحويلا معقدا يعلن `script-bridge` بدلا من ذلك.

### 15.6 دلالة سلسلة الاحتياطات في `state`

الحقل `state[path]` مصفوفة من الارتباطات. وتمشي
`NAC.read(plugin, path)` على المصفوفة بالترتيب. ولكل ارتباط:

1. ينادي زمن التشغيل مرسل الـ backend.
2. إن حُل المرسل بقيمة (ومنها `false` و `0` والنص الفارغ، لكن **ليس**
   `undefined`) أرجعت `read` تلك القيمة.
3. وإن رفض المرسل أو حُل بـ `undefined` تقدم زمن التشغيل إلى الارتباط
   التالي في المصفوفة.
4. وإن لم ينتج أي ارتباط قيمة رفضت `read` بـ
   `NacError('state_unreadable', ...)`، ويحمل فيه
   `err.attempts: [...]` مدخلا لكل backend جُرب، بصيغة
   `{backend, reason}`.

والعلة: السلسلة تسجل ترتيب تفضيل من كتب البيان. فالمصدر الأسرع والأرخص
والأحدث يُعلن أولا؛ والاحتياطات تتدرج هبوطا بلياقة. ولا يختار زمن
التشغيل أبدا، في صمت، مصدرا أدنى أولا.

### 15.7 منشأ الأفعال المصنوعة

كل إرسال من `NAC.call` يصدر حدث `nac:plugin:invoked` على `document`
بعد أن يرجع الـ backend. وحمولة التفصيل:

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

والشكل نفسه يسري على `nac:plugin:read` (بعد `read`) وعلى
`nac:plugin:event` (إعادة إصدار حدث مصنوع). والحقل `source` قيمته
الافتراضية `'agent'`؛ والمضيفون الذين يغلفون زمن التشغيل بواجهة
للمستخدم يمكن أن يستبدلوها عبر الآلية القائمة
`NAC.set_source(...)` (القسم 7).

### 15.8 مثال مشغول -- Collabora Writer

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

ينادي الوكيل `NAC.call('collabora.writer', 'uno.Bold')`؛ فيوجه زمن
التشغيل عبر backend المسمى `postmessage` ويرسل `Send_UNO_Command`
إلى الـ iframe. وللتأكد من أن الأثر قد حدث (انظر القسم 17) ينادي
الوكيل `await NAC.read('collabora.writer', 'selection.isBold')`؛
فيجرب زمن التشغيل مرآة شريط الأدوات أولا (سريعة ومجانية)، ثم ينزل إلى
جسر سكربتات Python إن لم تكن المرآة متاحة. ولا يعرف الوكيل أبدا، ولا
يهمه، أي مصدر أجاب.

### 15.9 الأخطاء

ترفض `NAC.call` / `read` / `subscribe` بـ `NacError` يكون `code` فيه
واحدا من هذه:

- `plugin_not_registered` -- لا بيان v2.5 لهذا الـ slug.
- `verb_not_declared` -- مسار الفعل ليس في البيان.
- `state_not_declared` -- مسار الحالة ليس في البيان.
- `event_not_declared` -- مسار الحدث ليس في البيان.
- `backend_unknown` -- البيان يعلن backend لا ينفذه زمن التشغيل. ويجب
  رفض البيان عند التسجيل؛ ولا يظهر هذا الخطأ إلا إذا قبل زمن تشغيل
  صيغة بيان مستقبلية ثم لم يقدر على إرسالها.
- `backend_target_missing` -- هدف الـ backend (iframe، أو مسار JS، أو
  منتقي DOM) غير موجود.
- `cross_origin_blocked` -- جُرب `same-origin-window` على iframe من
  أصل مختلف.
- `state_unreadable` -- فشل كل ارتباط في سلسلة حالة؛ انظر 15.6.
- `timeout` -- لم تستجب الخلفية خلال `timeout_ms` المعلن لها.
  الافتراضي هو **5000 للأفعال و5000 لقراءات الحالة**، ويضبط الربط
  قيمته الخاصة عبر `timeout_ms`. وحتى 2.6 كان هذا السطر ينشر «1000
  لقراءات الحالة»، وهو ما لم ينفذه أي إصدار قط: الخلفية الوحيدة التي يمكن
  أن تنتهي زمنيا (`script-bridge`) تقرأ `binding.timeout_ms || 5000`
  ولا تنظر أبدا إلى من ناداها.
  يُصحَّح النص لا الكود (D-16): فخفض الافتراضي لقراءة إلى 1000 سيجعل
  خلفية تجيب في 1.4 s تبدأ بالانتهاء زمنيًا عند الترقية، دون أن يتغير
  شيء في كود المتبنّي نفسه؛ وقراءة تفشل أبطأ من المعلن تكلّف زمن
  انتظار، حيث يكلّف الاتجاه المعاكس الصحة.
- `invalid` -- شكل الوسيط خاطئ (slug غير صحيح، أو بيان مشوه عند
  التسجيل، وغير ذلك).
- `no_document` (v2.7) -- وزعت خلفية تصل إلى سطحها عبر المستند حيث لا
  مستند: لا صفحة، ولا إطار، ولا محدد يحل. ترفعها الخلفيات الست في 15.4
  التي تحتاج DOM، و -- خارج هذا العقد -- بنيات DOM في الأقسام 1 إلى 14،
  التي كانت حتى 2.6 تدع `ReferenceError` خاما يمر. انظر 19.3.
- `provenance_unobservable` (v2.7) -- وصل إلى إضافة تعلن
  `headless: true` حيث لا يستطيع سطرها `nac:plugin:*` أن يصل إلى أي
  مكان: لا مستند ولا مصرف أحداث. يرفض قبل الأثر، لأن عملا لا يستطيع أحد
  تدقيقه هو الضرر الصامت الذي يوجد هذا البروتوكول لإزالته. انظر 19.4.

**مساحة رموز الإضافة (v2.6).** الرموز الاثنا عشر أعلاه هي كل مفردات العقد،
وهي عن التوجيه عمدا: تقول إن البروتوكول لم يستطع الوصول، ولا تقول أبدا
لماذا رفض التطبيق. والإضافة التي تحتاج رمزا خاصا بها --
`row_not_materialized` بوصفه شيئا يميز عن "ذلك الصف غير موجود"، أو
مستند مقفل، أو تصدير ما زال يرسم -- ترفعه تحت البادئة المحجوزة
`plugin.`:

```js
const e = new Error('row 42 is not materialised');
e._code = 'plugin.row_not_materialized';
throw e;                       /* inside the backend the manifest routes to */
```

تعرض `NAC.call` و`NAC.subscribe` مثل هذا الرمز كما هو على `err.code`.
والرمز الذي ليس واحدا من الاثني عشر ولا يقع تحت البادئة `plugin.` يرفض
بوصفه `invalid`، مع حفظ السلسلة المرفوضة على `err.offending_code`:
فالرمز غير المعلن الذي يسافر مع ذلك هو تماما الطريقة التي تكف بها
المفردات عن كونها مفردات. والبادئة محجوزة -- رموز العقد لن
تأخذها أبدا، فلا يمكن لرمز إضافة أن يصطدم برمز مستقبلي.

### 15.10 اكتشاف السجل (v2.6)

تشترط الأقسام من 15.2 إلى 15.9 كلها أن يعرف المستدعي سلفا المعرف النصي
والمسار. وحتى 2.5.2 كان ذلك هو الباب الوحيد: فالسجل كانت تقرؤه ثلاث
دوال بالضبط (`call` و`read` و`subscribe`)، بحيث إن الوكيل الذي لم يسجل
الإضافة بنفسه لم يكن له سبيل ليعلم أنها موجودة. كان يقرأ بيان DOM
(القسم 5)، فيجد الإطار، ويبقى سطح canvas غير مرئي. أما السطح الذي لا
يعلن DOM البتة -- إضافة صوتية فحسب -- فلم يكن فيه ما يوجد أصلا.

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

القواعد:

1. كلتاهما متزامنة. تقرأان كائنا محليا؛ ولا يرسل شيء إلى أي سطح، فلا
   سبب يدعو وكيلا إلى انتظار ذهاب وإياب كي يعرف ما هو موجود.
2. الواصف **نسخة**. ولا يجوز أن يستطيع المستدعي الوصول عبره إلى السجل
   الحي وإعادة كتابة توجيه إضافة أخرى.
3. تعود الأفعال ومسارات الحالة والأحداث مرتبة حسب المسار، بحيث تصير
   قراءتان للسجل نفسه قابلتين للمقارنة بايتا ببايت.
4. ما لم يعلن من `label` / `hint` / `params` يقرأ بوصفه `null`، لا
   بوصفه مفتاحا ناقصا: فلا يحتاج القارئ أن يميز "غائب" عن "غير معلن".
5. `describePlugin` على معرف نصي غير مسجل ترفض بـ
   `plugin_not_registered` (القسم 15.9).

الاكتشاف عمدا قراءة لما يعلنه البيان، لا سبر للسطح. يقول للوكيل ما
الموجود وكيف يسميه؛ أما هل يجيب السطح اليوم فلذلك وجدت `call` و`read`.

### 15.11 الوصف الذاتي (v2.6)

يحمل نصف هذا البروتوكول الخاص بـ DOM اسما بشريا وقائمة حقول ذات أنواع
منذ v1 (`data-nac-label` و`data-nac-hint` و`fields[]` بنوع، القسم 6).
أما نصف الإضافات فلم يحمل شيئا من ذلك: كان البيان يعلن إلى أين يوجه
الفعل، ولا يقول شيئا عن اسمه ولا عما يأخذه. وعلى سطح متصل يكون القابل
للتنفيذ هو الوسيط نفسه -- إحداثي ومستوى تقريب، ولحظة على خط زمني،
وصفحة وحقل نموذج، ووضعية في ثلاثة أبعاد -- ولم يكن شيء يعلن شكله ولا
وحدته ولا مداه. ولم يكن منفذ صوتي يستطيع حتى أن ينطق اسم الفعل.

`label` و`hint` و`params` (للأفعال)، و`label` / `hint` / `unit`
(للحالة والأحداث) تسد ذلك. كلها اختيارية؛ وكلها تقرأ ثانية عبر 15.10.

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

القواعد:

1. `label` أو `hint` أو `unit` المعلن يجب أن يكون سلسلة نصية غير
   فارغة؛ وإلا رفض البيان عند التسجيل بـ `invalid`.
2. `params` يجب أن تكون مصفوفة. وكل مدخلة يجب أن تحمل `name` (فريدا
   داخل الفعل) و`type` من
   `string | number | boolean | object | array`. أما `required`
   و`unit` و`min` و`max` و`enum` و`label` و`hint` فاختيارية، ويتحقق من
   نوعها حين توجد. وأي شيء آخر `invalid`.
3. تسمية مسار الحالة هي أول تسمية تعلنها سلسلته. فمسار الحالة قيمة
   واحدة بقائمة مصادر مرتبة (القسم 15.6)، ولذلك يسمى مرة واحدة، من قبل
   المصدر الذي يسميه.
4. `params` تعلن شكل كائن `args` الذي تتلقاه `NAC.call`. وزمن التشغيل
   لا يتحقق من الوسائط مقابلها: فالإعلان موجود كي يستطيع وكيل أن يؤلف
   استدعاء وكي يستطيع منفذ صوتي أن ينطقه، والسطح الذي يحتاج إلى فرض
   وسائطه يفرضها حيث تحط.
5. لا يترجم زمن التشغيل شيئا من هذا. فالتسمية تكتب بلغة التطبيق؛ والمضيف
   الذي يتكلم لغة أخرى يوطن في طبقته هو (القسم 4.3).

---

### 15.12 أي سطح يدخل من أي باب (v2.7)

تقول الأقسام من 15.1 إلى 15.11 كيف تصل الإضافة إلى سطح ما. لكنها لم تقل قط
أي الأسطح يُتوقع أن يأتي بها المتبني، فكان المقيّم القادم بجدول مُحاكى، أو
خريطة، أو مشغّل فيديو، أو ملف PDF مضمَّن، أو مشهد WebXR لا يجد حالته في أي من
القائمتين -- لا في ما يغطيه البروتوكول، ولا في ما يعلنه خارج النطاق -- فكان
عليه أن يخمّن. والتخمين لمصلحة البروتوكول هو الاتجاه المكلف: يُكتشف بعد
الترحيل، لا قبله.

هذا القسم هو الجواب، سطحا بسطح. لا يضيف أي بدائية، ولا أي خادم خلفي، ولا أي
حقل في البيان: والبيان المكتوب على v2.5 أو v2.6 لا يحتاج أي تغيير. ما يضيفه
هو باب لكل سطح، والسبب.

هناك ثلاثة أبواب وثلاثة فقط:

- **DOM** (الأقسام 1-14). ما يمكن التعامل معه عقدة؛ والاسم يُحَل باستعلام
  المستند.
- **عقد التوسعة هذا** (القسم 15). ما يمكن التعامل معه ليس عقدة، أو أن الفعل
  ليس نقرة. تعلن الإضافة التوجيه ويبقى زمن التشغيل محايدا تجاه التطبيق.
- **خارج النطاق**، معلنا. يُسمّى السطح حدا منشورا، ويرفض البروتوكول بدلا من
  أن يتدهور. والحد المعلن فضيلة في بروتوكول كل ادعائه أنه لا يُفسد في صمت.

| السطح | الباب | أين |
|---|---|---|
| المجموعات المُحاكاة (react-window, TanStack Virtual, ag-grid) | عقد التوسعة | 15.12.1 |
| لوحات الخرائط (Leaflet, Mapbox GL, Google Maps) | عقد التوسعة | 15.12.3 |
| المشغّلات التي يُوصَل إليها بالبرمجة (Video.js, Plyr, واجهة iframe في YouTube، عنصر `<video>` أو `<audio>` مجرد) | عقد التوسعة | 15.12.4 |
| شريط التحكم الخاص بالمتصفح | خارج النطاق | 15.12.4 |
| ملف PDF مضمَّن في عارض مبني على DOM (pdf.js وأقرانه) | عقد التوسعة | 15.12.5 |
| ملف PDF مضمَّن في العارض المدمج في المتصفح | خارج النطاق | 15.12.5 |
| مشاهد XR والثلاثية الأبعاد (WebXR, Three.js, Babylon, Unity WebGL) | خارج النطاق | 15.12.6 |
| الواجهات الصوتية فقط بلا مستند (نظام رد صوتي على الوب، مساعد بلا شاشة، جهاز صوتي) | عقد التوسعة، في الملف التعريفي بلا شاشة في القسم 19 -- والوسيط في 11.1 | 15.12.7 |

السطر الأخير هو الذي لم يستطع هذا الجدول أن يملأه عند صدوره، وسبب
اتخاذه قرارا خاصا به مكتوب في 15.12.7: لم يكن سؤال توجيه قط.

#### 15.12.1 المجموعات المُحاكاة

أكثر الأسطح شيوعا في برمجيات الأعمال، وأشدها جعلا لهذا البروتوكول يشبه عدوه
نفسه: الصفوف العشرون الأولى تجيب، والصف 4000 لا يجيب، لأن مُحاكي القائمة لم
يركّبه أبدا. والاسم الذي يعمل إلى أن يُمرّر المستخدم الشاشة هو بالضبط الضرر
الصامت الذي يوجد NAC3 لإزالته.

التوجيه ليس الجزء الصعب -- فللمُحاكي واجهة برمجية و `sdk-call` يصل إليها.
الجزء الصعب أن الهوية في مجموعة مُحاكاة تبقى بعد العقدة، في حين أن القسم 7
يحل الأسماء باستعلام المستند. والقواعد:

1. يُشتق اسم الصف من مفتاحه في البيانات -- مفتاح أولي، أو ترتيب ثابت -- ولا
   يُشتق أبدا من موضعه على الشاشة. والاسم الذي يعني «الصف الثالث الظاهر» ليس
   قابلا للعنونة: فهو بعد التمرير يشير إلى صف آخر.
2. تحتفظ بدائيات DOM (القسم 5) بمعناها تماما. فمع صف غير مركّب، لا يحل
   `NAC.find` شيئا ويفشل `NAC.click` مغلقا. وهذا صحيح، ولا يجوز لزمن تشغيل
   أن يتحايل عليه بالتمرير من تلقاء نفسه: فتحريك نافذة المستخدم لإرضاء عملية
   بحث أثر جانبي لم يطلبه أحد.
3. الوصول إلى صف تملكه البيانات ولا يملكه DOM نداءُ إضافة، وعلى الإضافة أن
   تميّز الفشلين برمزين من رموزها (15.9):
   - `plugin.row_not_materialized` -- الصف موجود في المجموعة وغير مركّب.
     ويمكن إعادة المحاولة بعد تجسيده.
   - `plugin.row_not_found` -- لا يوجد مثل هذا الصف. وإعادة المحاولة لن تنجح
     أبدا.
   ورمز واحد للحالتين هو العيب الذي تمنعه هذه القاعدة: فبرمز واحد لا يستطيع
   الوكيل أن يميّز «مرّر وأعد المحاولة» من «توقف».
4. التجسيد فعل معلن من أفعال الإضافة، وصاحبه هو المتبني، لأن المتبني وحده
   يعرف أي حاوية تُمرّر وأي واجهة تأتي بالصف. ويجب أن يكون الفعل غير متأثر
   بالتكرار: فطلب صف موجود على الشاشة ينجح دون أن يحرك شيئا.
5. الاشتراك الذي نطاقه صف غير مركّب خيار معلن لا حادث عارض. فإن أُعلن بلا
   `root` وجب رفضه بـ `backend_target_missing` (15.4): فالمقبض الذي لا يُطلق
   أبدا فشل صامت في هيئة نجاح. وإن أُعلن مع `root` -- حاوية تبقى بعد الصف --
   قُبل وأُطلق حين يُركَّب الصف، وذلك هو الشكل الذي ينبغي لمجموعة مُحاكاة أن
   تنشره.
6. والاسم المأخوذ حين كان الصف على الشاشة والمستخدم بعد تفكيكه يتصرف كما
   تقول (2) و (3): الاسم يظل صحيحا، والعقدة لا، والجواب يقول أي الأمرين
   حدث.

الإضافة المرجعية والإيصال: `demos/v27-virtual-grid/`، 10,000 صف فوق مُحاكٍ
مكتوب باليد، يقوده `scripts/run-demo-v27-virtual-grid.mjs`.

#### 15.12.2 المواضع واللحظات والمساحات وسائط لا أسماء

ثلاثة أسطح في الجدول -- الخرائط، وأشرطة الزمن في المشغّلات، والمشاهد الثلاثية
الأبعاد -- تشترك في مشكلة لا علاقة لها بطريقة الوصول إليها: فما يريد المستخدم
التعامل معه نقطة في فضاء متصل. «اجعل المركز برلين.» «اذهب إلى الدقيقة
الرابعة.» «اختر كل ما في هذا النطاق.» لا يستطيع اسم أن يقول ذلك، وتلك النقاط
لا نهائية، فلا سجل أسماء يمكنه إحصاؤها.

و NAC3 لا يضيف نظام عنونة متصل. وهذا قرار لا سهو. والمفردات هي ما ينشره
15.11 أصلا:

- العنصر هو ما يُسمّى: الخريطة، المشغّل، المشهد. مُعرّف واحد.
- والموضع وسيط لفعل معلن -- له نوع، ووحدته ومجاله في `params` (15.11).
  `view.set` يأخذ درجات؛ و `media.seek` يأخذ ثوان؛ والنطاق يأخذ أمتارا.
- ويُركّب الوكيل النداء من ذلك الإعلان ولا يحتاج قط إلى تخمين الوحدة، وهذا
  هو كل سبب وجود `unit`.

**تأكيد أثر على قيمة متحركة.** يؤكد القسمان 6 و 18 الفعل بمراقبة تغير منفصل.
والقيمة المتصلة تُبطل ذلك: فحين تعود القراءة تكون القيمة قد تحركت، فالمساواة
على قيمة مُعيَّنة ليست تأكيدا -- بل سباق يخسره البروتوكول عند ستين إطارا في
الثانية. والعقد:

1. إن أصدر السطح حدث استقراره الخاص -- `moveend`، `seeked`، `ratechange` --
   وجب على الإضافة أن تعلنه (`emitter-listen`، 15.4) وذلك الحدث هو التأكيد.
   وهذا هو الشكل المفضل، لأن السطح نفسه يقول متى توقف عن الحركة.
2. وإن لم يصدر أي حدث، لا يجوز لفعل الإضافة أن يُنجَز باختبار مساواة. بل
   يُنجَز حين يرصد خادمه الخلفي القيمة المطلوبة داخل تسامح تملكه الإضافة
   وتعلنه في وثائقها -- فالانتقال يُؤكَّد داخل إطار واحد، لا إلى الميكروثانية.
   والتسامح للإضافة، لا لزمن التشغيل أبدا: فزمن التشغيل لا يمكنه أن يعرف
   معنى «قريب بما يكفي» على سطح لا يعرف عنه شيئا.
3. ولا يجوز للوكيل أن يقرأ حالة متصلة مرتين ويستنتج الأثر من الفرق. فقد
   يكون شيء آخر هو الذي حركها: المستخدم، أو حركة رسومية، أو ساعة الوسائط.

#### 15.12.3 لوحات الخرائط

الخريطة الحقيقية مختلطة، وحد الكانفاس المنشور يُقرأ كأنها ليست كذلك. فعناصر
التحكم -- أزرار التكبير، ومبدّل الطبقات، وصندوق البحث -- DOM عادي وتغطيها
الأقسام 1-14. والبلاطات صور دائما. والعلامات DOM في Leaflet وبكسلات في
Mapbox GL أو deck.gl. فقول «الخريطة كانفاس، فهي مستثناة» خطأ في الاتجاهين،
ومتبني Leaflet الذي قرأ الحد واستنتج أن خريطته مغطاة بالكامل كان جوابه خطأ
أيضا.

الباب: عناصر التحكم عبر DOM، وكل ما عداها عبر هذا العقد. تُضبط المشاهدة بفعل
تعلن `params` الخاصة به درجات ومستوى تكبير (15.11)، وتُقرأ عبر مسار حالة،
وتُؤكَّد بحدث `moveend` الخاص بالمكتبة (15.12.2 القاعدة 1). ولا تُقرأ
البكسلات قط، والعلامة المرسومة داخل لوحة لا يمكن الوصول إليها إلا إذا كانت
المكتبة قادرة على تسميتها في واجهتها -- وذلك إعلان يعود إلى الإضافة، لا وعدا
يقدمه هذا البروتوكول بدلا منها.

الإضافة المرجعية والإيصال: `demos/v26-leaflet-plugin/` أمام Leaflet 1.9.4،
يقودها `scripts/run-demo-v26-leaflet-plugin.mjs` -- وهي مكتبة لا يسيطر عليها
هذا المشروع ولا يستطيع تعديلها إن لم يلائمها العقد.

#### 15.12.4 مشغّلات الوسائط

ما يمكن التعامل معه في المشغّل نصفه أزرار ونصفه لحظة. فالأزرار DOM حين يرسم
المشغّل أزراره الخاصة؛ أما اللحظة فهي 15.12.2. حالتان، والخط بينهما ليس حيث
يتوقعه المتبني:

- **المشغّل الذي يُوصَل إليه بالبرمجة** -- Video.js، أو Plyr، أو واجهة
  iframe في YouTube، أو عنصر `<video>` / `<audio>` مجرد -- يدخل من هذا
  العقد. فعنصر الوسائط نفسه واجهة برمجية: `currentTime` و `playbackRate` و
  `textTracks` كلها قابلة للبرمجة، فحتى المشغّل الذي تخص عناصر تحكمه
  المتصفح يمكن قيادته عبر عنصره.
- **شريط التحكم الخاص بالمتصفح** -- ما يرسمه `<video controls>` -- خارج
  النطاق، للسبب نفسه الذي يُخرج جذر ظل مغلقا: فالذي يرسمه هو وكيل المستخدم
  لا المستند. ولا يكشف أي عقدة، ولا يستطيع حمل سمة، و NAC3 لا يقرأ
  البكسلات. والوكيل الذي يطلب زر الإيقاف في الشريط الأصلي لا يحصل عليه. بل
  يحصل على `media.pause` على العنصر، وهو الأثر نفسه من باب موجود.

تعلن الأفعال وحداتها: فالانتقال يأخذ ثوان، والسرعة تأخذ مضاعفا، ومسار
الترجمة يأخذ وسم لغة بصيغة BCP 47. ويستخدم التأكيد أحداث العنصر نفسه --
`seeked` و `ratechange` و `cuechange` -- وفق 15.12.2 القاعدة 1؛ والمشغّل الذي
لا يصدر أيا منها يسقط على القاعدة 2.

الإضافة المرجعية والإيصال: `demos/v27-media-player/`، يقودها
`scripts/run-demo-v27-media-player.mjs`.

#### 15.12.5 ملف PDF مضمَّن

السطح الوحيد في الجدول الذي يعتمد جوابه الصادق على العارض لا على البروتوكول،
ولذلك ينال نصفي الجواب لا حكما واحدا.

- **العارض المدمج في المتصفح** -- ما تحصل عليه بعنصر `<embed>` مجرد، أو
  بعنصر `<iframe>` موجّه إلى ملف `.pdf` -- خارج النطاق. فهو سطح داخلي لوكيل
  المستخدم: لا عقد، ولا سمات، ولا شيء يستطيع المستند أن يعلّمه، وقراءته
  تعني قراءة بكسلات. والوكيل الذي يطلب «الصفحة 7» من ذلك العارض يحصل على
  رفض لا على تخمين.
- **العارض المبني على DOM** -- pdf.js وأقرانه -- يدخل من هذا العقد. فالصفحة
  وسيط له وحدة (`page`) لا اسم، وفق 15.12.2؛ وطبقة النص DOM حقيقي؛ وحقول
  AcroForm تسكن المستند لا الصفحة، فلا يُوصَل إليها إلا عبر واجهة العارض،
  وتعلنها الإضافة واحدا واحدا أو لا تعلنها.

ولا نصف من النصفين يَعِد بالتعرّف الضوئي على الحروف، ولا باستنتاج التنسيق،
ولا بقراءة البكسلات. فملف PDF الذي هو مسح لورقة لا يحمل نصا يمكن الوصول
إليه، ولا باب في هذا البروتوكول يغيّر ذلك.

#### 15.12.6 مشاهد XR والثلاثية الأبعاد

خارج النطاق، باسمها هي، وليس كحالة خاصة من الكانفاس -- فالسبب مختلف والمتبني
يستحق السبب الحقيقي. فمشهد WebXR يُرسم عبر WebGL، فيصادف أن حد الكانفاس
يشمله، لكن ما يجعله بعيد المنال ليس البكسلات:

1. الوحدة القابلة للعنونة كائن له وضعية واتجاه في ثلاثة أبعاد، تحجبه كائنات
   أخرى. ولا يحدد الاسم موضعه، و 15.12.2 يعلن أن هذا البروتوكول لا يعنون
   فضاء متصلا.
2. ولا توجد نقرة. فالاختيار بالنظر أو بالقبض أو بوحدة التحكم، وله مدة.
3. ويُرسم المشهد بـ 72 إلى 90 إطارا في الثانية دون حدث منفصل يقول إن فعلا قد
   وقع، فلا يجد كشف الأثر في القسم 18 ما يرسو عليه.

ولا يوجد كذلك معيار على شكل DOM يمكن التوجيه إليه: فـ Three.js و Babylon و
A-Frame و Unity WebGL يكشف كل منها شجرة مشهد مختلفة، وليست أي منها المستند.

وإن جاء متبنٍّ بحالة حقيقية، فسيكون الباب هذا العقد أمام شجرة مشهد محرك واحد
-- و A-Frame، الذي كائناته عناصر، هو الهدف الواقعي -- وذلك قرار مستقبلي لا
وعد يُقطع هنا. وإنفاق ميزانية البروتوكول على أندر الأسطح قبل أكثرها شيوعا
(15.12.1) سيكون ترتيبا خاطئا.

#### 15.12.7 الواجهات الصوتية فقط، بلا أي مستند

الواجهة الصوتية فقط لا تحتوي شيئا يرمز: نظام رد صوتي على الوب، مساعد
مدمج في جهاز، مشغل صوتي لا صفحة مفتوحة لديه. وحتى 2.7 كان هذا
البروتوكول يتكلم بالصوت فوق مستند -- فالصوت كان قناة الدخل والصفحة كانت
لا تزال السطح.

كان هذا هو السطر الوحيد الذي لم يستطع جدول 15.12 أن يملأه عند صدوره،
ولا لأن التوجيه كان صعبا. إنه يسأل هل يكفي البيان وحده لتشغيل تطبيق،
والجوابان الممكنان تعريفان لـ NAC3 لا يمكن أن يصدقا معا: طبقة ترميز
للمستندات، أو عقد عن القدرات أشيع تجلياته مستند. وقد اختار قرار المالك
D-26 (2026-11-25) الثاني وطلب أن يبنى البابان كلاهما.

فهذا السطح يدخل من بابين في الوقت نفسه، وهو ما لا يفعله أي سطر آخر في
الجدول:

- **جانب التطبيق** يدخل من عقد التوسعة هذا، في **الملف التعريفي بلا
  شاشة** في القسم 19. فالبيان هو السطح؛ وكل ارتباط يصل إليه بلا مستند؛
  والمنشأ الذي كان يتبدد حيث لا مستند يسير الآن على قناة ليست DOM.
- **جانب الوكيل** يدخل من **الوسيط** في القسم 11.1. فلقطة القدرات هي
  البيان لا صفحة، والموزع ينادي `call` حيث كانت صفحة ستنادي `click`.

وما لا يدخله هذا هو الكلام نفسه. فالمميز والمركب الصوتي خارج هذه
المواصفة (القسم 11) ويبقيان هناك: بروتوكول يعد بالنسخ الصوتي يكون واعدا
بما لا ينفذه، و15.12 موجود ليمنع هذا بالضبط.

الإضافة المرجعية والإيصال: `demos/v27-headless-voice/`، يقودها
`scripts/run-demo-v27-headless-voice.mjs` -- بلا متصفح وبلا شبكة وبلا
ميكروفون، لأن غياب الشاشة هو السطح الذي يجري اختباره.

---

## 16. التنقل في الشجرة (v2.5 -- صدر في 2.5.0-alpha.5 / RFC V25-02)

بدائيات للتنقل الهرمي في الأوامر، لأجل مسارات المساعدة ومنفذي الصوت
الذين يحتاجون أن يصفوا ما يمكنهم فعله من موضع التركيز الحالي.

**سطح الواجهة البرمجية:**

- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  يصعد من `document.activeElement` عبر العناصر الأسلاف التي تحمل
  `data-nac-id`، ويتوقف عند جذر الملحق. ويرجع مسارا فارغا إن لم يكن
  شيء في الملحق يحمل التركيز. وتسمية `label` لكل درجة تأتي من
  `narrate` (القسم 17).

- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  يعد الأبناء ذوي العناوين **المباشرين** لـ `rootId` (أو لجذر الملحق
  إن أُهمل). و"المباشر" يعني أنه لا يوجد عنصر آخر يحمل `data-nac-id`
  بين نقطة البداية والابن. ولكل مدخل:
  - `label` محلولة عبر `narrate`
  - `opens` تعكس السمة `data-nac-opens` حين تكون موجودة
  - `leaf` تكون `true` حين تكون `data-nac-leaf` موجودة

**سمات للكاتب:**

- `data-nac-opens="<target-nac-id>"`: تعلن أن هذه العقدة تفتح / تهبط
  إلى العنصر الذي يحدده المعرف الهدف. وبذلك يتابع الوكلاء سلسلة التنقل
  دون تخمين الأسماء.
- `data-nac-leaf`: علامة نهاية صريحة؛ فتعرف الوكلاء اللاحقة أن لا هبوط
  أعمق ممكن.

**الأخطاء:** ترجع `tree` القيمة `[]` لـ rootId مجهول (فراغ صامت، لا
خطأ). وترجع `context` دائما `{ breadcrumb: [] }` للملحقات المجهولة.

---

## 17. التسميات المساعدة (v2.5 -- صدر في 2.5.0-alpha.5 / RFC V25-03)

حل معياري للتسميات التي يقرؤها البشر. دالة واحدة لقارئات الشاشة،
وتوليد الكلام، ومسارات الصوت، وسجلات التدقيق، وأسطح المساعدة على
الهاتف.

**سطح الواجهة البرمجية:**

- `NAC.narrate(plugin, nac_id) -> string | null`
  ترجع `null` إن لم يُوجد الملحق أو لم يُوجد nac_id. وإلا فالتسمية
  وفق ترتيب الأولوية الصارم هذا:

  1. **`aria-label`** -- الوصول أولا؛ ويُحترم إلا إذا كان فراغا فقط.
  2. **النص المرئي** -- أي `textContent` للعنصر، مستثنى منه أي شجرة
     فرعية معششة تحمل `data-nac-id` (فلتلك حل narrate خاص بها؛
     وتُستثنى حتى يبقى الخرج المنطوق محصورا في نطاقه).
  3. **`data-nac-label`** -- تجاوز صريح من الكاتب؛ وهو مفيد حين يحتوي
     النص المرئي على رموز أيقونات أو مفاتيح i18n.
  4. **`nac_id` كآخر ملجأ** -- وهي أسوأ حالة؛ وتشير إلى أن "لا تسمية
     كُتبت".

  والقيم التي هي فراغ فقط، في أي طبقة، تنزل إلى الطبقة التالية.

**التحقق:** يمكن لـ `validate_global()` أن تصدر تحذيرات في مجموعة
`plugin_instance_violations` للمعرفات ذات الشكل الترتيبي (`btn-1`
و `btn-2` و ...) التي تنقصها أي من تسميات الطبقات الأعلى.

---

## 18. اكتشاف الأثر (v2.5 -- صدر في 2.5.0-alpha.5 / RFC V25-04)

يسد ثغرة "الضرر الصامت": فالوكيل يتأكد من أثر الفعل، لا من مجرد أن
الأمر قد أُصدر. والبدائيتان تتركبان مع `NAC.read()`، فيعمل أي backend
من V25-01 (postmessage، و sdk-call، و dom-mirror، ...).

**سطح الواجهة البرمجية:**

- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  تستفتي `NAC.read(plugin, statePath)` مرة بعد مرة حتى يرجع المقارن
  قيمة صادقة أو حتى يحل الأجل. وتُحل بالقيمة المحلولة؛ وترفض بـ
  `NacError('timeout', ...)` عند الأجل.

  وإخفاقات القراءة خلال الاستفتاء تُعاد المحاولة فيها حتى الأجل
  (وتُعامل كأنها "غير مرئي بعد"، لا كخطأ قاس).

  الخيارات:
  - `timeout_ms` (افتراضيا `5000`)
  - `poll_ms` (افتراضيا `100`)
  - `comparator` (افتراضيا `(cur, want) => cur === want`)
    ويستلم `(current, expected)` ويرجع قيمة منطقية.

- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  تقرأ الحالة، وتنتظر `actionFn()`، ثم تقرأ الحالة مرة أخرى. وترجع
  اللقطتين وقيمة منطقية `changed` محسوبة بمقارنة JSON-stringify (فحتى
  `undefined` في مقابل قيمة يُعد تغيرا). وإخفاقات القراءة تنطوي إلى
  `undefined`.

**ملاحظات على التركيب:** تلتقط `diff` لقطة البداية ولقطة النهاية فقط؛
وهي **لا** تراقب الحالات الوسيطة داخل الفعل. فإن كان همك أن "الحالة تمر
بقيمة بعينها في لحظة ما" فاستخدم `expect`.

---

## 19. الملف التعريفي بلا شاشة -- البيان بوصفه السطح (v2.7)

الأقسام 1 إلى 14 تعنون العقد. والقسم 15 يعنون سطحا لا تستطيع عقدة أن
تصل إليه. وليس في أي منهما ما يقول ماذا يحدث حين لا يوجد مستند على
الإطلاق، و15.12.7 يرسل تلك الحالة إلى هنا.

هذا القسم لا يضيف بنية ولا خلفية. ما يقوله هو أن عقد التوسعة هو أصلا
واجهة قدرات: فالإضافة التي تصل كل ارتباطاتها إلى سطحها بلا مستند قابلة
للتشغيل بلا مستند، و`plugins()` مع `describePlugin()` هما سطح الحل،
لأنهما يقرآن البيان ولا يقرآن الصفحة أبدا. ما كان ناقصا ليس التوجيه. بل
الإعلان، والرفض، وشيء واحد كان غائبا فعلا: قناة منشأ ليست DOM.

**ما يقرره هذا عن البروتوكول**، لأن القولين لا يمكن أن يصدقا معا: NAC3
عقد عن القدرات. والمستند أشيع تجلياته، وهو الذي تكتب له كل الأقسام
السابقة للقسم 15، وهو الذي ينبغي للمتبني أن يلجأ إليه ما دامت هناك
صفحة -- لكنه ليس التعريف. والاسم يحل في مقابل ما يقوله العقد: عقدة حيث
يوجد مستند؛ ومسار معلن لفعل أو حالة أو حدث حيث لا يوجد.

### 19.1 الملف التعريفي يعلن، والمحمول آلي

يدخل البيان إلى الملف التعريفي بإعلانه:

```json
{ "slug": "clinic", "headless": true, "verbs": { }, "state": { }, "events": { } }
```

من الخلفيات التسع في 15.4، ثلاث تصل إلى سطحها بلا مستند وست لا تصل.
وهذه خاصية لما تفعله كل واحدة، لا سياسة:

| الخلفية | في الملف التعريفي؟ | لماذا |
|---|---|---|
| `sdk-call` | نعم | تمشي مسارا منقوطا على مقبض API مسجل، أو على الكائن العام |
| `emitter-listen` | نعم | تشترك في باث المكتبة نفسها |
| `synthetic-poll` | ترث | تعيد قراءة مسارات الحالة التي ترقبها؛ بلا DOM بالضبط حين تكون كلها كذلك |
| `postmessage` | لا | ترسل إلى `contentWindow` لإطار وجده محدد CSS |
| `postmessage-listen` | لا | تصفي `window.message` بحسب الإطار نفسه |
| `script-bridge` | لا | ترسل إلى `contentWindow` لإطار وجده محدد CSS |
| `dom-mirror` | لا | تقرأ عنصر DOM وجده محدد CSS |
| `same-origin-window` | لا | تقرأ داخل `contentWindow` لإطار |
| `synthetic-mutation` | لا | ترقب تغيرات DOM بـ `MutationObserver` |

القواعد:

1. **الملف التعريفي لا يستنتج أبدا.** غياب `headless` يعني الخارج، وهو
   حال كل بيان كتب قبل 2.7. وإذا أعلن فيجب أن يكون قيمة منطقية: فالسلسلة
   `"true"` خطأ طباعة يترك الإضافة صامتة خارج الملف التعريفي الذي أرادت
   الدخول إليه، فترفض ولا تحول.
2. **البيان المعلن يفحص عند التسجيل.** يجب على `registerPlugin` أن
   يرفض بـ `invalid` حين يحتاج أي ارتباط مستندا، وأن يسمي المخالفة --
   وبيئة التشغيل المرجعية تعيد القائمة كاملة أيضا على
   `err.dom_required`. فيعرف المتبني ذلك على الطاولة، لا على جهاز بلا
   شاشة.
3. **سلسلة الحالة تفحص كاملة، لا عند حلقتها الأولى.** فالسلسلة التي
   ملاذها `dom-mirror` تعمل في متصفح وتتدهور إلى لا شيء بدونه. وخارج
   الملف التعريفي تلك سلسلة ملاذ مشروعة (15.6)؛ وداخله هي خطأ إعلان.
4. **`synthetic-poll` يرث السؤال** من كل مسار حالة يرقبه، والمسار
   المرقوب الذي لا يعلنه البيان مرفوض بذاته: فالاستقصاء على حالة غير
   معلنة يحل ثم لا يطلق أبدا، وهذا هو شكل الفشل الذي يرفضه 15.4 أصلا.
5. **`profile(slug)` يجيب عن أي إضافة مسجلة**، معلنة أو غير معلنة،
   ويفصل السؤالين: `declared_headless` هو ما ادعاه البيان؛ و`headless`
   هو ما تقيسه ارتباطاته. ويختلفان حين يكون البيان صالحا للعمل بلا صفحة
   ولم يقل ذلك قط، وهو أمر يفيد الوكيل أن يكتشفه.
6. **الواصف يحمله.** فـ`plugins()` و`describePlugin()` يكشفان
   `headless`، فلا يحتاج وكيل اكتشف إضافة إلى نداء ثان ليعرف إن كانت
   تحتاج صفحة.

### 19.2 الحل بلا مستند

فضاء المعرفات في هذا الملف التعريفي هو مسارات البيان نفسه -- الأفعال
والحالة والأحداث. ولا توجد سمات `data-nac-*`، لأنه لا يوجد ما توضع
عليه.

فالوكيل إذن يحل في ثلاث خطوات، وثلاثتها كانت موجودة: `plugins()`
للاكتشاف، و`describePlugin(slug)` لقراءة الشكل (والعناوين والتلميحات
والمعاملات والوحدات في 15.11 هي ما يجعله قابلا للنطق)، و`call` /
`read` / `subscribe` للعمل. ولا توجد لقطة `describe()`، لأنه لا يوجد
ما يصور: فالبيان هو اللقطة، وهو -- بخلاف الصفحة -- لا يتغير بينما
الوكيل يقرأه.

### 19.3 بنيات DOM ترفض إلى الجهة المغلقة

بلا مستند، يجب على بنيات الأقسام 1 إلى 14 أن ترفض بـ `no_document` --
`find` و`click` و`fill` و`describe` و`narrate` و`tree` و`context`
و`validate_global` وكل ما يحل اسما بسؤال المستند. والرفض يسمي الباب
الموجود فعلا (`call` / `read` / `subscribe`).

ملاحظتان، لأن السلوك السابق كان أسوأ من عدم الجدوى:

- حتى 2.6 كانت تلك البنيات ترمي `ReferenceError: document is not defined`
  خاما، من السطر الذي لمس المستند أولا بالمصادفة. وذلك ليس رمزا يستطيع
  المنادي أن يتفرع عليه، ويقرأ كعيب في بيئة التشغيل لا كرفض.
- و`validate_global()` كان يعيد `{ok: true}` لشجرة غير موجودة. والأخضر
  الكاذب أسوأ من الانهيار: فقد كان بوسع خطوة بناء أن تبلغ عن صفحة مطابقة
  حيث لا صفحة.

وما لا يغيره هذا: استيراد بيئة التشغيل حيث لا مستند -- Node، أو عامل،
أو بناء SSR -- لا يزال مدعوما ولا يزال صامتا، كما هو منذ 2.2.1. وحدها
مناداة بنية من بنيات DOM ترفض، وترفض بالاسم.

### 19.4 التأكيد والمنشأ بلا أحداث DOM

عائلة `nac:plugin:*` في 15.7 توزع على `document`. وبلا مستند كانت كل
الإصدارات حتى 2.6 تفقدها: فالتوزيع كان داخل `try/catch`، والنداء يبلغ
بالنجاح، ولم يكن في أي مكان ما يقول إن سطرا قد أسقط. والعمل غير القابل
للتدقيق هو الضرر الصامت الذي يوجد القسم 7 لإزالته، وكانت بيئة التشغيل
ترتكبه.

- **`setEventSink(fn)` ينصب قناة ليست DOM.** فالمصرف يستقبل
  `{type, detail}` بأسماء الأنواع نفسها وأشكال التفصيل نفسها التي
  لعائلة DOM: تتغير القناة ولا يتغير العقد. وهو إضافي -- فحيث يوجد
  مستند تظل الأحداث تصل إليه، فنصب مصرف لجمع سجل تدقيق لا يسلب أي
  مستهلك قائم شيئا.
- **المصرف يجب ألا يرمي.** فالأثر قد وقع حين يبث السطر، فعلى بيئة
  التشغيل ألا تنقضه وألا تعيد المحاولة. والذي تدين به للمنادي هو العد:
  فالسطر المفقود بسبب مصرف يرمي يبلغ عنه في
  `provenanceStatus().sink_errors`.
- **داخل الملف التعريفي: لا قناة، لا نداء.** فحين تعلن إضافة
  `headless: true` ولا يوجد مستند ولا مصرف، يجب على `call` / `read` /
  `subscribe` أن ترفض بـ `provenance_unobservable` قبل التوزيع. والرفض
  يسمي `setEventSink` مخرجا.
- **خارج الملف التعريفي، الفقد يعد.** فالبيان الذي لم يعلن الملف
  التعريفي قط يحفظ سلوك 2.6 تماما -- يمر النداء ويسقط السطر -- لكن
  السقوط يقع في `provenanceStatus().dropped`. والعد هو الأرضية؛ أما
  الرفض فكان سيحول تحديثا إلى تغيير كاسر لكل متبن يشغل بيئة التشغيل
  اليوم على الخادم.
- **تأكيد الأثر هو قاعدة 15.12.2 مرة أخرى.** فأثر العمل يؤكد بحدث السطح
  نفسه، عبر `emitter-listen`، أو بقراءة حالة معلنة بـ `expect` /
  `diff` (القسم 18). ولا يؤكد بحدث DOM أبدا: فلا وجود له.

### 19.5 ما لا يعد به الملف التعريفي

- **لا كلام.** التمييز والتركيب الصوتي خارج هذه المواصفة (القسم 11)،
  وهذا الملف التعريفي لا يدخلهما.
- **لا نقل.** الإضافة بلا شاشة ليست بعيدة تلقائيا. وكيف يصل الوكيل
  والتطبيق أحدهما إلى الآخر -- في العملية نفسها، أو عبر مقبس، أو من خلال
  طابور -- أمر المتبني، تماما كما كان مع الصفحة.
- **ليس نظام أذونات**، للسبب نفسه الذي لأجله ليس الملف التعريفي الخاص
  بـ DOM نظام أذونات: فالفعل المعلن إشارة على مستوى النية، والخادم يظل
  يخول كل نداء.
- **لا يقول إن تطبيقا صوتيا ينبغي أن يكون بلا شاشة.** فالصفحة الموجودة
  والمرمزة هي الحالة الشائعة والأرخص. وهذا الملف التعريفي للحالة التي لا
  توجد فيها صفحة على الإطلاق.

الإضافة المرجعية والإيصال: `demos/v27-headless-voice/`، يقودها
`scripts/run-demo-v27-headless-voice.mjs`. تحجز موعدا من طرف إلى طرف في
عملية بلا `document` وبلا `window`، محملة بيئة التشغيل من مدخل الحزمة
المنشور؛ وإيصال تشغيلة بلا شاشة هو نسخ نصي وأثر تدقيق، لا لقطة شاشة.

---

*هذا المستند هو المواصفة المعيارية لـ NAC3 v2.5. والأقسام 0-14 لم
تتغير عن v2.4 المستقر. والأقسام 15-18 تصدر في v2.5، والقسم 19 يصدر في v2.7. وتعديلات هذا
الملف تعد تغييرات في المواصفة وتقتضي RFC؛ انظر `CONTRIBUTING.md`.*
