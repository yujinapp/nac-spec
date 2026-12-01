<!-- nac3-translation-store
locale: zh
source: SPEC.md
source_version: 2.11.2
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 NAC3 -- Native Agent Contract | heading -->
# NAC3 -- Native Agent Contract

<!-- u 407f10063f17 | 1 NAC3 -- Native Agent Contract | prose -->
**版本：** 2.11.2（稳定版 -- v2.5 的表面、v2.6 的插件扩展挂钩（发现、自描述、emitter-listen）、v2.7 的真实性表面（HMAC 校验的清单、派发来源、会探查的校验器、15.12 的表面之门、无屏配置）、v2.8 的词汇（45 个表面角色、7 个声明的别名、6.4 的完整事件表，以及 `register_role`）、v2.9 的文档词汇，以及 v2.10 的叶子：补全本文档早已声明的一个族的八个角色，外加 `declare_completion_event` -- 这道门让宿主可以说出，对于协议声明没有完成事件的某个规范角色，哪个事件算作确认，以及 v2.11 通往画布内部的那道门：15.12 里作图画布那一行，连同 15.12.8 的内部索引，还有被声明为不在范围内的栅格）
**状态：** 稳定发布。npm 的分发标签 `latest` 指向这里；9.1 节说明这保证了什么，以及预发布版不保证什么。本文档只在一个地方声明自己的版本，即上面那一行。已发布的 RFC 及其第 2 层 + 第 3 层证据列在 `README.md` 与 `runtime/CHANGELOG.md`。
**许可：** Apache-2.0
**编者：** Yujin (yujin.app)
<!-- u 0b1780790faf | 2 0. Purpose | heading -->
## 0. 目的

<!-- u 582895d698d2 | 2 0. Purpose | prose -->
NAC3 是网页界面与驱动它们的代理之间的契约。代理包括语音执行器、LLM
中介、RPA 机器人、无障碍工具, 以及端到端测试执行器。该契约规定:

<!-- u 7c6c7f420b83 | 2 0. Purpose | prose -->
1. **元素如何命名** -- 使代理可以说"点击保存按钮", 并把它解析到唯一的
   DOM 节点。
2. **动词如何适用** -- 使代理可以调用 `NAC.click(id)`、
   `NAC.fill(id, value)`、`NAC.tab(plugin, key)` 等, 而不需要逐个应用
   的粘合代码。
3. **完成如何示意** -- 使代理知道一个步骤何时结束, 并且每个角色都有
   确定的事件族。
4. **来源如何保留** -- 使下游系统能够区分用户真实的点击与合成的点击。

<!-- u 878edf1e669e | 2 0. Purpose | prose -->
NAC3 只在你已经使用的渲染框架之上加一层薄薄的东西。它不替代 ARIA、
React、Vue, 也不替代你的设计系统。

<!-- u c5107b92723f | 3 1. Roles | heading -->
## 1. 角色

<!-- u 1c95af0b21ce | 3 1. Roles | prose -->
每个与智能体相关的 DOM 元素都带有 `data-nac-role`。

<!-- u bee50613ffdc | 4 1.1 Core roles | heading -->
### 1.1 核心角色

<!-- u 345f9daa4832 | 4 1.1 Core roles | prose -->
下面的角色是协议自 v1.0 起声明的词汇，加上每行所注明的新增：

<!-- u dfae9890f1ae | 4 1.1 Core roles | prose -->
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

<!-- u 988c0b6a685f | 5 1.2 Surface roles (v2.8) | heading -->
### 1.2 表面角色（v2.8）

<!-- u a4388c047bf2 | 5 1.2 Surface roles (v2.8) | prose -->
上面的二十个角色是协议到 v2.7 为止声明的词汇。它们不是协议实际*使用*
的词汇：2026-11-25 对这棵树的测量显示，**有 67 个不同角色在使用，其中
52 个在任何地方都没有被声明** -- 不在本表中，不在运行时的已知角色集合
中，也不在点击完成事件的对照表中。运行时当时已经发出 121 个不同的
`nac:*` 事件，而本文档只为其中 16 个命名。

<!-- u 231048d67d49 | 5 1.2 Surface roles (v2.8) | prose -->
这个缺口不是表面问题。`NAC.click()` 依据目标元素的角色来选择它等待的
事件，而它不认识的角色会回落到 `action` 族 -- 于是对一个以
`nac:map:marker_selected` 回应的部件的点击，会等待
`nac:action:succeeded` 五秒，超时，然后报告*那个部件*没有确认。协议在
责怪页面不说一个协议自己没有的词。

<!-- u 26e025b5fa1f | 5 1.2 Surface roles (v2.8) | prose -->
下面的角色补上了那个缺口。它们是**只增不改**的：上表没有任何一项改变
含义，第 12 节的承诺 3（正规角色集合永不缩小）依然成立。1.5 节声明了这
棵树长出来的七种旧拼写，每一种都对应到它所表示的正规角色，因此任何原本
能用的标记都不会失效。

<!-- u d049c22c52e4 | 5 1.2 Surface roles (v2.8) | prose -->
**地图。** 地图的内部是画出来的，不是标记出来的。宿主寻址它所拥有的
东西；像素仍然在触及范围之外（15.12 节）。

<!-- u 6c194b68656f | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `map` | 地图的视口。它自身的状态（中心、缩放）可读；其内部通过下面的元素到达，绝不通过 id 中的坐标。 | `<div data-nac-role="map">` |
| `map-layer` | 地图的一个可开关图层。 | `<li data-nac-role="map-layer">` |
| `map-marker` | 地图上的一个兴趣点。 | `<button data-nac-role="map-marker">` |

<!-- u 9ceb27eaf8a3 | 5 1.2 Surface roles (v2.8) | prose -->
**图表。** 唯一一个智能体需要的是*读*而不是按的族。`chart-series` 是
可操作的部分；`chart-point` 承载数据，只读。

<!-- u bc59f3226da8 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `chart` | 图表的宿主。 | `<figure data-nac-role="chart">` |
| `chart-series` | 图表的一个序列。可点击：开关一个序列就是图表提供的操作。 | `<li data-nac-role="chart-series">` |
| `chart-point` | 一个序列中的一个数据点。只读：之所以可寻址，是为了让智能体能读到一个否则只能从像素推断的值。 | `<circle data-nac-role="chart-point">` |

<!-- u 8f10ca044288 | 5 1.2 Surface roles (v2.8) | prose -->
**日历。**

<!-- u 1420c3628355 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `calendar` | 日历的宿主。带有它自己的视图状态（月 / 周 / 日），该状态会在没有任何元素被操作的情况下改变。 | `<div data-nac-role="calendar">` |
| `calendar-event` | 日历上的一个条目。 | `<li data-nac-role="calendar-event">` |

<!-- u 548c83ffab37 | 5 1.2 Surface roles (v2.8) | prose -->
**树。**

<!-- u 58a05037409e | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `tree` | 树的宿主。 | `<ul data-nac-role="tree">` |
| `tree-node` | 树的一个节点。它的展开状态是 `data-nac-state`，不是另一个角色。 | `<li data-nac-role="tree-node">` |
| `tree-children` | 承载某个 `tree-node` 的子节点的容器。它作为角色存在，是因为一个折叠的子树存在于 DOM 中却不可操作，而这正是智能体必须能够分辨的区别。 | `<ul data-nac-role="tree-children">` |

<!-- u a486631e029d | 5 1.2 Surface roles (v2.8) | prose -->
**时间线。** 时间线通常是分页的，这正是它的加载事件具有规范性的原因
（6.4 节）：听不到 `nac:timeline:loaded_more` 的智能体，会把第一页当作
全部记录来报告。

<!-- u 4933f83f5171 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `timeline` | 一个按时间排列的流。 | `<ol data-nac-role="timeline">` |
| `timeline-item` | 时间线中的一个条目。 | `<li data-nac-role="timeline-item">` |

<!-- u b8b82138205f | 5 1.2 Surface roles (v2.8) | prose -->
**轮播。** 唯一一个协议必须谈论时间的族：带自动播放的轮播在没有人触碰
它的情况下也会改变，所以智能体刚才读到的东西可能不再为真。6.4 节把
`nac:carousel:advanced`（动词完成了）与
`nac:carousel:slide_changed`（状态动了，而且可能是自己动的）区分开。

<!-- u 44c1490066a6 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `carousel` | 一个**可能**自行前进的幻灯片容器。 | `<div data-nac-role="carousel">` |
| `carousel-slide` | 轮播中的一张幻灯片。 | `<li data-nac-role="carousel-slide">` |

<!-- u 9edfa8bfe4be | 5 1.2 Surface roles (v2.8) | prose -->
**实时区域。** 智能体没有要求、却仍然必须知道的东西。这些与 ARIA 一一
对应，而且是有意为之：`docs/ACCESSIBILITY.md` 声称，使界面可被智能体导航
的性质也使它可被屏幕阅读器导航，而在这里那句话不再只是一句话。

<!-- u a0ea3fbd52d5 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `status` | 对当前状态的简短陈述，原地替换（ARIA `role="status"`，polite）。 | `<span data-nac-role="status">` |
| `log` | 只增的记录，新条目出现在末尾（ARIA `role="log"`）。 | `<div data-nac-role="log">` |
| `toast` | 会自行消失的瞬时通知。点击它即关闭。 | `<div data-nac-role="toast">` |
| `toast-region` | `toast` 被追加进去的容器。与 `data-table` 和 `row` 相同的元素／容器配对。 | `<div data-nac-role="toast-region">` |
| `banner` | 一直留着直到被关闭的通知。 | `<div data-nac-role="banner">` |
| `feedback` | 一次操作的结果，附着在产生它的控件上：一个状态、一条消息和一个可选的错误。比 `status` 更窄，并且由 `NAC.read_feedback()` 读取，这正是它自成一个角色的原因。 | `<span data-nac-role="feedback">` |

<!-- u 54e246da42a7 | 5 1.2 Surface roles (v2.8) | prose -->
**覆盖层。** 覆盖层造成了智能体无法自行绕开的唯一问题：原本在后面的东西
仍在 DOM 中，却已不可操作。进行覆盖的宿主**应当**在它遮住的条目上声明
`undrivable_until`（19.1 节），这样一次拒绝就会说出该先开哪道门，而不是
报告一个被隐藏的元素。

<!-- u 9314531be574 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `modal` | 遮住其后整个表面的覆盖层。`confirm-dialog` 是请求确认的模态这一特例；`modal` 是一般情形。 | `<div data-nac-role="modal">` |
| `drawer` | 锚定在某一边缘的覆盖层。唯一拥有自己的中间状态的角色（`peek`：部分打开，而该状态下什么可操作由宿主声明）。 | `<aside data-nac-role="drawer">` |
| `bottom-sheet` | 锚定在下边缘的覆盖层。 | `<div data-nac-role="bottom-sheet">` |

<!-- u 9c18297a2133 | 5 1.2 Surface roles (v2.8) | prose -->
**值不是其文本的控件。** 一个组合框显示"阿根廷"却发送 `AR`；一个滑块
显示一个位置却发送一个数。这些角色声明该字段拥有可解析的选项或一个数值
区间，而这正是告诉智能体去走 `NAC.options()` /
`NAC.set_options_resolver()`（5.1.3 节），而不是照着看到的内容敲进去。

<!-- u e72cee8c354b | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `combobox` | 显示文本不是其值的字段。 | `<input data-nac-role="combobox">` |
| `listbox` | 一个选项列表，其选择即为值。它的子元素是 `option`。 | `<ul data-nac-role="listbox">` |
| `slider` | 一个连续值控件。 | `<input type="range" data-nac-role="slider">` |
| `richtext` | 一个富文本编辑器。它的操作（格式、链接、提及）不是值的修改，并且有自己的事件。 | `<div data-nac-role="richtext">` |

<!-- u 453155eab296 | 5 1.2 Surface roles (v2.8) | prose -->
**标签页、步骤与手风琴：协议此前缺少的容器。** 这三个族都声明了自己的
*控件*而没有声明自己的*内容*，所以智能体可以激活一个标签页，却没有办法
为出现的东西命名。

<!-- u 397c19426e94 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `tablist` | `tab` 控件的容器（ARIA `role="tablist"`）。 | `<div data-nac-role="tablist">` |
| `tabpanel` | 某个 `tab` 所揭示的内容（ARIA `role="tabpanel"`）。 | `<section data-nac-role="tabpanel">` |
| `stepper` | `step` 指示器的容器。 | `<ol data-nac-role="stepper">` |
| `accordion-section` | 某个 `accordion-toggle` 所揭示的内容。 | `<section data-nac-role="accordion-section">` |

<!-- u c31c92728c79 | 5 1.2 Surface roles (v2.8) | prose -->
**导航容器。** 测量所得，而非假定：在这棵树里 `breadcrumb` 位于一个
`<nav>` 上，`pagination-control` 位于分页器自己的容器上，所以两者都不是
`breadcrumb-item` / `pagination-item` 的竞争拼写。它们是容器，而容器从未
被声明过。

<!-- u f1121cb255a1 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `breadcrumb` | `breadcrumb-item` 各级跳转的容器。 | `<nav data-nac-role="breadcrumb">` |
| `pagination-control` | `pagination-item` 控件的容器。 | `<div data-nac-role="pagination-control">` |

<!-- u 359def68c468 | 5 1.2 Surface roles (v2.8) | prose -->
**身份，以及界面自身的状态。** 最后两个是对智能体最重要、也最难说清的：
"还没加载"、"这里什么都没有，而这不是错误"和"失败了"之间的区别，就是
等待、继续前进和报告问题之间的区别。这四个都不可点击，也都不在点击完成
事件的对照表里 -- 把它们放进去会让 `click()` 承诺一个没有人发出的完成。

<!-- u ad24c5e4a1f0 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `avatar` | 一个人或一个账户的视觉身份。只读。 | `<span data-nac-role="avatar">` |
| `presence-indicator` | 一个人或一个账户的在线状况。不被操作也会改变；它的值在 `data-nac-state` 中。 | `<span data-nac-role="presence-indicator">` |
| `skeleton` | 占在真实内容将要出现的位置上的填充物。意思是**还没加载**，绝不是"空"。 | `<div data-nac-role="skeleton">` |
| `empty-state` | 在没有内容时代替内容显示的元素。意思是**没有东西可显示，而这不是错误**。 | `<div data-nac-role="empty-state">` |

<!-- u bb800d052357 | 5 1.2 Surface roles (v2.8) | prose -->
**结构。** 最后这一组的工作大半在于**不**声明什么（舍弃的记录在 1.5
节）。这七个留下来，是因为每一个都被某样东西消费：三个由参考运行时自己
查询，一个是一个有文档的动词的宿主，还有一个是 15.12 节决定的那道门。

<!-- u b7d8debe6b8a | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `list` | 一个有序集合。`NAC.reorder()` 的宿主，其完成事件是 `nac:list:reordered`。 | `<ul data-nac-role="list">` |
| `row` | 一个 `data-table` 的一行。参考运行时读取它来放置单元格的 id。 | `<tr data-nac-role="row">` |
| `menu` | 一个弹出菜单。**不是 `navigation` 地标**：菜单是瞬时的并且会遮挡，地标是长期存在的。 | `<div data-nac-role="menu">` |
| `label` | 一个控件的人类可读名称。参考运行时在为没有标签的元素推导标签时读取它。 | `<span data-nac-role="label">` |
| `value` | 一个数据的渲染值。只读，而它存在的理由正是：无屏的智能体（19 节）没有别的办法去寻址一个只在屏幕上的数字。 | `<strong data-nac-role="value">` |
| `paragraph` | 一个可被寻址以供阅读的散文块。与 `value` 出于同一理由而被声明：在 19 节之下，阅读是一种能力，而不是拥有屏幕的副作用。 | `<p data-nac-role="paragraph">` |
| `canvas` | 内部**不在 DOM 中**的宿主。仅有一个角色不足以操作它：它的内部要通过 15 节的插件扩展契约到达，而那正是 15.12 节分配给这一表面的门。不带那份契约就声明 `canvas`，等于承诺交付不出来的东西。 | `<div data-nac-role="canvas">` |

<!-- u d84bd2aa5c48 | 5 1.2 Surface roles (v2.8) | prose -->
**文档 (v2.9)。** 这一组是测量本项目自己的站点之后才进入表格的。把本
规范渲染成 NAC3 页面的那个生成器，在它发出的每一页上都涂这五个 --
526 个页面上的 45 677 个元素，2026-11-27 用已发布的校验器测得 -- 而
直到 v2.9 词汇里都没有它们，于是那份声明词汇的文档，本身是用它没有
声明的词标注之后被服务出去的。它们是**增量的**且只读：第 12 节的承诺
3 依然成立，而且它们都没有完成事件（6.4 节）。

<!-- u fed2b3d641e3 | 5 1.2 Surface roles (v2.8) | prose -->
之所以声明它们而不是不再涂它们，是因为文档的结构是一种能力，不是
装饰。在第 19 节之下，阅读并不是拥有屏幕的副作用：没有屏幕的智能体
靠标题在散文中导航，而 `code` 是可以被概括的文本与必须被原样复现的
文本之间的区别。`list` 和 `paragraph` 早已声明，所以缺少
`list-item` 与 `heading` 只是半个家族 -- 这也是为什么测量结果回来的
是几万而不是几十。

<!-- u 6f49b176dcd8 | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `heading` | 一个章节标题。它的深度通过 `data-nac-level` 传递，因此一份文档的各级标题构成一个大纲，智能体可以在不解析散文的情况下走完它。 | `<h2 data-nac-role="heading" data-nac-level="2">` |
| `list-item` | `list` 的一个条目。之所以声明，是因为宿主早已声明，而它的条目正是智能体所寻址的东西。 | `<li data-nac-role="list-item">` |
| `code` | 一段代码，或任何必须**逐字**阅读的文本。只读。与 `paragraph` 的区别对阅读者而言是规范性的：对代码块的转述是错的。 | `<pre data-nac-role="code">` |
| `code-inline` | 同一个承诺，位于一行散文之内。与 `code` 分开声明，因为折叠空白对其中之一是正确的，对另一个是错误的。 | `<code data-nac-role="code-inline">` |
| `note` | 一段旁注：属于该页面但不属于其主流程的说明。只读。 | `<blockquote data-nac-role="note">` |

<!-- u 0648b16c1b16 | 5 1.2 Surface roles (v2.8) | prose -->
**一个已声明宿主的叶子（v2.10）。** 八个词，每一个都是本文档早已声明的
某个族里缺掉的那一员。每一行都带着它的概念在这棵树里今天是怎么写的那次
计量，取自 2026-11-28，范围是 `docs/` 之外被跟踪的 307 个页面。

<!-- u 361eab6b31c0 | 5 1.2 Surface roles (v2.8) | prose -->
`data-table` 和 `row` 已经声明，`cell` 和 `column-header` 没有 --
而 `NAC.dt_set_cell()` 和 `nac:dt:cell_edited` 从 v2.1 就存在，于是实现
读的是一个词汇无法命名的概念。`menu` 已经声明，`menu-item` 没有，而这
棵树里已经长出 113 个写成 `option` 的条目，而它自己在 1.1 的
定义说的是*在一个字段里面*。`avatar` 是一种专门化的图像，一般情形却没有
名字，这跟 v2.9 里让 `list-item` 和 `heading` 变得必要的“半个族”是同一
种形状。还有代理在操作一个控件*之前*会读的三种标注 -- 一个徽标在数什么、
一个提示在解释什么、一个进度指示走到哪里 -- 根本没有词。

<!-- u ea1f45456019 | 5 1.2 Surface roles (v2.8) | prose -->
这八个都是**增量的**（第 12 节承诺 3）。七个是只读的、没有完成事件，所以
在 6.4 的名单里；`menu-item` 是被操作的那一个，它用 `action` 契约来应答，
理由跟 `button` 一样。**什么都没有被弃用：** 把菜单条目写成 `option` 的
页面，和以前完全一样继续工作。

<!-- u 1fd6e3fa2be2 | 5 1.2 Surface roles (v2.8) | prose -->
有一个候选被考虑过，并且**没有**声明，记在这里是为了这个问题不会被当成
疏忽而重新打开：`validation-message`。表达它的词是 `feedback`，
`NAC.read_feedback()` 已经在消费它，v2.8 也是有意把它保留为独立角色的。
一个概念两个词，正是 1.5 的七种写法存在去关闭的那种偏移。

<!-- u f3b7cedec29f | 5 1.2 Surface roles (v2.8) | prose -->
| 角色 | 含义 | 示例 |
|------|---------|---------|
| `cell` | `data-table` 里一个 `row` 的一个值。作为角色是只读的：可编辑的单元格通过 `NAC.edit_field()` 或者数据表的那些动词来操作，它们从 v2.1 起就命名了这个概念。实测：这棵树里有 8263 个 `<td>`，没有一个是可寻址的。 | `<td data-nac-role="cell">` |
| `column-header` | 一列的名字。与 `sort-control` 不同，后者是会*排序*的表头：代理需要一列的名字才能找到一个单元格，不论那个表头可不可操作。实测：1429 个 `<th>`，其中恰好一个带着角色。 | `<th data-nac-role="column-header">` |
| `form` | 一次“填写再提交”的序列所瞄准的单位。`region` 是一个可命名的区域，对提交什么也没说；提交的那个控件仍然是 `action`。实测：11 个 `<form>`，其中一个可寻址。 | `<form data-nac-role="form">` |
| `menu-item` | 一个 `menu` 的一个条目。**被操作：** 用 `nac:action:succeeded` / `nac:action:failed` 应答。当条目是某个字段的一个*值*时用 `option`（1.1），当它触发什么时用 `menu-item`。实测：今天写成 `option` 的 113 个条目，仍然照旧工作。 | `<li data-nac-role="menu-item">` |
| `badge` | 贴在另一个元素上的一个计数或一个短状态 -- 三条未读、两个错误。只读，并且与 `status` 不同，后者是页面往里写句子的活区域。实测：徽标 CSS 类出现 256 次，而声明的 `status` 只有五个。 | `<span data-nac-role="badge">` |
| `tooltip` | 贴在一个控件上的临时帮助：代理在操作它认不出来的东西之前会读的那段话。与 `label`（控件的名字）和 `note`（文档里的旁白）都不同。实测：12 个 `title=` 属性，没有别的写法，所以它是为那些确实有提示的应用声明的。 | `<div data-nac-role="tooltip">` |
| `progress` | 一个操作走到哪里了，按页面自己的说法：一个百分比、一个计数，或者一个阶段。只读，也是一个在等长操作的代理会去读、而不是盲目轮询的东西。实测：这个概念在这棵树里不存在 -- 零个 `<progress>`，零个 `role="progressbar"`。 | `<div data-nac-role="progress">` |
| `image` | 一张带着含义的图像，它的描述在 `alt` 或 `aria-label` 里。它是 v2.8 声明的 `avatar` 的一般情形。在第 19 节之下，一段描述是内容，不是装饰。实测：这棵树里零个 `<img>`，这正是一般情形被漏掉的原因。 | `<img data-nac-role="image" alt="...">` |

