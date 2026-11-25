<!-- nac3-translation-store
locale: zh
source: SPEC.md
source_version: 2.7.0
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 1 NAC3 -- Native Agent Contract | heading | heading -->
# NAC3 -- Native Agent Contract

<!-- u 68cad27de882 | 1 1 NAC3 -- Native Agent Contract | prose | prose -->
**版本:** 2.7.0 (稳定版 -- v2.5 的全部表面, v2.6 的插件扩展挂钩 (发现、自我描述、emitter-listen), 以及 v2.7 的真实性表面: 经 HMAC 校验的清单、派发出处、会探查的校验器, 以及 15.12 的表面之门)
**状态:** 稳定发布。npm 的 dist-tag `latest` 指向这里; 9.1 节说明它保证什么、预发布版不保证什么。本文档只在一个地方写明自己的版本, 就是上面那一行。已发布的 RFC 及其第 2 层 + 第 3 层证据列在 `README.md` 和 `runtime/CHANGELOG.md` 中。
**许可:** Apache-2.0
**编者:** Yujin (yujin.app)

<!-- u 0b1780790faf | 2 2 0. Purpose | heading | heading -->
## 0. 目的

<!-- u 582895d698d2 | 2 2 0. Purpose | prose | prose -->
NAC3 是网页界面与驱动它们的代理之间的契约。代理包括语音执行器、LLM
中介、RPA 机器人、无障碍工具, 以及端到端测试执行器。该契约规定:

<!-- u 7c6c7f420b83 | 2 2 0. Purpose | prose | prose -->
1. **元素如何命名** -- 使代理可以说"点击保存按钮", 并把它解析到唯一的
   DOM 节点。
2. **动词如何适用** -- 使代理可以调用 `NAC.click(id)`、
   `NAC.fill(id, value)`、`NAC.tab(plugin, key)` 等, 而不需要逐个应用
   的粘合代码。
3. **完成如何示意** -- 使代理知道一个步骤何时结束, 并且每个角色都有
   确定的事件族。
4. **来源如何保留** -- 使下游系统能够区分用户真实的点击与合成的点击。

<!-- u 878edf1e669e | 2 2 0. Purpose | prose | prose -->
NAC3 只在你已经使用的渲染框架之上加一层薄薄的东西。它不替代 ARIA、
React、Vue, 也不替代你的设计系统。

<!-- u c5107b92723f | 3 3 1. Roles | heading | heading -->
## 1. 角色

<!-- u b4f9560e4b2f | 3 3 1. Roles | prose | prose -->
每个与代理有关的 DOM 元素都带有 `data-nac-role`。规范的角色如下:

<!-- u dfae9890f1ae | 3 3 1. Roles | prose | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `plugin` | 自成一体的界面模块 (一个页面、一个面板、一组控件)。 | `<article data-nac-plugin="invoice">` |
| `section` | 插件内部的地标 (页头、主体、页脚、侧栏)。 | `<section data-nac-role="section">` |
| `region` | 区块内部可命名的区域 (一组卡片、一个结果列表)。 | `<div data-nac-role="region">` |
| `action` | 触发动词的可点击控件 (按钮、当作按钮用的链接)。 | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | 用户输入或切换的输入项 (文本、数字、复选框、单选、日期、文件)。 | `<input data-nac-role="field">` |
| `option` | 字段内部可选的选项 (组合框 / select / 单选组的子元素)。 | `<li data-nac-role="option">` |
| `tab` | 可切换的面板选择器。**当 `data-nac-id` 匹配 `^tab\.` 时必须使用** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | 面包屑的一级。 | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | 展开 / 折叠的控制件。 | `<button data-nac-role="accordion-toggle">` |
| `step` | 向导的步骤指示。 | `<li data-nac-role="step">` |
| `pagination-item` | 分页列表中的翻页控制件。 | `<button data-nac-role="pagination-item">` |
| `confirm-button` | 确认对话框中的确认 / 取消按钮。 | `<button data-nac-role="confirm-button">` |
| `sort-control` | 可排序的列标题。 | `<th data-nac-role="sort-control">` |
| `filter-control` | 列筛选的触发件。 | `<button data-nac-role="filter-control">` |
| `data-table` | 数据表的宿主 (自 2.1 起)。 | `<table data-nac-role="data-table">` |
| `navigation` | 作为地标的导航区域。**不是选项卡。** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | 确认请求的模态框。 | `<div data-nac-role="confirm-dialog">` |
| `draggable` | 用户可以拿起并移动的元素 (自 1.6.2 起)。 | `<li data-nac-role="draggable">` |
| `drop-target` | 可以放下 `draggable` 的位置 (自 1.6.2 起)。 | `<ul data-nac-role="drop-target">` |
| `button` | **容忍, 但不推荐。** 只需要可点击、没有动作契约的旧式按钮。运行时把它当作 `action`。请优先使用带明确 `data-nac-action` 的 `action`。 | `<button data-nac-role="button">` |

<!-- u b08cd46560d8 | 3 3 1. Roles | prose | prose -->
不在此列表中的角色保留给将来使用。NAC-strict 的运行时应该在注册时拒绝
未知的角色 (v2.2)。NAC-permissive 的运行时可以为了向后兼容, 把未知的
角色当作 `action` (v1.9 和 v2.0 的默认行为)。

<!-- u 4252e24a246a | 3 3 1. Roles | prose | prose -->
这张表就是规范性的清单, 并且它也作为数据发布: `api/latest/contract.json`
里的机器可读目录载有参考运行时接受的每一个角色, 每个都标注了
`declared_in_spec_table`, 于是两份清单可以不读散文就相互比对。到 v2.5
为止它们一致。将来的任何分歧都会显示在那个标记里, 而不是藏在文档与
实现的意见分歧中。

<!-- u ae2acf06f5be | 4 4 2. Names | heading | heading -->
## 2. 名称

<!-- u d732bc7953d1 | 4 4 2. Names | prose | prose -->
每个代理可解析的元素都带有 `data-nac-id`。这个 id 是:

<!-- u 4984c2cad541 | 4 4 2. Names | prose | prose -->
- **一条点号路径** (例如 `deals.list.row.42.actions.delete`)。点号分隔
  语义层级; 运行时不解释它们, 但人和 LLM 会。
- **在一个 `data-nac-plugin` 的范围内全局唯一。** 两个不同的插件可以
  共用一个 id; 运行时按 `(plugin, id)` 这一对来解析。
- **跨重新渲染保持稳定。** 每次渲染都生成新 id 的框架 (随机哈希、
  实例计数器) 会破坏这个契约。
- **跨界面改版保持稳定。** 一个按钮从工具栏搬到下拉菜单; 它的 id
  必须保持不变。

<!-- u 889014ee5ece | 4 4 2. Names | prose | prose -->
保留的 id 前缀 (自 2.1 起):

<!-- u 1c4cc568753b | 4 4 2. Names | prose | prose -->
| 前缀 | 保留用于 |
|--------|--------------|
| `tab.` | 选项卡按钮。角色必须是 `tab`。 |
| `modal.` | 模态框范围内的元素。角色是末端控件的角色。 |
| `field.` | 表单字段的简写。角色必须是 `field` 或 `option`。 |
| `confirm.` | 确认对话框。 |

<!-- u 2a54888e0697 | 5 5 3. Verbs | heading | heading -->
## 3. 动词

<!-- u d70d8aad531c | 5 5 3. Verbs | prose | prose -->
带 `data-nac-role="action"` 的元素可以带上
`data-nac-action="<verb>"` 来说明它做什么。动词是宿主与代理之间约定的
自由形式 snake-case 标识符。常见动词:

<!-- u 746c48370f66 | 5 5 3. Verbs | prose | prose -->
`save`、`cancel`、`submit`、`delete`、`edit`、`view`、`create`、
`approve`、`reject`、`send`、`download`、`upload`、`refresh`、
`expand`、`collapse`、`open`、`close`、`add_row`、`remove_row`。

<!-- u 956edf53a876 | 5 5 3. Verbs | prose | prose -->
`NAC.click_by_verb(plugin, verb)` 把一个动词解析到该插件下唯一的
action 并点击它。同一个插件下多个 action 共用同一个动词是清单错误
(lint: `duplicate_verb`)。

<!-- u 28e680935920 | 6 6 4. Manifest | heading | heading -->
## 4. 清单

<!-- u 6b623deee5e0 | 6 6 4. Manifest | prose | prose -->
每个插件都可以通过下面的方式注册一份清单:

<!-- u d0d1394734ea | 6 6 4. Manifest | prose | prose -->
清单是面向代理的真相来源。一个判定"用户说了 'guardar'"的 LLM 中介会
去查插件的清单, 找到动词 `save`, 然后发出
`NAC.click_by_verb('invoice', 'save')`。

<!-- u a6be4d566708 | 7 7 4.1 Required fields | heading | heading -->
### 4.1 必填字段

<!-- u d190057894b0 | 7 7 4.1 Required fields | prose | prose -->
- `plugin_slug` -- 与宿主元素上的 `data-nac-plugin` 一致。
- `nac_version` -- 这份清单声称遵循的 NAC3 版本。运行时会拒绝声称版本
  高于自身的清单。

<!-- u 58cac67a09e6 | 8 8 4.2 Optional fields | heading | heading -->
### 4.2 可选字段

<!-- u 87ea0145c2ce | 8 8 4.2 Optional fields | prose | prose -->
- `elements[]` -- 具名控件的目录。每一项都必须有 `id` 和 `role`。
- `tabs[]` -- 给选项卡用的另一个顶层数组。等价于 `elements[]` 中
  `role:'tab'` 的项。两种写法都有效。
- `fields[]`、`actions[]`、`kpis[]`、`data_tables[]` -- 带类型的子集合;
  语义与按角色过滤后的 `elements[]` 相同。演示会选择对人最易读的写法。

<!-- u 861bb13de4fc | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | heading | heading -->
#### `undrivable_until` -- 已声明的受闸操作面 (2.7.0)

<!-- u 028323761f17 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
`elements[]` 的条目可以携带 `undrivable_until: '<nac_id>'`:在操作
本元素之前必须先操作的那个元素的 id。对于已经绘制、也已经声明,但位
于关闭的面板、折叠的抽屉或尚未到达的步骤之后的操作面,这就是诚实的
声明方式。

<!-- u 3b4fa5a36825 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
由此得出三件事,而其中没有一件放松了任何约束:

<!-- u f19302d0ce42 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
- 只要元素仍然隐藏,`NAC.click()` 依然**拒绝**它。该元素确实无法触
  及,假装并非如此,正是本协议为之存在、要消除的那种静默损害。改变
  的是拒绝本身:`NacError('hidden')` 现在携带 `.gate`,并给出一条
  指名先操作哪个 id 的消息,`nac:command:rejected` 在 `detail.gate`
  里携带同样的内容。
- `NAC.validate_global({probe: true})` 不再把它报成
  `nac_id_declared_not_reachable`,而是报在 `gated` 这一桶里,代码
  为 `nac_id_undrivable_until_gate`(严重程度 `info`),而这不是一
  条发现(第 10.1 节)。
- 该声明会被**检查**。如果 `undrivable_until` 指名的 id 并不是一个
  可用的入口 --- 没有任何清单声明它、它没有挂载、它出现在两个节点上
  因而 `find()` 只能按文档顺序挑选、或者它本身也无法触及 --- 校验器
  就报出 `nac_id_undrivable_gate_unusable`,严重程度为 **error**,
  并由 `gate_problem` 说明是四者中的哪一种。这比它所替代的那条警告
  更硬。承诺了一个打不开的入口,比什么都不承诺更糟,因为智能体会一
  直等它。

<!-- u 0256a2626323 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
没有这个字段,一切照旧,因此 2.7.0 之前发布的每一份清单都保持原有
行为。加入这个字段,是因为本项目自己的首页无法表达它:探查对一个
故意关闭的聊天面板报出了七条正确却毫无用处的发现,而仅有的两个替代
做法是不再声明该操作面 -- 对智能体更糟 -- 或者在打开之前不绘制它,
而后者等于重写一个已发布的组件(审计 N-39)。

<!-- u 3a8b6f4f8129 | 10 10 4.3 i18n | heading | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 10 10 4.3 i18n | prose | prose -->
每个 `label_i18n` 都必须覆盖 NAC3 的全部 10 个区域设置:

<!-- u fa9df7559758 | 10 10 4.3 i18n | prose | prose -->
在 `NAC.autoRegister.watch()` 上使用 `i18n_strict: 'permissive'` 允许在
棕地迁移期间只做部分覆盖; 生产用的清单应当提供全部 10 个区域设置。

<!-- u 8e091f9449e8 | 10 10 4.3 i18n | prose | prose -->
**覆盖不完整时的回退链(自 2.7.0 起为规范)。** 覆盖了 10 个 locale 的
清单永远走不到这条规则;没有覆盖的会走到。当被要求给出某个 locale 的
标签而映射里没有时,运行时按这个顺序回答:**请求的 locale,然后 `es`,
然后 `en`,然后映射里的第一个 locale**,最后才是键本身。这个顺序不是
字母序,也不是把英语放在前面:它就是参考运行时自 2.0 起一直采用的解
析顺序。写在这里,是因为两年来它只存在于代码里,而一个没有文档的解析
顺序是一次抛硬币,采用者会在生产环境里发现它(决定 D-14)。这并不与
4.3.2 节相矛盾:那一节讲的是「本文档」的语言,而不是宿主自己的目录提
供哪一个字符串。

<!-- u 672b32007192 | 11 11 4.3.1 What the ten locales are a requirement ON | heading | heading -->
#### 4.3.1 十个区域设置这项要求落在谁身上

<!-- u e01d2e357587 | 11 11 4.3.1 What the ten locales are a requirement ON | prose | prose -->
上面那项要求落在**采用方的清单**上, 也就是代理读取、用来以用户语言
称呼元素的那张 `label_i18n` 映射表。它**不是**对本文档语言的要求, 并且
NAC3 中没有任何内容强制一个实现用十种语言发布自己的文档。

<!-- u 6345c3141c02 | 12 12 4.3.2 Normative language of this specification | heading | heading -->
#### 4.3.2 本规范的规范性语言

<!-- u 0496b01c0221 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
NAC3 的规范性文本是**英文**的那一份: 规范仓库根目录下的 `SPEC.md`,
渲染在 `https://yujin.app/nac-spec/SPEC.html`。

<!-- u 5ac523ec3a00 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
本规范也以机器翻译的形式发布在 `i18n/<locale>/SPEC.md` 下。那些译文
**不具规范性**。每一份都在读者看得见的横幅里, 以及在机器可读的前置数据
里, 声明它翻译的是英文的哪一个修订, 以及覆盖了其中多少; 横幅是必须的,
而一份没有横幅的已发布译文是发布的缺陷, 不是翻译的缺陷。当译文与英文
文本不一致时, 以英文文本为准, 而一项合规声明是针对英文文本的声明。

<!-- u 22e3daff7a29 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
落后于英文的译文**绝不阻挡英文的发布**。规范性文本准备好了就发布; 过时的
译文会被逐条报告, 而版本照常发出。九个机器产物对它们所翻译的文档没有
否决权。直到 2.5.1 为止, 这九份覆盖 83 节中的 34 节, 而没有任何地方说明
这一点; 现在它们由每种语言各自的存储生成, 流程见
`docs/TRANSLATION_PASS.md`。

<!-- u a168e1e445ba | 13 13 5. Public API | heading | heading -->
## 5. 公开 API

<!-- u e99a6820076b | 14 14 5.1 Imperative | heading | heading -->
### 5.1 命令式

<!-- u 935555476ddb | 15 15 5.1.1 Conformance helper (v2.2) | heading | heading -->
### 5.1.1 合规辅助函数 (v2.2)

<!-- u 61773eab5781 | 15 15 5.1.1 Conformance helper (v2.2) | prose | prose -->
`NAC.bindAction(el, handler, ctx)` 是符合本规范的点击处理函数接线方式。
处理函数运行之后 (同步、抛出异常或 Promise), 它会自动发出
`nac:action:succeeded` (或 `:failed`)。它返回一个解绑函数。只要宿主
支持, 就用它来代替裸的 `addEventListener('click', ...)`; 棕地代码仍然
可以像以前那样手动发事件。

<!-- u f3cb221e90bf | 16 16 5.1.3 Field editor (v2.3) | heading | heading -->
### 5.1.3 字段编辑器 (v2.3)

<!-- u d53a2b25eb60 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
`NAC.edit_field(nac_id)` 打开一个模态框, 让人 (或代替他的代理) 用类似
文字处理软件的工具编辑任意文本字段:

<!-- u 7bdd9e99f71e | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
这个模态框以 `plugin_slug='nac_editor'` 注册, 带有下面这些可由 NAC3
调用的动词:

<!-- u 223097f9e322 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
| 动词 | 效果 |
|------|--------|
| `select_word` | 选中光标处的词 |
| `select_sentence` | 选中光标处的句子 |
| `select_all` | 在编辑器内按 ctrl-A |
| `replace` | 用给定文本替换选区 |
| `delete_selection` | 移除当前选区 |
| `ai_correct_syntax` | 把当前值 POST 给 LLM 中介, 系统提示为 "fix grammar + spelling, return only fixed text"; 用回应替换该值 |
| `save` | 写回源字段, 派发 input 与 change 事件, 关闭 |
| `cancel` | 丢弃, 关闭 |

