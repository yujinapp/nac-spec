<!-- nac3-translation-store
locale: ja
source: SPEC.md
source_version: 2.7.0
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 1 NAC3 -- Native Agent Contract | heading | heading -->
# NAC3 -- Native Agent Contract

<!-- u 68cad27de882 | 1 1 NAC3 -- Native Agent Contract | prose | prose -->
**バージョン:** 2.7.0 (安定版 -- v2.5 の表面、v2.6 のプラグイン拡張フック (発見、自己記述、emitter-listen)、そして v2.7 の真正性の表面: HMAC で検証されるマニフェスト、ディスパッチの出所、探査するバリデータ、そして 15.12 の表面の扉)
**状態:** 安定リリース。npm の dist-tag `latest` はここを指します。それが何を保証し、プレリリースが何を保証しないかは 9.1 節に書いてあります。この文書は自身のバージョンをちょうど一箇所、すぐ上の行だけに書きます。公開済みの RFC とその第 2 層 + 第 3 層の証跡は `README.md` と `runtime/CHANGELOG.md` に一覧があります。
**ライセンス:** Apache-2.0
**編集者:** Yujin (yujin.app)

<!-- u 0b1780790faf | 2 2 0. Purpose | heading | heading -->
## 0. 目的

<!-- u 582895d698d2 | 2 2 0. Purpose | prose | prose -->
NAC3 は、ウェブ UI と、それを操作するエージェントとのあいだの契約です。
エージェントには音声実行系、LLM 仲介系、RPA ボット、支援技術のツール、
エンドツーエンドのテスト実行系が含まれます。この契約が定めるのは次の
とおりです。

<!-- u 7c6c7f420b83 | 2 2 0. Purpose | prose | prose -->
1. **要素の名前の付け方** -- エージェントが「保存ボタンをクリックして」
   と言えて、それが DOM の単一ノードに解決できるように。
2. **動詞の適用のしかた** -- エージェントがアプリごとの接着コードなしに
   `NAC.click(id)`、`NAC.fill(id, value)`、`NAC.tab(plugin, key)` などを
   呼べるように。
3. **完了の知らせ方** -- 役割ごとに決定的なイベント群によって、
   エージェントが手順の終わりを知れるように。
4. **来歴の保ち方** -- 後続のシステムが、利用者の本当のクリックと
   合成されたクリックを区別できるように。

<!-- u 878edf1e669e | 2 2 0. Purpose | prose | prose -->
NAC3 は、あなたがすでに描画に使っているフレームワークの上に薄い層を
足すだけです。ARIA、React、Vue、あなたのデザインシステムを置き換え
ません。

<!-- u c5107b92723f | 3 3 1. Roles | heading | heading -->
## 1. 役割

<!-- u b4f9560e4b2f | 3 3 1. Roles | prose | prose -->
エージェントに関わるすべての DOM 要素は `data-nac-role` を持ちます。
正規の役割は次のとおりです。

<!-- u dfae9890f1ae | 3 3 1. Roles | prose | prose -->
| 役割 | 意味 | 例 |
|------|---------|---------|
| `plugin` | 自己完結した UI モジュール (ページ、パネル、ウィジェットの集まり)。 | `<article data-nac-plugin="invoice">` |
| `section` | プラグイン内の目印 (ヘッダー、本体、フッター、サイドバー)。 | `<section data-nac-role="section">` |
| `region` | セクション内の名前を付けられる領域 (カード群、結果一覧)。 | `<div data-nac-role="region">` |
| `action` | 動詞を起こすクリック可能なウィジェット (ボタン、ボタン代わりのリンク)。 | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | 利用者が入力または切り替える入力欄 (テキスト、数値、チェックボックス、ラジオ、日付、ファイル)。 | `<input data-nac-role="field">` |
| `option` | フィールド内の選択できる選択肢 (コンボボックス / select / ラジオ群の子)。 | `<li data-nac-role="option">` |
| `tab` | 切り替え式のパネル選択子。**`data-nac-id` が `^tab\.` に一致する場合は必須** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | パン屑の一段。 | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | 開閉の操作子。 | `<button data-nac-role="accordion-toggle">` |
| `step` | ウィザードの手順表示。 | `<li data-nac-role="step">` |
| `pagination-item` | ページ送り一覧内のページ移動の操作子。 | `<button data-nac-role="pagination-item">` |
| `confirm-button` | 確認ダイアログ内の確定 / 取消ボタン。 | `<button data-nac-role="confirm-button">` |
| `sort-control` | 並べ替えを行う列見出し。 | `<th data-nac-role="sort-control">` |
| `filter-control` | 列の絞り込みの起動子。 | `<button data-nac-role="filter-control">` |
| `data-table` | データ表のホスト (2.1 以降)。 | `<table data-nac-role="data-table">` |
| `navigation` | 目印となるナビゲーション領域。**タブではありません。** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | 確認要求のモーダル。 | `<div data-nac-role="confirm-dialog">` |
| `draggable` | 利用者がつかんで動かせる要素 (1.6.2 以降)。 | `<li data-nac-role="draggable">` |
| `drop-target` | `draggable` を落とせる場所 (1.6.2 以降)。 | `<ul data-nac-role="drop-target">` |
| `button` | **許容はするが推奨しません。** クリックできるだけでよく、動作の契約を持たない旧来のボタン。ランタイムは `action` として扱います。明示した `data-nac-action` を伴う `action` を選んでください。 | `<button data-nac-role="button">` |

<!-- u b08cd46560d8 | 3 3 1. Roles | prose | prose -->
この一覧にない役割は将来のために予約されています。NAC-strict な
ランタイムは、登録の時点で未知の役割を拒否すべきです (v2.2)。
NAC-permissive なランタイムは、後方互換のために未知の役割を `action` と
して扱ってもよいです (v1.9 と v2.0 の既定の挙動)。

<!-- u 4252e24a246a | 3 3 1. Roles | prose | prose -->
この表が規範の一覧であり、データとしても公開されています。
`api/latest/contract.json` にある機械可読のカタログは、参照ランタイムが
受け入れるすべての役割を載せ、それぞれに `declared_in_spec_table` の印を
付けてあるので、散文を読まずに二つの一覧を比べられます。v2.5 の時点で
両者は一致しています。将来のずれは、文書と実装の見解の相違の中に隠れる
のではなく、その印の中に見えるようになります。

<!-- u ae2acf06f5be | 4 4 2. Names | heading | heading -->
## 2. 名前

<!-- u d732bc7953d1 | 4 4 2. Names | prose | prose -->
エージェントが解決できるすべての要素は `data-nac-id` を持ちます。
その id は次のとおりです。

<!-- u 4984c2cad541 | 4 4 2. Names | prose | prose -->
- **点で区切られた経路** (たとえば `deals.list.row.42.actions.delete`)。
  点は意味の階層を分けます。ランタイムは点を解釈しませんが、人間と
  LLM は解釈します。
- **`data-nac-plugin` の範囲内で全体として一意。** 異なる二つの
  プラグインが同じ id を共有してもよく、ランタイムは
  `(plugin, id)` の組で解決します。
- **再描画をまたいで安定。** 描画ごとに新しい id を作るフレームワーク
  (乱数ハッシュ、インスタンス連番) は契約を壊します。
- **UI の作り直しをまたいで安定。** ボタンがツールバーからドロップ
  ダウンへ移っても、その id は同じままでなければなりません。

<!-- u 889014ee5ece | 4 4 2. Names | prose | prose -->
予約された id の接頭辞 (2.1 以降):

<!-- u 1c4cc568753b | 4 4 2. Names | prose | prose -->
| 接頭辞 | 予約されている用途 |
|--------|--------------|
| `tab.` | タブのボタン。役割は `tab` でなければなりません。 |
| `modal.` | モーダルの範囲の要素。役割は末端のウィジェットの役割です。 |
| `field.` | フォーム項目の略記。役割は `field` または `option` でなければなりません。 |
| `confirm.` | 確認ダイアログ。 |

<!-- u 2a54888e0697 | 5 5 3. Verbs | heading | heading -->
## 3. 動詞

<!-- u d70d8aad531c | 5 5 3. Verbs | prose | prose -->
`data-nac-role="action"` の要素は、何をするのかを示す
`data-nac-action="<verb>"` を持ってもよいです。動詞は、ホストと
エージェントのあいだで取り決めた自由な snake-case の識別子です。
よく使う動詞:

<!-- u 746c48370f66 | 5 5 3. Verbs | prose | prose -->
`save`、`cancel`、`submit`、`delete`、`edit`、`view`、`create`、
`approve`、`reject`、`send`、`download`、`upload`、`refresh`、
`expand`、`collapse`、`open`、`close`、`add_row`、`remove_row`。

<!-- u 956edf53a876 | 5 5 3. Verbs | prose | prose -->
`NAC.click_by_verb(plugin, verb)` は、動詞をそのプラグイン配下の
一意な action に解決してクリックします。一つのプラグインの中で
複数の action が同じ動詞を共有するのはマニフェストの誤りです
(lint: `duplicate_verb`)。

<!-- u 28e680935920 | 6 6 4. Manifest | heading | heading -->
## 4. マニフェスト

<!-- u 6b623deee5e0 | 6 6 4. Manifest | prose | prose -->
すべてのプラグインは、次の方法でマニフェストを登録してもよいです。

<!-- u d0d1394734ea | 6 6 4. Manifest | prose | prose -->
マニフェストは、エージェントに向けた真実の出どころです。「利用者は
'guardar' と言った」と判断した LLM 仲介系は、プラグインの
マニフェストを引き、動詞 `save` を見つけ、
`NAC.click_by_verb('invoice', 'save')` を出します。

<!-- u a6be4d566708 | 7 7 4.1 Required fields | heading | heading -->
### 4.1 必須の項目

<!-- u d190057894b0 | 7 7 4.1 Required fields | prose | prose -->
- `plugin_slug` -- ホスト要素の `data-nac-plugin` と一致します。
- `nac_version` -- このマニフェストが準拠を主張する NAC3 の
  バージョン。ランタイムは、自分より高いバージョンを主張する
  マニフェストを拒否します。

<!-- u 58cac67a09e6 | 8 8 4.2 Optional fields | heading | heading -->
### 4.2 任意の項目

<!-- u 87ea0145c2ce | 8 8 4.2 Optional fields | prose | prose -->
- `elements[]` -- 名前の付いたウィジェットのカタログ。各項目は `id` と
  `role` を持たなければなりません。
- `tabs[]` -- タブ用の、最上位の別配列。`role:'tab'` を持つ
  `elements[]` の項目と同等です。どちらの書き方も妥当です。
- `fields[]`、`actions[]`、`kpis[]`、`data_tables[]` -- 型ごとの
  部分集合。役割で絞った `elements[]` と同じ意味です。デモは、人間に
  いちばん読みやすい書き方を選んでいます。

<!-- u 861bb13de4fc | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | heading | heading -->
#### `undrivable_until` -- 宣言された、ゲート付きの操作面 (2.7.0)

<!-- u 028323761f17 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
`elements[]` のエントリは `undrivable_until: '<nac_id>'` を持って
よい。これは、この要素を操作する前に操作しなければならない要素の id
である。描かれていて宣言もされているが、閉じたパネル、たたまれた
ドロワー、まだ到達していない段の奥にある操作面について、正直に宣言
する手段がこれである。

<!-- u 3b4fa5a36825 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
そこから三つのことが従う。そのどれも、何かを緩めるものではない。

<!-- u f19302d0ce42 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
- `NAC.click()` は、要素が隠れているあいだ依然として**拒否する**。
  その要素は本当に到達できないのであり、そうでないふりをすることが、
  このプロトコルが消し去るために存在する静かな損害そのものである。
  変わるのは拒否の中身だ。`NacError('hidden')` は `.gate` を持ち、
  先に操作すべき id を名指すメッセージを伴う。
  `nac:command:rejected` も同じものを `detail.gate` に載せる。
- `NAC.validate_global({probe: true})` はこれを
  `nac_id_declared_not_reachable` として報告するのをやめ、`gated`
  のバケツに `nac_id_undrivable_until_gate`(重大度 `info`)として
  報告する。これは所見ではない(10.1 節)。
- 宣言そのものが**検査される**。`undrivable_until` が使える入口では
  ない id を名指している場合 --- どのマニフェストも宣言していない、
  搭載されていない、二つのノードに付いていて `find()` が文書順で選ぶ
  ことになる、あるいはそれ自体が到達できない --- バリデータは
  `nac_id_undrivable_gate_unusable` を重大度 **error** で報告し、
  `gate_problem` が四つのどれであるかを告げる。これは置き換えた警告
  より厳しい所見である。開かない入口を約束することは、何も約束しない
  より悪い。エージェントはそれを待ってしまうからだ。

<!-- u 0256a2626323 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
この項目がなければ何も変わらないので、2.7.0 より前に公開された
マニフェストはそれまでの振る舞いをそのまま保つ。この項目を加えたのは、
このプロジェクト自身の表紙にそれを表す手段がなかったからである。
探査は、意図して閉じてあるチャットパネルについて、正しくかつ無益な
七つの所見を報告した。残る道は、操作面の宣言をやめること -- これは
エージェントにとって悪化である -- か、開くまで描画しないことだけで、
後者は公開済みのウィジェットを書き直すことに等しい(監査 N-39)。

<!-- u 3a8b6f4f8129 | 10 10 4.3 i18n | heading | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 10 10 4.3 i18n | prose | prose -->
すべての `label_i18n` は NAC3 の 10 ロケールすべてを覆わなければ
なりません。

<!-- u fa9df7559758 | 10 10 4.3 i18n | prose | prose -->
`NAC.autoRegister.watch()` に渡す `i18n_strict: 'permissive'` は、
ブラウンフィールドの移行中に部分的な網羅を許します。本番の
マニフェストは 10 ロケールを備えるべきです。

<!-- u 8e091f9449e8 | 10 10 4.3 i18n | prose | prose -->
**カバレッジが部分的なときのフォールバック連鎖(2.7.0 以降は規範)。**
10 ロケールを網羅したマニフェストはこの規則に到達しない。網羅していな
いものは到達する。マップが持たないロケールでラベルを求められたとき、
ランタイムはこの順で答える。**要求されたロケール、次に `es`、次に
`en`、次にマップが持つ最初のロケール**、そして最後にキーそのもの。こ
の順はアルファベット順ではなく、英語を先に置くものでもない。参照ラン
タイムが 2.0 以降に解決してきた順そのものであり、二年のあいだコードの
中にしかなかったので、ここに書き下す。文書化されていない解決順は、採
用者が本番で発見するコイン投げである(決定 D-14)。これは 4.3.2 節と
矛盾しない。あの節が扱うのは「この文書」の言語であり、ホスト自身のカ
タログがどの文字列を出すかではない。

<!-- u 672b32007192 | 11 11 4.3.1 What the ten locales are a requirement ON | heading | heading -->
#### 4.3.1 十ロケールの要求が向いている先

<!-- u e01d2e357587 | 11 11 4.3.1 What the ten locales are a requirement ON | prose | prose -->
上の要求が向いているのは、**採用者のマニフェスト**です。つまり、
エージェントが要素を利用者の言語で呼ぶために読む `label_i18n` の
対応表です。この文書の言語に向けたものでは**ありません**。NAC3 の
どこにも、実装が自分の文書を十の言語で出す義務はありません。

<!-- u 6345c3141c02 | 12 12 4.3.2 Normative language of this specification | heading | heading -->
#### 4.3.2 この仕様の規範となる言語

<!-- u 0496b01c0221 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
NAC3 の規範となる本文は**英語**です。仕様リポジトリの直下にある
`SPEC.md` で、`https://yujin.app/nac-spec/SPEC.html` に描画されます。

<!-- u 5ac523ec3a00 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
仕様は `i18n/<locale>/SPEC.md` の下に機械翻訳としても公開されます。
それらの翻訳は**規範ではありません**。どれも、読者が見る掲示と、機械が
読める前付けの両方で、英語のどの版を訳したのか、そのどれだけを覆って
いるのかを宣言します。掲示は必須であり、掲示を持たない公開済みの翻訳は、
翻訳の欠陥ではなく公開の欠陥です。翻訳と英語の本文が食い違う場合は英語の
本文が優先し、適合の主張は英語の本文に対する主張です。

<!-- u 22e3daff7a29 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
英語に遅れている翻訳が、**英語の公開を止めることは決してありません**。
規範となる本文は用意ができたときに出ます。古い翻訳は単位ごとに報告され、
そのうえで公開は進みます。九つの機械的な産物が、自分の訳す文書に対して
拒否権を持つことはありません。2.5.1 まで、九つは 83 節のうち 34 節を
覆っていて、そのことを何も言っていませんでした。今は言語ごとの蓄えから
作られ、その手順は `docs/TRANSLATION_PASS.md` にあります。

<!-- u a168e1e445ba | 13 13 5. Public API | heading | heading -->
## 5. 公開 API

<!-- u e99a6820076b | 14 14 5.1 Imperative | heading | heading -->
### 5.1 命令形

<!-- u 935555476ddb | 15 15 5.1.1 Conformance helper (v2.2) | heading | heading -->
### 5.1.1 適合の補助関数 (v2.2)

<!-- u 61773eab5781 | 15 15 5.1.1 Conformance helper (v2.2) | prose | prose -->
`NAC.bindAction(el, handler, ctx)` は、クリックの処理関数をつなぐ、
仕様に適合したやり方です。処理関数が走ったあと (同期、例外、Promise の
いずれでも)、`nac:action:succeeded` (または `:failed`) を自動で出します。
解除用の関数を返します。ホストが対応しているときは、素の
`addEventListener('click', ...)` ではなくこれを使ってください。
ブラウンフィールドのコードは、これまでどおり手動でイベントを出し続け
られます。

<!-- u f3cb221e90bf | 16 16 5.1.3 Field editor (v2.3) | heading | heading -->
### 5.1.3 フィールド編集器 (v2.3)

<!-- u d53a2b25eb60 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
`NAC.edit_field(nac_id)` は、人 (または本人の代わりのエージェント) が
任意のテキスト欄をワープロ風の道具で編集できるモーダルを開きます。

<!-- u 7bdd9e99f71e | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
このモーダルは `plugin_slug='nac_editor'` として、NAC3 から呼べる次の
動詞を伴って登録されます。

