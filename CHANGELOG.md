# Changelog

## app v138 - 2026-12-23

- 記録中の「写真」から動画を選んだあと、読み取りが始まらず選択画面に戻ることがある問題を修正しました。読み取り中は進み具合を表示します。矢は確認画面で記入を押すまで記録に入りません。
- 分析の「射型」でも、選んだ動画を受け取れるようにしました。端末が自動再生を止めたときは「読み取りを始める」を押すと、同じ動画で続けられます。

## app v137 - 2026-12-23

- 記録中に「屋外」の右の「写真」を押しても反応しない場合がある問題を修正しました。起動時に読み取り機能を読み込めなかったときは、写真ボタンを押すと再取得します。通信が戻るまで、入力済みの矢を残したまま記録を続けられます。
- 小さな画面にも「写真」と表示します。横向きで高さが足りないときに、下の操作欄や「1射戻す」の後の通知が写真ボタンを覆う問題を修正しました。
- パソコンや横向きのタブレットで「写真」を続けて押しても、読み取り画面がすぐに閉じないようにしました。「やめる」、上部のつまみ、Esc キーで閉じられます。

## app v136 - 2026-12-23

的を撮影すると、矢の位置と点数を読み取って記録にまとめて入れられるようになりました。記録、分析、対戦、射型、ノート、弓具の画面も見直しました。

### 写真・動画から点数を記入

- 記録中に「写真から点数を読み取る」を開き、「動かしてスキャン」で的を写したままゆっくり左右に動かします。ある角度で重なっている矢を、別の角度から見つけやすくなります。
- 1枚の写真、同じエンドを違う角度から撮った写真（最大8枚）、短い動画も使えます。解析は端末内で行い、写真や動画をアプリに保存したり外部へ送ったりしません。
- 影や重なりで本数や位置がずれることがあります。記入前にピンを確認し、必要に応じて追加、移動、削除してください。的の輪がずれているときは4点で枠を合わせ直せます。記入後もまとめて取り消せます。
- Android版にカメラの使用権限を追加しました。カメラのない端末でも写真や動画を選べます。

### 練習中の操作と振り返り

- 編集中の矢と次に記入する場所を区別し、矢を削除した直後に取り消せるようにしました。屋外用の表示と小さな画面での操作も調整しました。
- リカーブのセット戦とコンパウンドの15射に対応しました。ページを再読み込みしても対戦を続けられます。
- 分析でエンドを選ぶと、矢の位置、密度、推移が連動します。記録した風の条件を残したまま、風向や風速を変えて試算できます。
- 射型の動き、時間、2射の比較、動画をタブで切り替えられます。ノートには矢の分布を、弓具には距離別のサイト値を表示します。

### 保存とオフライン利用

- 記録中の矢を履歴とは別にすぐ保存し、控えは最大4世代を保ちながら変更した分だけ書き込みます。採点規則、矢の円の大きさ、練習データのスキーマは従来どおりです。
- 電波が弱いときは、2.5秒待っても応答がなければ端末に残っている画面やファイルを使います。

## app v135 - 2026-11-27

記録が多いときの重さを減らし、見直しで見つけた不具合を直しました。点数の数え方、サイトの判定の計算、保存の形式は変えていません。

- 記録が多いときに軽くなりました。1,000 回の記録で、分析タブを最初に開く時間が約 5 分の 1、記録を終える時間と 1 射ごとの保存が約半分になります。外れた矢を見分ける重い計算を、画面が使うときだけ、矢の位置が変わった記録だけ行うようにしました。表示する値は同じです。
- 記録
  - 40cm 三つ目的で矢を 1mm ずつ動かすと、となりのスポットの輪に触れても M のままでした。近い方のスポットへ移して採点します。
  - 記録の条件で距離を変えても、前の距離のサイトの値が残っていたのを消すようにしました。手で入れた値はそのままです。距離の決まったラウンド（70m 72射 など）のまま別の距離にしたときは、自由練習に戻します。
  - 1 エンドの本数で割り切れないラウンド（30m 36射を 5射ずつ など）で、規定の射数を超えて入っていたのを止めました。
  - 記録を終えた直後に「点数や位置を直す」を開くと、前に選んでいた矢が選ばれたままで、最初のタップでその矢が動いていたのを直しました。
  - 位置のある矢が 1〜2 射のとき、結果とノートにグルーピングの半径を出さないようにしました（分析タブと同じく 3 射から）。
- 分析・ノート
  - グルーピングと比較のタブで、あとで記録した練習が出なかったのを直しました。新しい順の 200 件より古い記録の「分析で見る」でも、その記録を出します。
  - 消した弓具で絞り込んだままになっていたのを、「すべて」に戻すようにしました。
  - 結果・ノート・分析の的の図の上に指を置いても、画面を動かせるようにしました。
  - ゴミ箱から戻した練習が、同じ日のあとの練習より新しい扱いになっていたのを直しました。
- サイト・弓具
  - 以前の記録のサイトの目安が、その日よりあとの練習を「同じサイトで打った前の練習」に数えていたのを直しました。その日に出た目安と同じになります。
  - 上下も左右も空のサイトの記録を保存できないようにしました。クリック換算の 2 つの欄を続けて入れられるようにし、「4,5」や全角の数字も読みます。
  - 空気抵抗の係数の入力候補を、いまの計算の前提に合う値（1.50〜2.60）にしました。以前の候補を選ぶと、風で流れる量を半分以下に見積もっていました。
  - 練習で使った自作ラウンドを消したり射数を変えたりしても、過去の練習の表示（ラウンド名・満点）が変わらないようにしました。
- 保存
  - 記録が多くなって端末の空きが足りなくなったとき、それ以後の保存がすべて失敗していたのを、古い控えから外して保存するようにしました。
  - 読み込み・復元の前の状態の控えを、確実に残すようにしました。控えを残せないときは、進めてよいかを先に確かめます。
  - 同じ端末でアプリを 2 つのタブで開いているとき、片方で保存した練習をもう片方が上書きして消していたのを、読み込み直すようにしました。
  - バックアップの共有をやめたときに、ファイルが保存され「書き出した」ことになっていたのを直しました。記録の途中に「新しい版に更新する」を押したときは、理由を出します。
- 射型の記録（試験中）
  - 写りの足りない撮影がいちばん新しいとき、推移が空になっていたのを直しました。
  - 「記録を始める」の 2 度押しで撮影がすぐ終わる、カメラだけが止まったときに何も言わない、録画を止めた直後に「動画を残す」と出て押すと動画を捨てる、を直しました。台を動かしたあとは余白を測り直します。
- 確認: check:all・lint・書式チェック・Playwright 510 件が成功しました。新しく足した検査は、直す前のコードで落ちることを確かめています。iPhone の実機ではまだ確かめていません。

## app v134 - 2026-11-24

アプリ全体の見た目（Quiet Native Instrument）と射型の記録画面の図表・カメラ表示を刷新しました。点数の数え方、矢の円の大きさ、サイトの判定、保存の形式は変えていません。

- 全体の見た目と操作: 影や過剰な装飾・グラデーションを排し、純正ツールとスポーツ記録帳のような白いグループカードと 1px 罫線・墨黒アクセントの配色に整えました。ノートは月単位でつながる一覧表示にし、検索欄・点数入力時のキーボードショートカット（`X`/`0`–`9`/`M`/`Backspace`/`Enter`）も整えています。
- 射型の記録 v2（分析 > 射型・撮影・結果・詳細・動画確認）: `formV2W()` の SVG 等倍スケールをカード内幅へ合わせて 320px での文字縮小を解消し、時間の帯・射の順の図・推移・骨格の重ね図・1射詳細バー・カメラ上の骨格オーバーレイを精密計測器として見やすく整えました。
- 確認: `build:web-assets`、`check:app`、`check:globals`、`check:ui`、`check:voice`、`check:security`、`check:pwa`、`check:storage`、`check:version`、`check:distribution`、`lint`、`format:check`、Playwright 監査に合格しています。

## app v133 - 2026-11-18

仮で入れた見た目の変更（v132）を戻しました。画面の見た目は v131 と同じです。点数の数え方、矢の円の大きさ、サイトの判定、保存の形式は変えていません。

- 仮反映の撤回: 配色・カード・グラフの面塗り・日付枠・切り替えボタンなどの見た目を v131 の状態に戻しました。v131 で入れた操作上の改善（ノート検索・スクロール保持・未保存確認など）はそのままです。
- 版: すでに v132 を受け取った端末でも入れ替わるよう、Service Worker の版を 133 に上げました。
- 確認: check:all（言葉の検査 1,701 文・版の一致 v133 を含む）、lint、書式チェック、配布版の Playwright 495 件が成功しました。

## app v132 - 2026-11-17

仮で見た目（配色・面のまとまり・グラフ）を整えました。オーナー確認のあと、v133 で戻しました。

## app v131 - 2026-11-17

小さな画面での収まり、記録中のスコア表の動き、ノートの探しやすさ、入力中の保護を磨きました。点数の数え方、矢の円の大きさ、サイトの判定、保存の形式は変えていません。