<!-- u 9b5784a95c17 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
Esc 关闭 (取消)。Ctrl/Cmd+Enter 保存。点击遮罩背景取消。

<!-- u 4a9ebc2b57dd | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
本规范第 13 节将在 v2.3 把这个契约正式化; v2.2 的运行时已提供一个可用的
参考实现, 让采用方今天就能接上。在任何字段上都可通过下面的方式使用:

<!-- u 8aff4d81ab57 | 17 17 5.1.4 Action payload + invoke (v2.3) | heading | heading -->
### 5.1.4 动作载荷 + invoke (v2.3)

<!-- u 8dbd703fb6af | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
NAC v2.2 的动作是点一下就走: 代理触发 `NAC.click(id)` 或
`NAC.click_by_verb(plugin, verb)`, 宿主做它该做的事。这对"动词加状态"
型的动作 (`save`、`cancel`、`submit`、`delete`) 成立, 但当一个动作需要
代理提供**数据**时就崩了 -- `utter(text)`、`search(query)`、
`send_message(body)`、`upload(file)`、`schedule(date)`、
`translate(text, target_lang)`。宿主没有办法通过一次合成点击接收代理的
载荷。

<!-- u 121175aff245 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
v2.3 补上了这个缺口。契约是叠加式的: 点击式的动词照旧工作, 不受影响。

<!-- u 1e70a9ba51ec | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.invoke` 在宿主元素上派发一个 `nac:action:requested` 的
`CustomEvent` (冒泡到 document), 内容是:

<!-- u af505024f97e | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
宿主监听 `nac:action:requested`, 处理载荷, 然后在 detail 中带上同一个
`request_id` 发出 `nac:action:succeeded` (或 `nac:action:failed`)。
运行时按 `request_id` 关联, 并解决代理的 Promise。

<!-- u abc54909999b | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
默认超时是 **30 秒** (点击是 5 s)。可以用 `opts.timeout` 覆盖。超时时
Promise 会以 `NacError('timeout', ...)` 被拒绝。和点击一样, 超时意味着
真正的失败: 除非调用方通过别的通道拿到了副作用的证据, 否则必须按失败
对待。

<!-- u f20ea060f5a1 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.utter(id, opts)` 是最常用的带载荷动词的便捷快捷方式。它等价于:

<!-- u 494cdb0b8183 | 18 18 Manifest declaration | heading | heading -->
#### 在清单中的声明

<!-- u 237fe9674ed4 | 18 18 Manifest declaration | prose | prose -->
一个带载荷的动作, 会在它的清单条目里声明该载荷的模式, 以便追溯和
配套工具使用:

<!-- u 6332c86c203d | 18 18 Manifest declaration | prose | prose -->
`payload_schema` 在 **v2.5 时仍只是信息性的**, 参考运行时根本不读它:
这个字段在清单里会被接受, 会随 `NAC.manifest()` 一起带走, 但从不与
任何东西对照校验。`NAC.STRICT_VALIDATION` -- 它的默认值确实在 2.3.0
改成了 `true` -- 只覆盖清单与 DOM 角色方面的发现项; 它从来没有覆盖过
载荷。所以代理不得因为声明了模式就假定载荷已被检查: 今天唯一发生的
校验, 是代理在发送之前自己做的那一次。

<!-- u 5f7dd2251b4c | 18 18 Manifest declaration | prose | prose -->
这些模式是刻意保持简单的 (形状像 JSON-Schema 的一个子集), 好让运行时
不必携带完整的 JSON-Schema 校验器就能校验, 而这仍然是将来真正强制时的
设计意图。

<!-- u ae2f311ea77f | 18 18 Manifest declaration | prose | prose -->
本节此前的一次修订曾承诺,在 2.4 版把模式的语法形式化,并把强制作为
默认行为。**这在 2.4 没有发生,直到 2.5 也没有发生。** 这句话是被删
除,而不是重新标注日期:一个带着版本号的承诺,过了那个版本还立在那
里,代理会把它读成一项可以依赖的能力。**自 2.7.0 起,这个问题是关闭
的,不是开放的**:`payload_schema` 保持为信息性字段,强制它不属于协
议,第 13 节的那一行记录了决定及其理由。代理把这个字段读作宿主期待什
么的「文档」,绝不读作有人检查过的保证。

<!-- u a8a904fe4f7c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading | heading -->
#### 禁用状态的语义 (来自 alpha.2 的 v2.3 热修复)

<!-- u 1c4abe1b856c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
当目标元素设置了 `disabled` 或 `aria-disabled='true'` 时,
`NAC.invoke` 并不拒绝。HTML 的 `disabled` 属性是界面层面的点击护栏;
`invoke` 是一次带载荷的逻辑请求, 不是合成点击。需要根据界面状态拒绝
一次 invoke 的宿主, 必须在自己的 `nac:action:requested` 监听器里做,
并发出带有有意义错误码的 `nac:action:failed`。

<!-- u 6840d6a4d6c1 | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
相对地, `NAC.click` 在被禁用的元素上仍然拒绝 (点击的语义被保留)。
测试覆盖: `runtime/test/v23-invoke.mjs` T7/T8/T9。

<!-- u 81d52460e217 | 20 20 Conformance: hosts that support invoke MUST | heading | heading -->
#### 合规: 支持 invoke 的宿主必须

<!-- u 55f1c3270fad | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
1. 在清单条目中声明 `actions[].payload_schema`。
2. 监听 `nac:action:requested` (或使用按 `detail.action_id` +
   `detail.verb` 过滤的通用监听器)。
3. 处理完成后发出 `nac:action:succeeded` -- 并把 `detail.request_id`
   原样回带 -- 或在失败时发出 `nac:action:failed` (错误码放在
   `detail.error`)。
4. 绝不发出带着自己没有收到过的 `request_id` 的 `:succeeded` 事件
   (这可防止并发调用之间串台)。

<!-- u baa88e13de62 | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
不支持 invoke 的宿主, 在 `NAC.click()` 和 `NAC.click_by_verb()` 之下
照常运作。对没有 `actions[].payload_schema` 条目的宿主调用
`NAC.invoke()` 的代理, 仍然会收到一个 `request_id`, 但运行时无法保证
送达; 超时会在 30 s 后触发。

<!-- u eeaad94068b6 | 21 21 Why this matters | heading | heading -->
#### 这为什么重要

<!-- u 282e3ea6a073 | 21 21 Why this matters | prose | prose -->
整个面向代理的表面不再是"一串按钮", 而成了"一串按钮 + 结构化输入"。
一条语音广告变得可以用 NAC.invoke 调用。一个搜索框变得可以用
NAC.invoke 调用。一次文件上传变得可以用 NAC.invoke 调用。同样的协议,
同样的来源, 同样的确认语义。

<!-- u 828f3eb13a49 | 21 21 Why this matters | prose | prose -->
第一个参考采用方是 **Atlas Pro**: 它的元素 `atlas_pro_ad.mic` 同时
声明了动词 `listen` (仅点击, 原有的) 和 `utter` (带载荷)。两种情况下都
由同一个 `/parse` + `/tts` 的对话回路驱动; 有语音识别的代理调用
`listen`, 有自己语言模型的代理调用 `utter`。

<!-- u 3e2476dc9b6d | 22 22 Forward modalities (anticipated, no spec change required) | heading | heading -->
#### 将来的模态 (已预计, 无需改规范)

<!-- u 96e747f48094 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
`invoke` 刻意与模态无关, 好让将来的输入族可以接进来而不破坏契约:

<!-- u 7b40b2227261 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
| 模态 | 动词 (草拟)           | 载荷 (草拟)                                      |
|----------|-----------------------|--------------------------------------------------|
| 文本     | `utter`               | `{text, lang?}`                                  |
| 搜索     | `search`              | `{query, scope?, limit?}`                        |
| 文件     | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| 图像     | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| 视频     | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| 日程     | `schedule`            | `{datetime, duration_min, attendees?}`           |
| 代码     | `apply_diff`          | `{file_path, unified_diff}`                      |
| 语音     | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
每种模态都遵循同一套 `nac:action:requested` ->
`nac:action:succeeded` / `:failed` 的事件协议, 同样的 `request_id`
关联, 同样的超时语义。运行时保持小巧; 动词的词汇表按宿主与代理之间的
约定生长。便捷快捷方式 (`NAC.utter`、`NAC.search`、`NAC.watch` 等)
以后可以添加而不必重新制定规范, 因为每一个都只是 `invoke` 之上的一层
薄包装。

<!-- u 0b074c9e1737 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading | heading -->
### 5.1.5 shadow DOM 的解析 -- 开放的根 (v2.3)

<!-- u 1636464273f9 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose | prose -->
运行时会递归地穿过开放的 shadow 根来解析 `data-nac-id` 引用。页面可以
用 `attachShadow({mode:'open'})` 挂载 Web Components, 在 shadow 树内部
的元素上放 `data-nac-*` 属性, 而任何 NAC3 的调用方 (`NAC.click`、
`NAC.fill`、`NAC.invoke` 等) 都能透明地解析到目标。

<!-- u b3a1385f2a5d | 24 24 Resolution algorithm | heading | heading -->
#### 解析算法

<!-- u 9b00de664df3 | 24 24 Resolution algorithm | prose | prose -->
对于选择器 `S` (通常是 `[data-nac-id="..."]`) 与根 `R` (通常是
`document`):

<!-- u 5f20e7f1e3d3 | 24 24 Resolution algorithm | prose | prose -->
1. `R.querySelector(S)` -> 若非 null, 立即返回。
2. 对 `R` 的每个后代 `el`:
   - 若 `el.shadowRoot` 非 null (即开放的 shadow 根): 以
     `R := el.shadowRoot` 递归, 深度 +1。
   - 否则, 若 `el.nac3` 是一个暴露 `query` 方法的对象, 则委派
     (见 5.1.6 节)。
3. 递归**在 10 层深度处封顶**。比 10 更深的目标无法到达; 调用方会收到
   `code='not_found'`。这个上限的存在是为了防止病态的遍历; 实践中没有
   任何生产代码库把 shadow 嵌套超过 3-4 层。
4. 遍历按 DOM 顺序逐层展开: 先兄弟, 后嵌套的 shadow。第一个匹配者
   胜出。

<!-- u bde7cd44c2f1 | 25 25 Event propagation | heading | heading -->
#### 事件传播

<!-- u 872114c02287 | 25 25 Event propagation | prose | prose -->
shadow 根内部的宿主发出的事件必须设置 `composed: true`, 文档层面的
监听器才能收到。NAC3 的运行时已经用 `composed:true` 发出自己全部的
事件; 手动发出 `nac:*` 事件的宿主代码也要负同样的责任。没有
`composed:true` 的话, 事件会停在 shadow 的边界上, 运行时的关联机制
永远看不到它。

<!-- u 4fd85059ee08 | 26 26 Author responsibility | heading | heading -->
#### 组件作者的责任

<!-- u fa8b14bc2a42 | 26 26 Author responsibility | prose | prose -->
写组件的人需要:

<!-- u 29626dc95548 | 26 26 Author responsibility | prose | prose -->
1. 在 shadow 根内部可操作的元素上放 `data-nac-id`、`data-nac-role`、
   `data-nac-action`。
2. 在宿主为示意 NAC3 契约而发出的任何自定义事件上设置
   `composed:true` (`nac:action:succeeded`、`nac:field:changed` 等)。
3. 对需要被 shadow 隔离的元素避免使用 `<slot>` -- 放进插槽的节点活在
   light DOM 里, 并在那里被解析。

<!-- u 818fc31bb7f1 | 26 26 Author responsibility | prose | prose -->
开放的 shadow 根不需要清单里的任何提示, 也不需要在运行时开启什么;
解析是自动的。

<!-- u 465f7ae635af | 27 27 Reference implementation | heading | heading -->
#### 参考实现

<!-- u 2a8c8ecad562 | 27 27 Reference implementation | prose | prose -->
参考运行时暴露了两个内部辅助函数,
`_deepQuery(selector, root)` 和 `_deepQueryAll(selector, root)`, 由它们
执行遍历。公开的辅助函数 `NAC.click`、`NAC.fill`、`NAC.invoke`、
`NAC.describe` 等, 全都走深度变体。

<!-- u cce9bcee3ad4 | 28 28 Demos and tests | heading | heading -->
#### 演示与测试

<!-- u 3d3ef999b0ae | 28 28 Demos and tests | prose | prose -->
- `example-v23-shadow-open.php` -- 嵌套 1、2、3 层的开放 shadow 演示。
- `runtime/test/v23-shadow.mjs` T1-T3、T10 -- 单元覆盖, 包括深度上限。

<!-- u 27cadaa47199 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | heading | heading -->
### 5.1.6 shadow DOM 的解析 -- 封闭的根, 自愿暴露 (v2.3)

<!-- u e1bdc1f1cb70 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | prose | prose -->
封闭的 shadow 根 (`attachShadow({mode:'closed'})`) 从组件作者的代码之外
看是不透明的 -- 这是浏览器的安全边界, 不是 NAC3 的决定。除非组件作者
通过下面的契约自愿暴露一个可查询的表面, 否则 NAC3 伸不进去。

<!-- u cc5e4a5b830e | 30 30 The `el.nac3` interface contract | heading | heading -->
#### `el.nac3` 接口契约

<!-- u 76ac0cb03f1e | 30 30 The `el.nac3` interface contract | prose | prose -->
自定义元素可以通过一个名为 `nac3` 的 getter, 在自己的宿主上暴露一个
接口对象:

<!-- u 9d8b08a63d0f | 30 30 The `el.nac3` interface contract | prose | prose -->
组件通过实现这个 getter 来加入。不加入的组件对 NAC3 的调用方仍然不可
触及 (它们的内部保持私有, 正如浏览器所希望的)。

<!-- u d267ac2618bd | 31 31 Resolution semantics | heading | heading -->
#### 解析的语义

<!-- u d5f238d3820d | 31 31 Resolution semantics | prose | prose -->
在 `_deepQuery(selector)` 期间, 对每个访问到的、满足
`el.shadowRoot === null` 的元素 `el`:

<!-- u 3955816b33aa | 31 31 Resolution semantics | prose | prose -->
1. 若 `typeof el.nac3 === 'object'` 且 `el.nac3.query` 是函数, 运行时
   调用 `el.nac3.query(selector)`:
   - 返回值是一个 Element -> 解析成功。
   - 返回值是 `null` -> 这个 shadow 里没有匹配。
   - 返回值是别的任何东西 -> 发出
     `nac:shadow_protocol_violation` (每个宿主一次) 并跳过。
   - 抛出异常 -> 发出 `nac:shadow_blocked` (原因
     `'exposure_threw'`, 每个宿主一次) 并跳过。
2. 否则, 若 `el.hasAttribute('data-nac-shadow') === true` 且属性值为
   `'closed'`, 并且不存在 `nac3` 接口, 运行时发出
   `nac:shadow_blocked` (原因 `'not_exposed'`, 每个宿主一次)。这是
   作者对"我是一个刻意封闭的组件"这一调试信号的主动加入。
3. 否则: 该元素被当作没有 shadow 根的普通 light DOM 元素对待。

<!-- u 75f86a587f3d | 32 32 Error event detail shapes | heading | heading -->
#### 错误事件 detail 的形状

<!-- u d89cbc6658d3 | 32 32 Error event detail shapes | prose | prose -->
`nac:shadow_blocked` 的 detail:

<!-- u c01abbbc2bac | 32 32 Error event detail shapes | prose | prose -->
`nac:shadow_protocol_violation` 的 detail:

<!-- u cdc7ee5d5dc1 | 32 32 Error event detail shapes | prose | prose -->
两个事件都会冒泡 (`bubbles: true`) 并跨越 shadow 的边界
(`composed: true`)。去重是按宿主来的, 依靠运行时维护的一个 WeakSet;
同一个宿主发出每个事件**每次页面加载最多一次**。

<!-- u 5fd63d2eb19d | 33 33 Why voluntary | heading | heading -->
#### 为什么是自愿的

<!-- u 64413da3b9b6 | 33 33 Why voluntary | prose | prose -->
封闭 shadow 的不透明性是浏览器强制的。即使 NAC3 定义了一种非自愿的
机制, 浏览器也会阻止它。自愿暴露把"自己的公开表面在代理眼里长什么样"
的全部控制权, 留在组件作者手里。

<!-- u 374ef204681b | 33 33 Why voluntary | prose | prose -->
代价是逐个组件主动加入; 好处是符合 NAC3 的代理能够面对带封闭 shadow
组件的设计系统 (Salesforce Lightning、GitHub Primer 的部分组件、
对安全敏感的控件) 正常工作, 而不需要逐个组件写适配代码。

<!-- u 08aa8d40de06 | 34 34 Demos and tests | prose | prose -->
- `example-v23-shadow-closed.php` -- 正面例子
  (`<todo-card-closed-exposed>`) 与负面例子
  (`<todo-card-closed-blind>`) 并排摆放, 配有判定面板 + 实时事件日志。
- `runtime/test/v23-shadow.mjs` T4-T9 -- 覆盖每一类错误事件以及去重
  语义的单元测试。
- `guides/SHADOW_DOM_CLOSED.md` -- 给编写者的指南。