<!-- u 223097f9e322 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
| 動詞 | 効果 |
|------|--------|
| `select_word` | カーソル位置の単語を選ぶ |
| `select_sentence` | カーソル位置の文を選ぶ |
| `select_all` | 編集器の中で ctrl-A |
| `replace` | 選択範囲を与えた文字列で置き換える |
| `delete_selection` | 今の選択範囲を取り除く |
| `ai_correct_syntax` | 今の値を、システムプロンプト "fix grammar + spelling, return only fixed text" とともに LLM 仲介系へ POST し、値を応答で置き換える |
| `save` | 元の欄へ書き戻し、input と change のイベントを送り、閉じる |
| `cancel` | 破棄して閉じる |

<!-- u 9b5784a95c17 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
Esc で閉じます (取消)。Ctrl/Cmd+Enter で保存します。覆いの背景を
クリックすると取消です。

<!-- u 4a9ebc2b57dd | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
仕様の 13 節が v2.3 でこの契約を正式に定めます。v2.2 のランタイムは、
採用者が今日つなげられるよう、動く参照実装を出しています。どの
フィールドでも次の方法で使えます。

<!-- u 8aff4d81ab57 | 17 17 5.1.4 Action payload + invoke (v2.3) | heading | heading -->
### 5.1.4 動作のペイロード + invoke (v2.3)

<!-- u 8dbd703fb6af | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
NAC v2.2 の動作はクリックして終わりです。エージェントが
`NAC.click(id)` か `NAC.click_by_verb(plugin, verb)` を起こし、ホストは
自分の仕事をします。これは動詞と状態の動作 (`save`、`cancel`、
`submit`、`delete`) では成り立ちますが、動作がエージェントからの
**データ**を必要とするときに崩れます -- `utter(text)`、
`search(query)`、`send_message(body)`、`upload(file)`、
`schedule(date)`、`translate(text, target_lang)`。ホストには、合成
クリック経由でエージェントのペイロードを受け取る手段がありません。

<!-- u 121175aff245 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
v2.3 はこの隙間を埋めます。契約は足し算です。クリック型の動詞は
これまでどおり動き続けます。

<!-- u 1e70a9ba51ec | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.invoke` は、ホスト要素の上に `nac:action:requested` の
`CustomEvent` を送ります (document まで浮上します)。中身は次のとおり
です。

<!-- u af505024f97e | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
ホストは `nac:action:requested` を聞き、ペイロードを処理し、同じ
`request_id` を detail に入れて `nac:action:succeeded` (または
`nac:action:failed`) を出します。ランタイムは `request_id` で対応づけ、
エージェントの Promise を解決します。

<!-- u abc54909999b | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
既定の待ち時間は **30 秒**です (クリックは 5 s)。`opts.timeout` で
変えられます。期限切れのとき Promise は
`NacError('timeout', ...)` で拒否されます。クリックと同じく、期限切れは
本当の失敗を意味します。別の経路で副作用の証拠を持っていない限り、
呼び出し側はそう扱わなければなりません。

<!-- u f20ea060f5a1 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.utter(id, opts)` は、ペイロードを運ぶ動詞のうち最もよく使うものの
ための手軽な近道です。次と同等です。

<!-- u 494cdb0b8183 | 18 18 Manifest declaration | heading | heading -->
#### マニフェストでの宣言

<!-- u 237fe9674ed4 | 18 18 Manifest declaration | prose | prose -->
ペイロードを運ぶ動作は、追跡と道具立てのために、そのペイロードの
スキーマをマニフェストの項目で宣言します。

<!-- u 6332c86c203d | 18 18 Manifest declaration | prose | prose -->
`payload_schema` は **v2.5 の時点では参考情報**であり、参照ランタイムは
これをまったく読みません。この項目はマニフェストで受け入れられ、
`NAC.manifest()` に載って運ばれ、何にも照らして検証されません。
`NAC.STRICT_VALIDATION` -- その既定値は確かに 2.3.0 で `true` に
変わりました -- が覆うのはマニフェストと DOM の役割に関する検出結果
だけで、ペイロードを覆ったことはありません。したがってエージェントは、
スキーマが宣言されているからペイロードが検査されたと考えてはなりません。
今日ただ一つ行われる検証は、エージェントが送る前に自分で行うものです。

<!-- u 5f7dd2251b4c | 18 18 Manifest declaration | prose | prose -->
スキーマは意図的に単純です (JSON-Schema の形をした部分集合)。ランタイム
が完全な JSON-Schema 検証器を同梱せずに検証できるようにするためで、
強制を入れる日のための設計意図もそのままです。

<!-- u ae2f311ea77f | 18 18 Manifest declaration | prose | prose -->
この節の以前の改訂は、2.4 リリースに向けて、スキーマの文法を形式化し、
強制をデフォルトにすると約束していた。**それは 2.4 では起こらず、2.5
まで起こらなかった。** その文は日付を打ち直すのではなく削除される。バ
ージョン番号を付けた約束がそのバージョンを過ぎても立ったままだと、エ
ージェントはそれを頼れる機能として読むからだ。**2.7.0 以降、この問い
は開いてはおらず、閉じている**。`payload_schema` は情報用のままで、そ
の強制はプロトコルの一部ではなく、13 節の行が決定とその理由を記録す
る。エージェントはこの欄を、ホストが何を期待しているかの「文書」とし
て読むのであって、誰かが検査した保証としては決して読まない。

<!-- u a8a904fe4f7c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading | heading -->
#### 無効状態の意味 (alpha.2 から来た v2.3 の緊急修正)

<!-- u 1c4abe1b856c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
`NAC.invoke` は、対象の要素に `disabled` または
`aria-disabled='true'` が付いていても拒否しません。HTML の `disabled`
属性は UI のクリック止めです。`invoke` はペイロードを運ぶ論理的な要求で
あり、合成クリックではありません。UI の状態に応じて invoke を断る必要の
あるホストは、`nac:action:requested` の受け手の中でそれを行い、意味の
ある誤りコードを付けて `nac:action:failed` を出さなければなりません。

<!-- u 6840d6a4d6c1 | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
対して `NAC.click` は、無効な要素では今も拒否します (クリックの意味は
保たれます)。テストの網羅: `runtime/test/v23-invoke.mjs` T7/T8/T9。

<!-- u 81d52460e217 | 20 20 Conformance: hosts that support invoke MUST | heading | heading -->
#### 適合: invoke に対応するホストがしなければならないこと

<!-- u 55f1c3270fad | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
1. マニフェストの項目で `actions[].payload_schema` を宣言する。
2. `nac:action:requested` を聞く (または `detail.action_id` +
   `detail.verb` で絞る汎用の受け手を使う)。
3. 処理のあとに `nac:action:succeeded` を -- `detail.request_id` を
   そのまま返して -- 出す。失敗した場合は `nac:action:failed` を
   (`detail.error` にコードを入れて) 出す。
4. 受け取っていない `request_id` を持つ `:succeeded` のイベントを
   決して出さない (同時に走る呼び出しの混線を防ぎます)。

<!-- u baa88e13de62 | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
invoke に対応しないホストは、`NAC.click()` と
`NAC.click_by_verb()` のもとで変わらず動き続けます。
`actions[].payload_schema` の項目を持たないホストに対して
`NAC.invoke()` を呼ぶエージェントは、それでも `request_id` を受け取り
ますが、ランタイムは配達を保証できません。待ち時間は 30 s で切れます。

<!-- u eeaad94068b6 | 21 21 Why this matters | heading | heading -->
#### これが大事な理由

<!-- u 282e3ea6a073 | 21 21 Why this matters | prose | prose -->
エージェントに向いた面の全体が、「ボタンの一覧」ではなく「ボタンの
一覧 + 構造化された入力」になります。音声の広告が NAC.invoke で
呼べるようになります。検索欄が NAC.invoke で呼べるようになります。
ファイルの送信が NAC.invoke で呼べるようになります。同じ手順、同じ
来歴、同じ受領の意味です。

<!-- u 828f3eb13a49 | 21 21 Why this matters | prose | prose -->
最初の参照採用者は **Atlas Pro** です。その要素
`atlas_pro_ad.mic` は、動詞 `listen` (クリックのみ、既存) と `utter`
(ペイロードあり) の両方を宣言しています。どちらの場合も同じ
`/parse` + `/tts` の会話の輪が動かします。音声認識を持つエージェントは
`listen` を呼び、自前の言語モデルを持つエージェントは `utter` を
呼びます。

<!-- u 3e2476dc9b6d | 22 22 Forward modalities (anticipated, no spec change required) | heading | heading -->
#### これから来る様式 (想定済み、仕様の変更は不要)

<!-- u 96e747f48094 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
`invoke` は意図的に様式を問いません。将来の入力の系統が、契約を壊さずに
差し込めるようにするためです。

<!-- u 7b40b2227261 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
| 様式 | 動詞 (素案)           | ペイロード (素案)                                |
|----------|-----------------------|--------------------------------------------------|
| テキスト | `utter`               | `{text, lang?}`                                  |
| 検索     | `search`              | `{query, scope?, limit?}`                        |
| ファイル | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| 画像     | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| 動画     | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| 予定     | `schedule`            | `{datetime, duration_min, attendees?}`           |
| コード   | `apply_diff`          | `{file_path, unified_diff}`                      |
| 音声     | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
どの様式も、同じ `nac:action:requested` -> `nac:action:succeeded` /
`:failed` のイベント手順、同じ `request_id` による対応づけ、同じ
待ち時間の意味に従います。ランタイムは小さいままで、動詞の語彙は
ホストとエージェントのあいだの取り決めで育ちます。手軽な近道
(`NAC.utter`、`NAC.search`、`NAC.watch` など) は、どれも `invoke` の
薄い包みなので、仕様を書き直さずにあとから足せます。

<!-- u 0b074c9e1737 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading | heading -->
### 5.1.5 shadow DOM の解決 -- 開いた根 (v2.3)

<!-- u 1636464273f9 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose | prose -->
ランタイムは、開いた shadow の根を再帰的にたどって `data-nac-id` の
参照を解決します。ページは `attachShadow({mode:'open'})` で Web
Components を取り付け、shadow の木の中の要素に `data-nac-*` 属性を
置けます。そして NAC3 のどの呼び出し側 (`NAC.click`、`NAC.fill`、
`NAC.invoke` など) も、対象を透過的に解決します。

<!-- u b3a1385f2a5d | 24 24 Resolution algorithm | heading | heading -->
#### 解決の手順

<!-- u 9b00de664df3 | 24 24 Resolution algorithm | prose | prose -->
セレクタ `S` (たいていは `[data-nac-id="..."]`) を、根 `R`
(たいていは `document`) に対して解くとき:

<!-- u 5f20e7f1e3d3 | 24 24 Resolution algorithm | prose | prose -->
1. `R.querySelector(S)` -> null でなければ、すぐに返す。
2. `R` のすべての子孫 `el` について:
   - `el.shadowRoot` が null でなければ (つまり開いた shadow の根)、
     `R := el.shadowRoot` として深さ +1 で再帰する。
   - そうでなく、`el.nac3` が `query` メソッドを備えたオブジェクト
     なら、委譲する (5.1.6 節を参照)。
3. 再帰は**深さ 10 段で打ち止め**です。10 より深い対象には届かず、
   呼び出し側は `code='not_found'` を受け取ります。この上限は、病的な
   探索を防ぐためにあります。実際には、本番のコードが 3-4 段より深く
   shadow を入れ子にすることはありません。
4. 探索は DOM の順の幅優先です。入れ子の shadow より先に兄弟を見ます。
   最初に一致したものが勝ちます。

<!-- u bde7cd44c2f1 | 25 25 Event propagation | heading | heading -->
#### イベントの伝播

<!-- u 872114c02287 | 25 25 Event propagation | prose | prose -->
shadow の根の内側にいるホストが出すイベントは、document の階層の
受け手に届くよう `composed: true` を設定しなければなりません。NAC3 の
ランタイムは、自分の出すイベントをすべてすでに `composed:true` で
出します。`nac:*` のイベントを手で出すホストのコードにも同じ責任が
あります。`composed:true` がないとイベントは shadow の境目で止まり、
ランタイムの対応づけの仕組みは決してそれを見ません。

<!-- u 4fd85059ee08 | 26 26 Author responsibility | heading | heading -->
#### 部品を書く人の責任

<!-- u fa8b14bc2a42 | 26 26 Author responsibility | prose | prose -->
部品を書く人がする必要があるのは次のことです。

<!-- u 29626dc95548 | 26 26 Author responsibility | prose | prose -->
1. shadow の根の内側で操作できる要素に `data-nac-id`、
   `data-nac-role`、`data-nac-action` を置く。
2. NAC3 の契約を知らせるためにホストが出す独自イベントには
   `composed:true` を設定する (`nac:action:succeeded`、
   `nac:field:changed` など)。
3. shadow の中に閉じておきたい要素には `<slot>` を使わない -- slot に
   差し込まれた節点は light DOM に住み、そこで解決されます。

<!-- u 818fc31bb7f1 | 26 26 Author responsibility | prose | prose -->
開いた shadow の根には、マニフェストの手がかりもランタイム側の有効化も
要りません。解決は自動です。

<!-- u 465f7ae635af | 27 27 Reference implementation | heading | heading -->
#### 参照実装

<!-- u 2a8c8ecad562 | 27 27 Reference implementation | prose | prose -->
参照ランタイムは、探索を行う二つの内部補助、
`_deepQuery(selector, root)` と `_deepQueryAll(selector, root)` を
備えています。公開の補助 `NAC.click`、`NAC.fill`、`NAC.invoke`、
`NAC.describe` などは、すべて深い方の変種を通ります。

<!-- u cce9bcee3ad4 | 28 28 Demos and tests | heading | heading -->
#### デモとテスト

<!-- u 3d3ef999b0ae | 28 28 Demos and tests | prose | prose -->
- `example-v23-shadow-open.php` -- 1、2、3 段に入れ子にした開いた
  shadow のデモ。
- `runtime/test/v23-shadow.mjs` T1-T3、T10 -- 深さの上限も含む
  単体の網羅。

<!-- u 27cadaa47199 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | heading | heading -->
### 5.1.6 shadow DOM の解決 -- 閉じた根、自発的な開示 (v2.3)

<!-- u e1bdc1f1cb70 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | prose | prose -->
閉じた shadow の根 (`attachShadow({mode:'closed'})`) は、部品を書いた
人のコードの外からは不透明です。これはブラウザの安全の境目であり、
NAC3 の決めごとではありません。部品を書いた人が下の契約によって
自発的に問い合わせ可能な面を開示しない限り、NAC3 は中に届きません。

<!-- u cc5e4a5b830e | 30 30 The `el.nac3` interface contract | heading | heading -->
#### `el.nac3` のインターフェース契約

<!-- u 76ac0cb03f1e | 30 30 The `el.nac3` interface contract | prose | prose -->
カスタム要素は、`nac3` という名前のゲッターを通して、自分のホストに
インターフェースのオブジェクトを出してもよいです。

<!-- u 9d8b08a63d0f | 30 30 The `el.nac3` interface contract | prose | prose -->
部品は、そのゲッターを実装することで参加します。参加しない部品は NAC3
の呼び出し側から手が届かないままです (ブラウザの意図どおり、内部は
私的なままです)。

<!-- u d267ac2618bd | 31 31 Resolution semantics | heading | heading -->
#### 解決の意味

<!-- u d5f238d3820d | 31 31 Resolution semantics | prose | prose -->
`_deepQuery(selector)` のあいだ、`el.shadowRoot === null` である
訪れた各要素 `el` について:

<!-- u 3955816b33aa | 31 31 Resolution semantics | prose | prose -->
1. `typeof el.nac3 === 'object'` であり `el.nac3.query` が関数なら、
   ランタイムは `el.nac3.query(selector)` を呼びます。
   - 返り値が Element -> 解決。
   - 返り値が `null` -> この shadow では一致なし。
   - 返り値がそれ以外 -> `nac:shadow_protocol_violation` を出して
     (ホストごとに一度) 飛ばす。
   - 例外を投げる -> `nac:shadow_blocked` を出して (理由
     `'exposure_threw'`、ホストごとに一度) 飛ばす。
2. そうでなく、`el.hasAttribute('data-nac-shadow') === true` で属性の
   値が `'closed'` であり、かつ `nac3` のインターフェースが無い場合、
   ランタイムは `nac:shadow_blocked` を出します (理由
   `'not_exposed'`、ホストごとに一度)。これは「私は意図して閉じた
   部品です」という診断の合図への、書いた人の参加です。
3. それ以外: その要素は、shadow の根を持たない普通の light DOM の
   要素として扱われます。

<!-- u 75f86a587f3d | 32 32 Error event detail shapes | heading | heading -->
#### 誤りイベントの detail の形

<!-- u d89cbc6658d3 | 32 32 Error event detail shapes | prose | prose -->
`nac:shadow_blocked` の detail:

<!-- u c01abbbc2bac | 32 32 Error event detail shapes | prose | prose -->
`nac:shadow_protocol_violation` の detail:

<!-- u cdc7ee5d5dc1 | 32 32 Error event detail shapes | prose | prose -->
どちらのイベントも浮上し (`bubbles: true`)、shadow の境目を越えます
(`composed: true`)。重複の除去はホストごとで、ランタイムが持つ WeakSet
によります。同じホストが各イベントを出すのは**ページの読み込みごとに
多くて一度**です。

<!-- u 5fd63d2eb19d | 33 33 Why voluntary | heading | heading -->
#### なぜ自発的なのか

<!-- u 64413da3b9b6 | 33 33 Why voluntary | prose | prose -->
閉じた shadow の不透明さはブラウザが強制します。NAC3 が自発的でない
仕組みを定めたとしても、ブラウザがそれを阻みます。自発的な開示は、
エージェントから見た公開の面をどう見せるかの全権を、部品を書いた人に
残します。

<!-- u 374ef204681b | 33 33 Why voluntary | prose | prose -->
代償は部品ごとの参加です。見返りは、NAC3 に適合したエージェントが、
閉じた shadow の部品を含むデザインシステム (Salesforce Lightning、
GitHub Primer の一部の部品、安全に関わるウィジェット) に対して、部品
ごとの変換コードなしに働くことです。

<!-- u 08aa8d40de06 | 34 34 Demos and tests | prose | prose -->
- `example-v23-shadow-closed.php` -- 肯定の例
  (`<todo-card-closed-exposed>`) と否定の例
  (`<todo-card-closed-blind>`) を並べ、判定の枠と生のイベント記録を
  添えたもの。