<!-- u 86ae7c840023 | 6 1.3 Unknown roles | heading -->
### 1.3 未知角色

<!-- u b08cd46560d8 | 6 1.3 Unknown roles | prose -->
不在此列表中的角色保留给将来使用。NAC-strict 的运行时应该在注册时拒绝
未知的角色 (v2.2)。NAC-permissive 的运行时可以为了向后兼容, 把未知的
角色当作 `action` (v1.9 和 v2.0 的默认行为)。

<!-- u 4252e24a246a | 6 1.3 Unknown roles | prose -->
这张表就是规范性的清单, 并且它也作为数据发布: `api/latest/contract.json`
里的机器可读目录载有参考运行时接受的每一个角色, 每个都标注了
`declared_in_spec_table`, 于是两份清单可以不读散文就相互比对。到 v2.5
为止它们一致。将来的任何分歧都会显示在那个标记里, 而不是藏在文档与
实现的意见分歧中。

<!-- u 1f17ca5ff263 | 7 1.4 Registering a role (v2.8) | heading -->
### 1.4 注册一个角色（v2.8）

<!-- u b78da57c7ca2 | 7 1.4 Registering a role (v2.8) | prose -->
1.1 节与 1.2 节是一个**封闭的**词汇，而 1.3 节说明运行时如何处理不在
其中的词。正是这种封闭性让一个角色值得被读：遇到
`data-nac-role="action"` 的智能体不必询问页面就知道它的含义。

<!-- u 7f336908fc0b | 7 1.4 Registering a role (v2.8) | prose -->
这同时也意味着，扩展词汇需要修改本文档、参考运行时、静态校验器和九份
译文 -- 于是这个仓库之外的任何人都做不到。这不是理论上的限制。这是本次
发布所吸收的五十二个未声明角色的、经过测量的原因：有人需要一个词，唯一
开着的门就是把它写进 HTML，而没有任何规则把标记与词汇对照，所以它管用
了四年。

<!-- u a047a5f0a81e | 7 1.4 Registering a role (v2.8) | prose -->
从 v2.8 起有了一道门：

<!-- u 0871780942cd | 7 1.4 Registering a role (v2.8) | prose -->
从那次调用起，在那个页面之内：清单校验器接受该角色，而不再报告
`manifest_role_unknown`；`NAC.click()` 等待 `nac:gantt:bar_moved`，而
不再回落到 `action` 族并超时；`NAC.roles()` 带着
`source: "registered"` 报告该角色，于是消费者永远能说出一个词来自契约的
哪一半。

<!-- u e022136a3b62 | 7 1.4 Registering a role (v2.8) | prose -->
注册会通过抛出而被拒绝：名称是正规角色时（页面无权重新定义 `action`：
信任了协议含义的智能体会在每个页面读到不同的契约）、名称是 1.5 节的已
声明别名时、名称不满足 `^[a-z][a-z0-9-]*$` 时，或完成事件不是 `nac:`
名称时。用同一定义注册同一个角色两次是幂等的 -- 每次渲染都注册的页面不
应在第二次失败。用*不同的*定义注册会抛出，因为一个词有两个定义，正是这
个注册表存在以防止的漂移。

<!-- u d1e85319019d | 7 1.4 Registering a role (v2.8) | prose -->
**静态的那一半，以及为什么它不是可选的。** 注册的角色只在页面加载期间
存在，而 `npx nac3 lint` 在没有页面的情况下运行：它读文件。用 JavaScript
声明的角色对它不可见，于是 lint 会因为页面使用了它自己声明的角色而把该
页面报告为错误。让 lint 去执行它所校验的页面不是一个选项 -- 运行自己对象
的校验器已经不再是校验器。所以，注册角色的页面会把它们第二次声明出来，
写在一个 lint 能读的 `nac3.roles.json` 里：

<!-- u aab466dca5b7 | 7 1.4 Registering a role (v2.8) | prose -->
同一个事实有两处声明，恰恰是本次发布其余部分花时间清除的生产者／消费者
不对称，所以这件事不交给善意：当一个页面为某个角色调用 `register_role`
而它的 `nac3.roles.json` 并未载有该角色时，lint 报告
`role_registration_undeclared`；反方向则报告
`role_registration_orphan`。注册的角色属于**页面范围**：它不是向本文档
添加一个词的提案，也不带有第 12 节的任何稳定性保证。

<!-- u 734e152fd57e | 8 1.4.1 Declaring a completion event (v2.10) | heading -->
### 1.4.1 声明一个完成事件（v2.10）

<!-- u 41c687857bd6 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
6.4 节点出了那些**没有自己的完成事件**的规范角色，并且说这种缺失是契约
的一部分，不是疏忽。确实如此 -- 而它有一个到 2026-11-28 之前没人量过的
代价：v2.9 的七十个角色里，二十四个有完成事件，四十六个没有，而这四十六
个里有五个在任何真实应用里都是可点击的 -- `row`、`list-item`、`menu`、
`chart-point`、`timeline-item`。点击其中任何一个的代理，会把
`default_timeout_ms` 整个等完，五秒，然后收到一次拒绝。

<!-- u f4e4d363aed8 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
那次拒绝是**正确的**。这个协议没有对应“选中一行”的事件，而在这里声明
一个会是更糟的缺陷：本文档点了名而运行时并不发出的事件，恰恰是一次合规
运行必须拒绝的东西（第 10 节），在这个仓库里也有一道锁在拒绝它。

<!-- u a86df460786c | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
知道自己的小部件发出哪个事件的是宿主。所以完成契约得到了和角色词汇在
1.4 得到的同一种门：

<!-- u 9c2c6c686448 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
最多保留两个事件，先成功后失败，这也是 6.4 每一行的形状。这个声明是
**页面范围**的，和一个注册的角色一样：它不是把一个词搬进本文档的提议，
也不带第 12 节的任何稳定性保证。`NAC.roles()` 把它报告在
`host_click_events` 之下，与 `click_events` 分开，这样消费者永远不必去猜
某个答案来自契约的哪一半。

<!-- u a8c336f77769 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**它拒绝什么，以及每一次拒绝为什么不可商量：**

<!-- u f6ed924eb9b3 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
* 一个**已经有**规范完成事件的角色。一个能重新定义 `click()` 对 `tab`
  意味着什么的页面，就是在用同一个名字发布另一个协议 -- 这跟 1.4 在上
  一层拒绝的是同一件事。
* 一个根本**不是规范**的角色。那是 1.4 的门，那边还带着角色的名字、它的
  描述，以及静态校验器能读的 `nac3.roles.json`；改到这里来会把这三样
  全跳过。
* 一个**不是 `nac:*` 的事件名**。不属于这个协议的完成事件，任何讲这个
  协议的东西都无法去等它。
* 一个**空列表**。什么都不声明不算声明，而默默接受它会让调用方以为那五秒
  的等待已经修好了。

<!-- u 12ff9a8e9700 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
用同样的事件重新声明同一个角色是幂等的 -- 每次渲染都声明的页面不该在
第二次失败。用**不同的**事件重新声明会抛出：在一个页面上对*什么算这个
角色的确认*有两个答案，正是这道门存在去避免的偏移。

<!-- u d4a731fb1b76 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
这个动词不碰任何元素，所以它在第 19 节的无屏配置下也能工作。它发出
`nac:completion_event_declared`（6.4），理由跟 1.4 发出
`nac:role_registered` 一样：不留痕迹的声明对一次审计是看不见的
（第 7 节）。

<!-- u d7c8eb6de300 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**没有变的东西。** 什么都不声明的宿主得到的正是 v2.9 的行为：`click()`
照旧点击，照旧监听 `action` 族，也照旧在超时里说出发生的是两件事里的
哪一件。这个版本加了一道门；它没有挪动任何默认行为。

<!-- u d767e35941ab | 9 1.5 Declared aliases | heading -->
## 1.5 已声明的别名

<!-- u d8e590d1e1c4 | 9 1.5 Declared aliases | prose -->
这棵树里有七种拼写被用于已经有名字的角色，或者用于根本不是角色的概念。
它们在这里被声明而不是被删除，理由如第 12 节所言：一度能用的拼写继续能
用。运行时会在任何别的东西看到它之前，把别名解析为它的正规角色；静态
lint 报告 `dom_role_legacy_spelling`（严重度 `warn`），好让一棵树可以有意
地迁移，而不是一次性全改。

<!-- u edefdbe27ed3 | 9 1.5 Declared aliases | prose -->
| 在用的拼写 | 正规角色 | 为何它不是独立的角色 |
|-----------------|----------------|----------------------------|
| `treenode` | `tree-node` | 第 1 节中所有多词的正规角色都带连字符（`breadcrumb-item`、`accordion-toggle`、`sort-control`、`data-table`、`drop-target`）。不带连字符的拼写是例外，而不是另一个概念。 |
| `timeline-entry` | `timeline-item` | 后缀 `-item` 已经两次成为正规（`breadcrumb-item`、`pagination-item`）。表示"其中一个"的后缀只要一个，不要两个。 |
| `input` | `field` | `field` 是用户输入或切换的任何东西的正规角色，自 v1.0 起就是。 |
| `textbox` | `field` | 同上。ARIA 中的角色名是 `textbox`；NAC3 中的角色名是 `field`，而第 1 节是 NAC3 角色名的权威。 |
| `panel` | `region` | 一个 section 内部可命名的区域就是 `region`。`panel` 只是它的第二个词。 |
| `fab` | `action` | 浮动操作按钮就是按钮。它浮在哪里属于呈现；契约是 `action`。 |
| `dropzone` | `drop-target` | `drop-target` 自 1.6.2 起就是正规的，并且是 `NAC.drag_drop()` 所解析的那个。 |

<!-- u 1e41a0c18441 | 9 1.5 Declared aliases | prose -->
有两个候选**被拒绝作为别名、保留为角色**。`label` 看起来像是呈现，而后
测量显示参考运行时会查询 `[data-nac-role="label"]`，以便为没有标签的元素
推导一个名称。实现所读取的角色就是契约的一部分，无论文档是否这么说，这是
把 `docs/WORKING_AGREEMENT.md` 的规则 10 应用到一个角色而不是一句话上。
还有 `feedback`，它看起来像 `status` 的第二个词，直到同一次测量发现
`NAC.read_feedback()` ---一个自 v1.3 起公开的动词--- 正按它过滤。同一次
测量也保留了 `row`、`toast`、`toast-region` 和 `banner`。

<!-- u 8dacbd939348 | 9 1.5 Declared aliases | prose -->
有四个概念被直接舍弃，而不是变成别名，因为树里没有任何地方使用它们，而
为它们发明一个角色会与这项工作正好相反：一个像素、一个坐标、一个视口偏移
和一帧都是**参数**，不是名字。15.12 节已经决定过这件事：一个瞬间、一个
坐标或一个区域作为动词的参数传递，绝不作为 id 的一部分。

<!-- u ae2acf06f5be | 10 2. Names | heading -->
## 2. 名称

<!-- u d732bc7953d1 | 10 2. Names | prose -->
每个代理可解析的元素都带有 `data-nac-id`。这个 id 是:

<!-- u 4984c2cad541 | 10 2. Names | prose -->
- **一条点号路径** (例如 `deals.list.row.42.actions.delete`)。点号分隔
  语义层级; 运行时不解释它们, 但人和 LLM 会。
- **在一个 `data-nac-plugin` 的范围内全局唯一。** 两个不同的插件可以
  共用一个 id; 运行时按 `(plugin, id)` 这一对来解析。
- **跨重新渲染保持稳定。** 每次渲染都生成新 id 的框架 (随机哈希、
  实例计数器) 会破坏这个契约。
- **跨界面改版保持稳定。** 一个按钮从工具栏搬到下拉菜单; 它的 id
  必须保持不变。

<!-- u 889014ee5ece | 10 2. Names | prose -->
保留的 id 前缀 (自 2.1 起):

<!-- u 1c4cc568753b | 10 2. Names | prose -->
| 前缀 | 保留用于 |
|--------|--------------|
| `tab.` | 选项卡按钮。角色必须是 `tab`。 |
| `modal.` | 模态框范围内的元素。角色是末端控件的角色。 |
| `field.` | 表单字段的简写。角色必须是 `field` 或 `option`。 |
| `confirm.` | 确认对话框。 |

<!-- u 3a3ce6b9816d | 11 2.5 The attribute vocabulary (v2.10) | heading -->
## 2.5 属性词汇表 (v2.10)

<!-- u 904c0d8ca09a | 11 2.5 The attribute vocabulary (v2.10) | prose -->
`data-nac-*` 为本协议保留。下面两张表声明了参考运行时从文档读取以及写入
文档的每一个属性,两者合起来就是本版本完整的属性词汇表 -- 与第 1 节是完
整的角色词汇表是同一个意义。

<!-- u a9bd535d3def | 11 2.5 The attribute vocabulary (v2.10) | prose -->
不在这两张表里的属性不属于契约:运行时不会读取它,而后续版本可以占用这
个名字。

<!-- u a818a8bc19fe | 11 2.5 The attribute vocabulary (v2.10) | prose -->
在一个可被代理解析的元素上,只有 `data-nac-id` (第 2 节) 和
`data-nac-role` (第 1 节) 是必需的。其余属性都是可选的,由需要它的那一
个原语读取,该原语写在它所在的行里。

<!-- u 3d5da5dc2b7f | 11 2.5 The attribute vocabulary (v2.10) | prose -->
**本节为何存在,以及它没有改变什么。** 在 2.10 之前,本文档只在零散的叙
述中提到十一个 `data-nac-*` 属性,而运行时读取四十四个。于是一个写
`data-nac-value` 的采用者 -- `click()` 读取该属性来判断随后的
`nac:field:changed` 是否属于它所点击的元素 -- 依赖的是契约从未承诺的东
西。把运行时本来就读取的内容声明出来不改变任何行为:针对 2.9 写成的文档
行为完全一致。`scripts/check-attribute-registries.mjs` 将这两张表与运行
时源码、以及已发布契约 API 的 `attributes` 数组双向对照。

<!-- u 25ff6d91687d | 12 2.5.1 Attributes the runtime reads | heading -->
### 2.5.1 运行时读取的属性

<!-- u b123aa59d069 | 12 2.5.1 Attributes the runtime reads | prose -->
| 属性 | 它承载什么 |
|---|---|
| `data-nac-a11y-hint` | 以竖线分隔的提示标记,ARIA 桥会把它本地化到一个活动区域。本表声明的是属性;标记词汇及其优先顺序仅存在于运行时。 |
| `data-nac-a11y-hint-span-id` | 承载该元素提示文本的活动区域 span 的 id。由运行时维护:缺失时会被创建。 |
| `data-nac-action` | 一个 `action` 元素所施加的动词 (第 3 节)。 |
| `data-nac-braille-label` | 专供盲文的标签。`describe()` 以 `braille_label` 报告它。 |
| `data-nac-cell` | 在 `data-table` 的单元格上,它所属列的 id。`dt_set_cell()` 据此解析。 |
| `data-nac-default-hidden` | 出现在快照恢复必须重新隐藏的元素上。 |
| `data-nac-default-state` | 快照恢复把元素还原到的 `data-nac-state` 值。 |
| `data-nac-default-value` | 快照恢复把元素还原到的字段值。 |
| `data-nac-drag-accept` | 放置目标接受的拖拽类型:`*`,或以逗号分隔的列表。 |
| `data-nac-drag-type` | 一个 `draggable` 元素所承载的拖拽类型。 |
| `data-nac-drop-placeholder` | 拖拽悬停时放置目标所显示占位符的选择器。 |
| `data-nac-end` | 一个 `timeline-item` 的结束时刻。 |
| `data-nac-error` | 元素当前正在报告的错误。`describe()` 会报告它。 |
| `data-nac-field-type` | 一个 `field` 的输入种类 (`text`、`tag-input` 等)。`fill()` 和校验器都会读取。 |
| `data-nac-focus-pulse` | 运行时让元素焦点闪动期间出现;运行时自己的样式表选中它。由运行时维护。 |
| `data-nac-id` | 可被代理解析的名字 (第 2 节)。必需。 |
| `data-nac-label` | 作者显式给出的标签 (第 2 节和第 17 节)。 |
| `data-nac-lat` | 地图标记的纬度。 |
| `data-nac-leaf` | 树节点没有子节点时出现 (第 16 节)。 |
| `data-nac-level` | 树节点或手风琴节点的深度。 |
| `data-nac-lng` | 地图标记的经度。 |
| `data-nac-opens` | 树节点所打开的子 slug (第 16 节)。 |
| `data-nac-ordering` | 一个信息流的排序方式。缺失时为 `newest_first`。 |
| `data-nac-plugin` | 元素所属的插件作用域 (第 1 节和第 2 节)。 |
| `data-nac-plugin-bus` | 当插件实例接受由总线投递的事件时为 `enabled`。 |
| `data-nac-plugin-id` | 使同一插件的两次挂载保持可区分的实例 id。缺少它而同一 slug 出现在多个根上会抛出 `duplicate_plugin_no_instance_id`,参见"运行时: `NAC.validate_global()`"一节 (10.1)。 |
| `data-nac-plugin-state` | 插件根节点的就绪状态:`idle` 或 `ready`。 |
| `data-nac-position` | 抽屉从哪一边打开。缺失时为 `right`。 |
| `data-nac-role` | 角色 (第 1 节)。必需。 |
| `data-nac-scope` | 祖先元素为棕地推导声明的解析作用域。 |
| `data-nac-severity` | 一个 toast 或反馈元素的严重程度。缺失时为 `info`。 |
| `data-nac-shadow` | 元素的 shadow 根为关闭式时取 `closed` (第 5 节)。 |
| `data-nac-skip-reason` | 与 `data-nac-validate="skip"` 一同必需:为何跳过校验。 |
| `data-nac-soft` | 在不阻挡下层表面的模态上为 `true`。 |
| `data-nac-start` | 一个 `timeline-item` 的开始时刻。 |
| `data-nac-state` | 元素的当前状态 (第 1 节和第 6 节)。由作者写入初始值,之后由运行时维护。 |
| `data-nac-tab` | 面板所属标签页的 slug。 |
| `data-nac-ts` | 信息流条目的时间戳。 |
| `data-nac-validate` | `skip` 使元素退出校验,此时 `data-nac-skip-reason` 成为必需。 |
| `data-nac-value` | 元素所承载的值。`click()` 会把它缓存下来,这样即使元素先被移除,随后的 `nac:field:changed` 也能与被点击的元素对应上。 |
| `data-nac-verb` | 出现在插件 MutationObserver 的属性过滤器中:它的变化会使插件根节点被重新读取。 |
| `data-nac-was-expanded` | 出现在手风琴节点上,表示在一次排他展开关闭了其他节点之后它要回到 `expanded`。 |
| `data-nac-x` | 一个 `chart-point` 的 x 坐标。 |
| `data-nac-y` | 一个 `chart-point` 的 y 坐标。 |

<!-- u 3a526cc98331 | 13 2.5.2 Attributes the runtime writes | heading -->
### 2.5.2 运行时写入的属性

<!-- u cedc1e1884c1 | 13 2.5.2 Attributes the runtime writes | prose -->
保留。运行时把它们记录在文档上;作者不得写入它们,也没有任何原语会把它
们读回。

<!-- u 0d96eb56513a | 13 2.5.2 Attributes the runtime writes | prose -->
| 属性 | 运行时用它记录什么 |
|---|---|
| `data-nac-date` | 一个日历单元格所代表的日期。 |
| `data-nac-irreversible` | 由棕地推导在它判定为不可逆的动作上设置。 |
| `data-nac-parent` | 棕地推导为某个元素记录下的祖先链。 |
| `data-nac-peek-pct` | 一个半开抽屉被打开到的高度。 |
| `data-nac-section-visited` | 在 `go_to_section()` 之后设置 1500 毫秒,好让宿主的 CSS 在滚动毫无作用时也能突出显示一个区段。 |
| `data-nac-view` | 日历正在显示的视图。 |
| `data-nac-zoom` | 放置地图标记时所处的缩放级别。 |

<!-- u 2a54888e0697 | 14 3. Verbs | heading -->
## 3. 动词

<!-- u d70d8aad531c | 14 3. Verbs | prose -->
带 `data-nac-role="action"` 的元素可以带上
`data-nac-action="<verb>"` 来说明它做什么。动词是宿主与代理之间约定的
自由形式 snake-case 标识符。常见动词:

<!-- u 746c48370f66 | 14 3. Verbs | prose -->
`save`、`cancel`、`submit`、`delete`、`edit`、`view`、`create`、
`approve`、`reject`、`send`、`download`、`upload`、`refresh`、
`expand`、`collapse`、`open`、`close`、`add_row`、`remove_row`。

<!-- u 956edf53a876 | 14 3. Verbs | prose -->
`NAC.click_by_verb(plugin, verb)` 把一个动词解析到该插件下唯一的
action 并点击它。同一个插件下多个 action 共用同一个动词是清单错误
(lint: `duplicate_verb`)。

<!-- u 28e680935920 | 15 4. Manifest | heading -->
## 4. 清单

<!-- u 6b623deee5e0 | 15 4. Manifest | prose -->
每个插件都可以通过下面的方式注册一份清单:

<!-- u d0d1394734ea | 15 4. Manifest | prose -->
清单是面向代理的真相来源。一个判定"用户说了 'guardar'"的 LLM 中介会
去查插件的清单, 找到动词 `save`, 然后发出
`NAC.click_by_verb('invoice', 'save')`。

<!-- u a6be4d566708 | 16 4.1 Required fields | heading -->
### 4.1 必填字段

<!-- u d190057894b0 | 16 4.1 Required fields | prose -->
- `plugin_slug` -- 与宿主元素上的 `data-nac-plugin` 一致。
- `nac_version` -- 这份清单声称遵循的 NAC3 版本。运行时会拒绝声称版本
  高于自身的清单。

<!-- u 58cac67a09e6 | 17 4.2 Optional fields | heading -->
### 4.2 可选字段