<!-- u 230b5b4555fa | 35 35 5.1.7 Auth-aware capabilities (v2.3) | heading | heading -->
### 5.1.7 感知授权的能力 (v2.3)

<!-- u eb36568e63b4 | 35 35 5.1.7 Auth-aware capabilities (v2.3) | prose | prose -->
NAC3 v2.3 允许清单按动作声明所需的能力, 并据此在派发之前拦住
`NAC.click` 和 `NAC.invoke`。代理会收到一次快速拒绝
(`code='capability_required'`), 而不是一次在服务端失败的往返。

<!-- u 3394e13a69f2 | 36 36 Manifest declaration | prose | prose -->
能力要求可以挂在元素层面或动词层面。两者都存在时, 动词层面胜出。

<!-- u ed181c92022d | 36 36 Manifest declaration | prose | prose -->
若要"与"的语义 ("用户需要具备所有这些能力"), 请通过分开的受拦动作分别
声明, 或者在宿主一侧的 `nac:action:requested` 监听器里组合。

<!-- u 41895cfbb955 | 37 37 Public API | heading | heading -->
#### 公开 API

<!-- u 5c22e765201e | 37 37 Public API | prose | prose -->
`setCapabilities` 整体替换这个集合 (用于登录或会话刷新)。
`grantCapability` / `revokeCapability` 是增量的。`userCapabilities`
返回一个快照数组。`setCapabilities(null)` 清空该集合。

<!-- u 519e43ca0c04 | 37 37 Public API | prose | prose -->
每当用户的角色发生变化, 宿主就调用它们。这个集合活在运行时里;
不需要重新加载清单。

<!-- u 4147b564fd7d | 38 38 Gate semantics | heading | heading -->
#### 门禁的语义

<!-- u b7a3a617e58d | 38 38 Gate semantics | prose | prose -->
在派发之前, `NAC.click(id)` 和 `NAC.invoke(id, payload)` 会查出对应的
清单条目 (元素 + 动词), 读取 `requires_capability`, 并调用
`_hasCapability`:

<!-- u 55539817baee | 38 38 Gate semantics | prose | prose -->
- 没有声明任何要求 -> 允许。
- 声明了要求, 且当前集合满足它 -> 允许。
- 声明了要求, 而当前集合不满足 -> 以
  `NacError('capability_required', ...)` 拒绝, 并发出带
  `detail.reason='capability_required'` 的 `nac:command:rejected`。

<!-- u 61bc21f3c289 | 38 38 Gate semantics | prose | prose -->
在 `click` 上, 门禁在 `not_found` / `disabled` / `hidden` 的检查之后
运行, 以便让最具体的失败浮上来。在 `invoke` 上, 门禁在请求事件发出
之前运行 (宿主永远看不到一次未授权的尝试)。

<!-- u 03badbc3eb0d | 39 39 Why this matters | prose | prose -->
没有门禁时, 一个调用 `NAC.click('finance.delete')` 的代理, 要么成功
(完全没有授权门禁 -> 安全漏洞), 要么在几秒之后由服务端以 403 失败。
有了门禁, 代理会同步地得知自己缺少该能力, 并能作出恰当反应 (请求另一
条流程、申请提权、把这个限制呈现给用户)。

<!-- u e2ef7786fa19 | 39 39 Why this matters | prose | prose -->
这是对服务端授权的补充 -- 不是替代。宿主仍然必须在服务端执行权限。
客户端的门禁是一次体验上的优化, 以及一个意图层面的信号, 不是安全
边界。

<!-- u cda6b9e803c0 | 40 40 Demos and tests | prose | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 条断言, 覆盖集合的设置与
  读取、授予与撤销、点击的门禁、invoke 的门禁、动词层面与元素层面的
  解析、"或"的语义、用 null 清空、对无效输入的拒绝, 以及无门禁动作的
  回归。

<!-- u 79530c72b823 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | heading | heading -->
### 5.1.2 严格校验开关 (v2.2; 默认值在 v2.3 翻转)

<!-- u 7206e583b3eb | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
`NAC.STRICT_VALIDATION` (布尔)。为 `true` 时, 遇到下列任一情况,
`NAC.register()` 会抛出一个带 `code='strict_validation'` 和 `findings`
数组的 `Error`:

<!-- u 1f68e4a109ee | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `manifest_role_unknown` -- 条目的角色在规范集合之外。
- `tab_id_manifest_role_drift` -- id 匹配 `^tab\.` 但角色不是 `'tab'`。
- `manifest_dom_role_mismatch` -- 挂载在 DOM 上的元素的
  `data-nac-role` 与清单条目的角色不同。

<!-- u c981b4852469 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
**默认值:**

<!-- u 1aa996774f91 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- **v2.2.x:** `false` (仅警告)。采用方需要一个迁移窗口。
- **v2.3.x:** **`true`** (抛出)。迁移窗口随 v2.2 这条线关闭。清单里
  带着大量偏差的采用方, 可在任何 `register()` 调用之前设置
  `NAC.STRICT_VALIDATION = false` 退出。
- **v3.0:** 这个开关被移除 (严格是唯一的模式)。

<!-- u cf1e1b799422 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
清理偏差发现项的操作手册见
`guides/MIGRATION_v2.2_to_v2.3.md`。

<!-- u cdd2e2a2034f | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
所有异步方法都会以一个 `NacError` 拒绝, 其 `code` 是下列之一:

<!-- u 7cdfcbe3b161 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `not_found` -- 指名的元素、角色或动词不在 DOM 中。
- `invalid` -- 参数的形状不对。
- `disabled` -- 元素带有 `disabled` 或 `aria-disabled='true'` (仅
  `NAC.click`; 自 v2.3 的热修复起, `NAC.invoke` 不再检查, 见 5.1.4
  节)。
- `hidden` -- 元素在屏幕之外、带 `aria-hidden='true'`, 或尺寸为零。
- `capability_required` -- 清单声明了 `requires_capability`, 而当前的
  `NAC.userCapabilities()` 集合不满足它 (v2.3, 见 5.1.7 节)。
- `timeout` -- 副作用已派发, 但合规确认事件在 5 秒内没有到达
  (`invoke` 是 30 秒)。**超时意味着真正的失败**: 处理函数可能挂住了,
  确认可能从未接线, 也可能发生了一次网络竞态。除非调用方通过别的通道
  拿到了副作用的证据, 否则必须把超时当作失败。

<!-- u d50c9290e353 | 42 42 5.2 Introspection | heading | heading -->
### 5.2 自省

<!-- u 68e75bf70e68 | 43 43 5.3 Data tables (since 2.1) | heading | heading -->
### 5.3 数据表 (自 2.1 起)

<!-- u e835e9440f25 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
数据表的原语**不是**核心运行时 (`js/nac.js` / `@nac3/runtime` 的
`nac.mjs`) 的一部分。它们随棕地扩展模块
`js/nac-v2-extensions.js` (发布为 `@nac3/runtime/extensions`) 一起提供,
该模块加载后会把它们挂到同一个 `window.NAC` 对象上。要得到 `dt_*`
这一表面, 请在核心运行时之后加载扩展模块:

<!-- u 1702f2abb7ea | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
下面这些方法只在扩展模块已加载时存在; 在只有核心的运行时上调用它们
不会有任何效果 / 返回 `undefined`。

<!-- u ebe9fa027ecd | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
一张数据表有一个 `subkind`:

<!-- u 731086aa49b1 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
- `collection` -- 有序的行, 可选带事务性提交。用于发票行、购物车条目、
  日志记录。
- `matrix` -- 行 x 列的网格, 每个格子都带一个值。用于权限矩阵、排班
  网格。
- `matrix-singletree` -- 每一行折叠成一棵树的矩阵 (少见)。

<!-- u bf57d7617b5a | 44 44 5.4 Strict resolution + disambiguation (v2.4) | heading | heading -->
### 5.4 严格解析 + 消歧 (v2.4)

<!-- u 5ce8d66447ea | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
NAC3 v2.4 把 id、动词、限定词、标签的解析变得**严格**。那些把一次请求
解析到单个 DOM 元素的动词 -- `click_by_verb`、`tab` (单参数形式) 和
`tab_by_label` -- 不再猜了。当一次请求解析到零个候选或多于一个候选时,
运行时会抛出一个带着候选清单的 `NacError`, 并发出一个
`nac:disambiguation_requested` 事件, 而不是默默派发给第一个大致相似
的那个。

<!-- u 1360c72f2adf | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
这就是**零静默损害**这条不变式。它为辅助软件和代理调用方而存在: 在
那里, 默默派发到错误的元素又没有恢复的路径, 是一个安全层面的阻塞项。
2.4 之前那种宽松的行为 -- 一个按子串 `indexOf` 的兜底, 会解析到第一个
大致相似的那个 -- 已被移除。

<!-- u 61c212ab5c75 | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
> 向后兼容: v2.4 是一次*契约行为*的变更。本来就传入无歧义参数的代码
> 路径照旧工作。依赖宽松的 `indexOf` 兜底来解析到第一个大致相似者的
> 代码路径, 现在会抛出异常 -- 这是设计使然。

<!-- u 9ded25436c09 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | heading | heading -->
#### 5.4.1 限定词的严格匹配 (`click_by_verb`)

<!-- u 03e301b58109 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`click_by_verb(plugin, verb, opts?)` 在共享
`data-nac-action="<verb>"` 的 DOM 节点之间挑选。当提供了
`opts.qualifier` (一个字符串) 时, 一个元素**只有**在它的
`data-nac-id` 满足下面条件时才算匹配:

<!-- u 3c202d4daa0e | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
也就是: id 完全相等, 或者是分隔符 `__` 之后锚定的后缀。**没有按子串的
兜底。**一个只是某个 id 的子串的限定词 (既不相等, 也不是锚定的
`__suffix`) 不算匹配。

<!-- u a814e14491fc | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
- 0 个匹配 -> 抛出 `NacError('no_matching_instance', ...)`。
- 恰好 1 个匹配 -> 解析并点击。
- 多于 1 个匹配 -> 抛出 `NacError('ambiguous_qualifier', ...)`。

<!-- u 4218e75d95da | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`opts.qualifier_ordinal` (一个数) 跳过限定词匹配, 在共享该动词的所有
DOM 元素之间按位置挑选。

<!-- u d62dc6b56ca3 | 46 46 5.4.2 Strict id resolution (`tab`) | heading | heading -->
#### 5.4.2 id 的严格解析 (`tab`)

<!-- u 1a464a4756f3 | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
`tab(plugin, id)` 的单参数形式: DOM 中 `data-nac-id` 的完全匹配胜出。
否则运行时会去找 id 以 `id + "__"` 开头的实例:

<!-- u 2cae0a8b088f | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
- 0 个受限定的实例且没有完全匹配的 id -> `no_matching_instance`。
- 恰好 1 个 -> 解析成功。
- 多于 1 个 -> `ambiguous_tab` (请传入完整的受限定 id)。

<!-- u 9dd62e535c05 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | heading | heading -->
#### 5.4.3 标签的严格解析 (`tab_by_label`)

<!-- u 6bd19a3dd928 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | prose | prose -->
`tab_by_label(plugin, label)` 把一个人类可读的标签解析到一个选项卡,
依次尝试: 与清单标签的完全匹配、清单里的模糊 / 子串匹配、与 DOM 文本的
完全匹配、与 DOM 文本的模糊匹配。若任一层得到多于一个匹配, 它会抛出
`NacError('ambiguous_label', ...)`; 若没有任何一层匹配, 它会抛出
`NacError('not_found', ...)`。所发出事件的 `reason` 字段会记下是哪一层
出现了歧义 (`ambiguous_label_exact`、`ambiguous_label_fuzzy`、
`ambiguous_label_exact_dom`、`ambiguous_label_fuzzy_dom`, 或
`no_matching_label`)。

<!-- u 4da1ef43f342 | 48 48 5.4.4 Error codes | heading | heading -->
#### 5.4.4 错误码

<!-- u b30b09fb4fb9 | 48 48 5.4.4 Error codes | prose | prose -->
| `err.code` | 由谁抛出 | 含义 |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (限定词)、`tab` | 没有元素匹配该限定词 / id |
| `ambiguous_qualifier`  | `click_by_verb` | 多于 1 个元素匹配该限定词 |
| `ambiguous_tab`        | `tab`           | 多于 1 个受限定的 `id__` 实例匹配 |
| `ambiguous_label`      | `tab_by_label`  | 多于 1 个选项卡匹配该标签 (任一层) |
| `not_found`            | `tab_by_label`  | 没有任何选项卡匹配该标签 |

<!-- u 2eacef367ba7 | 49 49 5.4.5 The `err.candidates` shape | heading | heading -->
#### 5.4.5 `err.candidates` 的形状

<!-- u d9e50d2513fb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
每个消歧错误都带着一个 `candidates` 数组。每个候选恰好是:

<!-- u bc9f0faf0ccb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
`nac_id` 是该元素的 `data-nac-id`。`label` 的解析顺序是: 优先
`aria-label`, 然后是修剪过的 `textContent` (截到 120 个字符), 最后退回
到 `data-nac-id`。这份清单是对照 DOM 校验过的 -- 它列出的是调用方可以
从中挑选的真实元素。`NacError` 把 `candidates` 合并到抛出的 `Error`
上, 于是 `err.code`、`err.message` 和 `err.candidates` 三者都有值。

<!-- u 652f14fc6baa | 50 50 5.4.6 The `nac:disambiguation_requested` event | heading | heading -->
#### 5.4.6 `nac:disambiguation_requested` 事件

<!-- u 595fd49c77a0 | 50 50 5.4.6 The `nac:disambiguation_requested` event | prose | prose -->
每当一次严格解析的调用失败 (没有匹配, 或者匹配太多), 运行时都会在
抛出异常*之外*, 向 `document` 派发一个
`nac:disambiguation_requested` 的 `CustomEvent`。这次发出是尽力而为的:
若派发失败, 运行时照样抛出。

<!-- u e258631d1e18 | 51 51 5.4.7 How a caller disambiguates | heading | heading -->
#### 5.4.7 调用方如何消歧

<!-- u 4277d2b1e5ff | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
拿到候选清单 (来自 `err.candidates` 或 `event.detail.candidates`) 之后,
调用方挑一个, 并用下面任一方式重新派发:

<!-- u 874e8bd6dc4a | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
1. **完整的 `nac_id`** -- `NAC.click(candidate.nac_id)`。这是规范的
   恢复路径: 候选本身已经带着那个精确的 id。
2. **锚定的 `__suffix`** -- 把该实例精确的后缀作为限定词传给
   `click_by_verb`。
3. **`opts.qualifier_ordinal`** -- 在共享该动词的元素之间按位置选择
   (按 DOM 顺序)。

<!-- u 830efd33c855 | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
完整走通的参考是 `example-v24-disambiguation.php`; 这个契约由
`runtime/test/stage2-disambiguation.mjs` 和
`runtime/test/stage7-strict-resolution.mjs` 覆盖。

<!-- u 9a85added5a4 | 52 52 6. Events | heading | heading -->
## 6. 事件

<!-- u 3a66eff18a73 | 52 52 6. Events | prose | prose -->
每个动作都会发出一个确定的完成事件。运行时的 `NAC.click()` 会等候这个
事件, 并在它发出时解决。

<!-- u 97fd131e3759 | 52 52 6. Events | prose | prose -->
| 角色 | 成功事件 | 失败事件 |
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
### 6.1 事件 detail 的形状

<!-- u 963657156129 | 53 53 6.1 Event detail shape | prose | prose -->
每个事件的 detail 都带着规范的 id 字段, 再加上 `plugin`:

<!-- u 1c1a163a8447 | 54 54 6.2 Emitting from a host handler | heading | heading -->
### 6.2 从宿主的处理函数里发出

<!-- u e16fdbe62bd6 | 54 54 6.2 Emitting from a host handler | prose | prose -->
点击处理函数必须在它的同步副作用之后, 发出对应的成功事件:

<!-- u 495a09517d94 | 54 54 6.2 Emitting from a host handler | prose | prose -->
若这项工作是异步的, 请在解决之后发出。若这项工作失败, 请发出
`nac:action:failed`, 带上 `{detail: {plugin, action_id,
error: <message>}}`。

<!-- u 6edbabccfab8 | 54 54 6.2 Emitting from a host handler | prose | prose -->
v2.2 的运行时将提供 `NAC.bindAction(el, handler, ctx)`, 它包住
`addEventListener` 并自动发出。

<!-- u 7160fc51611b | 55 55 6.3 Why not use the click event itself? | heading | heading -->
### 6.3 为什么不直接用点击事件本身?

<!-- u 1baa670f9949 | 55 55 6.3 Why not use the click event itself? | prose | prose -->
DOM 的 `click` 事件在处理函数运行之前就发出了。NAC3 的契约需要知道的是
**副作用何时完成**, 而不是点击何时开始。因此才有这一族独立的事件。

<!-- u 8c146906a8b5 | 56 56 7. Provenance | heading | heading -->
## 7. 来源

<!-- u cda1f0fe1033 | 57 57 7.1 isTrusted | heading | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 57 57 7.1 isTrusted | prose | prose -->
对于由人发起的点击 (真实的鼠标、真实的按键、屏幕阅读器的激活),
`event.isTrusted` 是 `true`; 对于合成的点击 (`element.click()`、对手工
构造的 MouseEvent 调用 dispatchEvent、自动化), 它是 `false`。