- `runtime/test/v23-shadow.mjs` T4-T9 -- 誤りイベントのすべての系統と
  重複除去の意味を覆う単体の網羅。
- `guides/SHADOW_DOM_CLOSED.md` -- 書く人のための手引き。

<!-- u 230b5b4555fa | 35 35 5.1.7 Auth-aware capabilities (v2.3) | heading | heading -->
### 5.1.7 権限を意識した能力 (v2.3)

<!-- u eb36568e63b4 | 35 35 5.1.7 Auth-aware capabilities (v2.3) | prose | prose -->
NAC3 v2.3 は、動作ごとに必要な能力をマニフェストで宣言できるようにし、
それで `NAC.click` と `NAC.invoke` を送出の前に止めます。エージェントは
サーバー側で失敗する往復ではなく、速い拒否
(`code='capability_required'`) を受け取ります。

<!-- u 3394e13a69f2 | 36 36 Manifest declaration | prose | prose -->
能力の要求は、要素の階層か動詞の階層に付きます。両方ある場合は動詞の
階層が勝ちます。

<!-- u ed181c92022d | 36 36 Manifest declaration | prose | prose -->
AND の意味 (「利用者はこれらの能力をすべて持つ必要がある」) にしたい
ときは、止めのかかった動作を別々に宣言するか、
`nac:action:requested` の受け手の中でホスト側で組み立ててください。

<!-- u 41895cfbb955 | 37 37 Public API | heading | heading -->
#### 公開 API

<!-- u 5c22e765201e | 37 37 Public API | prose | prose -->
`setCapabilities` は集合を丸ごと置き換えます (ログインやセッションの
更新で使います)。`grantCapability` / `revokeCapability` は少しずつ
変えます。`userCapabilities` は今の状態の写しの配列を返します。
`setCapabilities(null)` は集合を空にします。

<!-- u 519e43ca0c04 | 37 37 Public API | prose | prose -->
ホストは、利用者の役割が変わるたびにこれらを呼びます。集合は
ランタイムの中に住み、マニフェストの読み直しは要りません。

<!-- u 4147b564fd7d | 38 38 Gate semantics | heading | heading -->
#### 止めの意味

<!-- u b7a3a617e58d | 38 38 Gate semantics | prose | prose -->
送出の前に、`NAC.click(id)` と `NAC.invoke(id, payload)` は対応する
マニフェストの項目 (要素 + 動詞) を引き、`requires_capability` を読み、
`_hasCapability` を呼びます。

<!-- u 55539817baee | 38 38 Gate semantics | prose | prose -->
- 要求の宣言なし -> 通す。
- 要求が宣言され、今の集合がそれを満たす -> 通す。
- 要求が宣言され、今の集合がそれを満たさない ->
  `NacError('capability_required', ...)` で拒否し、かつ
  `detail.reason='capability_required'` を付けて
  `nac:command:rejected` を出す。

<!-- u 61bc21f3c289 | 38 38 Gate semantics | prose | prose -->
この止めは、`click` では `not_found` / `disabled` / `hidden` の検査の
あとに走ります。いちばん具体的な失敗が表に出るようにするためです。
`invoke` では、要求のイベントが出る前に止めが走ります (ホストは
権限のない試みを決して見ません)。

<!-- u 03badbc3eb0d | 39 39 Why this matters | prose | prose -->
止めがなければ、`NAC.click('finance.delete')` を呼ぶエージェントは、
成功するか (権限の止めがまったくない -> 安全の穴)、数秒後にサーバー側
で 403 とともに失敗するかのどちらかです。止めがあれば、エージェントは
能力が足りないことを同期的に知り、ふさわしく振る舞えます (別の流れを
求める、権限の引き上げを頼む、制約を利用者に見せる)。

<!-- u e2ef7786fa19 | 39 39 Why this matters | prose | prose -->
これはサーバー側の権限確認を補うもので、置き換えるものでは
ありません。ホストは権限をサーバーで強制し続けなければなりません。
クライアント側の止めは使い勝手の改善と意図の階層の合図であり、安全の
境目ではありません。

<!-- u cda6b9e803c0 | 40 40 Demos and tests | prose | prose -->
- `runtime/test/v23-capabilities.mjs` -- 集合の設定と取得、付与と
  取り消し、クリックの止め、invoke の止め、動詞の階層と要素の階層の
  解決、OR の意味、null での空化、不正な入力の拒否、止めのない動作の
  回帰を覆う 17 の確認。

<!-- u 79530c72b823 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | heading | heading -->
### 5.1.2 厳格な検証の切り替え (v2.2、既定値は v2.3 で反転)

<!-- u 7206e583b3eb | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
`NAC.STRICT_VALIDATION` (真偽値)。`true` のとき、`NAC.register()` は
次のいずれかで `code='strict_validation'` と `findings` の配列を伴う
`Error` を投げます。

<!-- u 1f68e4a109ee | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `manifest_role_unknown` -- 項目の役割が正規の集合の外にある。
- `tab_id_manifest_role_drift` -- id は `^tab\.` に一致するが、役割が
  `'tab'` でない。
- `manifest_dom_role_mismatch` -- DOM に取り付いた要素の
  `data-nac-role` が、マニフェストの項目の役割と違う。

<!-- u c981b4852469 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
**既定値:**

<!-- u 1aa996774f91 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- **v2.2.x:** `false` (警告だけ)。採用者には移行の猶予が必要でした。
- **v2.3.x:** **`true`** (投げる)。移行の猶予は v2.2 の系統で閉じ
  ました。ずれを多く抱えたマニフェストを持つ採用者は、どの
  `register()` の呼び出しよりも前に
  `NAC.STRICT_VALIDATION = false` を置いて抜けます。
- **v3.0:** この切り替えは消えます (厳格が唯一の様式)。

<!-- u cf1e1b799422 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
ずれの検出結果を片づける手順は
`guides/MIGRATION_v2.2_to_v2.3.md` を見てください。

<!-- u cdd2e2a2034f | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
すべての非同期メソッドは、`code` が次のいずれかである `NacError` で
拒否します。

<!-- u 7cdfcbe3b161 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `not_found` -- 名前を挙げた要素、役割、動詞が DOM にない。
- `invalid` -- 引数の形が違う。
- `disabled` -- 要素に `disabled` または `aria-disabled='true'` が
  ある (`NAC.click` だけ。`NAC.invoke` は v2.3 の緊急修正以降もう
  検査しません。5.1.4 節を参照)。
- `hidden` -- 要素が画面の外、`aria-hidden='true'`、または大きさが
  ゼロ。
- `capability_required` -- マニフェストが `requires_capability` を
  宣言し、今の `NAC.userCapabilities()` の集合がそれを満たさない
  (v2.3、5.1.7 節を参照)。
- `timeout` -- 副作用は送られたが、適合の受領イベントが 5 秒以内に
  来なかった (`invoke` では 30 秒)。**期限切れは本当の失敗を意味し
  ます**。処理関数が固まったのかもしれず、受領がつながれていなかった
  のかもしれず、通信の競合が起きたのかもしれません。別の経路で副作用の
  証拠を持っていない限り、呼び出し側は期限切れを失敗として扱わなければ
  なりません。

<!-- u d50c9290e353 | 42 42 5.2 Introspection | heading | heading -->
### 5.2 内省

<!-- u 68e75bf70e68 | 43 43 5.3 Data tables (since 2.1) | heading | heading -->
### 5.3 データ表 (2.1 以降)

<!-- u e835e9440f25 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
データ表の原語は、中核のランタイム (`js/nac.js` / `@nac3/runtime` の
`nac.mjs`) の一部では**ありません**。ブラウンフィールド向けの拡張
モジュール `js/nac-v2-extensions.js` (`@nac3/runtime/extensions` として
公開) に入っており、読み込まれたあとで同じ `window.NAC` の
オブジェクトに取り付きます。`dt_*` の面を得るには、中核のランタイムの
あとで拡張モジュールを読み込んでください。

<!-- u 1702f2abb7ea | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
以下のメソッドは、拡張モジュールが読み込まれているときだけ存在します。
中核だけのランタイムで呼ぶと何も起きない / `undefined` が返ります。

<!-- u ebe9fa027ecd | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
データ表は `subkind` を持ちます。

<!-- u 731086aa49b1 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
- `collection` -- 順序のある行で、任意で取引的な確定を伴います。請求書
  の明細、買い物かごの品、記録の行に使います。
- `matrix` -- 行 x 列の格子で、どの升にも値があります。権限の表、時間
  割の格子に使います。
- `matrix-singletree` -- 各行が一本の木に畳まれる行列 (まれ)。

<!-- u bf57d7617b5a | 44 44 5.4 Strict resolution + disambiguation (v2.4) | heading | heading -->
### 5.4 厳格な解決 + 曖昧さの解消 (v2.4)

<!-- u 5ce8d66447ea | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
NAC3 v2.4 は、id、動詞、修飾子、ラベルの解決を**厳格**にします。要求を
単一の DOM 要素に解決する動詞 -- `click_by_verb`、`tab` (引数一つの
形)、`tab_by_label` -- はもう当て推量をしません。要求が候補ゼロ、
または一つより多くに解決したとき、ランタイムは候補の一覧を載せた
`NacError` を投げ、かつ `nac:disambiguation_requested` のイベントを
出します。黙って最初の近いものへ送ることはしません。

<!-- u 1360c72f2adf | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
これが**沈黙の被害ゼロ**という不変条件です。これは支援ソフトウェアと
エージェントの呼び出し側のためにあります。そこでは、回復の道のないまま
黙って誤った要素へ送ることは、安全上の妨げになります。2.4 より前の
緩い挙動 -- 部分文字列の `indexOf` による代替で最初の近いものに
解決していた -- は取り除かれました。

<!-- u 61c212ab5c75 | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
> 後方互換性: v2.4 は*契約の挙動*の変更です。すでに曖昧さのない引数を
> 渡していたコードの道筋は、変わらず動き続けます。緩い `indexOf` の
> 代替に頼って最初の近いものに解決していたコードの道筋は、これからは
> 例外を投げます -- そう設計しています。

<!-- u 9ded25436c09 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | heading | heading -->
#### 5.4.1 修飾子の厳格な一致 (`click_by_verb`)

<!-- u 03e301b58109 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`click_by_verb(plugin, verb, opts?)` は、`data-nac-action="<verb>"` を
共有する DOM の節点の中から選びます。`opts.qualifier` (文字列) が
与えられたとき、要素が一致するのは、その `data-nac-id` が次を満たす
**場合だけ**です。

<!-- u 3c202d4daa0e | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
つまり、id が厳密に等しいか、区切り `__` のあとに錨を下ろした接尾辞で
あること。**部分文字列への代替はありません。**単に id の部分文字列で
あるだけの修飾子 (等しくなく、錨を下ろした `__suffix` でもないもの) は
一致**しません**。

<!-- u a814e14491fc | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
- 一致 0 件 -> `NacError('no_matching_instance', ...)` を投げる。
- ちょうど 1 件 -> 解決してクリックする。
- 1 件より多い -> `NacError('ambiguous_qualifier', ...)` を投げる。

<!-- u 4218e75d95da | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`opts.qualifier_ordinal` (数) は、修飾子の一致を通さずに、その動詞を
共有する DOM 要素すべての中から位置で選びます。

<!-- u d62dc6b56ca3 | 46 46 5.4.2 Strict id resolution (`tab`) | heading | heading -->
#### 5.4.2 id の厳格な解決 (`tab`)

<!-- u 1a464a4756f3 | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
`tab(plugin, id)` の引数一つの形: DOM 内の `data-nac-id` の厳密な一致が
勝ちます。そうでなければ、ランタイムは id が `id + "__"` で始まる
実体を探します。

<!-- u 2cae0a8b088f | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
- 修飾された実体 0 件で厳密な id もない -> `no_matching_instance`。
- ちょうど 1 件 -> 解決する。
- 1 件より多い -> `ambiguous_tab` (修飾された完全な id を渡して
  ください)。

<!-- u 9dd62e535c05 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | heading | heading -->
#### 5.4.3 ラベルの厳格な解決 (`tab_by_label`)

<!-- u 6bd19a3dd928 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | prose | prose -->
`tab_by_label(plugin, label)` は、人が読めるラベルをタブに解決します。
順に、マニフェストのラベルとの厳密な一致、マニフェストでのあいまい /
部分文字列の一致、DOM の文字列との厳密な一致、DOM の文字列との
あいまいな一致を試します。どの段でも一致が一つより多ければ
`NacError('ambiguous_label', ...)` を投げ、どの段も一致しなければ
`NacError('not_found', ...)` を投げます。出されたイベントの `reason`
の欄は、どの段が曖昧だったかを記録します
(`ambiguous_label_exact`、`ambiguous_label_fuzzy`、
`ambiguous_label_exact_dom`、`ambiguous_label_fuzzy_dom`、または
`no_matching_label`)。

<!-- u 4da1ef43f342 | 48 48 5.4.4 Error codes | heading | heading -->
#### 5.4.4 誤りのコード

<!-- u b30b09fb4fb9 | 48 48 5.4.4 Error codes | prose | prose -->
| `err.code` | 投げる側 | 意味 |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (修飾子)、`tab` | 修飾子 / id に一致する要素がない |
| `ambiguous_qualifier`  | `click_by_verb` | 修飾子に一致する要素が 1 つより多い |
| `ambiguous_tab`        | `tab`           | 修飾された `id__` の実体が 1 つより多く一致する |
| `ambiguous_label`      | `tab_by_label`  | ラベルに一致するタブが 1 つより多い (どの段でも) |
| `not_found`            | `tab_by_label`  | ラベルに一致するタブがまったくない |

<!-- u 2eacef367ba7 | 49 49 5.4.5 The `err.candidates` shape | heading | heading -->
#### 5.4.5 `err.candidates` の形

<!-- u d9e50d2513fb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
曖昧さの誤りはすべて `candidates` の配列を運びます。各候補はちょうど
次のとおりです。

<!-- u bc9f0faf0ccb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
`nac_id` はその要素の `data-nac-id` です。`label` は、まず
`aria-label` を優先し、次に端を落とした `textContent` (120 文字で
切る)、最後に `data-nac-id` へ退いて解決します。この一覧は DOM に
照らして検証されており、呼び出し側が選べる本物の要素を挙げます。
`NacError` は `candidates` を投げられた `Error` に合わせて入れるので、
`err.code`、`err.message`、`err.candidates` の三つがすべて埋まります。

<!-- u 652f14fc6baa | 50 50 5.4.6 The `nac:disambiguation_requested` event | heading | heading -->
#### 5.4.6 `nac:disambiguation_requested` のイベント

<!-- u 595fd49c77a0 | 50 50 5.4.6 The `nac:disambiguation_requested` event | prose | prose -->
厳格な解決の呼び出しが失敗するたびに (一致なし、または多すぎる)、
ランタイムは例外を投げる*ことに加えて*、`document` に
`nac:disambiguation_requested` の `CustomEvent` を送ります。この送出は
最善努力です。送出が失敗しても、ランタイムはやはり投げます。

<!-- u e258631d1e18 | 51 51 5.4.7 How a caller disambiguates | heading | heading -->
#### 5.4.7 呼び出し側の曖昧さの解き方

<!-- u 4277d2b1e5ff | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
候補の一覧 (`err.candidates` または `event.detail.candidates`) を手に、
呼び出し側は一つを選び、次のいずれかの方法でもう一度送ります。

<!-- u 874e8bd6dc4a | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
1. **完全な `nac_id`** -- `NAC.click(candidate.nac_id)`。これが正規の
   立て直しの道です。候補はすでに厳密な id を持っています。
2. **錨を下ろした `__suffix`** -- その実体の厳密な接尾辞を修飾子として
   `click_by_verb` に渡します。
3. **`opts.qualifier_ordinal`** -- その動詞を共有する要素の中から
   位置で選びます (DOM の順)。

<!-- u 830efd33c855 | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
手本となる例は `example-v24-disambiguation.php` です。契約は
`runtime/test/stage2-disambiguation.mjs` と
`runtime/test/stage7-strict-resolution.mjs` が覆っています。

<!-- u 9a85added5a4 | 52 52 6. Events | heading | heading -->
## 6. イベント

<!-- u 3a66eff18a73 | 52 52 6. Events | prose | prose -->
すべての動作は、決定的な完了のイベントを出します。ランタイムの
`NAC.click()` はこのイベントを待ち受け、出たときに解決します。

<!-- u 97fd131e3759 | 52 52 6. Events | prose | prose -->
| 役割 | 成功のイベント | 失敗のイベント |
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
### 6.1 イベントの detail の形

<!-- u 963657156129 | 53 53 6.1 Event detail shape | prose | prose -->
すべてのイベントの detail は、正規の id の欄に加えて `plugin` を
運びます。

<!-- u 1c1a163a8447 | 54 54 6.2 Emitting from a host handler | heading | heading -->
### 6.2 ホストの処理関数から出す

<!-- u e16fdbe62bd6 | 54 54 6.2 Emitting from a host handler | prose | prose -->
クリックの処理関数は、同期の副作用のあとに対応する成功のイベントを
出さなければなりません。

<!-- u 495a09517d94 | 54 54 6.2 Emitting from a host handler | prose | prose -->
仕事が非同期なら、解決したあとに出してください。仕事が失敗したら、
`{detail: {plugin, action_id, error: <message>}}` を付けて
`nac:action:failed` を出してください。

<!-- u 6edbabccfab8 | 54 54 6.2 Emitting from a host handler | prose | prose -->
v2.2 のランタイムは、`addEventListener` を包んで自動で出す
`NAC.bindAction(el, handler, ctx)` を提供する予定です。

<!-- u 7160fc51611b | 55 55 6.3 Why not use the click event itself? | heading | heading -->
### 6.3 なぜクリックのイベントそのものを使わないのか

<!-- u 1baa670f9949 | 55 55 6.3 Why not use the click event itself? | prose | prose -->
DOM の `click` のイベントは、処理関数が走る前に出ます。NAC3 の契約が
知る必要があるのは、クリックが始まった時点ではなく**副作用が終わった**
時点です。だから別のイベント群があります。

<!-- u 8c146906a8b5 | 56 56 7. Provenance | heading | heading -->
## 7. 来歴

<!-- u cda1f0fe1033 | 57 57 7.1 isTrusted | heading | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 57 57 7.1 isTrusted | prose | prose -->
`event.isTrusted` は、人が起こしたクリック (本物のマウス、本物の
キー、スクリーンリーダーからの起動) では `true` で、合成された
クリック (`element.click()`、自分で作った MouseEvent の
dispatchEvent、自動化) では `false` です。