<!-- u 87ea0145c2ce | 17 4.2 Optional fields | prose -->
- `elements[]` -- 具名控件的目录。每一项都必须有 `id` 和 `role`。
- `tabs[]` -- 给选项卡用的另一个顶层数组。等价于 `elements[]` 中
  `role:'tab'` 的项。两种写法都有效。
- `fields[]`、`actions[]`、`kpis[]`、`data_tables[]` -- 带类型的子集合;
  语义与按角色过滤后的 `elements[]` 相同。演示会选择对人最易读的写法。

<!-- u 861bb13de4fc | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | heading -->
#### `undrivable_until` -- 已声明的受闸操作面 (2.7.0)

<!-- u 028323761f17 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
`elements[]` 的条目可以携带 `undrivable_until: '<nac_id>'`:在操作
本元素之前必须先操作的那个元素的 id。对于已经绘制、也已经声明,但位
于关闭的面板、折叠的抽屉或尚未到达的步骤之后的操作面,这就是诚实的
声明方式。

<!-- u 3b4fa5a36825 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
由此得出三件事,而其中没有一件放松了任何约束:

<!-- u f19302d0ce42 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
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

<!-- u 0256a2626323 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
没有这个字段,一切照旧,因此 2.7.0 之前发布的每一份清单都保持原有
行为。加入这个字段,是因为本项目自己的首页无法表达它:探查对一个
故意关闭的聊天面板报出了七条正确却毫无用处的发现,而仅有的两个替代
做法是不再声明该操作面 -- 对智能体更糟 -- 或者在打开之前不绘制它,
而后者等于重写一个已发布的组件(审计 N-39)。

<!-- u 3a8b6f4f8129 | 19 4.3 i18n | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 19 4.3 i18n | prose -->
每个 `label_i18n` 都必须覆盖 NAC3 的全部 10 个区域设置:

<!-- u fa9df7559758 | 19 4.3 i18n | prose -->
在 `NAC.autoRegister.watch()` 上使用 `i18n_strict: 'permissive'` 允许在
棕地迁移期间只做部分覆盖; 生产用的清单应当提供全部 10 个区域设置。

<!-- u 8e091f9449e8 | 19 4.3 i18n | prose -->
**覆盖不完整时的回退链(自 2.7.0 起为规范)。** 覆盖了 10 个 locale 的
清单永远走不到这条规则;没有覆盖的会走到。当被要求给出某个 locale 的
标签而映射里没有时,运行时按这个顺序回答:**请求的 locale,然后 `es`,
然后 `en`,然后映射里的第一个 locale**,最后才是键本身。这个顺序不是
字母序,也不是把英语放在前面:它就是参考运行时自 2.0 起一直采用的解
析顺序。写在这里,是因为两年来它只存在于代码里,而一个没有文档的解析
顺序是一次抛硬币,采用者会在生产环境里发现它(决定 D-14)。这并不与
4.3.2 节相矛盾:那一节讲的是「本文档」的语言,而不是宿主自己的目录提
供哪一个字符串。

<!-- u 672b32007192 | 20 4.3.1 What the ten locales are a requirement ON | heading -->
#### 4.3.1 十个区域设置这项要求落在谁身上

<!-- u e01d2e357587 | 20 4.3.1 What the ten locales are a requirement ON | prose -->
上面那项要求落在**采用方的清单**上, 也就是代理读取、用来以用户语言
称呼元素的那张 `label_i18n` 映射表。它**不是**对本文档语言的要求, 并且
NAC3 中没有任何内容强制一个实现用十种语言发布自己的文档。

<!-- u 6345c3141c02 | 21 4.3.2 Normative language of this specification | heading -->
#### 4.3.2 本规范的规范性语言

<!-- u 0496b01c0221 | 21 4.3.2 Normative language of this specification | prose -->
NAC3 的规范性文本是**英文**的那一份: 规范仓库根目录下的 `SPEC.md`,
渲染在 `https://yujin.app/nac-spec/SPEC.html`。

<!-- u 5ac523ec3a00 | 21 4.3.2 Normative language of this specification | prose -->
本规范也以机器翻译的形式发布在 `i18n/<locale>/SPEC.md` 下。那些译文
**不具规范性**。每一份都在读者看得见的横幅里, 以及在机器可读的前置数据
里, 声明它翻译的是英文的哪一个修订, 以及覆盖了其中多少; 横幅是必须的,
而一份没有横幅的已发布译文是发布的缺陷, 不是翻译的缺陷。当译文与英文
文本不一致时, 以英文文本为准, 而一项合规声明是针对英文文本的声明。

<!-- u 22e3daff7a29 | 21 4.3.2 Normative language of this specification | prose -->
落后于英文的译文**绝不阻挡英文的发布**。规范性文本准备好了就发布; 过时的
译文会被逐条报告, 而版本照常发出。九个机器产物对它们所翻译的文档没有
否决权。直到 2.5.1 为止, 这九份覆盖 83 节中的 34 节, 而没有任何地方说明
这一点; 现在它们由每种语言各自的存储生成, 流程见
`docs/TRANSLATION_PASS.md`。

<!-- u a168e1e445ba | 22 5. Public API | heading -->
## 5. 公开 API

<!-- u e99a6820076b | 23 5.1 Imperative | heading -->
### 5.1 命令式

<!-- u 935555476ddb | 24 5.1.1 Conformance helper (v2.2) | heading -->
### 5.1.1 合规辅助函数 (v2.2)

<!-- u 61773eab5781 | 24 5.1.1 Conformance helper (v2.2) | prose -->
`NAC.bindAction(el, handler, ctx)` 是符合本规范的点击处理函数接线方式。
处理函数运行之后 (同步、抛出异常或 Promise), 它会自动发出
`nac:action:succeeded` (或 `:failed`)。它返回一个解绑函数。只要宿主
支持, 就用它来代替裸的 `addEventListener('click', ...)`; 棕地代码仍然
可以像以前那样手动发事件。

<!-- u f3cb221e90bf | 25 5.1.3 Field editor (v2.3) | heading -->
### 5.1.3 字段编辑器 (v2.3)

<!-- u d53a2b25eb60 | 25 5.1.3 Field editor (v2.3) | prose -->
`NAC.edit_field(nac_id)` 打开一个模态框, 让人 (或代替他的代理) 用类似
文字处理软件的工具编辑任意文本字段:

<!-- u 7bdd9e99f71e | 25 5.1.3 Field editor (v2.3) | prose -->
这个模态框以 `plugin_slug='nac_editor'` 注册, 带有下面这些可由 NAC3
调用的动词:

<!-- u 223097f9e322 | 25 5.1.3 Field editor (v2.3) | prose -->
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

<!-- u 9b5784a95c17 | 25 5.1.3 Field editor (v2.3) | prose -->
Esc 关闭 (取消)。Ctrl/Cmd+Enter 保存。点击遮罩背景取消。

<!-- u 4a9ebc2b57dd | 25 5.1.3 Field editor (v2.3) | prose -->
本规范第 13 节将在 v2.3 把这个契约正式化; v2.2 的运行时已提供一个可用的
参考实现, 让采用方今天就能接上。在任何字段上都可通过下面的方式使用:

<!-- u 8aff4d81ab57 | 26 5.1.4 Action payload + invoke (v2.3) | heading -->
### 5.1.4 动作载荷 + invoke (v2.3)

<!-- u 8dbd703fb6af | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
NAC v2.2 的动作是点一下就走: 代理触发 `NAC.click(id)` 或
`NAC.click_by_verb(plugin, verb)`, 宿主做它该做的事。这对"动词加状态"
型的动作 (`save`、`cancel`、`submit`、`delete`) 成立, 但当一个动作需要
代理提供**数据**时就崩了 -- `utter(text)`、`search(query)`、
`send_message(body)`、`upload(file)`、`schedule(date)`、
`translate(text, target_lang)`。宿主没有办法通过一次合成点击接收代理的
载荷。

<!-- u 121175aff245 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
v2.3 补上了这个缺口。契约是叠加式的: 点击式的动词照旧工作, 不受影响。

<!-- u 1e70a9ba51ec | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.invoke` 在宿主元素上派发一个 `nac:action:requested` 的
`CustomEvent` (冒泡到 document), 内容是:

<!-- u af505024f97e | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
宿主监听 `nac:action:requested`, 处理载荷, 然后在 detail 中带上同一个
`request_id` 发出 `nac:action:succeeded` (或 `nac:action:failed`)。
运行时按 `request_id` 关联, 并解决代理的 Promise。

<!-- u abc54909999b | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
默认超时是 **30 秒** (点击是 5 s)。可以用 `opts.timeout` 覆盖。超时时
Promise 会以 `NacError('timeout', ...)` 被拒绝。和点击一样, 超时意味着
真正的失败: 除非调用方通过别的通道拿到了副作用的证据, 否则必须按失败
对待。

<!-- u f20ea060f5a1 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.utter(id, opts)` 是最常用的带载荷动词的便捷快捷方式。它等价于:

<!-- u 494cdb0b8183 | 27 Manifest declaration | heading -->
#### 在清单中的声明

<!-- u 237fe9674ed4 | 27 Manifest declaration | prose -->
一个带载荷的动作, 会在它的清单条目里声明该载荷的模式, 以便追溯和
配套工具使用:

<!-- u 6332c86c203d | 27 Manifest declaration | prose -->
`payload_schema` 在 **v2.5 时仍只是信息性的**, 参考运行时根本不读它:
这个字段在清单里会被接受, 会随 `NAC.manifest()` 一起带走, 但从不与
任何东西对照校验。`NAC.STRICT_VALIDATION` -- 它的默认值确实在 2.3.0
改成了 `true` -- 只覆盖清单与 DOM 角色方面的发现项; 它从来没有覆盖过
载荷。所以代理不得因为声明了模式就假定载荷已被检查: 今天唯一发生的
校验, 是代理在发送之前自己做的那一次。

<!-- u 5f7dd2251b4c | 27 Manifest declaration | prose -->
这些模式是刻意保持简单的 (形状像 JSON-Schema 的一个子集), 好让运行时
不必携带完整的 JSON-Schema 校验器就能校验, 而这仍然是将来真正强制时的
设计意图。

<!-- u ae2f311ea77f | 27 Manifest declaration | prose -->
本节此前的一次修订曾承诺,在 2.4 版把模式的语法形式化,并把强制作为
默认行为。**这在 2.4 没有发生,直到 2.5 也没有发生。** 这句话是被删
除,而不是重新标注日期:一个带着版本号的承诺,过了那个版本还立在那
里,代理会把它读成一项可以依赖的能力。**自 2.7.0 起,这个问题是关闭
的,不是开放的**:`payload_schema` 保持为信息性字段,强制它不属于协
议,第 13 节的那一行记录了决定及其理由。代理把这个字段读作宿主期待什
么的「文档」,绝不读作有人检查过的保证。

<!-- u a8a904fe4f7c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading -->
#### 禁用状态的语义 (来自 alpha.2 的 v2.3 热修复)

<!-- u 1c4abe1b856c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
当目标元素设置了 `disabled` 或 `aria-disabled='true'` 时,
`NAC.invoke` 并不拒绝。HTML 的 `disabled` 属性是界面层面的点击护栏;
`invoke` 是一次带载荷的逻辑请求, 不是合成点击。需要根据界面状态拒绝
一次 invoke 的宿主, 必须在自己的 `nac:action:requested` 监听器里做,
并发出带有有意义错误码的 `nac:action:failed`。

<!-- u 6840d6a4d6c1 | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
相对地, `NAC.click` 在被禁用的元素上仍然拒绝 (点击的语义被保留)。
测试覆盖: `runtime/test/v23-invoke.mjs` T7/T8/T9。

<!-- u 81d52460e217 | 29 Conformance: hosts that support invoke MUST | heading -->
#### 合规: 支持 invoke 的宿主必须

<!-- u 55f1c3270fad | 29 Conformance: hosts that support invoke MUST | prose -->
1. 在清单条目中声明 `actions[].payload_schema`。
2. 监听 `nac:action:requested` (或使用按 `detail.action_id` +
   `detail.verb` 过滤的通用监听器)。
3. 处理完成后发出 `nac:action:succeeded` -- 并把 `detail.request_id`
   原样回带 -- 或在失败时发出 `nac:action:failed` (错误码放在
   `detail.error`)。
4. 绝不发出带着自己没有收到过的 `request_id` 的 `:succeeded` 事件
   (这可防止并发调用之间串台)。

<!-- u baa88e13de62 | 29 Conformance: hosts that support invoke MUST | prose -->
不支持 invoke 的宿主, 在 `NAC.click()` 和 `NAC.click_by_verb()` 之下
照常运作。对没有 `actions[].payload_schema` 条目的宿主调用
`NAC.invoke()` 的代理, 仍然会收到一个 `request_id`, 但运行时无法保证
送达; 超时会在 30 s 后触发。

<!-- u eeaad94068b6 | 30 Why this matters | heading -->
#### 这为什么重要

<!-- u 282e3ea6a073 | 30 Why this matters | prose -->
整个面向代理的表面不再是"一串按钮", 而成了"一串按钮 + 结构化输入"。
一条语音广告变得可以用 NAC.invoke 调用。一个搜索框变得可以用
NAC.invoke 调用。一次文件上传变得可以用 NAC.invoke 调用。同样的协议,
同样的来源, 同样的确认语义。

<!-- u 828f3eb13a49 | 30 Why this matters | prose -->
第一个参考采用方是 **Atlas Pro**: 它的元素 `atlas_pro_ad.mic` 同时
声明了动词 `listen` (仅点击, 原有的) 和 `utter` (带载荷)。两种情况下都
由同一个 `/parse` + `/tts` 的对话回路驱动; 有语音识别的代理调用
`listen`, 有自己语言模型的代理调用 `utter`。

