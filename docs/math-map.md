# 算数・数学のツール集 — 単元の一覧

オーナーの希望（2026-12-25）: 「算数、数学で使うものをそれぞれ分けて使えたらいい」「計算ツールとして作成が現実的に可能のものは小中高の範囲を網羅してほしい。いずれは大学も」

学習指導要領（小・中は平成29年告示、高校は平成30年告示）の単元をもとに作った。作る順番と中身は `TODO.md`。作り終わったら、下の表の番号に ✅ を付ける。
公式の資料: 小学校 https://www.mext.go.jp/content/20211102-mxt_kyoiku02-100002607_04.pdf ／ 高校 https://www.mext.go.jp/content/20230217-mxt_kyoiku02-100002620_05.pdf ／ 中学校は文部科学省「中学校学習指導要領解説 数学編」

## 今あるツールで足りているもの（9こ）
| ツール | 算数 | 数学 | 単元 |
|---|---|---|---|
| bunsu 分数の計算 | ○ | ○ | 小2〜6の分数・小数と分数、数Ⅰの循環小数 |
| hi 比・縮尺 | ○ | ○ | 小6の比・拡大図と縮図、中1の比例式 |
| yakusu 約数・倍数・素因数分解 | ○ | ○ | 小5の偶数奇数・約数・倍数、中1の素因数分解、数Aの互除法・不定方程式（U3 ✅） |
| hajiki 速さ | ○ | | 小5の速さ |
| percent 割合 | ○ | | 小4・5の割合・百分率・歩合（U2 ✅ 見分け方・図・式の選び方・練習つき） |
| heikin 平均 | ○ | | 小5の平均、小6の代表値 |
| jikan-keisan 時間の計算 | ○ | | 小1〜3の時刻と時間 |
| tani-henkan 単位変換 | ○ | | 小2〜5の長さ・重さ・かさ・面積・体積（U1 ✅ 考え方・位の表・練習つき） |
| toukei データの統計 | | ○ | 小6・中1の度数分布・ヒストグラム、中2の箱ひげ図（U4 ✅ 度数分布表から・箱ひげ図の組くらべ）、数Ⅰの分散・相関、数Bの信頼区間 |

このうち4つは、足りない所をアップグレードする（TODO の U1〜U4）。

## これから作るもの（45こ）
番号の頭は S＝小学校、M＝中学校、H＝高校（学年の「中3」などとまぎれないように）。
複数の学年で使うものは、主に使う所に1回だけ数えてある（トップのカテゴリは、使う学年すべてに付ける）。
### 算数（小学校）11こ
| 番号 | ツール | ファイル | 範囲 |
|---|---|---|---|
| S1 ✅ | 面積・体積の計算 | tools/menseki.html | 小4〜6・中1 |
| S2 ✅ | 筆算（ひっ算） | tools/hissan.html | 小2〜5 |
| S3 ✅ | 計算の順序・かっこのある計算 | tools/junjo.html | 小4・中1 |
| S4 ✅ | がい数・大きな数 | tools/gaisu.html | 小3〜5 |
| S5 ✅ | 比例・反比例 | tools/hirei.html | 小5・6・中1 |
| S6 ✅ | 角度と多角形 | tools/kakudo.html | 小4・5・中2 |
| S7 ✅ | 単位量あたり・人口密度 | tools/tanniryo.html | 小5 |
| S8 ✅ | 九九・計算ドリル | tools/drill.html | 小1〜4 |
| S9 ✅ | グラフ作り | tools/graph-sansu.html | 小3〜5 |
| S10 ✅ | 展開図・見取図 | tools/tenkaizu.html | 小4・5・中1 |
| S11 ✅ | そろばん | tools/soroban.html | 小3・4 |