<!-- u a62b76a788d4 | 57 57 7.1 isTrusted | prose | prose -->
NAC3 は、これを成功のイベントの `event.detail.is_trusted` で表に
出さなければなりません。安全に関わる動作 (支払い、削除) を行うホストは、
`is_trusted === true` を求めて合成クリックを拒んでもよいです。参照の
デモ `example-v20-full.php` には、この違いを示すボタンの組
(`v20_panel.istrusted_real` と `v20_panel.istrusted_fake`) が
あります。

<!-- u 99edfdf1816d | 58 58 7.2 HMAC-signed manifests | heading | heading -->
### 7.2 HMAC で署名したマニフェスト

<!-- u eaddcc19c68b | 58 58 7.2 HMAC-signed manifests | prose | prose -->
マニフェストは `provenance` の塊を持ってもよいです。

<!-- u a1e273bf09d9 | 58 58 7.2 HMAC-signed manifests | prose | prose -->
ランタイムは、マニフェストの安定した直列化 (署名そのものは除く) に
対して期待される HMAC を計算し、署名が合わないマニフェストを拒否
します。複数の借り手が同居する配置で、ある借り手が別の借り手の
マニフェストを偽るのを防ぐために使います。

<!-- u 42eadfcaf1d4 | 59 59 7.3 Threat model | heading | heading -->
### 7.3 脅威の想定

<!-- u e7fda825444a | 59 59 7.3 Threat model | prose | prose -->
脅威の想定の全体は `SECURITY.md` を見てください。短く言えば:

<!-- u e1934c89ce6b | 59 59 7.3 Threat model | prose | prose -->
- NAC3 は**利用者**を認証しません。それはあなたの認証の層の仕事です。
- NAC3 は**マニフェスト**を認証します (HMAC)。
- NAC3 は本物のクリックと合成されたクリックを区別します (isTrusted)。
  ホストは、敏感な動詞では後者を断れます。
- NAC3 は、利用者と同じ権限で走る悪意あるエージェントからは守りません。
  そのエージェントは、利用者ができることは何でもできます。

<!-- u 4f92477e8bbc | 60 60 8. Conformance levels | heading | heading -->
## 8. 適合の段階

<!-- u f5b96249fe7b | 60 60 8. Conformance levels | prose | prose -->
段階は **NAC3 Conformance Level 1**、**2**、**3** と書きます。段階の
名前は手順の名前ではありません。検証器、報告、適合の主張は、段階を
`api/latest/levels.json` で公開されている識別子
`nac3-conformance-level-<1|2|3>` で挙げなければならず、表示名で挙げては
なりません。8.1 節には、これらの段階が 2.5.0 より前に持っていた名前が
記録されています。

<!-- u d73a01bfbec7 | 60 60 8. Conformance levels | prose | prose -->
ページが **NAC3 Conformance Level 1** にあるのは、次のときです。

<!-- u c1930925a457 | 60 60 8. Conformance levels | prose | prose -->
- エージェントが操作できるべきクリック可能なウィジェットがすべて
  `data-nac-id` と `data-nac-role` を持つ。
- `data-nac-role="action"` を持つ要素はすべて、その副作用の **後に**
  `nac:action:succeeded` を発火する。**ただしその副作用が文書をアンロー
  ドするナビゲーションである場合を除く**。そこには「後」が無い。イベン
  トを発火する者も、それを聞く者も残らないからだ。そうした要素はナビゲー
  トする **前に** 発火してもよい (MAY) ——それがエージェントに確認の待機
  を許すものだ——し、バリデータは発火しないものを失敗ではなく「ナビゲー
  ト」として報告しなければならない (MUST)。(2.6 まではこの項目に例外が
  無かったので、アクションが素の `<a href>` リンクであるページはレベル 1
  に到達すること自体ができなかった。このプロジェクト自身のトップページに
  ある 39 のアクションのうち 31 がそうしたリンクである。参照バリデータは
  すでにそれらを分けて `unverified` と答えていた。足りていなかったのはこ
  の一文である。監査 N-38、2.7.0 で解決。)
- ページが `NAC.register()` で少なくとも一つのプラグインの
  マニフェストを登録する。
- 公表したすべての id について `NAC.click(id)` が働く。

<!-- u 8fea90259550 | 60 60 8. Conformance levels | prose | prose -->
ページが **NAC3 Conformance Level 2** にあるのは、さらに次のときです。

<!-- u 5e795ab46846 | 60 60 8. Conformance levels | prose | prose -->
- 自分の表面をマニフェストで **明示的に** 宣言する。DOM からの推測に任
  せず、公開されている二つの形のどちらでもよい。すなわち各項目に `role`
  を持つ `elements[]` ——これが 4 節の正規の形である—— か、従来からの
  `tabs[]` / `fields[]` / `actions[]` の配列である。(2.6 まではこの項目
  が従来の三つの配列だけを挙げていたので、4 節が記すとおりに書かれたペー
  ジは、その文面のままではレベル 2 を満たせなかった。このプロジェクト自身
  のトップページも含めてである——その二つのマニフェストは `elements[]` を
  使っている。監査 N-37、2.7.0 で解決。)
- 利用者に見えるすべてのラベルについて、NAC3 の 10 ロケールを覆う
  `label_i18n` を備えている。
- v2.0 のブラウンフィールドの原語を実装している: 範囲の木、
  一時的な捕捉、autoRegister.watch。
- `NAC.validate_global({probe: false})` を、重さ `error` の検出結果
  ゼロで通る。

<!-- u f9a2abaf6fbe | 60 60 8. Conformance levels | prose | prose -->
ページが **NAC3 Conformance Level 3** にあるのは、さらに次のときです。

<!-- u 31ae71ba8c81 | 60 60 8. Conformance levels | prose | prose -->
- HMAC で署名したマニフェストを持つ。
- 安全に関わる動詞について `isTrusted` を区別する。
- `NAC.validate_global({probe: true})` を検出結果ゼロで通る。

<!-- u c76a5cbd0d90 | 60 60 8. Conformance levels | prose | prose -->
NPM パッケージのコマンド (`npx nac3 validate <url>`) は、ページが
届いた最も高い段階を報告します。(パッケージは `nac3` と `nac` の
実行ファイルを備えます。どちらも同じコマンドに解決します。)

<!-- u 45c18bc89776 | 61 61 8.1 Historical level names (v2.5) | heading | heading -->
### 8.1 段階の歴史的な名前 (v2.5)

<!-- u e497f12e1675 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
2.5.0 より前、三つの段階は `NAC-1`、`NAC-2`、`NAC-3` と書かれていました。
それらの名前は手順の名前 `NAC3` からハイフン一つの違いしかないため、
「このページは NAC-3 適合である」と「このページは NAC3 を実装して
いる」を見分けられず、段階の報告を求められたエージェントには、
報告すべき一意な文字列がありませんでした。

<!-- u 4da6a2838062 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
古い名前は歴史的な別名として読めるまま残ります。
`api/latest/levels.json` は、それぞれを属していた段階の隣に
`legacy_display_name` として公開するので、2.5.0 より前に書かれた文書も
段階に対応づけられます。それらは規範では**ありません**。新しい本文、
検証器の出力、適合の主張は、段階の番号か公開された識別子を使います。

<!-- u 25cf5f341851 | 62 62 9. Versioning | heading | heading -->
## 9. バージョン付け

<!-- u f434370102cd | 62 62 9. Versioning | prose | prose -->
NAC3 は semver に従います。

<!-- u 21961e924493 | 62 62 9. Versioning | prose | prose -->
- **メジャー**の繰り上げ: 公開 API か通信の形式を壊す変更。採用者は
  コードを直します。
- **マイナー**の繰り上げ: 新しい機能で、後方互換。古いコードはそのまま
  動き続けます。
- **パッチ**の繰り上げ: 欠陥の修正、文書だけの変更。

<!-- u 354961fe88c7 | 62 62 9. Versioning | prose | prose -->
廃止の方針: バージョン `X.Y.0` で `@deprecated` と記された機能は、
`(X+1).0.0` より前には取り除きません。各版の案内は、すべての除去を
明示して記します。

<!-- u 6040a078d2c9 | 62 62 9. Versioning | prose | prose -->
NPM パッケージのバージョンは仕様のバージョンを映します。
`@nac3/runtime@X.Y.Z` は NAC3 vX.Y を実装し、その上に Z 回のパッチの
改訂が載ります。この例は意図して記号で書いてあります。この文に
具体的なバージョンを書くと次の版で古びるからで、実際この文書は、
パッケージがもう先へ進んだあとも長く `2.1.3` を抱えていました。

<!-- u db4793e191d0 | 63 63 9.1 Prereleases and dist-tags | heading | heading -->
### 9.1 プレリリースと dist-tag

<!-- u c525c183f446 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
プレリリースの尾を持つバージョン (`-alpha.N`、`-beta.N`、`-rc.N`) は、
この仕様の公開された版では**ありません**。約束する前に変更を試せる
ようにするために存在します。

<!-- u 06f01c7dd1c2 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
- **`latest` が指すのは、いつでも安定版だけです。** タグなしの
  `npm install @nac3/runtime` は、プレリリースの尾を持たない
  バージョンに解決しなければなりません。既定のまま入れた採用者が、
  うっかりプレリリースを受け取ることはありません。
- **プレリリースは、それ自身の dist-tag で公開されます** (`alpha`、
  `beta`、`rc`)。乗ることは明示的です: `npm install
  @nac3/runtime@alpha`。
- **プレリリースの中身はどれも約束ではありません。** そこで導入された
  どの面も、それを載せる安定版の前に変わったり消えたりしえます。
  10 節の安定の保証と 12 節の検出結果コードの保証は、安定版から
  始まります。
- **プレリリースは決して取り下げられず**、あとから `latest` に付け替え
  られることもありません。何が公開されたかの記録は読めるまま残ります。

<!-- u 5ff3ab15b820 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
参照ランタイムの正式なバージョンは `js/nac.js` の中の定数
`NAC.version` であり、データとしても公開されます。`api/latest.json` は
`stable` と `prerelease` の別々の指し手を持ち (どちらも `null` に
なりえます)、公開されるすべての産物が自分の `channel` の欄を持ちます。
安定した契約を要する利用側は、一つの欄を読んで拒否できます。解析する
バージョン文字列も、信じるタグもありません。

<!-- u 5f55983494b3 | 64 64 10. Validators | heading | heading -->
## 10. 検証器

<!-- u 2f3408ca1b03 | 65 65 10.1 Runtime: `NAC.validate_global()` | heading | heading -->
### 10.1 ランタイム: `NAC.validate_global()`

<!-- u ace4de89e478 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
生きた DOM と登録済みのマニフェストをたどり、**名前の付いた入れ物の
オブジェクト**を返します。条件ごとに一つの入れ物で、どれも検出結果の
配列です。2.5.0 以降、どの入れ物のどの検出結果も `code` と
`severity` を持つので、CI の組み込みはメッセージを解析せずにコードで
止められます。

<!-- u b70bb1413747 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
コード、その重大度、そしてそれぞれに何をすべきかは、
`api/latest/findings.json` の `global_buckets` の下にデータとして公開
されている。所見コードはパッチリリースをまたいで安定である。新しいコ
ードはマイナーの跳躍でのみ増え、あるコードが別の条件に再利用されるこ
とはない(12 節、約束 4)。最後の四つは 2.7.0 で加わり、バリデータに
探査を頼んだときにのみ報告される。

<!-- u 192d0942f2ba | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`gated` は所見のバケツではない。** 自分を開くものを宣言している要素
は、契約を破っているのではなく守っているのだから、`gated` は `ok`
からも `has_errors` からも、適合レベル 3 の「所見ゼロ」というしきい値
(8 節)からも外される。それでも報告するのは、検証レポートを読む
エージェントこそが、目に見えているその id には先にパネルを開く必要
があると知るべき当事者だからである。

<!-- u ffa48b4fd1d1 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`probe` オプション(2.7.0)。** `probe: false` が既定値であり、2.5 が
していたことの全部である。すなわち、登録されたマニフェストを DOM に存
在する id と突き合わせる、二つの一覧の比較だ。`probe: true` はさらに、
宣言された各要素を「操作できるか」と問う。その問いに答えるのが二つの
新しいグループである。`ambiguous` -- 同じ id が複数のノードに付いてい
て、`find()` が文書順で解決するため、マークアップを並べ替えるとエージ
ェントの振る舞いが変わる。`unreachable` -- 搭載されてはいるが
`aria-hidden="true"` の背後、`inert` の背後、あるいは表示されていない。
これはまさに `NAC.click()` が `NacError('hidden')` で拒むものだ。探査
は DOM と計算済みスタイルを読む。何もクリックせず、何も変更しない。
2.6 までの参照ランタイムはこの関数を「引数なし」で宣言し、`probe` を
完全に無視していた。そのため 8 節のレベル 3 の検査は、文が示唆する深い
検査ではなく、レベル 2 の検査をより厳しい閾値で行うものだった(監査
N-35、2.7.0 で解決)。

<!-- u ab93934bfc7f | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**2.5.0 より前の版は、これらの入れ物にコードを付けていませんでした。**
そしてこの節は、参照ランタイムが一度も返したことのない、平らな検出結果
の配列を説明していました (監査 N-14、N-34)。

<!-- u 656369a32729 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**2.5.0 での挙動の変更 (監査 N-33)。** 2.5.0 より前、この検証器の裏に
いる収集器は、マニフェストの旧来の群 (`actions`、`fields`、`tabs`、
`kpis`、`charts`、鍵は `nac_id`) だけを読み、4 節の正規の形
`elements: [{ id }]` を決して読みませんでした。そのため、文書どおりに
書かれたマニフェストに対しては `total_ids: 0` と報告し、宣言された
すべての要素を孤児として並べ、重複も、取り付いていない id も、慣習
違反も、まったく報告できず、それでも `ok: true` と答えていました。
2.5.0 からは両方の形を読みます。CI を `has_errors` で止めていた
ホストは、更新したあとに最初の失敗を見るかもしれません。それは
ずっとそこにあった真の指摘であり、新しい規則ではありません。

<!-- u 8cb460800177 | 66 66 10.2 CLI: `npx nac3 validate <target>` | heading | heading -->
### 10.2 コマンド: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
`validate_global` を包み、さらに HTML とマニフェストの整合の静的な
検査を足します。終了のコード:

<!-- u 54affecdb5b9 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
- `0` -- 設定した閾値以上の重さの検出結果がない。
- `1` -- 検出結果がある。
- `2` -- 対象そのものが読み込めなかった。

<!-- u 62c5dfe68407 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
CI で便利です: `npx nac3 validate ./dist/index.html --severity=error`。
パッケージはこのコマンドを `nac3` と `nac` の二つの実行名で出します。
あなたの PATH で他の道具とぶつからない方を使ってください。

<!-- u 01fa36c8d26c | 67 67 11. The system around NAC3 | heading | heading -->
## 11. NAC3 のまわりの仕組み

<!-- u 7ad464281bfd | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 は契約の層です。NAC3 に適合したページを音声で動くアプリに変える
には、ほかに次のものが必要です。

<!-- u 10116f319016 | 67 67 11. The system around NAC3 | prose | prose -->
1. **音声から文字への入り口** (ブラウザの SpeechRecognition、Whisper の
   API など)。
2. **LLM の仲介系**。利用者の文字列と、ページの `NAC.describe()` の
   写し、そして i18n の手がかりを受け取り、構造化された動作を出します:
   `[{kind: 'click', nac_id: 'X'}, {kind: 'fill', nac_id: 'Y',
   value: 'Z'}]`。`guides/LLM_WIRING.md` を見てください。
3. **チャットの client**。会話を保ち、動作を送り出します。参照は
   `js/nac-chat-client.js` です。
4. **文字から音声への出口**。話す返事のために (ブラウザの
   SpeechSynthesis、ElevenLabs など)。

<!-- u 400f6554acb4 | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 が標準にするのは、手順 2 の入出力の形だけです (`NAC.describe()`
の写しと、動作の形)。手順 1、3、4 は仕様の外です。好きなように組んで
ください。

<!-- u 8fdddb8efd47 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | heading -->
### 11.1 画面のない助手は仲介者を通る (v2.7)

<!-- u a1d3dbe29a30 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
画面を持たない相手 -- ウェブの自動音声応答、機器に埋め込まれた助手、
開いた頁をひとつも持たない音声ランナー -- も、同じ四つの部品を使う。
変わるのはちょうど二つだけで、どちらも新しい原始機能ではない。

<!-- u 53c30ad543d7 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
1. **手順 2 の入力はマニフェストである。** 写し取る頁がないので、能力
   のスナップショットは `NAC.describePlugin(slug)` と、`NAC.read` で
   読んだ宣言済みの状態になる -- `NAC.describe()` ではない。15.11 の
   ラベル、ヒント、引数、単位は、そのスナップショットを口に出せる
   ものにするためにあり、それがそれらの存在理由である。
2. **送出器は `NAC.call` / `read` / `subscribe` を使う。** 頁があれば
   `click` / `fill` / `tab` を使っていたところである。変わるのは動詞
   で、コントラクトは変わらない。

<!-- u 039f62950e37 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
手順 2 の出力は変わらない。同じ構造化された意図の形である。手順 1 と
4 -- 認識器と合成器 -- はこの仕様の外にとどまり、この節がそれらを中に
引き入れることはない。

<!-- u 2c54f0c053b4 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
向こう側のアプリケーションは、呼び出しが監査可能であるために、画面
なしの輪郭 (19 節) の中にいなければならない。文書もイベントの受け口も
なければ、出自の行を受け取る者が誰もいないので、19.4 は証人なしに
動くのではなく拒否する。

<!-- u 6e0906f8770c | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
参照: `demos/v27-headless-voice/voice-broker.mjs`。その冒頭には、実際
の導入が四つの部品のどれを差し替え、どれをそのまま使うのかが書いて
ある。所有者の決定 D-26 (2026-11-25) がこの扉を書き起こした。扉自体は
以前から存在していて、文書化されていなかっただけである。

<!-- u 9bd0d10006ac | 69 69 12. Stability guarantees | heading | heading -->
## 12. 安定の保証

<!-- u d448e3d3251d | 69 69 12. Stability guarantees | prose | prose -->
この仕様が約束すること:

<!-- u 299877632664 | 69 69 12. Stability guarantees | prose | prose -->
1. 1 節の正規の役割の集合は縮みません。マイナーの版で新しい役割が
   増えてもよいです。
2. 6 節のイベント群の名前は変わりません。マイナーの版で新しい
   イベントが増えてもよいです。
3. `NAC.click`、`NAC.fill` などの動詞は、マイナーの版で形を変え
   ません。`opts` に新しい任意の欄が現れてもよいです。
4. `validate_global` の検出結果のコードは、マイナーの版をまたいで別の
   条件に使い回されません。2.5.0 以降、この検証器のどの入れ物もコードを
   持ち、すべてが重さとともに `api/latest/findings.json` に公開されます。
   公開された二つの版を比べれば、使い回されたコードは、どのソースも
   読まずに見えます。

<!-- u 7401ca7e951e | 69 69 12. Stability guarantees | prose | prose -->
この仕様が約束**しない**こと:

<!-- u 0f44826d96f1 | 69 69 12. Stability guarantees | prose | prose -->
1. 誤りのメッセージの正確な言い回し (それらは i18n のカタログの
   文字列で、各言語版は動きえます)。
2. 要素を見つけるための DOM の戦略 (今日は `querySelector`。将来は
   もっと速い索引に移るかもしれません)。
3. マニフェストの内部の控えの配置。マニフェストは、ホスト側からは
   書き込み専用、エージェント側からは読み取り専用として扱ってください。

<!-- u a6934dd2b815 | 70 70 13. Open questions | heading | heading -->
## 13. 未解決の問い

<!-- u f9ce60b69c5c | 70 70 13. Open questions | prose | prose -->
これらは**ここで**、この節で追跡されます。前の版はこれを「未解決の問い
(別に追跡)」と題していながら、その「別に」がどこなのかを一度も言わず、
ほかの台帳はありませんでした。決定に至った問いは下の表を出て、影響する
節に入ります。具体的な提案になった問いは RFC を得て、それらは
[`rfcs/README.md`](rfcs/README.md) に索引され、手順は
[`CONTRIBUTING.md`](CONTRIBUTING.md) にあります。

<!-- u dcb4765e57ff | 70 70 13. Open questions | prose | prose -->
どの行も、最後に見直した版を持っています。読む人が、生きている問いと
捨てられた問いを見分けられるようにするためです。**どの行も目標の版を
持ちません。**日付のある約束がその日付を過ぎるのは、日付のない約束より
悪く、それは 5 節が `payload_schema` について犯していた誤りです。

<!-- u 7ba7f85b6358 | 70 70 13. Open questions | prose | prose -->
| 問い | 状態 | 最後の見直し | 今どうなっているか |
|----------|-------|---------------|-----------------|
| `data-nac-role="navigation"` は、いつかタブに解決すべきか。 | **決定: いいえ** | v2.5 | 2.2.0 で決まり、以来強制されています。接頭辞 `tab.` の id に役割 `navigation` が付くと `tab_id_manifest_role_drift` が立ち、`STRICT_VALIDATION` (2.3.0 以降は既定で `true`) のもとでは `NAC.register` が投げます。`tab_by_label` がタブを解決するのは `m.tabs[]` と `elements[role=='tab']` からだけです。`navigation` は目印の領域であり、切り替え式のパネルでは決してありません。1 節と 10 節を見てください。 |
| `NAC.click()` は相対の id (たとえば `'./save'`) を受け入れるべきか。 | **未解決、未実装** | v2.5 | 解決器は `data-nac-id` を厳密に突き合わせ、プラグインで範囲を限ります。活動中のもの、または `opts.plugin` のものです。その範囲の限りが、問いの求めていた場合をすでに覆っています (`NAC.click('save', {plugin:'invoice'})`)。したがって相対の書き方への圧力は低く、進行中のものもありません。これを決めるなら、id がランタイムに対して不透明だと宣言されている 2 節に、経路の文法を足すことになります。 |
| マニフェストは、プラグインをまたぐ継承 / 拡張を支えるべきか (基になるマニフェストを借り手が拡張する)。 | **未解決、次のメジャーの候補** | v2.5 | 未実装。**15 節と混同しないでください。**そこの「プラグイン拡張の契約」は v2.5 で出ており、backend への振り分けの仕組み (`registerPlugin` / `call` / `read` / `subscribe`) であって、マニフェストの継承ではありません。ここでの問いは、あるマニフェストが別のマニフェストから派生することで、2 節の id の一意性の規則に触れます。だからメジャーまで留保されています。 |
| `payload_schema` の強制は形式化して有効にすべきか? | **決定:いいえ -- 情報用のままとする** | v2.7.0 | 2.7.0 で決定(D-15)。三リリースにわたり開いたまま日付もなかったのちの決定である。重み順に三つの理由。(1) エージェントは、検査するホストと検査しないホストを見分けられない。したがって「一部の」ランタイムだけが強制するスキーマは、どのランタイムも強制しないスキーマより悪い。どちらの場合でもエージェントは送信前に検査しなければならず、それは 5 節がすでに告げていることだ。(2) 強制を有効にすると、すでに現場にあるすべてのマニフェストが更新時の拒否候補になる。この欄は 2.3 以降、受け取られはしても一度も検査されてこなかったので、誰のスキーマも正しくある必要がなかった。(3) 文法が JSON-Schema の形をした部分集合であるのは、まさにランタイムがバリデータを同梱せずに済むためであり、形式化はそれを台無しにする。ペイロードを検査したいホストは `nac:action:requested` のリスナーで行う。そこにはスキーマが持たないアプリケーションの文脈もある。 |
| `validate_global()` の検出結果は、公開されたカタログのコードを持つべきか。 | **決定: はい、2.5.0 で出荷** | v2.5 | どの入れ物のどの項目も `code` + `severity` を持つので、12 節の約束 4 は空集合ではなく本物の集合を覆うようになりました。五つのコードは `api/latest/findings.json` の `global_buckets` の下に公開され、生成器はそれらを手で書くのではなく、各入れ物を引き起こす試験用の材料から読み取ります。前の版は、2.5.0 以降コードを持っていた入れ物に `code: null` と書き、二つの主張を同じファイルで公開していました。その材料を作ることが、監査 N-33 を見つけた作業でもあります。検証器は、正規の形で書かれたマニフェストを見られませんでした。10.1 を見てください。 |

<!-- u 1ba12333695c | 71 71 13.5 Governance | heading | heading -->
## 13.5 運営

<!-- u 091136995f4a | 71 71 13.5 Governance | prose | prose -->
NAC3 は今のところ Yujin が世話をしています。仕様、文書、参照
ランタイムはすべて Apache-2.0 で公開されています。(2.5 より前、
二つのリポジトリの時代には、ランタイムは MIT と記されていました。
2026-05-23 の統合で、NAC3 のすべての産物にわたって Apache-2.0 に
揃えました。`LICENSE` と `runtime/LICENSE` を見てください。) Yujin は、
普及が中立な運営を正当づけるようになったときには、NAC3 を中立な
財団 (W3C のコミュニティグループ、Linux Foundation、または同等の業界の
団体) に移すと約束します。それまでは、仕様の変更は
`CONTRIBUTING.md` に記された RFC の手順に従い、公開 API や通信の形式に
関わる変更には、少なくとも 14 日の公開の意見期間を置きます。

<!-- u fd9fc738b52c | 71 71 13.5 Governance | prose | prose -->
採用者へ: Apache-2.0 で一様に許諾していることは、Yujin の会社としての
立場がどう変わっても、仕様とランタイムが生き残ることを保証します。
どちらも分岐でき、どちらも動かせ、どちらも配れます。今日も、私たちが
いなくなったあとも。この文書は、その生き残りへの道筋が暗黙ではなく
明示であるように、約束を記録しています。

<!-- u 4d62e1227df1 | 72 72 14. Reference implementation | heading | heading -->
## 14. 参照実装

<!-- u 52d4fad55b7e | 72 72 14. Reference implementation | prose | prose -->
正規の実装は、NPM パッケージ `@nac3/runtime` として配られる参照
ランタイムです。バージョンの規範の出どころはランタイム自身の定数
`NAC.version` であり、`api/latest.json` にデータとして公開されています
(9.1 節を参照)。この節は意図してバージョン番号を書き直しません。
パッケージがもう先へ進んだあとも `2.5.0-alpha.5` を抱えていたからで、
それは 5 節と 9 節から取り除いた古い例と同じ種類の欠陥です。中身は
次のとおりです。

<!-- u 65f8174ff33b | 72 72 14. Reference implementation | prose | prose -->
- `js/nac.js` -- 中核のランタイム。5 節の公開された命令形 + 内省の API
  (click/fill/select/tab、click_by_verb/tab_by_label、invoke/utter、
  edit_field、setCapabilities、syncPlugin、
  request_authority/confirm_action、
  registerPlugin/call/read/subscribe、narrate/context/tree、
  expect/diff、describe、validate_global、...)。パッケージの
  `main`/`module`/`browser` の入り口として公開 (`dist/nac.mjs`)。
- `js/nac-v2-extensions.js` -- 中核が読み込まれたあとで同じ
  `window.NAC` に取り付く、ブラウンフィールドとデータ表の原語。
  範囲の木、autoRegister、一時的な捕捉、HMAC、isTrusted の証明、
  i18n のカタログ (`t`/`locale`)、そして `registerDataTable` /
  `dt_*` のデータ表の一族すべて (5.3 節)。
  `@nac3/runtime/extensions` として公開
  (`dist/nac-v2-extensions.mjs`)。中核のランタイムは `dt_*` の面を
  持ち**ません**。得るにはこのモジュールを読み込んでください。
- `js/nac-chat-client.js` -- 音声と LLM と送り手をつなぐ、参照の
  チャット client。`@nac3/runtime/chat-client` として公開。

<!-- u 3267a25cd9bb | 72 72 14. Reference implementation | prose | prose -->
パッケージは `nac3` と `nac` の実行名でコマンドも出します
(`dist/cli.js`、10.2 節)。

<!-- u ada8333c036b | 72 72 14. Reference implementation | prose | prose -->
ほかの実装も歓迎します (native な自動化の実行系なら Python、組み込みの
エージェントなら Rust など)。拠りどころは仕様であって、JS のコードでは
ありません。

<!-- u 7f5696ea67d1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | heading | heading -->
## 15. プラグイン拡張コントラクト -- canvas + API の表面 (v2.5、v2.6 と v2.7 で拡張)

<!-- u 7d116da9b14a | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
1-14 節は、エージェントに関わる面が **DOM** であることを前提に
しています。番地を持つすべての要素は `data-nac-id` の属性を持ち、
すべての動詞は `el.click()` を通って起こり、状態の読み取りはすべて
`el.getAttribute(...)` から来ます。これは、外枠も中身も DOM の節点に
住むアプリでは成り立ちます。

<!-- u 0551bce3d392 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
面の一部が **canvas** であるアプリでは成り立ちません (LibreOffice /
Collabora Online、Figma、Excalidraw、Miro、自作のあらゆる WebGL の
編集器)。外枠は DOM のままでもよいのですが (ツールバー、ダイアログ)、
命令はしばしばアプリ自身の公開 API を通る必要があり (postMessage、
プラグインの SDK、スクリプトの橋)、状態は DOM からまったく読めない
こともあります。

<!-- u 72264fb0f469 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.5 は、NAC3 のプラグインがそうした面への振り分けの契約を自分で
宣言できるようにする、小さな原語の組を足します。ランタイムは特定の
アプリについて何も知らないままです。あるアプリとの話し方は、プラグイン
のマニフェストを読むことだけで覚えます。

<!-- u a0c38306ba57 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.6 はアプリケーションに到達する新しい手段を一切追加しない。15.4 の
バックエンドで既存のものはすでに網羅されている。追加されるのは、
プラグインがそれ自身のリポジトリで生きるために欠けていたもう半分である
-- エージェントが自分で登録していないプラグインをどう見つけるか
(15.10)、その動詞が何を受け取るかをどう理解するか (15.11)、postMessage
ではない本物のイベント源 (`emitter-listen`、15.4)、`sdk-call` に欠けて
いた二つの到達範囲 (`window` の外にある API オブジェクトと、位置指定の
引数)、観測対象を何も持たない観測者に対するフェイルクローズの規則、
そしてプラグイン自身のエラーのために宣言されたコード空間 (15.9)。v2.5
に対して書かれたマニフェストは変更を必要としない。

<!-- u eb9b5da3f8a1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.7 もプリミティブを足さず、マニフェストの項目も足しません。足すのは
15.12 です。どの表面が三つの扉のどれから入るのか、そしてなぜか -- 仮想
スクロールの表、地図、再生プレーヤー、埋め込み PDF、3D の場面を抱えて
来た採用者が、自分の事例を沈黙から推し量るのではなく、名前で見つけられ
るようにするためです。v2.5 や v2.6 のマニフェストの振る舞いは何も変わり
ません。

<!-- u 6d9a90384f28 | 74 74 15.1 Why a new primitive set | heading | heading -->
### 15.1 なぜ新しい原語の組が必要か

<!-- u a7e9cf90c978 | 74 74 15.1 Why a new primitive set | prose | prose -->
DOM しか知らない `NAC.click(id)` にできないこと:

<!-- u 38b34f7795c3 | 74 74 15.1 Why a new primitive set | prose | prose -->
- 砂箱に入った Collabora の iframe へ `Send_UNO_Command` の
  postMessage を送る。
- Figma のプラグインの砂箱の中で
  `figma.currentPage.selection = [...]` を呼ぶ。
- React の ref に対して `excalidrawAPI.setElements(...)` を呼ぶ。
- Collabora の今の選択で太字が有効かどうかを読む (ツールバーは
  映しますが、canvas は隠します)。

<!-- u 7495e48dfe8c | 74 74 15.1 Why a new primitive set | prose | prose -->
直し方は、`NAC.click` に backend を見分ける当て推量を足すことでは
**ありません**。直し方は、プラグインの slug と動詞の経路を取る、明示
された中立な動詞を足し、その動詞がどう振り分けられるかをプラグインの
マニフェストに宣言させることです。

<!-- u d450f22a1934 | 75 75 15.2 The primitives | heading | heading -->
### 15.2 プリミティブ

<!-- u 2eeaa810cab5 | 75 75 15.2 The primitives | prose | prose -->
- `registerPlugin(slug, manifest)` は v2.5 のプラグインを登録します。
  同じ `slug` が、DOM のマニフェストの台帳 (5 節) と v2.5 の拡張の
  台帳の両方に現れてもよく、二つは併存します。v2.5 の呼び出しは
  v2.5 の台帳だけで解決します。
- `call` は宣言された動詞を呼びます。振り分けを選ぶのはマニフェストで
  あり、エージェントではありません。backend が返したもので解決します
  (多くは `undefined` / `{ok: true}`)。動詞が未知のとき、backend が
  失敗したとき、応答の形が不正なときは `NacError` で拒否します。
- `read` は宣言された状態の値を返します。ランタイムは状態の代替の鎖を
  宣言された順にたどり、最初に解決した出どころを返します。鎖のすべての
  出どころが失敗したときだけ拒否します。
- `subscribe` は宣言されたイベントに受け手を付けます。片づけのために
  呼び出し側が `unsubscribe` に渡す取っ手を返します。イベントは、
  上流の本物のイベントの出どころに支えられていてもよく、定期的な
  問い合わせ / MutationObserver で合成されていてもよいです。どちらかは
  マニフェストが宣言します。

<!-- u 7772ddc10dc0 | 75 75 15.2 The primitives | prose | prose -->
- `plugins()` は登録されている v2.5 プラグインごとにディスクリプタを
  返し、slug 順に並ぶ。`describePlugin(slug)` は一つを返す。どちらも
  読み取り専用であり、ディスクリプタはコピーなので、呼び出し側がそれ
  を通じて生きたレジストリに手を伸ばすことはできない (15.10 節)。
- `registerApiHandle(name, obj)` は API オブジェクトを名前のもとに公開
  し、マニフェストは `handle` でそれを参照できる。オブジェクトそのもの
  がマニフェストに入ることは決してない -- マニフェストは純粋な JSON の
  ままである。

<!-- u 067147ad40b2 | 75 75 15.2 The primitives | prose -->
- `profile(slug)` は、登録済みのプラグインが文書を必要とするかどうか
  を、宣言ではなくその結びつきから測って答える (19.1 節)。
  `setEventSink(fn)` は DOM ではない唯一の経路を据え、文書が存在しない
  場所でも `nac:plugin:*` の系列が生き残るようにする。
  `provenanceStatus()` はどの経路が生きているかを報せ、どちらにも
  届かなかった行を数える (19.4 節)。四つとも同期的である。局所的な
  状態を読み書きするだけで、どの面にも到達しない。

<!-- u 17248fa09724 | 75 75 15.2 The primitives | prose | prose -->
`call`、`read`、`subscribe` は表面に到達するため非同期である (Promise
を返す)。`unsubscribe`、`plugins`、`describePlugin` とハンドルの
レジストリはローカルな状態にしか触れないので同期的であり、
`unsubscribe` はさらに冪等である。

<!-- u 3a61a03890f1 | 76 76 15.3 Plugin manifest shape | heading | heading -->
### 15.3 プラグインのマニフェストの形

<!-- u 5420f520d0d4 | 76 76 15.3 Plugin manifest shape | prose | prose -->
マニフェストは純粋な JSON です (JS の callback はありません)。Forge、
Sumi、そして将来のどの道具も、これらをデータとして生みます。ランタイム
は backend の名前を固定の語彙から解釈します。

<!-- u c81d6471a0ab | 76 76 15.3 Plugin manifest shape | prose | prose -->
動詞とイベントは**ちょうど一つ**の結びを持ちます。状態は結びの
**順序のある配列**を持ちます。ランタイムは鎖を順にたどり、うまく
解決した最初の出どころを返します。

<!-- u 1d9c40764bd2 | 76 76 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) も任意であり、それを宣言することが 19 節の輪郭に
入る唯一の方法である -- 推測されることは決してない。宣言された場合、
登録の時点で結びつきの一つ一つが輪郭に照らして検査される (19.1)。
なければ、マニフェストは 2.5 と 2.6 のときとまったく同じにふるまう。

<!-- u 7144328b4a20 | 76 76 15.3 Plugin manifest shape | prose | prose -->
`v2.6` と記された項目はすべて任意である。v2.5 に対して書かれた
マニフェストは変更なしで有効なままである。任意でないのは、宣言された
ときに正しい形であることだ -- 文字列ではない `label` や、上記の語彙に
ない型の `params` の項目は、登録時に `invalid` で拒否される
(15.11 節)。