- 初回と記録の条件: はじめて開いた画面で、幅の狭い端末（320px）でもボタンが画面からはみ出さないよう縦に並べました。記録の条件の画面では、下までスクロールしても左上の「記録」からすぐ戻れるようにしました。機能案内の閉じるボタンも押しやすい大きさ（44px）に広げました。
- 記録中: スコア表を上にスクロールして前のエンドを見返している間は、矢を打ったり微調整したりしても勝手に一番下へ戻らないようにしました（エンドを確定したときだけ新しい行へ進みます）。過去のエンドの矢の色も、黒や青の帯の上で見分けやすい色に変えました。
- ノート: 一覧の上に文字で探す欄を付けました。メモの本文、タグ、セッティング名、天気、その日の変更から絞り込めます。「合う記録がありません」と出たときは、その場のボタン1つですべての記録に戻せます。
- ノートの詳細: エンド数の多い記録でも、右上の「操作へ」から「点数や位置を直す」「スコア表を画像で保存」「分析で見る」へすぐ移動できるようにしました。
- 入力の保護と使いやすさ: セッティングの編集・最初の登録・サイトの記録・サイト合わせで、入力した内容を保存せずに閉じようとしたときに確認を出すようにしました。サイトの「クリック換算の設定」では、上下の欄から左右の欄へ移るときに欄が閉じないように直しました。
- 確認: check:all（言葉の検査 1,701 文・版の一致 v131 を含む）、lint、書式チェック、配布版の Playwright 495 件が成功しました。

## app v130 - 2026-11-15

アプリ全体の言葉を、射場で読んで分かりやすい言い方に書き直しました。点数の数え方、サイトの判定、保存の形式は変えていません。

- 統計の言葉（95%区間・標準偏差など）は「詳しく」の中に移しました。画面にはまず結論を書き、ふだんの幅は「ふだん ±3 点ほど上下します」「たまたまの差かもしれません」のような言い方で伝えます。
- サイトの目安は「そのまま／まだ動かさない／まだ分かりません／右へ 1.5クリック」と表示し、続けて「矢は的の中心より左に 0.4cm・上に 1.2cm の所に集まっています」「サイトはそのままで大丈夫です」と書きます。動かすかどうか、向き、量の計算はこれまでと同じです。
- 言葉をそろえました。
  - 射の動作: 離れ → リリース、弓手 → 押し手、保持 → フルドロー
  - 呼び名: セッション → 練習、サイト台帳 → サイトの記録、校正 → サイト合わせ、ステージ → ○距離目、キャンセル → やめる
  - 分析タブ: 「着弾」 → 「グルーピング」
- 引き戻しと線かみは、これまでの言い方のままです。保存されている理由のタグや弓具の選択肢の値は変えていません。表示するときだけ新しい言い方に置き換えます。
- 確認: check:all（言葉の検査 1,697 文を含む）、lint、書式チェック、Playwright 489 件が成功しました。言葉の決まりと用語集は [docs/design/voice.md](docs/design/voice.md) にあります。

## app v129 - 2026-11-14

射型の記録（設定で入にする試験中の機能）を作り直しました。練習の記録・点数・サイトには影響しません。以前の射型の記録は、中身を変えずに「以前の記録」として残します。

- 撮り終えてから解析します。撮影中は骨格の位置を端末の記憶にためるだけにして、終わったあとで全体の流れから射と引き戻し、離れの瞬間を決めます。判定の基準は、その撮影の中の自分の動きから決めます。映像と骨格の流れは保存しません。
- 縦向き・横向き・左利きでも同じ値になるようにしました。これまでは縦向きで撮ると、アンカーの値が約3倍にずれていました。
- 撮る前に、写り・大きさ・余白・向き・速さを確かめる画面を出します。撮影中は目安の射数だけを表示します。この数は、離れの4〜5秒後に増えます。
- 結果画面では、その撮影の中で「ほかの射と違った射」を一文で示します（例:「4 射目は、保持が 5.6 秒でした。ほかの 5 射は 3.3〜3.8 秒です。」）。測定のゆれより小さい差は「違い」として出しません。離れがはっきり写らなかった射は数に入れず、「射数を直す」で足せるようにしました。
- 射ごとの構えを重ねた図、項目を選んで見る推移、骨格を重ねて映像を見直す画面、映像を端末に保存する機能を加えました。推移は同じ撮り方の記録どうしだけで比べます。設定で身長を入れると、長さを cm でも示します。1回の撮影で36射を超えた場合は、記録を分けて保存します。
- 以前の記録の画面から、「安定」「ばらつき大」「いつも通り」などの評価の言葉と、根拠のない助言を外しました。
- 「検証用の診断データ」は、新しい解析の要約を書き出す形に変えました。映像・日時・メモ・身長は含みません。
- 確かめたこと:
  - 正解の分かっている模擬の射手（35場面・1,170射）で、離れの時刻を ±0.15 秒以内に見つけた射が、これまでの仕組みの 8 射から 1,113 射になりました。射のない場面で射を数えた回数と、引き戻しを射と数えた回数は 0 です。仕組みと結果は [docs/design/form-v2/](docs/design/form-v2/design.md) にあります。
  - 実際の射を iPhone で撮った確認は、まだしていません。
- 公開前の確認: check:all・lint・書式チェック・Playwright 489件が成功しました。

## app v128 - 2026-11-13

v127 の見直しで残っていた小さな問題を直しました。画面と保存形式は変わりません。

- 記録画面を離れたあとも、拡大鏡のための見えない要素が画面の裏に残っていたのを、離れたときに外すようにしました。
- タッチ操作の仕組み（PointerEvent）を持たない古いブラウザで、記録画面を描き直すたびにマウス操作の受け口が増えていたのを、1組だけにし、記録画面を離れたら外すようにしました。
- 「中心を拡大」の状態が次の記録に持ち越されていたのを、記録ごとにしました。中断して再開した同じ記録では拡大のままです。
- Safari 15 以前のように @container が無いブラウザでも、短い画面で修正バーを開いたときに、欠けたスコア表を隠すようにしました。
- 確認: check:all・lint・書式チェック・Playwright 460件が成功しました。

## app v127 - 2026-11-13

画面を骨格から作り直しました（UI v5）。点数と矢の円の判定、保存形式、保存された点数は変わりません。

- 画面の構成: 上の帯をやめ、下のタブを 記録・ノート・分析・弓具 の4つにしました。サイトは弓具の中へ移りました。設定は、記録タブの右上と記録中のメニューから全画面で開きます。新しく入れたときの既定の表示はダークです（いまの設定はそのまま）。
- 記録中: 的を広く使う画面にしました。スコア表は公認大会の採点用紙と同じ並び（回・3射・3射・計・累計・10（X含む）・X）で、18m・25m の40/60cm的は10・9を数えます。確定したエンドは点の高い順に並べ、保存は打った順のままです。行を押すとそのエンドを開いて直せます。的を使わずに点数だけを入れる入力も選べます。位置のない矢は合計に入り、図・統計・サイトの計算には使いません。
- 結果とノート: 終了後の結果を全画面にし、同じ条件の前回との比較を数字で示します。履歴はノートになり、練習の記録とメモだけの日を同じ並びで読めます。メモとタグは記録ごとに書けます。
- 分析: 点数・着弾・比較・射型 の4つに分けました。
- 弓具: セッティングを仕様表で、変更の履歴を日付順で示します。サイトは目盛りの図と距離ごとの値を並べ、調整の目安では左右・上下ごとの判断に、着弾中心・射数・95%区間・判断の決まりを添えます。
- 設定: 表示・記録・データ・アプリ に分け、データを置き換える操作や消す操作には行ごとに注意を書きました。CSV の書き出しは、元に戻せないため、バックアップの「最後の書き出し」に数えなくなりました。
- 言葉: 励ましや断定の言い方をやめ、事実、根拠（射数・期間・条件）、不確かさの順に書きます。「射形」は「射型」、「用具」は「弓具」にそろえました。
- 不具合の修正: 過去の記録を直している途中に、ノートからその記録のメモやタグを変えたりゴミ箱へ移したりすると、編集を終えたときにその変更が消えたり記録が戻ったりしました。編集の途中は、ノートから書き換えられないようにしました。このほか、書き出しのあとに「選んだ控えに戻す」と別の控えが戻ることがある問題と、同じ日の後の回がノートで前の回として扱われる問題を直しました。
- 手で直した点数の印: 「点数だけ直す」で位置から決まる点と違う点にした矢は、スコア表に加えて、記録中・結果・ノート・分析の的の図でも矢円の右上に * を付け、図の下に何射あるかを書きます。矢円の大きさと位置は変わりません。
- 見本データ: 「架空のデモデータで試す」の点数を、矢の位置から記録と同じ判定で決めるようにしました（以前は図の円と点数が合わない矢がありました）。すでに入れた見本は書き換えません。消して入れ直すと新しい見本になります。
- サイト値の読み方: 「5,2」のようなカンマの小数や全角の数字、「5.2 無風」のように後ろに文字がある値を、台帳・目盛りの図・予測・調整の目安・校正で同じ数として読むようにしました。以前は台帳では数値なし、予測では 5 として読んでいました。保存された文字は変えません。
- 確認: check:all・lint・書式チェック・Playwright 456件が成功しました。設計と判断の記録は [docs/design/v5/design.md](docs/design/v5/design.md) にあります。

## app v126 - 2026-11-12

計算の中核（採点・グルーピング統計・サイト調整の判定・弾道・サイト予測）を作り直しました。

- 線かみ判定を矢の実際の太さ（用具の矢径、未入力は5.7mm）で行うようにしました。これまでは矢の太さを的の直径÷85（122cm的で約2.9cm径）として判定しており、70m・72射で平均約13点高く出ていました。過去の記録の点数は書き換えず、履歴詳細に実寸判定の点数を並べて表示します。
- サイトを動かすかの判定を、本数を考慮した統計（グルーピング中心の検定と、誤差に応じて控えめにする補正量）に変えました。中心が合っているのに「動かす」と出る割合が6本で約9割から約5%になりました。横風の日は推定横流れを左右の誤差として扱い、風上を狙って修正した人に逆向きの提案を出しません。
- 弾道モデルの初速（ブレースハイトを引いたパワーストロークと仮想質量）と空気抵抗（実測に基づく係数）を直し、距離別サイト値の予測を弾道モデルへの当てはめに変えました。実測範囲の外の予測誤差が数mmから1mm前後になります。
- グルーピングの数値を、全部の矢で計算した「全射RMS」を正式な値にしました（以前は外れ値を除いた後の値でした）。外れ値候補を除いたRMSとロバストRMSは参考値として「詳しく」に並べ、外れ値候補の判定は記録した順番に左右されない方式（MCD法の順位と検定）に変えました。サイトの判断だけは外れ値候補を除いた中心を使います。CSV出力の `group_*`・`sigma_*` は全射の値に、`excluded` は外れ値候補の本数になり、研究用の比較列（区間・除外後・ロバスト・旧方式・共分散）を末尾に追加しました。以前に出力したCSVとは `group_*` などの意味が違うため、`stats_version` 列で区別してください。散り方の診断や「ズレだけ直す」の助言も、外れ矢1本に左右されないよう外れ値候補を除いた統計で判断します。仕様は [grouping-v3](docs/design/grouping-stats-v3.md) にあります。
- 数式と根拠は [計算の中核の作り直し](docs/design/math-core-rebuild.md) にまとめました。