<!-- u a62b76a788d4 | 57 57 7.1 isTrusted | prose | prose -->
NAC3 必须通过成功事件里的 `event.detail.is_trusted` 把它暴露出来。
执行对安全敏感动作的宿主 (付款、删除) 可以要求
`is_trusted === true` 并拒绝合成的点击。参考演示
`example-v20-full.php` 里有一对按钮
(`v20_panel.istrusted_real` 和 `v20_panel.istrusted_fake`) 演示了这个
区别。

<!-- u 99edfdf1816d | 58 58 7.2 HMAC-signed manifests | heading | heading -->
### 7.2 用 HMAC 签名的清单

<!-- u eaddcc19c68b | 58 58 7.2 HMAC-signed manifests | prose | prose -->
清单可以带一个 `provenance` 块:

<!-- u a1e273bf09d9 | 58 58 7.2 HMAC-signed manifests | prose | prose -->
运行时会在清单的稳定序列化结果上 (排除签名本身) 计算期望的 HMAC, 并
拒绝签名不符的清单。多租户部署用它来防止一个租户伪造另一个租户的
清单。

<!-- u 42eadfcaf1d4 | 59 59 7.3 Threat model | heading | heading -->
### 7.3 威胁模型

<!-- u e7fda825444a | 59 59 7.3 Threat model | prose | prose -->
完整的威胁模型见 `SECURITY.md`。简短版本:

<!-- u e1934c89ce6b | 59 59 7.3 Threat model | prose | prose -->
- NAC3 不认证**用户**。那是你的认证层的工作。
- NAC3 认证**清单** (HMAC)。
- NAC3 区分真实点击与合成点击 (isTrusted), 这样宿主可以对敏感动词
  拒绝后者。
- NAC3 不防护以用户权限运行的恶意代理。这样的代理能做用户能做的一切。

<!-- u 4f92477e8bbc | 60 60 8. Conformance levels | heading | heading -->
## 8. 合规级别

<!-- u f5b96249fe7b | 60 60 8. Conformance levels | prose | prose -->
级别写作 **NAC3 Conformance Level 1**、**2** 或 **3**。级别的名称不是
协议的名称: 校验器、报告或合规声明必须用
`api/latest/levels.json` 中发布的标识符
`nac3-conformance-level-<1|2|3>` 来引用级别, 绝不用显示名称。8.1 节
记录了这些级别在 2.5.0 之前所用的名称。

<!-- u d73a01bfbec7 | 60 60 8. Conformance levels | prose | prose -->
一个页面达到 **NAC3 Conformance Level 1**, 条件是:

<!-- u c1930925a457 | 60 60 8. Conformance levels | prose | prose -->
- 每个代理应当能够操作的可点击控件都带有 `data-nac-id` 和
  `data-nac-role`。
- 每一个带 `data-nac-role="action"` 的元素都在其副作用**之后**发出
  `nac:action:succeeded`,**但当该副作用是一次卸载文档的导航时例外**:那
  里没有「之后」——没有谁留下来发出这个事件,也没有谁留下来听它。这样的元
  素**可以**在导航**之前**发出,这正是让代理能够等待确认的办法;而校验器
  **必须**把没有发出的那些报告为「发生了导航」,而不是报告为失败。(直到
  2.6,这一条都没有例外,所以一个动作全是朴素 `<a href>` 链接的页面根本
  无法达到等级 1 ——本项目自己的首页上 39 个动作里有 31 个就是这样的链
  接。参考校验器早就把它们分开并回答 `unverified`;缺的是这句话。审计
  N-38,已在 2.7.0 关闭。)
- 该页面通过 `NAC.register()` 至少注册一份插件清单。
- 对每个已公布的 id, `NAC.click(id)` 都能工作。

<!-- u 8fea90259550 | 60 60 8. Conformance levels | prose | prose -->
一个页面达到 **NAC3 Conformance Level 2**, 还要:

<!-- u 5e795ab46846 | 60 60 8. Conformance levels | prose | prose -->
- 在清单里**显式**声明自己的表面,而不是留给别人从 DOM 去推断;两种已发
  布的形状都可以:每个条目都带 `role` 的 `elements[]`——这是第 4 节的规范形
  状——或者历史遗留的 `tabs[]` / `fields[]` / `actions[]` 数组。(直到 2.6,
  这一条只点了那三个遗留数组的名,所以一个按照第 4 节所记写法写出来的页面,
  按它自己的字面就达不到等级 2 ——包括本项目自己的首页,它的两份清单用的是
  `elements[]`。审计 N-37,已在 2.7.0 关闭。)
- 对每个面向用户的标签, 提供覆盖 NAC3 全部 10 个区域设置的
  `label_i18n`。
- 实现 v2.0 的棕地原语: 作用域树、瞬时捕获、autoRegister.watch。
- 通过 `NAC.validate_global({probe: false})`, 且严重度为 `error` 的
  发现项为零。

<!-- u f9a2abaf6fbe | 60 60 8. Conformance levels | prose | prose -->
一个页面达到 **NAC3 Conformance Level 3**, 还要:

<!-- u 31ae71ba8c81 | 60 60 8. Conformance levels | prose | prose -->
- 带有用 HMAC 签名的清单。
- 对安全敏感的动词区分 `isTrusted`。
- 通过 `NAC.validate_global({probe: true})`, 且发现项为零。

<!-- u c76a5cbd0d90 | 60 60 8. Conformance levels | prose | prose -->
NPM 包的命令行 (`npx nac3 validate <url>`) 会报告一个页面所达到的最高
级别。(该包提供 `nac3` 和 `nac` 两个可执行名; 两者都指向同一个命令
行。)

<!-- u 45c18bc89776 | 61 61 8.1 Historical level names (v2.5) | heading | heading -->
### 8.1 级别的历史名称 (v2.5)

<!-- u e497f12e1675 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
在 2.5.0 之前, 这三个级别写作 `NAC-1`、`NAC-2` 和 `NAC-3`。那些名称
与协议名 `NAC3` 只差一个连字符, 于是"本页符合 NAC-3"无法与"本页实现了
NAC3"区分开来, 而被要求报告级别的代理, 也没有一个无歧义的字符串可报。

<!-- u 4da6a2838062 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
旧名称作为历史别名仍然可读: `api/latest/levels.json` 把每一个都作为
`legacy_display_name` 发布在它原属的级别旁边, 这样 2.5.0 之前写的文档
仍然能对应到一个级别。它们**不具**规范性。新的文本、校验器的输出和
合规声明, 都使用级别编号或已发布的标识符。

<!-- u 25cf5f341851 | 62 62 9. Versioning | heading | heading -->
## 9. 版本管理

<!-- u f434370102cd | 62 62 9. Versioning | prose | prose -->
NAC3 遵循 semver:

<!-- u 21961e924493 | 62 62 9. Versioning | prose | prose -->
- **主版本**跃进: 对公开 API 或传输格式的破坏性变更。采用方需要改
  代码。
- **次版本**跃进: 新功能, 向后兼容。旧代码继续工作。
- **补丁**跃进: 缺陷修复, 仅文档的变更。

<!-- u 354961fe88c7 | 62 62 9. Versioning | prose | prose -->
弃用策略: 在版本 `X.Y.0` 中被标记为 `@deprecated` 的功能, 不会早于
`(X+1).0.0` 被移除。发布说明会明确记录每一次移除。

<!-- u 6040a078d2c9 | 62 62 9. Versioning | prose | prose -->
NPM 包的版本映射规范的版本: `@nac3/runtime@X.Y.Z` 实现 NAC3 vX.Y,
其上再加 Z 个补丁修订。这个例子刻意用占位符写成: 在这句话里写一个具体
版本, 到下一个发布就过期了, 而本文档确实在该包早已前进之后, 还长期
带着 `2.1.3`。

<!-- u db4793e191d0 | 63 63 9.1 Prereleases and dist-tags | heading | heading -->
### 9.1 预发布版与 dist-tag

<!-- u c525c183f446 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
带预发布尾巴的版本 (`-alpha.N`、`-beta.N`、`-rc.N`) **不是**本规范的
一次发布。它存在的目的, 是让一项变更在被承诺之前先被演练。

<!-- u 06f01c7dd1c2 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
- **`latest` 永远只指向一个稳定版本。** 不带标签的
  `npm install @nac3/runtime` 必须解析到一个没有预发布尾巴的版本。
  按默认安装的采用方, 绝不会意外拿到预发布版。
- **预发布版在它们自己的 dist-tag 下发布** (`alpha`、`beta`、`rc`)。
  加入是显式的: `npm install @nac3/runtime@alpha`。
- **预发布版里的任何东西都不是承诺。** 在其中引入的任何表面, 都可能
  在承载它的稳定版本之前改变或消失。第 10 节的稳定性保证和第 12 节的
  发现项编码保证, 都从稳定版本开始。
- **预发布版绝不会被撤销发布**, 也绝不会被追溯地重贴成 `latest`。
  已发布内容的记录会保持可读。

<!-- u 5ff3ab15b820 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
参考运行时的权威版本是 `js/nac.js` 里的常量 `NAC.version`, 并且它也
作为数据发布: `api/latest.json` 分别带着 `stable` 和 `prerelease` 两个
指针 (任一个都可以是 `null`), 而每个已发布的产物都带着自己的
`channel` 字段。需要稳定契约的消费方只读一个字段就能拒绝, 不必解析
任何版本字符串, 也不必相信任何标签。

<!-- u 5f55983494b3 | 64 64 10. Validators | heading | heading -->
## 10. 校验器

<!-- u 2f3408ca1b03 | 65 65 10.1 Runtime: `NAC.validate_global()` | heading | heading -->
### 10.1 运行时: `NAC.validate_global()`

<!-- u ace4de89e478 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
它遍历活的 DOM 以及已注册的清单, 返回一个**具名分组的对象**: 每个条件
一个分组, 每个分组都是一个发现项数组。自 2.5.0 起, 每个分组的每个
发现项都带着 `code` 和 `severity`, 于是 CI 的集成可以按编码拦截, 而
不必解析消息:

<!-- u b70bb1413747 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
这些代码、它们的严重程度以及对每一个该做什么,作为数据发布在
`api/latest/findings.json` 的 `global_buckets` 之下。发现代码在补丁版
本之间是稳定的;新代码只在次版本跃迁时出现,并且一个代码永远不会被
重用于另一种条件(第 12 节,承诺 4)。最后四个在 2.7.0 加入,只有在
请求校验器进行探查时才会报告。

<!-- u 192d0942f2ba | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`gated` 不是一个发现桶。** 声明了什么能打开自己的元素,是在守约而
不是违约,因此 `gated` 被排除在 `ok`、`has_errors` 以及一致性等级 3
的“零发现”门槛(第 8 节)之外。之所以仍然报告它,是因为读取校验报告
的智能体,正是那个需要知道“眼前这个 id 得先打开一块面板”的人。

<!-- u ffa48b4fd1d1 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`probe` 选项(2.7.0)。** `probe: false` 是默认值,也是 2.5 所做的全
部:把注册的清单与 DOM 中存在的 id 相比较,这是两个列表之间的比较。
`probe: true` 还会问,每个被声明的元素是否可以「被操作」,而回答这个
问题的正是两个新分组:`ambiguous` —— 同一个 id 出现在多于一个节点
上,于是 `find()` 按文档顺序解析它,重排标记就会改变代理的行为;
`unreachable` —— 已挂载,但处在 `aria-hidden="true"` 之后、`inert`
之后,或者没有被显示,而这正是 `NAC.click()` 用 `NacError('hidden')`
拒绝的情形。探查读取 DOM 和计算后的样式;它不点击任何东西,也不改动
任何东西。直到 2.6,参考运行时都把这个函数声明为「没有参数」,并完全
忽略 `probe`,因此第 8 节里等级 3 的检查只是等级 2 的检查加上更严的阈
值,而不是那句话所暗示的更深的检查(审计 N-35,已在 2.7.0 关闭)。

<!-- u ab93934bfc7f | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**2.5.0 之前的版本不给这些分组附上任何编码**, 而本节描述的是一个扁平
的发现项数组 -- 参考运行时从未返回过那种形状 (审计 N-14、N-34)。

<!-- u 656369a32729 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**2.5.0 的行为变更 (审计 N-33)。** 在 2.5.0 之前, 这个校验器背后的
收集器只读清单的旧式分组 (`actions`、`fields`、`tabs`、`kpis`、
`charts`, 以 `nac_id` 为键), 从不读第 4 节那个规范形状
`elements: [{ id }]`。因此, 面对一份按文档方式写成的清单, 它报告
`total_ids: 0`, 把每个已声明的元素都列为孤儿, 根本无法报告重复、未挂载
的 id 或违反约定的情况, 却仍然回答 `ok: true`。自 2.5.0 起两种形状都
会读。曾用 `has_errors` 拦截 CI 的宿主, 在升级之后可能看到第一次失败:
那是一直都在那里的真实问题, 不是新规则。

<!-- u 8cb460800177 | 66 66 10.2 CLI: `npx nac3 validate <target>` | heading | heading -->
### 10.2 命令行: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
它包住 `validate_global`, 再加上一次 HTML 与清单一致性的静态检查。
退出码:

<!-- u 54affecdb5b9 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
- `0` -- 没有严重度 >= 所配置阈值的发现项。
- `1` -- 有发现项。
- `2` -- 目标自身加载失败。

<!-- u 62c5dfe68407 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
在 CI 里很有用: `npx nac3 validate ./dist/index.html --severity=error`。
该包以两个可执行名 `nac3` 和 `nac` 暴露这个命令行; 用哪个取决于哪个
不与你 PATH 上的其他工具冲突。

<!-- u 01fa36c8d26c | 67 67 11. The system around NAC3 | heading | heading -->
## 11. NAC3 周围的系统

<!-- u 7ad464281bfd | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 是一个契约层。要把一个符合 NAC3 的页面变成一个语音驱动的应用,
你还需要:

<!-- u 10116f319016 | 67 67 11. The system around NAC3 | prose | prose -->
1. **一个语音转文字的来源** (浏览器的 SpeechRecognition、Whisper 的
   API 等)。
2. **一个 LLM 中介**, 它接收用户的文本 + 页面的 `NAC.describe()`
   快照 + 一个 i18n 提示, 然后发出结构化的动作:
   `[{kind: 'click', nac_id: 'X'}, {kind: 'fill', nac_id: 'Y',
   value: 'Z'}]`。见 `guides/LLM_WIRING.md`。
3. **一个聊天客户端**, 它维持对话并派发这些动作。参考实现是
   `js/nac-chat-client.js`。
4. **一个文字转语音的出口**, 用于口头回应 (浏览器的
   SpeechSynthesis、ElevenLabs 等)。

<!-- u 400f6554acb4 | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 只标准化第 2 步的输入 / 输出形状 (`NAC.describe()` 的快照 + 动作
的形状)。第 1、3、4 步在规范之外; 你可以随意组合。

<!-- u 8fdddb8efd47 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | heading -->
### 11.1 没有屏幕的助手走中间人这条路 (v2.7)

<!-- u a1d3dbe29a30 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
没有屏幕的来访者 -- 一个网页上的语音应答系统, 一个嵌在设备里的助手,
一个没有打开任何页面的语音执行器 -- 用的是同样那四个部件。确切地只有
两件事变了, 而且两件都不是新的原语:

<!-- u 53c30ad543d7 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
1. **第 2 步的输入是清单。** 没有页面可拍照, 所以能力快照是
   `NAC.describePlugin(slug)` 加上用 `NAC.read` 读到的已声明状态 --
   而不是 `NAC.describe()`。15.11 的标签、提示、参数和单位, 正是让那份
   快照可以被说出来的东西, 它们就是为此存在的。
2. **分派器用 `NAC.call` / `read` / `subscribe`**, 换成页面则会用
   `click` / `fill` / `tab`。变的是动词, 契约没变。

<!-- u 039f62950e37 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
第 2 步的输出没变: 同样的结构化意图形状。第 1 步和第 4 步 -- 识别器
和合成器 -- 仍然在本规范之外, 本节也不把它们拉进来。

<!-- u 2c54f0c053b4 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
另一侧的应用必须处在无屏剖面 (第 19 节) 之中, 调用才可能被审计: 既没
有文档也没有事件接收口时, 没有人接收那条来源记录, 于是 19.4 选择拒绝,
而不是在无人见证的情况下动手。

<!-- u 6e0906f8770c | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
参考: `demos/v27-headless-voice/voice-broker.mjs`, 它的文件头写明一次
真实部署会替换四个部件中的哪一个、保留哪一个。所有者的决定 D-26
(2026-11-25) 把这道门写了下来; 门本来就在, 只是没有文档。

<!-- u 9bd0d10006ac | 69 69 12. Stability guarantees | heading | heading -->
## 12. 稳定性保证

<!-- u d448e3d3251d | 69 69 12. Stability guarantees | prose | prose -->
本规范所承诺的:

<!-- u 299877632664 | 69 69 12. Stability guarantees | prose | prose -->
1. 第 1 节那组规范角色不会缩减。次版本里可以添加新角色。
2. 第 6 节那族事件不会改名。次版本里可以添加新事件。
3. `NAC.click`、`NAC.fill` 等的动词, 在次版本里不会改变形状。`opts`
   里可以出现新的可选字段。