### 数学（中学校）9こ
| 番号 | ツール | ファイル | 範囲 |
|---|---|---|---|
| M1 ✅ | 方程式を解く | tools/houteishiki.html | 中1〜3・数Ⅰ |
| M2 ✅ | 式の計算・展開・因数分解 | tools/tenkai.html | 中1〜3・数Ⅰ |
| M3 ✅ | 平方根（√）の計算 | tools/heihoukon.html | 中3・数Ⅰ |
| M4 ✅ | 一次関数 | tools/ichijikansu.html | 中2 |
| M5 ✅ | 三平方の定理 | tools/sanheihou.html | 中3 |
| M6 ✅ | 二次関数・y=ax² | tools/nijikansu.html | 中3・数Ⅰ |
| M7 ✅ | 相似と比 | tools/souji.html | 中3・数Ⅰ |
| M8 ✅ | 円の角度（円周角） | tools/enshukaku.html | 中3・数A |
| M9 ✅ | 有効数字・a×10ⁿ・近似値 | tools/yuukou.html | 中1・中3 |

### 数学（高校）25こ
| 番号 | ツール | ファイル | 範囲 |
|---|---|---|---|
| H1 ✅ | 三角比と三角形 | tools/sankakuhi.html | 数Ⅰ |
| H2 ✅ | 順列・組み合わせ | tools/junretsu.html | 小6・中2・数A |
| H3 ✅ | 確率 | tools/kakuritsu.html | 中2・数A |
| H4 ✅ | 数列とΣ | tools/suuretsu.html | 数B |
| H5 ✅ | 指数・対数 | tools/shisuu.html | 数Ⅱ |
| H6 ✅ | 不等式を解く | tools/futoushiki.html | 数Ⅰ |
| H7 ✅ | ベクトル | tools/vector.html | 数C |
| H8 ✅ | 三角関数 | tools/sankakukansu.html | 数Ⅱ |
| H9 ✅ | 微分（多項式） | tools/bibun.html | 数Ⅱ |
| H10 ✅ | 積分（多項式） | tools/sekibun.html | 数Ⅱ |
| H11 ✅ | 関数のグラフを描く | tools/kansu-graph.html | 数Ⅰ〜Ⅲ |
| H12 ✅ | 点・直線・円の方程式 | tools/zukei-houteishiki.html | 数Ⅱ |
| H13 ✅ | 高次方程式・複素数・整式のわり算 | tools/koujishiki.html | 数Ⅱ |
| H14 ✅ | 二項定理・パスカルの三角形 | tools/nikou.html | 数Ⅱ |
| H15 ✅ | 集合と命題 | tools/shuugou.html | 数Ⅰ・数A |
| H16 ✅ | 三角形の性質 | tools/sankakukei.html | 数A |
| H17 ✅ | 進数変換 | tools/shinsuu.html | 数A・情報 |
| H18 ✅ | 確率分布・正規分布 | tools/bunpu.html | 数B |
| H19 ✅ | 標本調査・推定・検定 | tools/suitei.html | 中3・数Ⅰ・数B |
| H20 ✅ | いろいろな関数の微分 | tools/bibun3.html | 数Ⅲ |
| H21 ✅ | いろいろな関数の積分 | tools/sekibun3.html | 数Ⅲ |
| H22 ✅ | 極限 | tools/kyokugen.html | 数Ⅲ |
| H23 ✅ | 複素数平面 | tools/fukuso.html | 数C |
| H24 ✅ | 二次曲線・極座標 | tools/kyokusen.html | 数C |
| H25 ✅ | 行列の計算 | tools/gyouretsu.html | 数C・大学 |

## 計算ツールに向かないもの（作らない）
- 図形の証明（合同・相似の証明）、式の証明、数学的帰納法: 答えが1つの計算ではない
- 定規とコンパスの作図、図形の移動、投影図、空間の直線と平面の位置関係: 計算ではなく、かき方・見方の学習
- 形あそび、ものの位置、立体の見分け、数の数え方（小1・2）
- 軌跡: 自動では正しく解けない問題が多い（領域は「関数のグラフ」で図だけ出す）
- 課題学習、数学と社会生活、離散グラフ
後から「説明つきの図」として作れそうなら、オーナーに提案する。

## そのあと（大学。小中高が終わってから）
線形代数（固有値・掃き出し法）、偏微分・重積分、微分方程式、テイラー展開、統計学（t検定・カイ二乗・分散分析）など。始める前にオーナーに確認する。
