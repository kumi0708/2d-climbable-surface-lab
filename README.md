**日本語** | [English](README.en.md)

# テガカリ — その壁は、登れる

登れる壁と登れない壁を、プレイヤーはどう見分けるのか。つた、ペイント、削れたホールド、山羊、光、視線の6つの手がかりを頼りに山頂を目指す、ドット絵のクライミングアクションです。手がかりは、遊びながら1つずつ消せます。

### ▶ [ブラウザで遊ぶ](https://kumi0708.github.io/2d-climbable-surface-lab/)

[![タイトル画面](docs/images/hero.png)](https://kumi0708.github.io/2d-climbable-surface-lab/)

| [遊ぶ](https://kumi0708.github.io/2d-climbable-surface-lab/) | [ラボ](https://kumi0708.github.io/2d-climbable-surface-lab/#/lab) |
|---|---|
| 全3ステージ | コントラスト比の測定、手とホールドの位置、山羊の判定、頭の向き |

題材は、SpriteCook の記事 [Show players what they can climb](https://www.spritecook.ai/blog/show-players-what-they-can-climb) です。記事の手法と数値をもとに、コードと絵は一から作りました。絵も音も JavaScript が描き、合成しています。画像素材、外部ライブラリ、ビルド作業は使っていません。

## 手がかりを消すと、壁は黙る

![光、山羊、ホールドの順に消える](docs/images/toggle.gif)

同じ場所で、光、山羊、ホールドの順に消しています。登れることは変わりませんが、見ただけではわかりません。

## ステージ

| 1 夜明けの青岩 | 2 苔むす谷 | 3 嵐の稜線 |
|---|---|---|
| ![夜明けの青岩](docs/images/stage1.png) | ![苔むす谷](docs/images/stage2.png) | ![嵐の稜線](docs/images/stage3.png) |
| 山羊 ＋ ホールド ＋ 光 | つた ＋ 光 | ペイント ＋ ランタン ＋ 視線 |
| 山羊が道を教える | 広いつたを横にも渡る | 下から嵐が追ってくる |

どのステージにも、寄り道の先に花が3つあります。

## 操作

| 操作 | キーボード | タッチ |
|---|---|---|
| 歩く | ← → ／ A D | ◀ ▶ |
| 登る・下りる | ↑ ↓ ／ W S | ▲ ▼ |
| ジャンプ | スペース ／ Z | 跳ぶ |
| 手がかりを消す・戻す | 1〜6 | 下のボタン |
| カラー → グレー → 縮小 | V | 見え方 |
| 最初から ／ 止める | R ／ P・Esc | 右上のボタン |

## 技術解説

1. [手がかりの2つの役割](#1-手がかりの2つの役割)
2. [削れたホールド: 手の位置から逆算する](#2-削れたホールド-手の位置から逆算する)
3. [つた: 茎が道になる](#3-つた-茎が道になる)
4. [黄色ペイント: 色の約束](#4-黄色ペイント-色の約束)
5. [光: 周りを暗くする](#5-光-周りを暗くする)
6. [山羊: 道のりの差で動く](#6-山羊-道のりの差で動く)
7. [視線: 入る距離と出る距離](#7-視線-入る距離と出る距離)
8. [見分けやすさを測る](#8-見分けやすさを測る)
9. [岩肌をコードで描く](#9-岩肌をコードで描く)
10. [画面の重ね順と、主人公の状態](#10-画面の重ね順と主人公の状態)

### 1. 手がかりの2つの役割

| なし | つた | ペイント | ホールド | 山羊 | 光 | 視線 |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| ![なし](docs/images/cue-none.png) | ![つた](docs/images/cue-vine.png) | ![ペイント](docs/images/cue-paint.png) | ![ホールド](docs/images/cue-hold.png) | ![山羊](docs/images/cue-goat.png) | ![光](docs/images/cue-light.png) | ![視線](docs/images/cue-look.png) |
| | 登れる | 登れる | 登れる | 見ろ | 見ろ | 見ろ |

7枚とも同じ壁です。光は目を引きますが、登れるとは言いません。ホールドは登れると言いますが、遠くでは見落とします。そこで「見ろ」と「登れる」を1つずつ組み合わせます。

「登れる」の手がかりは、登れる壁すべてに付け、登れない壁には付けません。1か所でも破ると、全部が疑われます。登れる壁すべてに同じ種類の印が付いていることは、[テスト](test/game.test.mjs)で確かめています。

### 2. 削れたホールド: 手の位置から逆算する

見た目で穴を並べると、手は何もない岩をつかみます。先に登る動きを決め、手が着く高さに穴を置きます。

| 間隔 7.4px: 手と穴が重なる | 間隔 9.6px: 手が岩をつかむ |
|---|---|
| ![正しい間隔](docs/images/lab-hands.png) | ![ずれた間隔](docs/images/lab-hands-bad.png) |

主人公の身長は32pxです。最初の手は地面から35px、その後は体が7.4px上がるごとに左右が交互に着きます。上端から8px以内には置きません。

```js
export function holdHeights(wall, first = 35, pull = 7.4, clear = 8) {
  const out = [];
  for (let k = 0; first + pull * k <= wall - clear + 1e-9; k++) out.push(+(first + pull * k).toFixed(3));
  return out;
}
// holdHeights(74) → [35, 42.4, 49.8, 57.2, 64.6]
```

登る絵も同じ式から描きます。`handsAt(b)` は、体が `b` だけ上がったときの両手の高さを返します。着いた手は壁に固定され、体だけが上がり、2回ぶん上がるまでに次の穴へ移ります。腕の角度はその結果として決まるので、手と穴は必ず重なります。

穴は、暗いくぼみ、壁の色、下縁の明るい欠けの3色です。上端の草は、何人もが体を引き上げた跡として擦り切れています。

実装: [`cues.mjs`](docs/js/cues.mjs) (`holdHeights`, `handsAt`)、[`rock.mjs`](docs/js/rock.mjs) (`drawHolds`)

### 3. つた: 茎が道になる

![広いつたを横へ渡る](docs/images/vines.gif)

登れる印は葉ではなく茎です。太さ5pxの茎を、手の幅に近い約11pxおきに、地面から上端の縁まで切れ目なく通します。葉の間はあけて、茎を見せます。壁を飾るだけのつたには、葉だけを使い、茎を描きません。

| 緑の葉 | 緑の葉（グレー） | 赤い葉 ＋ 光 | 赤い葉 ＋ 光（グレー） |
|:-:|:-:|:-:|:-:|
| ![緑の葉](docs/images/vine-green.png) | ![グレー](docs/images/vine-green-grey.png) | ![赤い葉と光](docs/images/vine-red-light.png) | ![グレー](docs/images/vine-red-light-grey.png) |

苔の壁では緑の葉が溶けます。そこで葉を赤くし、花を添え、光を当てました。葉は1枚ずつ別の絵なので、風で揺れ、触れると震えます。

実装: [`rock.mjs`](docs/js/rock.mjs) (`stemsOf`, `drawStems`, `leavesOf`)

### 4. 黄色ペイント: 色の約束

黄色そのものに「登れる」という意味はありません。ほかの場所で一切使わず、登れる壁に必ず塗ることで、意味が生まれます。塗るのは、最初のホールド、そこから3つおき、そして上端の縁です。

| 青い岩 | 青い岩（グレー） | 砂岩 | 砂岩（グレー） |
|:-:|:-:|:-:|:-:|
| ![青い岩](docs/images/cue-paint.png) | ![グレー](docs/images/paint-slate-grey.png) | ![砂岩](docs/images/paint-sand.png) | ![グレー](docs/images/paint-sand-grey.png) |

同じ黄色 (255, 221, 48) でも、明るい砂岩では目立ちません。ペイントは壁と別の絵にしてあり、いつでも消せます。

実装: [`cues.mjs`](docs/js/cues.mjs) (`paintPicks`)、[`rock.mjs`](docs/js/rock.mjs) (`drawPaint`)

### 5. 光: 周りを暗くする

| 登る列に当たる | 52pxずれる |
|:-:|:-:|
| ![合った光](docs/images/light-on.png) | ![ずれた光](docs/images/light-off.png) |
| 列のほうが 2.8 倍明るい | 列のほうが 1.6 倍暗い |

明るい場所をさらに明るくしても、差はほとんどつきません。先に周囲の岩を約70%まで落とし、登る列だけを元の明るさに残します。ずれた光は、光がないより悪い手がかりです。何もない岩を照らし、本物を影に沈めます。

描画は2枚に分けています。1枚目は乗算で周囲を暗くし、2枚目は加算で暖かい色を足します。境目は5段階に分け、4×4のディザをかけてドット絵になじませます。夜のステージでは、同じ仕組みを丸いランタンの明かりに替えています。

```js
// 登る列では v = 1、離れるほど 0
mul = dark + (255 - dark) * v;   // 乗算: 周囲を落とす
add = glow * v;                  // 加算: 暖かさを足す
```

実装: [`rock.mjs`](docs/js/rock.mjs) (`bakeLight`, `shaftLit`, `lampLit`)

### 6. 山羊: 道のりの差で動く

![山羊が先に跳んで待つ](docs/images/goat-lead.gif)

山羊は、ルートに沿った折れ線の上を、約30pxおきの足場から足場へ跳びます。動きを決めるのは、山羊と主人公の道のりの差 `gap` だけです。

```mermaid
flowchart TD
  A["gap を測る"] --> B{"64px より<br>道から遠い?"}
  B -- はい --> N["何もしない"]
  B -- いいえ --> C{"gap &lt; lead"}
  C -- はい --> F["先へ跳ぶ"]
  C -- いいえ --> D{"gap &gt; come_back"}
  D -- はい --> R["1つ戻る"]
  D -- いいえ --> W["待つ"]
```

![ラボ: 先導する山羊](docs/images/lab-goat.png)

**止まれない山羊。** `come_back` が小さいと、先へ跳んだ直後に「離れすぎ」になり、戻るとまた「近すぎ」になります。主人公が止まっていても、山羊は跳び続けます。

| `come_back` = 45 のまま | `lead` ＋ 足場の最長間隔まで上げる |
|---|---|
| ![跳び続ける](docs/images/goat-loop.gif) | ![止まって待つ](docs/images/goat-ok.gif) |

1回の跳躍で増える差は、足場の最長間隔までです。`come_back` をその分だけ `lead` より大きくすれば、跳んだ直後に戻ることはありません。

```js
this.comeBack = Math.max(this.comeBack, this.lead + widest);
```

**直線で測らない。** 道が折り返すと、すぐ上の段にいる山羊は、直線では近くても道のりでは遠くにいます。主人公に最も近い道の上の点を求め、始点からの距離で比べます。ラボでは直線に切り替えて違いを試せます。

記事の値は `lead` 40、`come_back` 72 で、26px/秒で登る主人公を想定しています。ラボはこの値です。ゲームの主人公は84px/秒で走るので、74と106に広げています。

実装: [`cues.mjs`](docs/js/cues.mjs) (`Route`, `stopsOn`, `LeadAnimal`)

### 7. 視線: 入る距離と出る距離

主人公は、まだ登っていない壁に近づくと頭を向けます。目だけでは小さすぎて伝わらないので、頭ごと向け、鼻とまげを輪郭からはみ出させています。

| 入る 72px ／ 出る 96px | どちらも 72px |
|---|---|
| ![安定した向き](docs/images/lab-look.png) | ![首を振り続ける](docs/images/lab-look-bad.png) |

境目が1本だと、その上で少し揺れただけで首を振り続けます。入る距離と出る距離を分けると（ヒステリシス）、一度向いた頭は96px離れるまで動きません。通りすぎるだけで反応しないように、0.3秒の待ち時間も入れています。つかんだ壁は候補から外れます。

実装: [`cues.mjs`](docs/js/cues.mjs) (`LookCue`)

### 8. 見分けやすさを測る

![4つの岩と5つの手がかりの一覧](docs/images/lab-table.png)

手がかりのある絵とない絵を比べ、変わった画素だけを集めて、WCAG の式でコントラスト比を出します。光だけは絵全体が変わるので、登る列と周囲の明るさを比べます。

```js
const luminance = 0.2126 * R + 0.7152 * G + 0.0722 * B;   // 線形化した RGB
const ratio = (bright + 0.05) / (dark + 0.05);
```

| 岩 | つた（緑） | ペイント | ホールド | 山羊 | 光 |
|---|--:|--:|--:|--:|--:|
| 青い粘板岩 | 1.3 | **3.4** | 1.6 | 2.5 | 2.3 |
| 苔の岩 | 1.1 | **3.5** | 1.4 | 1.9 | 2.5 |
| 砂岩 | 1.4 | 2.2 | 1.5 | 1.3 | 2.7 |
| 夜の岩 | 1.4 | 2.7 | 1.2 | **4.2** | 1.7 |

太字は、大きな要素の目安とされる3:1を超えたものです。多くは届きません。ホールドとつたは、暗い部分と明るい部分が平均で打ち消し合うため、値が実際の印象より低く出ます。1つの数字で合否を決めず、グレーと縮小でも見て、手がかりを組み合わせて補います。値はこの作品の絵で測ったもので、記事の値とは異なります。

![グレーで見た一覧](docs/images/lab-table-grey.png)

ラボでは、岩、手がかり、光のずれを変えながら値を確かめられます。ゲーム中も V キーでグレーと縮小に切り替えられます。

![ラボ: 見分けやすさ](docs/images/lab-wall.png)

実装: [`cues.mjs`](docs/js/cues.mjs) (`cueContrast`)、[`labart.mjs`](docs/js/labart.mjs) (`measure`)

### 9. 岩肌をコードで描く

| 1 面 | 2 割れ目 | 3 色とディザ | 4 登る列をならす |
|:-:|:-:|:-:|:-:|
| ![面](docs/images/rock-1.png) | ![割れ目](docs/images/rock-2.png) | ![色](docs/images/rock-3.png) | ![ならす](docs/images/rock-4.png) |

1. 画素ごとに最も近い石を探し（ボロノイ分割）、石ごとに違う傾きを与えて、左上からの光で明るさを決めます。
2. 1番目と2番目に近い石までの距離の差が小さい所を割れ目にします。割れ目の脇は、光の側を明るく、影の側を暗くします。
3. 明るさを8色に割り当て、4×4のディザで段の間をつなぎます。
4. 登る列の周りだけ、細かい割れ目を消します。割れ目だらけの岩では、ホールドが埋もれるからです。

苔、雪、草の縁、木、雲、山並みも同じ考え方です。手がかりを全部消しても、4の「ならした跡」だけはうっすら残ります。

![コードで描いたドット絵](docs/images/sprites.png)

実装: [`rock.mjs`](docs/js/rock.mjs) (`rockTone`, `bakeRock`)、[`sky.mjs`](docs/js/sky.mjs)、[`sprites.mjs`](docs/js/sprites.mjs)

### 10. 画面の重ね順と、主人公の状態

| 1 空と山 | 2 岩と植物 | 3 手がかり | 4 光とキャラクター |
|:-:|:-:|:-:|:-:|
| ![空と山](docs/images/layer-1.png) | ![岩と植物](docs/images/layer-2.png) | ![手がかり](docs/images/layer-3.png) | ![光とキャラクター](docs/images/layer-4.png) |

岩と光はステージの読み込み時に1度だけ焼きます。手がかりは種類ごとに別の絵なので、ほかに触れず1つだけ消せます。

岩は「低い段ほど手前」という決まりで重ねます。段の上面が足場になり、その奥に見える面が壁になります。登れる場所は、壁とは別に矩形で持ちます。

```mermaid
stateDiagram-v2
  地上 --> 登り: ↑（登れる壁）
  地上 --> 滑り: ↑（登れない壁）
  滑り --> 地上: 0.85秒
  地上 --> 空中: ジャンプ・踏み外し
  空中 --> 登り: ↑（登れる壁）
  空中 --> 地上: 着地
  登り --> 空中: ジャンプ
  登り --> 乗り上がり: 上端に手が届く
  乗り上がり --> 地上: 0.42秒
```

![嵐から逃げる](docs/images/storm.gif)

物理は1/60秒の固定刻みで、描画から切り離しています。そのため、同じコードをブラウザなしでテストできます。

| 夜明けの青岩 | 苔むす谷 | 嵐の稜線 |
|:-:|:-:|:-:|
| ![1の全体図](docs/images/map-dawn.png) | ![2の全体図](docs/images/map-valley.png) | ![3の全体図](docs/images/map-storm.png) |

黄色の点は、テストで使う自動操縦の通り道です。3ステージとも一度も滑らず山頂に着き、花も9つすべて取れることを確かめています。

実装: [`core.mjs`](docs/js/core.mjs)、[`levels.mjs`](docs/js/levels.mjs)、[`scene.mjs`](docs/js/scene.mjs)、[`bot.mjs`](docs/js/bot.mjs)

## 開発

```bash
npm start
```

`http://localhost:8000` で開きます。ES Modules を使うので、`index.html` を直接開いても動きません。

```bash
npm test
```

README の画像は [`tools/capture.mjs`](tools/capture.mjs) で撮り直せます。Chrome、`playwright-core`、Python の Pillow が必要です。

| ファイル | 内容 |
|---|---|
| [`cues.mjs`](docs/js/cues.mjs) | 6つの手がかりの計算とコントラスト比 |
| [`core.mjs`](docs/js/core.mjs) / [`levels.mjs`](docs/js/levels.mjs) / [`bot.mjs`](docs/js/bot.mjs) | 物理と状態 / ステージ / 自動操縦 |
| [`rock.mjs`](docs/js/rock.mjs) / [`sky.mjs`](docs/js/sky.mjs) / [`sprites.mjs`](docs/js/sprites.mjs) / [`themes.mjs`](docs/js/themes.mjs) | 岩と手がかり / 空 / キャラクターと植物 / 配色 |
| [`scene.mjs`](docs/js/scene.mjs) / [`game.mjs`](docs/js/game.mjs) / [`audio.mjs`](docs/js/audio.mjs) | 描画 / 進行と操作 / 音 |
| [`lab.mjs`](docs/js/lab.mjs) / [`labart.mjs`](docs/js/labart.mjs) | ラボ |

## ライセンス

[MIT](LICENSE)