4. `validate_global` 的发现项编码, 不会跨次版本被重新用于不同的条件。
   自 2.5.0 起, 这个校验器的每个分组都带一个编码, 并且全部连同严重度
   发布在 `api/latest/findings.json`: 比较两个已发布的版本, 被重用的
   编码不读任何源码就能看见。

<!-- u 7401ca7e951e | 69 69 12. Stability guarantees | prose | prose -->
本规范**不**承诺的:

<!-- u 0f44826d96f1 | 69 69 12. Stability guarantees | prose | prose -->
1. 错误消息的确切措辞 (那些是 i18n 目录里的字符串; 各语言版本可能
   变动)。
2. 查找元素所用的 DOM 策略 (今天是 `querySelector`; 以后可能改成更快
   的索引)。
3. 清单内部缓存的布局。请把清单当作: 宿主一侧只写, 代理一侧只读。

<!-- u a6934dd2b815 | 70 70 13. Open questions | heading | heading -->
## 13. 未决的问题

<!-- u f9ce60b69c5c | 70 70 13. Open questions | prose | prose -->
它们就在**这里**、在本节里被追踪。较早的一版把这里题为"未决的问题
(另行追踪)", 却从未说"另行"是在哪里; 当时没有别的登记册。一个得出
决定的问题会离开下面这张表, 进入它所影响的那一节。一个变成具体提案的
问题会获得一个 RFC, 而那些 RFC 索引在
[`rfcs/README.md`](rfcs/README.md), 流程在
[`CONTRIBUTING.md`](CONTRIBUTING.md)。

<!-- u dcb4765e57ff | 70 70 13. Open questions | prose | prose -->
每一行都带着它最后一次被评估的版本, 这样读者就能把一个活着的问题与一个
被放弃的问题区分开来。**没有任何一行带着目标版本**: 一个带日期的承诺
过了它的日期, 比一个不带日期的更糟 -- 那正是第 5 节在
`payload_schema` 上犯过的错。

<!-- u 7ba7f85b6358 | 70 70 13. Open questions | prose | prose -->
| 问题 | 状态 | 最后评估 | 现状如何 |
|----------|-------|---------------|-----------------|
| `data-nac-role="navigation"` 是否应该在某些情况下解析到选项卡? | **已决定: 不** | v2.5 | 在 2.2.0 决定, 此后一直强制: 带 `tab.` 前缀而角色为 `navigation` 的 id 会触发 `tab_id_manifest_role_drift`, 而在 `STRICT_VALIDATION` (自 2.3.0 起默认为 `true`) 之下 `NAC.register` 会抛出。`tab_by_label` 只从 `m.tabs[]` 和 `elements[role=='tab']` 解析选项卡。`navigation` 是一个地标区域, 绝不是可切换的面板。见第 1 节和第 10 节。 |
| `NAC.click()` 是否应该接受相对的 id (例如 `'./save'`)? | **未决, 未实现** | v2.5 | 解析器完全匹配 `data-nac-id` 并按插件限定范围: 当前活动的插件, 或 `opts.plugin` 指定的那个。那种限定已经覆盖了这个问题当初要解决的场景 (`NAC.click('save', {plugin:'invoice'})`), 所以对相对写法的压力很低, 也没有任何进行中的工作。要决定它, 就意味着给第 2 节加上一套路径文法 -- 而在那一节里, id 被明确声明为对运行时不透明。 |
| 清单是否应该支持跨插件的继承 / 扩展 (一份基础清单被某个租户扩展)? | **未决, 下一个主版本的候选** | v2.5 | 未实现。**不要与第 15 节混淆**, 那个"插件扩展契约"在 v2.5 已经发布, 是一套面向 backend 的路由机制 (`registerPlugin` / `call` / `read` / `subscribe`), 不是清单的继承。这里的问题是一份清单派生自另一份, 它触及第 2 节关于 id 唯一性的规则, 这也是它被留到主版本的原因。 |
| `payload_schema` 的强制是否应当被形式化并开启? | **已决定:不 —— 它保持为信息性** | v2.7.0 | 在 2.7.0 决定(D-15),此前它开放且无日期地过了三个版本。按分量排列的三条理由。(1) 代理无法把会校验的宿主和不会校验的宿主区分开,因此一个只有「某些」运行时会强制的模式,比谁都不强制的模式更糟:两种情况下代理都必须在发送前自行校验,而这正是第 5 节已经告诉它的。(2) 开启强制会让每一个已经在现场的清单在升级时都成为被拒绝的候选:这个字段自 2.3 起一直被接受却从未被检查过,所以谁的模式都不必是对的。(3) 语法之所以是一个 JSON-Schema 形状的子集,正是为了让运行时不必自带一个校验器;把它形式化就毁掉了这一点。想校验负载的宿主在自己的 `nac:action:requested` 监听器里做,那里还有模式所没有的应用上下文。 |
| `validate_global()` 的发现项是否应该带上已发布目录里的编码? | **已决定: 是, 在 2.5.0 发布** | v2.5 | 每个分组的每一项都带着 `code` + `severity`, 于是第 12 节的承诺 4 现在覆盖的是一个真实的集合, 而不是一个空集。这五个编码发布在 `api/latest/findings.json` 的 `global_buckets` 之下, 而生成器是从一个会触发每个分组的测试样例里**读出**它们的, 不是手写: 上一版给一个自 2.5.0 起就带编码的分组写了 `code: null`, 并把两种说法发布在同一个文件里。构造那个样例也正是发现审计 N-33 的过程: 那个校验器看不见一份按规范形状写成的清单。见 10.1。 |

<!-- u 1ba12333695c | 71 71 13.5 Governance | heading | heading -->
## 13.5 治理

<!-- u 091136995f4a | 71 71 13.5 Governance | prose | prose -->
NAC3 目前由 Yujin 看护。规范、文档和参考运行时全部以 Apache-2.0
发布。(在 2.5 之前双仓库的时期, 运行时被标为 MIT; 在 2026-05-23 的
整合中, 它在 NAC3 的所有产物上被统一为 Apache-2.0。见 `LICENSE` 和
`runtime/LICENSE`。) Yujin 承诺: 当采用程度足以证明需要中立治理时,
就把 NAC3 移交给一个中立的基金会 (W3C 社区组、Linux Foundation, 或
同等的行业机构)。在那之前, 规范的变更遵循 `CONTRIBUTING.md` 中记录的
RFC 流程, 任何影响公开 API 或传输格式的变更, 都有至少 14 天的公开评论
期。

<!-- u fd9fc738b52c | 71 71 13.5 Governance | prose | prose -->
给采用方: 统一的 Apache-2.0 许可保证, 无论 Yujin 的公司状态如何变化,
规范与运行时都能存续。你可以分叉其中任何一个、运行其中任何一个、发布
其中任何一个, 今天可以, 我们不在之后也可以。本文档记录下这个承诺, 是
为了让通往这种存续的路径是明示的, 而不是默认的。

<!-- u 4d62e1227df1 | 72 72 14. Reference implementation | heading | heading -->
## 14. 参考实现

<!-- u 52d4fad55b7e | 72 72 14. Reference implementation | prose | prose -->
规范的实现就是作为 NPM 包 `@nac3/runtime` 分发的参考运行时。版本的
规范来源是运行时自己的常量 `NAC.version`, 它作为数据发布在
`api/latest.json` (见 9.1 节)。本节刻意不再重述一个版本号: 它曾在该包
早已前进之后还带着 `2.5.0-alpha.5`, 那与从第 5 节和第 9 节移除的过时
例子属于同一类缺陷。它提供:

<!-- u 65f8174ff33b | 72 72 14. Reference implementation | prose | prose -->
- `js/nac.js` -- 核心运行时: 第 5 节那套公开的命令式 + 自省 API
  (click/fill/select/tab、click_by_verb/tab_by_label、invoke/utter、
  edit_field、setCapabilities、syncPlugin、
  request_authority/confirm_action、
  registerPlugin/call/read/subscribe、narrate/context/tree、
  expect/diff、describe、validate_global、...)。作为该包的
  `main`/`module`/`browser` 入口发布 (`dist/nac.mjs`)。
- `js/nac-v2-extensions.js` -- 棕地 + 数据表的原语, 它们在核心加载
  之后挂到同一个 `window.NAC` 上: 作用域树、autoRegister、瞬时捕获、
  HMAC、isTrusted 证明、i18n 目录 (`t`/`locale`), 以及整个
  `registerDataTable` / `dt_*` 数据表家族 (5.3 节)。发布为
  `@nac3/runtime/extensions` (`dist/nac-v2-extensions.mjs`)。核心
  运行时**不**带 `dt_*` 这一表面; 要得到它就加载这个模块。
- `js/nac-chat-client.js` -- 一个参考聊天客户端, 它把语音 + LLM +
  派发器接在一起。发布为 `@nac3/runtime/chat-client`。

<!-- u 3267a25cd9bb | 72 72 14. Reference implementation | prose | prose -->
该包还以可执行名 `nac3` 和 `nac` 暴露一个命令行 (`dist/cli.js`,
10.2 节)。

<!-- u ada8333c036b | 72 72 14. Reference implementation | prose | prose -->
欢迎其他实现 (原生自动化执行器用 Python、嵌入式代理用 Rust 等)。权威是
规范, 不是这份 JS 代码。

<!-- u 7f5696ea67d1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | heading | heading -->
## 15. 插件扩展契约 -- canvas 与 API 表面 (v2.5, 在 v2.6 与 v2.7 中扩展)

<!-- u 7d116da9b14a | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
第 1-14 节假定与代理有关的表面就是 **DOM**。每个可寻址的元素都有一个
`data-nac-id` 属性, 每个动词都通过 `el.click()` 触发, 每次状态读取都来自
`el.getAttribute(...)`。对于外壳和内容都活在 DOM 节点里的应用, 这是
成立的。

<!-- u 0551bce3d392 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
对于表面的一部分是 **canvas** 的应用, 它不成立 (LibreOffice /
Collabora Online、Figma、Excalidraw、Miro, 以及任何自制的 WebGL
编辑器)。外壳也许仍然是 DOM (工具栏、对话框), 但命令往往需要流经应用
自己的公开 API (postMessage、插件 SDK、脚本桥), 而状态也许根本无法从
DOM 读到。

<!-- u 72264fb0f469 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.5 增加了一小组原语, 让一个 NAC3 插件能够声明它自己通往这类表面的
路由契约。运行时对任何具体应用都保持无知 -- 它学会与某个应用对话的
唯一途径, 就是读那个插件的清单。

<!-- u a0c38306ba57 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.6 没有增加任何到达应用的新途径: 15.4 的后端已经覆盖了现存的那些。
它增加的, 是让一个插件活在自己的仓库里所缺的另一半 -- 一个代理如何
找到自己没有注册过的插件 (15.10), 以及如何理解它的动词接受什么
(15.11), 一个不是 postMessage 的真实事件源 (`emitter-listen`, 15.4),
`sdk-call` 原本缺少的两处触及 (一个不在 `window` 上的 API 对象, 以及
位置参数), 一条针对无可观察之物的观察者的失败即关闭规则, 还有为插件
自身的错误声明的代码空间 (15.9)。针对 v2.5 写成的清单不需要任何改动。

<!-- u eb9b5da3f8a1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.7 同样不增加任何原语, 也不增加任何清单字段。它增加的是 15.12: 哪种表面
从三道门中的哪一道进来, 以及为什么 -- 这样, 带着虚拟滚动表格、地图、播放器、
嵌入 PDF 或 3D 场景前来的采用者, 就能看到自己的案例被点名, 而不必从沉默里
去推断。v2.5 或 v2.6 清单的行为没有任何改变。

<!-- u 6d9a90384f28 | 74 74 15.1 Why a new primitive set | heading | heading -->
### 15.1 为什么需要一组新的原语

<!-- u a7e9cf90c978 | 74 74 15.1 Why a new primitive set | prose | prose -->
只认识 DOM 的 `NAC.click(id)` 做不到:

<!-- u 38b34f7795c3 | 74 74 15.1 Why a new primitive set | prose | prose -->
- 向一个被沙箱化的 Collabora iframe 发送 `Send_UNO_Command` 的
  postMessage。
- 在 Figma 的插件沙箱里调用
  `figma.currentPage.selection = [...]`。
- 对一个 React 的 ref 调用 `excalidrawAPI.setElements(...)`。
- 读出当前 Collabora 的选区上粗体是否处于启用状态 (工具栏会反映它;
  canvas 把它藏起来)。

<!-- u 7495e48dfe8c | 74 74 15.1 Why a new primitive set | prose | prose -->
解决办法**不是**给 `NAC.click` 加上探测 backend 的启发式规则。解决办法
是增加一个显式的、与具体应用无关的动词, 它接受一个插件 slug 和一个
动词路径, 并让插件的清单去声明那个动词如何被路由。

<!-- u d450f22a1934 | 75 75 15.2 The primitives | heading | heading -->
### 15.2 原语

<!-- u 2eeaa810cab5 | 75 75 15.2 The primitives | prose | prose -->
- `registerPlugin(slug, manifest)` 注册一个 v2.5 的插件。同一个
  `slug` 可以同时出现在 DOM 的清单注册表 (第 5 节) 和 v2.5 的扩展
  注册表里; 两者并存。v2.5 的调用只通过 v2.5 的注册表解析。
- `call` 调用一个已声明的动词。路由由清单选择, 不由代理选择。它以
  backend 返回的东西来解决 (常常是 `undefined` / `{ok: true}`);
  若动词未知、backend 失败, 或响应的形状无效, 它以 `NacError` 拒绝。
- `read` 返回一个已声明的状态值。运行时按声明的顺序走这个状态的兜底
  链, 返回第一个解析成功的来源; 只有当链上每个来源都失败时才拒绝。
- `subscribe` 把一个监听器挂到一个已声明的事件上。它返回一个句柄,
  调用方把它传给 `unsubscribe` 来清理。事件可以由上游真实的事件源
  支撑, 也可以通过轮询 / MutationObserver 合成出来 -- 由清单声明是
  哪一种。

<!-- u 7772ddc10dc0 | 75 75 15.2 The primitives | prose | prose -->
- `plugins()` 为每一个已注册的 v2.5 插件返回一个描述符, 按 slug 排序;
  `describePlugin(slug)` 返回其中一个。两者都是只读的: 描述符是一份
  副本, 因此调用方无法借由它触及活的注册表 (见 15.10 节)。
- `registerApiHandle(name, obj)` 以一个名字发布一个 API 对象, 清单可以
  用 `handle` 来引用它。对象本身从不进入清单 -- 清单始终是纯 JSON。

<!-- u 067147ad40b2 | 75 75 15.2 The primitives | prose -->
- `profile(slug)` 回答一个已注册的插件是否需要文档, 而且是从它的绑定
  量出来的, 不是从它声明的话里读出来的 (见 19.1 节)。
  `setEventSink(fn)` 装上那条唯一不属于 DOM 的通道, 于是在没有文档的
  地方 `nac:plugin:*` 这一族仍然活着; `provenanceStatus()` 报告哪些
  通道还活着, 并数出每一条两边都没到的记录 (见 19.4 节)。这四个都是
  同步的: 它们只读写本地状态, 不到达任何界面。

<!-- u 17248fa09724 | 75 75 15.2 The primitives | prose | prose -->
`call`、`read` 和 `subscribe` 要到达一个表面, 因此是异步的 (返回
Promise)。`unsubscribe`、`plugins`、`describePlugin` 以及句柄注册表
只触碰本地状态, 因此是同步的; `unsubscribe` 还是幂等的。

<!-- u 3a61a03890f1 | 76 76 15.3 Plugin manifest shape | heading | heading -->
### 15.3 插件清单的形状

<!-- u 5420f520d0d4 | 76 76 15.3 Plugin manifest shape | prose | prose -->
清单是纯 JSON (没有 JS 回调)。Forge、Sumi 以及将来任何工具都把它们
作为数据生成; 运行时从一个固定的词汇表里解释 backend 的名字。

<!-- u c81d6471a0ab | 76 76 15.3 Plugin manifest shape | prose | prose -->
动词和事件各有**恰好一个**绑定。状态有一个绑定的**有序数组**: 运行时
按顺序走这条链, 返回第一个成功解析的来源。

<!-- u 1d9c40764bd2 | 76 76 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) 同样是可选的, 而声明它是进入第 19 节那个剖面的唯一
途径 -- 它从不被推断。声明了, 每一个绑定都会在注册的时刻拿去对照剖面
检查 (19.1); 没有声明, 清单的行为和在 2.5 与 2.6 里完全一样。

<!-- u 7144328b4a20 | 76 76 15.3 Plugin manifest shape | prose | prose -->
每一个标注为 `v2.6` 的字段都是可选的: 针对 v2.5 写成的清单无需改动
仍然有效。不可选的是声明时必须格式正确 -- 一个不是字符串的 `label`,
或者一个类型不在上述词汇表内的 `params` 条目, 会在注册时以 `invalid`
被拒绝 (见 15.11 节)。

<!-- u 673180462720 | 77 77 15.4 Backend vocabulary | heading | heading -->
### 15.4 backend 的词汇表