<!-- u 673180462720 | 77 77 15.4 Backend vocabulary | heading | heading -->
### 15.4 backend の語彙

<!-- u 0adb57d301bd | 77 77 15.4 Backend vocabulary | prose | prose -->
| 種類 | 用途 | 必須の項目 |
|------|----------|-----------------|
| `postmessage` | 動詞: `postMessage` で iframe へメッセージを送る。 | `target` (送り先の iframe の CSS セレクタ)、`message` (MessageId の文字列)、`values` (引数で埋めるオブジェクトのリテラル)、`values_from_args` (そのまま転送する引数の鍵の配列、任意) |
| `postmessage-listen` | イベント: `window.message` に来る特定の `MessageId` を聞く。 | `source` (出どころを絞るための iframe の CSS セレクタ。省くとどの出どころも受け入れる)、`message` (合わせる MessageId)、`extract` (メッセージのデータに対する取り出しの DSL) |
| `sdk-call` | 動詞または状態: `window` 上、または登録された API ハンドル上に公開された JS の関数 / プロパティを呼ぶか読む (Figma のプラグイン、Excalidraw の API、地図のインスタンスなど)。 | `path` (ドット区切りのパス。たとえば `figma.currentPage.selection`)、`mode` (`assign` はパスを引数の値に設定し、`invoke` は関数として呼び出し、`read` はパスにある値を返す)。さらに v2.6 からは `handle` (任意 -- `NAC.registerApiHandle` で登録されたオブジェクトの名前。`path` はグローバルなオブジェクトではなくそのオブジェクトに対してたどられる。`window` に決して載らない API はこうして到達される)、`args_order` (任意 -- 位置指定の引数リストを綴る引数名の配列。これにより `map.setView(center, zoom)` のようなシグネチャが表現できる。これがなければ引数オブジェクトは単一の引数として渡され、v2.5 のすべてのマニフェストはそうしている) |
| `script-bridge` | 動詞か状態: アプリのスクリプトの橋を呼ぶ (Collabora の `CallPythonScript`、LibreOffice の UNO の橋、Google Apps Script)。 | `bridge` (backend 固有の識別子。`collabora.python` など)、`script` (スクリプトの識別子)、`function` (走らせる関数の名前)、`args` (呼び出しの引数で埋めるオブジェクトのリテラル)、`response_match` (状態の場合: 待つ応答の MessageId)、`timeout_ms` (任意、既定は 5000) |
| `dom-mirror` | 状態: 属性 / クラス / 文字列が canvas の内部の状態を映している DOM 要素から読む (たとえば、今の選択でその書式が有効なときに強調されるツールバーのボタン)。 | `selector` (問い合わせる CSS セレクタ)、`extract` (取り出しの DSL。15.5 を参照) |
| `same-origin-window` | 状態: iframe が同一の出どころのとき、`iframe.contentWindow.<path>` から読む。ランタイムは出どころが違うことを見分け、次の代替へ落ちます。 | `target` (iframe の CSS セレクタ)、`path` (`contentWindow` の中の点で区切った経路) |
| `synthetic-mutation` | イベント: 一つ以上の状態ソース上の DOM の変化を観測し、観測された値が変わったときに再送出することでイベントを合成する。 | `observe` (監視する状態パスの配列。ランタイムはそれぞれに `read` を呼び、変化のたびに差分を取る)、`throttle_ms` (任意、既定は 100)、`root` (任意、v2.6 -- 鏡ノードそのものの代わりに観測するコンテナの CSS セレクタ。下のフェイルクローズの規則を参照) |
| `synthetic-poll` | イベント: 状態の出どころを定期的に問い合わせてイベントを合成する。 | `observe` (状態の経路の配列)、`interval_ms` (既定は 250) |
| `emitter-listen` | イベント (v2.6): postMessage ではない本物のイベント源を聴く -- ライブラリが公開する JS のイベントエミッタ (`map.on('moveend')`、`video.addEventListener('timeupdate')`、pdf.js の `pagechanging`、音声認識の `onresult` など)。 | `event` (必須 -- ライブラリ側のイベント名)、`handle` (任意 -- 聴く対象の登録済み API ハンドル)、`path` (任意 -- エミッタまでのドット区切りのパス。ハンドルが宣言されていればそれに対して、なければグローバルなオブジェクトに対して解決される。省略するとハンドル自身がエミッタであることを意味する)、`method` / `off_method` (任意 -- 購読 / 解除のメソッド名。省略された場合、ランタイムは `on`/`off`、`addEventListener`/`removeEventListener`、`addListener`/`removeListener` の順に検出する)、`extract` (ライブラリがリスナーに渡すペイロードに対する任意の抽出 DSL)、`observe` (任意の状態パスの配列。生のペイロードの代わりに、ランタイムはイベントの時点でそれらの状態を読み直し、コールバックはそのスナップショットを受け取る -- 連続的な表面に有用な形であり、イベントが「動いた」と言い、状態がどこへ動いたかを言う) |

<!-- u c1e508051c97 | 77 77 15.4 Backend vocabulary | prose | prose -->
どの backend も、ランタイムによって自己完結した送り手
(`dispatch(binding, args, context) -> Promise<value>`) として実装され
なければなりません。新しい種類の backend を仕様に足すには、仕様の
バージョンを繰り上げる必要があります。未知の backend を無視する
ランタイムは、それを宣言したマニフェストを拒否しなければなりません
(黙って飛ばしてはいけません)。
`emitter-listen` こそが、この文書が 2.5.3 ではなく 2.6 である理由で
ある。

<!-- u 2e84755a3d23 | 77 77 15.4 Backend vocabulary | prose | prose -->
**観測対象を何も持たない観測者に対するフェイルクローズの規則 (v2.6)。**
`synthetic-mutation` は観測される各状態パスを、その主たる
`dom-mirror` のバインディングが選ぶ DOM 要素へと解決する。セレクタが
どの要素にも一致しないとき、`subscribe` は `backend_target_missing`
で拒否しなければならず、解決しなかった状態パスとセレクタを名指し
しなければならない。ハンドルを返してはならない。何も観測しない購読は
成功として解決し、その後まったく発火しない。それはこのプロトコルが
取り除くために存在する、まさにその静かな損害である -- そして 2.5.2
までは参照ランタイムがそうしていた。

<!-- u dd34fa1bbdf2 | 77 77 15.4 Backend vocabulary | prose | prose -->
観測されるノードが正当に現れたり消えたりするマニフェスト -- 仮想化
された表の行は、画面内にスクロールされている間だけ存在する -- は
`root` を宣言する。すなわちノードより長く生き残るコンテナである。
ランタイムはそのコンテナを `subtree: true` で観測し、変化のたびに
セレクタを解決し直すので、ノードが存在しない間に取られた購読も、
ノードがマウントされたときに発火する。同じ理由で `root` 自身は解決
しなければならない。購読が読めるものを何も持たない状態で始まり、
観測される状態が後から読めるようになったとき、その遷移そのものが
送出である。未知から既知への移行こそ、呼び出し側が待っている変化で
ある。観測される状態が読めない間はイベントは送出されないので、
不在に意味があるマニフェストはそれをデータとして宣言する -- `present`
の抽出子か、連鎖の中の代替バインディングである。

<!-- u 269f89fd3507 | 78 78 15.5 Extractor mini-DSL | heading | heading -->
### 15.5 取り出しの小さな DSL

<!-- u d4919abaffe4 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
状態の backend と `postmessage-listen` のイベントの backend は、大きな
オブジェクトから一つの欄を摘み取る必要がよくあります。マニフェストが
JSON だけで済むように、ランタイムはごく小さな宣言の DSL を備えます。

<!-- u edfb3ecdcba7 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
| 書き方 | 意味 | 入力の例 -> 出力 |
|--------|---------|-------------------------|
| `field.path.to.value` | 点で区切った経路をたどる。 | `{a:{b:1}}` に `a.b` -> `1` |
| `attribute:NAME` | DOM だけ: `el.getAttribute(NAME)` を読む。 | `<i data-x="hi">` に `attribute:data-x` -> `'hi'` |
| `text` | DOM だけ: `el.textContent` を読む。 | `<span>hi</span>` に `text` -> `'hi'` |
| `classList.contains:CLASS` | DOM だけ: `el.classList.contains(CLASS)` -> 真偽値。 | `<button class="active">` に `classList.contains:active` -> `true` |
| `value` | DOM だけ: `el.value` を読む。 | `<input value="x">` に `value` -> `'x'` |
| `present` | DOM だけ: セレクタが要素を解決したら `true`、そうでなければ `false` を返す。 | セレクタが一致した -> `true` |

<!-- u c21d2cceb93f | 78 78 15.5 Extractor mini-DSL | prose | prose -->
v2.5 では組み合わせに対応しません。取り出しは上の行のちょうど一つ
です。複雑な変換が必要なマニフェストは、代わりに `script-bridge` を
宣言します。

<!-- u 8eaa22faba63 | 79 79 15.6 Fallback chain semantics for `state` | heading | heading -->
### 15.6 `state` の代替の鎖の意味

<!-- u c1e30df97123 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
`state[path]` は結びの配列です。`NAC.read(plugin, path)` はその配列を
順にたどります。各結びについて:

<!-- u 9b9d10966d70 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
1. ランタイムが backend の送り手を呼びます。
2. 送り手が値で解決したら (`false`、`0`、空文字列も含みますが
   `undefined` は**含みません**)、`read` はその値を返します。
3. 送り手が拒否したか `undefined` で解決したら、ランタイムは配列の
   次の結びへ進みます。
4. どの結びも値を生まなかったら、`read` は
   `NacError('state_unreadable', ...)` で拒否します。その
   `err.attempts: [...]` は、試した backend ごとに一件、
   `{backend, reason}` を運びます。

<!-- u 68f0476ca245 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
理由: この鎖は、マニフェストを書いた人の好みの順を表します。最も速く、
最も安く、最も新しい出どころを先に宣言し、代替は上品に落ちていきます。
ランタイムが黙って劣った出どころを先に選ぶことはありません。

<!-- u ffedb5b06a01 | 80 80 15.7 Provenance for synthetic actions | heading | heading -->
### 15.7 合成された動作の来歴

<!-- u bc6190f2e478 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
`NAC.call` の送出はすべて、backend が返ったあとに `document` に
`nac:plugin:invoked` のイベントを出します。detail の中身:

<!-- u b527bd4cadd8 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
`nac:plugin:read` (`read` のあと) と `nac:plugin:event` (合成した
イベントの出し直し) も同じ形です。`source` の既定は `'agent'` です。
ランタイムを利用者向けの UI で包むホストは、すでにある
`NAC.set_source(...)` の仕組みで上書きしてもよいです (7 節)。

<!-- u 07f550e23dcf | 81 81 15.8 Worked example -- Collabora Writer | heading | heading -->
### 15.8 通して見る例 -- Collabora Writer

<!-- u cae1093b9441 | 81 81 15.8 Worked example -- Collabora Writer | prose | prose -->
エージェントが `NAC.call('collabora.writer', 'uno.Bold')` を呼び、
ランタイムは `postmessage` の backend を通して iframe に
`Send_UNO_Command` を送ります。効果が起きたことを確かめるために
(17 節を参照)、エージェントは
`await NAC.read('collabora.writer', 'selection.isBold')` を呼びます。
ランタイムはまずツールバーの映し (速くて無料) を試し、映しが使えなければ
Python のスクリプトの橋に落ちます。エージェントは、どの出どころが
答えたかを知ることも気にすることもありません。

<!-- u 35fc88c5f8c4 | 82 82 15.9 Errors | heading | heading -->
### 15.9 誤り

<!-- u 5eda63397d51 | 82 82 15.9 Errors | prose | prose -->
`NAC.call` / `read` / `subscribe` は、`code` が次のいずれかである
`NacError` で拒否します。

<!-- u 4e985b2669c3 | 82 82 15.9 Errors | prose -->
- `plugin_not_registered` -- その slug には v2.5 のマニフェストがない。
- `verb_not_declared` -- 動詞の経路がマニフェストにない。
- `state_not_declared` -- 状態の経路がマニフェストにない。
- `event_not_declared` -- イベントの経路がマニフェストにない。
- `backend_unknown` -- マニフェストが、ランタイムの実装していない
  backend を宣言している。マニフェストは登録の時点で拒否されなければ
  なりません。この誤りが表に出るのは、ランタイムが将来のマニフェストの
  形式を受け入れたうえで、それを送り出せない場合だけです。
- `backend_target_missing` -- backend の対象 (iframe、JS の経路、DOM の
  セレクタ) が見つからない。
- `cross_origin_blocked` -- 出どころの違う iframe に対して
  `same-origin-window` を試した。
- `state_unreadable` -- 状態の鎖のすべての結びが失敗した。15.6 を
  参照。
- `timeout` -- バックエンドが、宣言した `timeout_ms` の内に応答しなかっ
  た。既定値は **動詞に 5000、状態の読み取りに 5000** であり、バインデ
  ィングは `timeout_ms` で自分の値を定める。2.6 までこの行は「状態の読
  み取りには 1000」と公開していたが、どのリリースもそれを実装しなかっ
  た。時間切れになりうる唯一のバックエンド (`script-bridge`) は
  `binding.timeout_ms || 5000` を読み、誰が呼んだかを見ることはない。訂正するのはコードではなく文である
  (D-16)。読み取りの既定値を 1000 に縮めると、1.4 s で答えるバックエ
  ンドが更新だけで時間切れになりはじめる。採用者自身のコードは何も変わ
  らないのに、である。告知より遅く失敗する読み取りが払うのは待ち時間だ
  が、反対方向が払うのは正しさだ。
- `invalid` -- 引数の形が違う (不正な slug、登録の時点で形の崩れた
  マニフェストなど)。
- `no_document` (v2.7) -- 文書を通して面に到達するバックエンドが、
  文書のない場所で送出された。頁もなく、iframe もなく、解決すべき
  選択子もない。15.4 の DOM を必要とする六つのバックエンドが投げ、
  このコントラクトの外では 1 から 14 までの節の DOM の原始機能も投げる。
  後者は 2.6 まで生の `ReferenceError` を通していた。19.3 を見ること。
- `provenance_unobservable` (v2.7) -- `headless: true` を宣言した
  プラグインに、その `nac:plugin:*` の行がどこにも届かない場所で
  到達した。文書もイベントの受け口もない。効果の前に拒否される。誰も
  監査できない動作は、この protocol が取り除くために存在する静かな
  損害だからである。19.4 を見ること。

<!-- u 70f6361618ed | 82 82 15.9 Errors | prose -->
**プラグインのコード空間 (v2.6)。** 上記の十二個のコードがコントラクトの
語彙のすべてであり、それらは意図的にルーティングについてのものである。
つまりプロトコルがそこへ到達できなかったと言うだけで、アプリケーション
がなぜ拒んだのかは決して言わない。独自のコードを必要とする
プラグインは -- 「その行は存在しない」と区別できるものとしての
`row_not_materialized`、ロックされた文書、まだ描画中の書き出しなど --
予約された接頭辞 `plugin.` のもとでそれを投げる:

<!-- u e55e6c0fb293 | 82 82 15.9 Errors | prose -->
`NAC.call` と `NAC.subscribe` はそのようなコードを `err.code` にその
まま載せる。十二個のいずれでもなく、`plugin.` の接頭辞のもとでもない
コードは `invalid` として拒否され、拒否された文字列は
`err.offending_code` に保存される。宣言されていないコードがそれでも
通ってしまうことこそ、語彙が語彙でなくなる道筋である。接頭辞は予約
されており、コントラクトのコードがそれを取ることは決してない
ので、プラグインのコードが将来のコードと衝突することはありえない。

<!-- u 15fbbc821ab2 | 83 83 15.10 Discovery of the registry (v2.6) | heading | heading -->
### 15.10 レジストリの発見 (v2.6)

<!-- u a097aa2c62cf | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
15.2 から 15.9 までの節はいずれも、呼び出し側が slug とパスをすでに
知っていることを前提とする。2.5.2 まではそれが唯一の入口だった。
レジストリを読めるのはちょうど三つの関数 (`call`、`read`、
`subscribe`) だけで、プラグインを自分で登録していないエージェントは
それが存在することを知るすべがなかった。DOM のマニフェスト (5 節) を
読み、クロームを見つけ、canvas の表面は見えないままだった。DOM を
まったく宣言しない表面 -- 音声だけのプラグイン -- については、見つける
ものが何一つ存在しなかった。

<!-- u 09e09762d2d1 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
規則:

<!-- u 63aa5ffa5e9c | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
1. どちらも同期的である。ローカルなオブジェクトを読むだけで、どの表面
   にも何も送られない。したがってエージェントが、そこに何があるかを
   知るために往復を待つ理由はない。
2. ディスクリプタは**コピー**である。呼び出し側がそれを通じて生きた
   レジストリに手を伸ばし、別のプラグインのルーティングを書き換える
   ことができてはならない。
3. 動詞、状態パス、イベントはパス順に並んで返るので、同じレジストリ
   の二度の読み取りはバイト単位で比較できる。
4. 宣言されていない `label` / `hint` / `params` は `null` として読め、
   欠けたキーとしては決して読めない。読む側が「不在」と「未宣言」を
   区別する必要はない。
5. 登録されていない slug に対する `describePlugin` は
   `plugin_not_registered` で拒否する (15.9 節)。

<!-- u b5e736795954 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
発見は意図的に、マニフェストが宣言しているものの読み取りであって、
表面の探査ではない。何が存在し、それをどう名指すかをエージェントに
告げる。表面が今日答えるかどうかは `call` と `read` の役目である。

<!-- u b84b352e07b2 | 84 84 15.11 Self-description (v2.6) | heading | heading -->
### 15.11 自己記述 (v2.6)

<!-- u 0a930197c2e8 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
このプロトコルの DOM 側の半分は、v1 のときから人間向けの名前と型付き
の項目リストを持っていた (`data-nac-label`、`data-nac-hint`、型を持つ
`fields[]`、6 節)。プラグイン側の半分はどちらも持っていなかった。
マニフェストは動詞がどこへルーティングされるかを宣言するだけで、それ
が何と呼ばれるかも、何を受け取るかも述べていなかった。連続的な表面で
は、操作できるものは引数そのものである -- 座標とズーム、時間軸上の
一瞬、ページとフォームの項目、三次元の姿勢 -- にもかかわらず、その
形も、単位も、範囲も、何も宣言していなかった。音声の実行器は動詞を
声に出して名指すことすらできなかった。