## app v105 - 2026-10-04

- 練習終了後、得点・本数・平均と前回比較を最初に読める順にしました。サイト調整の判断も続けて確認できます。156テストと公開更新・記録保持・オフライン終了を確認しました。[結果画面の受入記録](docs/codex/summary-order.md)を参照してください。

## app v104 - 2026-10-04

- 微調整の方向と削除に、操作を示す日本語の名前を付けました。読み上げ向けの操作名とキーボード操作を検証し、配置は保っています。149テスト、公開更新・記録保持・オフライン再開を確認しました。実物のiPhone/VoiceOverは未確認です。[操作名の受入記録](docs/codex/correction-control-names.md)を参照してください。

## app v103 - 2026-10-04

- 矢を選ぶと微調整ボタンがすぐ見えるようになりました。固定操作列や記録通知に隠れず、連続調整中は画面を動かしません。147テスト、公開版の更新・記録保持・オフライン再開を確認しました。詳細は [微調整入口の受入記録](docs/codex/correction-entry.md) を参照してください。

## app v102 - 2026-10-04

- 的を二本指で触れたときに余分な矢が入る問題を修正しました。すべての指を離すと、通常の記録操作へ戻ります。CI139テスト、公開25ファイル一致、開いたままのv101からの更新・記録保持・確定・設定スワイプ・オフライン再開を確認しました。実物のiPhoneの二本指操作は未確認です。詳細は [二本指入力の受入記録](docs/codex/multitouch-input.md) を参照してください。

## app v101 - 2026-10-04

- 更新検証を事前準備し、開いたままの公開v100からv101へ更新して、記録保持・修正・エンド確定・次矢・設定スワイプ・オフライン再開を確認しました。アプリの変更は版番号だけです。CI131テスト成功、公開25ファイルと更新直後のコード・キャッシュが配信物に一致しました。的の二本指操作で余分な矢が入る問題は見つかったため、次の修正に残しています。詳細は [公開更新の受入記録](docs/codex/live-update-acceptance.md) を参照してください。

## app v100 - 2026-10-04

- 更新直後も新しいJS・CSSを読むよう配信URLと事前キャッシュを修正しました。CI131テスト成功、公開25ファイルの一致を確認しています。キャッシュが温かいv98・v99の隔離環境でも、記録操作とオフライン保存の整合を検証しました。実公開v99から新版表示までは確認できましたが、その後の記録保持の検証は検証用ファイル待ちで停止し、総合受入は未完了です。詳細は [更新修正の記録](docs/codex/warm-cache-update.md) を参照してください。

## app v99 - 2026-10-03

- 配信用JavaScriptを約29%軽量化して公開しました。元の編集用コードと名前・実行順を保ち、射形機能の既存ファイルも同梱しています。CI130テストと公開25ファイルの一致、新規画面の設定スワイプ・オフライン再開を確認しました。旧版を開いたまま更新する試験は失敗し、HTTPキャッシュを温めた隔離環境で旧コードが残る問題を再現しました。更新の修正と総合受入は未完了です。詳細は [v99公開の記録](docs/codex/release-v99.md) を参照してください。

## Performance tooling update - 2026-10-02

- 性能測定用のLighthouseを13.5.0へ更新し、エラー送信を明示的に無効化しました。CI129テスト成功、残っていたZIP依存の警告2件もGitHubで修正済みになりました。アプリv98の画面・保存・配信ファイルは同一です。速度改善はまだ未確認です。詳細は [測定環境更新の公開記録](docs/codex/lighthouse-upgrade-publication.md) を参照してください。

## app v98 - 2026-10-02

- 記録通知を操作列の上へ移し、「エンド確定」の文字が隠れないようにしました。ダークモードの通知も読みやすい配色に戻しました。
- 記録開始の「的」と「1エンドの本数」を入力欄の名前として結び付けました。表示はそのままで、名前による選択を確認しました。
- v98公開・CI129テスト成功。公開サイトで記録・修正・確定・設定スワイプ・オフライン記録保持を確認しました。詳細は [v98公開の記録](docs/codex/release-v98.md) を参照してください。

## app v97 - 2026-10-02

- 矢の微調整を閉じた後やエンド確定後、的が画面外に残っていた場合は、操作できる位置へ戻るようにしました。v97公開・CI120テスト成功。公開サイトで次の矢の記録、設定スワイプ、オフライン記録保持を確認しました。詳細は [v97公開の記録](docs/codex/release-v97.md) を参照してください。

## app v96 - 2026-10-02

- 「直近の得点」で表示する8件が揃ったら集計を止め、大量履歴でも画面に使わない過去の矢を読み直す処理を削減しました。表示と点数は維持しています。v96公開・CI116テスト成功。公開サイトの操作とオフライン記録保持も確認しました。詳細は [v96公開の記録](docs/codex/release-v96.md) を参照してください。

## app v95 - 2026-10-01

- 分析の用具・距離フィルタを名前で操作できるようにし、選択や解除の後も入力欄へ戻ります。用具・距離・期間の選択欄が固定ナビに隠れる場合は、見える分だけ位置を調整します。v95公開・CI116テスト成功。公開サイトでも表示位置・設定スワイプ・オフライン記録保持を確認しました。詳細は [v95公開の記録](docs/codex/release-v95.md) を参照してください。

## Development dependency update - 2026-10-01

- 開発用の既存間接依存3件を互換範囲内で更新しました。隔離環境で全体チェックと110テスト成功。GitHubの警告14件が解消状態になり、ZIP関連2件は未解決です。アプリv94の画面・保存処理は変更していません。詳細は [依存更新の公開記録](docs/codex/dependency-publication.md) を参照してください。

## app v94 - 2026-10-01

- 多距離ラウンドの履歴を折りたためるようにしました。合計点・距離・本数を一覧で確認し、開くと各ステージの詳細へ進めます。絞り込み後は表示分の合計を明記します。
- v94を公開しました。CI110テスト成功、公開サイトの両ブラウザ320/375pxでラウンド開閉・詳細・絞り込み合計と記録保持を確認しました。実機iPhoneの操作感は未確認です。詳細は [v94公開の記録](docs/codex/release-v94.md) を参照してください。

## app v93 - 2026-10-01

- 大量履歴の「得点の内訳」で、同じ矢を繰り返し探す処理を削減しました。件数・割合・色は維持しています。
- CI106件成功、公開サイトの得点分布・設定スワイプを確認しました。配信サーバーを停止した検証では、両ブラウザでオフライン再表示と練習データ保持が成功しました。実機iPhoneの操作感は未確認です。詳細は [v93公開の記録](docs/codex/release-v93.md) を参照してください。

## app v92 - 2026-10-01

- 初回ガイドを記録操作の下へ移し、小さい画面でも続けて矢を記録しやすくしました。
- 公開サイトの320px・375px幅で6本記録・2エンド確定を確認しました。詳細は [v92公開の記録](docs/codex/release-v92.md) を参照してください。

## app v91 - 2026-10-01

- 記録後の「エンド確定」を画面下部に固定し、タブ切り替え後もスクロールせず押せるようにしました。
- ページ全体のピンチ・連続タップ拡大を抑え、スクロールと的専用の倍率切り替えを維持しました。
- 実機iPhoneでの操作感は引き続き確認対象です。

## app v90 - 2026-10-01

- 履歴や分析のタブを行き来したとき、直前に読んでいた位置へ戻るようにしました。初めて開くタブは先頭から表示します。
- 閲覧位置はアプリを開いている間だけ保持します。再読み込み後には引き継ぎません。
- 公開前検証：自動操作102件成功、v89からの更新・架空の練習記録の保持・オフライン再表示を確認。実機iPhoneでの操作感は未確認です。
- v90を公開しました。検証の詳細は [v90公開の記録](docs/codex/release-v90.md) を参照してください。

## v1.10.0 - 2026-07-15

### Summary

**射形トラッキングで射った矢がカウントされない問題を根本修正しました**。実射の診断データで「検出は発火していたのに、その後の処理が射を無言で破棄・誤取消していた」という因果連鎖を確定し、破棄の仕組み自体を運動学的な確認に置き換えました。射数が実際の射数と一致することが、実射プロファイル忠実の合成テスト45本・実映像5本・全既存テストで検証済みです。

### Fixed