<!-- u 0adb57d301bd | 77 77 15.4 Backend vocabulary | prose | prose -->
| 种类 | 用于 | 必填字段 |
|------|----------|-----------------|
| `postmessage` | 动词: 通过 `postMessage` 向一个 iframe 投递消息。 | `target` (要发送到的 iframe 的 CSS 选择器)、`message` (MessageId 字符串)、`values` (用参数插值的对象字面量)、`values_from_args` (可选, 原样转发的参数键的数组) |
| `postmessage-listen` | 事件: 在 `window.message` 上监听某个特定的到达 `MessageId`。 | `source` (用于过滤来源的 iframe 的 CSS 选择器; 省略则接受任何来源)、`message` (要匹配的 MessageId)、`extract` (作用于消息数据的抽取 DSL) |
| `sdk-call` | 动词或状态: 调用或读取暴露在 `window` 上、或暴露在一个已注册 API 句柄上的 JS 函数 / 属性 (Figma 插件、Excalidraw 的 API、一个地图实例)。 | `path` (点分路径, 例如 `figma.currentPage.selection`), `mode` (`assign` 把该路径设为参数的值, `invoke` 把它作为函数调用, `read` 返回该路径上的值), 以及自 v2.6 起: `handle` (可选 -- 用 `NAC.registerApiHandle` 注册的对象的名字; `path` 将针对那个对象而不是全局对象来遍历, 一个从不落在 `window` 上的 API 正是这样被触及的), `args_order` (可选 -- 一个参数名数组, 逐个拼出位置参数列表, 使得像 `map.setView(center, zoom)` 这样的签名可以被表达; 没有它, 参数对象作为单独一个参数传递, 这正是 v2.5 的每一份清单所做的) |
| `script-bridge` | 动词或状态: 调用某个应用的脚本桥 (Collabora 的 `CallPythonScript`、LibreOffice 的 UNO 桥、Google Apps Script)。 | `bridge` (backend 专属的标识符, 如 `collabora.python`)、`script` (脚本的标识符)、`function` (要运行的函数名)、`args` (用调用参数插值的对象字面量)、`response_match` (用于状态: 要等待的响应 MessageId)、`timeout_ms` (可选, 默认 5000) |
| `dom-mirror` | 状态: 从一个 DOM 元素读取, 它的属性 / 类名 / 文本镜像了 canvas 内部的某个状态 (例如当某种格式在当前选区上启用时被高亮的工具栏按钮)。 | `selector` (要查询的 CSS 选择器)、`extract` (抽取 DSL, 见 15.5) |
| `same-origin-window` | 状态: 当 iframe 同源时, 从 `iframe.contentWindow.<path>` 读取。运行时会察觉跨源并落到下一个兜底。 | `target` (iframe 的 CSS 选择器)、`path` (`contentWindow` 里的点号路径) |
| `synthetic-mutation` | 事件: 通过观察一个或多个状态来源上的 DOM 变动来合成事件, 并在被观察的值改变时重新发出。 | `observe` (要监视的状态路径数组; 运行时对每一个调用 `read`, 并在各次变动之间比较差异), `throttle_ms` (可选, 默认 100), `root` (可选, v2.6 -- 一个容器的 CSS 选择器, 用来代替镜像节点本身被观察; 见下面的失败即关闭规则) |
| `synthetic-poll` | 事件: 通过轮询状态来源来合成一个事件。 | `observe` (状态路径的数组)、`interval_ms` (默认 250) |
| `emitter-listen` | 事件 (v2.6): 监听一个不是 postMessage 的真实事件源 -- 由某个库暴露的 JS 事件发射器 (`map.on('moveend')`、`video.addEventListener('timeupdate')`、pdf.js 的 `pagechanging`、语音识别的 `onresult`)。 | `event` (必填 -- 库自己的事件名), `handle` (可选 -- 在其上监听的已注册 API 句柄), `path` (可选 -- 通往发射器的点分路径; 声明了句柄时针对句柄解析, 否则针对全局对象解析; 省略则表示句柄本身就是发射器), `method` / `off_method` (可选 -- 订阅 / 退订的方法名; 省略时运行时按 `on`/`off`、`addEventListener`/`removeEventListener`、`addListener`/`removeListener` 的顺序探测), `extract` (对库交给监听者的载荷的可选抽取 DSL), `observe` (可选的状态路径数组: 运行时不交付原始载荷, 而是在事件发生时重新读取这些状态, 回调收到的是那一份快照 -- 这是连续表面上有用的形态, 事件说"它动了", 状态说动到了哪里) |

<!-- u c1e508051c97 | 77 77 15.4 Backend vocabulary | prose | prose -->
每个 backend 都必须由运行时实现为一个自成一体的派发器
(`dispatch(binding, args, context) -> Promise<value>`)。向本规范添加
一种新的 backend 需要跃进规范的版本; 忽略未知 backend 的运行时必须
拒绝声明了它们的清单 (不得默默跳过)。
`emitter-listen` 正是本文档为 2.6 而不是 2.5.3 的原因。

<!-- u 2e84755a3d23 | 77 77 15.4 Backend vocabulary | prose | prose -->
**针对无可观察之物的观察者的失败即关闭规则 (v2.6)。**
`synthetic-mutation` 会把每一条被观察的状态路径解析到其主
`dom-mirror` 绑定所选中的 DOM 元素。当一个选择器匹配不到任何元素时,
`subscribe` 必须以 `backend_target_missing` 拒绝, 并指名那些没有解析
成功的状态路径与选择器。它不得返回句柄: 一个什么都不观察的订阅会成功
解析, 然后永远不会触发, 而这恰恰是本协议为之而存在、要予以消除的静默
损害 -- 并且直到 2.5.2 为止, 参考运行时做的就是这件事。

<!-- u dd34fa1bbdf2 | 77 77 15.4 Backend vocabulary | prose | prose -->
如果一份清单所观察的节点合理地时有时无 -- 虚拟化表格的一行, 只有在被
滚动进视野时才存在 -- 那就声明 `root`: 一个比该节点活得更久的容器。
运行时于是以 `subtree: true` 观察这个容器, 并在每一次变动时重新解析
选择器, 因此在节点缺席时建立的订阅, 会在节点挂载时触发。出于同样的
理由, `root` 自身必须能够解析。当一个订阅以无物可读开始, 而被观察的
状态随后变得可读, 这一转变本身就是一次发出: 从未知到已知的这一步,
正是调用方在等待的变化。在被观察的状态不可读期间不会发出任何事件,
因此一份认为缺席本身有意义的清单, 会把缺席声明为数据 -- 一个
`present` 抽取器, 或者链中的一个后备绑定。

<!-- u 269f89fd3507 | 78 78 15.5 Extractor mini-DSL | heading | heading -->
### 15.5 抽取用的迷你 DSL

<!-- u d4919abaffe4 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
状态的 backend 以及 `postmessage-listen` 这个事件 backend, 常常需要从
一个更大的对象里摘出一个字段。运行时自带一个极小的声明式 DSL, 好让
清单保持纯 JSON:

<!-- u edfb3ecdcba7 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
| 写法 | 含义 | 输入示例 -> 输出 |
|--------|---------|-------------------------|
| `field.path.to.value` | 沿点号路径遍历。 | `{a:{b:1}}` 配 `a.b` -> `1` |
| `attribute:NAME` | 仅 DOM: 读 `el.getAttribute(NAME)`。 | `<i data-x="hi">` 配 `attribute:data-x` -> `'hi'` |
| `text` | 仅 DOM: 读 `el.textContent`。 | `<span>hi</span>` 配 `text` -> `'hi'` |
| `classList.contains:CLASS` | 仅 DOM: `el.classList.contains(CLASS)` -> 布尔。 | `<button class="active">` 配 `classList.contains:active` -> `true` |
| `value` | 仅 DOM: 读 `el.value`。 | `<input value="x">` 配 `value` -> `'x'` |
| `present` | 仅 DOM: 若选择器解析到了一个元素则返回 `true`, 否则 `false`。 | 选择器匹配到了 -> `true` |

<!-- u c21d2cceb93f | 78 78 15.5 Extractor mini-DSL | prose | prose -->
v2.5 不支持组合; 一个抽取器就恰好是上面的某一行。需要复杂变换的清单,
请改为声明一个 `script-bridge`。

<!-- u 8eaa22faba63 | 79 79 15.6 Fallback chain semantics for `state` | heading | heading -->
### 15.6 `state` 兜底链的语义

<!-- u c1e30df97123 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
`state[path]` 是一个绑定的数组。`NAC.read(plugin, path)` 按顺序走这个
数组。对每个绑定:

<!-- u 9b9d10966d70 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
1. 运行时调用该 backend 的派发器。
2. 若派发器以一个值解决 (包括 `false`、`0`、空字符串, 但**不包括**
   `undefined`), `read` 返回那个值。
3. 若派发器拒绝, 或以 `undefined` 解决, 运行时前进到数组里的下一个
   绑定。
4. 若没有任何绑定产出值, `read` 以
   `NacError('state_unreadable', ...)` 拒绝, 它的
   `err.attempts: [...]` 为每个尝试过的 backend 带一条记录, 内容是
   `{backend, reason}`。

<!-- u 68f0476ca245 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
理由: 这条链编码的是写清单的人的偏好顺序。最快、最便宜、最新鲜的来源
被声明在最前面; 兜底则优雅地逐级退化。运行时绝不会默默先挑一个更差的
来源。

<!-- u ffedb5b06a01 | 80 80 15.7 Provenance for synthetic actions | heading | heading -->
### 15.7 合成动作的来源

<!-- u bc6190f2e478 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
每一次 `NAC.call` 的派发, 都会在 backend 返回之后向 `document` 发出一个
`nac:plugin:invoked` 事件。detail 的载荷:

<!-- u b527bd4cadd8 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
`nac:plugin:read` (在一次 `read` 之后) 与 `nac:plugin:event` (合成事件
的重新发出) 用同样的形状。`source` 默认是 `'agent'`; 把运行时包进
面向用户界面的宿主, 可以通过已有的 `NAC.set_source(...)` 机制覆盖它
(第 7 节)。

<!-- u 07f550e23dcf | 81 81 15.8 Worked example -- Collabora Writer | heading | heading -->
### 15.8 完整走通的例子 -- Collabora Writer

<!-- u cae1093b9441 | 81 81 15.8 Worked example -- Collabora Writer | prose | prose -->
代理调用 `NAC.call('collabora.writer', 'uno.Bold')`; 运行时经由
`postmessage` 这个 backend 路由, 向该 iframe 投递
`Send_UNO_Command`。为了确认这个效果确实发生了 (见第 17 节), 代理调用
`await NAC.read('collabora.writer', 'selection.isBold')`; 运行时先试
工具栏的镜像 (快且免费), 若镜像不可用就落到 Python 的脚本桥。代理
从不知道、也从不关心是哪个来源回答的。

<!-- u 35fc88c5f8c4 | 82 82 15.9 Errors | heading | heading -->
### 15.9 错误

<!-- u 5eda63397d51 | 82 82 15.9 Errors | prose | prose -->
`NAC.call` / `read` / `subscribe` 会以一个 `NacError` 拒绝, 其 `code`
是下列之一:

<!-- u 4e985b2669c3 | 82 82 15.9 Errors | prose -->
- `plugin_not_registered` -- 该 slug 没有 v2.5 的清单。
- `verb_not_declared` -- 该动词路径不在清单里。
- `state_not_declared` -- 该状态路径不在清单里。
- `event_not_declared` -- 该事件路径不在清单里。
- `backend_unknown` -- 清单声明了一个运行时并未实现的 backend。清单
  必须在注册时就被拒绝; 这个错误只有在某个运行时接受了一种将来的清单
  格式、随后又无法派发它时才会浮现。
- `backend_target_missing` -- 该 backend 的目标 (iframe、JS 路径、DOM
  选择器) 找不到。
- `cross_origin_blocked` -- 对一个跨源的 iframe 尝试了
  `same-origin-window`。
- `state_unreadable` -- 一条状态链上的每个绑定都失败了; 见 15.6。
- `timeout` —— 后端没有在它声明的 `timeout_ms` 之内响应。默认值是
  **动词 5000,状态读取 5000**,而一个绑定用 `timeout_ms` 设定自己的
  值。直到 2.6,这一行发布的都是「状态读取 1000」,而没有任何一个版本
  实现过它:唯一会超时的后端 (`script-bridge`) 读的是
  `binding.timeout_ms || 5000`,而且从不去看是谁调用的。被纠正的是文本而不是代码(D-16):把一次读取的默
  认值砍到 1000,会让一个在 1.4 s 内回答的后端仅仅因为升级就开始超
  时,而采用者自己的代码什么都没改;一个比公布的更慢失败的读取,付出
  的是延迟,而相反的方向付出的是正确性。
- `invalid` -- 参数的形状不对 (slug 无效、注册时清单格式错乱等)。
- `no_document` (v2.7) -- 一个要穿过文档才能到达自己界面的后端, 在没有
  文档的地方被派发了: 没有页面, 没有 iframe, 没有要解析的选择器。它由
  15.4 中那六个需要 DOM 的后端抛出, 而在本契约之外, 也由第 1 到 14 节
  的 DOM 原语抛出 -- 后者直到 2.6 都放任一个生的 `ReferenceError` 通过。
  见 19.3。
- `provenance_unobservable` (v2.7) -- 一个声明了 `headless: true` 的
  插件, 在它那条 `nac:plugin:*` 记录哪儿都到不了的地方被触及了: 既没有
  文档, 也没有事件接收口。它在效果发生之前就被拒绝, 因为一个没人能审计
  的动作, 正是这套协议存在要消除的静默损害。见 19.4。

<!-- u 70f6361618ed | 82 82 15.9 Errors | prose -->
**插件代码空间 (v2.6)。** 上面那十二个代码就是契约的全部词汇, 而且它们
刻意只谈路由: 它们说的是协议没能到达, 从不说应用为什么拒绝。一个需要
自己代码的插件 -- 比如把 `row_not_materialized` 作为与"那一行不存在"
可区分的东西, 一份被锁定的文档, 一次仍在渲染的导出 -- 在保留前缀
`plugin.` 之下抛出它:

<!-- u e55e6c0fb293 | 82 82 15.9 Errors | prose -->
`NAC.call` 和 `NAC.subscribe` 会把这样的代码原样呈现在 `err.code` 上。
一个既不属于那十二个、也不在 `plugin.` 前缀之下的代码, 会被以 `invalid`
拒绝, 而被拒绝的字符串保留在 `err.offending_code` 上: 一个未经声明却
照样通行的代码, 正是一套词汇不再成其为词汇的方式。该前缀是保留的 --
契约的那些代码永远不会占用它, 因此一个插件代码永远不可能与未来的
代码相撞。

<!-- u 15fbbc821ab2 | 83 83 15.10 Discovery of the registry (v2.6) | heading | heading -->
### 15.10 注册表的发现 (v2.6)

<!-- u a097aa2c62cf | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
15.2 到 15.9 各节都要求调用方事先就知道 slug 和路径。直到 2.5.2 为止
那是唯一的入口: 注册表只被恰好三个函数读取 (`call`、`read`、
`subscribe`), 因此一个不是自己注册该插件的代理, 无从得知它存在。它读
DOM 清单 (第 5 节), 找到外壳, 而 canvas 表面是看不见的。对于一个完全
不声明 DOM 的表面 -- 一个纯语音插件 -- 则根本没有任何东西可以找到。

<!-- u 09e09762d2d1 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
规则:

<!-- u 63aa5ffa5e9c | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
1. 两者都是同步的。它们读取一个本地对象; 没有任何东西被派发到任何
   表面, 因此没有理由让一个代理为了知道那里有什么而等待一次往返。
2. 描述符是一份**副本**。调用方不得借由它触及活的注册表, 并改写另一个
   插件的路由。
3. 动词、状态路径和事件都按路径排序返回, 因此对同一个注册表的两次读取
   可以逐字节比较。
4. 未声明的 `label` / `hint` / `params` 读作 `null`, 而不是读作缺失的
   键: 读取方不必去分辨"不存在"与"未声明"。
5. 对一个未注册的 slug 调用 `describePlugin` 会以
   `plugin_not_registered` 拒绝 (见 15.9 节)。

<!-- u b5e736795954 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
发现刻意只是读取清单所声明的内容, 而不是对表面的探测。它告诉一个代理
存在什么, 以及如何称呼它; 表面今天是否回应, 那是 `call` 和 `read`
的职责。

<!-- u b84b352e07b2 | 84 84 15.11 Self-description (v2.6) | heading | heading -->
### 15.11 自我描述 (v2.6)

<!-- u 0a930197c2e8 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
本协议的 DOM 那一半, 从 v1 起就带着人类可读的名字和一份带类型的字段
清单 (`data-nac-label`、`data-nac-hint`、带类型的 `fields[]`, 第 6
节)。插件那一半两者都没有: 一份清单声明了一个动词被路由到哪里, 却
没有说它叫什么、接受什么。在一个连续表面上, 可操作的东西就是参数本身
-- 一个坐标与一个缩放级别, 时间轴上的一个瞬间, 一个页码与一个表单
字段, 三维空间中的一个姿态 -- 而没有任何东西声明它的形状、单位或
范围。一个语音执行器甚至无法把这个动词念出来。

<!-- u 522e41246c77 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
`label`、`hint`、`params` (动词), 以及 `label` / `hint` / `unit`
(状态与事件) 补上了这一块。全部可选; 全部可以通过 15.10 读回。