<!-- u 522e41246c77 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
`label`、`hint`、`params` (動詞)、`label` / `hint` / `unit` (状態と
イベント) がそれを埋める。すべて任意であり、すべて 15.10 を通じて
読み返せる。

<!-- u 2f2e60b59631 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
1. 宣言された `label`、`hint`、`unit` は空でない文字列でなければ
   ならない。さもなければマニフェストは登録時に `invalid` で拒否
   される。
2. `params` は配列でなければならない。各項目は `name` (動詞の中で
   一意) と、`string | number | boolean | object | array` のいずれか
   の `type` を持たなければならない。`required`、`unit`、`min`、
   `max`、`enum`、`label`、`hint` は任意であり、存在する場合は型が
   検査される。それ以外のものは `invalid` である。
3. 状態パスのラベルは、その連鎖が最初に宣言するものである。状態パス
   は順序づけられたソースのリストを持つ一つの値であり (15.6 節)、
   名前を与えるソースによって一度だけ名指される。
4. `params` は `NAC.call` が受け取る `args` オブジェクトの形を宣言
   する。ランタイムは引数をそれに対して検証しない。この宣言は、
   エージェントが呼び出しを組み立て、音声の実行器がそれを言える
   ようにするために存在する。引数の強制が必要な表面は、引数が
   着地する場所でそれを強制する。
5. ここにあるものをランタイムが翻訳することはない。ラベルは
   アプリケーションの言語で書かれる。別の言語を話すホストは自分の
   層で地域化する (4.3 節)。

<!-- u a52fa1c39c18 | 85 85 15.12 Which surface enters by which door (v2.7) | heading | heading -->
### 15.12 どの表面がどの扉から入るか (v2.7)

<!-- u 58d2df275836 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
15.1 節から 15.11 節までは、プラグインが表面に「どう」到達するかを述べて
います。採用者が「どの」表面を持ち込むと見込まれているかは、一度も述べて
いませんでした。そのため仮想スクロールの表、地図、動画プレーヤー、埋め込み
PDF、WebXR の場面を抱えて来た評価者は、自分の事例をどちらの一覧にも --
protocol が覆うものにも、対象外と宣言したものにも -- 見つけられず、推測す
るしかありませんでした。protocol に有利なほうへ推測するのは高くつく方向
です。移行の前ではなく、後で分かるからです。

<!-- u 89fb80dcb7f5 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
この節がその答えで、表面ごとに書いてあります。プリミティブも、バックエンド
も、マニフェストの項目も足しません。v2.5 や v2.6 に対して書かれたマニフェ
ストに変更は不要です。足すのは、表面ごとの扉と、その理由です。

<!-- u bc236975a142 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
扉は三つあり、三つだけです。

<!-- u aa7f88b00c42 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
- **DOM** (1-14 節)。操作の対象はノードであり、名前は文書への問い合わせで
  解決されます。
- **この拡張コントラクト** (15 節)。操作の対象がノードでない、あるいは動作
  がクリックでない場合です。プラグインがルーティングを宣言し、ランタイムは
  アプリケーションに対して中立のままです。
- **対象外**、ただし宣言済み。その表面は公開された限界として名前が与えら
  れ、protocol は劣化する代わりに拒否します。宣言された限界は、黙って害を
  与えないことだけを主張する protocol の美点です。

<!-- u 9ed5cfbcc3dc | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
| 表面 | 扉 | 場所 |
|---|---|---|
| 仮想化されたコレクション (react-window, TanStack Virtual, ag-grid) | 拡張コントラクト | 15.12.1 |
| 地図のキャンバス (Leaflet, Mapbox GL, Google Maps) | 拡張コントラクト | 15.12.3 |
| スクリプトから届くプレーヤー (Video.js, Plyr, YouTube の iframe API、素の `<video>` や `<audio>`) | 拡張コントラクト | 15.12.4 |
| ブラウザ自身の操作バー | 対象外 | 15.12.4 |
| DOM ベースのビューアに埋め込まれた PDF (pdf.js とその仲間) | 拡張コントラクト | 15.12.5 |
| ブラウザ内蔵のビューアに埋め込まれた PDF | 対象外 | 15.12.5 |
| XR と 3D の場面 (WebXR, Three.js, Babylon, Unity WebGL) | 対象外 | 15.12.6 |
| 文書のない音声だけの面 (ウェブの自動音声応答、画面のない助手、音声の機器) | 拡張コントラクト、19 節の画面なしの輪郭として -- そして 11.1 の仲介者 | 15.12.7 |

<!-- u 8870dba27490 | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
最後の行は、この表が出たときに埋められなかった行であり、それが自分
だけの決定を必要とした理由は 15.12.7 にある。もともと経路の問題では
なかったのだ。

<!-- u 1b08735f2960 | 86 86 15.12.1 Virtualised collections | heading | heading -->
#### 15.12.1 仮想化されたコレクション

<!-- u 89a7be5cbf1b | 86 86 15.12.1 Virtualised collections | prose | prose -->
業務ソフトウェアで最もよくある表面であり、この protocol が自分自身の敵に
最も似てしまう場所です。最初の二十行は答えるのに、4000 行目は答えません。
仮想化機構がそれを一度もマウントしなかったからです。利用者がスクロールする
までは動く名前こそ、NAC3 が消すために存在する、あの黙った損害です。

<!-- u 381211d999de | 86 86 15.12.1 Virtualised collections | prose | prose -->
難しいのはルーティングではありません -- 仮想化機構には API があり、
`sdk-call` がそこへ届きます。難しいのは、仮想化されたコレクションでは
同一性がノードより長く生きるのに、7 節は文書への問い合わせで名前を解決する
という点です。規則は次のとおりです。

<!-- u a108628cc0c1 | 86 86 15.12.1 Virtualised collections | prose | prose -->
1. 行の名前はデータ上の鍵 -- 主キー、安定した序数 -- から導かれ、画面上の
   位置からは決して導かれません。「見えている三番目の行」という意味の名前は
   アドレス可能ではありません。スクロールのあとは別の行を指します。
2. DOM のプリミティブ (5 節) の意味はそのままです。行がマウントされていな
   いとき `NAC.find` は何も解決せず、`NAC.click` は閉じて失敗します。それが
   正しい姿であり、ランタイムは自分からスクロールしてそれを回避してはなりま
   せん。検索を満たすために利用者の表示位置を動かすのは、誰も頼んでいない
   副作用です。
3. データにはあって DOM にはない行に届くのはプラグイン呼び出しであり、プラグ
   インは二つの失敗を自分の二つのコードで区別しなければなりません (15.9)。
   - `plugin.row_not_materialized` -- 行はコレクションに存在し、マウントされ
     ていない。実体化のあとで再試行できる。
   - `plugin.row_not_found` -- そのような行はない。再試行しても決して動かな
     い。
   両方に同じコードを使うのが、この規則が禁じる欠陥です。コードが一つだと、
   エージェントは「スクロールしてやり直せ」と「やめろ」を区別できません。
4. 実体化はプラグインの宣言された動詞であり、その持ち主は採用者です。どの
   コンテナがスクロールし、どの API が行を連れてくるかを知っているのは採用者
   だけだからです。この動詞は冪等でなければなりません。すでに画面にある行を
   求めたときは、何も動かさずに成功します。
5. マウントされていない行を対象とする購読は、宣言された選択であって事故では
   ありません。`root` なしで宣言した場合は `backend_target_missing` で拒否
   されなければなりません (15.4)。一度も発火しないハンドルは、成功の形をした
   黙った失敗です。`root` -- 行より長く生きるコンテナ -- を付けて宣言した場合
   は受け付けられ、行がマウントされたときに発火します。仮想化されたコレクショ
   ンが公開すべきなのはその形です。
6. 行が画面にあるあいだに取った名前を、アンマウントのあとに使った場合は (2)
   と (3) の言うとおりに振る舞います。名前は有効なまま、ノードは無効になり、
   答えはそのどちらが起きたのかを述べます。

<!-- u e76018f0da87 | 86 86 15.12.1 Virtualised collections | prose | prose -->
参照プラグインと受領証: `demos/v27-virtual-grid/`、手書きの仮想化機構の上に
10,000 行。駆動するのは `scripts/run-demo-v27-virtual-grid.mjs` です。

<!-- u df82cffa9cd1 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | heading | heading -->
#### 15.12.2 位置、瞬間、領域は引数であって名前ではない

<!-- u e7815238fc61 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
表にある三つの表面 -- 地図、プレーヤーの時間軸、3D の場面 -- は、到達の仕方
とは無関係な一つの問題を共有しています。利用者が操作したいのは連続した空間
の中の一点だということです。「ベルリンを中心に。」「四分のところへ。」
「この半径の中のものを全部選んで。」名前ではそれを言えませんし、そうした点
は無限にあるので、どんな名前の登録簿も数え上げられません。

<!-- u 5d0b538d5da4 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
NAC3 は連続的なアドレッシングの仕組みを足しません。これは決定であり、見落
としではありません。語彙は 15.11 がすでに公開しているものです。

<!-- u 6728245d35db | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
- 名前が与えられるのは要素です。地図、プレーヤー、場面。id は一つ。
- 位置は宣言された動詞の引数です -- 型が付き、単位と範囲が `params` に書か
  れます (15.11)。`view.set` は度を取り、`media.seek` は秒を取り、半径は
  メートルを取ります。
- エージェントはその宣言から呼び出しを組み立て、単位を推測する必要がまったく
  ありません。`unit` が存在する理由はそれだけです。

<!-- u e5aba4edecf5 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
**動いている値の上で効果を確認する。** 6 節と 18 節は、離散的な変化を観測
して動作を確認します。連続した値はそれを破ります。読み取りが戻ってくるまでに
値は動いているので、標本化した値の等価は確認ではありません -- 毎秒六十フレ
ームでは protocol が負ける競走です。コントラクトはこうです。

<!-- u 717a747f285a | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
1. 表面が自分の落ち着きを知らせる出来事 -- `moveend`、`seeked`、
   `ratechange` -- を出すなら、プラグインはそれを宣言しなければならず
   (`emitter-listen`、15.4)、その出来事が確認になります。表面自身がいつ動き
   を止めたかを述べるので、これが望ましい形です。
2. 何も出さないなら、プラグインの動詞は等価の判定で解決してはなりません。
   そのバックエンドが、プラグイン自身が持ち自身の文書で宣言する許容差の中で
   要求された値を観測したときに解決します -- 移動の確認は一フレームの中で
   あって、マイクロ秒単位ではありません。許容差はプラグインのものであり、
   決してランタイムのものではありません。何も知らない表面の上で「十分に近い」
   が何を意味するか、ランタイムには分かりません。
3. エージェントは連続した状態を二度読んで、その差から効果を推し量ってはなり
   ません。別のものが動かしたのかもしれません。利用者、アニメーション、
   メディアの時計です。

<!-- u 3317dea36491 | 88 88 15.12.3 Map canvases | heading | heading -->
#### 15.12.3 地図のキャンバス

<!-- u f38573b32e79 | 88 88 15.12.3 Map canvases | prose | prose -->
現実の地図は混ざり物であり、公開されているキャンバスの限界はそうでないかの
ように読めます。操作部 -- 拡大縮小のボタン、レイヤの切り替え、検索欄 -- は
ふつうの DOM で、1-14 節が覆っています。タイルはいつも画像です。マーカーは
Leaflet では DOM、Mapbox GL や deck.gl ではピクセルです。つまり「地図は
キャンバスだから除外される」は両方向に誤りで、その限界を読んで自分の地図は
丸ごと覆われていると結論した Leaflet の採用者も、間違った答えを持っていた
ことになります。

<!-- u 7aefc4f180fe | 88 88 15.12.3 Map canvases | prose | prose -->
扉はこうです。操作部は DOM から、それ以外はこのコントラクトから。表示は、
`params` が度と拡大段階を宣言する動詞で設定し (15.11)、状態のパスで読み戻
し、ライブラリ自身の `moveend` で確認します (15.12.2 規則 1)。ピクセルは
決して読みませんし、キャンバスに描かれたマーカーに届くのは、ライブラリが
自分の API でそれに名前を付けられる場合だけです -- それはプラグインが行う
宣言であって、この protocol がプラグインの代わりにする約束ではありません。

<!-- u 251be4a9c6e3 | 88 88 15.12.3 Map canvases | prose | prose -->
参照プラグインと受領証: Leaflet 1.9.4 に対する `demos/v26-leaflet-plugin/`。
駆動するのは `scripts/run-demo-v26-leaflet-plugin.mjs` で、このプロジェクト
が支配しておらず、コントラクトが合わなくても調整できないライブラリです。

<!-- u 40540a64315a | 89 89 15.12.4 Media players | heading | heading -->
#### 15.12.4 メディアプレーヤー

<!-- u f717ea5d46ff | 89 89 15.12.4 Media players | prose | prose -->
プレーヤーで操作の対象になるものは、半分がボタンで、半分が瞬間です。プレー
ヤーが自分でボタンを描くならそれは DOM で、瞬間のほうは 15.12.2 です。場合
は二つあり、その境目は採用者が思っている場所にはありません。

<!-- u 170d72d15e50 | 89 89 15.12.4 Media players | prose | prose -->
- **スクリプトから届くプレーヤー** -- Video.js、Plyr、YouTube の iframe
  API、あるいは素の `<video>` / `<audio>` 要素 -- はこのコントラクトから
  入ります。メディア要素そのものが API です。`currentTime`、
  `playbackRate`、`textTracks` はスクリプトで操作できるので、操作部が
  ブラウザのものであるプレーヤーでさえ、その要素を通して駆動できます。
- **ブラウザ自身の操作バー** -- `<video controls>` が描くもの -- は対象外
  です。閉じたシャドウルートと同じ理由で、描いているのはユーザエージェント
  であって文書ではありません。ノードを一つも公開せず、属性を持てず、NAC3 は
  ピクセルを読みません。ネイティブのバーの一時停止ボタンを求めたエージェント
  は、それを得られません。得られるのは要素に対する `media.pause` で、存在
  する扉を通った同じ効果です。

<!-- u 7116480ea294 | 89 89 15.12.4 Media players | prose | prose -->
動詞は単位を宣言します。移動は秒を取り、速度は倍率を取り、字幕のトラックは
BCP 47 の言語タグを取ります。確認には要素自身の出来事 -- `seeked`、
`ratechange`、`cuechange` -- を使います (15.12.2 規則 1)。どれも出さない
プレーヤーは規則 2 に落ちます。

<!-- u 2965b9078c8a | 89 89 15.12.4 Media players | prose | prose -->
参照プラグインと受領証: `demos/v27-media-player/`。駆動するのは
`scripts/run-demo-v27-media-player.mjs` です。

<!-- u 34d6c2201305 | 90 90 15.12.5 Embedded PDF | heading | heading -->
#### 15.12.5 埋め込み PDF

<!-- u e5a271c2c169 | 90 90 15.12.5 Embedded PDF | prose | prose -->
表の中で、正直な答えが protocol ではなくビューアに左右される唯一の表面です。
だから一つの判定ではなく、答えの両方の半分を受け取ります。

<!-- u 245dd2830a58 | 90 90 15.12.5 Embedded PDF | prose | prose -->
- **ブラウザ内蔵のビューア** -- 素の `<embed>`、あるいは `.pdf` を指した
  `<iframe>` で得られるもの -- は対象外です。これはユーザエージェントの内部
  の表面です。ノードもなく、属性もなく、文書が印を付けられるものが何もなく、
  読むとはピクセルを読むことになります。そのビューアの「7 ページ目」を求めた
  エージェントが受け取るのは、推測ではなく拒否です。
- **DOM ベースのビューア** -- pdf.js とその仲間 -- はこのコントラクトから
  入ります。ページは名前ではなく、単位 (`page`) を持つ引数です (15.12.2)。
  テキスト層は本物の DOM です。AcroForm の項目はページではなく文書の中に住む
  ので、ビューアの API を通してしか届かず、プラグインが一つずつ宣言するか、
  まったく宣言しないかになります。

<!-- u 442b8bbef951 | 90 90 15.12.5 Embedded PDF | prose | prose -->
どちらの半分も OCR、レイアウトの推定、ピクセルの読み取りを約束しません。紙を
走査した PDF には届くべき文字がなく、この protocol のどの扉もそれを変えま
せん。

<!-- u c74611798cf7 | 91 91 15.12.6 XR and 3D scenes | heading | heading -->
#### 15.12.6 XR と 3D の場面

<!-- u f088bbd44442 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
対象外です。キャンバスの特別な場合としてではなく、それ自身の名前で。理由が
別であり、採用者は本当の理由を知るに値します。WebXR の場面は WebGL を通して
描かれるので、キャンバスの限界がたまたまそれを含みますが、届かない理由は
ピクセルではありません。

<!-- u c83f58d03992 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
1. アドレス可能な単位は、三次元の中で姿勢と向きを持ち、他の実体に遮られる
   実体です。名前ではその位置を指せませんし、15.12.2 は、この protocol が
   連続した空間をアドレスしないと宣言しています。
2. クリックがありません。選択は視線、つかみ、コントローラで行われ、継続時間
   を持ちます。
3. 場面は毎秒 72 から 90 フレームで描かれ、動作が起きたと告げる離散的な
   出来事がないので、18 節の効果検出は錨を下ろす先がありません。

<!-- u 85ed56cedc5a | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
ルーティング先となる DOM の形をした標準もありません。Three.js、Babylon、
A-Frame、Unity WebGL はそれぞれ別の場面木を公開していて、そのどれも文書では
ありません。

<!-- u e908f4c118df | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
採用者が本物の案件を持ってきたなら、扉は一つのエンジンの場面木に対するこの
コントラクトになるでしょう -- 実体が要素である A-Frame が現実的な的です --
が、それは将来の決定であって、ここでした約束ではありません。最もありふれた
表面 (15.12.1) より先に、最も珍しい表面へ protocol の予算を使うのは、順番を
間違えることになります。

<!-- u 7e4772ec0fe0 | 92 92 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 文書がまったくない、音声だけの面

<!-- u 046b8111eb32 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
音声だけの面には、印を付ける対象がない。ウェブの自動音声応答、機器に
埋め込まれた助手、開いた頁をひとつも持たない音声ランナー。2.7 までは、
この protocol は文書の上で声によって話されていた -- 声は入力の経路で、面は依然として頁だった。