- **射形トラッキング — 実射で射がカウントされない問題の根本修正**: 実射診断データ（2026-07-13〜15、4セッション）で真の因果連鎖を確定 — 発火は16回起きていたが、13回が発火後のショット要約 null で無言破棄され、生き残りの一部も誤取消で消失していた。以下の4修正で置換する
  - **ショット要約の段階フォールバック**: `summarizeFormShot` はアンカー登録が遅い射（実測: ANCHORING 出現が発火の 50-70ms 前）で要約窓が空になり null を返してショットを破棄していた。緩ゾーン→全有効フレームの段階フォールバックに変更し、**要約品質とショットのカウントを分離**（角度が出せない射は「—」表示で数える）
  - **出発確認（全発火に普遍適用）**: 従来 null 破棄が偶然担っていたスプリアス発火の抑制を運動学的原理で置換 — 発火後 400ms 以内に手が本当に離れた（anchorNorm≥0.65 が3連続）ことを要求し、ドロー/保持中の誤発火（手が留まる）は自己取消。姿勢ロスで観測できない場合は無罪推定
  - **アンカー復帰取消の時間ベース化**: 実フィールド（conf 0.5-0.7）のランドマーク幻出は2フレーム（33ms）を超えるラン長を持ち実射を誤取消していた（実測 3-4件）。連続ディップ 100ms 以上を要求（真のレットダウン復帰はアンカーに駐留するため影響なし）
  - **NB2（tier-2 ギャップ橋渡し）**: リリース瞬間の姿勢ロス 150〜350ms でアンカー証拠が時効し検出不能だった問題を、sticky アンカーの生存（レットダウンは方向チェックが遮蔽前に必ずクリアする非対称性）＋着地位置・落下・クロスギャップ速度ゲート＋着地後静止確認で橋渡し
  - **loose（誤配置アンカー + 強スパイク）**: 手首ランドマーク誤配置で anchorNorm が 0.35 以上に浮くと速度スパイク（実測 19〜64 tls/s）が見えていても発火不能だった問題を、緩ゾーン（0.6）の静穏保持（vel≤8 が 130ms 以上）と強スパイク（13 tls/s、レットダウン実測上限の4倍超）を条件に発火
  - 検証: 実射プロファイル忠実の合成マトリクス 45 シナリオ（回復系 12 / レットダウン安全系 29 / 既知限界 3 文書化 / スプリアス抑制 1）全緑、実映像ゴールデン再生 5 本回帰、既存境界テスト全緑、E2E 39 本
  - 既知の限界: 350ms を超えるトラッキング欠落は端点情報だけではレットダウンと物理的に判別不能なため対象外（診断データで頻度を監視）

### Changed

- 発火経路の計装 `debug.fireEvidence`（close/loose/nb2）と `debug.fireVel`（vel/nb/nb2）、取消理由 `debug.cancelReason`（anchor-return/nb2-drift/no-depart）を追加。フィールドでどの経路が発火・取消されたかを監査可能に
- 診断データ保存 ON 時の `rejectedFramesNear` 捕捉をフェーズ不問に拡張（スパイク maxV>4 と緩アンカー保持 anchorNorm<0.6。誤配置アンカーは DRAWING/SETUP とラベルされるため従来のフェーズ限定捕捉では診断に写らなかった）

## v1.9.1 - 2026-07-13

### Summary

**開発者向けの調査計装のみのマイナーリリース**。既存ユーザーの検出・判定挙動は完全に不変です。実射で6射中4射が消失した事例を受け、原因を切り分けるための計装データを大幅に拡張しました（設定 > 射形トラッキング > 検証用の診断データ保存 が ON のときのみ蓄積・保存）。

### Changed

- **開発者向け観測性（Plan-0.2, release-detection-triage-2026-07-13）**: 実射で6射中4射がFULL_DRAWフェーズにすら到達せず消失していた事例を受け、`rec.formPhaseDiag` の計装を拡張。判定ロジック（`scripts/46-form-core.js`）は無改変
  - `rejectedFramesNear` を FULL_DRAW だけでなく ANCHORING フェーズにも拡張（100ms間引き、ring buffer上限 200→400）。ゴールデン再生検証: FULL_DRAW未到達動画で0件→87件など、既存実装では観測できなかったフェーズ滞留がすべて可視化された
  - release fire（`released===true`）発生時、直前20フレームぶんのtraceを `releaseFires[]` に固定スナップショット保存（ring bufferの上書きを受けない）
  - session全体のphase滞在時間ヒストグラム `phaseHistogram` を `rec.formPhaseDiag` に追加
  - `shots:0` の解析セッションでも、設定 > 射形トラッキング > 検証用の診断データ保存 がONのときは閉じるボタンから診断専用レコード（0射・`formPhaseDiag`付き）を保存できるように変更（新規UIボタンは追加せず、既存の閉じるボタンの動作を切替）
  - いずれも既定OFF（`db.settings.formDebug===true` 時のみ）で、既存の `rejectedFramesNear` / `canceledEvents` の構造・保存条件は完全に維持（phase情報が加わるのみ）

## v1.9.0 - 2026-07-13

### Summary

**射形トラッキングの検出精度を上げました**。撮影中に姿勢がほんの一瞬ぶれるだけで、直前に検出した射が沈黙のうちに取り消される問題を修正しました。実映像5本での検証で誤取消がおよそ半減し、これまで0射だった映像で新たに検出できるケースも出ました（誤検出の増加はゼロ）。開発者向けには、なぜ発火しなかったかを後から解析できる計装データを追加しました。

### Fixed

- **射形トラッキング — 誤取消の削減**: 発火直後に姿勢が1フレームだけアンカー圏に戻るケースを「一時的なブレ」と見なして取り消さないよう変更（2連続フレーム要件）。実映像5本での検証: 取消イベント総数 16→8（50%減）、検出射数 1→2（新規発火）、既存の検出成功動画での偽検出は発生せず

### Changed

- **開発者向け観測性**: `stepFormPhase` の非発火・取消・sticky/FOLLOW・！usable の全 return path に判定内部値（`maxV`/`rise`/`nullFrames`/`conf`/`anchorNorm`/`closeFrames`/`hasNullGap`/`refractoryRemaining`）を含む `debug` を返却。設定 > 射形トラッキング > 検証用の診断データ保存 が ON のとき、非発火近傍フレームと取消イベントを `rec.formPhaseDiag` に集約保存（既定 OFF、ストレージ肥大なし、判定ロジック非変更）

### Not Changed

- 得点入力・グルーピング・自己ベスト等の分析は非変更
- 「今日の結果」・ゲーミフィケーション・射場モードの挙動は非変更
- SCHEMA_VER=5、既存データは無改変

### Under the hood

- リリース検出の多角診断ワークフロー（23仮説→11確認）を実施し、支配根因を self-cancel に絞り込み。診断レポート: `.company/research/topics/release-detection-triage-2026-07-13.md`
- ゴールデン再生ハーネスに `stepFormPhase` の `debug` を trace 経由で受け渡し、`db.settings.formDebug` OFF でも per-frame の判定内部値が実測できるように

## v1.8.0 - 2026-07-12

### Summary

**「今日の結果」**を追加しました。セッションを終えるたびに、前回との差・グルーピングの変化・自己ベストまでの距離・伸びの続き具合を、その場で1枚のパネルにまとめて表示します。過去の練習を履歴から開くと「この日の結果」として同じ振り返りができます。新しいデータの入力は一切不要 — いま記録しているスコアと着弾から自動で導き出します。

### Added

- **今日の結果（セッション終了時）**: 終了サマリに、(1) 前回（同じ距離・的）との得点差 (2) グルーピング（RMS）が締まったか広がったか (3) 同条件の自己ベストまであと何点か・更新したか (4) 得点/安定性の伸びが何日続いているか — を最大5行で表示。データが少ないうちは出せる行だけを表示し、初回は「基準ができました」の1行から始まります
- **この日の結果（履歴）**: 履歴タブから過去のセッションを開くと、その日時点のデータだけで同じパネルを再構成。「あの日は前の週よりこう変わっていた」を後から振り返れます
- 開発者向け: 純関数モジュール `scripts/49-todays-result.js` と専用チェック `check:todays-result`、E2Eテスト4本（計39本）

### Fixed

- ゲーミフィケーションの既定 OFF 補完を、破損したインポート/バックアップ（`settings.gamification` が `null` や非オブジェクトのケース）でも徹底（v1.7.1修正の追い打ち。通常起動での挙動変更なし）

### Not Changed

- 採点ロジック・保存形式・バックアップ/CSV 互換性・射形トラッキングのリリース判定しきい値・Service Worker 更新戦略
- 保存データへの追加なし（「今日の結果」はすべて既存の記録からの導出値で、端末内でのみ計算されます）
- ゲーミフィケーション（既定OFF）とは独立に動作します

## v1.7.1 - 2026-07-12

### Summary

v1.7.0 のフォローアップ修正。ゲーミフィケーションの既定と、屋外射場モードのダーク/自動テーマでのコントラスト回帰を直しています。既存の記録・保存データはそのままです。

### Fixed

- **ゲーミフィケーションの既定が誤って ON になっていた問題を修正**: v1.7.0 のリリースノートで「既定 OFF」と案内していましたが、実際には ON で出荷されていました。この修正以降にインストール/更新するユーザーは既定 OFF になります。既に v1.7.0 で有効化した方の設定はそのまま保持されます
- **射場モード（設定＞表示）をダークテーマまたはシステム設定が dark の auto で使ったときに、コントラストが逆に悪化していた問題を修正**: 見出しやサブ文字がほぼ読めない状態になっていました。dark / auto 各テーマの高コントラスト値を維持したまま射場モードが働くようにしました

### Added

- **屋外射場モード（設定＞表示）**: 直射日光下でも読めるよう、文字と得点チップのコントラストを AAA 相当まで引き上げるトグル。既定 OFF、ON で即時反映

### Not Changed

- 採点ロジック・保存形式・バックアップ互換性・射形トラッキングのリリース判定しきい値

## v1.7.0 - 2026-07-11

### Summary

初回起動オンボーディングと、練習継続のためのゲーミフィケーション（練習日ストリーク・フリーズ・12種バッジ・日次/週次/月次ゴール）を追加。ストレージ運用の安全対策として使用容量メーター・早期警告・保存領域の保護要求も入れました。ゲーミフィケーションは既定 OFF、既存ユーザーの操作・保存データはそのままです。