<!-- u 2f2e60b59631 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
1. 被声明的 `label`、`hint` 或 `unit` 必须是非空字符串; 否则该清单会
   在注册时以 `invalid` 被拒绝。
2. `params` 必须是一个数组。每一个条目必须带有一个 `name` (在该动词内
   唯一) 和一个取自
   `string | number | boolean | object | array` 的 `type`。
   `required`、`unit`、`min`、`max`、`enum`、`label` 和 `hint` 是可选
   的, 出现时会做类型检查。其他任何东西都是 `invalid`。
3. 一条状态路径的标签, 是它的链中第一个声明出来的那个。一条状态路径是
   带着一份有序来源列表的一个值 (见 15.6 节), 因此只被命名一次, 由那
   个为它命名的来源命名。
4. `params` 声明的是 `NAC.call` 所收到的 `args` 对象的形状。运行时并不
   拿它去校验参数: 这个声明的存在, 是为了让一个代理能够组装一次调用、
   让一个语音执行器能够把它说出来; 需要强制约束参数的表面, 在参数落地
   的地方去强制它们。
5. 这里的任何内容都不由运行时翻译。标签是用应用自己的语言写的; 讲另一
   种语言的宿主在它自己那一层做本地化 (见 4.3 节)。

<!-- u a52fa1c39c18 | 85 85 15.12 Which surface enters by which door (v2.7) | heading | heading -->
### 15.12 哪种表面从哪道门进来 (v2.7)

<!-- u 58d2df275836 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
15.1 到 15.11 节说的是插件"如何"到达一个表面。它们从未说过采用者预计会带来
"哪些"表面, 于是带着虚拟滚动表格、地图、视频播放器、嵌入 PDF 或 WebXR 场景
前来的评估者, 在两份清单里都找不到自己的案例 -- 既不在协议覆盖的那份, 也不在
它声明为范围之外的那份 -- 只能去猜。往有利于协议的方向猜是昂贵的方向: 它是在
迁移之后才被发现的, 而不是之前。

<!-- u 89fb80dcb7f5 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
本节就是答案, 一种表面一种表面地写。它不增加任何原语、任何后端和任何清单
字段: 针对 v2.5 或 v2.6 写的清单不需要修改。它增加的是每种表面的一道门, 以及
那道门的理由。

<!-- u bc236975a142 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
门只有三道, 也仅此三道:

<!-- u aa7f88b00c42 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
- **DOM** (1-14 节)。可操作的东西是一个节点; 名字通过查询文档来解析。
- **本扩展契约** (15 节)。可操作的东西不是节点, 或者动作不是点击。由插件声明
  路由, 运行时对应用保持中立。
- **范围之外**, 但已声明。该表面作为一条公开的限制被点名, 协议选择拒绝而不是
  降级。一条被声明的限制, 是一个把"绝不无声损坏"当作全部主张的协议的优点。

<!-- u 9ed5cfbcc3dc | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
| 表面 | 门 | 位置 |
|---|---|---|
| 虚拟化集合 (react-window, TanStack Virtual, ag-grid) | 扩展契约 | 15.12.1 |
| 地图画布 (Leaflet, Mapbox GL, Google Maps) | 扩展契约 | 15.12.3 |
| 可由脚本到达的播放器 (Video.js, Plyr, YouTube 的 iframe API, 裸的 `<video>` 或 `<audio>`) | 扩展契约 | 15.12.4 |
| 浏览器自带的控制条 | 范围之外 | 15.12.4 |
| 嵌入在基于 DOM 的阅读器中的 PDF (pdf.js 及其同类) | 扩展契约 | 15.12.5 |
| 嵌入在浏览器内置阅读器中的 PDF | 范围之外 | 15.12.5 |
| XR 与 3D 场景 (WebXR, Three.js, Babylon, Unity WebGL) | 范围之外 | 15.12.6 |
| 没有文档的、只有语音的界面 (一个网页语音应答系统, 一个无屏助手, 一台语音设备) | 扩展契约, 走第 19 节的无屏剖面 -- 以及 11.1 的中间人 | 15.12.7 |

<!-- u 8870dba27490 | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
最后一行就是这张表发布时填不上的那一行, 而它为什么要带着自己的一次
决定, 写在 15.12.7 里: 它从来不是一个路由问题。

<!-- u 1b08735f2960 | 86 86 15.12.1 Virtualised collections | heading | heading -->
#### 15.12.1 虚拟化集合

<!-- u 89a7be5cbf1b | 86 86 15.12.1 Virtualised collections | prose | prose -->
业务软件中最常见的表面, 也是这个协议最像它自己的敌人的地方: 前二十行会回答,
第 4000 行不会, 因为虚拟化器从未把它挂载。一个在用户滚动之前都有效的名字,
正是 NAC3 为消除而存在的那种无声损坏。

<!-- u 381211d999de | 86 86 15.12.1 Virtualised collections | prose | prose -->
难的部分不是路由 -- 虚拟化器有 API, `sdk-call` 能到达它。难的部分在于, 在一个
虚拟化集合里身份比节点活得更久, 而第 7 节却是通过查询文档来解析名字的。规则
如下:

<!-- u a108628cc0c1 | 86 86 15.12.1 Virtualised collections | prose | prose -->
1. 一行的名字来自它在数据中的键 -- 主键, 或一个稳定的序号 -- 而绝不来自它在
   屏幕上的位置。意思是"第三个可见行"的名字不是可寻址的: 滚动之后它指向另一
   行。
2. DOM 原语 (第 5 节) 的含义完全不变。行未挂载时, `NAC.find` 解析不到任何
   东西, `NAC.click` 以失败收口。这是对的, 运行时不得靠自己滚动来绕过它: 为了
   满足一次查找而移动用户的视口, 是没有人要求过的副作用。
3. 到达一个数据里有、DOM 里没有的行, 是一次插件调用, 而插件必须用它自己的
   两个代码区分这两种失败 (15.9):
   - `plugin.row_not_materialized` -- 该行存在于集合中, 只是没有挂载。实体化
     之后可以重试。
   - `plugin.row_not_found` -- 没有这样的行。重试永远不会成功。
   两种情况共用一个代码, 正是这条规则所禁止的缺陷: 只有一个代码时, 智能体
   无法分清"滚动后再试"和"停下"。
4. 实体化是插件的一个被声明的动词, 它的主人是采用者, 因为只有采用者知道哪个
   容器在滚动、哪个 API 能把一行带进来。该动词必须是幂等的: 请求一个已经在
   屏幕上的行会成功, 并且什么都不移动。
5. 针对一个未挂载行的订阅, 是一个被声明的选择, 绝不是意外。声明时没有 `root`
   的, 必须以 `backend_target_missing` 被拒绝 (15.4): 一个永远不触发的句柄,
   是一次披着成功外形的无声失败。声明时带上 `root` -- 一个比该行活得更久的
   容器 -- 则会被接受, 并在该行挂载时触发; 这才是一个虚拟化集合应当公开的
   形式。
6. 在该行还在屏幕上时取得的名字, 在它被卸载之后使用, 行为就按 (2) 和 (3) 所
   说的: 名字仍然有效, 节点不再有效, 而答案会说明发生的是哪一种。

<!-- u e76018f0da87 | 86 86 15.12.1 Virtualised collections | prose | prose -->
参考插件与凭据: `demos/v27-virtual-grid/`, 手写虚拟化器之上的 10,000 行, 由
`scripts/run-demo-v27-virtual-grid.mjs` 驱动。

<!-- u df82cffa9cd1 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | heading | heading -->
#### 15.12.2 位置、时刻与区域是参数, 不是名字

<!-- u e7815238fc61 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
表中的三种表面 -- 地图、播放器的时间轴和 3D 场景 --共享一个与"如何到达它们"
毫无关系的问题: 用户想要作用的对象是连续空间中的一个点。"以柏林为中心。"
"去第四分钟。""选中这个半径内的一切。"名字说不出这些, 而这样的点有无穷多个,
所以任何名字的登记簿都无法把它们枚举出来。

<!-- u 5d0b538d5da4 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
NAC3 不增加连续寻址机制。这是一个决定, 不是一个疏漏。词汇就是 15.11 已经
公布的那些:

<!-- u 6728245d35db | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
- 被命名的是元素: 地图、播放器、场景。一个 id。
- 位置是某个被声明动词的参数 -- 带类型, 其单位和取值范围写在 `params` 里
  (15.11)。`view.set` 取度; `media.seek` 取秒; 半径取米。
- 智能体依据那份声明来组装调用, 永远不必猜单位, 而这正是 `unit` 存在的全部
  理由。

<!-- u e5aba4edecf5 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
**在一个会移动的值上确认效果。** 第 6 节和第 18 节是靠观察一次离散变化来确认
动作的。连续的值让这套办法失效: 等一次读取返回时, 值已经动了, 所以对一个
采样值做相等判断并不是确认 -- 那是一场协议在每秒六十帧下必输的赛跑。契约是:

<!-- u 717a747f285a | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
1. 如果该表面发出它自己的稳定事件 -- `moveend`, `seeked`, `ratechange` --
   插件必须声明它 (`emitter-listen`, 15.4), 而那个事件就是确认。这是首选
   形式, 因为是表面自己说出它何时停止移动。
2. 如果它一个都不发, 插件的动词不得靠相等判断来兑现。只有当它的后端在插件
   自己拥有、并在自己文档中声明的容差范围内观察到被请求的值时, 它才兑现 --
   一次跳转在一帧之内确认, 而不是精确到微秒。容差属于插件, 绝不属于运行时:
   运行时无从知道, 在一个它一无所知的表面上"足够接近"意味着什么。
3. 智能体不得两次读取一个连续状态, 再从差值推断出一个效果。移动它的可能是
   别的东西: 用户、一段动画、媒体的时钟。

<!-- u 3317dea36491 | 88 88 15.12.3 Map canvases | heading | heading -->
#### 15.12.3 地图画布

<!-- u f38573b32e79 | 88 88 15.12.3 Map canvases | prose | prose -->
真实的地图是混合的, 而已公布的画布限制读起来却像不是这样。控件 -- 缩放按钮、
图层切换、搜索框 -- 是普通的 DOM, 由 1-14 节覆盖。瓦片始终是图片。标记在
Leaflet 里是 DOM, 在 Mapbox GL 或 deck.gl 里是像素。所以"地图是画布, 因此被
排除"在两个方向上都是错的; 而一个读了那条限制、就断定自己的地图被完整覆盖的
Leaflet 采用者, 得到的也是错的答案。

<!-- u 7aefc4f180fe | 88 88 15.12.3 Map canvases | prose | prose -->
门是这样: 控件走 DOM, 其余一切走本契约。视图用一个动词来设置, 它的 `params`
声明度数和缩放级别 (15.11), 通过一条状态路径读回, 并用库自己的 `moveend` 来
确认 (15.12.2 规则 1)。像素从不被读取; 而画进画布里的标记, 只有在库能用自己的
API 为它命名时才可到达 -- 那是插件要做的声明, 不是本协议代它作出的承诺。

<!-- u 251be4a9c6e3 | 88 88 15.12.3 Map canvases | prose | prose -->
参考插件与凭据: 面向 Leaflet 1.9.4 的 `demos/v26-leaflet-plugin/`, 由
`scripts/run-demo-v26-leaflet-plugin.mjs` 驱动 -- 这是一个本项目并不掌控、
契约不合也无法调整的库。

<!-- u 40540a64315a | 89 89 15.12.4 Media players | heading | heading -->
#### 15.12.4 媒体播放器

<!-- u f717ea5d46ff | 89 89 15.12.4 Media players | prose | prose -->
播放器里可操作的东西, 一半是按钮, 一半是一个时刻。播放器自己画按钮时, 那些
按钮就是 DOM; 时刻则属于 15.12.2。有两种情形, 而两者之间的界线并不在采用者
预期的位置:

<!-- u 170d72d15e50 | 89 89 15.12.4 Media players | prose | prose -->
- **可由脚本到达的播放器** -- Video.js、Plyr、YouTube 的 iframe API, 或者
  一个裸的 `<video>` / `<audio>` 元素 -- 从本契约进来。媒体元素本身就是一个
  API: `currentTime`、`playbackRate` 和 `textTracks` 都可以用脚本操作, 所以
  即便一个播放器的控件属于浏览器, 也仍可通过它的元素来驱动。
- **浏览器自带的控制条** -- `<video controls>` 画出来的那一条 -- 在范围之外,
  理由和一个封闭的影子根相同: 它是由用户代理绘制的, 不是文档。它不暴露任何
  节点, 不能承载属性, 而 NAC3 不读像素。一个要求原生控制条上暂停按钮的
  智能体拿不到它。它拿到的是元素上的 `media.pause`, 那是同一个效果, 走的是
  一道真实存在的门。

<!-- u 7116480ea294 | 89 89 15.12.4 Media players | prose | prose -->
动词声明自己的单位: 跳转取秒, 速度取倍数, 字幕轨道取一个 BCP 47 语言标签。
确认使用元素自己的事件 -- `seeked`, `ratechange`, `cuechange` -- 按 15.12.2
规则 1; 一个都不发的播放器落到规则 2。

<!-- u 2965b9078c8a | 89 89 15.12.4 Media players | prose | prose -->
参考插件与凭据: `demos/v27-media-player/`, 由
`scripts/run-demo-v27-media-player.mjs` 驱动。

<!-- u 34d6c2201305 | 90 90 15.12.5 Embedded PDF | heading | heading -->
#### 15.12.5 嵌入的 PDF

<!-- u e5a271c2c169 | 90 90 15.12.5 Embedded PDF | prose | prose -->
这是表中唯一一种, 其诚实答案取决于阅读器而不取决于协议的表面; 所以它得到的是
答案的两半, 而不是一个判决。

<!-- u 245dd2830a58 | 90 90 15.12.5 Embedded PDF | prose | prose -->
- **浏览器内置的阅读器** -- 用一个裸的 `<embed>`, 或者一个指向 `.pdf` 的
  `<iframe>` 所得到的那个 -- 在范围之外。它是用户代理的内部表面: 没有节点,
  没有属性, 没有任何文档可以标注的东西, 而读它就意味着读像素。一个向它要
  "第 7 页"的智能体得到的是拒绝, 不是猜测。
- **基于 DOM 的阅读器** -- pdf.js 及其同类 -- 从本契约进来。按 15.12.2,
  页码是一个带单位 (`page`) 的参数, 不是名字; 文本层是真正的 DOM; AcroForm
  的字段住在文档里而不在页面里, 所以只能通过阅读器的 API 到达, 由插件逐个
  声明, 或者干脆不声明。

<!-- u 442b8bbef951 | 90 90 15.12.5 Embedded PDF | prose | prose -->
两半都不承诺 OCR、版面推断或读像素。一个由纸张扫描而来的 PDF 没有可以到达的
文字, 本协议的任何一道门都改变不了这一点。

<!-- u c74611798cf7 | 91 91 15.12.6 XR and 3D scenes | heading | heading -->
#### 15.12.6 XR 与 3D 场景

<!-- u f088bbd44442 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
在范围之外, 以它自己的名字, 而不是作为画布的一个特例 -- 理由不一样, 而采用者
值得知道真正的理由。一个 WebXR 场景是通过 WebGL 绘制的, 所以画布那条限制
恰好把它包住了, 但让它无法到达的并不是像素:

<!-- u c83f58d03992 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
1. 可寻址的单位是一个在三维空间中带有姿态和朝向、并被其他实体遮挡的实体。
   名字定位不到它, 而 15.12.2 声明本协议不对连续空间寻址。
2. 没有点击。选择靠注视、抓取或手柄, 并且有持续时间。
3. 场景以每秒 72 到 90 帧绘制, 没有一个离散事件说明某个动作发生过, 所以
   第 18 节的效果检测无处锚定。

<!-- u 85ed56cedc5a | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
也没有一个 DOM 形状的标准可供路由: Three.js、Babylon、A-Frame 和 Unity
WebGL 各自暴露一棵不同的场景树, 而其中没有一棵是文档。

<!-- u e908f4c118df | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
如果有采用者带来真实的案例, 门会是本契约对接某一个引擎的场景树 -- A-Frame
的实体就是元素, 它是现实的目标 -- 而那是将来的决定, 不是在这里作出的承诺。
在最常见的表面 (15.12.1) 之前就把协议的预算花在最罕见的表面上, 顺序是错的。

<!-- u 7e4772ec0fe0 | 92 92 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 完全没有文档的、只有语音的界面

<!-- u 046b8111eb32 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
只有语音的界面没有可标注的东西: 一个网页上的语音应答系统, 一个嵌在
设备里的助手, 一个没有打开任何页面的语音执行器。直到 2.7, 这套协议都是
用语音在一份文档之上被说出来的 -- 语音是输入通道, 而页面仍然是界面。

<!-- u eac9131cfcfc | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
这是 15.12 那张表发布时唯一填不上的一行, 而原因不是路由难做。它问的
是: 一份清单本身是否就足以操作一个应用。两个可能的答案是 NAC3 的两种
定义, 而它们不可能同时为真: 要么是给文档用的一层标注, 要么是一份关于
能力的契约, 而文档只是它最常见的化身。所有者的决定 D-26 (2026-11-25)
选了后者, 并且要求把两道门都建起来。