<!-- u 3e2476dc9b6d | 31 Forward modalities (anticipated, no spec change require | heading -->
#### 将来的模态 (已预计, 无需改规范)

<!-- u 96e747f48094 | 31 Forward modalities (anticipated, no spec change require | prose -->
`invoke` 刻意与模态无关, 好让将来的输入族可以接进来而不破坏契约:

<!-- u 7b40b2227261 | 31 Forward modalities (anticipated, no spec change require | prose -->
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

<!-- u 93d49eb65964 | 31 Forward modalities (anticipated, no spec change require | prose -->
每种模态都遵循同一套 `nac:action:requested` ->
`nac:action:succeeded` / `:failed` 的事件协议, 同样的 `request_id`
关联, 同样的超时语义。运行时保持小巧; 动词的词汇表按宿主与代理之间的
约定生长。便捷快捷方式 (`NAC.utter`、`NAC.search`、`NAC.watch` 等)
以后可以添加而不必重新制定规范, 因为每一个都只是 `invoke` 之上的一层
薄包装。

<!-- u 0b074c9e1737 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading -->
### 5.1.5 shadow DOM 的解析 -- 开放的根 (v2.3)

<!-- u 1636464273f9 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose -->
运行时会递归地穿过开放的 shadow 根来解析 `data-nac-id` 引用。页面可以
用 `attachShadow({mode:'open'})` 挂载 Web Components, 在 shadow 树内部
的元素上放 `data-nac-*` 属性, 而任何 NAC3 的调用方 (`NAC.click`、
`NAC.fill`、`NAC.invoke` 等) 都能透明地解析到目标。

<!-- u b3a1385f2a5d | 33 Resolution algorithm | heading -->
#### 解析算法

<!-- u 9b00de664df3 | 33 Resolution algorithm | prose -->
对于选择器 `S` (通常是 `[data-nac-id="..."]`) 与根 `R` (通常是
`document`):

<!-- u 5f20e7f1e3d3 | 33 Resolution algorithm | prose -->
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

<!-- u bde7cd44c2f1 | 34 Event propagation | heading -->
#### 事件传播

<!-- u 872114c02287 | 34 Event propagation | prose -->
shadow 根内部的宿主发出的事件必须设置 `composed: true`, 文档层面的
监听器才能收到。NAC3 的运行时已经用 `composed:true` 发出自己全部的
事件; 手动发出 `nac:*` 事件的宿主代码也要负同样的责任。没有
`composed:true` 的话, 事件会停在 shadow 的边界上, 运行时的关联机制
永远看不到它。

<!-- u 4fd85059ee08 | 35 Author responsibility | heading -->
#### 组件作者的责任

<!-- u fa8b14bc2a42 | 35 Author responsibility | prose -->
写组件的人需要:

<!-- u 29626dc95548 | 35 Author responsibility | prose -->
1. 在 shadow 根内部可操作的元素上放 `data-nac-id`、`data-nac-role`、
   `data-nac-action`。
2. 在宿主为示意 NAC3 契约而发出的任何自定义事件上设置
   `composed:true` (`nac:action:succeeded`、`nac:field:changed` 等)。
3. 对需要被 shadow 隔离的元素避免使用 `<slot>` -- 放进插槽的节点活在
   light DOM 里, 并在那里被解析。

<!-- u 818fc31bb7f1 | 35 Author responsibility | prose -->
开放的 shadow 根不需要清单里的任何提示, 也不需要在运行时开启什么;
解析是自动的。

<!-- u 465f7ae635af | 36 Reference implementation | heading -->
#### 参考实现

<!-- u 2a8c8ecad562 | 36 Reference implementation | prose -->
参考运行时暴露了两个内部辅助函数,
`_deepQuery(selector, root)` 和 `_deepQueryAll(selector, root)`, 由它们
执行遍历。公开的辅助函数 `NAC.click`、`NAC.fill`、`NAC.invoke`、
`NAC.describe` 等, 全都走深度变体。

<!-- u cce9bcee3ad4 | 37 Demos and tests | heading -->
#### 演示与测试

<!-- u 3d3ef999b0ae | 37 Demos and tests | prose -->
- `example-v23-shadow-open.php` -- 嵌套 1、2、3 层的开放 shadow 演示。
- `runtime/test/v23-shadow.mjs` T1-T3、T10 -- 单元覆盖, 包括深度上限。

<!-- u 27cadaa47199 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | heading -->
### 5.1.6 shadow DOM 的解析 -- 封闭的根, 自愿暴露 (v2.3)

<!-- u e1bdc1f1cb70 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | prose -->
封闭的 shadow 根 (`attachShadow({mode:'closed'})`) 从组件作者的代码之外
看是不透明的 -- 这是浏览器的安全边界, 不是 NAC3 的决定。除非组件作者
通过下面的契约自愿暴露一个可查询的表面, 否则 NAC3 伸不进去。

<!-- u cc5e4a5b830e | 39 The `el.nac3` interface contract | heading -->
#### `el.nac3` 接口契约

<!-- u 76ac0cb03f1e | 39 The `el.nac3` interface contract | prose -->
自定义元素可以通过一个名为 `nac3` 的 getter, 在自己的宿主上暴露一个
接口对象:

<!-- u 9d8b08a63d0f | 39 The `el.nac3` interface contract | prose -->
组件通过实现这个 getter 来加入。不加入的组件对 NAC3 的调用方仍然不可
触及 (它们的内部保持私有, 正如浏览器所希望的)。

<!-- u d267ac2618bd | 40 Resolution semantics | heading -->
#### 解析的语义

<!-- u d5f238d3820d | 40 Resolution semantics | prose -->
在 `_deepQuery(selector)` 期间, 对每个访问到的、满足
`el.shadowRoot === null` 的元素 `el`:

<!-- u 3955816b33aa | 40 Resolution semantics | prose -->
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

<!-- u 75f86a587f3d | 41 Error event detail shapes | heading -->
#### 错误事件 detail 的形状

<!-- u d89cbc6658d3 | 41 Error event detail shapes | prose -->
`nac:shadow_blocked` 的 detail:

<!-- u c01abbbc2bac | 41 Error event detail shapes | prose -->
`nac:shadow_protocol_violation` 的 detail:

<!-- u cdc7ee5d5dc1 | 41 Error event detail shapes | prose -->
两个事件都会冒泡 (`bubbles: true`) 并跨越 shadow 的边界
(`composed: true`)。去重是按宿主来的, 依靠运行时维护的一个 WeakSet;
同一个宿主发出每个事件**每次页面加载最多一次**。

<!-- u 5fd63d2eb19d | 42 Why voluntary | heading -->
#### 为什么是自愿的

<!-- u 64413da3b9b6 | 42 Why voluntary | prose -->
封闭 shadow 的不透明性是浏览器强制的。即使 NAC3 定义了一种非自愿的
机制, 浏览器也会阻止它。自愿暴露把"自己的公开表面在代理眼里长什么样"
的全部控制权, 留在组件作者手里。

<!-- u 374ef204681b | 42 Why voluntary | prose -->
代价是逐个组件主动加入; 好处是符合 NAC3 的代理能够面对带封闭 shadow
组件的设计系统 (Salesforce Lightning、GitHub Primer 的部分组件、
对安全敏感的控件) 正常工作, 而不需要逐个组件写适配代码。

<!-- u 08aa8d40de06 | 43 Demos and tests | prose -->
- `example-v23-shadow-closed.php` -- 正面例子
  (`<todo-card-closed-exposed>`) 与负面例子
  (`<todo-card-closed-blind>`) 并排摆放, 配有判定面板 + 实时事件日志。
- `runtime/test/v23-shadow.mjs` T4-T9 -- 覆盖每一类错误事件以及去重
  语义的单元测试。
- `guides/SHADOW_DOM_CLOSED.md` -- 给编写者的指南。

<!-- u 230b5b4555fa | 44 5.1.7 Auth-aware capabilities (v2.3) | heading -->
### 5.1.7 感知授权的能力 (v2.3)

<!-- u eb36568e63b4 | 44 5.1.7 Auth-aware capabilities (v2.3) | prose -->
NAC3 v2.3 允许清单按动作声明所需的能力, 并据此在派发之前拦住
`NAC.click` 和 `NAC.invoke`。代理会收到一次快速拒绝
(`code='capability_required'`), 而不是一次在服务端失败的往返。

<!-- u 3394e13a69f2 | 45 Manifest declaration | prose -->
能力要求可以挂在元素层面或动词层面。两者都存在时, 动词层面胜出。

<!-- u ed181c92022d | 45 Manifest declaration | prose -->
若要"与"的语义 ("用户需要具备所有这些能力"), 请通过分开的受拦动作分别
声明, 或者在宿主一侧的 `nac:action:requested` 监听器里组合。

<!-- u 41895cfbb955 | 46 Public API | heading -->
#### 公开 API

<!-- u 5c22e765201e | 46 Public API | prose -->
`setCapabilities` 整体替换这个集合 (用于登录或会话刷新)。
`grantCapability` / `revokeCapability` 是增量的。`userCapabilities`
返回一个快照数组。`setCapabilities(null)` 清空该集合。

<!-- u 519e43ca0c04 | 46 Public API | prose -->
每当用户的角色发生变化, 宿主就调用它们。这个集合活在运行时里;
不需要重新加载清单。

<!-- u 4147b564fd7d | 47 Gate semantics | heading -->
#### 门禁的语义

<!-- u b7a3a617e58d | 47 Gate semantics | prose -->
在派发之前, `NAC.click(id)` 和 `NAC.invoke(id, payload)` 会查出对应的
清单条目 (元素 + 动词), 读取 `requires_capability`, 并调用
`_hasCapability`:

<!-- u 55539817baee | 47 Gate semantics | prose -->
- 没有声明任何要求 -> 允许。
- 声明了要求, 且当前集合满足它 -> 允许。
- 声明了要求, 而当前集合不满足 -> 以
  `NacError('capability_required', ...)` 拒绝, 并发出带
  `detail.reason='capability_required'` 的 `nac:command:rejected`。

<!-- u 61bc21f3c289 | 47 Gate semantics | prose -->
在 `click` 上, 门禁在 `not_found` / `disabled` / `hidden` 的检查之后
运行, 以便让最具体的失败浮上来。在 `invoke` 上, 门禁在请求事件发出
之前运行 (宿主永远看不到一次未授权的尝试)。

<!-- u 03badbc3eb0d | 48 Why this matters | prose -->
没有门禁时, 一个调用 `NAC.click('finance.delete')` 的代理, 要么成功
(完全没有授权门禁 -> 安全漏洞), 要么在几秒之后由服务端以 403 失败。
有了门禁, 代理会同步地得知自己缺少该能力, 并能作出恰当反应 (请求另一
条流程、申请提权、把这个限制呈现给用户)。

<!-- u e2ef7786fa19 | 48 Why this matters | prose -->
这是对服务端授权的补充 -- 不是替代。宿主仍然必须在服务端执行权限。
客户端的门禁是一次体验上的优化, 以及一个意图层面的信号, 不是安全
边界。

<!-- u cda6b9e803c0 | 49 Demos and tests | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 条断言, 覆盖集合的设置与
  读取、授予与撤销、点击的门禁、invoke 的门禁、动词层面与元素层面的
  解析、"或"的语义、用 null 清空、对无效输入的拒绝, 以及无门禁动作的
  回归。

<!-- u 79530c72b823 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | heading -->
### 5.1.2 严格校验开关 (v2.2; 默认值在 v2.3 翻转)

<!-- u 7206e583b3eb | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
`NAC.STRICT_VALIDATION` (布尔)。为 `true` 时, 遇到下列任一情况,
`NAC.register()` 会抛出一个带 `code='strict_validation'` 和 `findings`
数组的 `Error`:

<!-- u 1f68e4a109ee | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `manifest_role_unknown` -- 条目的角色在规范集合之外。
- `tab_id_manifest_role_drift` -- id 匹配 `^tab\.` 但角色不是 `'tab'`。
- `manifest_dom_role_mismatch` -- 挂载在 DOM 上的元素的
  `data-nac-role` 与清单条目的角色不同。

<!-- u c981b4852469 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
**默认值:**

<!-- u 1aa996774f91 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- **v2.2.x:** `false` (仅警告)。采用方需要一个迁移窗口。
- **v2.3.x:** **`true`** (抛出)。迁移窗口随 v2.2 这条线关闭。清单里
  带着大量偏差的采用方, 可在任何 `register()` 调用之前设置
  `NAC.STRICT_VALIDATION = false` 退出。
- **v3.0:** 这个开关被移除 (严格是唯一的模式)。

<!-- u cf1e1b799422 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
清理偏差发现项的操作手册见
`guides/MIGRATION_v2.2_to_v2.3.md`。

<!-- u cdd2e2a2034f | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
所有异步方法都会以一个 `NacError` 拒绝, 其 `code` 是下列之一:

<!-- u 7cdfcbe3b161 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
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

<!-- u d50c9290e353 | 51 5.2 Introspection | heading -->
### 5.2 自省

<!-- u d5cd48dfcb8d | 51 5.2 Introspection | prose -->
智能体可以在不改变任何东西的情况下**询问**的一切。这些全都是同步的：
它们读取文档和注册表，不触及任何表面。

<!-- u 02ab2f4c8184 | 51 5.2 Introspection | prose -->
`find` 是值得单独指出的那一个，因为所有其他动词都建立在这个解析器
之上，而它在公开了七个小版本之后本文档都没有为它命名。`find(id)`
回答*这个 id 是什么，它在不在* ---不点击它，不给它焦点，不触碰页面。
一个想在行动之前检查前置条件的智能体从一开始就正需要这个；直到 v2.8
它还得去读 `js/nac.js` 才能知道这个动词存在。审计 PND-129。

<!-- u 4e55faa95ce9 | 51 5.2 Introspection | prose -->
`list(role)` 是它的复数：页面以该角色声明的每一个元素，或者在省略
参数时声明的每一个元素。两者返回的元素形状与 10.1 各个篮子所用的
相同。

<!-- u 68e75bf70e68 | 52 5.3 Data tables (since 2.1) | heading -->
### 5.3 数据表 (自 2.1 起)

<!-- u e835e9440f25 | 52 5.3 Data tables (since 2.1) | prose -->
数据表的原语**不是**核心运行时 (`js/nac.js` / `@nac3/runtime` 的
`nac.mjs`) 的一部分。它们随棕地扩展模块
`js/nac-v2-extensions.js` (发布为 `@nac3/runtime/extensions`) 一起提供,
该模块加载后会把它们挂到同一个 `window.NAC` 对象上。要得到 `dt_*`
这一表面, 请在核心运行时之后加载扩展模块:

<!-- u 1702f2abb7ea | 52 5.3 Data tables (since 2.1) | prose -->
下面这些方法只在扩展模块已加载时存在; 在只有核心的运行时上调用它们
不会有任何效果 / 返回 `undefined`。

<!-- u ebe9fa027ecd | 52 5.3 Data tables (since 2.1) | prose -->
一张数据表有一个 `subkind`:

<!-- u 731086aa49b1 | 52 5.3 Data tables (since 2.1) | prose -->
- `collection` -- 有序的行, 可选带事务性提交。用于发票行、购物车条目、
  日志记录。
- `matrix` -- 行 x 列的网格, 每个格子都带一个值。用于权限矩阵、排班
  网格。
- `matrix-singletree` -- 每一行折叠成一棵树的矩阵 (少见)。

<!-- u bf57d7617b5a | 53 5.4 Strict resolution + disambiguation (v2.4) | heading -->
### 5.4 严格解析 + 消歧 (v2.4)

<!-- u 5ce8d66447ea | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
NAC3 v2.4 把 id、动词、限定词、标签的解析变得**严格**。那些把一次请求
解析到单个 DOM 元素的动词 -- `click_by_verb`、`tab` (单参数形式) 和
`tab_by_label` -- 不再猜了。当一次请求解析到零个候选或多于一个候选时,
运行时会抛出一个带着候选清单的 `NacError`, 并发出一个
`nac:disambiguation_requested` 事件, 而不是默默派发给第一个大致相似
的那个。

<!-- u 1360c72f2adf | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
这就是**零静默损害**这条不变式。它为辅助软件和代理调用方而存在: 在
那里, 默默派发到错误的元素又没有恢复的路径, 是一个安全层面的阻塞项。
2.4 之前那种宽松的行为 -- 一个按子串 `indexOf` 的兜底, 会解析到第一个
大致相似的那个 -- 已被移除。

<!-- u 61c212ab5c75 | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
> 向后兼容: v2.4 是一次*契约行为*的变更。本来就传入无歧义参数的代码
> 路径照旧工作。依赖宽松的 `indexOf` 兜底来解析到第一个大致相似者的
> 代码路径, 现在会抛出异常 -- 这是设计使然。

<!-- u 9ded25436c09 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | heading -->
#### 5.4.1 限定词的严格匹配 (`click_by_verb`)

<!-- u 03e301b58109 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`click_by_verb(plugin, verb, opts?)` 在共享
`data-nac-action="<verb>"` 的 DOM 节点之间挑选。当提供了
`opts.qualifier` (一个字符串) 时, 一个元素**只有**在它的
`data-nac-id` 满足下面条件时才算匹配:

<!-- u 3c202d4daa0e | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
也就是: id 完全相等, 或者是分隔符 `__` 之后锚定的后缀。**没有按子串的
兜底。**一个只是某个 id 的子串的限定词 (既不相等, 也不是锚定的
`__suffix`) 不算匹配。

<!-- u a814e14491fc | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
- 0 个匹配 -> 抛出 `NacError('no_matching_instance', ...)`。
- 恰好 1 个匹配 -> 解析并点击。
- 多于 1 个匹配 -> 抛出 `NacError('ambiguous_qualifier', ...)`。

<!-- u 4218e75d95da | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`opts.qualifier_ordinal` (一个数) 跳过限定词匹配, 在共享该动词的所有
DOM 元素之间按位置挑选。

<!-- u d62dc6b56ca3 | 55 5.4.2 Strict id resolution (`tab`) | heading -->
#### 5.4.2 id 的严格解析 (`tab`)

<!-- u 1a464a4756f3 | 55 5.4.2 Strict id resolution (`tab`) | prose -->
`tab(plugin, id)` 的单参数形式: DOM 中 `data-nac-id` 的完全匹配胜出。
否则运行时会去找 id 以 `id + "__"` 开头的实例:

<!-- u 2cae0a8b088f | 55 5.4.2 Strict id resolution (`tab`) | prose -->
- 0 个受限定的实例且没有完全匹配的 id -> `no_matching_instance`。
- 恰好 1 个 -> 解析成功。
- 多于 1 个 -> `ambiguous_tab` (请传入完整的受限定 id)。

<!-- u 9dd62e535c05 | 56 5.4.3 Strict label resolution (`tab_by_label`) | heading -->
#### 5.4.3 标签的严格解析 (`tab_by_label`)

<!-- u 6bd19a3dd928 | 56 5.4.3 Strict label resolution (`tab_by_label`) | prose -->
`tab_by_label(plugin, label)` 把一个人类可读的标签解析到一个选项卡,
依次尝试: 与清单标签的完全匹配、清单里的模糊 / 子串匹配、与 DOM 文本的
完全匹配、与 DOM 文本的模糊匹配。若任一层得到多于一个匹配, 它会抛出
`NacError('ambiguous_label', ...)`; 若没有任何一层匹配, 它会抛出
`NacError('not_found', ...)`。所发出事件的 `reason` 字段会记下是哪一层
出现了歧义 (`ambiguous_label_exact`、`ambiguous_label_fuzzy`、
`ambiguous_label_exact_dom`、`ambiguous_label_fuzzy_dom`, 或
`no_matching_label`)。

<!-- u 4da1ef43f342 | 57 5.4.4 Error codes | heading -->
#### 5.4.4 错误码

<!-- u b30b09fb4fb9 | 57 5.4.4 Error codes | prose -->
| `err.code` | 由谁抛出 | 含义 |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (限定词)、`tab` | 没有元素匹配该限定词 / id |
| `ambiguous_qualifier`  | `click_by_verb` | 多于 1 个元素匹配该限定词 |
| `ambiguous_tab`        | `tab`           | 多于 1 个受限定的 `id__` 实例匹配 |
| `ambiguous_label`      | `tab_by_label`  | 多于 1 个选项卡匹配该标签 (任一层) |
| `not_found`            | `tab_by_label`  | 没有任何选项卡匹配该标签 |

<!-- u 2eacef367ba7 | 58 5.4.5 The `err.candidates` shape | heading -->
#### 5.4.5 `err.candidates` 的形状

<!-- u d9e50d2513fb | 58 5.4.5 The `err.candidates` shape | prose -->
每个消歧错误都带着一个 `candidates` 数组。每个候选恰好是:

<!-- u bc9f0faf0ccb | 58 5.4.5 The `err.candidates` shape | prose -->
`nac_id` 是该元素的 `data-nac-id`。`label` 的解析顺序是: 优先
`aria-label`, 然后是修剪过的 `textContent` (截到 120 个字符), 最后退回
到 `data-nac-id`。这份清单是对照 DOM 校验过的 -- 它列出的是调用方可以
从中挑选的真实元素。`NacError` 把 `candidates` 合并到抛出的 `Error`
上, 于是 `err.code`、`err.message` 和 `err.candidates` 三者都有值。

<!-- u 652f14fc6baa | 59 5.4.6 The `nac:disambiguation_requested` event | heading -->
#### 5.4.6 `nac:disambiguation_requested` 事件

<!-- u 595fd49c77a0 | 59 5.4.6 The `nac:disambiguation_requested` event | prose -->
每当一次严格解析的调用失败 (没有匹配, 或者匹配太多), 运行时都会在
抛出异常*之外*, 向 `document` 派发一个
`nac:disambiguation_requested` 的 `CustomEvent`。这次发出是尽力而为的:
若派发失败, 运行时照样抛出。

<!-- u e258631d1e18 | 60 5.4.7 How a caller disambiguates | heading -->
#### 5.4.7 调用方如何消歧

<!-- u 4277d2b1e5ff | 60 5.4.7 How a caller disambiguates | prose -->
拿到候选清单 (来自 `err.candidates` 或 `event.detail.candidates`) 之后,
调用方挑一个, 并用下面任一方式重新派发:

<!-- u 874e8bd6dc4a | 60 5.4.7 How a caller disambiguates | prose -->
1. **完整的 `nac_id`** -- `NAC.click(candidate.nac_id)`。这是规范的
   恢复路径: 候选本身已经带着那个精确的 id。
2. **锚定的 `__suffix`** -- 把该实例精确的后缀作为限定词传给
   `click_by_verb`。
3. **`opts.qualifier_ordinal`** -- 在共享该动词的元素之间按位置选择
   (按 DOM 顺序)。

<!-- u 830efd33c855 | 60 5.4.7 How a caller disambiguates | prose -->
完整走通的参考是 `example-v24-disambiguation.php`; 这个契约由
`runtime/test/stage2-disambiguation.mjs` 和
`runtime/test/stage7-strict-resolution.mjs` 覆盖。

<!-- u 9a85added5a4 | 61 6. Events | heading -->
## 6. 事件

<!-- u 3a66eff18a73 | 61 6. Events | prose -->
每个动作都会发出一个确定的完成事件。运行时的 `NAC.click()` 会等候这个
事件, 并在它发出时解决。

<!-- u 97fd131e3759 | 61 6. Events | prose -->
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
`menu-item` 这一行是 v2.10 的，它用 `action` 契约来应答，理由跟
`button` 一样：一个菜单条目是一个动作的触发器，所以它用来确认的那些
事件，正是早已存在、早已被发出的那些。

<!-- u 4687546eac51 | 61 6. Events | prose -->
上面的 `tab` 一行在 v2.8 获得了它的失败事件：
`nac:tab:activation_failed` 自 v2.2 起就存在于运行时，却不在这张表里，
于是对一个激活被拒绝的标签页调用 `NAC.click()`，会耗尽整个等待时间，而
不是立即拒绝。

<!-- u 5b70f1f9dbaf | 61 6. Events | prose -->
**没有自己的完成事件的五十三个角色。** 之所以列出来，是因为这种缺失
属于契约的一部分，而不是疏忽：`plugin`、`section`、`region`、
`navigation`、`data-table`、`confirm-dialog`、`draggable`、
`drop-target`、`map`、`chart`、`chart-point`、`calendar`、`tree`、
`tree-children`、`timeline`、`timeline-item`、`carousel`、`status`、
`log`、`toast-region`、`feedback`、`modal`、`drawer`、`bottom-sheet`、
`tablist`、`tabpanel`、`stepper`、`accordion-section`、`breadcrumb`、
`pagination-control`、`avatar`、`presence-indicator`、`skeleton`、
`empty-state`、`list`、`row`、`menu`、`label`、`value`、`paragraph`
`canvas`、`heading`、`list-item`、`code`、`code-inline`、`note`、
`cell`、`column-header`、`form`、`badge`、`tooltip`、`progress`
和 `image`。

<!-- u 8f6ab6813084 | 61 6. Events | prose -->
其中四个是结构性宿主，两个由 `NAC.drag_drop()` 而不是点击来驱动，其余
的是只读的，或者是由其控件承载事件的容器。`NAC.click()` 对它们的处理没有
改变：它会点击，并且仍然监听 `action` 族，因为宿主完全可以让一个区域变成
可点击并发出 `nac:action:succeeded`。v2.7 改变的是，超时会说出发生的是
两者中的哪一种，而不是责怪部件；v2.8 改变的是，上面这份名单完整了 --
在此之前，对 v2.8 加入这份名单的那三十三个角色中任何一个的点击，都会落到
`action` 族，与一个谁都没想过的角色无从区分。

<!-- u 9ad754878dd9 | 61 6. Events | prose -->
**v2.10** 改变的是：这种缺失不再是一条死路。上面的角色里有五个在任何
真实应用里都是可点击的 -- `row`、`list-item`、`menu`、`chart-point`、
`timeline-item` -- 而直到 v2.9，点击其中之一的代理要先付掉整个超时，才会
被（正确地）告知这个协议没有对应的事件。宿主知道自己的小部件发出哪个
事件，所以现在它可以说出来：`NAC.declare_completion_event(role, events)`，
1.4.1 节。改为在**这里**声明一个事件会更糟 -- 本文档点了名而没有任何
运行时发出的事件，正是一次合规运行必须拒绝的东西。名单里的角色有七个是
v2.10 新增并且只读的（`cell`、`column-header`、`form`、`badge`、
`tooltip`、`progress`、`image`）；那个版本的第八个角色 `menu-item`
在上面的族表里，因为它是被操作的。

<!-- u d6c1e7b3214b | 62 6.1 Event detail shape | heading -->
### 6.1 事件 detail 的形状

<!-- u 963657156129 | 62 6.1 Event detail shape | prose -->
每个事件的 detail 都带着规范的 id 字段, 再加上 `plugin`:

<!-- u 1c1a163a8447 | 63 6.2 Emitting from a host handler | heading -->
### 6.2 从宿主的处理函数里发出

<!-- u e16fdbe62bd6 | 63 6.2 Emitting from a host handler | prose -->
点击处理函数必须在它的同步副作用之后, 发出对应的成功事件:

<!-- u 495a09517d94 | 63 6.2 Emitting from a host handler | prose -->
若这项工作是异步的, 请在解决之后发出。若这项工作失败, 请发出
`nac:action:failed`, 带上 `{detail: {plugin, action_id,
error: <message>}}`。

<!-- u 6edbabccfab8 | 63 6.2 Emitting from a host handler | prose -->
v2.2 的运行时将提供 `NAC.bindAction(el, handler, ctx)`, 它包住
`addEventListener` 并自动发出。

<!-- u 7160fc51611b | 64 6.3 Why not use the click event itself? | heading -->
### 6.3 为什么不直接用点击事件本身?

<!-- u 1baa670f9949 | 64 6.3 Why not use the click event itself? | prose -->
DOM 的 `click` 事件在处理函数运行之前就发出了。NAC3 的契约需要知道的是
**副作用何时完成**, 而不是点击何时开始。因此才有这一族独立的事件。

<!-- u 28fa675f88b7 | 65 6.4 The complete event vocabulary (v2.8) | heading -->
### 6.4 完整的事件词汇（v2.8）

<!-- u ec9318016d0c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
到 v2.7 为止，本文档为 **16** 个事件命名，而参考运行时发出 **121** 个。
另外那 105 个是系统产生的信号，任何消费者都无法通过阅读规范得知 --
只能通过阅读实现，而那恰恰是协议存在以使之变得不必要的唯一一件事。

<!-- u 8dd88b44663e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
下面的表格就是全部词汇。它们与第 1 节具有同样意义上的规范性：参考运行时
发出而本节未命名的事件是一个缺陷，当这种情况发生时
`scripts/check-event-vocabulary.mjs` 会拒绝构建 -- 两个方向都拒绝，因此
已从代码中撤下的名称也不能留在这里继续被声明。

<!-- u 9540dcd16d67 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
三条约定，因为反复出现所以只说一次：

<!-- u a0c17a3b6c6a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
- **完成不是状态。** `nac:carousel:advanced` 说一个动词结束了；
  `nac:carousel:slide_changed` 说视图动了，而在自动播放运行时它会自己
  触发。只有前者是智能体可以等待的东西。
- **有四对是重复的，而且是有意保留的。** 下面每一对都把一种拼写标为
  **正规**，并让另一种继续发出，因为两者都已发布，而监听器可能绑在任何
  一种上。第 12 节的承诺 2 就是不删除它们的理由。
- **两段式的名称不属于任何族。** 它谈的是运行时或页面而不是某个元素，
  所以它没有可归属的族。

<!-- u 98043a420ee9 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`action` -- 默认契约**

<!-- u f5d9948c5ce3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
每一个 `action` 和每一个 `button` 都以这个族回应。`requested` 与 `dispatching` 是调用离开的两半；`succeeded` 与 `failed` 是效果落地。发出 `nac:action:confirmed` 的宿主已解决了一道确认门（5.1.4 节）。

<!-- u a643539c348d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:action:requested` | 请求了一个动词。在任何效果之前发出；宿主就是在这里校验载荷。 |
| `nac:action:dispatching` | 请求通过了校验，正在前往宿主的处理器。 |
| `nac:action:succeeded` | 效果发生了。`action` 与 `button` 的完成事件。 |
| `nac:action:failed` | 效果没有发生。带有原因。 |
| `nac:action:confirmed` | 一个动作之前的确认门被肯定地解决了。 |

<!-- u eec05ae7e5b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`command` -- 运行时自己拒绝的事**

<!-- u b09d48d83b89 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
这些不来自部件：运行时就自己的动词发出它们，这样一次沉默的失手可以被听到，而不是只能被抛出（v1.8）。

<!-- u c9343a846923 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:command_pending` | 一个动词被接受，还没有解决。 |
| `nac:command_done` | 一个动词解决了。 |
| `nac:command_failed` | 一个动词在到达目标之后失败了。 |
| `nac:command_rejected` | 一个动词在到达目标之前被拒绝（未找到、被隐藏、被禁用、有门）。 |
| `nac:command:failed` | `nac:command_failed` 的三段式拼写，自 v1.8 起与它一同发出，供按族过滤的监听器使用。 |
| `nac:command:rejected` | `nac:command_rejected` 的三段式拼写。 |

<!-- u 2bd4ba2b70c3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`field` 与值控件**

<!-- u 55bb0f4b3111 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
无论是什么控件，值的改变只用一个事件。`slider` 有自己的，因为它的值是连续的，宿主可能会把多次变化合并。

<!-- u 6e72b83701cd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:field:changed` | 一个 `field`、`option`、`combobox` 或 `listbox` 的值改变了。 |
| `nac:slider:value_changed` | 一个 `slider` 的值改变了。 |
| `nac:tags:added` | 一个多值字段中添加了一个标签。 |
| `nac:tags:removed` | 一个多值字段中移除了一个标签。 |

<!-- u fed6f3bf105a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`richtext` -- 不改变值的编辑**

<!-- u 789a25253586 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
排版不是打字：文档改变的是形态，不是内容。`format_applied` 是对一个 `richtext` 的点击的正规完成；`formatted` 之所以保留，是因为它先发布，而监听器可能绑在它上面。

<!-- u fe4d3ced6936 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:richtext:format_applied` | 一次排版操作完成了。**正规。** |
| `nac:richtext:formatted` | `format_applied` 的废弃拼写，仍在发出。 |
| `nac:richtext:link_inserted` | 插入了一个链接。 |
| `nac:richtext:mention_picked` | 从编辑器的选择器中选了一个提及。这是在打字过程中发生的选项解析（5.1.3 节）。 |

<!-- u c934896bcd72 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tab`、`step`、`accordion` 与 `section` -- 渐进披露**

<!-- u 16eb7ed9b1fd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
这三个族的控件此前已被声明，而内容直到 v2.8 才被声明。`section:reached` 是唯一一个在没有人操作任何东西时也会触发的：它意味着一次滚动把一个地标带进了视野。

<!-- u 6a39462f52af | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:tab:activated` | 一个标签页被激活了。`tab` 的完成事件。 |
| `nac:tab:changed` | 一个 `tablist` 的活动标签页变了，包括宿主自己改变它的情况。 |
| `nac:tab:activation_failed` | 一个标签页拒绝了激活。`tab` 的失败事件。 |
| `nac:step:advanced` | 一个向导前进了。 |
| `nac:step:back` | 一个向导后退了。 |
| `nac:step:completed` | 一个 `stepper` 的最后一步完成了。 |
| `nac:accordion:expanded` | 一个 `accordion-section` 打开了。 |
| `nac:accordion:collapsed` | 一个 `accordion-section` 关闭了。 |
| `nac:section:expanded` | 一个可折叠的 `section` 打开了。 |
| `nac:section:collapsed` | 一个可折叠的 `section` 关闭了。 |
| `nac:section:reached` | 一个 `section` 进入了视野。这是状态，不是完成：没有人要求过它。 |

<!-- u 2f670fecb192 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`table` 与 `dt` -- 数据表表面**

<!-- u 7a75131a81c0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:table:*` 是列头或分页器产生的三个完成。十一个 `nac:dt:*` 是 2.1 的可编辑表格表面，谈的是*模型*而不是一次点击：编辑单元格的智能体必须能分辨一次通过校验的编辑和一次已提交的编辑。

<!-- u ea215cc6f03d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:table:sort_changed` | 某列的排序变了。`sort-control` 的完成事件。 |
| `nac:table:filter_changed` | 某列的过滤变了。`filter-control` 的完成事件。 |
| `nac:table:page_changed` | 一个分页表格的页变了。`pagination-item` 的完成事件。 |
| `nac:dt:registered` | 一个数据表在运行时注册了。 |
| `nac:dt:unregistered` | 一个数据表被移除了。 |
| `nac:dt:cell_edited` | 一个单元格在编辑缓冲区里取了新值。尚未提交。 |
| `nac:dt:validation_failed` | 表格的校验器拒绝了一次编辑；缓冲区仍持有旧值。 |
| `nac:dt:committed` | 编辑缓冲区被写了下去。 |
| `nac:dt:discarded` | 编辑缓冲区未写入即被丢弃。 |
| `nac:dt:row_added` | 添加了一行。 |
| `nac:dt:row_removed` | 移除了一行。 |
| `nac:dt:selection_changed` | 选中的行变了。 |
| `nac:dt:aggregate_changed` | 一个表尾聚合值被重新计算。 |
| `nac:dt:matrix_cell_set` | 一个矩阵型表格的单元格取了一个值。 |

<!-- u 62142f707d31 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`map` -- 为一个内部没有 DOM 的表面准备的六个事件**

<!-- u 2d51fc9db1a2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`marker_selected` 是对一个 `map-marker` 的点击的正规完成；`marker_clicked` 之所以保留是因为它先发布。`moved` 和 `zoom_changed` 是状态，并且在没有人操作任何元素时就会到来，这正是智能体不得把对一张地图的两次读取当作可比较的原因（15.12 节）。

<!-- u 2a427fbf119e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:map:marker_selected` | 一个标记成为了选择。`map-marker` 的**正规**完成。 |
| `nac:map:marker_clicked` | `marker_selected` 的废弃拼写，仍在发出。 |
| `nac:map:layer_toggled` | 一个 `map-layer` 被打开或关闭。`map-layer` 的完成。 |
| `nac:map:focused` | 地图中心对准了被要求聚焦的东西。 |
| `nac:map:moved` | 视口移动了。状态。 |
| `nac:map:zoom_changed` | 缩放级别变了。状态。 |

<!-- u a6765a36ee18 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`chart` -- 读，而不是按**

<!-- u 25c64e6fac8d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:chart:series_toggled` | 一个 `chart-series` 被显示或隐藏。`chart-series` 的完成。 |
| `nac:chart:filtered` | 图表数据被过滤了。 |
| `nac:chart:data_loaded` | 新数据到了。在这个事件之前读到的每一个 `chart-point` 都已过期。 |

<!-- u 4212df6c4f1e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`calendar`**

<!-- u af0036f71488 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
与地图同样的形状：一对重复，加上一个谈整个视图而不是某个元素的事件。

<!-- u d88d48792350 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:calendar:event_selected` | 一个 `calendar-event` 成为了选择。`calendar-event` 的**正规**完成。 |
| `nac:calendar:event_clicked` | `event_selected` 的废弃拼写，仍在发出。 |
| `nac:calendar:date_selected` | 选中了一个日期。 |
| `nac:calendar:view_changed` | 日历换了视图（月 / 周 / 日）。这是 `calendar` 的状态，不是某个元素的。 |

<!-- u 914354a6f318 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tree`**

<!-- u f8ef65687534 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`invalidated` 是容易弄错的那一个：它是缓存失效，不是成功。把它读成完成的智能体，会以为某件从未开始的事情已经结束了。

<!-- u f29618dadfae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:tree:selected` | 一个 `tree-node` 成为了选择。`tree-node` 的完成。 |
| `nac:tree:expanded` | 一个节点打开了；它的 `tree-children` 现在可操作。 |
| `nac:tree:collapsed` | 一个节点关闭了；它的 `tree-children` 在 DOM 中且不可操作。 |
| `nac:tree:invalidated` | 树的缓存形态不再有效。**不是一次完成。** |

<!-- u 96ab1c312c1f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`timeline` -- 这两个事件让智能体不会把一页当作全部记录来报告**

<!-- u 727524d38e96 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:timeline:loaded` | 一条时间线的第一页到了。 |
| `nac:timeline:loaded_more` | 又到了一页。只要这个事件还可能触发，记录就是不完整的。 |

<!-- u 18e088ed7410 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`carousel` -- 协议唯一谈论时间的族**

<!-- u 870038005009 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`advanced` 与 `slide_changed` 不是同一个事件的两个名字，而这个区别正是这一对值得保留的原因：一个是*动词完成了*，另一个是*状态动了*，而自动播放运行时状态会自己动。

<!-- u 90c52ab3592c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:carousel:advanced` | 一个轮播因为被要求而前进了。动词完成了。 |
| `nac:carousel:slide_changed` | 可见的幻灯片变了，包括它自己变的情况。`carousel-slide` 的完成。 |
| `nac:carousel:autoplay_paused` | 自动播放停了。从这里起，对轮播的一次读取保持为真。 |
| `nac:carousel:autoplay_resumed` | 自动播放又开始了。从这里起，它不再保持为真。 |

<!-- u b6f044c715f2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`toast`、`banner` -- 智能体没有要求的东西**

<!-- u 95ad2eeff9b8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`shown` 是正规的出现；`fired` 之所以保留，是因为它先发布，而且是在调用的时刻而不是绘制的时刻发出。

<!-- u c388c1490f9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:toast:shown` | 一个 `toast` 出现了。**正规。** |
| `nac:toast:fired` | 请求了一个 toast。作为出现信号已废弃，仍在发出。 |
| `nac:toast:dismissed` | 一个 toast 离开了，因点击或因超时。`toast` 的完成。 |
| `nac:banner:dismissed` | 一个 `banner` 被关闭了。`banner` 的完成。 |

<!-- u f505a4f04265 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drawer`、`editor`、`plugin` -- 打开与关闭的容器**

<!-- u da58ee8846a6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:drawer:peek` 是协议拥有的唯一一个容器中间状态：既不是开也不是关。那个状态下什么可操作由宿主用 `undrivable_until`（19.1 节）声明。

<!-- u 7de51fb7e1d6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:drawer:opened` | 一个 `drawer` 打开了。 |
| `nac:drawer:closed` | 一个 `drawer` 关闭了。 |
| `nac:drawer:peek` | 一个 drawer 部分打开。 |
| `nac:editor:opened` | 5.1.3 节的字段编辑器打开了。 |
| `nac:editor:closed` | 字段编辑器关闭了。 |
| `nac:plugin:opened` | 一个插件表面打开了。 |
| `nac:plugin:closed` | 一个插件表面关闭了。 |
| `nac:plugin:minimized` | 一个插件表面被最小化。 |
| `nac:plugin:maximized` | 一个插件表面被最大化。 |
| `nac:plugin:restored` | 一个插件表面回到了之前的尺寸。 |
| `nac:plugin:reset` | 一个插件表面被恢复到初始状态。 |
| `nac:plugin:invalidated` | 一个插件表面宣布它缓存的描述已过期。 |
| `nac:plugin:invoked` | 在一个已注册插件上调用了 15 节的某个原语。 |
| `nac:plugin:read` | 15 节的一次 `read` 解决了。 |
| `nac:plugin:event` | 15 节的一次 `subscribe` 送达了一个事件。 |

<!-- u a554b22888ee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
最后三个是在发出时拼接出来的（`'nac:plugin:' + kind`），不是作为字面量
写出来的，所以扫描运行时的字符串常量看不到它们。本节有九个名称是这样的
-- 这三个，加上 `nac:authority:*` 族和 `nac:action:confirmed`。
`scripts/check-event-vocabulary.mjs` 并不携带它们的清单：它从拼接这些名称
的三个发出器被调用的位置读取各个变体，于是一个新的名称无法靠"动态"逃过
一道机械的锁。

<!-- u a08c1b7a1c38 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`confirm` -- 破坏性操作之前的门**

<!-- u 5b4d3bb9006b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:confirm:requested` | 请求了一次确认；现在 `confirm-dialog` 就是表面。 |
| `nac:confirm:confirmed` | 走了肯定的分支。 |
| `nac:confirm:cancelled` | 走了否定的分支。`confirm-button` 的失败事件。 |
| `nac:confirm:resolved` | 门关上了，无论走哪一支。`confirm-button` 的完成。 |
| `nac:action:confirm:requested` | 在一个有名字的动作之前打开了一道确认门（v1.9 的族，四段）。 |
| `nac:action:confirm:granted` | 门被许可了。 |
| `nac:action:confirm:denied` | 门被拒绝了。 |

<!-- u 660f08bf48ae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drag` -- `NAC.drag_drop()` 的四个事件**

<!-- u 18fad47cf9bc | 65 6.4 The complete event vocabulary (v2.8) | prose -->
这个动词自 1.6.2 起就有文档，而它的事件没有。四个都在谈同一个手势，只有最后两个是终结的。

<!-- u d2fac91e34be | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:drag:started` | 一个 `draggable` 被拿起了。 |
| `nac:drag:over` | 指针位于一个会接受这次放下的 `drop-target` 之上。 |
| `nac:drag:dropped` | 放下发生了。终结。 |
| `nac:drag:cancelled` | 手势在没有放下的情况下结束了。终结。 |

<!-- u bd99c941e354 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`list` -- `NAC.reorder()` 的事件**

<!-- u dd7a141639d1 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:list:reordered` | 一个 `list` 取了新的顺序。它带的是真正被应用的下标，而那不一定是被请求的那个（5.1 节）。 |

<!-- u 71c592c19a9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**导航与焦点**

<!-- u a145550e3a3f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:breadcrumb:navigated` | 跟随了一个 `breadcrumb-item`。`breadcrumb-item` 的完成。 |
| `nac:focus:moved` | 运行时移动了焦点（17 节）。 |
| `nac:state:changed` | 一个可寻址元素上的 `data-nac-state` 值变了。 |
| `nac:mode:requested` | 请求了一次由宿主定义的模式变更。 |
| `nac:authority:requested` | 请求了一步更高权限（5.1.7 节）。 |
| `nac:authority:granted` | 范围被许可了。被许可的 `high` 满足 `medium` 和 `low`；被许可的 `low` 不满足更高的两个中的任何一个。 |
| `nac:authority:denied` | 范围被拒绝了。 |
| `nac:authority:revoked` | 先前许可的一个范围被收回了。幂等：撤销从未许可过的东西不会发出任何事件。 |
| `nac:authority:expired` | 一个被许可的范围到达了它的时限。这一个在没有人做任何事的情况下到来，所以缓存了某项能力的智能体必须监听它。 |

<!-- u 695a818312d8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**运行时自身的生命周期**

<!-- u f1475a0bf694 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
两段式的名称，而且是有意的：它们不谈任何元素，所以没有可以放进去的族。

<!-- u 4160e0283fee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:installed` | 运行时在页面上装好了。 |
| `nac:v2_installed` | v2 扩展模块装好了。 |
| `nac:registered` | 注册了一个清单。 |
| `nac:locale_changed` | 活动语言变了（4.3 节）。 |
| `nac:role_registered` | 宿主用 `NAC.register_role()` 声明了一个页面范围的角色（1.4 节）。从这个事件起，该角色可解析。 |
| `nac:completion_event_declared` | 宿主用 `NAC.declare_completion_event()` 声明了：对于一个没有完成事件的规范角色，哪个事件算作确认（1.4.1 节）。从这个事件起，对该角色的 `click()` 会等待所声明的事件。 |
| `nac:source_changed` | 合成动作的来源变了（15.7 节）。 |
| `nac:fatal` | 运行时到达了一个它不会继续下去的状态。 |

<!-- u db0f499ca481 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**解析警告 -- 协议揭发页面**

<!-- u 7b7e083164f8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
这些应当与一次合规运行并排着读：每一个都是运行时在说它本来能回答，而这个回答依赖于页面应该修正的某件事。

<!-- u 5522a8d4e140 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:duplicate_warn` | 两个元素带着相同的 `data-nac-id`；使用了文档顺序中的第一个。 |
| `nac:depth_warn` | 解析穿过的嵌套层数超过了协议的预期。 |
| `nac:disambiguation_requested` | 一个名称匹配到多于一个元素，运行时拒绝替人选择（5.4 节）。 |
| `nac:autoregister_orphan_warn` | 一个元素自动注册了，因为没有清单声明拥有它。 |
| `nac:adopt_failed` | 一个元素无法被纳入某个清单。 |
| `nac:autoregister_role_underivable` | 无法为某个元素推导出已声明的角色，因此没有写入任何角色（1 节）。 |
| `nac:i18n_skipped` | 一个标签没有被翻译，因为它的目录条目缺失（4.3 节）。 |
| `nac:virtual_resolver_slow` | 一个虚拟化表面的解析器用的时间超过了它的预算（15.12 节）。 |

<!-- u 5ae7feeef364 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Shadow DOM**

<!-- u eb81b979b6b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:shadow_blocked` | 解析在一个没有主动提供暴露的封闭 shadow 根处停下了（5.1.6 节）。 |
| `nac:shadow_depth_exceeded` | shadow 的嵌套超过了配置的上限。 |
| `nac:shadow_protocol_violation` | 一个 shadow 根暴露了协议不允许的东西。 |

<!-- u c2c2294dccbe | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**跨框架**

<!-- u c7872622fbe0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
七个事件回答同一个问题 -- 那个框架里的文档是否说这个协议，以及它的声明是否可信（7 节）。

<!-- u 1c49b1833dc8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| 事件 | 含义 |
|-------|---------------|
| `nac:iframe_describe_received` | 一个框架内的文档回应了一次描述请求。 |
| `nac:iframe_handshake_timeout` | 一个框架内的文档没有及时回应。 |
| `nac:iframe_version_mismatch` | 一个框架内的文档运行着不同版本的协议。 |
| `nac:iframe_untrusted` | 一条消息来自不在信任名单上的来源。 |
| `nac:iframe_signature_missing` | 在要求签名的地方，一个框架内的声明没有签名就到了。 |
| `nac:iframe_signature_invalid` | 一个框架内的声明带着通不过校验的签名到了。 |
| `nac:iframe_no_secret_at_nac3` | 由于没有注册任何密钥，签名无法被校验。 |

<!-- u 8c146906a8b5 | 66 7. Provenance | heading -->
## 7. 来源

<!-- u cda1f0fe1033 | 67 7.1 isTrusted | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 67 7.1 isTrusted | prose -->
对于由人发起的点击 (真实的鼠标、真实的按键、屏幕阅读器的激活),
`event.isTrusted` 是 `true`; 对于合成的点击 (`element.click()`、对手工
构造的 MouseEvent 调用 dispatchEvent、自动化), 它是 `false`。

<!-- u a62b76a788d4 | 67 7.1 isTrusted | prose -->
NAC3 必须通过成功事件里的 `event.detail.is_trusted` 把它暴露出来。
执行对安全敏感动作的宿主 (付款、删除) 可以要求
`is_trusted === true` 并拒绝合成的点击。参考演示
`example-v20-full.php` 里有一对按钮
(`v20_panel.istrusted_real` 和 `v20_panel.istrusted_fake`) 演示了这个
区别。

<!-- u 99edfdf1816d | 68 7.2 HMAC-signed manifests | heading -->
### 7.2 用 HMAC 签名的清单

<!-- u eaddcc19c68b | 68 7.2 HMAC-signed manifests | prose -->
清单可以带一个 `provenance` 块:

<!-- u a1e273bf09d9 | 68 7.2 HMAC-signed manifests | prose -->
运行时会在清单的稳定序列化结果上 (排除签名本身) 计算期望的 HMAC, 并
拒绝签名不符的清单。多租户部署用它来防止一个租户伪造另一个租户的
清单。

<!-- u 42eadfcaf1d4 | 69 7.3 Threat model | heading -->
### 7.3 威胁模型

<!-- u e7fda825444a | 69 7.3 Threat model | prose -->
完整的威胁模型见 `SECURITY.md`。简短版本:

<!-- u e1934c89ce6b | 69 7.3 Threat model | prose -->
- NAC3 不认证**用户**。那是你的认证层的工作。
- NAC3 认证**清单** (HMAC)。
- NAC3 区分真实点击与合成点击 (isTrusted), 这样宿主可以对敏感动词
  拒绝后者。
- NAC3 不防护以用户权限运行的恶意代理。这样的代理能做用户能做的一切。

<!-- u 4f92477e8bbc | 70 8. Conformance levels | heading -->
## 8. 合规级别

<!-- u f5b96249fe7b | 70 8. Conformance levels | prose -->
级别写作 **NAC3 Conformance Level 1**、**2** 或 **3**。级别的名称不是
协议的名称: 校验器、报告或合规声明必须用
`api/latest/levels.json` 中发布的标识符
`nac3-conformance-level-<1|2|3>` 来引用级别, 绝不用显示名称。8.1 节
记录了这些级别在 2.5.0 之前所用的名称。

<!-- u d73a01bfbec7 | 70 8. Conformance levels | prose -->
一个页面达到 **NAC3 Conformance Level 1**, 条件是:

<!-- u c1930925a457 | 70 8. Conformance levels | prose -->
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

<!-- u 8fea90259550 | 70 8. Conformance levels | prose -->
一个页面达到 **NAC3 Conformance Level 2**, 还要:

<!-- u 5e795ab46846 | 70 8. Conformance levels | prose -->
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

<!-- u f9a2abaf6fbe | 70 8. Conformance levels | prose -->
一个页面达到 **NAC3 Conformance Level 3**, 还要:

<!-- u 31ae71ba8c81 | 70 8. Conformance levels | prose -->
- 带有用 HMAC 签名的清单。
- 对安全敏感的动词区分 `isTrusted`。
- 通过 `NAC.validate_global({probe: true})`, 且发现项为零。

<!-- u c76a5cbd0d90 | 70 8. Conformance levels | prose -->
NPM 包的命令行 (`npx nac3 validate <url>`) 会报告一个页面所达到的最高
级别。(该包提供 `nac3` 和 `nac` 两个可执行名; 两者都指向同一个命令
行。)

<!-- u 45c18bc89776 | 71 8.1 Historical level names (v2.5) | heading -->
### 8.1 级别的历史名称 (v2.5)

<!-- u e497f12e1675 | 71 8.1 Historical level names (v2.5) | prose -->
在 2.5.0 之前, 这三个级别写作 `NAC-1`、`NAC-2` 和 `NAC-3`。那些名称
与协议名 `NAC3` 只差一个连字符, 于是"本页符合 NAC-3"无法与"本页实现了
NAC3"区分开来, 而被要求报告级别的代理, 也没有一个无歧义的字符串可报。

<!-- u 4da6a2838062 | 71 8.1 Historical level names (v2.5) | prose -->
旧名称作为历史别名仍然可读: `api/latest/levels.json` 把每一个都作为
`legacy_display_name` 发布在它原属的级别旁边, 这样 2.5.0 之前写的文档
仍然能对应到一个级别。它们**不具**规范性。新的文本、校验器的输出和
合规声明, 都使用级别编号或已发布的标识符。

<!-- u 25cf5f341851 | 72 9. Versioning | heading -->
## 9. 版本管理

<!-- u f434370102cd | 72 9. Versioning | prose -->
NAC3 遵循 semver:

<!-- u 21961e924493 | 72 9. Versioning | prose -->
- **主版本**跃进: 对公开 API 或传输格式的破坏性变更。采用方需要改
  代码。
- **次版本**跃进: 新功能, 向后兼容。旧代码继续工作。
- **补丁**跃进: 缺陷修复, 仅文档的变更。

<!-- u 354961fe88c7 | 72 9. Versioning | prose -->
弃用策略: 在版本 `X.Y.0` 中被标记为 `@deprecated` 的功能, 不会早于
`(X+1).0.0` 被移除。发布说明会明确记录每一次移除。

<!-- u 6040a078d2c9 | 72 9. Versioning | prose -->
NPM 包的版本映射规范的版本: `@nac3/runtime@X.Y.Z` 实现 NAC3 vX.Y,
其上再加 Z 个补丁修订。这个例子刻意用占位符写成: 在这句话里写一个具体
版本, 到下一个发布就过期了, 而本文档确实在该包早已前进之后, 还长期
带着 `2.1.3`。

<!-- u db4793e191d0 | 73 9.1 Prereleases and dist-tags | heading -->
### 9.1 预发布版与 dist-tag

<!-- u c525c183f446 | 73 9.1 Prereleases and dist-tags | prose -->
带预发布尾巴的版本 (`-alpha.N`、`-beta.N`、`-rc.N`) **不是**本规范的
一次发布。它存在的目的, 是让一项变更在被承诺之前先被演练。

<!-- u 06f01c7dd1c2 | 73 9.1 Prereleases and dist-tags | prose -->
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

<!-- u 5ff3ab15b820 | 73 9.1 Prereleases and dist-tags | prose -->
参考运行时的权威版本是 `js/nac.js` 里的常量 `NAC.version`, 并且它也
作为数据发布: `api/latest.json` 分别带着 `stable` 和 `prerelease` 两个
指针 (任一个都可以是 `null`), 而每个已发布的产物都带着自己的
`channel` 字段。需要稳定契约的消费方只读一个字段就能拒绝, 不必解析
任何版本字符串, 也不必相信任何标签。

<!-- u 5f55983494b3 | 74 10. Validators | heading -->
## 10. 校验器

<!-- u 2f3408ca1b03 | 75 10.1 Runtime: `NAC.validate_global()` | heading -->
### 10.1 运行时: `NAC.validate_global()`

<!-- u ace4de89e478 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
它遍历活的 DOM 以及已注册的清单, 返回一个**具名分组的对象**: 每个条件
一个分组, 每个分组都是一个发现项数组。自 2.5.0 起, 每个分组的每个
发现项都带着 `code` 和 `severity`, 于是 CI 的集成可以按编码拦截, 而
不必解析消息:

<!-- u b70bb1413747 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
这些代码、它们的严重程度以及对每一个该做什么,作为数据发布在
`api/latest/findings.json` 的 `global_buckets` 之下。发现代码在补丁版
本之间是稳定的;新代码只在次版本跃迁时出现,并且一个代码永远不会被
重用于另一种条件(第 12 节,承诺 4)。最后四个在 2.7.0 加入,只有在
请求校验器进行探查时才会报告。

<!-- u 192d0942f2ba | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**`gated` 不是一个发现桶。** 声明了什么能打开自己的元素,是在守约而
不是违约,因此 `gated` 被排除在 `ok`、`has_errors` 以及一致性等级 3
的“零发现”门槛(第 8 节)之外。之所以仍然报告它,是因为读取校验报告
的智能体,正是那个需要知道“眼前这个 id 得先打开一块面板”的人。

<!-- u ffa48b4fd1d1 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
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

<!-- u ab93934bfc7f | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**2.5.0 之前的版本不给这些分组附上任何编码**, 而本节描述的是一个扁平
的发现项数组 -- 参考运行时从未返回过那种形状 (审计 N-14、N-34)。

<!-- u 656369a32729 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**2.5.0 的行为变更 (审计 N-33)。** 在 2.5.0 之前, 这个校验器背后的
收集器只读清单的旧式分组 (`actions`、`fields`、`tabs`、`kpis`、
`charts`, 以 `nac_id` 为键), 从不读第 4 节那个规范形状
`elements: [{ id }]`。因此, 面对一份按文档方式写成的清单, 它报告
`total_ids: 0`, 把每个已声明的元素都列为孤儿, 根本无法报告重复、未挂载
的 id 或违反约定的情况, 却仍然回答 `ok: true`。自 2.5.0 起两种形状都
会读。曾用 `has_errors` 拦截 CI 的宿主, 在升级之后可能看到第一次失败:
那是一直都在那里的真实问题, 不是新规则。

<!-- u 8cb460800177 | 76 10.2 CLI: `npx nac3 validate <target>` | heading -->
### 10.2 命令行: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
它包住 `validate_global`, 再加上一次 HTML 与清单一致性的静态检查。
退出码:

<!-- u 54affecdb5b9 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
- `0` -- 没有严重度 >= 所配置阈值的发现项。
- `1` -- 有发现项。
- `2` -- 目标自身加载失败。

<!-- u 62c5dfe68407 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
在 CI 里很有用: `npx nac3 validate ./dist/index.html --severity=error`。
该包以两个可执行名 `nac3` 和 `nac` 暴露这个命令行; 用哪个取决于哪个
不与你 PATH 上的其他工具冲突。

<!-- u 01fa36c8d26c | 77 11. The system around NAC3 | heading -->
## 11. NAC3 周围的系统

<!-- u 7ad464281bfd | 77 11. The system around NAC3 | prose -->
NAC3 是一个契约层。要把一个符合 NAC3 的页面变成一个语音驱动的应用,
你还需要:

<!-- u 10116f319016 | 77 11. The system around NAC3 | prose -->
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

<!-- u 400f6554acb4 | 77 11. The system around NAC3 | prose -->
NAC3 只标准化第 2 步的输入 / 输出形状 (`NAC.describe()` 的快照 + 动作
的形状)。第 1、3、4 步在规范之外; 你可以随意组合。

<!-- u 8fdddb8efd47 | 78 11.1 A screenless assistant routes through the intermed | heading -->
### 11.1 没有屏幕的助手走中间人这条路 (v2.7)

<!-- u a1d3dbe29a30 | 78 11.1 A screenless assistant routes through the intermed | prose -->
没有屏幕的来访者 -- 一个网页上的语音应答系统, 一个嵌在设备里的助手,
一个没有打开任何页面的语音执行器 -- 用的是同样那四个部件。确切地只有
两件事变了, 而且两件都不是新的原语:

<!-- u 53c30ad543d7 | 78 11.1 A screenless assistant routes through the intermed | prose -->
1. **第 2 步的输入是清单。** 没有页面可拍照, 所以能力快照是
   `NAC.describePlugin(slug)` 加上用 `NAC.read` 读到的已声明状态 --
   而不是 `NAC.describe()`。15.11 的标签、提示、参数和单位, 正是让那份
   快照可以被说出来的东西, 它们就是为此存在的。
2. **分派器用 `NAC.call` / `read` / `subscribe`**, 换成页面则会用
   `click` / `fill` / `tab`。变的是动词, 契约没变。

<!-- u 039f62950e37 | 78 11.1 A screenless assistant routes through the intermed | prose -->
第 2 步的输出没变: 同样的结构化意图形状。第 1 步和第 4 步 -- 识别器
和合成器 -- 仍然在本规范之外, 本节也不把它们拉进来。

<!-- u 2c54f0c053b4 | 78 11.1 A screenless assistant routes through the intermed | prose -->
另一侧的应用必须处在无屏剖面 (第 19 节) 之中, 调用才可能被审计: 既没
有文档也没有事件接收口时, 没有人接收那条来源记录, 于是 19.4 选择拒绝,
而不是在无人见证的情况下动手。

<!-- u 6e0906f8770c | 78 11.1 A screenless assistant routes through the intermed | prose -->
参考: `demos/v27-headless-voice/voice-broker.mjs`, 它的文件头写明一次
真实部署会替换四个部件中的哪一个、保留哪一个。所有者的决定 D-26
(2026-11-25) 把这道门写了下来; 门本来就在, 只是没有文档。

<!-- u 9bd0d10006ac | 79 12. Stability guarantees | heading -->
## 12. 稳定性保证

<!-- u d448e3d3251d | 79 12. Stability guarantees | prose -->
本规范所承诺的:

<!-- u 299877632664 | 79 12. Stability guarantees | prose -->
1. 第 1 节那组规范角色不会缩减。次版本里可以添加新角色。
2. 第 6 节那族事件不会改名。次版本里可以添加新事件。
3. `NAC.click`、`NAC.fill` 等的动词, 在次版本里不会改变形状。`opts`
   里可以出现新的可选字段。
4. `validate_global` 的发现项编码, 不会跨次版本被重新用于不同的条件。
   自 2.5.0 起, 这个校验器的每个分组都带一个编码, 并且全部连同严重度
   发布在 `api/latest/findings.json`: 比较两个已发布的版本, 被重用的
   编码不读任何源码就能看见。

<!-- u 7401ca7e951e | 79 12. Stability guarantees | prose -->
本规范**不**承诺的:

<!-- u 0f44826d96f1 | 79 12. Stability guarantees | prose -->
1. 错误消息的确切措辞 (那些是 i18n 目录里的字符串; 各语言版本可能
   变动)。
2. 查找元素所用的 DOM 策略 (今天是 `querySelector`; 以后可能改成更快
   的索引)。
3. 清单内部缓存的布局。请把清单当作: 宿主一侧只写, 代理一侧只读。

<!-- u a6934dd2b815 | 80 13. Open questions | heading -->
## 13. 未决的问题

<!-- u f9ce60b69c5c | 80 13. Open questions | prose -->
它们就在**这里**、在本节里被追踪。较早的一版把这里题为"未决的问题
(另行追踪)", 却从未说"另行"是在哪里; 当时没有别的登记册。一个得出
决定的问题会离开下面这张表, 进入它所影响的那一节。一个变成具体提案的
问题会获得一个 RFC, 而那些 RFC 索引在
[`rfcs/README.md`](rfcs/README.md), 流程在
[`CONTRIBUTING.md`](CONTRIBUTING.md)。

<!-- u dcb4765e57ff | 80 13. Open questions | prose -->
每一行都带着它最后一次被评估的版本, 这样读者就能把一个活着的问题与一个
被放弃的问题区分开来。**没有任何一行带着目标版本**: 一个带日期的承诺
过了它的日期, 比一个不带日期的更糟 -- 那正是第 5 节在
`payload_schema` 上犯过的错。

<!-- u 7ba7f85b6358 | 80 13. Open questions | prose -->
| 问题 | 状态 | 最后评估 | 现状如何 |
|----------|-------|---------------|-----------------|
| `data-nac-role="navigation"` 是否应该在某些情况下解析到选项卡? | **已决定: 不** | v2.5 | 在 2.2.0 决定, 此后一直强制: 带 `tab.` 前缀而角色为 `navigation` 的 id 会触发 `tab_id_manifest_role_drift`, 而在 `STRICT_VALIDATION` (自 2.3.0 起默认为 `true`) 之下 `NAC.register` 会抛出。`tab_by_label` 只从 `m.tabs[]` 和 `elements[role=='tab']` 解析选项卡。`navigation` 是一个地标区域, 绝不是可切换的面板。见第 1 节和第 10 节。 |
| `NAC.click()` 是否应该接受相对的 id (例如 `'./save'`)? | **未决, 未实现** | v2.5 | 解析器完全匹配 `data-nac-id` 并按插件限定范围: 当前活动的插件, 或 `opts.plugin` 指定的那个。那种限定已经覆盖了这个问题当初要解决的场景 (`NAC.click('save', {plugin:'invoice'})`), 所以对相对写法的压力很低, 也没有任何进行中的工作。要决定它, 就意味着给第 2 节加上一套路径文法 -- 而在那一节里, id 被明确声明为对运行时不透明。 |
| 清单是否应该支持跨插件的继承 / 扩展 (一份基础清单被某个租户扩展)? | **未决, 下一个主版本的候选** | v2.5 | 未实现。**不要与第 15 节混淆**, 那个"插件扩展契约"在 v2.5 已经发布, 是一套面向 backend 的路由机制 (`registerPlugin` / `call` / `read` / `subscribe`), 不是清单的继承。这里的问题是一份清单派生自另一份, 它触及第 2 节关于 id 唯一性的规则, 这也是它被留到主版本的原因。 |
| `payload_schema` 的强制是否应当被形式化并开启? | **已决定:不 —— 它保持为信息性** | v2.7.0 | 在 2.7.0 决定(D-15),此前它开放且无日期地过了三个版本。按分量排列的三条理由。(1) 代理无法把会校验的宿主和不会校验的宿主区分开,因此一个只有「某些」运行时会强制的模式,比谁都不强制的模式更糟:两种情况下代理都必须在发送前自行校验,而这正是第 5 节已经告诉它的。(2) 开启强制会让每一个已经在现场的清单在升级时都成为被拒绝的候选:这个字段自 2.3 起一直被接受却从未被检查过,所以谁的模式都不必是对的。(3) 语法之所以是一个 JSON-Schema 形状的子集,正是为了让运行时不必自带一个校验器;把它形式化就毁掉了这一点。想校验负载的宿主在自己的 `nac:action:requested` 监听器里做,那里还有模式所没有的应用上下文。 |
| `validate_global()` 的发现项是否应该带上已发布目录里的编码? | **已决定: 是, 在 2.5.0 发布** | v2.5 | 每个分组的每一项都带着 `code` + `severity`, 于是第 12 节的承诺 4 现在覆盖的是一个真实的集合, 而不是一个空集。这五个编码发布在 `api/latest/findings.json` 的 `global_buckets` 之下, 而生成器是从一个会触发每个分组的测试样例里**读出**它们的, 不是手写: 上一版给一个自 2.5.0 起就带编码的分组写了 `code: null`, 并把两种说法发布在同一个文件里。构造那个样例也正是发现审计 N-33 的过程: 那个校验器看不见一份按规范形状写成的清单。见 10.1。 |

<!-- u 1ba12333695c | 81 13.5 Governance | heading -->
## 13.5 治理

<!-- u 091136995f4a | 81 13.5 Governance | prose -->
NAC3 目前由 Yujin 看护。规范、文档和参考运行时全部以 Apache-2.0
发布。(在 2.5 之前双仓库的时期, 运行时被标为 MIT; 在 2026-05-23 的
整合中, 它在 NAC3 的所有产物上被统一为 Apache-2.0。见 `LICENSE` 和
`runtime/LICENSE`。) Yujin 承诺: 当采用程度足以证明需要中立治理时,
就把 NAC3 移交给一个中立的基金会 (W3C 社区组、Linux Foundation, 或
同等的行业机构)。在那之前, 规范的变更遵循 `CONTRIBUTING.md` 中记录的
RFC 流程, 任何影响公开 API 或传输格式的变更, 都有至少 14 天的公开评论
期。

<!-- u fd9fc738b52c | 81 13.5 Governance | prose -->
给采用方: 统一的 Apache-2.0 许可保证, 无论 Yujin 的公司状态如何变化,
规范与运行时都能存续。你可以分叉其中任何一个、运行其中任何一个、发布
其中任何一个, 今天可以, 我们不在之后也可以。本文档记录下这个承诺, 是
为了让通往这种存续的路径是明示的, 而不是默认的。

<!-- u 4d62e1227df1 | 82 14. Reference implementation | heading -->
## 14. 参考实现

<!-- u 52d4fad55b7e | 82 14. Reference implementation | prose -->
规范的实现就是作为 NPM 包 `@nac3/runtime` 分发的参考运行时。版本的
规范来源是运行时自己的常量 `NAC.version`, 它作为数据发布在
`api/latest.json` (见 9.1 节)。本节刻意不再重述一个版本号: 它曾在该包
早已前进之后还带着 `2.5.0-alpha.5`, 那与从第 5 节和第 9 节移除的过时
例子属于同一类缺陷。它提供:

<!-- u 65f8174ff33b | 82 14. Reference implementation | prose -->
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

<!-- u 3267a25cd9bb | 82 14. Reference implementation | prose -->
该包还以可执行名 `nac3` 和 `nac` 暴露一个命令行 (`dist/cli.js`,
10.2 节)。

<!-- u ada8333c036b | 82 14. Reference implementation | prose -->
欢迎其他实现 (原生自动化执行器用 Python、嵌入式代理用 Rust 等)。权威是
规范, 不是这份 JS 代码。

<!-- u 7f5696ea67d1 | 83 15. Plugin extension contract -- canvas + API surfaces  | heading -->
## 15. 插件扩展契约 -- canvas 与 API 表面 (v2.5, 在 v2.6 与 v2.7 中扩展)

<!-- u 7d116da9b14a | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
第 1-14 节假定与代理有关的表面就是 **DOM**。每个可寻址的元素都有一个
`data-nac-id` 属性, 每个动词都通过 `el.click()` 触发, 每次状态读取都来自
`el.getAttribute(...)`。对于外壳和内容都活在 DOM 节点里的应用, 这是
成立的。

<!-- u 0551bce3d392 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
对于表面的一部分是 **canvas** 的应用, 它不成立 (LibreOffice /
Collabora Online、Figma、Excalidraw、Miro, 以及任何自制的 WebGL
编辑器)。外壳也许仍然是 DOM (工具栏、对话框), 但命令往往需要流经应用
自己的公开 API (postMessage、插件 SDK、脚本桥), 而状态也许根本无法从
DOM 读到。

<!-- u 72264fb0f469 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
v2.5 增加了一小组原语, 让一个 NAC3 插件能够声明它自己通往这类表面的
路由契约。运行时对任何具体应用都保持无知 -- 它学会与某个应用对话的
唯一途径, 就是读那个插件的清单。

<!-- u a0c38306ba57 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
v2.6 没有增加任何到达应用的新途径: 15.4 的后端已经覆盖了现存的那些。
它增加的, 是让一个插件活在自己的仓库里所缺的另一半 -- 一个代理如何
找到自己没有注册过的插件 (15.10), 以及如何理解它的动词接受什么
(15.11), 一个不是 postMessage 的真实事件源 (`emitter-listen`, 15.4),
`sdk-call` 原本缺少的两处触及 (一个不在 `window` 上的 API 对象, 以及
位置参数), 一条针对无可观察之物的观察者的失败即关闭规则, 还有为插件
自身的错误声明的代码空间 (15.9)。针对 v2.5 写成的清单不需要任何改动。

<!-- u eb9b5da3f8a1 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
v2.7 同样不增加任何原语, 也不增加任何清单字段。它增加的是 15.12: 哪种表面
从三道门中的哪一道进来, 以及为什么 -- 这样, 带着虚拟滚动表格、地图、播放器、
嵌入 PDF 或 3D 场景前来的采用者, 就能看到自己的案例被点名, 而不必从沉默里
去推断。v2.5 或 v2.6 清单的行为没有任何改变。

<!-- u 6d9a90384f28 | 84 15.1 Why a new primitive set | heading -->
### 15.1 为什么需要一组新的原语

<!-- u a7e9cf90c978 | 84 15.1 Why a new primitive set | prose -->
只认识 DOM 的 `NAC.click(id)` 做不到:

<!-- u 38b34f7795c3 | 84 15.1 Why a new primitive set | prose -->
- 向一个被沙箱化的 Collabora iframe 发送 `Send_UNO_Command` 的
  postMessage。
- 在 Figma 的插件沙箱里调用
  `figma.currentPage.selection = [...]`。
- 对一个 React 的 ref 调用 `excalidrawAPI.setElements(...)`。
- 读出当前 Collabora 的选区上粗体是否处于启用状态 (工具栏会反映它;
  canvas 把它藏起来)。

<!-- u 7495e48dfe8c | 84 15.1 Why a new primitive set | prose -->
解决办法**不是**给 `NAC.click` 加上探测 backend 的启发式规则。解决办法
是增加一个显式的、与具体应用无关的动词, 它接受一个插件 slug 和一个
动词路径, 并让插件的清单去声明那个动词如何被路由。

<!-- u d450f22a1934 | 85 15.2 The primitives | heading -->
### 15.2 原语

<!-- u 2eeaa810cab5 | 85 15.2 The primitives | prose -->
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

<!-- u 7772ddc10dc0 | 85 15.2 The primitives | prose -->
- `plugins()` 为每一个已注册的 v2.5 插件返回一个描述符, 按 slug 排序;
  `describePlugin(slug)` 返回其中一个。两者都是只读的: 描述符是一份
  副本, 因此调用方无法借由它触及活的注册表 (见 15.10 节)。
- `registerApiHandle(name, obj)` 以一个名字发布一个 API 对象, 清单可以
  用 `handle` 来引用它。对象本身从不进入清单 -- 清单始终是纯 JSON。

<!-- u 067147ad40b2 | 85 15.2 The primitives | prose -->
- `profile(slug)` 回答一个已注册的插件是否需要文档, 而且是从它的绑定
  量出来的, 不是从它声明的话里读出来的 (见 19.1 节)。
  `setEventSink(fn)` 装上那条唯一不属于 DOM 的通道, 于是在没有文档的
  地方 `nac:plugin:*` 这一族仍然活着; `provenanceStatus()` 报告哪些
  通道还活着, 并数出每一条两边都没到的记录 (见 19.4 节)。这四个都是
  同步的: 它们只读写本地状态, 不到达任何界面。

<!-- u 044a0193b3ae | 85 15.2 The primitives | prose -->
`call` 与 `read` 会触及一个表面，因此是异步的（返回 Promise）。
`subscribe` 是**同步的**：它校验插件、事件路径和后端，挂上监听器并
返回句柄，这些都在返回之前完成 -- 所以它用**抛出** `NacError` 来
报告失败，而不是用拒绝。`unsubscribe`、`plugins`、`describePlugin`
和句柄注册表只触及本地状态，因此也是同步的；`unsubscribe` 还是
幂等的。

<!-- u 252dad493731 | 85 15.2 The primitives | prose -->
`subscribe` 是同步的这件事值得明说，因为本文档直到 v2.7 都在说相反
的话，而三段之上的签名却声明了实情。相信那段散文的消费者会写
`await NAC.subscribe(...)` ---这碰巧能用，因为等待一个不是 Promise
的东西是免费的--- 然后再用 `.catch()` 去兜住它，而那不管用：异常未
被捕获地逃走，页面恰好失去了这个协议费心为它命名的那个错误。

<!-- u 3a61a03890f1 | 86 15.3 Plugin manifest shape | heading -->
### 15.3 插件清单的形状

<!-- u 5420f520d0d4 | 86 15.3 Plugin manifest shape | prose -->
清单是纯 JSON (没有 JS 回调)。Forge、Sumi 以及将来任何工具都把它们
作为数据生成; 运行时从一个固定的词汇表里解释 backend 的名字。

<!-- u c81d6471a0ab | 86 15.3 Plugin manifest shape | prose -->
动词和事件各有**恰好一个**绑定。状态有一个绑定的**有序数组**: 运行时
按顺序走这条链, 返回第一个成功解析的来源。

<!-- u 1d9c40764bd2 | 86 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) 同样是可选的, 而声明它是进入第 19 节那个剖面的唯一
途径 -- 它从不被推断。声明了, 每一个绑定都会在注册的时刻拿去对照剖面
检查 (19.1); 没有声明, 清单的行为和在 2.5 与 2.6 里完全一样。

<!-- u 7144328b4a20 | 86 15.3 Plugin manifest shape | prose -->
每一个标注为 `v2.6` 的字段都是可选的: 针对 v2.5 写成的清单无需改动
仍然有效。不可选的是声明时必须格式正确 -- 一个不是字符串的 `label`,
或者一个类型不在上述词汇表内的 `params` 条目, 会在注册时以 `invalid`
被拒绝 (见 15.11 节)。

<!-- u 673180462720 | 87 15.4 Backend vocabulary | heading -->
### 15.4 backend 的词汇表

<!-- u 0adb57d301bd | 87 15.4 Backend vocabulary | prose -->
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

<!-- u c1e508051c97 | 87 15.4 Backend vocabulary | prose -->
每个 backend 都必须由运行时实现为一个自成一体的派发器
(`dispatch(binding, args, context) -> Promise<value>`)。向本规范添加
一种新的 backend 需要跃进规范的版本; 忽略未知 backend 的运行时必须
拒绝声明了它们的清单 (不得默默跳过)。
`emitter-listen` 正是本文档为 2.6 而不是 2.5.3 的原因。

<!-- u 0c57ed7d9d5d | 87 15.4 Backend vocabulary | prose -->
**没有东西可观察的观察者的失败即关闭规则（v2.6）。**
`synthetic-mutation` 把每一条被观察的状态路径解析到它的主
`dom-mirror` 绑定所选择的那个 DOM 元素。当某个选择器匹配不到任何
元素时，`subscribe` **必须**以 `backend_target_missing` 拒绝
---通过抛出，因为它是同步的（15.2）--- 并指名那些没有解析成功的状态
路径和选择器。它**不得**返回句柄：一个什么都不观察的订阅会成功解析，
然后永远不触发，而这正是本协议存在以消除的那种无声损害 ---并且直到
2.5.2 参考运行时就是这么做的。

<!-- u dd34fa1bbdf2 | 87 15.4 Backend vocabulary | prose -->
如果一份清单所观察的节点合理地时有时无 -- 虚拟化表格的一行, 只有在被
滚动进视野时才存在 -- 那就声明 `root`: 一个比该节点活得更久的容器。
运行时于是以 `subtree: true` 观察这个容器, 并在每一次变动时重新解析
选择器, 因此在节点缺席时建立的订阅, 会在节点挂载时触发。出于同样的
理由, `root` 自身必须能够解析。当一个订阅以无物可读开始, 而被观察的
状态随后变得可读, 这一转变本身就是一次发出: 从未知到已知的这一步,
正是调用方在等待的变化。在被观察的状态不可读期间不会发出任何事件,
因此一份认为缺席本身有意义的清单, 会把缺席声明为数据 -- 一个
`present` 抽取器, 或者链中的一个后备绑定。

<!-- u 269f89fd3507 | 88 15.5 Extractor mini-DSL | heading -->
### 15.5 抽取用的迷你 DSL

<!-- u d4919abaffe4 | 88 15.5 Extractor mini-DSL | prose -->
状态的 backend 以及 `postmessage-listen` 这个事件 backend, 常常需要从
一个更大的对象里摘出一个字段。运行时自带一个极小的声明式 DSL, 好让
清单保持纯 JSON:

<!-- u edfb3ecdcba7 | 88 15.5 Extractor mini-DSL | prose -->
| 写法 | 含义 | 输入示例 -> 输出 |
|--------|---------|-------------------------|
| `field.path.to.value` | 沿点号路径遍历。 | `{a:{b:1}}` 配 `a.b` -> `1` |
| `attribute:NAME` | 仅 DOM: 读 `el.getAttribute(NAME)`。 | `<i data-x="hi">` 配 `attribute:data-x` -> `'hi'` |
| `text` | 仅 DOM: 读 `el.textContent`。 | `<span>hi</span>` 配 `text` -> `'hi'` |
| `classList.contains:CLASS` | 仅 DOM: `el.classList.contains(CLASS)` -> 布尔。 | `<button class="active">` 配 `classList.contains:active` -> `true` |
| `value` | 仅 DOM: 读 `el.value`。 | `<input value="x">` 配 `value` -> `'x'` |
| `present` | 仅 DOM: 若选择器解析到了一个元素则返回 `true`, 否则 `false`。 | 选择器匹配到了 -> `true` |

<!-- u c21d2cceb93f | 88 15.5 Extractor mini-DSL | prose -->
v2.5 不支持组合; 一个抽取器就恰好是上面的某一行。需要复杂变换的清单,
请改为声明一个 `script-bridge`。

<!-- u 8eaa22faba63 | 89 15.6 Fallback chain semantics for `state` | heading -->
### 15.6 `state` 兜底链的语义

<!-- u c1e30df97123 | 89 15.6 Fallback chain semantics for `state` | prose -->
`state[path]` 是一个绑定的数组。`NAC.read(plugin, path)` 按顺序走这个
数组。对每个绑定:

<!-- u 9b9d10966d70 | 89 15.6 Fallback chain semantics for `state` | prose -->
1. 运行时调用该 backend 的派发器。
2. 若派发器以一个值解决 (包括 `false`、`0`、空字符串, 但**不包括**
   `undefined`), `read` 返回那个值。
3. 若派发器拒绝, 或以 `undefined` 解决, 运行时前进到数组里的下一个
   绑定。
4. 若没有任何绑定产出值, `read` 以
   `NacError('state_unreadable', ...)` 拒绝, 它的
   `err.attempts: [...]` 为每个尝试过的 backend 带一条记录, 内容是
   `{backend, reason}`。

<!-- u 68f0476ca245 | 89 15.6 Fallback chain semantics for `state` | prose -->
理由: 这条链编码的是写清单的人的偏好顺序。最快、最便宜、最新鲜的来源
被声明在最前面; 兜底则优雅地逐级退化。运行时绝不会默默先挑一个更差的
来源。

<!-- u ffedb5b06a01 | 90 15.7 Provenance for synthetic actions | heading -->
### 15.7 合成动作的来源

<!-- u bc6190f2e478 | 90 15.7 Provenance for synthetic actions | prose -->
每一次 `NAC.call` 的派发, 都会在 backend 返回之后向 `document` 发出一个
`nac:plugin:invoked` 事件。detail 的载荷:

<!-- u b527bd4cadd8 | 90 15.7 Provenance for synthetic actions | prose -->
`nac:plugin:read` (在一次 `read` 之后) 与 `nac:plugin:event` (合成事件
的重新发出) 用同样的形状。`source` 默认是 `'agent'`; 把运行时包进
面向用户界面的宿主, 可以通过已有的 `NAC.set_source(...)` 机制覆盖它
(第 7 节)。

<!-- u 07f550e23dcf | 91 15.8 Worked example -- Collabora Writer | heading -->
### 15.8 完整走通的例子 -- Collabora Writer

<!-- u cae1093b9441 | 91 15.8 Worked example -- Collabora Writer | prose -->
代理调用 `NAC.call('collabora.writer', 'uno.Bold')`; 运行时经由
`postmessage` 这个 backend 路由, 向该 iframe 投递
`Send_UNO_Command`。为了确认这个效果确实发生了 (见第 17 节), 代理调用
`await NAC.read('collabora.writer', 'selection.isBold')`; 运行时先试
工具栏的镜像 (快且免费), 若镜像不可用就落到 Python 的脚本桥。代理
从不知道、也从不关心是哪个来源回答的。

<!-- u 35fc88c5f8c4 | 92 15.9 Errors | heading -->
### 15.9 错误

<!-- u 850b72f10944 | 92 15.9 Errors | prose -->
`NAC.call` 与 `NAC.read` 会拒绝，而 `subscribe` 会抛出（15.2），
抛出的 `NacError` 其 `code` 是下列之一：

<!-- u 4e985b2669c3 | 92 15.9 Errors | prose -->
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

<!-- u 70f6361618ed | 92 15.9 Errors | prose -->
**插件代码空间 (v2.6)。** 上面那十二个代码就是契约的全部词汇, 而且它们
刻意只谈路由: 它们说的是协议没能到达, 从不说应用为什么拒绝。一个需要
自己代码的插件 -- 比如把 `row_not_materialized` 作为与"那一行不存在"
可区分的东西, 一份被锁定的文档, 一次仍在渲染的导出 -- 在保留前缀
`plugin.` 之下抛出它:

<!-- u e55e6c0fb293 | 92 15.9 Errors | prose -->
`NAC.call` 和 `NAC.subscribe` 会把这样的代码原样呈现在 `err.code` 上。
一个既不属于那十二个、也不在 `plugin.` 前缀之下的代码, 会被以 `invalid`
拒绝, 而被拒绝的字符串保留在 `err.offending_code` 上: 一个未经声明却
照样通行的代码, 正是一套词汇不再成其为词汇的方式。该前缀是保留的 --
契约的那些代码永远不会占用它, 因此一个插件代码永远不可能与未来的
代码相撞。

<!-- u 15fbbc821ab2 | 93 15.10 Discovery of the registry (v2.6) | heading -->
### 15.10 注册表的发现 (v2.6)

<!-- u a097aa2c62cf | 93 15.10 Discovery of the registry (v2.6) | prose -->
15.2 到 15.9 各节都要求调用方事先就知道 slug 和路径。直到 2.5.2 为止
那是唯一的入口: 注册表只被恰好三个函数读取 (`call`、`read`、
`subscribe`), 因此一个不是自己注册该插件的代理, 无从得知它存在。它读
DOM 清单 (第 5 节), 找到外壳, 而 canvas 表面是看不见的。对于一个完全
不声明 DOM 的表面 -- 一个纯语音插件 -- 则根本没有任何东西可以找到。

<!-- u 09e09762d2d1 | 93 15.10 Discovery of the registry (v2.6) | prose -->
规则:

<!-- u 63aa5ffa5e9c | 93 15.10 Discovery of the registry (v2.6) | prose -->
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

<!-- u b5e736795954 | 93 15.10 Discovery of the registry (v2.6) | prose -->
发现刻意只是读取清单所声明的内容, 而不是对表面的探测。它告诉一个代理
存在什么, 以及如何称呼它; 表面今天是否回应, 那是 `call` 和 `read`
的职责。

<!-- u b84b352e07b2 | 94 15.11 Self-description (v2.6) | heading -->
### 15.11 自我描述 (v2.6)

<!-- u 6dc4462ec38a | 94 15.11 Self-description (v2.6) | prose -->
本协议的 DOM 那一半, 从 v1 起就带着人类可读的名字和一份带类型的字段
清单 (`data-nac-label`、`data-nac-a11y-hint`、带类型的 `fields[]`, 第 6
节)。插件那一半两者都没有: 一份清单声明了一个动词被路由到哪里, 却
没有说它叫什么、接受什么。在一个连续表面上, 可操作的东西就是参数本身
-- 一个坐标与一个缩放级别, 时间轴上的一个瞬间, 一个页码与一个表单
字段, 三维空间中的一个姿态 -- 而没有任何东西声明它的形状、单位或
范围。一个语音执行器甚至无法把这个动词念出来。

<!-- u 522e41246c77 | 94 15.11 Self-description (v2.6) | prose -->
`label`、`hint`、`params` (动词), 以及 `label` / `hint` / `unit`
(状态与事件) 补上了这一块。全部可选; 全部可以通过 15.10 读回。

<!-- u 2f2e60b59631 | 94 15.11 Self-description (v2.6) | prose -->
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

<!-- u a52fa1c39c18 | 95 15.12 Which surface enters by which door (v2.7) | heading -->
### 15.12 哪种表面从哪道门进来 (v2.7)

<!-- u 58d2df275836 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
15.1 到 15.11 节说的是插件"如何"到达一个表面。它们从未说过采用者预计会带来
"哪些"表面, 于是带着虚拟滚动表格、地图、视频播放器、嵌入 PDF 或 WebXR 场景
前来的评估者, 在两份清单里都找不到自己的案例 -- 既不在协议覆盖的那份, 也不在
它声明为范围之外的那份 -- 只能去猜。往有利于协议的方向猜是昂贵的方向: 它是在
迁移之后才被发现的, 而不是之前。

<!-- u 89fb80dcb7f5 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
本节就是答案, 一种表面一种表面地写。它不增加任何原语、任何后端和任何清单
字段: 针对 v2.5 或 v2.6 写的清单不需要修改。它增加的是每种表面的一道门, 以及
那道门的理由。

<!-- u bc236975a142 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
门只有三道, 也仅此三道:

<!-- u aa7f88b00c42 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
- **DOM** (1-14 节)。可操作的东西是一个节点; 名字通过查询文档来解析。
- **本扩展契约** (15 节)。可操作的东西不是节点, 或者动作不是点击。由插件声明
  路由, 运行时对应用保持中立。
- **范围之外**, 但已声明。该表面作为一条公开的限制被点名, 协议选择拒绝而不是
  降级。一条被声明的限制, 是一个把"绝不无声损坏"当作全部主张的协议的优点。

<!-- u 52a69f10082e | 95 15.12 Which surface enters by which door (v2.7) | prose -->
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
| 作图与场景画布（Excalidraw、Figma、Miro、Collabora，画进 `<canvas>` 的图表） | 扩展契约 | 15.12.8 |
| 画布的栅格（读位图、对它做 OCR、按像素指点） | 不在范围内 | 15.12.8 |
<!-- u f311d8b01d82 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
只有语音那一行，是这张表发布时填不上的那一行，它为什么要单独做一次决定，
写在 15.12.7 里：那从来就不是路由问题。最后两行是 v2.11 加进来的，它们
是同一种界面的两面——画布里的对象进来，画布的像素不进来（15.12.8）。
<!-- u 1b08735f2960 | 96 15.12.1 Virtualised collections | heading -->
#### 15.12.1 虚拟化集合

<!-- u 89a7be5cbf1b | 96 15.12.1 Virtualised collections | prose -->
业务软件中最常见的表面, 也是这个协议最像它自己的敌人的地方: 前二十行会回答,
第 4000 行不会, 因为虚拟化器从未把它挂载。一个在用户滚动之前都有效的名字,
正是 NAC3 为消除而存在的那种无声损坏。

<!-- u 381211d999de | 96 15.12.1 Virtualised collections | prose -->
难的部分不是路由 -- 虚拟化器有 API, `sdk-call` 能到达它。难的部分在于, 在一个
虚拟化集合里身份比节点活得更久, 而第 7 节却是通过查询文档来解析名字的。规则
如下:

<!-- u a108628cc0c1 | 96 15.12.1 Virtualised collections | prose -->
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

<!-- u 0126582ef59c | 96 15.12.1 Virtualised collections | prose -->
**`declareVirtual` 是这道门之前就存在的路径，而且它继续有效。**
`NAC.declareVirtual(spec)` 自 2.0 起就在扩展模块中 -- 一个带 `{i}` 的 slug 模式、
一个计数和一个解析器 -- 它通过 DOM 这道门回应同一个表面。它在一次调用中解析一行，
但对两种失败都返回 `null`：没有匹配到任何东西的模式，以及落在集合之外的下标。
这就是用一个代码回答两件事，而这正是规则 3 所禁止的。所有者祝福了这道门
(D-30, 2026-11-27)：虚拟化集合从第 15 节的扩展契约进入，新的采用者写的就是它。
`declareVirtual` 既不被移除，也不被降级为警告 -- 第 12 节的承诺 7 意味着在 2.0
中针对它写的代码会继续不变地运行 -- 但它不满足规则 3，所以通过它驱动集合的代理
只能盲目重试。两者并不等价，一棵树使用哪一个不是口味问题。

<!-- u e76018f0da87 | 96 15.12.1 Virtualised collections | prose -->
参考插件与凭据: `demos/v27-virtual-grid/`, 手写虚拟化器之上的 10,000 行, 由
`scripts/run-demo-v27-virtual-grid.mjs` 驱动。

<!-- u df82cffa9cd1 | 97 15.12.2 Positions, instants and areas are arguments, no | heading -->
#### 15.12.2 位置、时刻与区域是参数, 不是名字

<!-- u e7815238fc61 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
表中的三种表面 -- 地图、播放器的时间轴和 3D 场景 --共享一个与"如何到达它们"
毫无关系的问题: 用户想要作用的对象是连续空间中的一个点。"以柏林为中心。"
"去第四分钟。""选中这个半径内的一切。"名字说不出这些, 而这样的点有无穷多个,
所以任何名字的登记簿都无法把它们枚举出来。

<!-- u 5d0b538d5da4 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
NAC3 不增加连续寻址机制。这是一个决定, 不是一个疏漏。词汇就是 15.11 已经
公布的那些:

<!-- u 6728245d35db | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
- 被命名的是元素: 地图、播放器、场景。一个 id。
- 位置是某个被声明动词的参数 -- 带类型, 其单位和取值范围写在 `params` 里
  (15.11)。`view.set` 取度; `media.seek` 取秒; 半径取米。
- 智能体依据那份声明来组装调用, 永远不必猜单位, 而这正是 `unit` 存在的全部
  理由。

<!-- u e5aba4edecf5 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
**在一个会移动的值上确认效果。** 第 6 节和第 18 节是靠观察一次离散变化来确认
动作的。连续的值让这套办法失效: 等一次读取返回时, 值已经动了, 所以对一个
采样值做相等判断并不是确认 -- 那是一场协议在每秒六十帧下必输的赛跑。契约是:

<!-- u 717a747f285a | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
1. 如果该表面发出它自己的稳定事件 -- `moveend`, `seeked`, `ratechange` --
   插件必须声明它 (`emitter-listen`, 15.4), 而那个事件就是确认。这是首选
   形式, 因为是表面自己说出它何时停止移动。
2. 如果它一个都不发, 插件的动词不得靠相等判断来兑现。只有当它的后端在插件
   自己拥有、并在自己文档中声明的容差范围内观察到被请求的值时, 它才兑现 --
   一次跳转在一帧之内确认, 而不是精确到微秒。容差属于插件, 绝不属于运行时:
   运行时无从知道, 在一个它一无所知的表面上"足够接近"意味着什么。
3. 智能体不得两次读取一个连续状态, 再从差值推断出一个效果。移动它的可能是
   别的东西: 用户、一段动画、媒体的时钟。

<!-- u 3317dea36491 | 98 15.12.3 Map canvases | heading -->
#### 15.12.3 地图画布

<!-- u f38573b32e79 | 98 15.12.3 Map canvases | prose -->
真实的地图是混合的, 而已公布的画布限制读起来却像不是这样。控件 -- 缩放按钮、
图层切换、搜索框 -- 是普通的 DOM, 由 1-14 节覆盖。瓦片始终是图片。标记在
Leaflet 里是 DOM, 在 Mapbox GL 或 deck.gl 里是像素。所以"地图是画布, 因此被
排除"在两个方向上都是错的; 而一个读了那条限制、就断定自己的地图被完整覆盖的
Leaflet 采用者, 得到的也是错的答案。

<!-- u 7aefc4f180fe | 98 15.12.3 Map canvases | prose -->
门是这样: 控件走 DOM, 其余一切走本契约。视图用一个动词来设置, 它的 `params`
声明度数和缩放级别 (15.11), 通过一条状态路径读回, 并用库自己的 `moveend` 来
确认 (15.12.2 规则 1)。像素从不被读取; 而画进画布里的标记, 只有在库能用自己的
API 为它命名时才可到达 -- 那是插件要做的声明, 不是本协议代它作出的承诺。

<!-- u 251be4a9c6e3 | 98 15.12.3 Map canvases | prose -->
参考插件与凭据: 面向 Leaflet 1.9.4 的 `demos/v26-leaflet-plugin/`, 由
`scripts/run-demo-v26-leaflet-plugin.mjs` 驱动 -- 这是一个本项目并不掌控、
契约不合也无法调整的库。

<!-- u 40540a64315a | 99 15.12.4 Media players | heading -->
#### 15.12.4 媒体播放器

<!-- u f717ea5d46ff | 99 15.12.4 Media players | prose -->
播放器里可操作的东西, 一半是按钮, 一半是一个时刻。播放器自己画按钮时, 那些
按钮就是 DOM; 时刻则属于 15.12.2。有两种情形, 而两者之间的界线并不在采用者
预期的位置:

<!-- u 170d72d15e50 | 99 15.12.4 Media players | prose -->
- **可由脚本到达的播放器** -- Video.js、Plyr、YouTube 的 iframe API, 或者
  一个裸的 `<video>` / `<audio>` 元素 -- 从本契约进来。媒体元素本身就是一个
  API: `currentTime`、`playbackRate` 和 `textTracks` 都可以用脚本操作, 所以
  即便一个播放器的控件属于浏览器, 也仍可通过它的元素来驱动。
- **浏览器自带的控制条** -- `<video controls>` 画出来的那一条 -- 在范围之外,
  理由和一个封闭的影子根相同: 它是由用户代理绘制的, 不是文档。它不暴露任何
  节点, 不能承载属性, 而 NAC3 不读像素。一个要求原生控制条上暂停按钮的
  智能体拿不到它。它拿到的是元素上的 `media.pause`, 那是同一个效果, 走的是
  一道真实存在的门。

<!-- u 7116480ea294 | 99 15.12.4 Media players | prose -->
动词声明自己的单位: 跳转取秒, 速度取倍数, 字幕轨道取一个 BCP 47 语言标签。
确认使用元素自己的事件 -- `seeked`, `ratechange`, `cuechange` -- 按 15.12.2
规则 1; 一个都不发的播放器落到规则 2。

<!-- u 2965b9078c8a | 99 15.12.4 Media players | prose -->
参考插件与凭据: `demos/v27-media-player/`, 由
`scripts/run-demo-v27-media-player.mjs` 驱动。

<!-- u 34d6c2201305 | 100 15.12.5 Embedded PDF | heading -->
#### 15.12.5 嵌入的 PDF

<!-- u e5a271c2c169 | 100 15.12.5 Embedded PDF | prose -->
这是表中唯一一种, 其诚实答案取决于阅读器而不取决于协议的表面; 所以它得到的是
答案的两半, 而不是一个判决。

<!-- u 245dd2830a58 | 100 15.12.5 Embedded PDF | prose -->
- **浏览器内置的阅读器** -- 用一个裸的 `<embed>`, 或者一个指向 `.pdf` 的
  `<iframe>` 所得到的那个 -- 在范围之外。它是用户代理的内部表面: 没有节点,
  没有属性, 没有任何文档可以标注的东西, 而读它就意味着读像素。一个向它要
  "第 7 页"的智能体得到的是拒绝, 不是猜测。
- **基于 DOM 的阅读器** -- pdf.js 及其同类 -- 从本契约进来。按 15.12.2,
  页码是一个带单位 (`page`) 的参数, 不是名字; 文本层是真正的 DOM; AcroForm
  的字段住在文档里而不在页面里, 所以只能通过阅读器的 API 到达, 由插件逐个
  声明, 或者干脆不声明。

<!-- u 442b8bbef951 | 100 15.12.5 Embedded PDF | prose -->
两半都不承诺 OCR、版面推断或读像素。一个由纸张扫描而来的 PDF 没有可以到达的
文字, 本协议的任何一道门都改变不了这一点。

<!-- u c74611798cf7 | 101 15.12.6 XR and 3D scenes | heading -->
#### 15.12.6 XR 与 3D 场景

<!-- u f088bbd44442 | 101 15.12.6 XR and 3D scenes | prose -->
在范围之外, 以它自己的名字, 而不是作为画布的一个特例 -- 理由不一样, 而采用者
值得知道真正的理由。一个 WebXR 场景是通过 WebGL 绘制的, 所以画布那条限制
恰好把它包住了, 但让它无法到达的并不是像素:

<!-- u c83f58d03992 | 101 15.12.6 XR and 3D scenes | prose -->
1. 可寻址的单位是一个在三维空间中带有姿态和朝向、并被其他实体遮挡的实体。
   名字定位不到它, 而 15.12.2 声明本协议不对连续空间寻址。
2. 没有点击。选择靠注视、抓取或手柄, 并且有持续时间。
3. 场景以每秒 72 到 90 帧绘制, 没有一个离散事件说明某个动作发生过, 所以
   第 18 节的效果检测无处锚定。

<!-- u 85ed56cedc5a | 101 15.12.6 XR and 3D scenes | prose -->
也没有一个 DOM 形状的标准可供路由: Three.js、Babylon、A-Frame 和 Unity
WebGL 各自暴露一棵不同的场景树, 而其中没有一棵是文档。

<!-- u e908f4c118df | 101 15.12.6 XR and 3D scenes | prose -->
如果有采用者带来真实的案例, 门会是本契约对接某一个引擎的场景树 -- A-Frame
的实体就是元素, 它是现实的目标 -- 而那是将来的决定, 不是在这里作出的承诺。
在最常见的表面 (15.12.1) 之前就把协议的预算花在最罕见的表面上, 顺序是错的。

<!-- u 7e4772ec0fe0 | 102 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 完全没有文档的、只有语音的界面

<!-- u 046b8111eb32 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
只有语音的界面没有可标注的东西: 一个网页上的语音应答系统, 一个嵌在
设备里的助手, 一个没有打开任何页面的语音执行器。直到 2.7, 这套协议都是
用语音在一份文档之上被说出来的 -- 语音是输入通道, 而页面仍然是界面。

<!-- u eac9131cfcfc | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
这是 15.12 那张表发布时唯一填不上的一行, 而原因不是路由难做。它问的
是: 一份清单本身是否就足以操作一个应用。两个可能的答案是 NAC3 的两种
定义, 而它们不可能同时为真: 要么是给文档用的一层标注, 要么是一份关于
能力的契约, 而文档只是它最常见的化身。所有者的决定 D-26 (2026-11-25)
选了后者, 并且要求把两道门都建起来。

<!-- u 73024f87fc27 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
所以这一种界面是同时从两道门进来的, 表里没有任何其他一行是这样:

<!-- u 20bb2b419dae | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **应用这一侧**从本扩展契约进来, 走第 19 节的**无屏剖面**。清单就是
  界面; 每一个绑定都在没有文档的情况下到达它; 而过去在没有文档时就
  消失的来源记录, 现在走的是一条不属于 DOM 的通道。
- **智能体这一侧**从 11.1 节的**中间人**进来。能力快照是清单而不是
  页面, 分派器在页面本会调用 `click` 的地方调用 `call`。

<!-- u 342643dd45a4 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
这件事没有拉进来的是说话本身。识别器和合成器在本规范之外 (第 11 节),
而且就留在那里: 一个承诺转写的协议, 等于承诺了它并没有实现的东西, 而
15.12 的存在正是为了拦住这一点。

<!-- u 30aae91278ec | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
参考插件和凭据: `demos/v27-headless-voice/`, 由
`scripts/run-demo-v27-headless-voice.mjs` 驱动 -- 没有浏览器, 没有网络,
也没有麦克风, 因为屏幕的缺席正是被测的那个界面。

<!-- u 9e6b621e842e | 103 15.12.8 Drawing and scene canvases (v2.11) | heading -->
#### 15.12.8 作图与场景画布（v2.11）
<!-- u fff34013ca67 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
给这一节起名字的那种界面，也是这张表直到 v2.11 才有的那一行。文档编辑
器、设计工具、白板、画流程图的板子，还有画进 `<canvas>` 的图表：宿主是
一个节点，它的内部是一张场景图，而那内部没有一点在文档里。所有者的决定
D-38（2026-11-29）让它从这份契约进来。
<!-- u 0524f4bbea80 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
它成为最后一行是有原因的，而且值得写下来，因为原因并不是看上去那个。
**难的从来不是路由。** 编辑器有自己的接口，`sdk-call` 够得着它，而且从
v2.6 起 `registerApiHandle` 够得着一个从不落在 `window` 上的接口对象
——React 写的编辑器正是这个形状。缺的是**枚举**。`narrate`、`tree`、
`context` 和 `snapshot` 都是靠查询文档来解析的（第 16 和 17 节），所以一
块放了五百个对象的板子什么也答不出来，而一个能对自己列不出来的对象调用
动词的代理，是在盲操作。15.12.1 解决邻近的那个情形，靠的是按行键声明一
条状态路径——这对事先已知的一万行管用，但撑不住这样一种界面：每画一笔就
生出一个清单从未提过的对象。
<!-- u 3e7af17d72d6 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
所以这道门是这份契约加上一个约定：**内部的索引。**
<!-- u 8e892c82e36e | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**1. 内部要通过一条状态路径到达。** 界面有内部的插件声明
`objects.index`，应用认为可被指认的每个对象在其中各占一条。把一个容器标
成 `canvas`（第 1 节）却不声明索引的清单，等于声明了一个谁都无法枚举的
界面；这一小节存在，就是为了消除这种情形。
<!-- u c232402c86a9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**2. 一条记录带什么。** `id`、`name` 和 `class` 是必需的。应用有的话，
`label` 和几何信息应当带上：一个按应用**自己**的坐标系给出的 `box`，其
单位依 15.11 在清单里声明——作图用场景单位，图表用画布单位——再加上应用
认为属于该对象的任何属性。一条记录可以带 `in_viewport`（见规则 5），也
可以像一根箭头指明它的两端那样，指明对象之间的关系。
<!-- u 7dcfd659e5e9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**3. 标识来自数据，绝不来自屏幕。** 这是 15.12.1 的规则 1，用在一个从来
没有过节点的对象上，而且是整个约定的承重规则：一个意思是"从左数第三个
形状"的名字不可被指认，因为只要有东西动一下，第四个就变成了第三个。应用
可以重建一个对象——放不下的标签会重新排版，库自己的句柄也会变——而代理手
里握着的那个名字必须活下来。给不出稳定名字的插件，应当在自己的 hint
里说明，而不是给出一个会悄悄漂移的名字。
<!-- u 3be607d2331d | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**4. 坐标作为参数传递，绝不作为名字**（15.12.2）。动词接受声明过单位的
`x` 和 `y`；没有任何东西靠它在哪里来被指认。
<!-- u 3d996774dd97 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**5. 两种拒绝。** 索引里没有的对象是 `plugin.object_not_found`。在索引
里、但不在用户此刻能看到的范围内的对象——滚走了、缩放过去了、在隐藏的图
层或隐藏的系列里——是 `plugin.object_offscreen`。它们是两个不同的答案，
理由和 15.12.1 把"不存在的行"与"没画出来的行"分开完全一样：一个意思是停
下，另一个意思是把它带进视野再试一次，而分不清这两者的代理一定会做错那
一个。
<!-- u 902213e69c32 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**6. 栅格留在外面，并且写明。** 没有任何原语去读位图，没有任何动词按像
素坐标指点，这里也没有任何东西对画出来的内容做 OCR。这就是本协议与靠截
屏干活的代理之间的分界线，而一条写下来的界限，对一个全部主张就是"不悄悄
造成损害"的协议来说是优点。内部只以像素形式存在的应用——一张位图、一页扫
描件、一帧视频——没有索引可声明，也不从这道门进来。
<!-- u a49fd849550f | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**7. 这道门不给什么。** `narrate`、`tree`、`context` 和 `snapshot` 对内
部仍然是盲的：它们对着文档解析，内部没有节点，而且它们本来就要求有文档
（19.3 节）。代理靠读 `objects.index` 来枚举一块画布。这里是有意写明而不
是动手去改：让三个已发布的函数去回答插件内部，会改变今天返回一个已知空
值的那些调用的行为，而第 12 节的承诺 3 比这点方便更值钱。
<!-- u f32add3398d1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**8. 它不增加任何原语、任何后端、任何清单字段。** 上面每一条都是在 15.2
到 15.9 已经定义的东西之上的约定；按 v2.6 写的清单原封不动继续工作。这
一点的意义不止于整洁：15.4 声明过，增加一个后端会抬高机制的版本，而这里
的一切都不会。
<!-- u a1c401319e19 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**插件应当使用的动词名**，这样两个团队写的两块画布在代理眼里长得一样：
`object.create`、`object.connect`、`object.move`、`object.resize`、
`object.style`、`object.label`、`object.select`、`object.delete`、
`scene.clear`、`view.fit`、`view.scroll_to`。只读的界面只声明索引和它真
正有的动词；声明一个没有实现的动词才是悄悄的损害，少声明一个不是。
<!-- u 47276f86f4b1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
参考插件与凭据，两个都是对着本项目并不控制的库做的：
<!-- u e501c20de79b | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
- `demos/v29-excalidraw-canvas/`，由
  `scripts/run-demo-v29-excalidraw-canvas.mjs` 驱动——一块真正的
  Excalidraw 画板：代理画出一张十二个对象的图，把它枚举出来，再改掉自己
  画的那些对象的颜色、大小、位置、标签和选中状态。每次运行都断言：画板
  上有十二个对象时，编辑器向 DOM 贡献的可指认节点为零，`NAC.tree()` 一
  个也找不到。
- `demos/v29-chartjs-canvas/`，由
  `scripts/run-demo-v29-chartjs-canvas.mjs` 驱动——一张真正的 Chart.js
  图：文档里只有一个 `<canvas>` 元素，索引里有三个系列和十五个点，每个点
  都带着图上画出的那个数字。它的类别就是第 1 节已经为同样概念声明过的角
  色，`chart-series` 和 `chart-point`。
<!-- u f92a4c02f492 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | heading -->
## 16. 树状导航 (v2.5 -- 已在 2.5.0-alpha.5 发布 / RFC V25-02)

<!-- u 7a50acadcc20 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
面向辅助流程与语音执行器的分层命令导航原语, 它们需要描述从当前焦点
出发能做什么。

<!-- u 726350183f41 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**API 表面:**

<!-- u c57b2345c081 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  从 `document.activeElement` 出发, 沿带有 `data-nac-id` 的祖先元素
  向上走, 在插件的根处停下。若插件内部没有任何东西获得焦点, 返回一条
  空的面包屑。每一级的 `label` 来自 `narrate` (第 17 节)。

<!-- u 9345bb2ecfe1 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  列举 `rootId` (省略则为插件的根) 的**直接**可寻址子元素。"直接"
  意思是起点与该子元素之间没有另一个带 `data-nac-id` 的元素。对每一
  项:
  - `label` 通过 `narrate` 解析
  - `opens` 在 `data-nac-opens` 属性存在时镜像它
  - `leaf` 在 `data-nac-leaf` 存在时为 `true`

<!-- u b19ace6221f6 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**给编写者的属性:**

<!-- u 8c4475faabe9 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `data-nac-opens="<target-nac-id>"`: 声明这个节点会打开 / 下钻到由
  目标 id 指明的那个元素。它让代理可以顺着导航链走下去, 而不必猜
  名字。
- `data-nac-leaf`: 明确的终端标记; 下游的代理由此知道不可能再下钻。

<!-- u 6a2e330ae9a8 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**错误:** 对未知的 rootId, `tree` 返回 `[]` (静默为空, 不是错误)。
对未知的插件, `context` 始终返回 `{ breadcrumb: [] }`。

<!-- u 7a9670811789 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 17. 辅助标签 (v2.5 -- 已在 2.5.0-alpha.5 发布 / RFC V25-03)

<!-- u e6e2f1eecf4e | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
人类可读标签的规范解析。一个函数, 服务于屏幕阅读器、语音合成、语音
流程、审计日志, 以及移动端的辅助表面。

<!-- u 2ee6d3c1ba46 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  若找不到该插件或该 nac_id, 返回 `null`。否则返回按下面这个严格优先
  顺序得到的标签:

<!-- u d1332c239eaf | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  1. **`aria-label`** -- 无障碍优先; 除非它只有空白, 否则一律尊重。
  2. **可见文本** -- 该元素的 `textContent`, 但排除任何嵌套的带
     `data-nac-id` 的子树 (那些有自己的 narrate 解析; 把它们排除掉,
     口头输出才会限定在本范围内)。
  3. **`data-nac-label`** -- 编写者明确的覆盖; 当可见文本里含有图标
     字形或 i18n 键时很有用。
  4. **退回到 `nac_id`** -- 最坏的情况; 它示意"没有人写过标签"。

<!-- u ca12e3704975 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  任何一层上只含空白的值, 都会落到下一层。

<!-- u 05527df57e48 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**校验:** 对于形如序号的 nac_id (`btn-1`、`btn-2`、...) 而缺少上述
任一较高层标签的情况, `validate_global()` 可能在
`plugin_instance_violations` 这个分组里发出警告。

<!-- u 8352032c85cd | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 18. 效果检测 (v2.5 -- 已在 2.5.0-alpha.5 发布 / RFC V25-04)

<!-- u 229a636ff25c | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
它补上"静默损害"这个缺口: 代理确认的是一个动作的效果, 而不仅是命令
已被发出。两个原语都与 `NAC.read()` 组合, 所以 V25-01 的任何 backend
都能用 (postmessage、sdk-call、dom-mirror、...)。

<!-- u fbede61e05ec | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  它轮询 `NAC.read(plugin, statePath)`, 直到比较器返回真值, 或者期限
  到达。它以解析出的值解决; 到期则以 `NacError('timeout', ...)`
  拒绝。

<!-- u 2f8b051e6a19 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  轮询过程中的读取失败会一直重试到期限 (被当作"还看不到", 而不是硬
  错误)。

<!-- u 31222acebd2a | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  可选项:
  - `timeout_ms` (默认 `5000`)
  - `poll_ms` (默认 `100`)
  - `comparator` (默认 `(cur, want) => cur === want`)
    它接收 `(current, expected)`, 返回布尔值。

<!-- u bfe42d1abbb0 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  它读状态, 等待 `actionFn()`, 再读一次状态。返回两份快照, 以及一个
  用 JSON-stringify 比较算出的布尔值 `changed` (所以 `undefined` 对比
  一个值也会被标记为已改变)。读取失败会折叠为 `undefined`。

<!-- u 261f5079717f | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**关于组合的说明:** `diff` 只捕捉起点和终点这两份快照; 它**不**观察
动作内部的中间状态。如果你关心的是"状态在某个时刻经过某个特定的值",
请用 `expect`。

<!-- u 88a0b938d8fe | 107 19. Headless profile -- the manifest as the surface (v | heading -->
## 19. 无屏剖面 -- 清单就是界面 (v2.7)

<!-- u 928d9c18c8e6 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
第 1 到 14 节寻址的是节点。第 15 节寻址的是节点到不了的界面。两者都
没有说, 当根本没有文档时会怎样, 而 15.12.7 把那种情形送到这里。

<!-- u b153ee5f21b3 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
本节不增加任何原语, 也不增加任何后端。它说的是: 扩展契约本来就已经
是一套能力接口 -- 一个插件, 只要它的每个绑定都能在没有文档的情况下
到达自己的界面, 它就能在没有文档的情况下被操作, 而 `plugins()` 加
`describePlugin()` 就是解析界面, 因为它们读的是清单, 从不读页面。
缺的从来不是路由。缺的是声明、拒绝, 以及一样真正不存在的东西: 一条
不属于 DOM 的来源通道。

<!-- u fbfc9a592553 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
**这件事对协议本身决定了什么** -- 因为那两句话不可能同时为真: NAC3 是
一份关于能力的契约。文档是它最常见的化身, 是第 15 节之前所有章节所
书写的那一种, 也是在有页面时采用者仍然应该去用的那一种 -- 但它不是
定义。一个名字是对着契约所说的东西被解析的: 有文档时对着节点; 没有
文档时对着声明过的动词、状态或事件路径。

<!-- u a674c817692d | 108 19.1 The profile is declared, and the predicate is mec | heading -->
### 19.1 剖面是被声明的, 而判定是机械的

<!-- u 469670229052 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
一份清单通过声明进入这个剖面:

<!-- u b882bf1557cc | 108 19.1 The profile is declared, and the predicate is mec | prose -->
15.4 里那九个后端, 有三个能在没有文档的情况下到达自己的界面, 六个
不能。这是每个后端做了什么所带来的性质, 不是一条政策:

<!-- u ec9fd021b8d2 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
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

<!-- u 5b35c540a85e | 108 19.1 The profile is declared, and the predicate is mec | prose -->
规则如下:

<!-- u 8a1e772fc399 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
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

<!-- u ec19aff6b030 | 109 19.2 Resolution without a document | heading -->
### 19.2 没有文档时的解析

<!-- u daaf45759601 | 109 19.2 Resolution without a document | prose -->
这个剖面的标识符空间, 就是清单自己的路径 -- 动词、状态、事件。没有
`data-nac-*` 属性, 因为没有地方可以放它们。

<!-- u e6e17a367429 | 109 19.2 Resolution without a document | prose -->
于是智能体用三步来解析, 而这三步原本就存在: 用 `plugins()` 发现, 用
`describePlugin(slug)` 读出形状 (15.11 的标签、提示、参数和单位正是让
它可以被说出来的东西), 再用 `call` / `read` / `subscribe` 去动手。
没有 `describe()` 的快照, 因为没有什么可拍照: 清单本身就是那份快照,
而且和页面不同, 它不会在智能体读它的时候变动。

<!-- u 9933f1bcf7dd | 110 19.3 The DOM primitives fail closed | heading -->
### 19.3 DOM 原语向关闭的一侧失败

<!-- u 825fa3a1083b | 110 19.3 The DOM primitives fail closed | prose -->
没有文档时, 第 1 到 14 节的原语必须以 `no_document` 拒绝 --
`find`、`click`、`fill`、`describe`、`narrate`、`tree`、`context`、
`validate_global`, 以及任何通过查询文档来解析名字的其他原语。这个拒绝
会点出那扇确实存在的门 (`call` / `read` / `subscribe`)。

<!-- u 2634f287a6b2 | 110 19.3 The DOM primitives fail closed | prose -->
两点说明, 因为之前的行为比没用还糟:

<!-- u e3670f12b4f6 | 110 19.3 The DOM primitives fail closed | prose -->
- 直到 2.6, 那些原语抛出的是一个生的
  `ReferenceError: document is not defined`, 从碰巧最先接触文档的那一行
  抛出。那不是调用方可以据以分支的代码, 而且读起来像运行时的缺陷, 而
  不是一次拒绝。
- `validate_global()` 对一棵并不存在的树返回 `{ok: true}`。一个虚假的
  绿色比崩溃更糟: 一个构建步骤可以在根本没有页面的地方报告一个合规的
  页面。

<!-- u 76d8e7cf4ac9 | 110 19.3 The DOM primitives fail closed | prose -->
这件事没有改变的是: 在没有文档的地方导入运行时 -- Node、一个 worker、
一次 SSR 构建 -- 仍然受支持, 也仍然安静, 自 2.2.1 以来一直如此。只有
调用 DOM 原语才会拒绝, 而且是按名字拒绝。

<!-- u 5b328b845ae6 | 111 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 没有 DOM 事件时的确认与来源

<!-- u 0d0942ab779e | 111 19.4 Confirmation and provenance without DOM events | prose -->
15.7 的 `nac:plugin:*` 这一族是派发到 `document` 上的。没有文档时,
直到 2.6 的每一个版本都把它丢了: 派发写在一个 `try/catch` 里面, 调用
报告成功, 而任何地方都没有说有一条记录被丢掉了。一个无法审计的动作,
正是第 7 节存在要消除的那种静默损害, 而运行时自己正在犯它。

<!-- u 236c2060ddfe | 111 19.4 Confirmation and provenance without DOM events | prose -->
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

<!-- u 8183dcfa95b6 | 112 19.5 What the profile does not promise | heading -->
### 19.5 这个剖面不承诺什么

<!-- u f07821c994ac | 112 19.5 What the profile does not promise | prose -->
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

<!-- u 270cdfa98570 | 112 19.5 What the profile does not promise | prose -->
参考插件和凭据: `demos/v27-headless-voice/`, 由
`scripts/run-demo-v27-headless-voice.mjs` 驱动。它在一个既没有
`document` 也没有 `window` 的进程里, 从包已发布的入口加载运行时, 端
到端地订下一次预约; 一次无屏运行的凭据是一份转写和一条审计轨迹, 而不是
一张截图。

<!-- u c48006682db5 | 112 19.5 What the profile does not promise | prose -->
*本文档是 NAC3 v2.5 的规范性规范。第 0-14 节与 v2.4 稳定版相比没有
变化。第 15-18 节在 v2.5 发布, 第 19 节在 v2.7 发布。对本文件的编辑构成规范的变更, 需要一个
RFC; 见 `CONTRIBUTING.md`。*