### Added

- **オンボーディング**: 初めてアプリを開いたときにウェルカム画面と「距離を選ぶだけ」のクイック設定（2画面）。距離を選ぶと的サイズと1エンド本数（18mのみ3本、他は6本）が自動で決まり、そのまま最初のセッションが始まります。「あとで設定」で従来のデフォルト（70m/122cm/6本）から始めることもできます。既存の記録があるユーザーには表示されません
- **機能発見ヒント**: 記録タブの上部に、使い始めの段階に合わせて1件だけ小さな案内バナーを出します（用具登録・分析・サイト調整・射形トラッキング・ホーム画面追加の順）。閉じるか案内先に移動すると、その案内は二度と出ません
- **ゲーミフィケーション（既定OFF、設定＞ゲーミフィケーションで有効化）**: 練習曜日を基準にした継続ストリークとフリーズトークン、12種のバッジ、日次/週次/月次のゴールリング。履歴タブの上部にストリークとゴールリング、分析タブの末尾にバッジ一覧が並び、セッション終了サマリではストリーク推移・フリーズ消費・新規解除バッジをその場で振り返れます
- **保存容量メーター**: 設定＞データに、いま使っている端末保存容量の目安を表示。使用率が80%を超えると練習終了時に「バックアップ保存をおすすめします」を一度だけ表示します（従来の「保存容量が足りません」は満杯後の事後警告だったため、その手前で気づけるようにしました）
- ブラウザ実行時のバックアップ節に「7日間アプリを開かないと保存データが消える可能性」の案内と「ホーム画面に追加」の推奨（対応環境のみ、ホーム画面から起動すると自動的に消えます）

### Changed

- 端末側で保存領域の保護（`navigator.storage.persist()`）を起動時に要求するようにしました。対応環境では設定＞アプリ情報に「保護された保存: 有効/未確定」として控えめに表示します。保存の書き込み経路自体は従来どおりです
- 安全スナップショット（万一に備えた自動バックアップ世代）を6世代から4世代に減らし、代わりに時刻が近い隣接世代を優先的に間引く選別に変更しました。最新・最古は常に保護され、実効容量が約1.5倍に改善します

### Fixed

- ゲーミフィケーションの起動時初期化で日付フィールドが文字列でない古い/破損したデータがあると、その後の描画が止まる可能性があった問題を修正
- バッジ解除日時が UTC 表示になっていた問題を修正（他画面と同じローカル日時に統一）
- 練習曜日を非常に古い日付にした場合、履歴タブの再描画が数百 ms かかることがあった問題を修正（判定範囲を過去5年にクランプ）
- オンボーディング後、ビューを切り替えるだけの起動で保存が発生し、安全スナップショット枠が意図せず消費される可能性を抑止
- インポート直後にリロードせず記録を続けた場合、輸入元の履歴を無視して「初矢」等の新規解除演出が誤発火する問題を修正（インポート時に同期バックフィルを実行）
- 古いスナップショットを復元すると、その時点で未解除だったバッジがバックフィルされずに欠落する問題を修正

### Not Changed

- 採点ロジック・保存形式・バックアップ/CSV 互換性・射形トラッキングのリリース判定しきい値・Service Worker 更新戦略
- 既存ユーザーの動作: ゲーミフィケーションは既定 OFF。オンボーディングは記録が1件でもある端末には表示されません
- arrowCheck の扱い（引き続き注釈のみ、自動取消なし）

## v1.6.3 - 2026-07-11

### Summary

保存動画の解析（リプレイ）が特定条件で無反応になる問題の修正と、実射検証（7/10）を受けた射形検出の内部改善。

### Fixed

- **リプレイ解析の無言フリーズを修正**: 動画フレームのタイムスタンプが重複した場合に解析エンジンが恒久停止し、画面が無反応になる問題。重複フレームをスキップし、万一のエラー時は日本語メッセージを表示して安全に停止します
- 短いホールド（350ms未満）の射で、矢の有無チェック（arrowCheck）のリリース前検出と安定性判定が構造的に機能しなかった問題。アンカー保持を基準にした判定に変更

### Changed

- レットダウン（引き戻し）の誤カウント対策: 骨格検出が途切れた区間をまたぐリリース判定に時間上限（150ms）を導入。急な引き戻しが1射として誤記録されるケースを抑制
- 射形検出の将来調整に向けた内部構造の整備（速度フィルタ・信頼度ゲートの土台。現時点では無効で、検出挙動への影響はありません）

### Not Changed

- 採点ロジック・保存形式・バックアップ互換性・リリース判定のしきい値。arrowCheck は引き続き注釈のみ（自動取消なし）

## v1.6.2 - 2026-07-10

### Summary

屋外での視認性改善と、練習中の画面消灯防止。実射検証（射形トラッキング）用の診断データ保存も追加。

### Added

- Screen Wake Lock: 記録セッション中とカメラ射形解析中に画面が自動消灯しなくなりました（対応ブラウザのみ、非対応環境では従来どおり）
- 射形トラッキングの検証用診断データ保存（設定 > 射形トラッキング > 「検証用の診断データ保存」、既定OFF）。実射検証でフレームレートや検出内訳を記録できます
- カメラ解析中にフレームレートが低い端末（15fps未満）で精度低下の警告を表示

### Changed

- 屋外（直射日光下）での視認性を改善: 矢マーカーの白縁を太く、得点チップの赤/青を濃く（白文字のコントラスト確保）、ミスチップ・矢番号・ライブ合計の色を調整

### Fixed

- 保存データの正規化で、新しい設定項目の既定値が既存ユーザーに補完されない問題を修正（今後の新機能の前提となる修正）

### Not Changed

- 採点ロジック・保存形式・バックアップ互換性。射形のリリース判定しきい値も変更ありません

## v1.6.1 - 2026-07-05

### Summary

射形トラッキング（ベータ）に「矢の有無」による発射/引き戻しの確認機能をシャドーモードで追加。

### Added