<!-- u 73024f87fc27 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
所以这一种界面是同时从两道门进来的, 表里没有任何其他一行是这样:

<!-- u 20bb2b419dae | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **应用这一侧**从本扩展契约进来, 走第 19 节的**无屏剖面**。清单就是
  界面; 每一个绑定都在没有文档的情况下到达它; 而过去在没有文档时就
  消失的来源记录, 现在走的是一条不属于 DOM 的通道。
- **智能体这一侧**从 11.1 节的**中间人**进来。能力快照是清单而不是
  页面, 分派器在页面本会调用 `click` 的地方调用 `call`。

<!-- u 342643dd45a4 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
这件事没有拉进来的是说话本身。识别器和合成器在本规范之外 (第 11 节),
而且就留在那里: 一个承诺转写的协议, 等于承诺了它并没有实现的东西, 而
15.12 的存在正是为了拦住这一点。

<!-- u 30aae91278ec | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
参考插件和凭据: `demos/v27-headless-voice/`, 由
`scripts/run-demo-v27-headless-voice.mjs` 驱动 -- 没有浏览器, 没有网络,
也没有麦克风, 因为屏幕的缺席正是被测的那个界面。

<!-- u f92a4c02f492 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | heading | heading -->
## 16. 树状导航 (v2.5 -- 已在 2.5.0-alpha.5 发布 / RFC V25-02)

<!-- u 7a50acadcc20 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
面向辅助流程与语音执行器的分层命令导航原语, 它们需要描述从当前焦点
出发能做什么。

<!-- u 726350183f41 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**API 表面:**

<!-- u c57b2345c081 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  从 `document.activeElement` 出发, 沿带有 `data-nac-id` 的祖先元素
  向上走, 在插件的根处停下。若插件内部没有任何东西获得焦点, 返回一条
  空的面包屑。每一级的 `label` 来自 `narrate` (第 17 节)。

<!-- u 9345bb2ecfe1 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  列举 `rootId` (省略则为插件的根) 的**直接**可寻址子元素。"直接"
  意思是起点与该子元素之间没有另一个带 `data-nac-id` 的元素。对每一
  项:
  - `label` 通过 `narrate` 解析
  - `opens` 在 `data-nac-opens` 属性存在时镜像它
  - `leaf` 在 `data-nac-leaf` 存在时为 `true`

<!-- u b19ace6221f6 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**给编写者的属性:**

<!-- u 8c4475faabe9 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `data-nac-opens="<target-nac-id>"`: 声明这个节点会打开 / 下钻到由
  目标 id 指明的那个元素。它让代理可以顺着导航链走下去, 而不必猜
  名字。
- `data-nac-leaf`: 明确的终端标记; 下游的代理由此知道不可能再下钻。

<!-- u 6a2e330ae9a8 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**错误:** 对未知的 rootId, `tree` 返回 `[]` (静默为空, 不是错误)。
对未知的插件, `context` 始终返回 `{ breadcrumb: [] }`。

<!-- u 7a9670811789 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | heading | heading -->
## 17. 辅助标签 (v2.5 -- 已在 2.5.0-alpha.5 发布 / RFC V25-03)

<!-- u e6e2f1eecf4e | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
人类可读标签的规范解析。一个函数, 服务于屏幕阅读器、语音合成、语音
流程、审计日志, 以及移动端的辅助表面。

<!-- u 2ee6d3c1ba46 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  若找不到该插件或该 nac_id, 返回 `null`。否则返回按下面这个严格优先
  顺序得到的标签:

<!-- u d1332c239eaf | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  1. **`aria-label`** -- 无障碍优先; 除非它只有空白, 否则一律尊重。
  2. **可见文本** -- 该元素的 `textContent`, 但排除任何嵌套的带
     `data-nac-id` 的子树 (那些有自己的 narrate 解析; 把它们排除掉,
     口头输出才会限定在本范围内)。
  3. **`data-nac-label`** -- 编写者明确的覆盖; 当可见文本里含有图标
     字形或 i18n 键时很有用。
  4. **退回到 `nac_id`** -- 最坏的情况; 它示意"没有人写过标签"。

<!-- u ca12e3704975 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  任何一层上只含空白的值, 都会落到下一层。

<!-- u 05527df57e48 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
**校验:** 对于形如序号的 nac_id (`btn-1`、`btn-2`、...) 而缺少上述
任一较高层标签的情况, `validate_global()` 可能在
`plugin_instance_violations` 这个分组里发出警告。

<!-- u 8352032c85cd | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | heading | heading -->
## 18. 效果检测 (v2.5 -- 已在 2.5.0-alpha.5 发布 / RFC V25-04)

<!-- u 229a636ff25c | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
它补上"静默损害"这个缺口: 代理确认的是一个动作的效果, 而不仅是命令
已被发出。两个原语都与 `NAC.read()` 组合, 所以 V25-01 的任何 backend
都能用 (postmessage、sdk-call、dom-mirror、...)。

<!-- u fbede61e05ec | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  它轮询 `NAC.read(plugin, statePath)`, 直到比较器返回真值, 或者期限
  到达。它以解析出的值解决; 到期则以 `NacError('timeout', ...)`
  拒绝。

<!-- u 2f8b051e6a19 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  轮询过程中的读取失败会一直重试到期限 (被当作"还看不到", 而不是硬
  错误)。

<!-- u 31222acebd2a | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  可选项:
  - `timeout_ms` (默认 `5000`)
  - `poll_ms` (默认 `100`)
  - `comparator` (默认 `(cur, want) => cur === want`)
    它接收 `(current, expected)`, 返回布尔值。

<!-- u bfe42d1abbb0 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  它读状态, 等待 `actionFn()`, 再读一次状态。返回两份快照, 以及一个
  用 JSON-stringify 比较算出的布尔值 `changed` (所以 `undefined` 对比
  一个值也会被标记为已改变)。读取失败会折叠为 `undefined`。

<!-- u 261f5079717f | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
**关于组合的说明:** `diff` 只捕捉起点和终点这两份快照; 它**不**观察
动作内部的中间状态。如果你关心的是"状态在某个时刻经过某个特定的值",
请用 `expect`。

<!-- u 88a0b938d8fe | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | heading -->
## 19. 无屏剖面 -- 清单就是界面 (v2.7)

<!-- u 928d9c18c8e6 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
第 1 到 14 节寻址的是节点。第 15 节寻址的是节点到不了的界面。两者都
没有说, 当根本没有文档时会怎样, 而 15.12.7 把那种情形送到这里。

<!-- u b153ee5f21b3 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
本节不增加任何原语, 也不增加任何后端。它说的是: 扩展契约本来就已经
是一套能力接口 -- 一个插件, 只要它的每个绑定都能在没有文档的情况下
到达自己的界面, 它就能在没有文档的情况下被操作, 而 `plugins()` 加
`describePlugin()` 就是解析界面, 因为它们读的是清单, 从不读页面。
缺的从来不是路由。缺的是声明、拒绝, 以及一样真正不存在的东西: 一条
不属于 DOM 的来源通道。

<!-- u fbfc9a592553 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
**这件事对协议本身决定了什么** -- 因为那两句话不可能同时为真: NAC3 是
一份关于能力的契约。文档是它最常见的化身, 是第 15 节之前所有章节所
书写的那一种, 也是在有页面时采用者仍然应该去用的那一种 -- 但它不是
定义。一个名字是对着契约所说的东西被解析的: 有文档时对着节点; 没有
文档时对着声明过的动词、状态或事件路径。

<!-- u a674c817692d | 97 97 19.1 The profile is declared, and the predicate is mechanical | heading -->
### 19.1 剖面是被声明的, 而判定是机械的

<!-- u 469670229052 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
一份清单通过声明进入这个剖面:

<!-- u b882bf1557cc | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
15.4 里那九个后端, 有三个能在没有文档的情况下到达自己的界面, 六个
不能。这是每个后端做了什么所带来的性质, 不是一条政策:

<!-- u ec9fd021b8d2 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
| 后端 | 在剖面里吗 | 为什么 |
|---|---|---|
| `sdk-call` | 是 | 在一个已注册的 API 句柄上, 或在全局对象上, 走一条点号路径 |
| `emitter-listen` | 是 | 订阅库自己的发射器 |
| `synthetic-poll` | 继承 | 重读它所观察的状态路径; 只有当这些路径全都不需要 DOM 时它才不需要 |
| `postmessage` | 否 | 向一个 CSS 选择器找到的 iframe 的 `contentWindow` 投递消息 |
| `postmessage-listen` | 否 | 按同一个 iframe 过滤 `window.message` |
| `script-bridge` | 否 | 向一个 CSS 选择器找到的 iframe 的 `contentWindow` 投递消息 |
| `dom-mirror` | 否 | 读取一个 CSS 选择器找到的 DOM 元素 |
| `same-origin-window` | 否 | 读进一个 iframe 的 `contentWindow` |
| `synthetic-mutation` | 否 | 用 `MutationObserver` 观察 DOM 的变动 |

<!-- u 5b35c540a85e | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
规则如下:

<!-- u 8a1e772fc399 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
1. **剖面从不被推断。** 没有 `headless` 就是在剖面之外, 2.7 之前写下
   的每一份清单都是如此。一旦声明, 它必须是布尔值: 字符串 `"true"` 是
   一个打字错误, 会把插件悄悄留在它本想进入的剖面之外, 所以它被拒绝,
   而不是被转换。
2. **声明过的清单会在注册的时刻被检查。** 当任何一个绑定需要文档时,
   `registerPlugin` 必须以 `invalid` 拒绝, 并点出那些不合格的绑定 --
   参考实现还会把整份清单放在 `err.dom_required` 上交回去。采用者是在
   工作台上知道这件事, 而不是在一台没有屏幕的设备上。
3. **一条状态链是整条被检查的, 而不是只看它的第一环。** 退路是
   `dom-mirror` 的链, 在浏览器里能用, 没有浏览器时就退化成什么都不做。
   在剖面之外那是一条正当的退路链 (15.6); 在剖面之内, 那是一处声明
   错误。
4. **`synthetic-poll` 从它观察的每一条状态路径继承这个问题**, 而清单
   没有声明过的被观察路径本身就会被拒绝: 对一个未声明状态的轮询会解析
   成功, 然后永远不触发, 这正是 15.4 已经在拒绝的那种失败形状。
5. **`profile(slug)` 对任何已注册的插件都给答案**, 不论它是否声明, 并且
   把两个问题分开: `declared_headless` 是清单自己主张的, `headless` 是
   它的绑定量出来的。当一份清单其实在没有页面时也能工作、却从未这么说
   过时, 两者就不一致, 而这正是智能体值得发现的事情。
6. **描述符里带着它。** `plugins()` 和 `describePlugin()` 都暴露
   `headless`, 所以一个已经发现了插件的智能体, 不需要第二次调用就知道
   它是否需要页面。

<!-- u ec19aff6b030 | 98 98 19.2 Resolution without a document | heading -->
### 19.2 没有文档时的解析

<!-- u daaf45759601 | 98 98 19.2 Resolution without a document | prose -->
这个剖面的标识符空间, 就是清单自己的路径 -- 动词、状态、事件。没有
`data-nac-*` 属性, 因为没有地方可以放它们。

<!-- u e6e17a367429 | 98 98 19.2 Resolution without a document | prose -->
于是智能体用三步来解析, 而这三步原本就存在: 用 `plugins()` 发现, 用
`describePlugin(slug)` 读出形状 (15.11 的标签、提示、参数和单位正是让
它可以被说出来的东西), 再用 `call` / `read` / `subscribe` 去动手。
没有 `describe()` 的快照, 因为没有什么可拍照: 清单本身就是那份快照,
而且和页面不同, 它不会在智能体读它的时候变动。

<!-- u 9933f1bcf7dd | 99 99 19.3 The DOM primitives fail closed | heading -->
### 19.3 DOM 原语向关闭的一侧失败

<!-- u 825fa3a1083b | 99 99 19.3 The DOM primitives fail closed | prose -->
没有文档时, 第 1 到 14 节的原语必须以 `no_document` 拒绝 --
`find`、`click`、`fill`、`describe`、`narrate`、`tree`、`context`、
`validate_global`, 以及任何通过查询文档来解析名字的其他原语。这个拒绝
会点出那扇确实存在的门 (`call` / `read` / `subscribe`)。

<!-- u 2634f287a6b2 | 99 99 19.3 The DOM primitives fail closed | prose -->
两点说明, 因为之前的行为比没用还糟:

<!-- u e3670f12b4f6 | 99 99 19.3 The DOM primitives fail closed | prose -->
- 直到 2.6, 那些原语抛出的是一个生的
  `ReferenceError: document is not defined`, 从碰巧最先接触文档的那一行
  抛出。那不是调用方可以据以分支的代码, 而且读起来像运行时的缺陷, 而
  不是一次拒绝。
- `validate_global()` 对一棵并不存在的树返回 `{ok: true}`。一个虚假的
  绿色比崩溃更糟: 一个构建步骤可以在根本没有页面的地方报告一个合规的
  页面。

<!-- u 76d8e7cf4ac9 | 99 99 19.3 The DOM primitives fail closed | prose -->
这件事没有改变的是: 在没有文档的地方导入运行时 -- Node、一个 worker、
一次 SSR 构建 -- 仍然受支持, 也仍然安静, 自 2.2.1 以来一直如此。只有
调用 DOM 原语才会拒绝, 而且是按名字拒绝。

<!-- u 5b328b845ae6 | 100 100 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 没有 DOM 事件时的确认与来源

<!-- u 0d0942ab779e | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
15.7 的 `nac:plugin:*` 这一族是派发到 `document` 上的。没有文档时,
直到 2.6 的每一个版本都把它丢了: 派发写在一个 `try/catch` 里面, 调用
报告成功, 而任何地方都没有说有一条记录被丢掉了。一个无法审计的动作,
正是第 7 节存在要消除的那种静默损害, 而运行时自己正在犯它。

<!-- u 236c2060ddfe | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` 装上一条不属于 DOM 的通道。** 接收口拿到的是
  `{type, detail}`, 类型名字和细节形状都和 DOM 那一族完全相同: 变的是
  通道, 不是契约。它是叠加的 -- 有文档的地方事件照样到达文档, 所以为了
  收集审计记录而装一个接收口, 不会从任何现有的消费者那里拿走什么。
- **接收口不得抛出。** 记录被发出时效果已经发生了, 所以运行时不得撤销
  它, 也不得重试。它欠调用方的是那个计数: 因为接收口抛出而丢掉的记录,
  会报告在 `provenanceStatus().sink_errors` 里。
- **在剖面之内, 没有通道就没有调用。** 当一个插件声明了
  `headless: true`, 而既没有文档也没有接收口时, `call` / `read` /
  `subscribe` 必须在派发之前以 `provenance_unobservable` 拒绝。这个
  拒绝会点出 `setEventSink` 作为出路。
- **在剖面之外, 这种丢失会被数出来。** 从未声明过剖面的清单, 保持
  2.6 的行为一模一样 -- 调用照样通过, 记录照样被丢掉 -- 但这次丢掉会
  落在 `provenanceStatus().dropped` 上。数出来是底线; 若是拒绝, 就会
  把一次升级变成对今天在服务端运行这个运行时的每一个采用者的破坏性
  变更。
- **效果的确认又一次是 15.12.2 的那条规则。** 一个动作的效果, 要用
  界面自己的事件来确认, 经由 `emitter-listen`, 或者用 `expect` /
  `diff` (第 18 节) 读取已声明的状态来确认。绝不用 DOM 事件: 这里没有
  DOM 事件。

<!-- u 8183dcfa95b6 | 101 101 19.5 What the profile does not promise | heading -->
### 19.5 这个剖面不承诺什么

<!-- u f07821c994ac | 101 101 19.5 What the profile does not promise | prose -->
- **不管说话。** 识别和合成在本规范之外 (第 11 节), 这个剖面也不把
  它们拉进来。
- **不管传输。** 一个无屏插件并不会自动变成远程的。智能体和应用怎样
  互相到达 -- 在同一个进程里, 通过一个套接字, 穿过一个队列 -- 是采用者
  的事, 和页面的情形完全一样。
- **它不是权限系统**, 理由和 DOM 剖面不是权限系统一样: 一个声明过的
  动词是意图层面的信号, 服务器仍然要为每一次调用授权。
- **它没有说语音应用就应该是无屏的。** 一个已经存在并且标注好的页面,
  才是常见的情形, 也是更便宜的那一种。这个剖面是给根本没有页面的那种
  情形用的。

<!-- u 270cdfa98570 | 101 101 19.5 What the profile does not promise | prose -->
参考插件和凭据: `demos/v27-headless-voice/`, 由
`scripts/run-demo-v27-headless-voice.mjs` 驱动。它在一个既没有
`document` 也没有 `window` 的进程里, 从包已发布的入口加载运行时, 端
到端地订下一次预约; 一次无屏运行的凭据是一份转写和一条审计轨迹, 而不是
一张截图。

<!-- u c48006682db5 | 101 101 19.5 What the profile does not promise | prose -->
*本文档是 NAC3 v2.5 的规范性规范。第 0-14 节与 v2.4 稳定版相比没有
变化。第 15-18 节在 v2.5 发布, 第 19 节在 v2.7 发布。对本文件的编辑构成规范的变更, 需要一个
RFC; 见 `CONTRIBUTING.md`。*