<!-- u eac9131cfcfc | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
これは 15.12 の表が出たときに埋められなかった唯一の行であり、経路の
設計が難しかったからではない。マニフェストだけでアプリケーションを
操作できるのかを問うており、答えになりうる二つは、同時に真ではあり
えない NAC3 の二つの定義である。文書のための記述層なのか、それとも
最も普通の姿が文書である能力についてのコントラクトなのか。所有者の
決定 D-26 (2026-11-25) は後者を選び、両方の扉を作るよう求めた。

<!-- u 73024f87fc27 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
そのためこの面は二つの扉から同時に入る。表の他のどの行もそうでは
ない。

<!-- u 20bb2b419dae | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **アプリケーションの側**は、この拡張コントラクトから、19 節の画面
  なしの輪郭として入る。マニフェストが面であり、どの結びつきも文書
  なしでそこへ到達する。そして文書がない場所で消えていた出自は、いま
  DOM ではない経路を通る。
- **エージェントの側**は、11.1 節の仲介者から入る。能力のスナップ
  ショットは頁ではなくマニフェストであり、送出器は、頁なら `click` を
  呼んでいたところで `call` を呼ぶ。

<!-- u 342643dd45a4 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
これが中に引き入れないのは、話し声そのものである。認識器と合成器は
この仕様の外 (11 節) にあり、そこにとどまる。書き起こしを約束する
protocol は、実装していないものを約束することになり、15.12 はまさに
それを止めるために存在する。

<!-- u 30aae91278ec | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
参照プラグインと受領証: `demos/v27-headless-voice/`。
`scripts/run-demo-v27-headless-voice.mjs` が動かす -- ブラウザも網も
マイクも使わない。画面の不在こそが試験されている面だからである。

<!-- u f92a4c02f492 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | heading | heading -->
## 16. 木のたどり方 (v2.5 -- 2.5.0-alpha.5 で出荷 / RFC V25-02)

<!-- u 7a50acadcc20 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
今の焦点から何ができるかを説明する必要のある支援の流れや音声の
実行系のための、命令の階層をたどる原語です。

<!-- u 726350183f41 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**API の面:**

<!-- u c57b2345c081 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  `document.activeElement` から、`data-nac-id` を持つ祖先の要素を
  たどって上がり、プラグインの根で止まります。プラグインの中で何も
  焦点を持っていなければ、空のパン屑を返します。各段の `label` は
  `narrate` から来ます (17 節)。

<!-- u 9345bb2ecfe1 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  `rootId` (省けばプラグインの根) の、番地を持つ**直下**の子を列挙し
  ます。「直下」とは、出発点と子のあいだに `data-nac-id` を持つ別の
  要素がないことです。各項目について:
  - `label` は `narrate` で解決
  - `opens` は、`data-nac-opens` の属性があればそれを映す
  - `leaf` は、`data-nac-leaf` があれば `true`

<!-- u b19ace6221f6 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**書く人のための属性:**

<!-- u 8c4475faabe9 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `data-nac-opens="<target-nac-id>"`: この節点が、対象の id で示される
  要素を開く / そこへ掘り進むことを宣言します。エージェントは名前を
  当てずに、たどる鎖を追えます。
- `data-nac-leaf`: 明示した終端の印。後続のエージェントは、これ以上
  掘り進めないことを知ります。

<!-- u 6a2e330ae9a8 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**誤り:** `tree` は未知の rootId には `[]` を返します (黙って空で、
誤りではありません)。`context` は未知のプラグインにはいつでも
`{ breadcrumb: [] }` を返します。

<!-- u 7a9670811789 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | heading | heading -->
## 17. 支援のラベル (v2.5 -- 2.5.0-alpha.5 で出荷 / RFC V25-03)

<!-- u e6e2f1eecf4e | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
人が読めるラベルの正規の解決です。スクリーンリーダー、音声の読み上げ、
音声の流れ、監査の記録、携帯の支援の面のための、ひとつの関数です。

<!-- u 2ee6d3c1ba46 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  プラグインか nac_id が見つからなければ `null` を返します。見つかれば、
  次の厳密な優先の順に従うラベルを返します。

<!-- u d1332c239eaf | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  1. **`aria-label`** -- まず支援技術。空白だけでなければ尊重します。
  2. **見える文字列** -- その要素の `textContent` から、`data-nac-id`
     を持つ入れ子の部分木を除いたもの (それらには自分の narrate の
     解決があります。読み上げの出力が範囲内に収まるよう除きます)。
  3. **`data-nac-label`** -- 書く人による明示の上書き。見える文字列に
     記号の字形や i18n の鍵が入っているときに役立ちます。
  4. **最後の頼みの `nac_id`** -- 最悪の場合で、「ラベルが書かれて
     いない」ことを示します。

<!-- u ca12e3704975 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  どの段でも、空白だけの値は次の段へ落ちます。

<!-- u 05527df57e48 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
**検証:** `validate_global()` は、上の段のラベルをどれも持たない
序数の形の nac_id (`btn-1`、`btn-2`、...) について、
`plugin_instance_violations` の入れ物に警告を出すことがあります。

<!-- u 8352032c85cd | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | heading | heading -->
## 18. 効果の検出 (v2.5 -- 2.5.0-alpha.5 で出荷 / RFC V25-04)

<!-- u 229a636ff25c | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
「沈黙の被害」の隙間を埋めます。エージェントは、命令が出たことだけで
なく、動作の効果を確かめます。二つの原語はどちらも `NAC.read()` と
組み合わさるので、V25-01 のどの backend でも働きます (postmessage、
sdk-call、dom-mirror、...)。

<!-- u fbede61e05ec | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  比べ手が真を返すか期限が来るまで、`NAC.read(plugin, statePath)` を
  繰り返し問い合わせます。解決した値で解決し、期限では
  `NacError('timeout', ...)` で拒否します。

<!-- u 2f8b051e6a19 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  問い合わせの途中の読み取りの失敗は、期限まで再試行されます
  (硬い誤りではなく「まだ見えない」として扱います)。

<!-- u 31222acebd2a | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  選べる項目:
  - `timeout_ms` (既定は `5000`)
  - `poll_ms` (既定は `100`)
  - `comparator` (既定は `(cur, want) => cur === want`)
    `(current, expected)` を受け取り、真偽値を返します。

<!-- u bfe42d1abbb0 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  状態を読み、`actionFn()` を待ち、もう一度状態を読みます。二つの写しと、
  JSON-stringify の比較で求めた真偽値 `changed` を返します (なので
  `undefined` と値の対比も、変わったと示されます)。読み取りの失敗は
  `undefined` に畳まれます。

<!-- u 261f5079717f | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
**組み合わせについての注意:** `diff` が捉えるのは始めと終わりの写し
だけで、動作の内側の途中の状態は見**ません**。「状態がどこかの時点で
ある特定の値を通る」ことが関心なら `expect` を使ってください。

<!-- u 88a0b938d8fe | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | heading -->
## 19. 画面なしの輪郭 -- 面としてのマニフェスト (v2.7)

<!-- u 928d9c18c8e6 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
1 から 14 までの節は節点を指す。15 節は節点が到達できない面を指す。
どちらも、文書がまったくないときに何が起きるかを言っていない。
15.12.7 はその場合をここへ送る。

<!-- u b153ee5f21b3 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
この節は原始機能もバックエンドも足さない。言っているのは、拡張
コントラクトがすでに能力のインターフェースだということである。
結びつきのすべてが文書なしで面に到達するプラグインは、文書なしで
操作できる。そして `plugins()` と `describePlugin()` が解決の面に
なる。マニフェストを読み、頁は決して読まないからである。欠けていたの
は経路ではない。宣言と拒否と、そして本当に存在しなかった一つのもの
-- DOM ではない出自の経路である。

<!-- u fbfc9a592553 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
**これが protocol について決めること。**二つの言明は同時に真では
ありえないからである。NAC3 は能力についてのコントラクトである。文書は
その最も普通の姿であり、15 より前のすべての節が書いているのはその姿で
あり、頁があるなら採用者はこれからもそれに頼るべきである -- しかし
それは定義ではない。名前は、コントラクトが言うものに対して解決される。
文書があれば節点に、なければ宣言された動詞・状態・イベントの経路に。

<!-- u a674c817692d | 97 97 19.1 The profile is declared, and the predicate is mechanical | heading -->
### 19.1 輪郭は宣言され、述語は機械的である

<!-- u 469670229052 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
マニフェストは、それを宣言することで輪郭に入る。

<!-- u b882bf1557cc | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
15.4 の九つのバックエンドのうち、三つは文書なしで面に到達し、六つは
しない。これは方針ではなく、それぞれが何をしているかという性質である。

<!-- u ec9fd021b8d2 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
| バックエンド | 輪郭の中か | 理由 |
|---|---|---|
| `sdk-call` | はい | 登録された API ハンドル、または大域オブジェクトの上で点つなぎの経路をたどる |
| `emitter-listen` | はい | ライブラリ自身の発信器を購読する |
| `synthetic-poll` | 継ぐ | 観察する状態の経路を読み直す。すべてが DOM 不要であるときに限り DOM 不要 |
| `postmessage` | いいえ | CSS 選択子が見つけた iframe の `contentWindow` へ送る |
| `postmessage-listen` | いいえ | 同じ iframe で `window.message` を濾す |
| `script-bridge` | いいえ | CSS 選択子が見つけた iframe の `contentWindow` へ送る |
| `dom-mirror` | いいえ | CSS 選択子が見つけた DOM の要素を読む |
| `same-origin-window` | いいえ | iframe の `contentWindow` の中を読む |
| `synthetic-mutation` | いいえ | `MutationObserver` で DOM の変化を観察する |

<!-- u 5b35c540a85e | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
規則:

<!-- u 8a1e772fc399 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
1. **輪郭は決して推測されない。** `headless` がなければ外側であり、
   2.7 より前に書かれたすべてのマニフェストがそれである。宣言する場合
   は真偽値でなければならない。文字列の `"true"` は打ち間違いであり、
   入りたかった輪郭の外にプラグインを黙って置いてしまうので、変換せず
   に拒否する。
2. **宣言されたマニフェストは登録の時点で検査される。**
   `registerPlugin` は、いずれかの結びつきが文書を必要とするときに
   `invalid` で拒否しなければならず、問題のあるものを名指しする --
   参照実装はさらに一覧全体を `err.dom_required` に載せて返す。採用者
   は作業台の上で知る。画面のない機器の上ではない。
3. **状態の連鎖は最初の輪ではなく全体が検査される。** 退避先が
   `dom-mirror` である連鎖は、ブラウザでは動き、ブラウザがなければ何も
   しなくなる。輪郭の外ではそれは正当な退避の連鎖であるが (15.6)、
   中では宣言の誤りである。
4. **`synthetic-poll` は問いを継ぐ。** 観察するそれぞれの状態の経路
   から継ぎ、マニフェストが宣言していない観察対象の経路はそれ自体が
   拒否される。宣言されていない状態への巡回は解決し、そのあと決して
   発火しない。15.4 がすでに拒否している失敗の形である。
5. **`profile(slug)` は登録済みのどのプラグインにも答え**、宣言の
   有無によらず二つの問いを分ける。`declared_headless` はマニフェスト
   が主張したこと、`headless` はその結びつきが測ったことである。頁
   なしで動くのにそう言わなかったマニフェストで両者は食い違い、それは
   エージェントが見つけて役に立つことである。
6. **記述子がそれを運ぶ。** `plugins()` と `describePlugin()` は
   `headless` を見せるので、プラグインを見つけたエージェントは、頁が
   必要かどうかを知るために二度目の呼び出しをしなくてよい。

<!-- u ec19aff6b030 | 98 98 19.2 Resolution without a document | heading -->
### 19.2 文書なしの解決

<!-- u daaf45759601 | 98 98 19.2 Resolution without a document | prose -->
この輪郭の識別子の空間は、マニフェスト自身の経路 -- 動詞、状態、
イベント -- である。`data-nac-*` の属性はない。付ける先がないから
である。

<!-- u e6e17a367429 | 98 98 19.2 Resolution without a document | prose -->
したがってエージェントは三つの手順で解決し、三つともすでに存在して
いた。見つけるための `plugins()`、形を読むための
`describePlugin(slug)` (15.11 のラベル、ヒント、引数、単位がそれを口に
出せるものにしている)、そして動くための `call` / `read` /
`subscribe`。`describe()` のスナップショットはない。写し取るものが
ないからである。マニフェストがスナップショットそのものであり、頁と
違って、エージェントが読んでいる間に変わらない。

<!-- u 9933f1bcf7dd | 99 99 19.3 The DOM primitives fail closed | heading -->
### 19.3 DOM の原始機能は閉じる側に倒れる

<!-- u 825fa3a1083b | 99 99 19.3 The DOM primitives fail closed | prose -->
文書がなければ、1 から 14 までの節の原始機能は `no_document` で拒否
しなければならない -- `find`、`click`、`fill`、`describe`、
`narrate`、`tree`、`context`、`validate_global`、そして文書に問い
合わせて名前を解決するその他すべてである。拒否は、実際に存在する扉
(`call` / `read` / `subscribe`) を名指しする。

<!-- u 2634f287a6b2 | 99 99 19.3 The DOM primitives fail closed | prose -->
以前のふるまいは無益より悪かったので、二つ注記する。

<!-- u e3670f12b4f6 | 99 99 19.3 The DOM primitives fail closed | prose -->
- 2.6 までこれらの原始機能は、たまたま最初に文書に触れた行から、
  生の `ReferenceError: document is not defined` を投げていた。これは
  呼び出し側が分岐できる符号ではなく、拒否ではなく実装の不具合のよう
  に読める。
- `validate_global()` は、存在しない木に対して `{ok: true}` を返して
  いた。偽の緑は落ちるより悪い。頁がない場所で、適合した頁があると
  ビルドの工程が報告しえた。

<!-- u 76d8e7cf4ac9 | 99 99 19.3 The DOM primitives fail closed | prose -->
これが変えないこと。文書が存在しない場所で実装を読み込むこと --
Node、ワーカー、SSR のビルド -- はこれまで通り支えられ、これまで通り
静かである。2.2.1 からそうである。拒否するのは DOM の原始機能を呼んだ
ときだけで、しかも名前で拒否する。

<!-- u 5b328b845ae6 | 100 100 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 DOM のイベントなしでの確認と出自

<!-- u 0d0942ab779e | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
15.7 の `nac:plugin:*` の系列は `document` の上に送られる。文書が
なければ、2.6 までのすべての版はそれを失っていた。送出が
`try/catch` の中にあり、呼び出しは成功を報告し、行が捨てられたことは
どこにも書かれなかった。監査できない動作は 7 節が取り除くために存在
する静かな損害であり、実装自身がそれを犯していた。

<!-- u 236c2060ddfe | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` は DOM ではない経路を据える。** 受け口は
  `{type, detail}` を、DOM の系列と同じ型の名前と同じ詳細の形で受け
  取る。変わるのは経路で、コントラクトは変わらない。これは加算的で
  ある -- 文書がある場所ではイベントはこれまで通りそこへ届くので、
  監査の記録を集めるために受け口を据えても、既存のどの消費者からも
  何も奪わない。
- **受け口は投げてはならない。** 行が出るときには効果はもう起きて
  いるので、実装はそれを取り消してはならず、やり直してもならない。
  呼び出し側に負っているのは数である。投げる受け口のために失われた行
  は `provenanceStatus().sink_errors` に報される。
- **輪郭の中では、経路がなければ呼び出しもない。** プラグインが
  `headless: true` を宣言し、文書も受け口もないとき、`call` /
  `read` / `subscribe` は送出の前に `provenance_unobservable` で
  拒否しなければならない。拒否は出口として `setEventSink` を名指し
  する。
- **輪郭の外では、失われた行が数えられる。** 輪郭を宣言しなかった
  マニフェストは 2.6 のふるまいをそのまま保ち -- 呼び出しは通り、行は
  捨てられる -- その捨てられた分が `provenanceStatus().dropped` に
  落ちる。数えることが床である。拒否してしまえば、いま実装を
  サーバー側で走らせているすべての採用者にとって、更新が壊す変更に
  なってしまう。
- **効果の確認はまた 15.12.2 の規則である。** 動作の効果は、
  `emitter-listen` を通して面自身のイベントで確認するか、宣言された
  状態を `expect` / `diff` (18 節) で読んで確認する。DOM のイベント
  では決して確認しない。そんなものはないからである。

<!-- u 8183dcfa95b6 | 101 101 19.5 What the profile does not promise | heading -->
### 19.5 輪郭が約束しないこと

<!-- u f07821c994ac | 101 101 19.5 What the profile does not promise | prose -->
- **話し声は扱わない。** 認識と合成はこの仕様の外 (11 節) にあり、
  この輪郭はそれらを中に引き入れない。
- **運搬は扱わない。** 画面なしのプラグインが自動的に遠隔になるわけ
  ではない。エージェントとアプリケーションがどう互いに届くか -- 同じ
  処理の中で、ソケットで、待ち行列を介して -- は採用者のものであり、
  頁のときとまったく同じである。
- **これは権限の仕組みではない。** DOM の輪郭がそうでないのと同じ理由
  である。宣言された動詞は意図の水準の合図であり、サーバーは依然と
  してすべての呼び出しを認可する。
- **音声のアプリケーションが画面なしであるべきだとは言っていない。**
  存在して印の付いた頁は、普通の場合であり、安い場合でもある。この
  輪郭は、頁がまったくない場合のためのものである。

<!-- u 270cdfa98570 | 101 101 19.5 What the profile does not promise | prose -->
参照プラグインと受領証: `demos/v27-headless-voice/`。
`scripts/run-demo-v27-headless-voice.mjs` が動かす。`document` も
`window` もない処理の中で、公開された package の入口から実装を読み
込み、予約を端から端まで取る。画面なしの一回の走行の受領証は、
書き起こしと監査の跡であって、画面の写しではない。

<!-- u c48006682db5 | 101 101 19.5 What the profile does not promise | prose -->
*この文書は NAC3 v2.5 の正規の仕様です。0-14 節は v2.4 安定版から
変わっていません。15-18 節は v2.5 で、19 節は v2.7 で出ます。このファイルへの編集は
仕様の変更にあたり、RFC が必要です。`CONTRIBUTING.md` を見てください。*