- リリース検出時に、両手首の間の矢の線をカメラ映像から検出し「矢: 発射と一致」「引き戻しの疑い（要確認）」の注釈を各射に表示（機械学習不要の軽量方式、1フレーム1ms未満）。この段階では表示のみで、射の記録を自動で消すことはありません。実射での検証後に自動取消へ昇格予定 (#111)

### Not Changed

- 射の検出・角度計算・保存形式。矢の判定が不確かな場合は注釈を出しません（誤った注釈より安全）

## v1.6.0 - 2026-07-05

### Summary

実機フィードバックへの対応と、射形トラッキング（ベータ）の作り直し。妥当性監査で見つかった問題を修正し、「自分基準の記録ツール」として再出発します。

### Changed

- **射形トラッキングを再設計**（ベータ・引き続き既定OFF）: エイミングから引き戻した動作（レットダウン）が1射として誤カウントされる問題を修正（リリース判定を瞬間速度ベースに変更、100ms〜2秒の引き戻しで誤検出ゼロを検証済み）。誤検出時の自動取消と、射ごとの手動削除ボタンを追加 (#109)
- 射形の評価を「エリート基準との比較採点」から「自分の記録との比較」に変更。撮影角度による測定誤差の限界を明記し、毎回同じ角度で撮ることを案内 (#109)
- 「信頼度」の表記を整理: 射形の骨格検出は「検出の鮮明さ」に改称し、グルーピングの演算/判断信頼度には算出根拠の注記を追加 (#108)
- タブや見出しの文字の太さを全画面で統一 (#108)
- ホーム画面アイコンをレティクル意匠に刷新 (#108)

### Fixed

- 得点記入中の連続タップで画面が拡大してしまう問題を修正 (#108)

### Not Changed

- 採点ロジック・保存形式・バックアップ互換性・Service Worker。射形の保存済みデータもそのまま残ります

## v1.5.1 - 2026-07-05

### Summary

デザイン言語 v2 による洗練アップデート。機能・データは一切変わりません。

### Changed

- 配色を刷新: 強調は黒/白の反転に統一し、金は下線やドットなど細部のアクセントだけに（黄土色っぽさを解消）(#104)
- 角丸を全体に引き締め、丸型（pill）ボタンを廃止。競技ツールらしい直線的なキレに (#104)
- タブや操作のアイコンを24pxグリッドの統一文法で全面再設計（レティクル・台帳・折れ線・サイトスケール・弓）(#105)
- 記録中の数値表示から黒いパネルを撤去し、画面の呼吸を改善 (#104)
- 見出しを小さなラベル様式に統一し、機能説明の文章を削減。各画面の主役（的・結論・提案数値など）が最初に目に入るよう調整 (#104, #106)

### Not Changed

- 全機能・操作・データ形式・採点ロジック・Service Worker

## v1.5.0 - 2026-07-05

### Summary

UI 全面リニューアル「Field Instrument」。射場に持ち込む精密な道具をコンセプトに、全5タブとモーダルを作り変えました。記録・採点・保存のロジックとデータ形式は一切変わりません。

### Changed

- **デザイン言語を刷新**: カーボン＋ゴールドの配色、計器風の数字表示（桁揃え）、スコアカード様式の罫線レイアウト。ライト/ダーク両対応 (#95)
- **記録画面**: 開始画面を「セッション票」に、記録中は的を最大化し、エンド・合計・残りの3値だけの大型表示に。操作ボタンは親指の届く画面下部へ。的タップの得点が着弾方向からエンド行に流れ込む演出を追加 (#97)
- **分析タブ**: 最上部に「今日の結論」— いま一番大事なことを平易な日本語で1行表示。各カードは「見出し→主数値→一言解釈→詳しく」の順で、専門語には必ず平易な言い換えを併記 (#98)
- **履歴**: 一覧を合計点が主役のスコアカード様式に。詳細は主役数値→着弾図→エンド表→分析→操作の順に整理 (#99)
- **サイト調整**: 「いまの提案」— 次に動かす方向とクリック数を最上部に大型表示。計算根拠は「詳しく」へ (#101)
- **用具・設定**: 機材台帳様式の一覧、設定は「アプリ情報/表示/データ/危険域」の4群に再編し、取り消せない操作を赤い区切りで隔離 (#100)
- 確認ダイアログをブラウザ標準からアプリ内デザインに統一、絵文字アイコンを専用 SVG アイコンに置換 (#96)

### Fixed

- モーダルを重ねて開いた際に Escape キーで背面のモーダルまで閉じてしまう問題を修正 (#96)
- 記録中に矢チップの列が下部の操作ボタンに隠れる問題を修正 (#102)

### Not Changed

- 採点ロジック・記録操作（1タップ記録・長押し微調整）・保存形式・バックアップ互換性・Service Worker

## v1.4.0 - 2026-07-04

### Summary

多距離ラウンド（WA1440・カスタムラウンド）対応と、記録操作の高速化・アクセシビリティ完成・データ品質強化をまとめた機能リリース。既存データはそのまま使えます。

### Added

- **多距離ラウンド**: WA1440（男子 90/70/50/30m・女子 70/60/50/30m）をラウンド選択から開始でき、「次の距離へ」でステージを進行（サイト値は台帳から自動プリフィル）。最終サマリと履歴・分析にラウンド合計・完了ラウンドの自己ベストを表示 (#93)
- **カスタムラウンド**: 設定から自分の練習ラウンド（距離・的・射数・エンド本数の組み合わせ）を定義可能 (#93)
- 未定義関数呼び出しを検出する静的チェック `check:globals`（開発者向け） (#87)

### Changed

- 記録操作（的タップ・微調整・理由タグ・矢番号入力）の保存を賢く間引き、記録が数百セッション溜まっていても1タップの重さを解消（画面を離れる時・アプリを閉じる時は必ず即保存） (#91)
- タップしにくかった小さなボタン（矢チップ・理由タグ・削除/編集ボタン）を44px基準に拡大 (#88)
- すべてのモーダル（結果・詳細・設定など）がスクリーンリーダーに正しく「ダイアログ」として伝わり、Escape キーで閉じ、背面に操作が抜けなくなりました (#92)
- 履歴・設定・射形画面のチップやリスト項目もキーボード・スクリーンリーダーで操作可能に (#90)

### Fixed

- バックアップ取込み時に混入し得る不正な座標データを取込み時点で正規化し、分析統計が壊れないよう防御を追加（既存の矢が消えることはありません） (#89)
- 分析タブのフィルタ操作のたびに全セッションの統計を再計算していた無駄を解消 (#89)

### Not Changed

- 採点ロジック（矢の円とラインカッター判定）、ストレージの保存形式・バックアップ互換性（新しいバックアップは古いバージョンのアプリでも読み込めます）

## v1.3.3 - 2026-07-04

### Summary

記録画面のアクセシビリティ改善。見た目・操作感の変更なし、schema・バックアップ形式の変更なし。

### Changed

- 記録画面の距離・期間・ズーム・矢のチップを本物のボタン要素に変更し、キーボードやスクリーンリーダー（VoiceOver 等）から操作可能に。タブバーとチップの選択状態も読み上げに対応（`aria-current` / `aria-pressed`）(#85)
- キーボード操作中に画面が再描画されてもフォーカス位置を維持（タッチ操作には影響なし）(#85)

### Not Changed

- 見た目はピクセル単位で従来と同一（変更前後のスクリーンショット一致を確認済み）
- タップ操作の挙動、ストレージ schema (v4) / バックアップ・CSV 形式、Service Worker

## v1.3.2 - 2026-07-04

### Summary

射形トラッキングの起動高速化。schema・バックアップ形式の変更なし。

### Changed

- 射形トラッキングの解析エンジン（約 15MB）を初回ダウンロード後は端末に保持し、2 回目以降の解析開始を高速化・通信量を削減（専用キャッシュ `archery-note-pose-v1`。アプリ更新後も保持される）(#83)

### Not Changed

- ストレージ schema (v4) / バックアップ・CSV 形式
- 射形トラッキング以外の通信・キャッシュ動作（本体はこれまでどおりネット優先で最新を取得）
- 射形トラッキング OFF のユーザーには何もダウンロードされない（従来どおり）

## v1.3.1 - 2026-07-04

### Summary

分析統計キャッシュの不具合修正と、三つ目的採点の回帰テスト拡充。schema・バックアップ形式の変更なし。

### Fixed

- 過去セッションの矢を編集した後も、分析・履歴・用具画面の統計が編集前の値のまま表示されることがある不具合を修正（座標合計が偶然一致するとキャッシュが更新されなかった。保存のたびに必ず再計算されるようにした）(#80)

### Added

- 三つ目的（縦 3 スポット）採点の回帰テスト: 「6 点未満は M」境界・ラインカッター・スポット割当・ドラッグ中のカッター表示経路をカバー。期待値は的の幾何から独立導出しており、現行の採点実装が正しいことの裏付けも兼ねる。採点ロジック自体の変更はなし (#81)

### Not Changed

- ストレージ schema (v4) / バックアップ・CSV 形式 / Service Worker の動作（キャッシュ名はバージョン更新のみ）

## v1.3.0 - 2026-07-04

### Summary

射形トラッキング（ベータ）の「活用」フェーズ第 1 弾。射形記録が、観測にもとづく日本語コーチングコメントと、練習得点との関係表示に変わる。schema・バックアップ形式の変更なし。

### Added

- 射形記録のコーチングコメント: 記録をタップすると「観測 → 原因候補 → 確認点 → 次の練習」の 4 区分コメントを表示（前回の記録との変化にも言及。断定を避けた表現）
- 射形×得点の関係カード: 射形記録を保存すると当日の練習セッションへ自動紐付けし、「リリース安定の日」と「ドリフト多めの日」の平均点差を表示
- 弓手肘トレンドのミニチャート（エリート基準 172° の参照線付き、3 記録以上で表示）
- 射形記録の詳細シート: 射ごとの角度・保持時間・リリース前ドリフトの ⚠ マーク、紐付いた練習の平均点

### Changed

- 射形コア `scripts/46-form-core.js` に純関数を追加: `formRecordStats` / `formRecordInsights` / `formTrendSeries` / `formScoreLink`(すべて単体テスト付き)

### Not Changed

- ストレージ schema (v4) / バックアップ / CSV 形式（自動紐付けは既存の `formAnalyses.sessionId` フィールドを使用）
- 射形トラッキング OFF 時の全動作、Service Worker

## v1.2.0 - 2026-07-03

### Summary

スマホカメラでの射形トラッキング（ベータ）を追加。姿勢推定は 100% 端末内で行い、映像・生ランドマークは保存せず、保存されるのは角度・保持時間などの派生特徴量のみ（ユーザーが明示的に保存した場合、1 記録あたり約 2KB）。機能フラグは既定 OFF で、有効化しない限り従来の動作は一切変わらない。

### Added

- 射形トラッキング（ベータ、設定から有効化）: カメラ + MediaPipe Pose Landmarker (lite) による骨格オーバーレイ、フェーズ表示（SETUP→DRAWING→ANCHORING→FULL_DRAW→RELEASE→FOLLOW）、リリース自動検出、1 射ごとの要約カード（弓手/引き手肘角度・保持時間・リリース前ドリフト）
- 分析タブの射形カード: 直近の射形記録（肘角度の中央値・保持・アンカー再現性）、記録の削除→ゴミ箱復元対応
- 純関数の射形コア `scripts/46-form-core.js`（実射検証済みの検出ロジック: 胴体長正規化・250ms 窓の離脱量ベースのリリース判定・ヒステリシス付きステートマシン）と単体テスト `npm run check:form`
- pose 資産の自己ホスト（`assets/pose/`、Apache-2.0、出所と SHA-256 は THIRD_PARTY.md / docs/form-tracking-assets.md に記録。CDN 不使用、機能有効時のみ遅延ロード）

### Changed

- ストレージ schema 3 → 4: `formAnalyses` 配列の追加のみ（docs/storage-schema4-design.md）。既存データの形状・意味は不変で、v4 のバックアップは旧バージョンのアプリでも読める（前方互換をフィクスチャで検証済み）
- 設定に「射形トラッキング（ベータ）」トグルを追加（既定 OFF）

### Not Changed

- ストレージキー `archeryNote.v1`、JSON バックアップ/復元、CSV 出力の形式
- Service Worker の更新戦略。pose 資産は precache に含めない（初回ロードを重くしない）
- 機能フラグ OFF 時の全動作

## v1.1.0 - 2026-07-03

### Summary

トラッキング分析の第一弾と、信頼性・性能の改善をまとめた最初の v1.x 機能リリース。分析タブが「用具 × 距離 × 期間」で絞り込めるトラッキング分析ビューになり、Service Worker のキャッシュ肥大とバックアップ読み込みのデータ保全バグを修正した。ストレージ契約は `archeryNote.v1` / `schema: 3` のまま変更なし。

### Added

- 分析タブのトラッキング分析ビュー: フィルタ帯（用具/距離/期間: 全期間・3ヶ月・1ヶ月）、KPI ストリップ（平均点 + 移動平均トレンド、最新/最小グルーピング RMS、最高合計）、直近 5 回移動平均つきスコア推移グラフ
- 新カード: 自己ベスト（距離 × ラウンド別）、条件比較（風あり vs 風なし）、外れ理由タグ分析（記録中のタグ別 平均点・平均ズレ方向）
- 純関数の分析コアモジュール `scripts/45-analysis-core.js`（db/DOM 非依存、単体テスト付き）
- 数理コアの特性テスト `tools/check-analysis-core.js` と `npm run check:analysis`（`check:all` に連結）: 線かみ境界、robustStats 外れ値除外、回帰、風モデル、統計キャッシュ署名を固定
- ストレージフィクスチャ `archery-note-v1-missing-sessions.json` と load() の不正入力チェック

### Fixed

- Service Worker が `version.json?ts=` / `index.html?appv=` などクエリ付きユニーク URL を毎回キャッシュに保存し、キャッシュが無制限に肥大する問題（同一オリジン・クエリなしの GET のみ保存するよう修正。オフライン動作は従来どおり）
- `sessions` キーを持たない正当なバックアップ JSON が読み込み時に破棄される問題（`load()` のガードを緩和し、欠損配列は normalizeDb が補完）
- サイト調整タブのヒーローが常に「調整あり」と表示され、提案方向（上下/左右/不要）が出ない問題

### Changed

- セッション統計の計算を `sessionMetrics` キャッシュ経由に一本化し、`personalPhysicsCalibration` をメモ化（履歴が多い端末でのタブ描画を軽量化。出力値は特性テストで不変を確認）
- 統計キャッシュの署名に座標和を追加し、矢の位置修正が確実にキャッシュを無効化するよう強化
- 既存の分析カード群（グルーピング推移・得点分布・月間サマリー等）が分析タブのフィルタに連動

### Not Changed

- ストレージ schema (`archeryNote.v1` / `schema: 3`)、JSON バックアップ/復元、CSV 出力の形式
- Service Worker の更新戦略（`skipWaiting()` / `clients.claim()`）

## v1.0.0 - 2026-07-02

### Summary

Archery Note の最初の安定公開版。v0.1.0 から v0.11.0 までの 11 回のチェックポイントで、OSS 品質基盤・CI・静的検査・分析ビュー・PWA 更新安全策・データ保護ガードを段階的に積み上げてきた成果を v1.0.0 として公開する。

### Highlights

- 得点・着弾・サイト調整・用具・履歴・分析を一つの PWA で管理
- オフライン対応、端末内保存、JSON バックアップ/復元、CSV 出力
- PWA 更新リロードは練習中・バックアップ/インポート/復元中に自動抑止
- ライト/ダーク/自動テーマ、モバイルファースト UI
- Apache-2.0 ライセンス、CONTRIBUTING/SECURITY/CODE_OF_CONDUCT 完備
- CI 品質ゲート: check:all (app/ui/pwa/storage/version)、lint、format、e2e、audit
- ストレージ互換性チェッカー (contract/round-trip) で既存データ保護を検証

### Journey (v0.1.0 → v1.0.0)

| Release | Milestone                                                    |
| ------- | ------------------------------------------------------------ |
| v0.1.0  | OSS readiness baseline                                       |
| v0.2.0  | Quality baseline (CI, lint, format, e2e, Lighthouse)         |
| v0.3.0  | Phase 3 safety baseline (storage contract/round-trip checks) |
| v0.4.0  | Read-only analysis baseline                                  |
| v0.4.1  | History/analysis UI organization                             |
| v0.5.0  | Analysis view baseline (dedicated tab)                       |
| v0.6.0  | Read-only score trend                                        |
| v0.7.0  | Read-only performance summaries                              |
| v0.8.0  | Storage migration safety (fixtures, checkers)                |
| v0.9.0  | PWA update safety (SW version/asset checks, cache cleanup)   |
| v0.10.0 | Safer update flow (isUpdateReloadBlocked, static checks)     |
| v0.11.0 | Active workflow guard (backup/import/restore busy guard)     |

### Not Changed

- No storage schema change from `archeryNote.v1` / `schema: 3`
- No backup/import/export/CSV format change
- No Service Worker strategy change
- No dependency changes beyond dev tooling
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

内部バージョン体系 (APP_VER / package.json) は PWA 更新検知用の連番であり、リリースタグのバージョンとは独立している。v1.0.0 以降の UI 改装は v1.1 以降で段階的に進める予定。

## v0.11.0-active-workflow-guard - 2026-07-02

### Summary

Closes the busy-guard gap left open by `v0.10.0-safer-update-flow`. The update banner and update reload path are now suppressed while a backup, export, import, restore, or trash-restore workflow is in progress, in addition to the existing active-session guard.

### Added

- Runtime-only active-workflow busy guard: `activeWorkflowCount`, `beginActiveWorkflow()`, `endActiveWorkflow()` in `scripts/90-init.js`
- Static checks in `tools/check-pwa-update-flow.js` for the new guard functions and for each guarded call site

### Changed

- `isUpdateReloadBlocked()` now returns true while `db.active` exists or `activeWorkflowCount>0`
- Backup/JSON export, CSV export, import, snapshot restore, and trash restore now call `beginActiveWorkflow()` / `endActiveWorkflow()` around their work
- `docs/pwa-safer-update-notification-flow.md` updated to describe the implemented guard and mark the busy-guard gap closed
- Bump app/package version markers to `63` / `0.63.0`

### Validation

- `node tools/check-version-alignment.js`
- `node tools/check-pwa-update-flow.js`
- `node tools/check-pwa-assets.js`
- `node tools/check-storage-contract.js`
- `node tools/check-storage-roundtrip.js`
- `npm run check:app`
- `npm run check:ui`
- `npm run check:pwa`
- `npm run check:version`
- `npm run check:storage`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities
- Manual browser check: backup export click hides the update banner while the share/download is in flight and restores it once settled, with no console errors

### Not Changed

- No storage schema change, no new persisted fields (the busy flag is an in-memory counter only)
- No backup/import/export/CSV format change
- No Service Worker strategy change (`skipWaiting()`, `clients.claim()`, fetch strategy, `ASSETS`, cache marker format all untouched beyond the version-number bump)
- No waiting-worker or `controllerchange` UI
- No storage migration implementation
- No runtime app UI changes outside the update-banner suppression behavior
- No dependency changes
- No CI workflow changes
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

The busy guard is intentionally runtime-only (an in-memory counter, not persisted). A future storage migration implementation may reuse `beginActiveWorkflow()` / `endActiveWorkflow()` around its own work.

## v0.10.0-safer-update-flow - 2026-07-01

### Summary

Safer update flow release for Archery Note. This release documents the target update notification behavior, adds static checks for the current PWA update flow, and suppresses update prompts/reloads while an active session is present.

### Added

- Safer update notification flow documentation
- PWA update flow static checks
- Static checks for `version.json` no-store fetching, `APP_VER` comparison,
  `db.active` guarding, `registration.update()`, and `location.replace()` with
  `appv`
- Static checks that `controllerchange` / waiting-worker flow has not been
  introduced yet
- Static checks that `skipWaiting()` / `clients.claim()` remain present for the
  current release line

### Changed

- Centralize update reload blocking with `isUpdateReloadBlocked()`
- Keep update bar visibility gated by active workflow state
- Re-check update reload safety in the update click path before
  `registration.update()` or reload
- Prevent unsafe update clicks from reaching `registration.update()` or
  `location.replace()`
- Call `flushSafetySnapshot()` before the update reload path
- Bump app/package version markers to `62` / `0.62.0`

### Validation

- `node tools/check-version-alignment.js`
- `node tools/check-pwa-update-flow.js`
- `node tools/check-pwa-assets.js`
- `node tools/check-storage-contract.js`
- `node tools/check-storage-roundtrip.js`
- `npm run check:version`
- `npm run check:pwa`
- `npm run check:storage`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No Service Worker implementation changes
- No `skipWaiting()` behavior change
- No `clients.claim()` behavior change
- No fetch strategy change
- No `ASSETS` change
- No cache cleanup logic change
- No waiting-worker update flow
- No `controllerchange` update UI
- No storage migration implementation
- No storage schema change
- No new persisted fields
- No localStorage or IndexedDB key changes
- No backup/import/export format change
- No runtime app UI changes
- No Analysis or History UI changes
- No dependency changes
- No CI workflow changes
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

This release keeps the existing PWA update mechanism but makes the reload path safer. The update prompt remains suppressed during active sessions, and update clicks now re-check safety before proceeding. Backup/export/import/restore-specific busy guards are not implemented in this release because there is no dedicated busy state yet.

## v0.9.0-pwa-update-safety - 2026-07-01

### Summary

PWA update safety release for Archery Note. This release documents PWA update safety requirements, strengthens Service Worker version and asset checks, and narrows cache cleanup behavior before changing the update notification flow.

### Added

- PWA update safety checklist documentation
- Service Worker version marker checks for package version, `APP_VER`, `version.json.v`, and `archery-note-vXX` cache marker alignment
- PWA asset list check for the hand-written Service Worker `ASSETS` list
- `npm run check:pwa`
- `check:pwa` integration into `check:all`
- Static guard for Archery Note cache prefix cleanup behavior

### Changed

- Narrow Service Worker activate-time cache cleanup to Archery Note-managed caches only
- Preserve unrelated caches during Service Worker activation
- Bump app/package version markers to `61` / `0.61.0`

### Validation

- `node tools/check-version-alignment.js`
- `node tools/check-pwa-assets.js`
- `node tools/check-storage-contract.js`
- `node tools/check-storage-roundtrip.js`
- `npm run check:version`
- `npm run check:pwa`
- `npm run check:storage`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No PWA update notification flow change
- No `skipWaiting()` behavior change
- No `clients.claim()` behavior change
- No fetch strategy change
- No `ASSETS` change
- No storage migration implementation
- No storage schema change
- No new persisted fields
- No localStorage or IndexedDB key changes
- No backup/import/export format change
- No runtime app UI changes
- No Analysis or History UI changes
- No dependency changes
- No CI workflow changes
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

This release prepares the project for safer future PWA update changes. It does not change the update notification flow yet. The main runtime behavior change is limited to narrowing Service Worker cache cleanup so only Archery Note-managed caches are deleted during activation.

## v0.8.0-storage-migration-safety - 2026-07-01

### Summary

Storage migration safety release for Archery Note. This release strengthens
storage fixtures, round-trip checks, and migration readiness documentation
before implementing any storage migration.

### Added

- Storage fixture for sessions with dangling `setupId` references
- Storage fixture for `sightMarks` compatibility, including dangling setup
  references, missing distance, missing sight values, and session-side `sightV`
  / `sightH`
- Storage migration safety checklist documentation
- Normalize idempotency check across storage fixtures

### Changed

- Strengthen storage contract validation around dangling setup references
- Strengthen storage round-trip validation for sight marks and session sight
  values
- Bump app/package version markers to `60` / `0.60.0`

### Validation

- `node tools/check-version-alignment.js`
- `node tools/check-storage-contract.js`
- `node tools/check-storage-roundtrip.js`
- `npm run check:version`
- `npm run check:storage`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No storage migration implementation
- No storage schema change
- No new persisted fields
- No localStorage or IndexedDB key changes
- No backup/import/export format change
- No runtime app code changes
- No Analysis or History UI changes
- No Service Worker strategy change
- No dependency changes
- No CI workflow changes
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

This release prepares the project for future storage migration work. It does
not implement migration behavior yet. The goal is to make future migration
changes safer by preserving existing data shapes, dangling references, sight
mark data, legacy fields, active sessions, and trash/restore behavior.

## v0.7.0-read-only-performance-summaries - 2026-06-30

### Summary

Read-only performance summaries release for Archery Note. This release adds
setup performance and sight history summaries to the Analysis view using
existing saved data only.

### Added

- Read-only `セットアップ別成績` card in the Analysis view
- Setup-based performance summary with record count, arrow count, average score,
  best total, and latest record date
- Read-only `サイト履歴` card in the Analysis view
- Recent sight history display with date, distance, vertical sight, horizontal
  sight, setup name, and source
- Safe handling for missing setup, deleted setup references, missing distance,
  and missing sight values

### Changed

- Continue separating History and Analysis responsibilities
- Keep History focused on lightweight record summary and practice history
- Keep Analysis focused on trend and performance summary reading
- Bump app/package version markers to `59` / `0.59.0`

### Validation

- `node tools/check-version-alignment.js`
- `npm run check:version`
- `npm run check:storage`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No storage schema change
- No migration
- No new persisted fields
- No backup/import/export format change
- No Service Worker strategy change
- No dependency changes
- No CI workflow changes
- No docs other than this changelog entry
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

These summaries are read-only and use existing saved sessions, setup data, and
sight mark data only. They do not save derived analysis data or change
import/export compatibility.

## v0.6.0-read-only-score-trend - 2026-06-29

### Summary

Read-only score trend release for Archery Note. This release separates History
and Analysis responsibilities further and adds a small score trend card to the
Analysis view using existing saved session data only.

### Added

- Read-only `スコア推移` card in the Analysis view
- Recent saved-session trend display with date, average score, total score,
  distance, and arrow count
- Missing-distance handling as `距離未設定`

### Changed

- Move detailed distance, sight, and grouping summaries from History to Analysis
- Keep History focused on lightweight record summary and practice history
- Keep Analysis focused on trend and summary reading
- Bump app/package version markers to `58` / `0.58.0`

### Validation

- `node tools/check-version-alignment.js`
- `npm run check:version`
- `npm run check:storage`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No storage schema change
- No migration
- No new persisted fields
- No backup/import/export format change
- No Service Worker strategy change
- No dependency changes
- No CI workflow changes
- No docs other than this changelog entry
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

The score trend is read-only and uses existing saved sessions only. It does not
save derived analysis data or change import/export compatibility.

## v0.5.0-analysis-view-baseline - 2026-06-29

### Summary

Analysis view baseline for Archery Note. This release introduces the first
dedicated Analysis view for read-only analysis navigation while preserving the
existing saved data format.

### Added

- Dedicated Analysis tab and view shell
- Analysis entry point in the bottom navigation
- App version marker bump to `57` / `0.57.0`

### Changed

- Move existing lower History analysis cards into the Analysis view:
  - Grouping trend
  - Distance average score trend
  - Score distribution
  - Monthly summary
- Keep History focused on practice summaries and the practice history list
- Update UI smoke checks for the five-tab bottom navigation

### Validation

- `npm run check:app`
- `npm run check:ui`
- `npm run check:storage`
- `npm run check:version`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No score trend addition
- No new analysis calculation
- No storage schema change
- No migration
- No new persisted fields
- No backup/import/export format change
- No Service Worker strategy change
- No dependency changes
- No CI workflow changes
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

This release is the first baseline for separating analysis from the History
screen. Future work should continue to add analysis features in small read-only
steps before any persisted data changes.

## v0.4.1-history-analysis-ui - 2026-06-29

### Summary

History analysis UI organization release. This release makes the read-only
analysis summaries added in `v0.4.0-read-only-analysis-baseline` easier to scan,
especially on mobile, without changing the saved data format.

### Changed

- Keep the main record/session summary visible in the initial History view
- Move distance, sight, and grouping summary details into a more
  compact/collapsible presentation
- Preserve existing read-only analysis values while reducing the amount of
  detail shown before the main practice history
- Align missing distance display around `距離未設定`
- Bump app version markers to `56` / `0.56.0`

### Validation

- `npm run check:app`
- `npm run check:ui`
- `npm run check:storage`
- `npm run check:version`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No new analysis feature
- No score trend addition
- No Analysis tab or subview
- No storage schema change
- No migration
- No new persisted fields
- No backup/import/export format change
- No Service Worker strategy change
- No dependency changes
- No CI workflow changes
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

This release is a small UI organization release after the read-only analysis
baseline. Future analysis work should decide whether to continue inside History
or move toward a dedicated Analysis tab/subview.

## v0.4.0-read-only-analysis-baseline - 2026-06-29

### Summary

Read-only analysis baseline for Archery Note. This release adds visible analysis
summaries based on existing session, distance, sight, and grouping data without
changing the saved data format.

### Added

- Read-only record/session summary
- Read-only distance summary
- Read-only sight summary
- Read-only grouping summary based on existing safe RMS values
- Viewport zoom policy documentation
- App version marker bump to `55` / `0.55.0`

### Analysis Details

- Session summary includes session count, arrow count, average score, latest
  record, and best total where safely available
- Distance summary includes distance, session count, arrow count, average score,
  best total, and latest record date
- Sight summary includes sight mark counts, practice sight value counts, latest
  sight values by distance, update date, vertical/horizontal sight values, and
  setup context where safely available
- Grouping summary includes target session count, average RMS, best RMS, latest
  RMS, and distance-level average RMS where safely available
- Missing or invalid distance values are grouped as `距離未設定`
- Missing or invalid values are safely displayed as `—`
- NaN and Infinity are guarded against

### Validation

- `npm run check:app`
- `npm run check:ui`
- `npm run check:storage`
- `npm run check:version`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No storage schema change
- No migration
- No new persisted fields
- No backup/import/export format change
- No Service Worker strategy change
- No dependency changes
- No CI workflow changes
- No archery-master direct merge
- No OCR / pose / AI / model files

### Notes

This release is the first visible read-only analysis baseline after the Phase 3
safety baseline. Future analysis work should continue to be split into small PRs
and should avoid persisted data changes unless covered by explicit migration
tests.

## v0.3.0-phase3-safety-baseline - 2026-06-28

### Summary

Phase 3 safety baseline for Archery Note. This release adds documentation and
automated checks that protect storage compatibility, backup/restore behavior,
CSV export behavior, and release/version marker alignment before future Service
Worker, storage migration, or archery-master integration work.

### Added

- Service Worker update strategy documentation
- Read-only analysis integration plan
- Storage contract fixtures for the current `archeryNote.v1` / `schema: 3`
- Storage contract checker
- Storage backup/restore/CSV round-trip checker
- Version marker alignment checker
- `check:storage`
- `check:version`
- `check:all` now runs app, UI, storage, and version checks

### Validation

- `npm run check:version`
- `npm run check:storage`
- `npm run check:all`
- `npm run format:check`
- `npm run lint`
- `npm run test:e2e`
- `npm audit --omit=dev`: 0 vulnerabilities

### Not Changed

- No storage schema change
- No Service Worker runtime change
- No app UI behavior change
- No version bump
- No package-lock change
- No archery-master merge
- No OCR / pose / AI / model files

### Notes For Future Integration

Future Service Worker, storage migration, analysis, or archery-master integration
work should build on these checks and remain split into small PRs.

## v0.2.0-quality-baseline - 2026-06-28

### Added

- README screenshots and asset provenance checks
- Local lint and format scripts:
  - `npm run lint`
  - `npm run format:check`
- Minimal Playwright smoke test with `npm run test:e2e`
- CI quality gates for:
  - `npm run check:app`
  - `npm run check:ui`
  - `npm run lint`
  - `npm run format:check`
  - `npm run test:e2e`
- Local Lighthouse baseline script with `npm run lighthouse:baseline`

### Baseline

- Current Lighthouse baseline:
  - Performance: 0.97
  - Accessibility: 0.93
  - Best Practices: 1.00
  - SEO: 1.00
  - PWA: n/a
- `npm audit --omit=dev`: 0 vulnerabilities
- Dev dependency audit warnings are known and limited to devDependencies.

### Not Changed

- No Service Worker update strategy change
- No storage migration
- No existing saved-data format change
- No archery-master integration
- No OCR, pose, AI, or model file changes

### Added

- Apache-2.0 license
- Community health files
- Minimal CI workflow
- Codex for OSS maintenance plan
- Third-party notices

### Changed

- README reorganized for public OSS users and contributors
- Viewport updated to allow browser zoom

### Fixed

- Accessibility checks reject zoom-disabling viewport settings
